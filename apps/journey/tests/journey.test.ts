import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Use the built-in runner with the workspace's tsx.
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { fieldStart, floorAt, ground, landmarks, memories, propsX, stars, start, stations, yearbook } from '../src/game/level'
import { FollowCamera, projectCamera } from '../src/world/camera'

const idle = { right: 0, forward: 0, orbit: 0 }
const right = { ...idle, right: 1 }
const forward = { ...idle, forward: 1 }

function travel(game: Journey, fps: number) {
  for (let frame = 0; frame < fps * 55; frame++) {
    if (!game.fanActive && game.interactable?.id === 'electricFan')
      game.interact()
    if (game.grounded && game.vx === 0 && game.x > start + 1)
      game.jump()
    game.advance(1 / fps, right)
    if (game.atEdge)
      return
  }
  assert.fail(`Stuck on the trail at x=${game.x}, height=${game.y}`)
}

for (const fps of [12, 30, 60, 120]) {
  test(`playable from the first jump through the camera turn at ${fps} fps`, () => {
    const effects: string[] = []
    const game = new Journey(effect => effects.push(effect))
    game.depart()
    assert.equal(game.phase, 'trail')
    travel(game, fps)
    assert.equal(game.z, 0)
    assert.equal(game.bridge, 1)
    assert.equal(game.posted, true)
    assert.deepEqual(game.collected, [true, true, true])
    assert.deepEqual(effects.filter(e => !['jump', 'land', 'coin', 'poke', 'change'].includes(e)), ['star', 'wind', 'grow', 'star', 'letter', 'star'])
    game.advance(0.15, right)
    assert.equal(game.phase, 'trail')
    game.depart()
    const previous = game.x
    game.advance(0.01, idle)
    assert.equal(game.x, previous)
    assert.equal(game.phase, 'turn')
    for (let i = 0; i < fps * 5.3; i++)
      game.advance(1 / fps, idle)
    assert.equal(game.phase, 'meadow')
    assert.equal(game.x, fieldStart)
    assert.equal(game.y, ground(game.x, game.z))
    for (let i = 0; i < fps; i++)
      game.advance(1 / fps, forward)
    assert.ok(game.x > fieldStart + 4)
    for (let i = 0; i < fps; i++)
      game.advance(1 / fps, right)
    assert.ok(game.z > 4)
    assert.ok(game.grounded)
    assert.equal(game.y, ground(game.x, game.z))
  })
}

test('a fall recovers at the checkpoint while a jump cannot be repeated in air', () => {
  const game = new Journey()
  game.jump()
  game.advance(0.12, idle)
  const speed = game.vy
  game.jump()
  game.advance(0.12, idle)
  assert.ok(game.vy < speed)
  game.x = stations.fan + 2
  for (let i = 0; i < 80; i++)
    game.advance(1 / 60, idle)
  assert.ok(game.grounded && game.recovering > 0 && game.fanHint > 0)
})

test('camera preview and restart are reversible and do not grant stars', () => {
  const game = new Journey()
  game.toEdge()
  assert.ok(game.atEdge)
  assert.deepEqual(game.collected, [false, false, false])
  game.depart()
  for (let i = 0; i < 5; i++)
    game.advance(0.1, idle, true)
  assert.equal(game.phase, 'meadow')
  game.look(Math.PI / 2, 0)
  game.advance(0.15, forward)
  assert.ok(game.z > 0)
  game.toEdge()
  game.restart()
  assert.equal(game.phase, 'trail')
  assert.equal(game.x, start)
  assert.equal(game.bridge, 0)
  assert.equal(game.posted, false)
})

test('the living bridge supports feet only after it grows, objects in the meadow have colliders', () => {
  assert.ok(!Number.isFinite(floorAt(stations.bridgeStart + 2, 0)))
  assert.ok(Number.isFinite(floorAt(stations.bridgeStart + 2, 1)))
  const game = new Journey()
  game.phase = 'meadow'
  const home = landmarks[0]
  game.x = home.x - 4
  game.z = home.z
  game.y = game.floor
  for (let i = 0; i < 100; i++)
    game.advance(1 / 30, forward)
  assert.equal(game.landmark?.id, 'house')
  assert.ok(game.x <= home.x - home.radius)
})

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `expected ${expected} but got ${actual}`)
}

