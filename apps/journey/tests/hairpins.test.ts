import type { Hairpin } from '../src/game/hairpins'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the journey simulation.
import { test } from 'node:test'
import { Group, Texture, Vector3 } from 'three'
import { Autoplay } from '../src/game/autoplay'
import { choices, pinAt } from '../src/game/hairpins'
import { Journey } from '../src/game/journey'
import { memories, stations, yearbook } from '../src/game/level'
import { attachHairpins } from '../src/world/hairpins'

test('the first pin is Element Plus, followed by the respective projects in both directions', () => {
  const stops: [number, Hairpin][] = [
    [stations.advStart, 'adv'],
    [stations.element, 'element'],
    [stations.blog, 'valaxy'],
    [stations.cookStart, 'cook'],
    [stations.yun, 'element'],
    [stations.reading, 'heart'],
    [stations.games, 'star'],
    [stations.wechat, 'letter'],
    [stations.maintain, 'element'],
    [stations.template, 'adv'],
    [stations.release, 'valaxy'],
    [stations.fridge, 'cook'],
    [stations.yearbook, 'plane'],
  ]
  const game = new Journey()
  game.visit(stations.yun)
  game.transform()
  for (const [x, pin] of [...stops, ...stops.reverse()]) {
    game.visit(x)
    assert.equal(game.pin, pin)
    assert.equal(game.form, 'xiaoyun')
  }
  for (const choice of choices) {
    game.pinChoice = choice
    game.visit(stations.blog)
    assert.equal(game.pin, choice === 'auto' ? 'valaxy' : choice)
    game.transform()
    game.transform()
    game.advance(0.1, { right: 1, forward: 0, orbit: 0 })
    assert.equal(game.pinChoice, choice)
  }
  game.restart()
  assert.equal(game.pinChoice, 'auto')
  assert.equal(game.unlocked, false)
})

test('only one socket attachment is visible and removing it leaves hair untouched', () => {
  const model = new Group()
  const hair = new Group()
  const socket = new Group()
  socket.name = 'clipSocket'
  model.add(socket, hair)
  for (const id of ['Home', 'Original', 'Star']) {
    const piece = new Group()
    piece.name = `Clip_${id}`
    piece.position.set(-0.002, 0.038, 0.032)
    piece.rotation.set(0, -0.54, 0.25)
    piece.scale.setScalar(0.00001)
    socket.add(piece)
  }
  const wear = attachHairpins(model, new Proxy({} as Art, { get: () => new Texture() }))
  const original = model.getObjectByName('Clip_Original')!
  const seen = new Set<string>()
  for (const id of choices) {
    if (id === 'auto')
      continue
    wear(id)
    model.rotation.y += 0.38
    model.updateMatrixWorld(true)
    const visible = socket.children.filter(piece => piece.visible)
    assert.equal(visible.length, id === 'none' ? 0 : 1)
    for (const piece of visible) {
      assert.ok(piece.matrixWorld.equals(original.matrixWorld))
      assert.deepEqual(piece.scale, new Vector3(1, 1, 1))
      seen.add(piece.name)
    }
    assert.equal(hair.visible, true)
  }
  assert.equal(seen.size, choices.length - 2)
})

test('hands-free playback showcases project pins before changing back for the ending', () => {
  const game = new Journey()
  const guide = new Autoplay(game)
  const sequence = new Set<Hairpin>()
  for (let i = 0; i < 1500 && !guide.finished; i++) {
    game.advance(0.1, guide.read(game, true))
    if (game.form === 'xiaoyun') {
      sequence.add(game.pin)
      assert.equal(game.pin, pinAt(game.x))
    }
  }
  assert.deepEqual([...sequence], ['element', 'heart', 'star', 'letter', 'adv', 'valaxy', 'cook', 'plane'])
  assert.equal(game.form, 'traveller')
})

test('the route, credited dates and 2026 milestones stay in chronological order', () => {
  let previous = -Infinity
  let date = 0
  for (const { x, title } of memories) {
    assert.ok(previous < x)
    previous = x
    const mark = /^(\d{4})(?:\.(\d{2}))?(?:\.(\d{2}))?/.exec(title)
    if (!mark) {
      assert.equal(x, stations.reading)
      continue
    }
    const current = Number(mark[1] + (mark[2] ?? '01') + (mark[3] ?? '01'))
    assert.ok(current >= date, title)
    date = current
  }
  for (const [x, title] of [
    [stations.launch, '2019.04'],
    [stations.cooling, '2019.08'],
    [stations.advStart, '2020.10'],
    [stations.element, '2021.02'],
    [stations.forest, '2021.07'],
    [stations.starters, '2021.09–10'],
    [stations.dark, '2022.02'],
    [stations.blog, '2022.03'],
    [stations.cookStart, '2022.04'],
    [stations.manor, '2022.07'],
    [stations.yun, '2023.03.23'],
  ] as const)
    assert.ok(memories.find(m => m.x === x)?.title.startsWith(title), title)
  const months = yearbook.map(e => e.month)
  assert.deepEqual(months, [...months].sort())
  assert.ok(yearbook.every(entry => entry.x < stations.maintain))
})
