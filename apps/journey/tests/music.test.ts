import type { Effect } from '../src/game/journey'
import type { Mood } from '../src/game/music'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Keep the score tests on the built-in runner.
import { test } from 'node:test'
import { trailBgmConfig, turnClimaxConfig } from '../src/game/audioConfig'
import { Journey } from '../src/game/journey'
import { landmarks, start, stations } from '../src/game/level'
import { bpm, breezeFor, moodFor, Music, nextPulse, notesAt } from '../src/game/music'
import { erhuDuration, erquanPhrase, Sounds } from '../src/game/sound'

test('the trail follows the current position in either direction, with wind only by the sea and in the meadow', () => {
  const trail = (x: number) => ({ phase: 'trail' as const, x })
  assert.equal(moodFor(trail(start)), 'seaside')
  assert.equal(breezeFor(trail(stations.exam - 0.01)), 'sea')
  assert.equal(breezeFor(trail(stations.exam)), undefined)
  assert.equal(moodFor(trail(stations.launch)), 'flight')
  assert.equal(moodFor(trail(stations.thesis)), 'warmth')
  assert.equal(moodFor(trail(stations.thesis - 0.01)), 'flight')
  assert.equal(moodFor(trail(stations.launch - 0.01)), 'seaside')
  for (const phase of ['turn', 'meadow'] as const) {
    assert.equal(moodFor({ phase, x: start }), phase)
    assert.equal(breezeFor({ phase, x: start }), phase === 'turn' ? undefined : 'grass')
  }
})

const moods: Mood[] = ['seaside', 'flight', 'warmth', 'turn', 'meadow']

function midi({ frequency }: { frequency: number }) {
  return Math.round(69 + 12 * Math.log2(frequency / 440))
}

for (const mood of moods) {
  test(`${mood} stays in F major and Xiaoyun adds a high answer without changing any existing note`, () => {
    const voices = new Set<string>()
    const pitches = new Set<number>()
    for (let step = 0; step < (mood === 'turn' ? 16 : 128); step++) {
      const base = notesAt(mood, step, false)
      const layered = notesAt(mood, step, true)
      assert.deepEqual(layered.slice(0, base.length), base)
      for (const note of base)
        voices.add(note.voice)
      for (const note of layered) {
        assert.ok(Number.isFinite(note.frequency) && note.frequency >= 65 && note.frequency <= 1200)
        assert.ok([0, 2, 4, 5, 7, 9, 10].includes(midi(note) % 12))
        assert.ok(note.duration > 1 && note.duration <= 5)
        assert.ok(note.volume > 0 && note.volume < 0.14)
        assert.ok(note.offset >= 0 && note.offset < 0.04)
      }
      const extra = layered.slice(base.length)
      const answer = (step % 16 < 8 ? [2, 5, 7] : [1, 3]).includes(step % 8)
      assert.equal(extra.length, Number(answer))
      for (const note of extra) {
        assert.equal(note.voice, 'bell')
        assert.ok(midi(note) >= 72)
        pitches.add(midi(note))
      }
    }
    assert.ok(pitches.size >= 3)
    const expected = {
      seaside: ['piano', 'bell'],
      flight: ['bass', 'piano'],
      warmth: ['pad', 'piano', 'bell'],
      turn: ['pad', 'piano', 'bell'],
      meadow: ['pad', 'bell'],
    }
    assert.deepEqual(voices, new Set(expected[mood]))
  })

  test(`${mood} keeps four beats per bar even at seven frames per second`, () => {
    const times: number[] = []
    let previous: ReturnType<typeof nextPulse>
    for (let frame = 0; frame < 35 && times.length < 9; frame++) {
      const now = frame / 7
      const pulse = nextPulse(previous, mood, now)
      if (!pulse)
        continue
      assert.equal(pulse.step, times.length)
      assert.ok(pulse.time >= now && pulse.time <= now + 0.2)
      times.push(pulse.time)
      previous = pulse
    }
    assert.equal(times.length, 9)
    assert.ok(Math.abs(times[8] - times[0] - 240 / bpm[mood]) < 1e-8)
  })
}

test('the pad voices spell extended chords, and the flight bass leaves space for broken chords', () => {
  const pad = (mood: Mood, bar: number) => notesAt(mood, bar * 8, false).filter(n => n.voice === 'pad').map(midi)
  assert.deepEqual(pad('warmth', 0), [46, 50, 53, 57]) // Bbmaj7
  assert.deepEqual(pad('warmth', 4), [38, 48, 53, 57]) // Dm7
  assert.deepEqual(pad('turn', 0), [36, 50, 55, 60]) // Csus2
  assert.deepEqual(pad('meadow', 0), [41, 48, 55, 57]) // Fadd9
  const flight = Array.from({ length: 8 }, (_, step) => notesAt('flight', step, false)[0])
  assert.deepEqual(flight.map(midi), [41, 48, 55, 57, 48, 55, 48, 57])
  assert.deepEqual(flight.flatMap((note, i) => note.voice === 'bass' ? [i] : []), [0, 4])
  assert.deepEqual(notesAt('meadow', 13, false), [])
})

