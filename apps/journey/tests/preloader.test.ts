import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Group, ImageLoader, Texture, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Sounds } from '../src/game/sound'
import { IdlePreloader, shouldDeferHeavyPrefetch } from '../src/world/preloader'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.glb?url'))
      return { url: 'journey-stub:cloud.glb', shortCircuit: true }
    if (/\.(?:webp|png|svg|jpe?g)$/.test(specifier))
      return { url: `journey-stub:asset:${encodeURIComponent(specifier)}`, shortCircuit: true }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url === 'journey-stub:cloud.glb')
      return { format: 'module', source: 'export default "stub://cloud.glb"', shortCircuit: true }
    if (url.startsWith('journey-stub:asset:'))
      return { format: 'module', source: `export default ${JSON.stringify(url)}`, shortCircuit: true }
    return nextLoad(url, context)
  },
})

function makeFakeScheduler() {
  let nextId = 1
  const timers = new Map<number, { fn: () => void, ms: number }>()
  const idles = new Map<number, { fn: () => void, timeoutMs: number }>()

  const hooks = {
    setTimer(fn: () => void, ms: number) {
      const id = nextId++
      timers.set(id, { fn, ms })
      return id
    },
    clearTimer(id: number) {
      timers.delete(id)
    },
    scheduleIdle(fn: () => void, timeoutMs: number) {
      const id = nextId++
      idles.set(id, { fn, timeoutMs })
      return id
    },
    cancelIdle(id: number) {
      idles.delete(id)
    },
  }

  function flushTimers() {
    const entries = [...timers.entries()]
    timers.clear()
    for (const [, item] of entries)
      item.fn()
  }

  function flushIdles() {
    const entries = [...idles.entries()]
    idles.clear()
    for (const [, item] of entries)
      item.fn()
  }

  async function tickMicrotasks(turns = 4) {
    for (let i = 0; i < turns; i++)
      await Promise.resolve()
  }

  return { hooks, timers, idles, flushTimers, flushIdles, tickMicrotasks }
}

test('shouldDeferHeavyPrefetch respects saveData and slow connections', () => {
  assert.equal(shouldDeferHeavyPrefetch({ saveData: true, effectiveType: '4g' }), true)
  assert.equal(shouldDeferHeavyPrefetch({ effectiveType: 'slow-2g' }), true)
  assert.equal(shouldDeferHeavyPrefetch({ effectiveType: '2g' }), true)
  assert.equal(shouldDeferHeavyPrefetch({ saveData: false, effectiveType: '4g' }), false)
  assert.equal(shouldDeferHeavyPrefetch({ effectiveType: '3g' }), false)
  assert.equal(shouldDeferHeavyPrefetch(null), false)
})

test('IdlePreloader runs stages sequentially, honors isBusy backoff, and tolerates failures', async () => {
  const sched = makeFakeScheduler()
  const order: string[] = []
  let busy = true

  const preloader = new IdlePreloader([
    {
      id: 'first',
      delayMs: 500,
      run: () => {
        order.push('first')
        throw new Error('transient')
      },
    },
    {
      id: 'second',
      delayMs: 800,
      run: async () => {
        order.push('second')
      },
    },
  ], {
    ...sched.hooks,
    retryBusyMs: 120,
    isBusy: () => busy,
  })

  preloader.start()
  assert.equal([...sched.timers.values()][0]?.ms, 500)

  sched.flushTimers()
  assert.equal(sched.idles.size, 1)

  // While busy, stage does not run and retries with retryBusyMs instead of delayMs.
  sched.flushIdles()
  await sched.tickMicrotasks()
  assert.deepEqual(order, [])
  assert.equal([...sched.timers.values()][0]?.ms, 120)

  // Clearing busy runs stage 'first' (whose error is swallowed) and schedules 'second'.
  busy = false
  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks(6)
  assert.deepEqual(order, ['first'])
  assert.equal(preloader.isDone('first'), true)
  assert.equal([...sched.timers.values()][0]?.ms, 800)

  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks(6)
  assert.deepEqual(order, ['first', 'second'])
  assert.equal(preloader.isDone('second'), true)
  assert.equal(sched.timers.size, 0)
  assert.equal(sched.idles.size, 0)
})

