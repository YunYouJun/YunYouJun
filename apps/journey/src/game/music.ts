import type { Journey } from './journey'
import { stations } from './level'

export const bpm = { seaside: 78, flight: 100, warmth: 90, turn: 92, meadow: 72 }
export type Mood = keyof typeof bpm
type Scene = Pick<Journey, 'phase' | 'x'> & { returning?: boolean }

const baseMix = 0.85
const activeBgmGain = 0.62

export function moodFor({ phase, x, returning }: Scene): Mood {
  if (phase === 'home')
    return 'meadow'
  if (phase === 'turn' && returning)
    return 'warmth'
  if (phase !== 'trail')
    return phase
  if (x < stations.launch)
    return 'seaside'
  return x < stations.thesis ? 'flight' : 'warmth'
}

export function breezeFor(game: Scene) {
  if (game.phase === 'home')
    return undefined
  if (game.phase === 'meadow')
    return 'grass'
  if (game.phase === 'trail' && game.x < stations.exam)
    return 'sea'
}

// F major. A separate bass lets the three upper voices move by small steps.
const chords = {
  Fmaj7: [41, 48, 52, 57],
  Fadd9: [41, 48, 55, 57],
  Dm7: [38, 48, 53, 57],
  Bbmaj7: [46, 50, 53, 57],
  Gm7: [43, 50, 53, 58],
  Am7: [45, 48, 52, 55],
  Csus2: [36, 50, 55, 60],
  Cadd9: [36, 52, 55, 62],
} as const

// Melody entries are [eighth, MIDI pitch]. The opening A–C–G comes back
// displaced in flight and stretched over the strings at the thesis.
type Bar = [keyof typeof chords, [number, number][]]
const score: Record<Mood, Bar[]> = {
  seaside: [
    ['Fmaj7', [[0, 69], [3, 72], [5, 67]]],
    ['Dm7', [[0, 65], [4, 64], [5, 65]]],
    ['Bbmaj7', [[1, 69], [3, 72], [4, 74], [7, 69]]],
    ['Csus2', [[0, 67], [4, 62]]],
    ['Am7', [[0, 64], [2, 67], [3, 72]]],
    ['Dm7', [[1, 69], [4, 65], [6, 64]]],
    ['Gm7', [[0, 62], [2, 65], [5, 69]]],
    ['Cadd9', [[0, 67], [3, 64]]],
  ],
  flight: [
    ['Fadd9', [[1, 69], [2, 72], [4, 67], [6, 69]]],
    ['Am7', [[0, 72], [3, 76], [5, 74], [6, 72]]],
    ['Bbmaj7', [[0, 69], [2, 65], [5, 67], [7, 69]]],
    ['Csus2', [[0, 74], [4, 72]]],
    ['Dm7', [[1, 69], [2, 72], [4, 77], [7, 76]]],
    ['Am7', [[0, 72], [3, 69], [5, 67]]],
    ['Gm7', [[0, 65], [2, 67], [3, 69], [6, 74]]],
    ['Cadd9', [[0, 72], [3, 67], [6, 64]]],
  ],
  warmth: [
    ['Bbmaj7', [[0, 69], [4, 72], [7, 67]]],
    ['Am7', [[0, 64], [3, 67], [4, 69]]],
    ['Gm7', [[0, 70], [3, 69], [5, 65]]],
    ['Fmaj7', [[0, 64], [4, 60]]],
    ['Dm7', [[0, 65], [2, 69], [5, 72]]],
    ['Bbmaj7', [[0, 74], [4, 77], [6, 72]]],
    ['Csus2', [[1, 67], [3, 74], [5, 72]]],
    ['Fadd9', [[0, 69], [3, 67], [4, 65]]],
  ],
  // Two bars span the 5.2 s camera arc. The high C rings over the field.
  turn: [
    ['Csus2', [[0, 43], [1, 48], [2, 50], [3, 55], [4, 60], [5, 62], [6, 67]]],
    ['Fadd9', [[0, 69], [1, 72], [2, 77], [3, 79], [4, 81], [6, 84]]],
  ],
  meadow: [
    ['Fadd9', [[3, 72], [5, 79]]],
    ['Bbmaj7', []],
    ['Dm7', [[2, 81], [6, 77]]],
    ['Csus2', [[4, 74]]],
    ['Gm7', []],
    ['Am7', [[1, 76], [4, 72]]],
    ['Bbmaj7', [[5, 69]]],
    ['Fmaj7', []],
  ],
}

type Voice = 'piano' | 'bell' | 'bass' | 'pad'
interface Note {
  voice: Voice
  frequency: number
  volume: number
  duration: number
  offset: number
}