test('the camera turn gets an immediate rising phrase, even with reduced motion', () => {
  const previous = nextPulse(undefined, 'warmth', 0)
  const first = nextPulse(previous, 'turn', 0.12)
  assert.equal(first?.time, 0.16)
  assert.equal(first?.step, 0)
  const rise = Array.from({ length: 16 }, (_, step) => notesAt('turn', step, false))
    .flat()
    .filter(n => n.voice !== 'pad')
    .map(midi)
  assert.ok(rise.length >= 10 && rise.every((note, i) => !i || note > rise[i - 1]))
  assert.deepEqual(notesAt('turn', 16, true), [])
  assert.equal(nextPulse(first, 'meadow', 0.57)?.step, 0)
})

test('a stale deadline is moved 40 ms ahead once, without catching up or duplicating pulses', () => {
  const first = nextPulse(undefined, 'flight', 0)
  assert.ok(first)
  assert.equal(nextPulse(first, 'flight', 0.01), undefined)
  for (const now of [first.nextTime + 0.001, 3600]) {
    const resumed = nextPulse(first, 'flight', now)
    assert.ok(resumed)
    assert.equal(resumed.time, now + 0.04)
    assert.equal(resumed.step, 1)
    assert.equal(nextPulse(resumed, 'flight', now), undefined)
    assert.equal(nextPulse(resumed, 'flight', resumed.nextTime)?.time, resumed.nextTime)
  }
})

test('erquanPhrase encodes the authentic opening motif of Erquan Yingyue within erhuDuration', () => {
  assert.ok(erquanPhrase.length > 0)
  for (let i = 0; i < erquanPhrase.length; i++) {
    const note = erquanPhrase[i]
    assert.ok(Number.isFinite(note.freq) && note.freq > 0)
    assert.ok(Number.isFinite(note.dur) && note.dur > 0)
    assert.ok(note.offset + note.dur <= erhuDuration)
    if (i > 0)
      assert.ok(note.offset >= erquanPhrase[i - 1].offset)
  }

  // Opening 6 notes: 6 - 5 - 6 - 4 - 3 - 2 (-2, +2, -4, -1, -2 semitones).
  const opening = erquanPhrase.slice(0, 6).map(n => Math.round(12 * Math.log2(n.freq / 440)))
  const intervals = opening.slice(1).map((pitch, i) => pitch - opening[i])
  assert.deepEqual(intervals, [-2, 2, -4, -1, -2])

  // Standard Adagio tempo (♩ ≈ 52, printed ♩ = 48–58) with subtle sanban opening.
  assert.ok(erhuDuration >= 20 && erhuDuration <= 28, `unexpected erhuDuration: ${erhuDuration}`)

  // Bars 3–4 reach high 1' (523.25 Hz) and include downward 5→3 slides.
  assert.ok(erquanPhrase.some(n => Math.abs(n.freq - 523.25) < 0.1))
  assert.ok(erquanPhrase.some(n => n.glideFrom !== undefined && n.glideFrom > n.freq))
})

interface ParamCall {
  op: 'setValueAtTime' | 'linearRampToValueAtTime' | 'exponentialRampToValueAtTime' | 'setTargetAtTime' | 'cancelScheduledValues'
  value?: number
  time: number
  timeConstant?: number
}

function createFakeAudioParam(initial = 0) {
  const calls: ParamCall[] = []
  return {
    value: initial,
    calls,
    setValueAtTime(value: number, time: number) {
      this.value = value
      calls.push({ op: 'setValueAtTime', value, time })
    },
    linearRampToValueAtTime(value: number, time: number) {
      this.value = value
      calls.push({ op: 'linearRampToValueAtTime', value, time })
    },
    exponentialRampToValueAtTime(value: number, time: number) {
      assert.ok(value > 0, `exponentialRampToValueAtTime received non-positive value: ${value}`)
      this.value = value
      calls.push({ op: 'exponentialRampToValueAtTime', value, time })
    },
    setTargetAtTime(value: number, time: number, timeConstant: number) {
      this.value = value
      calls.push({ op: 'setTargetAtTime', value, time, timeConstant })
    },
    cancelScheduledValues(time: number) {
      calls.push({ op: 'cancelScheduledValues', time })
    },
  }
}

class FakeNode {
  connections: FakeNode[] = []
  disconnected = false
  connect(target: FakeNode) {
    this.connections.push(target)
    return target
  }

  disconnect() {
    this.disconnected = true
  }
}

class FakeGainNode extends FakeNode {
  gain = createFakeAudioParam(1)
}

class FakeFilterNode extends FakeNode {
  type: BiquadFilterType = 'lowpass'
  frequency = createFakeAudioParam(350)
  Q = createFakeAudioParam(1)
  gain = createFakeAudioParam(0)
}

