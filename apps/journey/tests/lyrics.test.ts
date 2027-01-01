import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { defaultTrailBgmUrl, defaultTurnClimaxUrl, isDefaultTrailBgmUrl, isDefaultTurnClimaxUrl } from '../src/game/audioConfig'
import { computeWordProgress, lyricTracks, parseLrc, parseYrc, resolveLyricAt } from '../src/game/lyrics'

test('parseLrc parses centiseconds and milliseconds, ignores NetEase JSON metadata, and preserves empty breaks', () => {
  const sample = [
    '{"t":0,"c":[{"tx":"作词: "},{"tx":"测试"}]}',
    '',
    '[00:16.35]第一句',
    '[01:02.500][00:05.10]重复句',
    '[00:42.60]',
    '[00:45.53]第二句',
  ].join('\n')

  const cues = parseLrc(sample)
  assert.deepEqual(cues, [
    { time: 5.1, text: '重复句' },
    { time: 16.35, text: '第一句' },
    { time: 42.6, text: '' },
    { time: 45.53, text: '第二句' },
    { time: 62.5, text: '重复句' },
  ])
})

test('parseYrc parses line ranges and word spans while preserving inline phrase spaces', () => {
  const sample = [
    '{"t":0,"c":[{"tx":"ignore"}]}',
    '',
    '[1000,2500](1000,500,0)你(1500,700,0)好 (2200,1300,0)啊',
    '[5000,1000](5000,1000,0)   ',
  ].join('\n')

  const cues = parseYrc(sample)
  assert.equal(cues.length, 1)
  assert.equal(cues[0].time, 1)
  assert.equal(cues[0].endTime, 3.5)
  assert.equal(cues[0].text, '你好 啊')
  assert.deepEqual(cues[0].words, [
    { start: 1, duration: 0.5, text: '你' },
    { start: 1.5, duration: 0.7, text: '好 ' },
    { start: 2.2, duration: 1.3, text: '啊' },
  ])
})

test('computeWordProgress clamps cleanly before, during, and after each word span', () => {
  assert.equal(computeWordProgress(10, 2, Number.NaN), 0)
  assert.equal(computeWordProgress(10, 2, 9.5), 0)
  assert.equal(computeWordProgress(10, 2, 10), 0)
  assert.equal(computeWordProgress(10, 2, 11), 0.5)
  assert.equal(computeWordProgress(10, 2, 12), 1)
  assert.equal(computeWordProgress(10, 2, 13.5), 1)
  assert.equal(computeWordProgress(10, 0, 10.01), 1)
})

test('resolveLyricAt handles trail intro title, lead-in, word spans, and instrumental breaks', () => {
  assert.equal(resolveLyricAt('trail', -1), null)
  assert.equal(resolveLyricAt('trail', Number.NaN), null)
  assert.equal(resolveLyricAt('trail', 0.2), null)

  const title = resolveLyricAt('trail', 1.5)
  assert.ok(title)
  assert.equal(title.kind, 'title')
  assert.equal(title.text, '航向你的海岛 · 泠鸢yousa')

  assert.equal(resolveLyricAt('trail', 10), null)

  // Pre-roll lead-in at 16.2s activates first line (16.33s).
  const first = resolveLyricAt('trail', 16.2)
  assert.ok(first)
  assert.equal(first.kind, 'line')
  assert.equal(first.text, '淹没沙滩的海浪渐渐退潮')
  assert.equal(first.words?.length, 11)

  // After endTime (20.85s) + lingerSec (0.9s), line clears cleanly.
  assert.equal(resolveLyricAt('trail', 22.5), null)

  // Instrumental break between 42.54s (+0.9s linger) and 45.43s.
  assert.equal(resolveLyricAt('trail', 43.8), null)

  const chorus = resolveLyricAt('trail', 74.5)
  assert.ok(chorus)
  assert.equal(chorus.text, '将风帆转向前方去你的海岛')
  assert.ok((chorus.words?.length ?? 0) >= 10)

  // Interlude between chorus 1 and verse 2.
  assert.equal(resolveLyricAt('trail', 110), null)

  // Ending silence after final line.
  assert.equal(resolveLyricAt('trail', 272), null)
  assert.equal(lyricTracks.trail.cues.length, 36)
})

test('resolveLyricAt handles climax chorus word spans, pre-chorus tail, and post-linger interludes', () => {
  // Near the very start of the track, title shows only when >= 2s away from the first line (5.956s).
  assert.equal(resolveLyricAt('climax', 1.5)?.kind, 'title')
  assert.equal(resolveLyricAt('climax', 4.5), null)

  // Default turn climax starts at 66.9s (during sustained final note "底" of "就像掉入了海底").
  const tail = resolveLyricAt('climax', 67.0)
  assert.ok(tail)
  assert.equal(tail.kind, 'line')
  assert.equal(tail.text, '就像掉入了海底')
  const lastWord = tail.words?.at(-1)
  assert.ok(lastWord)
  assert.equal(lastWord.text, '底')
  assert.ok(Math.abs(lastWord.start - 66.617) < 0.002)
  assert.ok(Math.abs(lastWord.duration - 1.716) < 0.002)

  // Pre-roll lead-in at 68.4s activates chorus line (68.533s).
  const cLead = resolveLyricAt('climax', 68.4)
  assert.ok(cLead)
  assert.equal(cLead.text, '以前的我不懂什么是心跳')
  assert.equal(cLead.words?.length, 11)

  const c1 = resolveLyricAt('climax', 69.0)
  assert.ok(c1)
  assert.equal(c1.text, '以前的我不懂什么是心跳')

  const c2 = resolveLyricAt('climax', 74.0)
  assert.ok(c2)
  assert.equal(c2.text, '也没有好好珍惜年少')

  const c3 = resolveLyricAt('climax', 90.5)
  assert.ok(c3)
  assert.equal(c3.text, '那天脑海里的旋律全忘掉')

  // Interlude after chorus 1 (ends 110.274s + 0.9s linger).
  assert.equal(resolveLyricAt('climax', 112.0), null)
  assert.equal(lyricTracks.climax.cues.length, 49)
})

test('default audio URL checks match only built-in defaults', () => {
  assert.equal(isDefaultTrailBgmUrl(defaultTrailBgmUrl), true)
  assert.equal(isDefaultTrailBgmUrl('./audio/other.mp3'), false)
  assert.equal(isDefaultTrailBgmUrl('https://cdn.example.com/trail.mp3'), false)
  assert.equal(isDefaultTrailBgmUrl(undefined), false)

  assert.equal(isDefaultTurnClimaxUrl(defaultTurnClimaxUrl), true)
  assert.equal(isDefaultTurnClimaxUrl('https://cdn.example.com/climax.mp3'), false)
  assert.equal(isDefaultTurnClimaxUrl(undefined), false)
})
