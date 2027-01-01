import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { easterEggs, memories } from '../src/game/copy'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/layout'
import { buildJourneyTicket, formatDuration, formatTicketSummary, nextPersonaId, PERSONAS, sanitizeFromPlace } from '../src/game/ticket'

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

test('buildJourneyTicket picks visitor-first personas, respects wish privacy, and includes personaNote in summary', () => {
  // Hands-free autoplay (choice='sky' but manualChoice unset) defaults to 靠窗的旅客.
  const autoplay = buildJourneyTicket({ ...baseInput, choice: 'sky', puppyAdopted: true, latestWish: '看烟花', wishesLaunched: 1 })
  assert.equal(autoplay.personaTitle, '靠窗的旅客')
  assert.equal(autoplay.personaNote, '每次都说坐哪儿都行。其实想靠窗。')
  assert.equal(autoplay.routeFrom, '此刻')
  assert.equal(autoplay.shownWish, '')
  assert.match(formatTicketSummary(autoplay), /靠窗的旅客/)
  assert.match(formatTicketSummary(autoplay), /每次都说坐哪儿都行/)
  assert.equal(formatTicketSummary(autoplay).includes('看烟花'), false)

  // Opt-in wish and custom origin appear cleanly on the pass and summary.
  const stubborn = buildJourneyTicket({
    ...baseInput,
    refusedDecisionCount: 2,
    everFrozeRiver: true,
    fromPlace: '  回家的地铁  ',
    latestWish: '看烟花',
    includeWish: true,
    wishesLaunched: 1,
  })
  assert.equal(stubborn.personaTitle, '惦记另一条路的人')
  assert.equal(stubborn.routeFrom, '回家的地铁')
  assert.equal(stubborn.shownWish, '看烟花')
  assert.ok(stubborn.highlights.some(h => h.includes('2 次')))
  assert.ok(stubborn.highlights.some(h => h.includes('16°C')))
  assert.match(formatTicketSummary(stubborn), /惦记另一条路的人/)
  assert.match(formatTicketSummary(stubborn), /今天几点下班/)
  assert.match(formatTicketSummary(stubborn), /看烟花/)

  assert.equal(buildJourneyTicket({ ...baseInput, birthSeen: true }).personaTitle, '专程绕路的人')
  assert.equal(buildJourneyTicket({ ...baseInput, seaFound: true }).personaTitle, '专程绕路的人')
  assert.equal(buildJourneyTicket({ ...baseInput, manualHospitalOpened: true }).personaTitle, '和云有约的人')
  assert.equal(buildJourneyTicket({ ...baseInput, manualPuppyAdopted: true }).personaTitle, '被小狗领走的人')
  assert.equal(buildJourneyTicket({ ...baseInput, everBacktracked: true }).personaTitle, '喜欢走回去的人')
  assert.equal(buildJourneyTicket({ ...baseInput, manualChoice: 'path' }).personaTitle, '喜欢走回去的人')
  assert.equal(buildJourneyTicket({ ...baseInput, manualChoice: 'sky' }).personaTitle, '还会跳一下的大人')
  assert.equal(buildJourneyTicket({ ...baseInput, personaOverrideId: 'cloud' }).personaTitle, '和云有约的人')

  assert.equal(sanitizeFromPlace('   '), '此刻')
  assert.equal([...sanitizeFromPlace('一二三四五六七八九十十一十二')].length, 10)
  assert.equal(PERSONAS.length, 7)
  assert.equal(nextPersonaId('walkBack'), 'window')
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
