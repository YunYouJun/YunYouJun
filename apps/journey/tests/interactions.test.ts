import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Box3, Group, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { meadowTodoSpot, propsX, stations } from '../src/game/level'
import { disposeWorld } from '../src/world/art'
import { FollowCamera } from '../src/world/camera'
import { Models } from '../src/world/models'
import { makePrologue } from '../src/world/prologue'
import { desktopQuality, mobileQuality } from '../src/world/quality'
import { buildYunLeFunLogo, buildYunTodoStand } from '../src/world/workEggs'

test('wish flight starts at either stand, leaves a bounded wake and restarts cleanly', async () => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.endsWith('.glb?url'))
        return { url: 'data:text/javascript,export default "stub://cloud.glb"', shortCircuit: true }
      return next(specifier, context)
    },
  })
  const { makeFlight } = await import('../src/world/flight').finally(() => hooks.deregister())
  for (const quality of [desktopQuality, mobileQuality]) {
    const game = new Journey()
    game.visit(propsX.yunTodo)
    const root = new Group()
    const rig = new FollowCamera()
    const camera = new PerspectiveCamera()
    const { update, wishPlane } = makeFlight(new Models(quality), root, quality)
    const plane = root.getObjectByName('WishPlane')
    const wake = root.getObjectByName('WishWake')
    assert.ok(plane instanceof Group && wake instanceof InstancedMesh)
    assert.equal(wake.count, quality.mobile ? 12 : 24)
    assert.ok(wake.userData.keepColor)
    const transform = new Matrix4()
    const scale = new Vector3()
    const anchor = wishPlane.position
    for (const reduced of [false, true]) {
      if (reduced) {
        game.toMeadow(false)
        game.x = meadowTodoSpot.x
        game.z = meadowTodoSpot.z
        rig.yaw = 2.3
      }
      game.launchWish('飞向明天')
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(wishPlane.active)
      assert.equal(wishPlane.position, anchor)
      assert.deepEqual(anchor.toArray(), [game.wishOrigin.x, game.wishOrigin.y, game.wishOrigin.z])
      for (let i = 0; i < wake.count; i++) {
        wake.getMatrixAt(i, transform)
        assert.equal(scale.setFromMatrixScale(transform).length(), 0)
      }
      game.wishTimer *= 0.6
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(anchor.y > game.wishOrigin.y)
      assert.ok(anchor.equals(plane.getWorldPosition(new Vector3())))
      wake.getMatrixAt(3, transform)
      assert.ok(scale.setFromMatrixScale(transform).length() > 0)
      const mid = anchor.clone()
      rig.yaw += 1
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(mid.equals(anchor), 'orbiting must not drag a paused plane')
      game.wishTimer = 0.01
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(anchor.y > mid.y && plane.scale.x < 0.01)
    }
    game.wishTimer = 0
    update(game, 0, 0, rig, camera)
    assert.equal(wishPlane.active, false)
    assert.equal(wake.parent?.visible, false)
    disposeWorld(root, {} as Art)
  }
})

test('cassette, lamp and bottle respond after batching and return to rest', () => {
  const root = new Group()
  const update = makePrologue(new Models(mobileQuality), root)
  const game = new Journey()
  game.visit(stations.exam + 1.05)
  const sparks = root.getObjectByName('CassetteSparks')
  const tape = root.getObjectByName('CassetteTape')
  assert.ok(sparks instanceof Group && tape instanceof Mesh)
  assert.equal(sparks.children.length, 4)
  const rest = tape.geometry.attributes.position.array.slice()
  assert.equal(game.interact(), 'cassette')
  game.time += 0.32
  update(game, game.time)
  assert.ok(sparks.visible && sparks.children.every(dot => dot.scale.x > 0.01))
  assert.notDeepEqual(tape.geometry.attributes.position.array, rest)
  game.time += 1.3
  update(game, game.time)
  assert.ok(!sparks.visible)
  assert.deepEqual(tape.geometry.attributes.position.array, rest)

  game.visit(stations.decision + 1.45)
  const chain = root.getObjectByName('LampChain')
  const glow = root.getObjectByName('LampGlow')
  assert.ok(chain instanceof Group && glow instanceof Mesh)
  const bob = chain.children[1]
  const restY = bob.position.y
  for (const refuse of [true, false]) {
    if (refuse)
      game.recordRefusedDecision()
    else
      assert.equal(game.interact(), 'decision')
    game.time += 0.2
    update(game, game.time)
    assert.ok(bob.position.y < restY - 0.1 && chain.rotation.z > 0)
    assert.ok(glow.scale.x > 1.3 && glow.material.opacity > 0.8)
    game.time += 1.2
    update(game, game.time)
    assert.equal(bob.position.y, restY)
    assert.equal(glow.scale.x, 1)
  }

  game.visit(propsX.seaBottle)
  game.inSea = true
  const cork = root.getObjectByName('BottleCork')
  const glint = root.getObjectByName('BottleGlint')
  assert.ok(cork && glint)
  const seated = cork.position.y
  assert.equal(game.interact(), 'seaBottle')
  game.time += 0.2
  update(game, game.time)
  assert.ok(cork.position.y > seated + 0.1 && glint.visible)
  game.time += 1.2
  update(game, game.time)
  assert.ok(!glint.visible && cork.position.y === seated)
  disposeWorld(root, {} as Art)
})