class FakeDelayNode extends FakeNode {
  delayTime = createFakeAudioParam(0)
}

class FakeCompressorNode extends FakeNode {
  threshold = createFakeAudioParam(-24)
  knee = createFakeAudioParam(30)
  ratio = createFakeAudioParam(12)
  attack = createFakeAudioParam(0.003)
  release = createFakeAudioParam(0.25)
}

class FakeSourceNode extends FakeNode {
  started = false
  stopped = false
  startAt?: number
  stopAt?: number
  loop = false
  buffer: unknown = null
  onended: (() => void) | null = null
  start(when = 0) {
    this.started = true
    this.startAt = when
  }

  stop(when?: number) {
    this.stopped = true
    this.stopAt = when
  }
}

class FakeOscillatorNode extends FakeSourceNode {
  type: OscillatorType = 'sine'
  frequency = createFakeAudioParam(440)
  detune = createFakeAudioParam(0)
}

class FakeAudio {
  crossOrigin = ''
  loop = false
  preload = ''
  src = ''
  paused = true
  currentTime = 0
  playCount = 0
  pauseCount = 0
  private listeners = new Map<string, Set<() => void>>()

  addEventListener(event: string, cb: () => void) {
    let set = this.listeners.get(event)
    if (!set) {
      set = new Set()
      this.listeners.set(event, set)
    }
    set.add(cb)
  }

  removeEventListener(event: string, cb: () => void) {
    this.listeners.get(event)?.delete(cb)
  }

  removeAttribute(name: string) {
    if (name === 'src')
      this.src = ''
  }

  play() {
    this.paused = false
    this.playCount++
    return Promise.resolve()
  }

  pause() {
    this.paused = true
    this.pauseCount++
  }

  emitError() {
    for (const cb of this.listeners.get('error') ?? [])
      cb()
  }
}

class FakeAudioContext {
  currentTime = 0
  state: AudioContextState = 'running'
  sampleRate = 48000
  destination = new FakeNode()
  gains: FakeGainNode[] = []
  oscillators: FakeOscillatorNode[] = []
  bufferSources: FakeSourceNode[] = []
  mediaSources: FakeNode[] = []
  filters: FakeFilterNode[] = []
  compressors: FakeCompressorNode[] = []
  buffers: { length: number, getChannelData: (channel?: number) => Float32Array }[] = []
  suspendCount = 0
  resumeCount = 0
  closed = false

  createMediaElementSource(_el: unknown) {
    const node = new FakeNode()
    this.mediaSources.push(node)
    return node
  }

  async decodeAudioData(_data: ArrayBuffer) {
    return { duration: 180 } as unknown as AudioBuffer
  }

  createGain() {
    const node = new FakeGainNode()
    this.gains.push(node)
    return node
  }

  createOscillator() {
    const node = new FakeOscillatorNode()
    this.oscillators.push(node)
    return node
  }

  createBufferSource() {
    const node = new FakeSourceNode()
    this.bufferSources.push(node)
    return node
  }

  createBiquadFilter() {
    const node = new FakeFilterNode()
    this.filters.push(node)
    return node
  }

  createDelay() {
    return new FakeDelayNode()
  }

  createDynamicsCompressor() {
    const node = new FakeCompressorNode()
    this.compressors.push(node)
    return node
  }

  createBuffer(_channels: number, length: number, _sampleRate: number) {
    const data = new Float32Array(length)
    const buf = {
      length,
      getChannelData: () => data,
    }
    this.buffers.push(buf)
    return buf
  }

  async resume() {
    this.resumeCount++
    this.state = 'running'
  }

  async suspend() {
    this.suspendCount++
    this.state = 'suspended'
  }

  async close() {
    this.closed = true
    this.state = 'closed'
  }
}

function withFakeAudioContext<T>(run: (getCtx: () => FakeAudioContext) => T): T {
  const prev = (globalThis as { AudioContext?: unknown }).AudioContext
  let created: FakeAudioContext | undefined
  class TrackedFakeAudioContext extends FakeAudioContext {
    constructor() {
      super()
      // eslint-disable-next-line ts/no-this-alias -- Capture the instance created by Sounds.unlock().
      created = this
    }
  }
  ;(globalThis as { AudioContext?: unknown }).AudioContext = TrackedFakeAudioContext
  try {
    return run(() => {
      assert.ok(created, 'expected AudioContext to be constructed')
      return created
    })
  }
  finally {
    if (prev === undefined)
      delete (globalThis as { AudioContext?: unknown }).AudioContext
    else
      (globalThis as { AudioContext?: unknown }).AudioContext = prev
  }
}

test('moodFor eases returning camera turns back into warmth while keeping forward turns on turn', () => {
  assert.equal(moodFor({ phase: 'turn', x: 40 }), 'turn')
  assert.equal(moodFor({ phase: 'turn', x: 40, returning: false }), 'turn')
  assert.equal(moodFor({ phase: 'turn', x: 40, returning: true }), 'warmth')
})