export function notesAt(mood: Mood, step: number, xiaoyun: boolean) {
  const bar = Math.floor(step / 8)
  const beat = step % 8
  const bars = score[mood]
  const notes: Note[] = []
  if (mood === 'turn' && bar >= bars.length)
    return notes
  const [name, melody] = bars[bar % bars.length]
  const chord = chords[name]
  const [root, low, mid, top] = chord
  const reprise = Math.floor(bar / bars.length) % 2 === 1
  const touch = 0.94 + 0.06 * Math.cos(step * 1.7 + bar * 0.3)
  function add(voice: Voice, midi: number, volume: number, duration: number, offset = 0) {
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    notes.push({ voice, frequency, volume: volume * touch, duration, offset })
  }

  if (mood === 'flight') {
    if (beat === 0 || beat === 4)
      add('bass', beat === 0 ? root : root + 7, 0.105, 1.05)
    else if (!reprise || beat !== 7)
      add('piano', (reprise ? [root, top, mid, low, root, low, mid] : [root, low, mid, top, root, mid, low, top])[beat], 0.052, 1.22)
  }
  else if (mood === 'seaside') {
    if (beat === 0 || beat === 2 || beat === 4)
      add('piano', chord[beat / 2], beat === 0 ? 0.102 : 0.064, 2.35)
    if (beat === 6 && bar % 2 === Number(reprise))
      add('bell', top + 12, 0.038, 1.9)
  }
  else if (beat === 0) {
    for (const pitch of chord)
      add('pad', pitch, mood === 'turn' ? 0.044 : 0.033, 360 / bpm[mood])
    if (mood === 'warmth') {
      add('piano', root, 0.098, 2.4)
      add('piano', mid, 0.058, 2.2, 0.028)
    }
  }
  else if (mood === 'warmth' && beat === 4) {
    add('piano', top, 0.071, 1.95)
  }

  const pitch = melody.find(([at]) => at === beat)?.[1]
  if (pitch !== undefined) {
    const bell = mood === 'meadow' || (mood === 'turn' && step >= 5) || (reprise && mood === 'warmth' && bar % 4 === 2)
    const swell = mood === 'turn' ? 0.7 + step / 40 : 1
    const octave = mood === 'meadow' && reprise ? -12 : 0
    add(bell ? 'bell' : 'piano', pitch + octave, (bell ? 0.054 : 0.127) * swell, mood === 'flight' ? 1.55 : 2.25, 0.012 * (1 + Math.sin(step)))
  }

  // Changing form never moves the accompaniment's clock.
  if (xiaoyun) {
    const answer = bar % 2 ? [[1, mid], [3, low]] : [[2, low], [5, mid], [7, top]]
    const echo = answer.find(([at]) => at === beat)?.[1]
    if (echo !== undefined)
      add('bell', echo + 24, 0.035, 1.48, 0.018)
  }
  return notes
}

interface Pulse {
  mood: Mood
  step: number
  time: number
  nextTime: number
}

// One render frame can queue at most one eighth. Even at 7 fps there is
// time to schedule ahead, and a stalled frame never replays missed beats.
export function nextPulse(previous: Pulse | undefined, mood: Mood, now: number): Pulse | undefined {
  const changed = previous?.mood !== mood
  const cut = changed && (mood === 'turn' || previous?.mood === 'turn')
  let time = previous?.nextTime ?? now + 0.04
  if (cut || time < now)
    time = now + 0.04
  if (time > now + 0.2)
    return
  const step = !previous || changed ? 0 : previous.step + 1
  const swing = mood === 'flight' ? 0.016 : 0.009
  return { mood, step, time, nextTime: time + 30 / bpm[mood] + (step % 2 ? -swing : swing) }
}

export class Music {
  private readonly mix: GainNode
  private readonly bgmGain: GainNode
  private readonly breeze: GainNode
  private readonly wind: AudioBufferSourceNode
  private readonly windFilter: BiquadFilterNode
  private readonly buses: AudioNode[]
  private readonly voices = new Set<OscillatorNode>()
  private pulse?: Pulse
  private muted = true
  private air?: ReturnType<typeof breezeFor>

  constructor(private ctx: AudioContext, output: AudioNode, noise: AudioBuffer) {
    this.mix = ctx.createGain()
    this.mix.gain.value = baseMix
    this.bgmGain = ctx.createGain()
    this.bgmGain.gain.value = 0
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -15
    compressor.knee.value = 12
    compressor.ratio.value = 2.5
    compressor.attack.value = 0.012
    compressor.release.value = 0.3
    this.mix.connect(compressor).connect(this.bgmGain).connect(output)

    const delay = ctx.createDelay()
    delay.delayTime.value = 0.31
    const soft = this.lowpass(1800)
    const feedback = ctx.createGain()
    feedback.gain.value = 0.24
    this.mix.connect(delay).connect(soft).connect(feedback)
    feedback.connect(delay)
    feedback.connect(compressor)

    this.breeze = ctx.createGain()
    this.breeze.gain.value = 0
    this.wind = ctx.createBufferSource()
    this.wind.buffer = noise
    this.wind.loop = true
    this.windFilter = this.lowpass(500)
    this.wind.connect(this.windFilter).connect(this.breeze).connect(compressor)
    this.wind.start()
    this.buses = [this.mix, delay, soft, feedback, compressor, this.bgmGain, this.wind, this.windFilter, this.breeze]
  }

