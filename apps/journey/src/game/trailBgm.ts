import { trailBgmConfig } from './audioConfig'

type TimerHandle = ReturnType<typeof setTimeout>

export interface TrailBgmSync {
  active: boolean
  muted: boolean
  edgeProximity: number
  reading: boolean
  voice: boolean
}

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

export class TrailBgm {
  private readonly audio: HTMLAudioElement
  private readonly source: MediaElementAudioSourceNode
  private readonly filter: BiquadFilterNode
  private readonly envGain: GainNode
  private readonly duckGain: GainNode
  private readonly onError: () => void
  private pauseTimer?: TimerHandle
  private failed = false
  private disposed = false
  private fadingIn = true
  private sweepingOut = false
  private lastActive = false
  private lastMuted = true
  private lastTargetGain = -1
  private lastTargetCutoff = -1

  constructor(private readonly ctx: AudioContext, output: AudioNode, url: string) {
    this.audio = new globalThis.Audio()
    this.audio.crossOrigin = 'anonymous'
    this.audio.loop = true
    this.audio.preload = 'auto'
    this.audio.src = url

    this.source = ctx.createMediaElementSource(this.audio)
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = trailBgmConfig.normalCutoffHz
    this.filter.Q.value = 0.7

    this.envGain = ctx.createGain()
    this.envGain.gain.value = 0

    this.duckGain = ctx.createGain()
    this.duckGain.gain.value = 1

    this.source.connect(this.filter).connect(this.envGain).connect(this.duckGain).connect(output)

    this.onError = () => {
      this.failed = true
      this.clearPauseTimer()
      try {
        this.audio.pause()
      }
      catch {}
    }
    this.audio.addEventListener('error', this.onError)
  }

  get active(): boolean {
    return !this.failed && !this.disposed
  }

  get playback(): { playing: boolean, currentTime: number } {
    return {
      playing: this.active && this.lastActive && !this.lastMuted && !this.sweepingOut && !this.audio.paused && this.pauseTimer === undefined,
      currentTime: Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0,
    }
  }

  private clearPauseTimer() {
    if (this.pauseTimer !== undefined) {
      globalThis.clearTimeout(this.pauseTimer)
      this.pauseTimer = undefined
    }
  }

  private schedulePause(delayMs: number) {
    this.clearPauseTimer()
    this.pauseTimer = globalThis.setTimeout(() => {
      this.pauseTimer = undefined
      if (this.disposed)
        return
      try {
        this.audio.pause()
      }
      catch {}
    }, delayMs)
  }

  sync({ active, muted, edgeProximity, reading, voice }: TrailBgmSync) {
    if (!this.active)
      return
    const now = this.ctx.currentTime
    const shouldPlay = active && !muted

    if (!shouldPlay) {
      if (this.lastActive && !this.lastMuted && !this.sweepingOut) {
        this.envGain.gain.cancelScheduledValues(now)
        this.envGain.gain.setTargetAtTime(0, now, muted ? 0.035 : 0.14)
        this.schedulePause(muted ? 160 : 520)
      }
      else if (muted && this.pauseTimer === undefined && !this.audio.paused) {
        this.envGain.gain.cancelScheduledValues(now)
        this.envGain.gain.setTargetAtTime(0, now, 0.035)
        this.schedulePause(160)
      }
      this.lastActive = active
      this.lastMuted = muted
      this.lastTargetGain = 0
      this.fadingIn = true
      return
    }

    this.clearPauseTimer()
    const waking = !this.lastActive || this.lastMuted || this.fadingIn || this.sweepingOut
    this.sweepingOut = false
    this.fadingIn = false
    this.lastActive = active
    this.lastMuted = muted

    if (this.audio.paused) {
      try {
        const result = this.audio.play()
        if (result && typeof result.catch === 'function')
          void result.catch(() => {})
      }
      catch {}
    }

    const prox = clamp01(edgeProximity)
    const contextFactor = voice
      ? trailBgmConfig.voiceDuckGain
      : reading
        ? trailBgmConfig.readingDuckGain
        : 1
    const targetGain = trailBgmConfig.volume * lerp(1, trailBgmConfig.edgeProximityGain, prox) * contextFactor
    const targetCutoff = Math.min(
      lerp(trailBgmConfig.normalCutoffHz, trailBgmConfig.edgeProximityCutoffHz, prox),
      reading ? trailBgmConfig.readingCutoffHz : trailBgmConfig.normalCutoffHz,
    )

    if (waking || Math.abs(targetGain - this.lastTargetGain) > 0.002) {
      this.lastTargetGain = targetGain
      this.envGain.gain.cancelScheduledValues(now)
      this.envGain.gain.setTargetAtTime(targetGain, now, waking ? 0.35 : 0.15)
    }

    if (waking || Math.abs(targetCutoff - this.lastTargetCutoff) > 12) {
      this.lastTargetCutoff = targetCutoff
      this.filter.frequency.cancelScheduledValues(now)
      this.filter.frequency.setTargetAtTime(targetCutoff, now, waking ? 0.35 : 0.15)
    }
  }