test('Music uses audible gain staging for mix, bgmGain, and breeze', () => {
  const ctx = new FakeAudioContext()
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const music = new Music(ctx as unknown as AudioContext, ctx.destination as unknown as AudioNode, noise as unknown as AudioBuffer)
  const [mix, bgmGain, , breeze] = ctx.gains
  const compressor = ctx.compressors[0]
  assert.ok(mix.gain.value >= 0.75, `expected mix gain >= 0.75, got ${mix.gain.value}`)
  assert.ok(compressor, 'expected Music compressor node')
  assert.equal(breeze.connections[0], compressor, 'expected breeze to bypass mix ducking and connect directly to compressor')
  assert.notEqual(breeze.connections[0], mix)

  music.setMuted(false)
  const unmuteCall = bgmGain.gain.calls.findLast(call => call.op === 'setTargetAtTime')
  const bgmTarget = unmuteCall?.value ?? 0
  assert.ok(bgmTarget >= 0.55 && bgmTarget <= 0.75, `expected bgmGain target in [0.55, 0.75], got ${bgmTarget}`)

  const game = new Journey()
  music.sync(game)
  const breezeCall = breeze.gain.calls.findLast(call => call.op === 'setTargetAtTime')
  assert.ok(breezeCall && (breezeCall.value ?? 0) >= 0.18, `expected sea breeze >= 0.18, got ${breezeCall?.value}`)

  music.dispose()
})

test('Sounds unlock starts at full gain, turn does not duck Music, and sync catches up mid-turn', () => {
  withFakeAudioContext((getCtx) => {
    const sounds = new Sounds()
    const game = new Journey()
    sounds.unlock()
    const ctx = getCtx()
    const master = ctx.gains[0]
    const limiter = ctx.compressors[0]
    assert.equal(master.gain.value, 1)
    assert.ok(limiter, 'expected master output limiter')
    assert.equal(master.connections[0], limiter)
    assert.equal(limiter.connections[0], ctx.destination)
    assert.ok(limiter.ratio.value >= 12, `expected limiter ratio >= 12, got ${limiter.ratio.value}`)
    assert.ok(limiter.threshold.value <= -1, `expected limiter threshold <= -1, got ${limiter.threshold.value}`)

    sounds.sync(game)
    assert.ok(ctx.buffers[0] && ctx.buffers[0].length >= ctx.sampleRate * 3, `expected noiseBuffer length >= 3s, got ${ctx.buffers[0]?.length}`)
    const musicMix = ctx.gains[1]
    musicMix.gain.calls.length = 0

    // Forward turn without external climax audio must not duck Music's rising arpeggio.
    sounds.play('turn')
    const duckedOnTurn = musicMix.gain.calls.some(call => call.op === 'setTargetAtTime' && (call.value ?? 1) < 0.7)
    assert.equal(duckedOnTurn, false)
    sounds.stop()

    // Simulate ?preview=turn where turn begins before the first user gesture.
    game.toEdge()
    game.depart()
    game.turn = 0.25
    const oscsBefore = ctx.oscillators.length
    const sourcesBefore = ctx.bufferSources.length
    sounds.sync(game)
    assert.ok(ctx.oscillators.length > oscsBefore, 'expected mid-turn catch-up to start swell oscillators')
    assert.ok(ctx.bufferSources.length > sourcesBefore, 'expected mid-turn catch-up to start horizon wind')

    const oscsAfterCatchup = ctx.oscillators.length
    sounds.sync(game)
    assert.equal(ctx.oscillators.length, oscsAfterCatchup, 'expected catch-up not to retrigger every frame')

    // Forward turnBack cancels the active forward turn swell.
    const swellOsc = ctx.oscillators[oscsBefore]
    sounds.play('turnBack')
    assert.equal(swellOsc.stopped, true)

    // Pausing with zip while already paused keeps master gain at 0 and routes zip directly to destination.
    sounds.pause()
    master.gain.calls.length = 0
    const sourcesBeforeZip = ctx.bufferSources.length
    sounds.pause('zip')
    assert.equal(master.gain.calls.some(call => (call.value ?? 0) > 0), false)
    const zipSource = ctx.bufferSources[sourcesBeforeZip]
    assert.ok(zipSource, 'expected zip buffer source')
    assert.equal(ctx.gains.at(-1)?.connections[0], ctx.destination)

    sounds.dispose()
    assert.equal(ctx.closed, true)
  })
})

