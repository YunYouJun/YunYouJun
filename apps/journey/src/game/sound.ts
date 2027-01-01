import type { Effect, Journey } from './journey'
import type { LyricTrackId } from './lyrics'
import { isDefaultTrailBgmUrl, isDefaultTurnClimaxUrl, resolveTrailBgmUrl, resolveTurnClimaxStart, resolveTurnClimaxUrl, turnClimaxConfig } from './audioConfig'
import { stations } from './level'
import { Music } from './music'
import { TrailBgm } from './trailBgm'

export interface LyricPlaybackState {
  trackId: LyricTrackId
  currentTime: number
  fadingOut: boolean
}

export interface ErhuNote {
  freq: number
  offset: number
  dur: number
  gain: number
  slur?: boolean
  glideFrom?: number
  trillFreq?: number
}

// Concert key 1 = C4 (C4–C5) so the opening rings warmly on laptop speakers.
const N1 = 261.63
const N2 = 293.66
const N3 = 329.63
const N4 = 349.23
const N5 = 392.00
const N6 = 440.00
const N1H = 523.25
const erhuBeat = 1.15

function buildErquanPhrase(): readonly ErhuNote[] {
  const b = erhuBeat
  const raw: readonly [number, number, number, number, boolean?, number?, number?, number?][] = [
    // Bar 1 (pickup, p, subtle sanban sigh): 6 5 6 4 3
    [N6, 0.3, 0.3, 0.62],
    [N5, 0.28, 0.28, 0.6, true],
    [N6, 0.28, 0.28, 0.62, true],
    [N4, 0.3, 0.3, 0.58, true],
    [N3, 0.34, 0.34, 0.55, true],
    // Bar 2 (crescendo <, unhurried hold): 2 - 2. 3 1 1 2
    [N2, 2.25, 2.25, 0.68],
    [N2, 0.8, 0.8, 0.74],
    [N3, 0.26, 0.26, 0.78, true, N2],
    [N1, 0.52, 0.52, 0.8],
    [N1, 0.26, 0.26, 0.82],
    [N2, 0.26, 0.26, 0.84, true],
    // Bar 3 (mf, main theme, clear ',' breath): 3. 5 , 6 5 6 5 6 1'
    [N3, 1.5, 1.5, 0.9, false, N2],
    [N5, 0.4, 0.52, 0.88, true],
    [N6, 0.5, 0.5, 0.95],
    [N5, 0.5, 0.5, 0.9, true],
    [N6, 0.25, 0.25, 0.88, true],
    [N5, 0.25, 0.25, 0.86, true],
    [N6, 0.25, 0.25, 0.9, true],
    [N1H, 0.25, 0.25, 0.96, true],
    // Bar 4 (signature slides & trill): 5. 3 5 5 3 2 6(tr) 5 6 1 2
    [N5, 0.75, 0.75, 0.94],
    [N3, 0.25, 0.25, 0.86, true, N5],
    [N5, 0.5, 0.5, 0.92],
    [N5, 0.25, 0.25, 0.9],
    [N3, 0.25, 0.25, 0.84, true, N5],
    [N2, 0.5, 0.5, 0.82],
    [N6, 0.5, 0.5, 0.9, true, undefined, N1H],
    [N5, 0.25, 0.25, 0.85, true],
    [N6, 0.25, 0.25, 0.84, true],
    [N1, 0.25, 0.25, 0.82, true],
    [N2, 0.25, 0.25, 0.84, true],
    // Bar 5 → Bar 6 resolution: 3. 5 2.351' 6235 | 1 -
    [N3, 1.5, 1.5, 0.9, false, N2],
    [N5, 0.5, 0.5, 0.88, true],
    [N2, 0.375, 0.375, 0.84],
    [N3, 0.125, 0.125, 0.86, true],
    [N5, 0.25, 0.25, 0.9, true],
    [N1H, 0.25, 0.25, 0.96, true],
    [N6, 0.25, 0.25, 0.88, true],
    [N2, 0.25, 0.25, 0.82, true],
    [N3, 0.25, 0.25, 0.8, true],
    [N5, 0.25, 0.25, 0.78, true],
    [N1, 2.4, 2.4, 0.76],
  ]
  let cursor = 0
  return raw.map(([freq, durBeats, advanceBeats, gain, slur, glideFrom, trillFreq]) => {
    const note: ErhuNote = {
      freq,
      offset: cursor * b,
      dur: durBeats * b,
      gain,
      ...(slur ? { slur } : {}),
      ...(glideFrom !== undefined ? { glideFrom } : {}),
      ...(trillFreq !== undefined ? { trillFreq } : {}),
    }
    cursor += advanceBeats
    return note
  })
}

// Public-domain opening (Bars 1–6) of Abing's《二泉映月》 (Yang Yinliu 1=G 15-string score, transposed to 1=C4).
export const erquanPhrase: readonly ErhuNote[] = buildErquanPhrase()
const lastErhuNote = erquanPhrase[erquanPhrase.length - 1]
export const erhuDuration = lastErhuNote.offset + lastErhuNote.dur + 0.35

type PauseCue = 'zip' | 'page'
type TimerHandle = ReturnType<typeof setTimeout>

export class Sounds {
  private context?: AudioContext
  private master?: GainNode
  private limiter?: DynamicsCompressorNode
  private music?: Music
  private trailBgm?: TrailBgm
  private trailBgmUrl?: string
  private climaxPlayback?: { startAt: number, offset: number, duration: number, url: string }
  private erhuActiveUntil = -1
  private noise?: AudioBuffer
  private playing = new Set<AudioScheduledSourceNode>()
  private erhuStop?: () => void
  private climaxStop?: () => void
  private readingMode = false
  private voiceDuck = false
  private turnRawPromise?: Promise<ArrayBuffer | undefined>
  private turnBufferPromise?: Promise<AudioBuffer | undefined>
  private turnFetchAttempts = 0
  private turnDecodeFailed = false
  private readonly maxTurnFetchAttempts = 2
  private turnTag?: 'forward' | 'back'
  private lastStrideStep = -1
  private lastFootstepTime = -1
  private lastNightMode?: boolean
  private lastChangeAt = -1
  private scooterOsc?: OscillatorNode
  private scooterFilter?: BiquadFilterNode
  private scooterGain?: GainNode
  private scooterLfo?: OscillatorNode
  private scooterLfoGain?: GainNode
  private scooterNoise?: AudioBufferSourceNode
  private scooterNoiseFilter?: BiquadFilterNode
  private scooterNoiseGain?: GainNode
  private scooterWhine?: OscillatorNode
  private scooterWhineGain?: GainNode
  private suspendTimer?: TimerHandle
  private paused = false
  private silent = false
  private lastTrailBgmDesired = false
  musicMuted = false