  sweepOutForTurn() {
    if (!this.active)
      return
    this.sweepingOut = true
    this.fadingIn = true
    this.lastActive = false
    this.lastTargetGain = 0
    this.lastTargetCutoff = trailBgmConfig.turnCutoffHz
    const now = this.ctx.currentTime
    const dur = trailBgmConfig.turnFadeOutSec
    const currentGain = Math.max(0.0001, this.envGain.gain.value)
    const currentCutoff = Math.max(80, this.filter.frequency.value)

    this.envGain.gain.cancelScheduledValues(now)
    this.envGain.gain.setValueAtTime(currentGain, now)
    this.envGain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    this.filter.frequency.cancelScheduledValues(now)
    this.filter.frequency.setValueAtTime(currentCutoff, now)
    this.filter.frequency.exponentialRampToValueAtTime(trailBgmConfig.turnCutoffHz, now + dur)

    this.schedulePause(Math.ceil(dur * 1000) + 60)
  }

  duck(duration: number, ratio = duration < 0.5 ? 0.72 : 0.45) {
    if (!this.active)
      return
    const now = this.ctx.currentTime
    const gain = this.duckGain.gain
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(ratio, now, 0.015)
    gain.setTargetAtTime(1, now + Math.max(0.08, duration * 0.45), 0.22)
  }

  pause() {
    this.clearPauseTimer()
    this.fadingIn = true
    if (this.disposed)
      return
    try {
      this.audio.pause()
    }
    catch {}
  }

  stop() {
    this.clearPauseTimer()
    this.sweepingOut = false
    this.fadingIn = true
    this.lastActive = false
    this.lastTargetGain = 0
    this.lastTargetCutoff = trailBgmConfig.normalCutoffHz
    const now = this.ctx.currentTime
    this.envGain.gain.cancelScheduledValues(now)
    this.envGain.gain.setValueAtTime(0, now)
    this.duckGain.gain.cancelScheduledValues(now)
    this.duckGain.gain.setValueAtTime(1, now)
    this.filter.frequency.cancelScheduledValues(now)
    this.filter.frequency.setValueAtTime(trailBgmConfig.normalCutoffHz, now)
    if (this.disposed)
      return
    try {
      this.audio.pause()
      this.audio.currentTime = 0
    }
    catch {}
  }

  dispose() {
    if (this.disposed)
      return
    this.disposed = true
    this.clearPauseTimer()
    this.audio.removeEventListener('error', this.onError)
    try {
      this.audio.pause()
      this.audio.removeAttribute?.('src')
      this.audio.src = ''
    }
    catch {}
    this.source.disconnect()
    this.filter.disconnect()
    this.envGain.disconnect()
    this.duckGain.disconnect()
  }
}