test('Journey emits turnBack and doorOut, and Sounds.sync chimes once on auto-night without duplicating manual toggle', () => {
  const events: Effect[] = []
  const game = new Journey(event => events.push(event))

  // returnToTrail emits turnBack (never return).
  game.toMeadow(false)
  game.returnToTrail()
  assert.ok(events.includes('turnBack'))
  assert.ok(!events.includes('return'))

  // enterHome emits door and exitHome emits doorOut.
  events.length = 0
  game.toMeadow(false)
  game.x = landmarks[0].x - 3.6
  game.z = landmarks[0].z
  game.enterHome()
  game.exitHome()
  assert.deepEqual(events, ['door', 'doorOut'])

  // Auto-night crossing at stations.toggle flips nightMode without emitting change on Journey;
  // Sounds.sync chimes once on the transition and skips duplicating a manual toggle in the same instant.
  withFakeAudioContext((getCtx) => {
    const sounds = new Sounds()
    sounds.setMusicMuted(true)
    sounds.unlock()
    const ctx = getCtx()
    events.length = 0
    game.visit(stations.toggle - 0.6)
    game.nightAutoDone = false
    game.nightMode = false
    sounds.sync(game)

    game.jump()
    for (let i = 0; i < 45; i++)
      game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
    assert.equal(game.nightMode, true)
    assert.equal(events.includes('change'), false)

    const oscsBeforeAuto = ctx.oscillators.length
    const sourcesBeforeAuto = ctx.bufferSources.length
    sounds.sync(game)
    assert.ok(ctx.oscillators.length > oscsBeforeAuto, 'expected auto-night transition chime oscillators')
    assert.ok(ctx.bufferSources.length > sourcesBeforeAuto, 'expected auto-night shimmer noise source')

    // Manual toggle immediately afterward emits 'change' and runs sounds.play('change'),
    // so sync() at the same timestamp must not chime a second time.
    game.toggleNight()
    sounds.play('change')
    const oscsAfterManual = ctx.oscillators.length
    const sourcesAfterManual = ctx.bufferSources.length
    sounds.sync(game)
    assert.equal(ctx.oscillators.length, oscsAfterManual)
    assert.equal(ctx.bufferSources.length, sourcesAfterManual)

    sounds.dispose()
  })
})

test('every Effect plays cleanly with positive exponential ramps and cleans up on dispose', () => {
  const allEffects: Effect[] = [
    'jump',
    'land',
    'star',
    'wind',
    'grow',
    'letter',
    'turn',
    'turnBack',
    'return',
    'discover',
    'divergence',
    'change',
    'poke',
    'check',
    'splash',
    'zip',
    'page',
    'tick',
    'mount',
    'dismount',
    'coin',
    'erhu',
    'door',
    'doorOut',
    'pin',
    'blocked',
    'travel',
  ]
  withFakeAudioContext((getCtx) => {
    const sounds = new Sounds()
    sounds.unlock()
    const ctx = getCtx()
    for (const effect of allEffects) {
      ctx.currentTime += 1
      sounds.play(effect)
    }
    assert.ok(ctx.oscillators.length > 0)
    assert.ok(ctx.bufferSources.length > 0)
    sounds.stop()
    for (const source of [...ctx.oscillators, ...ctx.bufferSources])
      assert.equal(source.stopped, true)
    sounds.dispose()
    assert.equal(ctx.closed, true)
  })
})