  get ready(): boolean {
    if (this.silent || this.paused || this.suspendTimer !== undefined)
      return false
    if (!this.context || !this.master || this.context.state !== 'running')
      return false
    if (this.musicMuted)
      return true
    if (!this.music)
      return false
    if (this.trailBgm?.active && this.lastTrailBgmDesired && !this.trailBgm.playback.playing)
      return false
    return true
  }

  unlockGesture(game: Journey) {
    if (this.ready)
      return
    this.unlock()
    const ctx = this.context
    if (!ctx || !this.master || this.paused || this.silent || this.musicMuted)
      return
    const wantTrailBgm = game.phase === 'trail' || (game.phase === 'turn' && game.returning && game.turn < 0.45)
    if (!wantTrailBgm || !this.canUseTrailBgm(ctx))
      return
    if (!this.trailBgm) {
      const url = resolveTrailBgmUrl()
      if (url) {
        this.trailBgm = new TrailBgm(ctx, this.master, url)
        this.trailBgmUrl = url
      }
    }
    if (!this.trailBgm?.active)
      return
    this.lastTrailBgmDesired = true
    const edgeProximity = game.phase === 'trail'
      ? (game.atEdge ? 1 : Math.max(0, Math.min(1, (6 - (stations.threshold - game.x)) / 6)))
      : 0
    this.trailBgm.sync({
      active: true,
      muted: this.musicMuted,
      edgeProximity,
      reading: this.readingMode,
      voice: this.voiceDuck,
    })
  }

  get muted() {
    return this.silent
  }

  set muted(value: boolean) {
    this.silent = value
    if (value)
      this.pause()
  }

  setMusicMuted(value: boolean) {
    this.musicMuted = value
    this.music?.setMuted(value)
    if (value)
      this.trailBgm?.sync({ active: false, muted: true, edgeProximity: 0, reading: this.readingMode, voice: this.voiceDuck })
  }

  setReadingMode(active: boolean) {
    this.readingMode = active
  }

  setVoiceDuck(active: boolean) {
    this.voiceDuck = active
  }

  getLyricPlayback(): LyricPlaybackState | null {
    if (!this.context || this.muted || this.musicMuted || this.paused)
      return null
    const now = this.context.currentTime
    const climax = this.climaxPlayback
    if (climax && isDefaultTurnClimaxUrl(climax.url)) {
      const elapsed = now - climax.startAt
      if (elapsed >= 0 && elapsed < climax.duration) {
        const remaining = climax.duration - elapsed
        return {
          trackId: 'climax',
          currentTime: climax.offset + elapsed,
          fadingOut: remaining <= 1.2,
        }
      }
    }
    if (this.trailBgm && isDefaultTrailBgmUrl(this.trailBgmUrl)) {
      const pb = this.trailBgm.playback
      if (pb.playing) {
        const erhuPlaying = this.erhuStop !== undefined && now < this.erhuActiveUntil
        return {
          trackId: 'trail',
          currentTime: pb.currentTime,
          fadingOut: erhuPlaying,
        }
      }
    }
    return null
  }

  private canUseTrailBgm(ctx: AudioContext) {
    return Boolean(resolveTrailBgmUrl())
      && typeof globalThis.Audio === 'function'
      && typeof ctx.createMediaElementSource === 'function'
  }

  private duckBgm(duration: number, ratio?: number) {
    this.music?.duck(duration, ratio)
    this.trailBgm?.duck(duration, ratio)
  }

  private ensureMaster(context: AudioContext, initialGain: number) {
    if (!this.master) {
      this.master = context.createGain()
      this.master.gain.value = initialGain
      const limiter = context.createDynamicsCompressor()
      limiter.threshold.value = -3
      limiter.knee.value = 6
      limiter.ratio.value = 20
      limiter.attack.value = 0.003
      limiter.release.value = 0.1
      this.limiter = limiter
      this.master.connect(limiter).connect(context.destination)
      return true
    }
    return false
  }

  unlock() {
    if (this.muted || !globalThis.AudioContext)
      return
    const context = this.context ??= new globalThis.AudioContext()
    if (this.ensureMaster(context, 1)) {
      this.paused = false
    }
    else if (this.paused) {
      this.paused = false
      if (this.suspendTimer !== undefined) {
        globalThis.clearTimeout(this.suspendTimer)
        this.suspendTimer = undefined
      }
      const now = context.currentTime
      this.master!.gain.cancelScheduledValues(now)
      this.master!.gain.setTargetAtTime(1, now, 0.02)
    }
    if (context.state === 'suspended')
      void context.resume().catch(e => this.report(context, e))
    if (this.turnRawPromise && !this.turnBufferPromise && !this.turnDecodeFailed)
      void this.loadTurnBuffer(context)
  }

  sync(game: Journey) {
    const ctx = this.context
    if (!ctx || !this.master || this.paused || this.muted)
      return
    const now = ctx.currentTime

    if (this.lastNightMode === undefined) {
      this.lastNightMode = game.nightMode
    }
    else if (this.lastNightMode !== game.nightMode) {
      this.lastNightMode = game.nightMode
      if (this.lastChangeAt < 0 || now - this.lastChangeAt >= 0.25)
        this.play('change')
    }

    // Catch up camera transition audio when a turn starts before the first user gesture (e.g. ?preview=turn).
    if (game.phase !== 'turn') {
      this.turnTag = undefined
    }
    else if (!game.returning && this.turnTag !== 'forward' && game.turn < 0.85) {
      this.turnTag = 'forward'
      this.playTurnClimax(ctx, game.turn)
    }
    else if (game.returning && this.turnTag !== 'back' && game.turn > 0.15) {
      this.turnTag = 'back'
      this.playTurnBack(ctx, 1 - game.turn)
    }

    // Soft stride-synced footsteps across trail, meadow, and home interior.
    if (game.phase !== 'turn' && game.grounded && !game.riding && !game.inSea && !game.climbing && game.run > 0.25) {
      const stepIndex = Math.floor(game.stride / Math.PI)
      if (this.lastStrideStep >= 0 && stepIndex !== this.lastStrideStep && (this.lastFootstepTime < 0 || now - this.lastFootstepTime >= 0.2)) {
        this.playFootstep(ctx, game, stepIndex)
        this.lastFootstepTime = now
      }
      this.lastStrideStep = stepIndex
    }
    else {
      this.lastStrideStep = -1
    }

    this.syncScooter(ctx, game)

    if (this.musicMuted)
      return
    if (!this.trailBgm && this.canUseTrailBgm(ctx)) {
      const url = resolveTrailBgmUrl()
      if (url) {
        this.trailBgm = new TrailBgm(ctx, this.master, url)
        this.trailBgmUrl = url
      }
    }
    const useTrailBgm = Boolean(this.trailBgm?.active)
      && (game.phase === 'trail' || (game.phase === 'turn' && game.returning && game.turn < 0.45))
    this.lastTrailBgmDesired = useTrailBgm
    if (this.trailBgm) {
      const edgeProximity = game.phase === 'trail'
        ? (game.atEdge ? 1 : Math.max(0, Math.min(1, (6 - (stations.threshold - game.x)) / 6)))
        : 0
      this.trailBgm.sync({
        active: useTrailBgm,
        muted: this.musicMuted,
        edgeProximity,
        reading: this.readingMode,
        voice: this.voiceDuck,
      })
    }
    if (!this.music) {
      this.music = new Music(ctx, this.master, this.noiseBuffer(ctx))
      this.music.setMuted(false)
    }
    this.music.sync(game, useTrailBgm)
  }