  private lowpass(frequency: number) {
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    filter.Q.value = -3
    return filter
  }

  setMuted(muted: boolean) {
    if (this.muted === muted)
      return
    this.muted = muted
    const gain = this.bgmGain.gain
    const now = this.ctx.currentTime
    gain.cancelScheduledValues(now)
    if (muted && this.ctx.state === 'suspended')
      gain.setValueAtTime(0, now)
    else
      gain.setTargetAtTime(muted ? 0 : activeBgmGain, now, muted ? 0.025 : 0.12)
  }

  // Leave room for the attack of a cue, then ease back under its tail.
  duck(duration: number, ratio = duration < 0.5 ? 0.68 : 0.45) {
    const now = this.ctx.currentTime
    const gain = this.mix.gain
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(baseMix * ratio, now, 0.015)
    gain.setTargetAtTime(baseMix, now + Math.max(0.08, duration * 0.45), 0.18)
  }

  sync(game: Journey, suppressScore = false) {
    if (this.muted)
      return
    const now = this.ctx.currentTime
    const air = breezeFor(game)
    if (air !== this.air) {
      this.air = air
      this.breeze.gain.cancelScheduledValues(now)
      this.breeze.gain.setTargetAtTime(air === 'sea' ? 0.2 : air === 'grass' ? 0.12 : 0, now, 0.35)
    }
    if (suppressScore) {
      this.pulse = undefined
      return
    }
    const pulse = nextPulse(this.pulse, moodFor(game), now)
    if (!pulse)
      return
    this.pulse = pulse
    const { mood, step, time } = pulse
    if (air) {
      const cutoff = (air === 'sea' ? 480 : 780) + 160 * Math.sin(step * 0.33)
      this.windFilter.frequency.setTargetAtTime(cutoff, time, 0.45)
    }
    for (const note of notesAt(mood, step, game.form === 'xiaoyun'))
      this.play(note, time + note.offset, mood)
  }

  private play({ voice, frequency, volume, duration }: Note, start: number, mood: Mood) {
    const ctx = this.ctx
    const end = start + duration
    const pad = voice === 'pad'
    const attack = pad ? duration * (mood === 'turn' ? 0.46 : 0.32) : voice === 'bass' ? 0.013 : 0.019
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + attack)
    if (pad)
      envelope.gain.linearRampToValueAtTime(volume * 0.72, start + duration * 0.65)
    else
      envelope.gain.exponentialRampToValueAtTime(volume * 0.18, start + duration * 0.38)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)

    const cutoff = pad ? 740 : voice === 'bass' ? 880 : mood === 'flight' ? 2050 : 1580
    const filter = voice === 'bell' ? undefined : this.lowpass(cutoff)
    envelope.connect(filter ?? this.mix)
    filter?.connect(this.mix)

    // Let the upper partial die away before the body of the note.
    let remaining = 0
    const partial = (type: OscillatorType, ratio: number, weight: number, cents = 0) => {
      const source = ctx.createOscillator()
      source.type = type
      source.frequency.value = frequency * ratio
      source.detune.value = cents
      const level = ctx.createGain()
      level.gain.setValueAtTime(weight, start)
      if (ratio > 1)
        level.gain.exponentialRampToValueAtTime(0.001, start + duration * 0.55)
      source.connect(level).connect(envelope)
      this.voices.add(source)
      remaining++
      source.onended = () => {
        this.voices.delete(source)
        source.disconnect()
        level.disconnect()
        if (--remaining === 0) {
          envelope.disconnect()
          filter?.disconnect()
        }
      }
      source.start(start)
      source.stop(end)
    }

    if (pad) {
      partial('triangle', 1, 0.42, -4)
      partial('sine', 1, 0.58, 4)
    }
    else if (voice === 'bell') {
      partial('sine', 1, 1)
      partial('sine', 3, 0.048, 2)
    }
    else if (voice === 'bass') {
      partial('sine', 1, 1)
      partial('triangle', 2, 0.25)
    }
    else {
      partial('triangle', 1, 1)
      partial('sine', 2, mood === 'flight' ? 0.22 : 0.14, 1.5)
    }
  }

  dispose() {
    for (const source of this.voices) {
      source.stop()
      source.disconnect()
    }
    this.voices.clear()
    this.wind.stop()
    for (const node of this.buses)
      node.disconnect()
  }
}