test('IdlePreloader triggerNow pre-empts and deduplicates without double execution', async () => {
  const sched = makeFakeScheduler()
  const counts = new Map<string, number>()
  let resolveA: (() => void) | undefined

  const preloader = new IdlePreloader([
    {
      id: 'a',
      delayMs: 1000,
      run: () => new Promise<void>((resolve) => {
        counts.set('a', (counts.get('a') ?? 0) + 1)
        resolveA = resolve
      }),
    },
    {
      id: 'b',
      delayMs: 1000,
      run: () => {
        counts.set('b', (counts.get('b') ?? 0) + 1)
      },
    },
  ], sched.hooks)

  preloader.start()
  const p1 = preloader.triggerNow('a')
  const p2 = preloader.triggerNow('a')
  await sched.tickMicrotasks()
  assert.equal(p1, p2)
  assert.equal(counts.get('a'), 1)
  assert.equal(sched.timers.size, 0)

  resolveA?.()
  await Promise.all([p1, p2])
  assert.equal(preloader.isDone('a'), true)

  // Next scheduled item skips 'a' and schedules 'b'.
  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks(6)
  assert.equal(counts.get('a'), 1)
  assert.equal(counts.get('b'), 1)
  assert.equal(preloader.isDone('b'), true)
})

test('IdlePreloader pause, resume, and dispose control pending work cleanly', async () => {
  const sched = makeFakeScheduler()
  let runs = 0

  const preloader = new IdlePreloader([
    {
      id: 'only',
      delayMs: 300,
      run: () => {
        runs++
      },
    },
  ], sched.hooks)

  preloader.start()
  assert.equal(sched.timers.size, 1)
  preloader.pause()
  assert.equal(sched.timers.size, 0)
  assert.equal(sched.idles.size, 0)

  preloader.resume()
  assert.equal(sched.timers.size, 1)
  preloader.dispose()
  assert.equal(sched.timers.size, 0)

  await preloader.triggerNow('only')
  assert.equal(runs, 0)
})

test('IdlePreloader skips eager:false stages automatically, supports triggerNow, and resets cleanly across stale in-flight runs', async () => {
  const sched = makeFakeScheduler()
  const runs: string[] = []
  let resolveStale: (() => void) | undefined

  const preloader = new IdlePreloader([
    {
      id: 'first',
      delayMs: 100,
      run: () => {
        runs.push('first')
        if (runs.length === 1) {
          return new Promise<void>((resolve) => {
            resolveStale = resolve
          })
        }
      },
    },
    {
      id: 'lazy',
      delayMs: 100,
      eager: false,
      run: () => {
        runs.push('lazy')
      },
    },
  ], sched.hooks)

  preloader.start()
  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks()
  assert.deepEqual(runs, ['first'])

  // Reset while 'first' is still in flight; stale completion must not mark done or deadlock scheduling.
  preloader.reset()
  resolveStale?.()
  await sched.tickMicrotasks(6)
  assert.equal(preloader.isDone('first'), false)

  preloader.start()
  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks(6)
  assert.deepEqual(runs, ['first', 'first'])
  assert.equal(preloader.isDone('first'), true)
  // 'lazy' (eager: false) was not auto-scheduled.
  assert.equal(sched.timers.size, 0)
  assert.equal(sched.idles.size, 0)
  assert.equal(preloader.isDone('lazy'), false)

  await preloader.triggerNow('lazy')
  assert.deepEqual(runs, ['first', 'first', 'lazy'])
  assert.equal(preloader.isDone('lazy'), true)
})

