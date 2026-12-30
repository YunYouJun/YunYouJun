import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Use the same built-in runner as the journey tests.
import { test } from 'node:test'
import { Box3, Group } from 'three'
import { bagSummary } from '../src/game/backpack'
import { Journey } from '../src/game/journey'
import { decisionStayedText, floorAt, landmarks, start, stations } from '../src/game/level'
import { Models } from '../src/world/models'
import { makePlayer } from '../src/world/player'
import { buildTraveller } from '../src/world/traveller'

test('souvenirs unlock at their own stations and survive backtracking', () => {
  const game = new Journey()
  const initial = bagSummary(game)
  assert.equal(initial.totalCount, 12)
  assert.equal(initial.unlockedCount, 1)
  assert.equal(initial.items[0].title, '海风纸风车')
  assert.equal(new Set(initial.items.map(item => item.id)).size, 12)
  const stops = [
    start,
    stations.exam,
    stations.decision,
    stations.hamster,
    stations.plane,
    stations.launch,
    stations.graduate,
    stations.cooling,
    stations.advStart,
    stations.thesis,
    stations.cookStart,
    stations.yun,
  ]
  stops.forEach((x, i) => {
    if (i === 0)
      return
    game.furthest = x - 0.001
    assert.equal(bagSummary(game).items[i].unlocked, false)
    game.furthest = x
    assert.equal(bagSummary(game).items[i].unlocked, true)
    assert.equal(bagSummary(game).unlockedCount, stops.filter(stop => stop <= x).length)
  })
  game.visit(start)
  assert.equal(bagSummary(game).unlockedCount, 12)
  game.restart()
  game.stay(true)
  const memo = bagSummary(game).items[2]
  assert.ok(memo.unlocked)
  assert.equal(memo.note, decisionStayedText)
  assert.equal(bagSummary(game).unlockedCount, 2)
})

test('the bag counts stars, meadow landmarks and the sea discovery independently', () => {
  const game = new Journey()
  const empty = bagSummary(game)
  assert.equal(empty.seaFound, false)
  assert.equal(empty.starsCount, 0)
  assert.equal(empty.landmarksCount, 0)
  game.collected[0] = game.collected[2] = true
  game.found.add(landmarks[1].id)
  game.seaFound = true
  const bag = bagSummary(game)
  assert.equal(bag.starsCount, 2)
  assert.equal(bag.starsTotal, 3)
  assert.equal(bag.landmarksCount, 1)
  assert.equal(bag.landmarksTotal, 3)
  assert.equal(bag.seaFound, true)
  assert.equal(bag.unlockedCount, 1)
})

test('all unlocked destinations land on solid trail platforms', () => {
  const game = new Journey()
  game.visit(stations.yun)
  for (const item of bagSummary(game).items) {
    assert.ok(item.unlocked)
    assert.ok(item.x >= start && item.x < stations.threshold, item.title)
    assert.ok(Number.isFinite(floorAt(item.x, 0)), item.title)
    game.visit(item.x)
    assert.equal(game.y, game.floor)
    assert.ok(game.grounded)
  }
})

test('the pocket opens behind the slider towards negative X and resets for export', () => {
  const { root, pose } = buildTraveller(new Models(), new Group())
  const bag = root.getObjectByName('Backpack')!
  const slider = bag.getObjectByName('PocketSlider')!
  const pocket = bag.getObjectByName('PocketMouth')!
  const pull = bag.getObjectByName('PocketPull')!
  const rest = { time: 0, stride: 0, run: 0, flight: 0, tilt: 0, turn: 0, look: 0 }
  pose({ ...rest, bagOpen: 0 })
  const closed = slider.position.clone()
  const angle = pull.rotation.z
  assert.equal(closed.x, 0.135)
  assert.equal(pocket.visible, false)
  pose({ ...rest, bagOpen: 0.5 })
  assert.notEqual(pull.rotation.z, angle)
  const midway = slider.position.x
  const half = new Box3().setFromObject(pocket, true)
  pose({ ...rest, bagOpen: 1 })
  assert.ok(slider.position.x < midway && midway < closed.x)
  assert.ok(Math.abs(slider.position.x + 0.155) < 1e-6)
  assert.equal(slider.position.y, closed.y)
  assert.equal(slider.position.z, closed.z)
  assert.ok(pocket.visible)
  const full = new Box3().setFromObject(pocket, true)
  assert.ok(full.min.y < half.min.y && full.min.z < half.min.z)
  assert.ok(full.min.x < half.min.x && full.max.x === half.max.x)
  pose(rest)
  assert.ok(slider.position.equals(closed))
  assert.equal(pocket.visible, false)
})

test('paused frames present the backpack without advancing the journey', () => {
  const game = new Journey()
  const { walk, hero } = makePlayer(new Models(), new Group())
  const slider = hero.getObjectByName('PocketSlider')!
  const frame = () => walk(game, 0, false, undefined, true, 1 / 60)
  const facing = game.facing
  walk(game, 0, false, undefined, false, 0)
  for (let i = 0; i < 15; i++)
    frame()
  assert.ok(slider.position.x < 0.135 && slider.position.x > -0.155)
  for (let i = 0; i < 18; i++)
    frame()
  assert.equal(frame(), 1)
  assert.ok(Math.cos(hero.parent!.rotation.y) < -0.9)
  assert.equal(game.facing, facing)
  assert.equal(game.time, 0)
  assert.equal(game.x, start)
})
