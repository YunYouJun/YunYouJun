import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { easterEggs, memories } from '../src/game/copy'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/layout'
import { buildJourneyTicket, formatDuration, formatTicketSummary } from '../src/game/ticket'

const baseInput = {
  activeSeconds: 42,
  refusedDecisionCount: 0,
  choice: null as 'sky' | 'path' | null,
  everFrozeRiver: false,
  puppyAdopted: false,
  everTransformedYun: false,
  cloudObtained: false,
  scooterUnlocked: false,
  seaFound: false,
  birthSeen: false,
  pokedCount: 0,
  starsEarned: 0,
  starsTotal: 3,
  landmarksFound: 0,
  landmarksTotal: 3,
  worldline: '1.048596',
  wishesLaunched: 0,
  latestWish: '',
  reachedMeadow: false,
}

test('formatDuration handles short, seconds, and minute durations', () => {
  assert.equal(formatDuration(0), '初见漫游')
  assert.equal(formatDuration(4.9), '初见漫游')
  assert.equal(formatDuration(45), '45 秒')
  assert.equal(formatDuration(120), '2 分钟')
  assert.equal(formatDuration(125), '2 分 5 秒')
})

test('buildJourneyTicket picks personas, highlights, and shareable summaries accurately', () => {
  const stubborn = buildJourneyTicket({ ...baseInput, refusedDecisionCount: 4, everFrozeRiver: true, latestWish: '看烟花', wishesLaunched: 1 })
  assert.equal(stubborn.personaTitle, '执着改写世界线的旅人')
  assert.ok(stubborn.highlights.some(h => h.includes('4 次')))
  assert.ok(stubborn.highlights.some(h => h.includes('16°C')))
  assert.match(formatTicketSummary(stubborn), /执着改写世界线的旅人/)
  assert.match(formatTicketSummary(stubborn), /看烟花/)

  assert.equal(buildJourneyTicket({ ...baseInput, pokedCount: 15 }).personaTitle, '路边彩蛋收藏家')
  assert.equal(buildJourneyTicket({ ...baseInput, reachedMeadow: true, landmarksFound: 3 }).personaTitle, '云之彼端全图鉴漫游者')
  assert.equal(buildJourneyTicket({ ...baseInput, choice: 'sky' }).personaTitle, '向天空起跳的纸飞机')
  assert.equal(buildJourneyTicket({ ...baseInput, choice: 'path' }).personaTitle, '沿小路看风景的同行者')
  assert.equal(buildJourneyTicket({ ...baseInput, birthSeen: true }).personaTitle, '逆流游回 1997 的探索者')
  assert.equal(buildJourneyTicket(baseInput).personaTitle, '迎风前行的同路人')
})

test('2014 chapter title uses the new hook and cassette poke shows a short bubble quip', () => {
  const exam = memories.find(entry => entry.x === stations.exam)
  assert.equal(exam?.title, '2014  ·  差点去开飞机')
  assert.ok(exam?.text.includes('差了两分'))
  assert.ok(easterEggs.cassette)
  assert.ok([...easterEggs.cassette.text].length <= 46)
})

test('Journey tracks telemetry, refused clicks, wish plane lifecycle, visit preservation, and restart reset', () => {
  const effects: string[] = []
  const game = new Journey(event => effects.push(event))

  game.recordRefusedDecision()
  game.recordRefusedDecision()
  assert.equal(game.refusedDecisionCount, 2)
  assert.ok(game.pulse('decision', 1.2) > 0)

  game.visit(stations.yun)
  assert.equal(game.refusedDecisionCount, 2)
  game.transform()
  assert.equal(game.everTransformedYun, true)

  assert.equal(game.launchWish('   '), false)
  assert.equal(game.launchWish('去海边发一天呆'), true)
  assert.equal(game.wishesLaunched, 1)
  assert.equal(game.wishText, '去海边发一天呆')
  assert.equal(game.wishSeq, 1)
  assert.ok(game.wishTimer > 5)
  assert.equal(effects.at(-1), 'wind')

  for (let i = 0; i < 65; i++)
    game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.wishTimer, 0)

  game.restart()
  assert.equal(game.refusedDecisionCount, 0)
  assert.equal(game.everFrozeRiver, false)
  assert.equal(game.everTransformedYun, false)
  assert.equal(game.wishesLaunched, 0)
  assert.equal(game.wishText, '')
})
