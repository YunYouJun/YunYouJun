import type { TheatreContext, TheatreCue, TheatreStageState } from '../src/story/theatre'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Journey } from '../src/game/journey'
import { memories, start, stations } from '../src/game/level'
import { compileJourneyScriptDiagnostics, compileJourneyTheatre, compileJourneyTheatreDiagnostics } from '../src/story/compile'
import { buildJourneyScript } from '../src/story/journeyScript'
import { createTheatreController, FORK_CHOICE_ID, isForkFrame, openTheatre } from '../src/story/theatre'

const scriptUrl = new URL('../src/story/theatre.adv.md', import.meta.url)

async function loadProgram() {
  return compileJourneyTheatre(await readFile(scriptUrl, 'utf8'))
}

test('theatre.adv.md compiles with zero errors and only expected plugin-action warning', async () => {
  const { program, diagnostics } = await compileJourneyTheatreDiagnostics(await readFile(scriptUrl, 'utf8'))
  assert.ok(program)
  assert.deepEqual(diagnostics.filter(item => item.severity === 'error'), [])
  assert.ok(diagnostics.every(item => item.code === 'ADV_STATIC_FLOW_UNCERTAIN'))
})

test('theatre mirrors live game context into conditional opening lines', async () => {
  const program = await loadProgram()
  const cases: Array<{ context: TheatreContext, match: RegExp }> = [
    { context: { routeChoice: 'sky', form: 'traveller', pinChoice: 'auto', hasXiaoyun: false, stars: 1 }, match: /从剧场上空跳了过去/ },
    { context: { routeChoice: 'path', form: 'traveller', pinChoice: 'auto', hasXiaoyun: false, stars: 0 }, match: /沿着小路走了过来/ },
    { context: { routeChoice: '', form: 'traveller', pinChoice: 'auto', hasXiaoyun: false, stars: 0 }, match: /按需加载的 ADV\.JS 运行时/ },
    { context: { routeChoice: 'sky', form: 'xiaoyun', pinChoice: 'element', hasXiaoyun: true, stars: 2 }, match: /Markdown 剧本实时驱动/ },
  ]
  for (const item of cases) {
    const session = await openTheatre(program, item.context)
    const opening = session.frame()
    assert.equal(opening.kind, 'dialog')
    assert.match(opening.text, item.match)
  }
})

test('controller auto-bookmarks the fork by choice ID, preserves manual saves, and reconciles stage state', async () => {
  const program = await loadProgram()
  const cues: TheatreCue[] = []
  const reconciled: TheatreStageState[] = []
  const controller = await createTheatreController(program, {
    routeChoice: '',
    form: 'traveller',
    pinChoice: 'auto',
    hasXiaoyun: false,
    stars: 0,
  }, {
    onCue: cue => cues.push(cue),
    onReconcile: stage => reconciled.push(stage),
  })

  await controller.next()
  const fork = await controller.next()
  assert.equal(isForkFrame(fork.frame), true)
  assert.equal(fork.hasAutoBookmark, true)
  assert.equal(fork.hasManualSave, false)
  assert.equal(fork.frame.kind === 'choice' && fork.frame.options.some(o => o.id === 'stage-pin'), false)

  // Reactive context update unlocks Xiaoyun hairpin option without restarting.
  const unlocked = controller.syncContext({ hasXiaoyun: true })
  assert.equal(unlocked.frame.kind === 'choice' && unlocked.frame.options.some(o => o.id === 'stage-pin'), true)

  // Save manually on the sky branch, then switch to path and enter 2015 parallel timeline.
  await controller.choose('stage-sky')
  assert.equal(controller.stageState().routeChoice, 'sky')
  controller.saveManual()
  assert.equal(controller.state().hasManualSave, true)

  await controller.next()
  await controller.choose('sky-back')
  await controller.next()
  await controller.choose('stage-path')
  assert.equal(controller.stageState().routeChoice, 'path')

  await controller.next()
  await controller.choose('path-back')
  await controller.next()
  // Choosing parallel-2015 must NOT overwrite the player's manual save.
  await controller.choose(FORK_CHOICE_ID)
  const restored = controller.restoreSave()
  assert.ok(restored)
  assert.equal(restored.usedManual, true)
  assert.equal(controller.stageState().routeChoice, 'sky')
  assert.deepEqual(reconciled.at(-1), { routeChoice: 'sky', form: 'traveller', pinChoice: 'auto' })

  // Back from a fresh cue reconciles durable stage state too.
  await controller.next()
  await controller.choose('sky-back')
  await controller.next()
  await controller.choose('stage-pin')
  assert.equal(controller.stageState().pinChoice, 'adv')
  assert.equal(controller.stageState().form, 'xiaoyun')
  controller.back()
  assert.equal(controller.stageState().pinChoice, 'auto')
  assert.equal(controller.stageState().form, 'traveller')
  assert.deepEqual(cues, ['sky', 'path', 'spark', 'adv-pin'])
})

