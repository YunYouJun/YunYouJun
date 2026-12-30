import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { titleGlyphs } from '../src/art/titleGlyphs'
import {
  buildBrushRibbonPath,
  charProgressFromOverall,
  charWeights,
  evaluateCharacterPlayback,
  strokeTimings,
  titleFadeSpan,
  titleMilestones,
  titleProgressAt,
  titleVisibilityAt,
  titleWritingSpan,
} from '../src/game/calligraphy'
import { birthIsland, seaEdge, start, stations } from '../src/game/layout'

test('charWeights match exact stroke weight sums in titleGlyphs', () => {
  for (const glyph of titleGlyphs) {
    const sum = glyph.strokes.reduce((acc, s) => acc + s.weight, 0)
    assert.ok(Math.abs(sum - charWeights[glyph.id]) < 1e-6, `${glyph.id} weight sum mismatch`)
  }
})

test('titleMilestones stay ordered across the trail writing span', () => {
  assert.ok(titleWritingSpan.startX > start)
  assert.equal(titleWritingSpan.endX, stations.yearbook)
  assert.ok(titleMilestones.plane > start)
  assert.ok(titleMilestones.yun > titleMilestones.plane)
  assert.ok(titleMilestones.you > titleMilestones.yun)
  assert.ok(titleMilestones.ji > titleMilestones.you)
  assert.equal(titleMilestones.seal, titleMilestones.ji)
})

test('titleProgressAt writes continuously from the first step to the yearbook', () => {
  const begin = titleProgressAt(start, 'trail')
  assert.equal(begin.overall, 0)
  assert.equal(begin.started, false)
  assert.deepEqual(begin.chars, { yun: 0, you: 0, ji: 0 })
  assert.equal(begin.plane, false)
  assert.equal(begin.seal, false)
  assert.equal(begin.writtenCount, 0)

  // Taking just 1 metre already puts ink on the first character (no dead zone).
  const firstStep = titleProgressAt(start + 1, 'trail')
  assert.equal(firstStep.started, true)
  assert.ok(firstStep.overall > 0)
  assert.ok(firstStep.chars.yun > 0 && firstStep.chars.yun < 1)
  assert.equal(firstStep.chars.you, 0)
  assert.equal(firstStep.chars.ji, 0)

  const afterYun = titleProgressAt(titleMilestones.yun + 0.01, 'trail')
  assert.equal(afterYun.yun, true)
  assert.equal(afterYun.chars.yun, 1)
  assert.ok(afterYun.chars.you > 0 && afterYun.chars.you < 1)
  assert.equal(afterYun.writtenCount, 1)

  const afterYou = titleProgressAt(titleMilestones.you + 0.01, 'trail')
  assert.equal(afterYou.you, true)
  assert.equal(afterYou.chars.you, 1)
  assert.ok(afterYou.chars.ji > 0 && afterYou.chars.ji < 1)
  assert.equal(afterYou.writtenCount, 2)

  const afterPlane = titleProgressAt(titleMilestones.plane, 'trail')
  assert.equal(afterPlane.plane, true)

  const atEnd = titleProgressAt(stations.yearbook, 'trail')
  assert.equal(atEnd.overall, 1)
  assert.equal(atEnd.seal, true)
  assert.equal(atEnd.writtenCount, 3)
  assert.equal(atEnd.complete, true)

  const midChars = charProgressFromOverall(0.5)
  assert.equal(midChars.yun, 1)
  assert.ok(midChars.you > 0 && midChars.you < 1)
  assert.equal(midChars.ji, 0)

  assert.equal(titleProgressAt(start, 'turn').complete, true)
  assert.equal(titleProgressAt(start, 'meadow').complete, true)
})

test('titleVisibilityAt smoothly fades out west of start toward the sea and birth island', () => {
  assert.equal(titleVisibilityAt(start, 'trail'), 1)
  assert.equal(titleVisibilityAt(start + 5, 'trail'), 1)
  assert.equal(titleVisibilityAt(titleFadeSpan.visibleX, 'trail'), 1)

  const mid = (titleFadeSpan.hiddenX + titleFadeSpan.visibleX) / 2
  const nearStart = titleFadeSpan.visibleX - (titleFadeSpan.visibleX - titleFadeSpan.hiddenX) * 0.25
  const nearSea = titleFadeSpan.hiddenX + (titleFadeSpan.visibleX - titleFadeSpan.hiddenX) * 0.25
  assert.ok(Math.abs(titleVisibilityAt(mid, 'trail') - 0.5) < 1e-6)
  assert.ok(titleVisibilityAt(nearStart, 'trail') > titleVisibilityAt(mid, 'trail'))
  assert.ok(titleVisibilityAt(mid, 'trail') > titleVisibilityAt(nearSea, 'trail'))
  assert.ok(titleVisibilityAt(nearStart, 'trail') < 1)
  assert.ok(titleVisibilityAt(nearSea, 'trail') > 0)

  assert.equal(titleVisibilityAt(titleFadeSpan.hiddenX, 'trail'), 0)
  assert.equal(titleVisibilityAt(seaEdge, 'trail'), 0)
  assert.equal(titleVisibilityAt(birthIsland.right, 'trail'), 0)
  assert.equal(titleVisibilityAt(birthIsland.left, 'trail'), 0)

  assert.equal(titleVisibilityAt(birthIsland.left, 'turn'), 1)
  assert.equal(titleVisibilityAt(birthIsland.left, 'meadow'), 1)
})

test('all titleGlyphs have valid calligraphy outlines and closed finite brush ribbons', () => {
  assert.deepEqual(titleGlyphs.map(g => g.char), ['云', '游', '记'])
  for (const glyph of titleGlyphs) {
    assert.ok(glyph.d.startsWith('M') && glyph.d.includes('Z'), `${glyph.char} must have a closed SVG outline`)
    assert.ok(glyph.durationMs > 0)
    assert.ok(glyph.strokes.length >= 4)
    for (const stroke of glyph.strokes) {
      assert.equal(buildBrushRibbonPath(stroke.pts, stroke.width, 0), '')
      for (const progress of [0.1, 0.5, 1]) {
        const ribbon = buildBrushRibbonPath(stroke.pts, stroke.width, progress)
        assert.ok(ribbon.startsWith('M') && ribbon.endsWith('Z'), `${glyph.char} ribbon at ${progress} must be closed`)
        assert.equal(/NaN|Infinity|undefined/.test(ribbon), false)
      }
    }
  }
})

test('evaluateCharacterPlayback supports both continuous and timed gapShare modes', () => {
  const yun = titleGlyphs[0]
  const windows = strokeTimings(yun.strokes, yun.durationMs, 0.08)
  const continuous = evaluateCharacterPlayback(yun.strokes, 0.35, 1, 0.02)
  const insideStroke = evaluateCharacterPlayback(yun.strokes, (windows[1].start + windows[1].end) * 0.5, yun.durationMs, 0.08)
  const done = evaluateCharacterPlayback(yun.strokes, 1, 1, 0.02)

  assert.equal(continuous.done, false)
  assert.ok(continuous.progresses.reduce((a, b) => a + b, 0) > 0)

  assert.equal(insideStroke.done, false)
  assert.ok(insideStroke.tip !== null)
  assert.equal(insideStroke.activeStrokeIndex, 1)
  assert.ok(Number.isFinite(insideStroke.tip.x) && Number.isFinite(insideStroke.tip.y) && Number.isFinite(insideStroke.tip.angleDeg))

  assert.equal(done.done, true)
  assert.equal(done.tip, null)
  assert.ok(done.progresses.every(p => p === 1))
})
