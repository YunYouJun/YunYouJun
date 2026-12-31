import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { defaultTrailBgmUrl, defaultTurnClimaxUrl, isDefaultTrailBgmUrl, isDefaultTurnClimaxUrl } from '../src/game/audioConfig'
import { lyricTracks, parseLrc, resolveLyricAt } from '../src/game/lyrics'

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

test('resolveLyricAt handles trail intro title, sung lines, and empty instrumental breaks', () => {
  assert.equal(resolveLyricAt('trail', -1), null)
  assert.equal(resolveLyricAt('trail', Number.NaN), null)
  assert.equal(resolveLyricAt('trail', 0.2), null)

  const title = resolveLyricAt('trail', 1.5)
  assert.ok(title)
  assert.equal(title.kind, 'title')
  assert.equal(title.text, '航向你的海岛 · 泠鸢yousa')

  assert.equal(resolveLyricAt('trail', 10), null)

  const first = resolveLyricAt('trail', 16.5)
  assert.ok(first)
  assert.equal(first.kind, 'line')
  assert.equal(first.text, '淹没沙滩的海浪渐渐退潮')

  // Instrumental break marked by empty cue at 00:42.60.
  assert.equal(resolveLyricAt('trail', 43.0), null)

  const chorus = resolveLyricAt('trail', 74.0)
  assert.ok(chorus)
  assert.equal(chorus.text, '将风帆转向前方去你的海岛')

  // Last empty cue at 04:29.17 clears the ending line.
  assert.equal(resolveLyricAt('trail', 270), null)
  assert.ok(lyricTracks.trail.cues.filter(c => c.text === '').length >= 7)
})

test('resolveLyricAt handles climax chorus timing, no pre-chorus title flicker, and stale-line cutoff', () => {
  // Default turn climax starts at 66.9s (tail of 01:03.400 line, just before 01:07.915 chorus).
  const tail = resolveLyricAt('climax', 67.0)
  assert.ok(tail)
  assert.equal(tail.kind, 'line')
  assert.equal(tail.text, '就像掉入了海底')

  // Near the very start of the track, title shows only when >= 2s away from the first line (5.683s).
  assert.equal(resolveLyricAt('climax', 1.5)?.kind, 'title')
  assert.equal(resolveLyricAt('climax', 4.0), null)

  const c1 = resolveLyricAt('climax', 68.0)
  assert.ok(c1)
  assert.equal(c1.text, '以前的我不懂什么是心跳')

  const c2 = resolveLyricAt('climax', 73.5)
  assert.ok(c2)
  assert.equal(c2.text, '也没有好好珍惜年少')

  const c3 = resolveLyricAt('climax', 89.6)
  assert.ok(c3)
  assert.equal(c3.text, '那天脑海里的旋律全忘掉')

  // Long instrumental gap after 01:46.062 (106.062s) expires via maxLineDurationSec.
  assert.equal(resolveLyricAt('climax', 116.0), null)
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
