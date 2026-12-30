import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Box3, Group, Mesh, PerspectiveCamera } from 'three'
import { Journey } from '../src/game/journey'
import { birthIsland, propsX } from '../src/game/level'
import { babyHeadDepth, babyHeadWidth, birth1997 } from '../src/world/birth1997'
import { FollowCamera } from '../src/world/camera'
import { Models } from '../src/world/models'

test('babyHeadWidth and babyHeadDepth form plump lower cheeks', () => {
  assert.ok(babyHeadWidth(-0.12) > babyHeadWidth(0.2))
  assert.ok(babyHeadDepth(0, -0.05, true) > 0)
  assert.ok(babyHeadDepth(0, -0.05, false) < 0)
})

test('birth1997 builds finite geometry, squishes cloud cradle under 9.5 jin baby, and clears keepsakes', () => {
  const scene = new Group()
  const update = birth1997(new Models(), scene)
  const root = scene.children[0] as Group
  assert.ok(root)

  let meshCount = 0
  root.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    meshCount++
    const pos = obj.geometry.getAttribute('position')
    assert.ok(pos && pos.count > 0)
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)), `non-finite x at ${i}`)
      assert.ok(Number.isFinite(pos.getY(i)), `non-finite y at ${i}`)
      assert.ok(Number.isFinite(pos.getZ(i)), `non-finite z at ${i}`)
    }
  })
  assert.ok(meshCount > 0)

  const baby = root.getObjectByName('Baby1997')!
  const cradle = root.getObjectByName('Cradle1997')!
  const cloudBed = root.getObjectByName('CloudBed1997')!
  const needle = root.getObjectByName('ScaleNeedle1997')!
  const tag = root.getObjectByName('WeightTag1997')!
  assert.ok(baby && cradle && cloudBed && needle && tag)

  const game = new Journey()
  game.visit(propsX.birth1997)
  game.birthSeen = false
  game.time = 1
  update(game, 1)
  assert.equal(baby.visible, false)
  assert.equal(cloudBed.scale.y, 1)
  assert.ok(needle.rotation.z > 1)

  game.birthSeen = true
  game.birthAnimAt = 0
  game.time = 3.5
  update(game, 3.5)
  assert.equal(baby.visible, true)
  assert.ok(cloudBed.scale.y < 0.88, `expected squished cloud y, got ${cloudBed.scale.y}`)
  assert.ok(cloudBed.scale.x > 1.06, `expected squished cloud x, got ${cloudBed.scale.x}`)
  assert.ok(needle.rotation.z < -0.9, `expected red-zone needle, got ${needle.rotation.z}`)

  // Keep cradle and 9.5 weight tag clear of Deep Blue chess and Mars Pathfinder.
  cradle.rotation.z = 0
  root.updateMatrixWorld(true)
  const cradleBox = new Box3().setFromObject(cradle)
  const minLocalX = cradleBox.min.x - root.position.x
  const maxLocalX = cradleBox.max.x - root.position.x
  assert.ok(minLocalX >= -0.76, `cradle extends too far left: ${minLocalX}`)
  assert.ok(maxLocalX <= 0.76, `cradle extends too far right: ${maxLocalX}`)
})

test('FollowCamera keeps player and 1997 birth island framed on narrow and wide screens', () => {
  const aspects = [0.46, 0.75, 1.0, 1.78]
  for (const aspect of aspects) {
    for (const [x, facing] of [
      [propsX.birth1997, 1],
      [propsX.birth1997, -1],
      [birthIsland.left + 0.65, -1],
    ] as const) {
      const game = new Journey()
      game.visit(x)
      game.facing = facing
      const camera = new PerspectiveCamera(40, aspect, 0.1, 200)
      const rig = new FollowCamera()
      rig.update(camera, game, aspect, 1 / 60, true)

      const halfWidth = 1 / camera.projectionMatrix.elements[0]
      const leftEdge = camera.position.x - halfWidth
      const rightEdge = camera.position.x + halfWidth

      assert.ok(leftEdge >= birthIsland.left - 2.25, `aspect ${aspect} x ${x}: leftEdge ${leftEdge} went too far west`)
      assert.ok(game.x >= leftEdge + 0.5, `aspect ${aspect} x ${x} facing ${facing}: player clipped on left (${leftEdge})`)
      assert.ok(game.x <= rightEdge - 0.5, `aspect ${aspect} x ${x} facing ${facing}: player clipped on right (${rightEdge})`)
      if (x === propsX.birth1997) {
        assert.ok(propsX.birth1997 >= leftEdge + 0.5, `aspect ${aspect}: baby clipped on left (${leftEdge})`)
        assert.ok(propsX.birth1997 <= rightEdge - 0.5, `aspect ${aspect}: baby clipped on right (${rightEdge})`)
      }
    }
  }
})
