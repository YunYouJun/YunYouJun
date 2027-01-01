import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { birthMemories, decisionStayedText, decisionWhisperAt, easterEggs, homeInteractCopy, hospitalLines, landmarks, memories, narrativeCopy, resolveEggLinks, resolveMemory, resolveXiaoyunNote, seaMemories } from '../src/game/copy'
import { landmarkSpots, propsX, seaStart, stations } from '../src/game/layout'

const indexFor = (x: number) => memories.findIndex(entry => entry.x === x)

const baseState = {
  chapter: 0,
  isYun: false,
  atEdge: false,
  meadow: false,
  inSea: false,
  seaNotice: false,
  stayed: false,
  choice: null as 'sky' | 'path' | null,
  cooked: false,
  posted: false,
}

test('resolveMemory preserves edge, sea, decision, and dynamic branch precedence', () => {
  assert.deepEqual(
    resolveMemory({ ...baseState, atEdge: true, inSea: true }),
    { title: narrativeCopy.edge.title, text: narrativeCopy.edge.traveller },
  )
  assert.deepEqual(
    resolveMemory({ ...baseState, atEdge: true, isYun: true }),
    { title: narrativeCopy.edge.title, text: narrativeCopy.edge.xiaoyun },
  )

  assert.equal(resolveMemory({ ...baseState, seaNotice: true }), seaMemories.traveller)
  assert.equal(resolveMemory({ ...baseState, seaNotice: true, isYun: true }), seaMemories.xiaoyun)
  assert.notEqual(resolveMemory({ ...baseState, meadow: true, seaNotice: true }), seaMemories.traveller)
  assert.equal(resolveMemory({ ...baseState, onBirthIsland: true }), birthMemories.traveller)
  assert.equal(resolveMemory({ ...baseState, onBirthIsland: true, isYun: true }), birthMemories.xiaoyun)
  assert.notEqual(resolveMemory({ ...baseState, meadow: true, onBirthIsland: true }), birthMemories.traveller)

  const decision = indexFor(stations.decision)
  assert.equal(resolveMemory({ ...baseState, chapter: decision, stayed: true }).text, decisionStayedText)
  assert.match(resolveMemory({ ...baseState, chapter: decision, stayed: true, isYun: true }).title, /小云的批注/)

  const adv = indexFor(stations.advStart)
  assert.equal(resolveMemory({ ...baseState, chapter: adv, choice: 'sky' }).text, narrativeCopy.advChoice.sky)
  assert.equal(resolveMemory({ ...baseState, chapter: adv, choice: 'path' }).text, narrativeCopy.advChoice.path)
  assert.equal(resolveMemory({ ...baseState, chapter: adv, choice: null }).text, memories[adv].text)

  const cook = indexFor(stations.cookStart)
  assert.equal(resolveMemory({ ...baseState, chapter: cook, cooked: true }).text, narrativeCopy.cooked)
  assert.equal(resolveMemory({ ...baseState, chapter: cook, cooked: false }).text, memories[cook].text)

  const wechat = indexFor(stations.wechat)
  assert.equal(resolveMemory({ ...baseState, chapter: wechat, posted: true }).text, narrativeCopy.posted)
  assert.equal(resolveMemory({ ...baseState, chapter: wechat, posted: false }).text, memories[wechat].text)
})

test('layout keeps geometry pure, house-first, and free of circular imports from copy', async () => {
  assert.equal(landmarks.length, landmarkSpots.length)
  assert.equal(landmarks[0].id, 'house')
  assert.equal(landmarks[0].x, landmarkSpots[0].x)
  assert.equal(landmarks[0].z, landmarkSpots[0].z)
  assert.equal(landmarks[0].radius, landmarkSpots[0].radius)

  const layoutSource = await readFile(new URL('../src/game/layout.ts', import.meta.url), 'utf8')
  assert.equal(layoutSource.includes('./copy'), false)
  assert.equal(layoutSource.includes('./level'), false)
  assert.equal(/[\u4E00-\u9FFF]/u.test(layoutSource), false)
})