  pause(cue?: boolean | PauseCue) {
    const pauseCue: PauseCue | undefined = cue === true ? 'zip' : cue === false ? undefined : cue
    if (pauseCue && !this.muted && globalThis.AudioContext) {
      const context = this.context ??= new globalThis.AudioContext()
      if (this.ensureMaster(context, 0))
        this.paused = true
      if (this.suspendTimer !== undefined) {
        globalThis.clearTimeout(this.suspendTimer)
        this.suspendTimer = undefined
      }
      if (context.state === 'suspended')
        void context.resume().catch(e => this.report(context, e))
      if (pauseCue === 'zip')
        this.playZip(context, context.destination)
      else
        this.playPage(context, context.destination)
      if (!this.paused) {
        this.paused = true
        const now = context.currentTime
        this.master!.gain.cancelScheduledValues(now)
        this.master!.gain.setTargetAtTime(0, now, 0.016)
        this.silenceScooter(now)
      }
      const tailMs = (pauseCue === 'zip' ? 0.24 : 0.22) * 1000 + 50
      this.suspendTimer = globalThis.setTimeout(() => {
        this.suspendTimer = undefined
        this.trailBgm?.pause()
        if (this.muted)
          this.stop()
        void context.suspend().catch(e => this.report(context, e))
      }, tailMs)
      return
    }
    const context = this.context
    if (!context || !this.master || this.paused)
      return
    this.paused = true
    const now = context.currentTime
    // Fade both buses before freezing the audio clock, including note tails.
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0, now, 0.016)
    this.silenceScooter(now)
    if (this.suspendTimer !== undefined)
      globalThis.clearTimeout(this.suspendTimer)
    this.suspendTimer = globalThis.setTimeout(() => {
      this.suspendTimer = undefined
      this.trailBgm?.pause()
      if (this.muted)
        this.stop()
      void context.suspend().catch(e => this.report(context, e))
    }, 120)
  }

  private report(context: AudioContext, e: unknown) {
    // A pending resume can reject if the page unmounted in the meantime.
    if (context === this.context && context.state !== 'closed')
      console.warn(e)
  }

  private noiseBuffer(ctx: AudioContext) {
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      let seed = 0x12345678
      for (let i = 0; i < data.length; i++) {
        seed ^= seed << 13
        seed ^= seed >>> 17
        seed ^= seed << 5
        data[i] = ((seed >>> 0) / 0x80000000) - 1
      }
    }
    return this.noise
  }

  private start(source: AudioScheduledSourceNode, startAt: number, end: number, ...nodes: AudioNode[]) {
    this.playing.add(source)
    source.onended = () => {
      this.playing.delete(source)
      source.disconnect()
      for (const node of nodes)
        node.disconnect()
    }
    source.start(startAt)
    source.stop(Math.max(end, startAt + 0.01))
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    fromFreq: number,
    toFreq: number,
    startAt: number,
    duration: number,
    volume: number,
    attackRatio = 0.08,
  ) {
    const end = startAt + duration
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(Math.max(20, fromFreq), startAt)
    if (toFreq !== fromFreq)
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), end)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(volume, startAt + Math.min(duration * attackRatio, 0.04))
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(env).connect(dest)
    this.start(osc, startAt, end + 0.01, env)
  }

  private playArpeggio(
    ctx: AudioContext,
    dest: AudioNode,
    notes: readonly number[],
    startAt: number,
    spacing: number,
    noteDur: number,
    finalDur: number,
    volume: number,
    primaryType: OscillatorType = 'triangle',
    shimmer = true,
  ) {
    notes.forEach((freq, i) => {
      const at = startAt + i * spacing
      const isLast = i === notes.length - 1
      const dur = isLast ? finalDur : noteDur
      const gain = isLast ? volume * 1.05 : volume * (0.88 + 0.04 * i)
      this.playTone(ctx, dest, isLast && shimmer ? 'sine' : primaryType, freq, freq, at, dur, gain, 0.06)
      if (shimmer)
        this.playTone(ctx, dest, 'sine', freq * 2, freq * 2, at, dur * 0.6, gain * 0.22, 0.05)
    })
  }

  private playNoiseSweep(
    ctx: AudioContext,
    dest: AudioNode,
    fromFreq: number,
    midFreq: number,
    toFreq: number,
    q: number,
    startAt: number,
    duration: number,
    volume: number,
    attackRatio = 0.14,
  ) {
    const end = startAt + duration
    const source = ctx.createBufferSource()
    source.buffer = this.noiseBuffer(ctx)
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(Math.max(40, fromFreq), startAt)
    if (midFreq !== fromFreq && midFreq !== toFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, midFreq), startAt + duration * 0.48)
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), end)
    }
    else if (toFreq !== fromFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), end)
    }
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(volume, startAt + duration * attackRatio)
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    source.connect(filter).connect(env).connect(dest)
    this.start(source, startAt, end + 0.01, filter, env)
  }

  private syncScooter(ctx: AudioContext, game: Journey) {
    const active = game.riding && !game.inSea && game.phase !== 'turn' && !this.paused && !this.muted
    if (!active && !this.scooterGain)
      return
    const now = ctx.currentTime
    if (active && !this.scooterOsc && this.master) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = 115
      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.value = 1.8
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 3
      lfo.connect(lfoGain).connect(osc.detune)
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 320
      const gain = ctx.createGain()
      gain.gain.value = 0
      osc.connect(filter).connect(gain).connect(this.master)

      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer(ctx)
      noise.loop = true
      const noiseFilter = ctx.createBiquadFilter()
      noiseFilter.type = 'bandpass'
      noiseFilter.frequency.value = 520
      noiseFilter.Q.value = 1.1
      const noiseGain = ctx.createGain()
      noiseGain.gain.value = 0
      noise.connect(noiseFilter).connect(noiseGain).connect(this.master)

      const whine = ctx.createOscillator()
      whine.type = 'sine'
      whine.frequency.value = 900
      const whineGain = ctx.createGain()
      whineGain.gain.value = 0
      whine.connect(whineGain).connect(this.master)

      osc.start()
      lfo.start()
      noise.start()
      whine.start()
      this.scooterOsc = osc
      this.scooterFilter = filter
      this.scooterGain = gain
      this.scooterLfo = lfo
      this.scooterLfoGain = lfoGain
      this.scooterNoise = noise
      this.scooterNoiseFilter = noiseFilter
      this.scooterNoiseGain = noiseGain
      this.scooterWhine = whine
      this.scooterWhineGain = whineGain
    }
    if (!this.scooterOsc || !this.scooterGain || !this.scooterNoiseFilter || !this.scooterNoiseGain || !this.scooterWhine || !this.scooterWhineGain)
      return
    const moving = active && game.run > 0.06
    this.scooterOsc.frequency.setTargetAtTime(115 + 75 * game.run, now, 0.06)
    this.scooterGain.gain.setTargetAtTime(moving ? 0.015 * game.run : 0, now, active ? 0.06 : 0.05)
    this.scooterNoiseFilter.frequency.setTargetAtTime(480 + 180 * game.run, now, 0.06)
    this.scooterNoiseGain.gain.setTargetAtTime(moving ? 0.02 * game.run : 0, now, active ? 0.06 : 0.05)
    this.scooterWhine.frequency.setTargetAtTime(900 + 700 * game.run, now, 0.06)
    this.scooterWhineGain.gain.setTargetAtTime(moving ? 0.005 * game.run : 0, now, active ? 0.06 : 0.05)
  }

  private silenceScooter(now: number) {
    for (const node of [this.scooterGain, this.scooterNoiseGain, this.scooterWhineGain]) {
      if (!node)
        continue
      node.gain.cancelScheduledValues(now)
      node.gain.setTargetAtTime(0, now, 0.015)
    }
  }

  private disposeScooter() {
    for (const source of [this.scooterOsc, this.scooterLfo, this.scooterNoise, this.scooterWhine]) {
      if (!source)
        continue
      try {
        source.stop()
      }
      catch {}
      source.disconnect()
    }
    for (const node of [this.scooterFilter, this.scooterGain, this.scooterLfoGain, this.scooterNoiseFilter, this.scooterNoiseGain, this.scooterWhineGain])
      node?.disconnect()
    this.scooterOsc = undefined
    this.scooterFilter = undefined
    this.scooterGain = undefined
    this.scooterLfo = undefined
    this.scooterLfoGain = undefined
    this.scooterNoise = undefined
    this.scooterNoiseFilter = undefined
    this.scooterNoiseGain = undefined
    this.scooterWhine = undefined
    this.scooterWhineGain = undefined
  }

  stop() {
    this.erhuStop?.()
    this.erhuStop = undefined
    this.erhuActiveUntil = -1
    this.climaxStop?.()
    this.climaxStop = undefined
    this.climaxPlayback = undefined
    this.turnTag = undefined
    this.lastStrideStep = -1
    this.lastFootstepTime = -1
    this.lastNightMode = undefined
    this.lastChangeAt = -1
    this.disposeScooter()
    this.trailBgm?.stop()
    this.music?.dispose()
    this.music = undefined
    for (const source of this.playing) {
      try {
        source.stop()
      }
      catch {}
      source.disconnect()
    }
    this.playing.clear()
  }

  private playFootstep(ctx: AudioContext, game: Journey, stepIndex: number) {
    if (!this.master)
      return
    const now = ctx.currentTime
    const side = stepIndex % 2 === 0 ? 0.96 : 1.04
    const p = side * (0.96 + Math.random() * 0.08)
    const vol = 0.85 + Math.random() * 0.3
    const onBridge = game.phase === 'trail' && game.bridge > 0.5 && game.x >= stations.bridgeStart && game.x <= stations.bridgeEnd
    const onIce = game.phase === 'trail' && game.riverFrozen && game.x >= stations.fan && game.x <= stations.landing
    if (onBridge) {
      this.playTone(ctx, this.master, 'triangle', 225 * p, 125 * p, now, 0.06, 0.075 * vol, 0.08)
      this.playTone(ctx, this.master, 'sine', 460 * p, 260 * p, now, 0.04, 0.028 * vol, 0.08)
    }
    else if (onIce) {
      this.playTone(ctx, this.master, 'sine', 1450 * p, 920 * p, now, 0.045, 0.032 * vol, 0.08)
      this.playNoiseSweep(ctx, this.master, 2600 * p, 1900 * p, 1400 * p, 1.1, now, 0.055, 0.065 * vol, 0.14)
    }
    else if (game.phase === 'home') {
      this.playTone(ctx, this.master, 'sine', 190 * p, 110 * p, now, 0.055, 0.06 * vol, 0.08)
    }
    else if (game.phase === 'meadow') {
      this.playTone(ctx, this.master, 'sine', 105 * p, 65 * p, now, 0.075, 0.04 * vol, 0.12)
      this.playNoiseSweep(ctx, this.master, 650 * p, 520 * p, 320 * p, 0.7, now, 0.075, 0.055 * vol, 0.18)
    }
    else {
      this.playTone(ctx, this.master, 'sine', 130 * p, 70 * p, now, 0.065, 0.065 * vol, 0.1)
      this.playNoiseSweep(ctx, this.master, 520 * p, 420 * p, 240 * p, 0.7, now, 0.065, 0.045 * vol, 0.16)
    }
  }

  private playZip(ctx: AudioContext, dest: AudioNode) {
    const start = ctx.currentTime
    const duration = 0.24
    const end = start + duration
    const source = ctx.createBufferSource()
    source.buffer = this.noiseBuffer(ctx)
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.8
    filter.frequency.setValueAtTime(2400, start)
    filter.frequency.exponentialRampToValueAtTime(5800, start + duration * 0.82)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)
    for (let i = 0; i < 14; i++) {
      const t = start + i * 0.014
      env.gain.linearRampToValueAtTime(i === 13 ? 0.48 : 0.38, t + 0.003)
      env.gain.linearRampToValueAtTime(0.04, t + 0.013)
    }
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    source.connect(filter).connect(env).connect(dest)
    this.start(source, start, end + 0.01, filter, env)
    this.playTone(ctx, dest, 'sine', 3200, 2600, start + 0.185, 0.055, 0.075, 0.08)
  }

  private playPage(ctx: AudioContext, dest: AudioNode) {
    const start = ctx.currentTime
    this.playNoiseSweep(ctx, dest, 1400, 2600, 900, 0.6, start, 0.22, 0.3, 0.22)
  }

  private playErhu(ctx: AudioContext, start: number) {
    this.erhuStop?.()
    const total = erhuDuration
    const end = start + total
    this.erhuActiveUntil = end
    this.duckBgm(total, 0.16)

    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, start)
    out.gain.linearRampToValueAtTime(0.28, start + 0.16)
    out.gain.setValueAtTime(0.28, end - 1.2)
    out.gain.exponentialRampToValueAtTime(0.0001, end)

    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 180

    const woodBody = ctx.createBiquadFilter()
    woodBody.type = 'peaking'
    woodBody.frequency.value = 820
    woodBody.Q.value = 1.6
    woodBody.gain.value = 4.5

    const snakeskin = ctx.createBiquadFilter()
    snakeskin.type = 'peaking'
    snakeskin.frequency.value = 1550
    snakeskin.Q.value = 2.8
    snakeskin.gain.value = 7.5

    const warmRoll = ctx.createBiquadFilter()
    warmRoll.type = 'lowpass'
    warmRoll.frequency.value = 2900
    warmRoll.Q.value = 0.7

    const saw = ctx.createOscillator()
    saw.type = 'sawtooth'
    const tri = ctx.createOscillator()
    tri.type = 'triangle'
    const sawGain = ctx.createGain()
    sawGain.gain.value = 0.72
    const triGain = ctx.createGain()
    triGain.gain.value = 0.28

    // Subtle bow-rosin friction noise routed strictly through the erhu body filters.
    const rosin = ctx.createBufferSource()
    rosin.buffer = this.noiseBuffer(ctx)
    rosin.loop = true
    const rosinFilter = ctx.createBiquadFilter()
    rosinFilter.type = 'bandpass'
    rosinFilter.frequency.value = 2300
    rosinFilter.Q.value = 3.5
    const rosinGain = ctx.createGain()
    rosinGain.gain.value = 0.025

    const vibrato = ctx.createOscillator()
    vibrato.type = 'sine'
    vibrato.frequency.value = 5.1
    const vibDepth = ctx.createGain()
    vibDepth.gain.setValueAtTime(0, start)
    vibrato.connect(vibDepth)
    vibDepth.connect(saw.frequency)
    vibDepth.connect(tri.frequency)

    const bowEnv = ctx.createGain()
    bowEnv.gain.setValueAtTime(0.0001, start)
    for (let i = 0; i < erquanPhrase.length; i++) {
      const note = erquanPhrase[i]
      const { freq, offset, dur, gain, slur, glideFrom, trillFreq } = note
      const at = start + offset
      const noteEnd = at + dur

      if (glideFrom !== undefined) {
        const glideDur = Math.min(0.18, dur * 0.45)
        saw.frequency.setValueAtTime(glideFrom, at)
        saw.frequency.exponentialRampToValueAtTime(freq, at + glideDur)
        tri.frequency.setValueAtTime(glideFrom, at)
        tri.frequency.exponentialRampToValueAtTime(freq, at + glideDur)
      }
      else {
        saw.frequency.setValueAtTime(freq, at)
        tri.frequency.setValueAtTime(freq, at)
      }

      if (trillFreq !== undefined) {
        const t1 = at + dur * 0.24
        const t2 = at + dur * 0.46
        const t3 = at + dur * 0.66
        saw.frequency.setValueAtTime(freq, t1)
        saw.frequency.exponentialRampToValueAtTime(trillFreq, t2)
        saw.frequency.exponentialRampToValueAtTime(freq, t3)
        tri.frequency.setValueAtTime(freq, t1)
        tri.frequency.exponentialRampToValueAtTime(trillFreq, t2)
        tri.frequency.exponentialRampToValueAtTime(freq, t3)
      }

      // Dynamic delayed vibrato: gentle on fast passages, soulful bloom on held notes.
      vibDepth.gain.setValueAtTime(0, at)
      if (dur >= 0.7) {
        vibDepth.gain.linearRampToValueAtTime(freq * 0.013, at + Math.min(0.42, dur * 0.45))
        vibDepth.gain.setValueAtTime(freq * 0.012, noteEnd - Math.min(0.16, dur * 0.2))
        vibDepth.gain.linearRampToValueAtTime(0, noteEnd)
      }
      else {
        vibDepth.gain.linearRampToValueAtTime(freq * 0.004, at + dur * 0.55)
        vibDepth.gain.linearRampToValueAtTime(0, noteEnd)
      }

      const isFinal = i === erquanPhrase.length - 1
      const onset = slur ? gain * 0.58 : gain * 0.16
      const peak = gain * 0.96
      const sustain = gain * 0.84
      const next = erquanPhrase[i + 1]
      const breathGap = next && next.offset > offset + dur + 0.01
      const release = isFinal ? 0.0001 : breathGap ? 0.04 : next?.slur ? gain * 0.62 : gain * 0.24

      bowEnv.gain.setValueAtTime(Math.max(0.0001, onset), at)
      bowEnv.gain.linearRampToValueAtTime(peak, at + Math.min(0.09, dur * 0.26))
      if (isFinal) {
        bowEnv.gain.setValueAtTime(sustain, at + dur * 0.45)
        bowEnv.gain.exponentialRampToValueAtTime(release, noteEnd)
      }
      else {
        bowEnv.gain.setValueAtTime(sustain, at + dur * 0.72)
        bowEnv.gain.linearRampToValueAtTime(release, noteEnd)
        if (breathGap)
          bowEnv.gain.setValueAtTime(0.0001, start + next.offset)
      }
    }

    saw.connect(sawGain).connect(bowEnv)
    tri.connect(triGain).connect(bowEnv)
    rosin.connect(rosinFilter).connect(rosinGain).connect(bowEnv)
    bowEnv.connect(highpass).connect(woodBody).connect(snakeskin).connect(warmRoll).connect(out).connect(this.master!)

    const nodes: AudioNode[] = [out, highpass, woodBody, snakeskin, warmRoll, saw, tri, sawGain, triGain, rosin, rosinFilter, rosinGain, vibrato, vibDepth, bowEnv]
    const sources: AudioScheduledSourceNode[] = [saw, tri, rosin, vibrato]
    let stopped = false
    const cleanup = () => {
      if (stopped)
        return
      stopped = true
      for (const s of sources) {
        this.playing.delete(s)
        try {
          s.stop()
        }
        catch {}
      }
      for (const n of nodes)
        n.disconnect()
      if (this.erhuStop === cleanup) {
        this.erhuStop = undefined
        this.erhuActiveUntil = -1
      }
    }
    this.erhuStop = cleanup
    for (const s of sources) {
      this.playing.add(s)
      s.start(start)
      s.stop(end + 0.05)
    }
    saw.onended = cleanup
  }

  preloadTurnAudio(): Promise<ArrayBuffer | undefined> {
    const url = resolveTurnClimaxUrl()
    if (!url || typeof fetch !== 'function')
      return Promise.resolve(undefined)
    if (!this.turnRawPromise) {
      if (this.turnFetchAttempts >= this.maxTurnFetchAttempts)
        return Promise.resolve(undefined)
      this.turnFetchAttempts++
      const pending = fetch(url, { mode: 'cors' })
        .then(r => r.ok ? r.arrayBuffer() : undefined)
        .catch(() => undefined)
        .then((buf) => {
          if (!buf && this.turnRawPromise === pending && this.turnFetchAttempts < this.maxTurnFetchAttempts)
            this.turnRawPromise = undefined
          return buf
        })
      this.turnRawPromise = pending
    }
    return this.turnRawPromise
  }

  private async loadTurnBuffer(ctx: AudioContext): Promise<AudioBuffer | undefined> {
    if (!resolveTurnClimaxUrl() || this.turnDecodeFailed)
      return undefined
    if (!this.turnBufferPromise) {
      const pending = this.preloadTurnAudio()
        .then(async (buf) => {
          if (!buf)
            return undefined
          try {
            return await ctx.decodeAudioData(buf.slice(0))
          }
          catch {
            this.turnDecodeFailed = true
            return undefined
          }
        })
        .then((decoded) => {
          if (!decoded && !this.turnDecodeFailed && this.turnBufferPromise === pending && this.turnFetchAttempts < this.maxTurnFetchAttempts)
            this.turnBufferPromise = undefined
          return decoded
        })
      this.turnBufferPromise = pending
    }
    return this.turnBufferPromise
  }

  warmTurnAudio(): Promise<void> {
    if (this.muted || !resolveTurnClimaxUrl())
      return Promise.resolve()
    if (this.context)
      return this.loadTurnBuffer(this.context).then(() => undefined)
    return this.preloadTurnAudio().then(() => undefined)
  }

  private playTurnClimax(ctx: AudioContext, progress = 0) {
    this.climaxStop?.()
    this.trailBgm?.sweepOutForTurn()
    const climaxUrl = resolveTurnClimaxUrl()
    if (climaxUrl) {
      let cancelled = false
      let stopSource: (() => void) | undefined
      const cancel = () => {
        cancelled = true
        stopSource?.()
        if (this.climaxStop === cancel) {
          this.climaxStop = undefined
          this.climaxPlayback = undefined
        }
      }
      this.climaxStop = cancel
      void this.loadTurnBuffer(ctx).then((buffer) => {
        if (cancelled || !this.master || this.muted || this.paused)
          return
        if (!buffer) {
          this.playTurnSynthSwell(ctx, progress)
          return
        }
        const now = ctx.currentTime
        if (progress < 0.25)
          this.playNoiseSweep(ctx, this.master, 280, 960, 440, 0.75, now, 1.5, 0.14, 0.25)
        const elapsed = Math.max(0, progress) * 5.2
        const delay = Math.max(0, turnClimaxConfig.delaySec - elapsed)
        const extraOffset = Math.max(0, elapsed - turnClimaxConfig.delaySec)
        const desiredStart = resolveTurnClimaxStart()
        const offset = Math.min(desiredStart + extraOffset, Math.max(0, buffer.duration - 6))
        const dur = Math.min(turnClimaxConfig.durationSec, Math.max(4, buffer.duration - offset))
        const startAt = now + delay
        const source = ctx.createBufferSource()
        source.buffer = buffer
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, now)
        if (delay > 0)
          gain.gain.setValueAtTime(0.0001, startAt)
        gain.gain.linearRampToValueAtTime(turnClimaxConfig.volume, startAt + Math.min(turnClimaxConfig.fadeInSec, dur * 0.35))
        gain.gain.setValueAtTime(turnClimaxConfig.volume, Math.max(startAt + 0.5, startAt + dur - turnClimaxConfig.fadeOutSec))
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur)
        source.connect(gain).connect(this.master)
        this.music?.duck(Math.min(dur + delay, 16), 0.08)
        stopSource = () => {
          this.playing.delete(source)
          this.climaxPlayback = undefined
          try {
            source.stop()
          }
          catch {}
          source.disconnect()
          gain.disconnect()
        }
        source.onended = () => {
          stopSource?.()
          if (this.climaxStop === cancel) {
            this.climaxStop = undefined
            this.climaxPlayback = undefined
          }
        }
        this.climaxPlayback = { startAt, offset, duration: dur, url: climaxUrl }
        this.playing.add(source)
        source.start(startAt, offset, dur)
      })
      return
    }
    this.playTurnSynthSwell(ctx, progress)
  }

  private playTurnSynthSwell(ctx: AudioContext, progress = 0) {
    if (!this.master)
      return
    const now = ctx.currentTime
    const dur = Math.max(1.8, 5.2 * (1 - progress))
    const end = now + dur

    // Let Music's own 2-bar turn arpeggio lead harmonically; layer airy horizon wind and arrival bells.
    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuffer(ctx)
    wind.loop = true
    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'bandpass'
    windFilter.Q.value = 0.7
    windFilter.frequency.setValueAtTime(260, now)
    windFilter.frequency.exponentialRampToValueAtTime(1350, now + dur * 0.55)
    windFilter.frequency.exponentialRampToValueAtTime(520, end)
    const windEnv = ctx.createGain()
    windEnv.gain.setValueAtTime(0.0001, now)
    windEnv.gain.linearRampToValueAtTime(0.2, now + dur * 0.45)
    windEnv.gain.exponentialRampToValueAtTime(0.0001, end)
    wind.connect(windFilter).connect(windEnv).connect(this.master)

    // Golden arrival bell as the 3D meadow unfolds.
    const bellAt = now + Math.max(0.15, dur * 0.68)
    const bellDur = Math.max(0.8, end - bellAt + 0.35)
    const bellNodes: AudioNode[] = []
    const bellSources: AudioScheduledSourceNode[] = []
    for (const [freq, vol, delay] of [[1046.5, 0.11, 0], [1396.91, 0.09, 0.14]] as const) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, bellAt + delay)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, bellAt + delay)
      env.gain.linearRampToValueAtTime(vol, bellAt + delay + 0.025)
      env.gain.exponentialRampToValueAtTime(0.0001, bellAt + delay + bellDur)
      osc.connect(env).connect(this.master)
      bellNodes.push(osc, env)
      bellSources.push(osc)
    }

    const nodes: AudioNode[] = [wind, windFilter, windEnv, ...bellNodes]
    const sources: AudioScheduledSourceNode[] = [wind, ...bellSources]
    let stopped = false
    const cleanup = () => {
      if (stopped)
        return
      stopped = true
      for (const s of sources) {
        this.playing.delete(s)
        try {
          s.stop()
        }
        catch {}
      }
      for (const n of nodes)
        n.disconnect()
      if (this.climaxStop === cleanup)
        this.climaxStop = undefined
    }
    this.climaxStop = cleanup
    this.playing.add(wind)
    wind.start(now)
    wind.stop(end + 0.05)
    bellSources.forEach((osc, i) => {
      const delay = i * 0.14
      this.playing.add(osc)
      osc.start(bellAt + delay)
      osc.stop(bellAt + delay + bellDur + 0.02)
    })
    bellSources[bellSources.length - 1].onended = cleanup
  }

  private playTurnBack(ctx: AudioContext, progress = 0) {
    if (!this.master)
      return
    this.climaxStop?.()
    this.duckBgm(Math.max(1.2, 2.8 * (1 - progress)), 0.68)
    const now = ctx.currentTime
    const dur = Math.max(1.4, 3.0 * (1 - progress))
    const end = now + dur

    const wind = ctx.createBufferSource()
    wind.buffer = this.noiseBuffer(ctx)
    wind.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.7
    filter.frequency.setValueAtTime(1100, now)
    filter.frequency.exponentialRampToValueAtTime(320, end)
    const windEnv = ctx.createGain()
    windEnv.gain.setValueAtTime(0.0001, now)
    windEnv.gain.linearRampToValueAtTime(0.18, now + dur * 0.25)
    windEnv.gain.exponentialRampToValueAtTime(0.0001, end)
    wind.connect(filter).connect(windEnv).connect(this.master)

    const descending = [698.46, 523.25, 440.0, 349.23] // F5 -> C5 -> A4 -> F4
    const spacing = Math.min(0.42, (dur * 0.55) / descending.length)
    const sources: AudioScheduledSourceNode[] = [wind]
    const nodes: AudioNode[] = [wind, filter, windEnv]
    let stopped = false
    const cleanup = () => {
      if (stopped)
        return
      stopped = true
      for (const s of sources) {
        this.playing.delete(s)
        try {
          s.stop()
        }
        catch {}
      }
      for (const n of nodes)
        n.disconnect()
      if (this.climaxStop === cleanup)
        this.climaxStop = undefined
    }
    this.climaxStop = cleanup
    this.playing.add(wind)
    wind.start(now)
    wind.stop(end + 0.08)

    descending.forEach((freq, i) => {
      const at = now + 0.06 + i * spacing
      const noteEnd = Math.min(end, at + 0.95)
      const osc = ctx.createOscillator()
      osc.type = i % 2 === 0 ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(freq, at)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, at)
      env.gain.linearRampToValueAtTime(0.14 - i * 0.015, at + 0.035)
      env.gain.exponentialRampToValueAtTime(0.0001, noteEnd)
      osc.connect(env).connect(this.master!)
      sources.push(osc)
      nodes.push(osc, env)
      this.playing.add(osc)
      osc.start(at)
      osc.stop(noteEnd + 0.02)
    })
    wind.onended = cleanup
  }

  play(event: Effect) {
    const ctx = this.context
    if (!ctx || !this.master || this.muted || this.paused)
      return
    const dest = this.master
    const now = ctx.currentTime

    switch (event) {
      case 'jump':
        this.duckBgm(0.18, 0.78)
        this.playTone(ctx, dest, 'triangle', 340, 680, now, 0.18, 0.16, 0.09)
        this.playTone(ctx, dest, 'sine', 680, 1360, now, 0.14, 0.055, 0.08)
        return
      case 'land':
        this.playTone(ctx, dest, 'sine', 145, 58, now, 0.09, 0.22, 0.08)
        this.playNoiseSweep(ctx, dest, 450, 450, 180, 0.7, now, 0.08, 0.16, 0.12)
        return
      case 'star':
        this.duckBgm(0.48, 0.72)
        this.playArpeggio(ctx, dest, [880, 1046.5, 1396.91], now, 0.055, 0.22, 0.48, 0.18, 'sine', true)
        return
      case 'wind':
        this.duckBgm(1.05, 0.55)
        this.playNoiseSweep(ctx, dest, 380, 1350, 620, 0.6, now, 1.05, 0.4, 0.24)
        this.playTone(ctx, dest, 'triangle', 349.23, 349.23, now, 1.05, 0.045, 0.32)
        this.playTone(ctx, dest, 'sine', 523.25, 523.25, now, 1.05, 0.035, 0.32)
        return
      case 'grow':
        this.duckBgm(1.0, 0.6)
        this.playArpeggio(ctx, dest, [349.23, 440, 523.25, 659.25, 698.46], now, 0.075, 0.42, 0.7, 0.18, 'triangle', true)
        this.playNoiseSweep(ctx, dest, 320, 920, 1450, 0.6, now, 0.9, 0.16, 0.28)
        return
      case 'letter':
        this.duckBgm(0.55, 0.68)
        this.playNoiseSweep(ctx, dest, 1600, 1600, 900, 0.7, now, 0.11, 0.3, 0.18)
        this.playNoiseSweep(ctx, dest, 1600, 1600, 900, 0.7, now + 0.11, 0.12, 0.26, 0.18)
        this.playTone(ctx, dest, 'triangle', 523.25, 523.25, now + 0.09, 0.28, 0.15, 0.06)
        this.playTone(ctx, dest, 'sine', 783.99, 783.99, now + 0.19, 0.36, 0.18, 0.06)
        return
      case 'turn':
        this.turnTag = 'forward'
        this.playTurnClimax(ctx, 0)
        return
      case 'turnBack':
        this.turnTag = 'back'
        this.playTurnBack(ctx, 0)
        return
      case 'return':
        this.duckBgm(0.3, 0.72)
        this.playTone(ctx, dest, 'triangle', 329.63, 261.63, now, 0.3, 0.18, 0.09)
        this.playNoiseSweep(ctx, dest, 420, 420, 180, 0.7, now, 0.28, 0.2, 0.16)
        return
      case 'discover':
        this.duckBgm(0.7, 0.65)
        this.playArpeggio(ctx, dest, [349.23, 440, 523.25, 783.99], now, 0.065, 0.32, 0.5, 0.19, 'triangle', true)
        return
      case 'divergence':
        // Reading Steiner recoil click, escapement ratchets, deep bronze bell, and Nixie convergence chime.
        this.duckBgm(1.15, 0.52)
        this.playNoiseSweep(ctx, dest, 2200, 1400, 420, 0.85, now, 0.18, 0.24, 0.1)
        ;[0, 0.055, 0.11, 0.17].forEach((offset, i) => {
          this.playTone(ctx, dest, 'triangle', 1200 + i * 160, 420, now + offset, 0.045, 0.09, 0.12)
        })
        this.playTone(ctx, dest, 'sine', 146.83, 142.0, now + 0.16, 1.35, 0.19, 0.04)
        this.playTone(ctx, dest, 'triangle', 293.66, 290.0, now + 0.16, 1.05, 0.09, 0.05)
        this.playTone(ctx, dest, 'sine', 440, 440, now + 0.18, 0.85, 0.06, 0.06)
        this.playNoiseSweep(ctx, dest, 280, 960, 2200, 0.7, now + 0.16, 0.62, 0.16, 0.24)
        this.playArpeggio(ctx, dest, [587.33, 880, 1174.66], now + 0.24, 0.08, 0.36, 0.72, 0.13, 'sine', true)
        return
      case 'change':
        this.lastChangeAt = now
        this.duckBgm(0.5, 0.7)
        this.playArpeggio(ctx, dest, [523.25, 698.46, 880, 1046.5], now, 0.045, 0.22, 0.36, 0.18, 'sine', true)
        this.playNoiseSweep(ctx, dest, 1100, 2400, 1800, 0.6, now, 0.48, 0.14, 0.2)
        return
      case 'poke': {
        this.duckBgm(0.22, 0.82)
        const pitch = 0.97 + Math.random() * 0.06
        this.playTone(ctx, dest, 'triangle', 698.46 * pitch, 698.46 * pitch, now, 0.11, 0.16, 0.06)
        this.playTone(ctx, dest, 'sine', 880 * pitch, 880 * pitch, now + 0.055, 0.165, 0.17, 0.06)
        return
      }
      case 'check':
        this.duckBgm(0.24, 0.8)
        this.playTone(ctx, dest, 'sine', 783.99, 783.99, now, 0.13, 0.16, 0.06)
        this.playTone(ctx, dest, 'sine', 1046.5, 1046.5, now + 0.055, 0.24, 0.18, 0.06)
        this.playTone(ctx, dest, 'sine', 2093, 2093, now + 0.055, 0.18, 0.045, 0.05)
        return
      case 'zip':
        this.playZip(ctx, dest)
        return
      case 'page':
        this.playPage(ctx, dest)
        return
      case 'splash':
        this.duckBgm(0.52, 0.65)
        this.playTone(ctx, dest, 'sine', 260, 85, now, 0.14, 0.22, 0.07)
        this.playNoiseSweep(ctx, dest, 1800, 920, 340, 0.6, now, 0.52, 0.42, 0.09)
        ;[760, 980, 1240].forEach((freq, i) => {
          this.playTone(ctx, dest, 'sine', freq, freq * 1.18, now + 0.09 + i * 0.085, 0.09, 0.085, 0.1)
        })
        return
      case 'mount':
        this.duckBgm(0.32, 0.75)
        this.playArpeggio(ctx, dest, [587.33, 739.99, 880], now, 0.06, 0.15, 0.26, 0.17, 'triangle', false)
        return
      case 'dismount':
        this.duckBgm(0.28, 0.78)
        this.playTone(ctx, dest, 'sine', 180, 95, now, 0.06, 0.14, 0.08)
        this.playArpeggio(ctx, dest, [880, 698.46, 587.33], now + 0.02, 0.06, 0.15, 0.24, 0.16, 'triangle', false)
        return
      case 'coin':
        this.duckBgm(0.55, 0.68)
        this.playArpeggio(ctx, dest, [987.77, 1318.51, 1661.22, 1975.53, 2637.02], now, 0.055, 0.18, 0.33, 0.18, 'triangle', true)
        return
      case 'erhu':
        this.playErhu(ctx, now)
        return
      case 'door':
        this.duckBgm(0.48, 0.68)
        this.playTone(ctx, dest, 'triangle', 165, 90, now, 0.06, 0.14, 0.08)
        this.playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], now + 0.02, 0.065, 0.19, 0.3, 0.18, 'triangle', true)
        return
      case 'doorOut':
        this.duckBgm(0.42, 0.72)
        this.playTone(ctx, dest, 'triangle', 165, 90, now, 0.06, 0.12, 0.08)
        this.playArpeggio(ctx, dest, [1046.5, 783.99, 659.25, 523.25], now + 0.02, 0.065, 0.16, 0.25, 0.16, 'triangle', true)
        return
      case 'pin':
        this.playTone(ctx, dest, 'sine', 880, 880, now, 0.08, 0.13, 0.06)
        this.playTone(ctx, dest, 'sine', 1174.66, 1174.66, now + 0.045, 0.115, 0.15, 0.06)
        return
      case 'blocked':
        this.playTone(ctx, dest, 'triangle', 190, 130, now, 0.065, 0.17, 0.08)
        this.playTone(ctx, dest, 'triangle', 175, 120, now + 0.085, 0.075, 0.15, 0.08)
        return
      case 'tick': {
        const jitter = 0.92 + Math.random() * 0.16
        this.playTone(ctx, dest, 'sine', 640 * jitter, 460 * jitter, now, 0.065, 0.085, 0.08)
        return
      }
      case 'travel':
        this.playTone(ctx, dest, 'sine', 698.46, 698.46, now, 0.18, 0.15, 0.08)
        this.playTone(ctx, dest, 'sine', 1046.5, 1046.5, now + 0.08, 0.28, 0.16, 0.08)
        this.playNoiseSweep(ctx, dest, 500, 900, 1200, 0.6, now, 0.34, 0.16, 0.2)
    }
  }

  dispose() {
    if (this.suspendTimer !== undefined) {
      globalThis.clearTimeout(this.suspendTimer)
      this.suspendTimer = undefined
    }
    this.stop()
    this.trailBgm?.dispose()
    this.trailBgm = undefined
    this.trailBgmUrl = undefined
    this.master?.disconnect()
    this.master = undefined
    this.limiter?.disconnect()
    this.limiter = undefined
    void this.context?.close()
    this.context = undefined
    this.noise = undefined
    this.turnRawPromise = undefined
    this.turnBufferPromise = undefined
    this.turnFetchAttempts = 0
    this.turnDecodeFailed = false
  }
}