test('IdlePreloader triggerIdle promotes eager:false stages onto an idle slice, honors busy/pause, deduplicates, and resets', async () => {
  const sched = makeFakeScheduler()
  let busy = true
  let runs = 0

  const preloader = new IdlePreloader([
    {
      id: 'home',
      delayMs: 3200,
      eager: false,
      run: () => {
        runs++
      },
    },
  ], {
    ...sched.hooks,
    retryBusyMs: 120,
    isBusy: () => busy,
  })

  preloader.start()
  assert.equal(sched.timers.size, 0)
  assert.equal(sched.idles.size, 0)

  // Promoting queues a zero-delay timer -> idle slice without running synchronously or in microtasks.
  preloader.triggerIdle('home')
  preloader.triggerIdle('home')
  await sched.tickMicrotasks(4)
  assert.equal(runs, 0)
  assert.equal(sched.timers.size, 1)
  assert.equal([...sched.timers.values()][0]?.ms, 0)

  // Pause cancels pending work; resume reschedules it.
  preloader.pause()
  assert.equal(sched.timers.size, 0)
  preloader.resume()
  assert.equal(sched.timers.size, 1)

  // Busy defers execution by retryBusyMs.
  sched.flushTimers()
  assert.equal(sched.idles.size, 1)
  sched.flushIdles()
  await sched.tickMicrotasks(4)
  assert.equal(runs, 0)
  assert.equal([...sched.timers.values()][0]?.ms, 120)

  // Reset clears promotion so it is no longer scheduled until promoted again.
  preloader.reset()
  assert.equal(sched.timers.size, 0)
  assert.equal(sched.idles.size, 0)
  preloader.start()
  assert.equal(sched.timers.size, 0)

  // Re-promoting while idle runs once.
  busy = false
  preloader.triggerIdle('home')
  sched.flushTimers()
  sched.flushIdles()
  await sched.tickMicrotasks(6)
  assert.equal(runs, 1)
  assert.equal(preloader.isDone('home'), true)
})

test('loadCloudScene deduplicates concurrent loads, isolates clones, clears cache on failure, and whenCloudModelLoaded never fetches', async () => {
  const { clearCloudModelCache, loadCloudScene, whenCloudModelLoaded } = await import('../src/world/cloudModel')
  const originalLoad = GLTFLoader.prototype.load
  let loadCalls = 0
  let shouldFail = true

  clearCloudModelCache()
  assert.equal(whenCloudModelLoaded('stub://cloud-retry.glb'), undefined)
  GLTFLoader.prototype.load = function (_url, onLoad, _onProgress, onError) {
    loadCalls++
    queueMicrotask(() => {
      if (shouldFail) {
        onError?.(new Error('network fail'))
        return
      }
      const scene = new Group()
      scene.name = 'CloudTemplate'
      const eye = new Group()
      eye.name = 'Eye_left'
      scene.add(eye)
      onLoad?.({
        scene,
        scenes: [scene],
        animations: [],
        cameras: [],
        asset: {},
        parser: {} as never,
        userData: {},
      })
    })
  }

  try {
    await assert.rejects(() => loadCloudScene('stub://cloud-retry.glb'))
    assert.equal(loadCalls, 1)
    assert.equal(whenCloudModelLoaded('stub://cloud-retry.glb'), undefined)

    shouldFail = false
    const firstPromise = loadCloudScene('stub://cloud-retry.glb')
    const secondPromise = loadCloudScene('stub://cloud-retry.glb')
    const observer = whenCloudModelLoaded('stub://cloud-retry.glb')
    assert.ok(observer)
    const [first, second, loaded] = await Promise.all([firstPromise, secondPromise, observer])
    assert.equal(loaded, true)
    assert.equal(loadCalls, 2)
    assert.notEqual(first, second)

    const firstEye = first.getObjectByName('Eye_left')
    const secondEye = second.getObjectByName('Eye_left')
    assert.ok(firstEye && secondEye)
    firstEye.visible = false
    assert.equal(secondEye.visible, true)
  }
  finally {
    GLTFLoader.prototype.load = originalLoad
    clearCloudModelCache()
  }
})