test('Sounds.sync plays footsteps when walking even with musicMuted, stays silent airborne, and drives scooter hum only when riding', () => {
  withFakeAudioContext((getCtx) => {
    const sounds = new Sounds()
    sounds.setMusicMuted(true)
    sounds.unlock()
    const ctx = getCtx()
    const game = new Journey()

    for (const phase of ['trail', 'meadow', 'home'] as const) {
      game.phase = phase
      game.grounded = true
      game.riding = false
      game.inSea = false
      game.climbing = false
      game.run = 0.8
      game.stride = 0.2
      ctx.currentTime += 1
      sounds.sync(game)
      const before = ctx.oscillators.length
      game.stride = Math.PI + 0.2
      ctx.currentTime += 0.3
      sounds.sync(game)
      assert.ok(ctx.oscillators.length > before, `expected footstep oscillator in ${phase}`)
    }

    // Wooden bridge and frozen ice river footsteps trigger distinct surface sounds cleanly.
    for (const setup of [
      () => {
        game.phase = 'trail'
        game.bridge = 1
        game.riverFrozen = false
        game.x = (stations.bridgeStart + stations.bridgeEnd) / 2
      },
      () => {
        game.phase = 'trail'
        game.bridge = 0
        game.riverFrozen = true
        game.x = (stations.fan + stations.landing) / 2
      },
    ]) {
      setup()
      game.grounded = true
      game.riding = false
      game.inSea = false
      game.climbing = false
      game.run = 0.8
      game.stride = 0.2
      ctx.currentTime += 1
      sounds.sync(game)
      const before = ctx.oscillators.length
      game.stride = Math.PI + 0.2
      ctx.currentTime += 0.3
      sounds.sync(game)
      assert.ok(ctx.oscillators.length > before, 'expected surface-specific footstep oscillators')
    }

    // No footsteps while airborne.
    game.grounded = false
    game.stride += Math.PI
    ctx.currentTime += 0.3
    const airborneBefore = ctx.oscillators.length
    sounds.sync(game)
    assert.equal(ctx.oscillators.length, airborneBefore)

    // 3-layer scooter soundscape (hum + LFO + tire noise + motor whine) starts when riding & moving.
    game.phase = 'trail'
    game.grounded = true
    game.riding = true
    game.run = 0.9
    ctx.currentTime += 0.3
    const oscsBeforeScooter = ctx.oscillators.length
    const noiseBeforeScooter = ctx.bufferSources.length
    const gainsBeforeScooter = ctx.gains.length
    sounds.sync(game)
    assert.equal(ctx.oscillators.length - oscsBeforeScooter, 3, 'expected hum, LFO, and motor whine oscillators')
    assert.equal(ctx.bufferSources.length - noiseBeforeScooter, 1, 'expected tire road-roll noise source')
    const [scooterOsc, scooterLfo, scooterWhine] = ctx.oscillators.slice(oscsBeforeScooter)
    const scooterNoise = ctx.bufferSources[noiseBeforeScooter]
    const [, scooterHumGain, scooterNoiseGain, scooterWhineGain] = ctx.gains.slice(gainsBeforeScooter)
    assert.equal(scooterOsc.type, 'triangle')
    assert.equal(scooterWhine.type, 'sine')
    assert.ok(scooterHumGain.gain.value > 0, 'expected scooter hum gain > 0 while riding & moving')
    assert.ok(scooterNoiseGain.gain.value > 0, 'expected scooter tire noise gain > 0 while riding & moving')
    assert.ok(scooterWhineGain.gain.value > 0, 'expected scooter motor whine gain > 0 while riding & moving')

    game.riding = false
    ctx.currentTime += 0.3
    sounds.sync(game)
    assert.equal(scooterHumGain.gain.value, 0)
    assert.equal(scooterNoiseGain.gain.value, 0)
    assert.equal(scooterWhineGain.gain.value, 0)

    sounds.dispose()
    for (const source of [scooterOsc, scooterLfo, scooterNoise, scooterWhine])
      assert.equal(source.stopped, true)
  })
})

function withFakeAudio<T>(run: (getAudios: () => FakeAudio[]) => T | Promise<T>): T | Promise<T> {
  const prev = (globalThis as { Audio?: unknown }).Audio
  const created: FakeAudio[] = []
  class TrackedFakeAudio extends FakeAudio {
    constructor() {
      super()
      created.push(this)
    }
  }
  ;(globalThis as { Audio?: unknown }).Audio = TrackedFakeAudio
  const restore = () => {
    if (prev === undefined)
      delete (globalThis as { Audio?: unknown }).Audio
    else
      (globalThis as { Audio?: unknown }).Audio = prev
  }
  try {
    const result = run(() => created)
    if (result instanceof Promise)
      return result.finally(restore)
    restore()
    return result
  }
  catch (err) {
    restore()
    throw err
  }
}

test('TrailBgm plays on 2D trail, suppresses procedural score while keeping sea breeze, and falls back on error', () => {
  withFakeAudioContext(getCtx => withFakeAudio((getAudios) => {
    const sounds = new Sounds()
    const game = new Journey()
    sounds.unlock()
    const ctx = getCtx()

    sounds.sync(game)
    const audio = getAudios()[0]
    assert.ok(audio, 'expected TrailBgm Audio element to be created')
    assert.equal(audio.loop, true)
    assert.equal(audio.crossOrigin, 'anonymous')
    assert.equal(audio.paused, false)
    assert.equal(audio.playCount, 1)
    // Procedural Music notes are suppressed while TrailBgm is active, but sea breeze wind still runs.
    assert.equal(ctx.oscillators.length, 0)
    assert.equal(ctx.bufferSources.length, 1)

    // Verify edge proximity hush near stations.threshold.
    const filter = ctx.filters[0]
    const envGain = ctx.gains[1]
    game.x = stations.threshold - 0.1
    sounds.sync(game)
    const edgeGainCall = envGain.gain.calls.findLast(call => call.op === 'setTargetAtTime')
    const edgeCutoffCall = filter.frequency.calls.findLast(call => call.op === 'setTargetAtTime')
    assert.ok((edgeGainCall?.value ?? 1) < trailBgmConfig.volume * 0.8)
    assert.ok((edgeCutoffCall?.value ?? 14000) < 4000)

    // Verify reading mode and voice ducking lower gain further.
    game.x = start
    sounds.setReadingMode(true)
    sounds.sync(game)
    const readingGain = envGain.gain.calls.findLast(call => call.op === 'setTargetAtTime')?.value ?? 1
    assert.ok(Math.abs(readingGain - trailBgmConfig.volume * trailBgmConfig.readingDuckGain) < 0.01)

    sounds.setVoiceDuck(true)
    sounds.sync(game)
    const voiceGain = envGain.gain.calls.findLast(call => call.op === 'setTargetAtTime')?.value ?? 1
    assert.ok(Math.abs(voiceGain - trailBgmConfig.volume * trailBgmConfig.voiceDuckGain) < 0.01)

    sounds.setReadingMode(false)
    sounds.setVoiceDuck(false)

    // Erhu ducks TrailBgm via its dedicated duckGain node.
    const duckGain = ctx.gains[2]
    ctx.currentTime += 1
    sounds.play('erhu')
    const erhuDuck = duckGain.gain.calls.findLast(call => call.op === 'setTargetAtTime' && (call.value ?? 1) < 0.5)
    assert.ok(erhuDuck && Math.abs((erhuDuck.value ?? 1) - 0.16) < 0.01)

    // On error, TrailBgm marks itself inactive and procedural Music resumes seamlessly.
    audio.emitError()
    assert.equal(audio.paused, true)
    const oscsBeforeFallback = ctx.oscillators.length
    ctx.currentTime += 1
    sounds.sync(game)
    assert.ok(ctx.oscillators.length > oscsBeforeFallback, 'expected procedural Music fallback notes after TrailBgm error')

    sounds.dispose()
  }))
})