test('Cook stall precedes the press newspaper without duplicating interview copy', () => {
  const cook = indexFor(stations.cookStart)
  assert.ok(stations.cookStart < stations.cook)
  assert.ok(stations.cook < propsX.newspaper)
  assert.ok(propsX.newspaper < stations.thesis)
  assert.equal(memories[cook].text.includes('人民日报'), false)
  assert.equal(Boolean(easterEggs.newspaper?.text.includes('人民日报')), true)
})

test('resolveEggLinks and mirai memory expose separate mirai-ts and el-bot links', () => {
  assert.deepEqual(resolveEggLinks(undefined), [])
  assert.deepEqual(resolveEggLinks(easterEggs.yunTodo), [
    { href: 'https://todo.yunle.fun', label: '打开云待办 ↗' },
  ])
  assert.deepEqual(resolveEggLinks(easterEggs.bot), [
    { href: 'https://github.com/YunYouJun/mirai-ts', label: '查看 mirai-ts ↗' },
    { href: 'https://github.com/YunYouJun/el-bot', label: '查看 el-bot ↗' },
  ])

  const mirai = indexFor(stations.mirai)
  for (const isYun of [false, true]) {
    const resolved = resolveMemory({ ...baseState, chapter: mirai, isYun })
    assert.equal(resolved.href, undefined)
    assert.deepEqual(resolved.links, [
      { href: 'https://github.com/YunYouJun/mirai-ts', label: 'mirai-ts ↗' },
      { href: 'https://github.com/YunYouJun/el-bot', label: 'el-bot ↗' },
    ])
  }
})

test('resolveXiaoyunNote splits retro vs alongside marginalia and preserves 2025.11 hospital copy', () => {
  const hospital = indexFor(stations.hospital)
  assert.match(memories[hospital].text, /与脑袋有关的手术/)
  assert.match(memories[hospital].text, /平平安安才是真/)

  assert.equal(resolveXiaoyunNote({ ...baseState, chapter: hospital, isYun: false }), null)
  assert.equal(resolveXiaoyunNote({ ...baseState, chapter: indexFor(stations.exam), isYun: true }), null)

  for (const state of [
    { ...baseState, chapter: indexFor(seaStart), isYun: true },
    { ...baseState, chapter: indexFor(stations.decision), isYun: true },
    { ...baseState, chapter: indexFor(stations.thesis), isYun: true },
    { ...baseState, chapter: 0, isYun: true, onBirthIsland: true },
  ]) {
    assert.equal(resolveXiaoyunNote(state)?.era, 'retro')
  }

  for (const state of [
    { ...baseState, chapter: indexFor(stations.yun), isYun: true },
    { ...baseState, chapter: indexFor(stations.couplets), isYun: true },
    { ...baseState, chapter: hospital, isYun: true },
    { ...baseState, chapter: indexFor(stations.scooter), isYun: true },
    { ...baseState, chapter: hospital, isYun: true, atEdge: true },
  ]) {
    assert.equal(resolveXiaoyunNote(state)?.era, 'alongside')
  }

  for (const entry of Object.values(hospitalLines)) {
    assert.ok([...entry.text].length <= 46)
    assert.equal('href' in entry, false)
  }

  assert.equal(decisionWhisperAt(1), '这个选项，是我后来补上去的。')
  assert.equal(decisionWhisperAt(2), '补晚了十一年。')
  assert.equal(decisionWhisperAt(3), '嗯。我也想知道。')
  assert.equal(decisionWhisperAt(8), '嗯。我也想知道。')
  assert.match(homeInteractCopy.homeEnter.text, /椅子/)
  assert.equal(memories[0].text.includes('说说'), false)
  assert.equal(decisionStayedText.includes('说说'), false)
  assert.equal(decisionStayedText.includes('室友'), false)
  assert.equal(easterEggs.bbq?.text.includes('室友'), false)
  const mayEntry = memories.find(entry => entry.x === stations.template)
  assert.equal(mayEntry?.href?.includes('advjs'), false)
})