test('Sounds separates unlock from turn audio fetch, bounds HTTP retries, and stops re-decoding invalid bytes', async () => {
  const originalFetch = globalThis.fetch
  const originalAudioContext = globalThis.AudioContext
  let fetchCalls = 0
  let decodeCalls = 0

  class FakeAudioContext {
    state = 'running'
    currentTime = 0
    destination = {}
    createGain() {
      return {
        gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} },
        connect(target: unknown) {
          return target
        },
        disconnect() {},
      }
    }

    createDynamicsCompressor() {
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        connect(target: unknown) {
          return target
        },
        disconnect() {},
      }
    }

    resume() {
      return Promise.resolve()
    }

    close() {
      return Promise.resolve()
    }

    decodeAudioData() {
      decodeCalls++
      return Promise.reject(new Error('invalid audio'))
    }
  }

  globalThis.AudioContext = FakeAudioContext as unknown as typeof AudioContext

  try {
    // 1. unlock() alone never triggers speculative fetch (Save-Data / 2G safety).
    globalThis.fetch = (async () => {
      fetchCalls++
      return new Response('', { status: 503 })
    }) as typeof fetch

    const retrySounds = new Sounds()
    retrySounds.unlock()
    retrySounds.unlock()
    assert.equal(fetchCalls, 0)

    // 2. Persistent 503 retries are bounded to 2 attempts across explicit preloads and unlocks.
    assert.equal(await retrySounds.preloadTurnAudio(), undefined)
    assert.equal(await retrySounds.preloadTurnAudio(), undefined)
    assert.equal(await retrySounds.preloadTurnAudio(), undefined)
    retrySounds.unlock()
    await retrySounds.warmTurnAudio()
    assert.equal(fetchCalls, 2)
    retrySounds.dispose()

    // 3. Invalid bytes decoded once do not re-decode on subsequent unlocks or warmTurnAudio calls.
    fetchCalls = 0
    decodeCalls = 0
    globalThis.fetch = (async () => {
      fetchCalls++
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 })
    }) as typeof fetch

    const badBytesSounds = new Sounds()
    badBytesSounds.muted = true
    await badBytesSounds.warmTurnAudio()
    assert.equal(fetchCalls, 0)

    badBytesSounds.muted = false
    const buf = await badBytesSounds.preloadTurnAudio()
    assert.ok(buf instanceof ArrayBuffer)
    assert.equal(buf.byteLength, 4)
    badBytesSounds.unlock()
    await Promise.resolve()
    await Promise.resolve()
    badBytesSounds.unlock()
    await badBytesSounds.warmTurnAudio()
    assert.equal(fetchCalls, 1)
    assert.equal(decodeCalls, 1)
    badBytesSounds.dispose()
  }
  finally {
    globalThis.fetch = originalFetch
    globalThis.AudioContext = originalAudioContext
  }
})

