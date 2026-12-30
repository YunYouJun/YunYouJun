import type { Effect, Journey } from './journey'
import { turnClimaxConfig } from './audioConfig'
import { Music } from './music'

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

// A short gust, a rustle, a whistle or a glassy ping. No audio downloads.
const effects: Record<Effect, [number, number, number, number]> = {
  jump: [320, 860, 0.17, 0.052],
  land: [152, 76, 0.13, 0.18],
  star: [1020, 1840, 0.33, 0.078],
  wind: [490, 1450, 1.02, 0.17],
  grow: [170, 1310, 0.93, 0.12],
  letter: [1820, 520, 0.5, 0.11],
  turn: [200, 1250, 4.95, 0.12],
  return: [350, 150, 0.26, 0.09],
  discover: [780, 1130, 0.52, 0.065],
  change: [470, 2210, 0.49, 0.08],
  poke: [680, 1220, 0.2, 0.068],
  zip: [1900, 6100, 0.21, 0.13],
  splash: [1200, 240, 0.52, 0.17],
  mount: [587, 880, 0.24, 0.068],
  dismount: [740, 523, 0.22, 0.062],
  coin: [1175, 2093, 0.42, 0.078],
  erhu: [N1, N1H, erhuDuration, 0.09],
  door: [523, 1047, 0.45, 0.072],
}