test('forward turn sweeps out TrailBgm and schedules climax BGM at crane-peak beat sync offset', async () => {
  const prevFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 })) as typeof fetch
  try {
    await withFakeAudioContext(getCtx => withFakeAudio(async (getAudios) => {
      const sounds = new Sounds()
      const game = new Journey()
      sounds.unlock()
      await sounds.warmTurnAudio()
      const ctx = getCtx()

      sounds.sync(game)
      const audio = getAudios()[0]
      assert.ok(audio)
      const filter = ctx.filters[0]
      const envGain = ctx.gains[1]

      const startTimes: number[] = []
      const origCreateBufferSource = ctx.createBufferSource.bind(ctx)
      ctx.createBufferSource = () => {
        const node = origCreateBufferSource()
        const origStart = node.start.bind(node)
        node.start = (when = 0, _offset?: number, _dur?: number) => {
          startTimes.push(when)
          origStart(when)
        }
        return node
      }

      game.toEdge()
      game.depart()
      ctx.currentTime = 10
      sounds.play('turn')

      // TrailBgm immediately ramps down gain & lowpass cutoff over turnFadeOutSec.
      const sweepGain = envGain.gain.calls.findLast(call => call.op === 'exponentialRampToValueAtTime')
      const sweepCutoff = filter.frequency.calls.findLast(call => call.op === 'exponentialRampToValueAtTime')
      assert.ok(sweepGain && Math.abs(sweepGain.time - (10 + trailBgmConfig.turnFadeOutSec)) < 0.01)
      assert.ok(sweepCutoff && sweepCutoff.value === trailBgmConfig.turnCutoffHz)

      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()

      // Climax source is scheduled at now + delaySec so 69.0s drop hits crane peak at ~2.6s.
      assert.ok(
        startTimes.some(t => Math.abs(t - (10 + turnClimaxConfig.delaySec)) < 0.01),
        `expected climax start at ${10 + turnClimaxConfig.delaySec}, got ${JSON.stringify(startTimes)}`,
      )

      // Returning from meadow brings TrailBgm back to play smoothly.
      game.toMeadow(false)
      game.returnToTrail()
      game.turn = 0.2
      audio.pause()
      sounds.sync(game)
      assert.equal(audio.paused, false)

      // stop() resets currentTime, and dispose() cleans up cleanly.
      audio.currentTime = 42
      sounds.stop()
      assert.equal(audio.paused, true)
      assert.equal(audio.currentTime, 0)

      sounds.dispose()
    }))
  }
  finally {
    globalThis.fetch = prevFetch
  }
})