test('the camera holds its focal plane, clip planes and inverse throughout the orbit', () => {
  const cam = new PerspectiveCamera(45, 1, 0.05, 175)
  const height = 7.5
  for (const aspect of [0.46, 1, 16 / 9, 2.32]) {
    for (const blend of [0, 0.001, 0.1, 0.5, 0.8, 1]) {
      projectCamera(cam, aspect, height, 9, blend)
      const project = (x: number, y: number, depth: number) =>
        new Vector3(x, y, -depth).applyMatrix4(cam.projectionMatrix)
      const focal = project(height * aspect / 2, height / 2, 9)
      near(focal.x, 1)
      near(focal.y, 1)
      near(project(0, 0, cam.near).z, -1)
      near(project(0, 0, cam.far).z, 1)
      const restored = focal.applyMatrix4(cam.projectionMatrixInverse)
      near(restored.x, height * aspect / 2)
      near(restored.y, height / 2)
      near(restored.z, -9)
      const close = project(1, 1, 2)
      const distant = project(1, 1, 30)
      if (!blend)
        near(close.x, distant.x)
      else
        assert.ok(close.x > distant.x)
      if (blend === 1) {
        const perspective = new PerspectiveCamera(cam.fov, aspect, cam.near, cam.far)
        const expected = new Vector3(1, 1, -2).project(perspective)
        near(close.distanceTo(expected), 0)
      }
    }
  }
})

test('the player stays in frame from side view to third person, including a resize', () => {
  const game = new Journey()
  const rig = new FollowCamera()
  const cam = new PerspectiveCamera()
  game.toEdge()
  game.depart()
  let yaw = 0
  let previous = new Vector3()
  for (let frame = 0; frame < 325; frame++) {
    game.advance(1 / 60, idle)
    rig.update(cam, game, frame < 160 ? 16 / 9 : 0.462, 1 / 60, false)
    cam.updateMatrixWorld()
    assert.ok(rig.yaw >= yaw && rig.yaw - yaw < 0.01)
    yaw = rig.yaw
    if (frame !== 0 && frame !== 160)
      assert.ok(previous.distanceTo(cam.position) < 0.2)
    previous = cam.position.clone()
    for (const h of [0, 2.04]) {
      const p = new Vector3(game.x, game.y + h, game.z).project(cam)
      assert.ok(Math.abs(p.x) < 0.01 && Math.abs(p.y) < 0.8 && Math.abs(p.z) < 1)
    }
  }
  near(yaw, Math.PI / 2)
  near(rig.reveal, 1)
  assert.equal(game.phase, 'meadow')
})

test('wind works both ways and a return trip cannot collect the same star twice', () => {
  const events: string[] = []
  const game = new Journey(e => events.push(e))
  travel(game, 60)
  for (let frame = 0; frame < 3300 && game.x > start; frame++) {
    if (game.grounded && game.vx === 0)
      game.jump()
    game.advance(1 / 60, { ...idle, right: -1 })
  }
  assert.ok(game.x < start + 1, `stranded at ${game.x}`)
  assert.equal(events.filter(event => event === 'star').length, 3)
  assert.equal(events.filter(event => event === 'wind').length, 2)
})

test('the 2023 stop unlocks both forms with the same physics and no free stars', () => {
  const game = new Journey()
  game.visit(stations.yun - 0.4)
  game.transform()
  assert.equal(game.form, 'traveller')
  game.advance(0.15, right)
  game.advance(0.1, right)
  assert.ok(game.unlocked)
  game.jump()
  game.advance(0.15, right)
  const before = [game.x, game.y, game.vy, game.grounded]
  game.transform()
  assert.equal(game.form, 'xiaoyun')
  assert.deepEqual([game.x, game.y, game.vy, game.grounded], before)
  game.toEdge()
  game.depart()
  game.transform()
  assert.equal(game.form, 'xiaoyun')
  for (let i = 0; i < 6; i++)
    game.advance(0.1, idle, true)
  game.transform()
  assert.equal(game.form, 'traveller')
  assert.deepEqual(game.collected, stars.map(() => false))
  game.restart()
  assert.equal(game.unlocked, false)
})

test('the yearbook links this year to each project’s original stop', () => {
  const game = new Journey()
  for (const entry of yearbook) {
    game.visit(entry.x)
    assert.ok(memories[game.chapter].title.includes(entry.name.split(' ')[0]))
    assert.equal(game.y, game.floor)
    assert.ok(Number.isFinite(game.y))
    assert.equal(game.unlocked, entry.x >= stations.yun)
    assert.equal(game.posted, false)
    assert.equal(game.collected.some(Boolean), false)
  }
  game.visit(yearbook[0].x)
  game.jump()
  for (let i = 0; i < 8; i++)
    game.advance(0.1, right)
  assert.equal(game.choice, 'sky')
  game.visit(yearbook[0].x)
  for (let i = 0; i < 8; i++)
    game.advance(0.1, right)
  assert.equal(game.choice, 'path')
})