test('wish celebration keeps the emblem seated and all four beads compact after the poke ends', () => {
  const game = new Journey()
  game.visit(propsX.yunTodo)
  game.launchWish('出发')
  const root = new Group()
  const models = new Models()
  const update = buildYunTodoStand(models, root)
  models.batch(root)
  const icon = root.getObjectByName('YunTodoGlassIcon')
  const collar = root.getObjectByName('YunTodoCollar')
  const beads = root.getObjectByName('YunTodoSparkles')
  assert.ok(icon && collar && beads)
  const rest = icon.position.y
  const heights = new Set<number>()
  for (let i = 1; i <= 60; i++) {
    game.wishTimer = game.wishDuration - i * 0.1
    update(0, 0, game)
    assert.equal(icon.position.y, collar.position.y)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    assert.ok(size.x < 1.2 && size.y < 1.2 && size.z < 0.8)
    if (i > 15) {
      assert.ok(icon.position.y > rest)
      beads.children.forEach((dot, index) => {
        if (dot.visible && dot.position.y > 0.9)
          heights.add(index)
      })
    }
  }
  assert.equal(heights.size, 4)
  game.wishTimer = 0
  update(0, 0, game)
  assert.equal(icon.position.y, rest)
  disposeWorld(root, {} as Art)
})

test('buildYunLeFunLogo preserves animated parts after batching, stays compact, and resets cleanly', () => {
  const game = new Journey()
  game.visit(propsX.yunlefun)
  const root = new Group()
  const models = new Models()
  const update = buildYunLeFunLogo(models, root)
  models.batch(root)

  const emblem = root.getObjectByName('YunLeFunEmblem')
  const play = root.getObjectByName('YunLeFunPlay')
  const dot = root.getObjectByName('YunLeFunDot')
  const sparkles = root.getObjectByName('YunLeFunSparkles')
  assert.ok(emblem && play && dot && sparkles)

  update(0, 0, game)
  const restSize = new Box3().setFromObject(root).getSize(new Vector3())
  assert.ok(restSize.x < 1.1 && restSize.y < 1.3 && restSize.z < 0.7)
  assert.equal(sparkles.children.every(child => !child.visible), true)

  // Sweep the full pulse + quarter-turn rotation with production squash/stretch bounce applied.
  let sawSparkle = false
  let maxZ = 0
  for (let i = 1; i <= 25; i++) {
    const p = i / 25
    const bounce = p * Math.sin((1 - p) * Math.PI * 4)
    root.scale.set(1 - bounce * 0.065, 1 + bounce * 0.135, 1 - bounce * 0.065)
    update(p, 4.65, game)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    maxZ = Math.max(maxZ, size.z)
    assert.ok(size.x < 1.1 && size.y < 1.3 && size.z < 0.7, `bounds exceeded at p=${p}: ${size.toArray().join(',')}`)
    if (sparkles.children.some(child => child.visible))
      sawSparkle = true
  }
  assert.ok(sawSparkle, 'sparkles must become visible during poke')
  assert.ok(maxZ < 0.7, `expected maxZ < 0.7, got ${maxZ}`)
  root.scale.set(1, 1, 1)

  update(0, 0, game)
  assert.equal(sparkles.children.every(child => !child.visible), true)
  disposeWorld(root, {} as Art)
})
