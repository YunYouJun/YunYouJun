import { DataTexture, ImageLoader, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three'
import adv from '../art/adv.svg'
import cook from '../art/cook.svg'
import cspImg from '../art/csp.png'
import fantasyStarImg from '../art/fantasy-star.png'
import flora from '../art/flora.webp'
import ghArcticImg from '../art/gh-arctic.webp'
import ghPullSharkImg from '../art/gh-pull-shark.webp'
import ghStarstruckImg from '../art/gh-starstruck.webp'
import grass from '../art/grass.webp'
import keepsakes from '../art/keepsakes.webp'
import overwatchSvg from '../art/overwatch.svg'
import pixiSvg from '../art/pixi.svg'
import plane from '../art/plane.svg'
import saiImg from '../art/sai.png'
import stone from '../art/stone.webp'
import together from '../art/together.webp'
import trees from '../art/trees.webp'
import valaxy from '../art/valaxy.png'
import { smooth } from '../game/level'
import { CRITICAL_ART_KEYS, DEFERRED_ART_KEYS, TOTAL_ART_KEYS } from './artKeys'

export { CRITICAL_ART_KEYS, DEFERRED_ART_KEYS, TOTAL_ART_KEYS }

const artUrls = {
  rock: stone,
  plants: flora,
  woods: trees,
  items: keepsakes,
  turf: grass,
  novel: adv,
  blog: valaxy,
  food: cook,
  photo: together,
  paper: plane,
  fantasyStar: fantasyStarImg,
  pixiLogo: pixiSvg,
  cspLogo: cspImg,
  overwatchLogo: overwatchSvg,
  saiLogo: saiImg,
  ghArctic: ghArcticImg,
  ghPullShark: ghPullSharkImg,
  ghStarstruck: ghStarstruckImg,
} as const

type UrlArtKey = keyof typeof artUrls
type CriticalArtKey = typeof CRITICAL_ART_KEYS[number]
type DeferredArtKey = typeof DEFERRED_ART_KEYS[number]

// Strict compile-time check: union equals keyof artUrls and stages are disjoint.
type AssertNever<T extends never> = T
type _AssertNoMissingKeys = AssertNever<Exclude<UrlArtKey, CriticalArtKey | DeferredArtKey>>
type _AssertNoUnknownKeys = AssertNever<Exclude<CriticalArtKey | DeferredArtKey, UrlArtKey>>
type _AssertDisjointStages = AssertNever<Extract<CriticalArtKey, DeferredArtKey>>
void (0 as unknown as [_AssertNoMissingKeys, _AssertNoUnknownKeys, _AssertDisjointStages])

function createSoftTexture() {
  const pixels = new Uint8Array(64 * 64 * 4)
  for (let n = 0; n < 4096; n++) {
    const d = Math.hypot(n % 64 - 31.5, Math.floor(n / 64) - 31.5) / 32
    pixels.set([255, 255, 255, 255 * (1 - smooth(d)) ** 2], n * 4)
  }
  const soft = new DataTexture(pixels, 64, 64)
  soft.needsUpdate = true
  return soft
}

function createPlaceholderImage(): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function')
    return undefined
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  return canvas
}

function configureTextureDefaults(key: UrlArtKey, texture: Texture, anisotropy: number) {
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  if (key === 'turf') {
    texture.wrapS = texture.wrapT = MirroredRepeatWrapping
    texture.repeat.set(40.1, 32.4)
  }
  else if (key === 'rock') {
    texture.wrapS = texture.wrapT = RepeatWrapping
  }
}

export async function loadArt(onProgress?: (loaded: number, total: number) => void, anisotropy = 4) {
  const loader = new TextureLoader()
  const keys = Object.keys(artUrls) as UrlArtKey[]
  let loaded = 0
  const entries = await Promise.all(
    keys.map(async (key) => {
      const texture = await loader.loadAsync(artUrls[key])
      configureTextureDefaults(key, texture, anisotropy)
      onProgress?.(++loaded, keys.length)
      return [key, texture] as const
    }),
  )
  const loadedMap = Object.fromEntries(entries) as Record<UrlArtKey, Texture>
  return { ...loadedMap, soft: createSoftTexture() }
}

export type Art = Awaited<ReturnType<typeof loadArt>>

export interface LoadArtStagedOptions {
  onProgress?: (loaded: number, total: number) => void
  anisotropy?: number
  eagerAll?: boolean
}

export interface LoadDeferredArtOptions {
  onTextureReady?: (texture: Texture) => void
  signal?: AbortSignal
  timeoutMs?: number
}

interface DeferredListener {
  signal?: AbortSignal
  onTextureReady?: (texture: Texture) => void
}

