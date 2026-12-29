import type { Effect } from './journey'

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
}

export class Sounds {
  private context?: AudioContext
  private noise?: AudioBuffer
  private playing = new Set<AudioScheduledSourceNode>()
  muted = false

  unlock() {
    if (this.muted || !window.AudioContext)
      return
    const context = this.context ??= new AudioContext()
    if (context.state === 'suspended')
      void context.resume().catch(e => this.report(context, e))
  }

  pause() {
    const context = this.context
    if (context?.state === 'running')
      void context.suspend().catch(e => this.report(context, e))
  }

  private report(context: AudioContext, e: unknown) {
    // A pending resume can reject if the page unmounted in the meantime.
    if (context === this.context && context.state !== 'closed')
      console.warn(e)
  }

  private start(source: AudioScheduledSourceNode, end: number) {
    this.playing.add(source)
    source.onended = () => this.playing.delete(source)
    source.start()
    source.stop(end)
  }

  stop() {
    for (const source of this.playing)
      source.stop()
    this.playing.clear()
  }

  play(event: Effect) {
    const ctx = this.context
    if (!ctx || this.muted)
      return
    const [from, to, duration, volume] = effects[event]
    const start = ctx.currentTime
    const end = start + duration
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + duration * (duration < 0.6 ? 0.055 : 0.38))
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)
    envelope.connect(ctx.destination)
    if (event === 'star' || event === 'jump' || event === 'discover') {
      const chirp = ctx.createOscillator()
      chirp.frequency.setValueAtTime(from, start)
      chirp.frequency.exponentialRampToValueAtTime(to, start + duration * 0.49)
      chirp.connect(envelope)
      this.start(chirp, end)
      return
    }
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++)
        data[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + duration * 0.63)
    source.connect(filter).connect(envelope)
    this.start(source, end)
  }

  dispose() {
    this.stop()
    void this.context?.close()
    this.context = undefined
    this.noise = undefined
  }
}