export class Sounds {
  private context?: AudioContext
  private master?: GainNode
  private music?: Music
  private noise?: AudioBuffer
  private playing = new Set<AudioScheduledSourceNode>()
  private erhuStop?: () => void
  private climaxStop?: () => void
  private turnBufferPromise?: Promise<AudioBuffer | undefined>
  private suspendTimer?: number
  private paused = false
  private silent = false
  musicMuted = false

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
  }

  unlock() {
    if (this.muted || !window.AudioContext)
      return
    const context = this.context ??= new AudioContext()
    if (!this.master) {
      this.master = context.createGain()
      this.master.gain.value = 0
      this.master.connect(context.destination)
      this.paused = true
    }
    const resuming = this.paused
    if (resuming) {
      this.paused = false
      window.clearTimeout(this.suspendTimer)
      this.master.gain.setTargetAtTime(1, context.currentTime, 0.035)
    }
    if (resuming || context.state === 'suspended')
      void context.resume().catch(e => this.report(context, e))
  }

  sync(game: Journey) {
    if (!this.context || !this.master || this.paused || this.muted || this.musicMuted)
      return
    if (!this.music) {
      this.music = new Music(this.context, this.master, this.noiseBuffer(this.context))
      this.music.setMuted(false)
    }
    this.music.sync(game)
  }

  pause(zip = false) {
    if (zip) {
      this.unlock()
      this.play('zip')
    }
    const context = this.context
    if (!context || !this.master || this.paused)
      return
    this.paused = true
    // Fade both buses before freezing the audio clock, including note tails.
    this.master.gain.setTargetAtTime(0, context.currentTime, 0.016)
    this.suspendTimer = window.setTimeout(() => {
      if (this.muted)
        this.stop()
      void context.suspend().catch(e => this.report(context, e))
    }, zip ? effects.zip[2] * 1000 + 40 : 120)
  }

  private report(context: AudioContext, e: unknown) {
    // A pending resume can reject if the page unmounted in the meantime.
    if (context === this.context && context.state !== 'closed')
      console.warn(e)
  }

  private noiseBuffer(ctx: AudioContext) {
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++)
        data[i] = Math.random() * 2 - 1
    }
    return this.noise
  }

  private start(source: AudioScheduledSourceNode, end: number, ...nodes: AudioNode[]) {
    this.playing.add(source)
    source.onended = () => {
      this.playing.delete(source)
      source.disconnect()
      for (const node of nodes)
        node.disconnect()
    }
    source.start()
    source.stop(end)
  }

  stop() {
    this.erhuStop?.()
    this.erhuStop = undefined
    this.climaxStop?.()
    this.climaxStop = undefined
    this.music?.dispose()
    this.music = undefined
    for (const source of this.playing) {
      source.stop()
      source.disconnect()
    }
    this.playing.clear()
  }

  private playErhu(ctx: AudioContext, start: number) {
    this.erhuStop?.()
    const total = erhuDuration
    const end = start + total
    this.music?.duck(total)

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
      if (this.erhuStop === cleanup)
        this.erhuStop = undefined
    }
    this.erhuStop = cleanup
    for (const s of sources) {
      this.playing.add(s)
      s.start(start)
      s.stop(end + 0.05)
    }
    saw.onended = cleanup
  }

  private async loadTurnBuffer(ctx: AudioContext): Promise<AudioBuffer | undefined> {
    if (!turnClimaxConfig.url)
      return undefined
    if (!this.turnBufferPromise) {
      this.turnBufferPromise = fetch(turnClimaxConfig.url)
        .then(r => r.ok ? r.arrayBuffer() : undefined)
        .then(buf => buf ? ctx.decodeAudioData(buf) : undefined)
        .catch(() => undefined)
    }
    return this.turnBufferPromise
  }

  private playTurnClimax(ctx: AudioContext) {
    this.climaxStop?.()
    if (turnClimaxConfig.url) {
      let cancelled = false
      let stopSource: (() => void) | undefined
      const cancel = () => {
        cancelled = true
        stopSource?.()
        if (this.climaxStop === cancel)
          this.climaxStop = undefined
      }
      this.climaxStop = cancel
      void this.loadTurnBuffer(ctx).then((buffer) => {
        if (cancelled || !buffer || !this.master || this.muted || this.paused) {
          if (!buffer && !cancelled)
            this.playTurnSynthSwell(ctx)
          return
        }
        const queryStart = typeof window !== 'undefined'
          ? Number(new URLSearchParams(window.location.search).get('climaxStart'))
          : Number.NaN
        const desiredStart = Number.isFinite(queryStart) && queryStart >= 0 ? queryStart : turnClimaxConfig.startSec
        const offset = Math.min(desiredStart, Math.max(0, buffer.duration - 6))
        const dur = Math.min(turnClimaxConfig.durationSec, Math.max(4, buffer.duration - offset))
        const now = ctx.currentTime
        const source = ctx.createBufferSource()
        source.buffer = buffer
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(turnClimaxConfig.volume, now + Math.min(turnClimaxConfig.fadeInSec, dur * 0.35))
        gain.gain.setValueAtTime(turnClimaxConfig.volume, Math.max(now + 0.5, now + dur - turnClimaxConfig.fadeOutSec))
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)
        source.connect(gain).connect(this.master)
        this.music?.duck(Math.min(dur, 12))
        stopSource = () => {
          this.playing.delete(source)
          try {
            source.stop()
          }
          catch {}
          source.disconnect()
          gain.disconnect()
        }
        source.onended = () => {
          stopSource?.()
          if (this.climaxStop === cancel)
            this.climaxStop = undefined
        }
        this.playing.add(source)
        source.start(now, offset, dur)
      })
      return
    }
    this.playTurnSynthSwell(ctx)
  }

  private playTurnSynthSwell(ctx: AudioContext) {
    if (!this.master)
      return
    const now = ctx.currentTime
    const dur = 5.4
    const end = now + dur
    const chord = [174.61, 220.0, 261.63, 329.63, 392.0, 523.25] // Lush Fmaj9 sunset swell.
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.11, now + 1.8)
    gain.gain.setValueAtTime(0.105, now + 3.2)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(420, now)
    lp.frequency.exponentialRampToValueAtTime(2200, now + 2.4)
    lp.frequency.exponentialRampToValueAtTime(980, end)
    gain.connect(lp).connect(this.master)
    const oscs: OscillatorNode[] = []
    let stopped = false
    const cleanup = () => {
      if (stopped)
        return
      stopped = true
      for (const o of oscs) {
        this.playing.delete(o)
        try {
          o.stop()
        }
        catch {}
        o.disconnect()
      }
      gain.disconnect()
      lp.disconnect()
      if (this.climaxStop === cleanup)
        this.climaxStop = undefined
    }
    this.climaxStop = cleanup
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      osc.type = i < 2 ? 'triangle' : 'sine'
      osc.frequency.value = freq
      osc.detune.value = (i % 2 ? 1 : -1) * 5
      osc.connect(gain)
      this.playing.add(osc)
      oscs.push(osc)
      osc.start(now + i * 0.08)
      osc.stop(end + 0.05)
    })
    oscs[0].onended = cleanup
  }

  play(event: Effect) {
    const ctx = this.context
    if (!ctx || !this.master || this.muted || this.paused)
      return
    const [from, to, duration, volume] = effects[event]
    this.music?.duck(duration)
    const start = ctx.currentTime
    const end = start + duration
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    if (event === 'zip') {
      // Short noise pulses for the teeth, with a sharper final stop.
      for (let i = 0; i < 14; i++) {
        const t = start + i * 0.014
        envelope.gain.linearRampToValueAtTime(i === 13 ? volume * 1.5 : volume, t + 0.003)
        envelope.gain.linearRampToValueAtTime(volume * 0.1, t + 0.013)
      }
    }
    else {
      envelope.gain.linearRampToValueAtTime(volume, start + duration * (duration < 0.6 ? 0.055 : 0.38))
    }
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)
    // The opening zip must finish while the game bus fades to silence.
    envelope.connect(event === 'zip' ? ctx.destination : this.master)
    if (event === 'erhu') {
      this.playErhu(ctx, start)
      return
    }
    if (event === 'turn')
      this.playTurnClimax(ctx)
    if (event === 'mount' || event === 'dismount' || event === 'coin' || event === 'door') {
      const notes = event === 'coin'
        ? [988, 1319, 1568, 1976, 2637]
        : event === 'door'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [from, to]
      const spacing = event === 'coin' ? 0.058 : event === 'door' ? 0.07 : 0.085
      notes.forEach((freq, i) => {
        const at = start + i * spacing
        const stopAt = at + (event === 'coin' || event === 'door' ? (i === notes.length - 1 ? 0.36 : 0.16) : 0.15)
        const env = ctx.createGain()
        env.gain.setValueAtTime(0, at)
        env.gain.linearRampToValueAtTime(event === 'coin' ? volume * (i >= 2 ? 1.05 : 0.92) : volume, at + 0.01)
        env.gain.exponentialRampToValueAtTime(0.0001, stopAt)
        env.connect(this.master!)
        const osc = ctx.createOscillator()
        osc.type = event === 'coin' ? (i < 2 ? 'triangle' : 'sine') : (i === 1 ? 'sine' : 'triangle')
        osc.frequency.setValueAtTime(freq, at)
        osc.connect(env)
        this.playing.add(osc)
        osc.onended = () => {
          this.playing.delete(osc)
          osc.disconnect()
          env.disconnect()
        }
        osc.start(at)
        osc.stop(stopAt)
      })
      return
    }
    if (event === 'star' || event === 'jump' || event === 'discover' || event === 'poke') {
      const chirp = ctx.createOscillator()
      chirp.frequency.setValueAtTime(from, start)
      chirp.frequency.exponentialRampToValueAtTime(to, start + duration * 0.49)
      chirp.connect(envelope)
      this.start(chirp, end, envelope)
      return
    }
    const source = ctx.createBufferSource()
    source.buffer = this.noiseBuffer(ctx)
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + duration * 0.63)
    source.connect(filter).connect(envelope)
    this.start(source, end, filter, envelope)
  }

  dispose() {
    window.clearTimeout(this.suspendTimer)
    this.stop()
    this.master?.disconnect()
    this.master = undefined
    void this.context?.close()
    this.context = undefined
    this.noise = undefined
  }
}