test('live capabilities and star count survive Back, auto-bookmark, and manual restore', async () => {
  const program = await loadProgram()
  const controller = await createTheatreController(program, {
    routeChoice: '',
    form: 'traveller',
    pinChoice: 'auto',
    hasXiaoyun: false,
    stars: 0,
  })

  await controller.next()
  await controller.next()
  // Enter 2015 branch before Xiaoyun unlocks or stars are collected.
  await controller.choose(FORK_CHOICE_ID)
  controller.saveManual()
  controller.syncContext({ hasXiaoyun: true, stars: 3 })

  // Back must keep live hasXiaoyun/stars and keep stage-pin visible.
  const afterBack = controller.back()
  assert.equal(controller.variables().hasXiaoyun, true)
  assert.equal(controller.variables().stars, 3)
  assert.equal(afterBack.frame.kind === 'choice' && afterBack.frame.options.some(o => o.id === 'stage-pin'), true)

  // Manual save captured earlier with false/0 must also keep live hasXiaoyun/stars.
  const afterManual = controller.restoreSave()
  assert.ok(afterManual)
  assert.equal(afterManual.usedManual, true)
  assert.equal(controller.variables().hasXiaoyun, true)
  assert.equal(controller.variables().stars, 3)

  // Auto-bookmark captured earlier with false/0 must preserve live context too.
  const autoOnly = await createTheatreController(program, {
    routeChoice: '',
    form: 'traveller',
    pinChoice: 'auto',
    hasXiaoyun: false,
    stars: 0,
  })
  await autoOnly.next()
  await autoOnly.next()
  await autoOnly.choose(FORK_CHOICE_ID)
  autoOnly.syncContext({ hasXiaoyun: true, stars: 4 })
  const afterAuto = autoOnly.restoreSave()
  assert.ok(afterAuto)
  assert.equal(afterAuto.usedManual, false)
  assert.equal(autoOnly.variables().hasXiaoyun, true)
  assert.equal(autoOnly.variables().stars, 4)
  assert.equal(afterAuto.frame.kind === 'choice' && afterAuto.frame.options.some(o => o.id === 'stage-pin'), true)
})

test('external form and hairpin changes sync before manual save and restore', async () => {
  const program = await loadProgram()
  const controller = await createTheatreController(program, {
    routeChoice: '',
    form: 'traveller',
    pinChoice: 'auto',
    hasXiaoyun: true,
    stars: 1,
  })

  controller.syncContext({ form: 'xiaoyun', pinChoice: 'element' })
  controller.saveManual()
  const restored = controller.restoreSave()
  assert.ok(restored)
  assert.equal(restored.usedManual, true)
  assert.deepEqual(controller.stageState(), {
    routeChoice: '',
    form: 'xiaoyun',
    pinChoice: 'element',
  })
})

test('the ADV.JS theatre station is interactable and pulses when entered', () => {
  const game = new Journey()
  game.visit(stations.adv - 1.1)
  assert.equal(game.interactable?.id, 'theatre')
  assert.equal(game.interact(), 'theatre')
  assert.ok(game.pulse('theatre', 1.2) > 0)
})

test('full generated journey.adv.md compiles with zero diagnostics and includes branches, notes, eggs, ending, and worldlines', async () => {
  const built = buildJourneyScript({ includeSpoilers: true })
  assert.deepEqual(built.stats, {
    reachedChapters: memories.length,
    totalChapters: memories.length,
    truncated: false,
  })
  const { program, diagnostics } = await compileJourneyScriptDiagnostics(built.source)
  assert.ok(program)
  assert.deepEqual(diagnostics, [])
  assert.match(built.source, /#ch-01/)
  assert.match(built.source, /#ch-decision-refuse/)
  assert.match(built.source, /#ch-decision-stay/)
  assert.match(built.source, /#ch-adv-sky/)
  assert.match(built.source, /#ch-adv-path/)
  assert.match(built.source, /@小云/)
  assert.match(built.source, /✦ 彩蛋/)
  assert.match(built.source, /人生不是一场马拉松/)
  assert.match(built.source, /1\.048596%/)
  assert.match(built.source, /#epilogue/)
})

test('journey.adv.md truncates future chapters before completion and still compiles cleanly', async () => {
  const built = buildJourneyScript({ furthestX: stations.adv, completed: false })
  assert.equal(built.stats.truncated, true)
  assert.ok(built.stats.reachedChapters < memories.length)
  const { program, diagnostics } = await compileJourneyScriptDiagnostics(built.source)
  assert.ok(program)
  assert.deepEqual(diagnostics, [])
  assert.match(built.source, /#ch-adv-sky/)
  assert.match(built.source, /#to-be-continued/)
  assert.equal(built.source.includes('普通小狗'), false)
  assert.equal(built.source.includes('2025.11'), false)
  assert.equal(built.source.includes('#meadow-ending'), false)
})

test('journey.adv.md includes #sea-1997 when sea or birth island has been discovered', async () => {
  const built = buildJourneyScript({
    furthestX: start,
    completed: false,
    birthSeen: true,
    seaFound: true,
  })
  const { program, diagnostics } = await compileJourneyScriptDiagnostics(built.source)
  assert.ok(program)
  assert.deepEqual(diagnostics, [])
  assert.equal(built.stats.reachedChapters, 1)
  assert.equal(built.stats.truncated, true)
  assert.match(built.source, /#sea-1997/)
  assert.match(built.source, /All at sea\./)
})

test('journey.adv.md unlocks the full script once the journey is completed', async () => {
  const built = buildJourneyScript({ furthestX: stations.adv, completed: true })
  assert.equal(built.stats.truncated, false)
  assert.equal(built.stats.reachedChapters, memories.length)
  assert.match(built.source, /#meadow-ending/)
})
