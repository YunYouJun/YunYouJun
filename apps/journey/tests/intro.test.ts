import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import {
  compute3dOrigamiFold,
  computeFoldProgress,
  computeIntroHoldDelayMs,
  computeRevealDelayMs,
  INTRO_3D_FOLD_DURATION_MS,
  INTRO_3D_MAX_TOTAL_HOLD_MS,
  INTRO_3D_MIN_HOLD_MS,
  INTRO_FOLD_PACE_MS,
  INTRO_MIN_HOLD_MS,
  INTRO_PROLOGUE,
  introCaption,
  introLeaveDurationMs,
  introMilestones,
  introSecretAt,
  introSecrets,
  introStageAt,
  resolveIntroMode,
  shouldPauseForIntroChoice,
  shouldShowBoopHint,
} from '../src/game/intro'

test('resolveIntroMode respects preview > reduced > autoplay > full precedence', () => {
  assert.equal(resolveIntroMode({ preview: true, autoplay: true, reduced: true }), 'preview')
  assert.equal(resolveIntroMode({ preview: false, autoplay: true, reduced: true }), 'reduced')
  assert.equal(resolveIntroMode({ preview: false, autoplay: true, reduced: false }), 'autoplay')
  assert.equal(resolveIntroMode({ preview: false, autoplay: false, reduced: false }), 'full')
})

test('intro timing helpers handle fast loads, slow loads, and alternate modes', () => {
  assert.equal(computeRevealDelayMs(200, 'full'), INTRO_MIN_HOLD_MS - 200)
  assert.equal(computeRevealDelayMs(0, 'full'), INTRO_MIN_HOLD_MS)
  assert.equal(computeRevealDelayMs(INTRO_MIN_HOLD_MS, 'full'), 0)
  assert.equal(computeRevealDelayMs(1500, 'full'), 0)
  assert.equal(computeRevealDelayMs(100, 'autoplay'), 0)
  assert.equal(computeRevealDelayMs(100, 'preview'), 0)
  assert.equal(computeRevealDelayMs(100, 'reduced'), 0)

  assert.equal(introLeaveDurationMs('full'), 640)
  assert.equal(introLeaveDurationMs('autoplay'), 320)
  assert.equal(introLeaveDurationMs('preview'), 0)
  assert.equal(introLeaveDurationMs('reduced'), 0)
})

test('computeFoldProgress progresses monotonically and completes at INTRO_FOLD_PACE_MS', () => {
  const early = computeFoldProgress(0, 0, false, 'full')
  const mid = computeFoldProgress(0.5, INTRO_FOLD_PACE_MS * 0.5, false, 'full')
  const almostDone = computeFoldProgress(1, INTRO_FOLD_PACE_MS, false, 'full')
  assert.ok(early >= 0 && early < mid)
  assert.ok(mid < almostDone)
  assert.ok(almostDone < 1, 'world not ready must hold below 1')

  const readyMid = computeFoldProgress(1, INTRO_FOLD_PACE_MS * 0.4, true, 'full')
  const readyDone = computeFoldProgress(1, INTRO_FOLD_PACE_MS, true, 'full')
  assert.ok(readyMid > 0 && readyMid < 1)
  assert.equal(readyDone, 1)

  assert.equal(computeFoldProgress(0.2, 0, true, 'reduced'), 1)
  assert.equal(computeFoldProgress(0.2, 0, true, 'preview'), 1)
})

test('introCaption covers normal, slow, online failure, and offline failure states', () => {
  const normal = introCaption(500, false, false)
  assert.equal(normal.primary, '正在折一架纸飞机。')
  assert.equal(normal.secondary, INTRO_PROLOGUE)
  assert.equal(normal.slowNote, undefined)

  const slow = introCaption(2800, false, false)
  assert.equal(slow.primary, '这架纸飞机，一折就是十年。')
  assert.equal(slow.secondary, INTRO_PROLOGUE)
  assert.equal(slow.slowNote, '再等一小会儿，海风快到了')

  const onlineFail = introCaption(1000, true, false)
  assert.equal(onlineFail.primary, '风好像还没来。')
  assert.match(onlineFail.secondary ?? '', /网络/)

  const offlineFail = introCaption(1000, true, true)
  assert.equal(offlineFail.primary, '风好像还没来。')
  assert.match(offlineFail.secondary ?? '', /离线/)
  assert.equal(/网络/.test(offlineFail.secondary ?? ''), false)
})

test('shouldPauseForIntroChoice relies on URL intent regardless of reduced motion', () => {
  assert.equal(shouldPauseForIntroChoice({ preview: false, autoplay: false, introPreview: false, cleanCapture: false, hasIncomingPlane: false }), true)
  assert.equal(shouldPauseForIntroChoice({ preview: false, autoplay: false, introPreview: false, cleanCapture: false, hasIncomingPlane: true }), true)
  assert.equal(shouldPauseForIntroChoice({ preview: false, autoplay: true, introPreview: false, cleanCapture: false, hasIncomingPlane: true }), false)
  assert.equal(shouldPauseForIntroChoice({ preview: true, autoplay: false, introPreview: false, cleanCapture: false, hasIncomingPlane: false }), false)
  assert.equal(shouldPauseForIntroChoice({ preview: false, autoplay: false, introPreview: true, cleanCapture: false, hasIncomingPlane: true }), false)
  assert.equal(shouldPauseForIntroChoice({ preview: false, autoplay: false, introPreview: false, cleanCapture: true, hasIncomingPlane: true }), false)
})