test('Sounds.getLyricPlayback tracks trail, erhu fade, turn climax, mute/pause, and custom URLs', async () => {
  const prevFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 })) as typeof fetch
  try {
    await withFakeAudioContext(getCtx => withFakeAudio(async (getAudios) => {
      const sounds = new Sounds()
      const game = new Journey()
      sounds.unlock()
      await sounds.warmTurnAudio()
      const ctx = getCtx()

      // Normal trail playback reports trail currentTime without fadingOut.
      sounds.sync(game)
      const audio = getAudios()[0]
      assert.ok(audio)
      audio.currentTime = 18.2
      assert.deepEqual(sounds.getLyricPlayback(), { trackId: 'trail', currentTime: 18.2, fadingOut: false })

      // Playing erhu sets fadingOut to true while the solo runs.
      sounds.play('erhu')
      assert.deepEqual(sounds.getLyricPlayback(), { trackId: 'trail', currentTime: 18.2, fadingOut: true })

      // Forward turn climax takes priority once its startAt is reached.
      game.toEdge()
      game.depart()
      ctx.currentTime = 10
      sounds.play('turn')
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()

      // Before delaySec elapses, no climax lyric is reported.
      assert.equal(sounds.getLyricPlayback(), null)

      ctx.currentTime = 10 + turnClimaxConfig.delaySec + 2.0
      const climaxState = sounds.getLyricPlayback()
      assert.ok(climaxState)
      assert.equal(climaxState.trackId, 'climax')
      assert.ok(Math.abs(climaxState.currentTime - (turnClimaxConfig.startSec + 2.0)) < 0.01)
      assert.equal(climaxState.fadingOut, false)

      // Final 1.2s sets fadingOut to true.
      ctx.currentTime = 10 + turnClimaxConfig.delaySec + turnClimaxConfig.durationSec - 0.6
      const fadingState = sounds.getLyricPlayback()
      assert.ok(fadingState)
      assert.equal(fadingState.trackId, 'climax')
      assert.equal(fadingState.fadingOut, true)

      // Muted, musicMuted, and paused all suppress lyric playback.
      sounds.setMusicMuted(true)
      assert.equal(sounds.getLyricPlayback(), null)
      sounds.setMusicMuted(false)

      sounds.muted = true
      assert.equal(sounds.getLyricPlayback(), null)
      sounds.muted = false
      sounds.unlock()

      sounds.pause()
      assert.equal(sounds.getLyricPlayback(), null)

      sounds.dispose()
    }))

    // Custom query URLs disable built-in lyrics.
    const prevWindow = (globalThis as { window?: unknown }).window
    ;(globalThis as { window?: unknown }).window = {
      location: {
        search: '?bgmUrl=https%3A%2F%2Fcdn.example.com%2Fother.mp3&climaxUrl=https%3A%2F%2Fcdn.example.com%2Fclimax.mp3',
        protocol: 'https:',
      },
    }
    try {
      await withFakeAudioContext(getCtx => withFakeAudio(async (getAudios) => {
        const sounds = new Sounds()
        const game = new Journey()
        sounds.unlock()
        await sounds.warmTurnAudio()
        sounds.sync(game)
        const audio = getAudios()[0]
        assert.ok(audio)
        audio.currentTime = 20
        assert.equal(sounds.getLyricPlayback(), null)

        const ctx = getCtx()
        game.toEdge()
        game.depart()
        ctx.currentTime = 5
        sounds.play('turn')
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
        ctx.currentTime = 5 + turnClimaxConfig.delaySec + 1.0
        assert.equal(sounds.getLyricPlayback(), null)
        sounds.dispose()
      }))
    }
    finally {
      if (prevWindow === undefined)
        delete (globalThis as { window?: unknown }).window
      else
        (globalThis as { window?: unknown }).window = prevWindow
    }
  }
  finally {
    globalThis.fetch = prevFetch
  }
})

test('Sounds.ready and unlockGesture handle deferred Music init, pending suspend cancellation, rejected play retry, unmute, and fast PRNG noise', async () => {
  await withFakeAudioContext(getCtx => withFakeAudio(async (getAudios) => {
    const sounds = new Sounds()
    const game = new Journey()
    assert.equal(sounds.ready, false)

    // First gesture creates context and triggers TrailBgm play without allocating Music/noiseBuffer synchronously.
    sounds.unlockGesture(game)
    const ctx = getCtx()
    assert.equal(ctx.buffers.length, 0)
    const audio = getAudios()[0]
    assert.ok(audio)
    assert.equal(audio.paused, false)
    assert.equal(sounds.ready, false)

    // Next sync lazily initializes Music and the 3s noise buffer with finite values in [-1, 1].
    sounds.sync(game)
    assert.equal(ctx.buffers.length, 1)
    assert.equal(ctx.buffers[0].length, ctx.sampleRate * 3)
    const sampleData = ctx.buffers[0].getChannelData(0)
    let minVal = Infinity
    let maxVal = -Infinity
    for (let i = 0; i < 1024; i++) {
      const v = sampleData[i]
      assert.ok(Number.isFinite(v) && v >= -1 && v <= 1)
      minVal = Math.min(minVal, v)
      maxVal = Math.max(maxVal, v)
    }
    assert.ok(maxVal - minVal > 1.5, 'expected non-constant pseudo-random noise')
    assert.equal(sounds.ready, true)

    // Rapid pause -> unlockGesture within the 120ms suspend window cancels suspension and restores gain.
    sounds.pause()
    assert.equal(sounds.ready, false)
    sounds.unlockGesture(game)
    assert.equal(sounds.ready, true)
    assert.equal(ctx.state, 'running')

    // Rejected TrailBgm play keeps ready false until a subsequent gesture retries playback.
    audio.pause()
    assert.equal(sounds.ready, false)
    sounds.unlockGesture(game)
    assert.equal(audio.paused, false)
    assert.equal(sounds.ready, true)

    // Mute -> unmute -> unlockGesture restores readiness cleanly.
    sounds.muted = true
    assert.equal(sounds.ready, false)
    sounds.muted = false
    sounds.unlockGesture(game)
    assert.equal(sounds.ready, true)

    sounds.dispose()
  }))
})