test('loadArtStaged loads critical textures first, deduplicates deferred loads, bounds retries, honors abort, and supports eagerAll', async () => {
  const { CRITICAL_ART_KEYS, DEFERRED_ART_KEYS, loadArtStaged } = await import('../src/world/textures')
  const originalTexLoad = TextureLoader.prototype.load
  const originalImgLoad = ImageLoader.prototype.load
  const texCalls: string[] = []
  const imgCalls = new Map<string, number>()
  let failUrl = ''

  TextureLoader.prototype.load = function (url, onLoad) {
    texCalls.push(url)
    const texture = new Texture<HTMLImageElement>()
    queueMicrotask(() => onLoad?.(texture))
    return texture
  }
  ImageLoader.prototype.load = function (url, onLoad, _onProgress, onError) {
    imgCalls.set(url, (imgCalls.get(url) ?? 0) + 1)
    queueMicrotask(() => {
      if (failUrl && url.includes(failUrl)) {
        onError?.(new Error('img fail'))
        return
      }
      onLoad?.({ width: 16, height: 16 } as HTMLImageElement)
    })
    return {} as HTMLImageElement
  }

  try {
    // 1. Staged mode loads only CRITICAL_ART_KEYS up front.
    const progress: [number, number][] = []
    const staged = await loadArtStaged({
      onProgress: (loaded, total) => progress.push([loaded, total]),
      anisotropy: 2,
    })
    assert.equal(texCalls.length, CRITICAL_ART_KEYS.length)
    assert.deepEqual(progress.at(-1), [CRITICAL_ART_KEYS.length, CRITICAL_ART_KEYS.length])
    assert.equal(staged.art.rock.userData.deferredPending, undefined)
    assert.equal(staged.art.saiLogo.userData.deferredPending, undefined)
    assert.equal(staged.art.cspLogo.userData.deferredPending, undefined)
    for (const key of DEFERRED_ART_KEYS)
      assert.equal(staged.art[key].userData.deferredPending, true)

    // 2. Aborted signal performs no fetches.
    const aborted = new AbortController()
    aborted.abort()
    await staged.loadDeferred({ signal: aborted.signal })
    assert.equal(imgCalls.size, 0)

    // 3. Concurrent loadDeferred() calls deduplicate and invoke onTextureReady; failing texture retries at most twice.
    failUrl = 'valaxy.png'
    const ready: Texture[] = []
    await Promise.all([
      staged.loadDeferred({ onTextureReady: t => ready.push(t) }),
      staged.loadDeferred({ onTextureReady: t => ready.push(t) }),
    ])
    assert.equal(ready.length, DEFERRED_ART_KEYS.length - 1)
    assert.equal(staged.art.turf.userData.deferredPending, false)
    assert.equal(staged.art.blog.userData.deferredPending, true)

    // Retry failing texture twice total, never a third time.
    await staged.loadDeferred()
    await staged.loadDeferred()
    const blogEntry = [...imgCalls.entries()].find(([url]) => url.includes('valaxy.png'))
    assert.ok(blogEntry)
    assert.equal(blogEntry[1], 2)

    // 4. eagerAll loads all 21 textures up front.
    texCalls.length = 0
    const eager = await loadArtStaged({ eagerAll: true })
    assert.equal(texCalls.length, CRITICAL_ART_KEYS.length + DEFERRED_ART_KEYS.length)
    assert.equal(eager.art.turf.userData.deferredPending, undefined)
    await eager.loadDeferred()

    // 5. Per-texture timeout unblocks batch & subsequent preloader stages, allowing grass.webp to retry cleanly.
    imgCalls.clear()
    let failGrassOnce = true
    ImageLoader.prototype.load = function (url, onLoad, _onProgress, onError) {
      imgCalls.set(url, (imgCalls.get(url) ?? 0) + 1)
      if (url.includes('together.webp'))
        return {} as HTMLImageElement
      queueMicrotask(() => {
        if (failGrassOnce && url.includes('grass.webp')) {
          failGrassOnce = false
          onError?.(new Error('transient'))
          return
        }
        onLoad?.({ width: 16, height: 16 } as HTMLImageElement)
      })
      return {} as HTMLImageElement
    }
    const stalled = await loadArtStaged()
    const sched = makeFakeScheduler()
    const stageOrder: string[] = []
    const preloader = new IdlePreloader([
      {
        id: 'deferred-art',
        delayMs: 100,
        run: async () => {
          stageOrder.push('deferred-art')
          await stalled.loadDeferred({ timeoutMs: 25 })
        },
      },
      {
        id: 'after-art',
        delayMs: 100,
        run: () => {
          stageOrder.push('after-art')
        },
      },
    ], sched.hooks)
    preloader.start()
    sched.flushTimers()
    sched.flushIdles()
    await new Promise(resolve => setTimeout(resolve, 60))
    assert.equal(preloader.isDone('deferred-art'), true)
    sched.flushTimers()
    sched.flushIdles()
    await sched.tickMicrotasks(6)
    assert.deepEqual(stageOrder, ['deferred-art', 'after-art'])
    assert.equal(stalled.art.turf.userData.deferredPending, true)
    assert.equal(stalled.art.photo.userData.deferredPending, true)

    await stalled.loadDeferred({ timeoutMs: 25 })
    assert.equal(stalled.art.turf.userData.deferredPending, false)
    const grassEntry = [...imgCalls.entries()].find(([url]) => url.includes('grass.webp'))
    assert.ok(grassEntry)
    assert.equal(grassEntry[1], 2)

    // 6. Concurrent caller abort isolation: aborting caller 1 keeps caller 2's download intact; sole aborted caller leaves textures pending.
    ImageLoader.prototype.load = function (_url, onLoad) {
      setTimeout(() => onLoad?.({ width: 16, height: 16 } as HTMLImageElement), 10)
      return {} as HTMLImageElement
    }
    const isolated = await loadArtStaged()
    const firstAbort = new AbortController()
    let secondReady = 0
    const concurrent = [
      isolated.loadDeferred({ signal: firstAbort.signal }),
      isolated.loadDeferred({ onTextureReady: () => secondReady++ }),
    ]
    firstAbort.abort()
    await Promise.all(concurrent)
    assert.equal(secondReady, DEFERRED_ART_KEYS.length)
    for (const key of DEFERRED_ART_KEYS)
      assert.equal(isolated.art[key].userData.deferredPending, false)

    const sole = await loadArtStaged()
    const soleAbort = new AbortController()
    let soleReady = 0
    const solePromise = sole.loadDeferred({ signal: soleAbort.signal, onTextureReady: () => soleReady++ })
    soleAbort.abort()
    await solePromise
    await new Promise(resolve => setTimeout(resolve, 25))
    assert.equal(soleReady, 0)
    for (const key of DEFERRED_ART_KEYS)
      assert.equal(sole.art[key].userData.deferredPending, true)
  }
  finally {
    TextureLoader.prototype.load = originalTexLoad
    ImageLoader.prototype.load = originalImgLoad
  }
})