export interface StagedArt {
  art: Art
  loadDeferred: (options?: LoadDeferredArtOptions) => Promise<void>
}

export async function loadArtStaged(options: LoadArtStagedOptions = {}): Promise<StagedArt> {
  const { onProgress, anisotropy = 4, eagerAll = false } = options
  if (eagerAll) {
    const art = await loadArt(onProgress, anisotropy)
    return { art, loadDeferred: () => Promise.resolve() }
  }

  const loader = new TextureLoader()
  let loaded = 0
  const criticalEntries = await Promise.all(
    CRITICAL_ART_KEYS.map(async (key) => {
      const texture = await loader.loadAsync(artUrls[key])
      configureTextureDefaults(key, texture, anisotropy)
      onProgress?.(++loaded, CRITICAL_ART_KEYS.length)
      return [key, texture] as const
    }),
  )

  const placeholderImage = createPlaceholderImage()
  const deferredEntries = DEFERRED_ART_KEYS.map((key) => {
    const texture = new Texture(placeholderImage)
    configureTextureDefaults(key, texture, anisotropy)
    texture.userData.deferredPending = true
    return [key, texture] as const
  })

  const art = {
    ...Object.fromEntries(criticalEntries),
    ...Object.fromEntries(deferredEntries),
    soft: createSoftTexture(),
  } as Art

  const inFlight = new Map<DeferredArtKey, Promise<HTMLImageElement | undefined>>()
  const listeners = new Map<DeferredArtKey, Set<DeferredListener>>()
  const attempts = new Map<DeferredArtKey, number>()
  const maxAttempts = 2
  const imgLoader = new ImageLoader()

  function getOrStartDownload(key: DeferredArtKey, timeoutMs: number): Promise<HTMLImageElement | undefined> | undefined {
    const existing = inFlight.get(key)
    if (existing)
      return existing
    const texture = art[key]
    const tried = attempts.get(key) ?? 0
    if (tried >= maxAttempts)
      return undefined
    attempts.set(key, tried + 1)

    let timer: ReturnType<typeof setTimeout> | undefined
    const download = new Promise<HTMLImageElement | undefined>((resolve) => {
      let settled = false
      const finish = (image: HTMLImageElement | undefined) => {
        if (settled)
          return
        settled = true
        if (timer !== undefined) {
          globalThis.clearTimeout(timer)
          timer = undefined
        }
        resolve(image)
      }
      timer = globalThis.setTimeout(finish, Math.max(1, timeoutMs), undefined)
      imgLoader.loadAsync(artUrls[key]).then(finish, () => finish(undefined))
    })

    const shared = download.then((image) => {
      if (inFlight.get(key) === shared)
        inFlight.delete(key)
      const entries = listeners.get(key)
      listeners.delete(key)
      if (!image || !texture.userData.deferredPending)
        return undefined
      const liveEntries = entries ? [...entries].filter(entry => !entry.signal?.aborted) : []
      if (liveEntries.length === 0)
        return undefined
      texture.image = image
      texture.userData.deferredPending = false
      texture.needsUpdate = true
      const notifier = liveEntries.find(entry => entry.onTextureReady)
      notifier?.onTextureReady?.(texture)
      return image
    })
    inFlight.set(key, shared)
    return shared
  }

  function waitForCaller(
    shared: Promise<HTMLImageElement | undefined>,
    key: DeferredArtKey,
    listener: DeferredListener,
  ): Promise<void> {
    const sig = listener.signal
    if (!sig)
      return shared.then(() => undefined)
    if (sig.aborted) {
      listeners.get(key)?.delete(listener)
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => {
      const onAbort = () => {
        listeners.get(key)?.delete(listener)
        resolve()
      }
      sig.addEventListener('abort', onAbort, { once: true })
      void shared.finally(() => {
        sig.removeEventListener('abort', onAbort)
        resolve()
      })
    })
  }

  async function loadDeferred(deferredOptions: LoadDeferredArtOptions = {}): Promise<void> {
    const { onTextureReady, signal, timeoutMs = 8000 } = deferredOptions
    if (signal?.aborted)
      return

    const tasks = DEFERRED_ART_KEYS.map((key) => {
      const texture = art[key]
      if (!texture.userData.deferredPending)
        return Promise.resolve()
      const shared = getOrStartDownload(key, timeoutMs)
      if (!shared)
        return Promise.resolve()
      const listener: DeferredListener = { signal, onTextureReady }
      let set = listeners.get(key)
      if (!set) {
        set = new Set()
        listeners.set(key, set)
      }
      set.add(listener)
      return waitForCaller(shared, key, listener)
    })

    await Promise.all(tasks)
  }

  return { art, loadDeferred }
}
