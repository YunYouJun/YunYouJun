import type { Mood } from '../src/game/music'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Keep the score tests on the built-in runner.
import { test } from 'node:test'
import { start, stations } from '../src/game/level'
import { bpm, breezeFor, moodFor, nextPulse, notesAt } from '../src/game/music'
import { erhuDuration, erquanPhrase } from '../src/game/sound'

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
