import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import {
  computeFoldProgress,
  computeRevealDelayMs,
  INTRO_FOLD_PACE_MS,
  INTRO_MIN_HOLD_MS,
  introCaption,
  introLeaveDurationMs,
  introSecretAt,
  introSecrets,
  resolveIntroMode,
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
  assert.equal(normal.secondary, '向右，然后向前')
  assert.equal(normal.slowNote, undefined)

  const slow = introCaption(2800, false, false)
  assert.equal(slow.primary, '这架飞机，2018 年就开始折了。')
  assert.equal(slow.slowNote, '非确定无限状态机 · 存档位：无')

  const onlineFail = introCaption(1000, true, false)
  assert.equal(onlineFail.primary, '风好像还没来。')
  assert.match(onlineFail.secondary ?? '', /网络/)

  const offlineFail = introCaption(1000, true, true)
  assert.equal(offlineFail.primary, '风好像还没来。')
  assert.match(offlineFail.secondary ?? '', /离线/)
  assert.equal(/网络/.test(offlineFail.secondary ?? ''), false)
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