test('all three memories in the meadow can be discovered once and reset', () => {
  const events: string[] = []
  const game = new Journey(e => events.push(e))
  game.phase = 'meadow'
  for (const point of landmarks) {
    game.x = point.x - point.radius - 1
    game.z = point.z
    game.y = game.floor
    game.advance(0.12, idle)
    assert.equal(game.landmark?.id, point.id)
    assert.ok(game.found.has(point.id))
  }
  assert.deepEqual(events, ['discover', 'discover', 'discover'])
  game.restart()
  assert.equal(game.found.size, 0)
})

for (const fps of [12, 60, 120]) {
  test(`walking back restores the side camera and the entire trail at ${fps} fps`, () => {
    const events: string[] = []
    const game = new Journey(e => events.push(e))
    travel(game, fps)
    game.transform()
    game.found.add('mill')
    game.depart()
    for (let i = 0; i < 6 * fps; i++)
      game.advance(1 / fps, idle)
    const cam = new PerspectiveCamera()
    const rig = new FollowCamera()
    const reduced = fps === 12
    // Face back through the entrance after several full orbits, or just use S.
    if (fps === 120) {
      game.z = 1.32
      game.look(5 * Math.PI, 0.19)
    }
    rig.update(cam, game, 1.6, 1 / fps, reduced)
    let previous = cam.position.clone()
    for (let i = 0; i < 6 * fps; i++) {
      game.advance(1 / fps, fps === 120 ? forward : { ...idle, forward: -1 }, reduced)
      rig.update(cam, game, 1.6, 1 / fps, reduced)
      if (!reduced)
        assert.ok(previous.distanceTo(cam.position) < 0.9, `camera cut at ${game.turn}`)
      previous = cam.position.clone()
    }
    assert.equal(game.phase, 'trail')
    assert.equal(game.z, 0)
    assert.equal(game.turn, 0)
    near(cam.projectionMatrix.elements[11], 0)
    assert.ok(!game.atEdge && game.grounded)
    assert.equal(game.form, 'xiaoyun')
    assert.ok(game.found.has('mill'))
    assert.equal(game.bridge, 1)
    assert.equal(game.posted, true)
    for (let i = 0; i < 55 * fps && game.x > start; i++)
      game.advance(1 / fps, { ...idle, right: -1 })
    assert.ok(game.x <= start, `stuck at ${game.x}`)
    assert.equal(game.chapter, 0)
    assert.equal(events.filter(e => e === 'star').length, 3)
    assert.ok(!events.includes('return'))
    travel(game, fps)
    game.depart()
    for (let i = 0; i < 6 * fps; i++)
      game.advance(1 / fps, idle)
    assert.equal(game.phase, 'meadow')
    assert.ok(game.meadowTime < 1)
    assert.equal(game.yaw, Math.PI / 2)
  })
}

test('walking along the edge of the meadow off the path does not pull the camera back', () => {
  const game = new Journey()
  game.toEdge()
  game.depart()
  for (let i = 0; i < 60; i++)
    game.advance(0.1, idle)
  game.z = 6
  for (let i = 0; i < 20; i++)
    game.advance(0.1, { ...idle, forward: -1 })
  assert.equal(game.phase, 'meadow')
  assert.equal(game.nearTrail, true)
  game.returnToTrail()
  for (let i = 0; i < 48; i++) {
    game.advance(0.1, idle)
    if (game.x < 46)
      assert.ok(Math.abs(game.z) <= 1.1)
  }
  assert.equal(game.phase, 'trail')
})

test('egg toast tracks countdown progress, pauses while hovered, and dismisses cleanly', () => {
  const game = new Journey()
  game.depart()
  game.x = propsX.webResume
  game.y = floorAt(game.x, game.bridge, game.riverFrozen)
  assert.equal(game.interactable?.id, 'webResume')

  game.interact()
  assert.match(game.egg?.title ?? '', /Web Resume/)
  assert.equal(game.eggDuration, 5)
  assert.equal(game.eggProgress, 1)

  for (let i = 0; i < 10; i++)
    game.advance(0.1, idle)
  assert.ok(Math.abs(game.eggTimer - 4) < 0.05)
  assert.ok(Math.abs(game.eggProgress - 0.8) < 0.01)

  const pausedAt = game.eggTimer
  game.eggPaused = true
  for (let i = 0; i < 60; i++)
    game.advance(0.1, idle)
  assert.match(game.egg?.title ?? '', /Web Resume/)
  assert.equal(game.eggTimer, pausedAt)

  game.eggPaused = false
  for (let i = 0; i < 10; i++)
    game.advance(0.1, idle)
  assert.ok(Math.abs(game.eggTimer - 3) < 0.05)

  game.dismissEgg()
  assert.equal(game.egg, undefined)
  assert.equal(game.eggTimer, 0)
  assert.equal(game.eggDuration, 0)
  assert.equal(game.eggProgress, 0)
  assert.equal(game.eggPaused, false)
})