test('introSecretAt returns undefined before tapping and cycles through whispers on repeated taps', () => {
  assert.equal(introSecretAt(0), undefined)
  assert.equal(introSecretAt(-1), undefined)
  assert.equal(introSecretAt(Number.NaN), undefined)
  const seen = new Set<string>()
  for (let i = 1; i <= introSecrets.length; i++) {
    const secret = introSecretAt(i)
    assert.ok(secret && secret.length > 0)
    seen.add(secret)
  }
  assert.equal(seen.size, introSecrets.length)
  assert.equal(introSecretAt(introSecrets.length + 1), introSecrets[0])
})

test('computeFoldProgress creeps smoothly past 0.88 while waiting for worldReady, staying strictly below 1', () => {
  const atPace = computeFoldProgress(1, INTRO_FOLD_PACE_MS, false, 'full')
  const creepMid = computeFoldProgress(1, INTRO_FOLD_PACE_MS + 1000, false, 'full')
  const creepLate = computeFoldProgress(1, INTRO_FOLD_PACE_MS + 8000, false, 'full')
  assert.ok(atPace <= 0.8801 && atPace >= 0.879)
  assert.ok(creepMid > atPace && creepMid < creepLate)
  assert.ok(creepLate <= 0.97 && creepLate < 1)

  // Reduced/preview modes do not creep.
  assert.equal(computeFoldProgress(1, INTRO_FOLD_PACE_MS + 5000, false, 'preview'), 0.2 + 0.7)
})

test('introMilestones stay ordered and introStageAt maps all four stages cleanly', () => {
  assert.equal(introMilestones.length, 5)
  for (let i = 1; i < introMilestones.length; i++) {
    assert.ok(introMilestones[i].x > introMilestones[i - 1].x)
    assert.ok(introMilestones[i].at > introMilestones[i - 1].at)
  }

  const s0 = introStageAt(0.1, false)
  const s1 = introStageAt(0.4, false)
  const s2 = introStageAt(0.7, false)
  const s3Wait = introStageAt(0.999, false)
  const s3Ready = introStageAt(1, true)
  assert.equal(s0.index, 0)
  assert.equal(s1.index, 1)
  assert.equal(s2.index, 2)
  assert.equal(s3Wait.index, 3)
  assert.equal(s3Wait.label, '唤醒 3D 海岸')
  assert.equal(s3Wait.percent, 99)
  assert.equal(s3Ready.index, 3)
  assert.equal(s3Ready.label, '风来了，准备起飞')
  assert.equal(s3Ready.percent, 100)
})

test('shouldShowBoopHint appears after 850ms until tapped, leaving, or failed', () => {
  assert.equal(shouldShowBoopHint(500, 0, false, false), false)
  assert.equal(shouldShowBoopHint(850, 0, false, false), true)
  assert.equal(shouldShowBoopHint(1200, 1, false, false), false)
  assert.equal(shouldShowBoopHint(1200, 0, true, false), false)
  assert.equal(shouldShowBoopHint(1200, 0, false, true), false)
})

test('compute3dOrigamiFold visits all four stages evenly and holds below 1 until worldReady', () => {
  const seenStages = new Set<number>()
  let prev = 0
  for (let ms = 0; ms <= INTRO_3D_FOLD_DURATION_MS; ms += 60) {
    const f = compute3dOrigamiFold(ms, 1, true, 'full')
    assert.ok(f >= prev)
    seenStages.add(introStageAt(f, true).index)
    prev = f
  }
  assert.deepEqual([...seenStages].sort(), [0, 1, 2, 3])
  assert.equal(compute3dOrigamiFold(INTRO_3D_FOLD_DURATION_MS, 1, true, 'full'), 1)
  assert.ok(compute3dOrigamiFold(INTRO_3D_FOLD_DURATION_MS * 2, 0.9, false, 'full') <= 0.97)
  assert.equal(compute3dOrigamiFold(0, 0.42, false, 'preview'), 0.42)
  assert.equal(compute3dOrigamiFold(500, 0.75, false, 'reduced'), 0.75)
})

test('computeIntroHoldDelayMs bounds 3D showcase hold and falls back cleanly', () => {
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 300, plane3dReadyElapsedMs: 0, mode: 'full' }),
    INTRO_3D_MIN_HOLD_MS,
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 1800, plane3dReadyElapsedMs: 0, mode: 'full' }),
    INTRO_3D_MAX_TOTAL_HOLD_MS - 1800,
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 2600, plane3dReadyElapsedMs: 0, mode: 'full' }),
    0,
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 200, plane3dReadyElapsedMs: null, mode: 'full' }),
    computeRevealDelayMs(200, 'full'),
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 0, plane3dReadyElapsedMs: 0, mode: 'autoplay' }),
    0,
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 0, plane3dReadyElapsedMs: 0, mode: 'preview' }),
    0,
  )
  assert.equal(
    computeIntroHoldDelayMs({ elapsedMs: 0, plane3dReadyElapsedMs: 0, mode: 'reduced' }),
    0,
  )
})
