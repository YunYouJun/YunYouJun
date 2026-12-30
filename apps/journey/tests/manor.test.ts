import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Box3, Group, Mesh } from 'three'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/level'
import { makeManor } from '../src/world/manor'
import { Models } from '../src/world/models'

function meshBounds(root: Group) {
  root.updateMatrixWorld(true)
  const box = new Box3()
  const part = new Box3()
  root.traverse((obj) => {
    if (obj instanceof Mesh) {
      obj.geometry.computeBoundingBox()
      if (obj.geometry.boundingBox) {
        part.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld)
        box.union(part)
      }
    }
  })
  return box
}

test('reunion dinner table sits cleanly between the Hangzhou milepost and chick without blocking the path', () => {
  const root = new Group()
  const update = makeManor(new Models(), root)
  const table = root.getObjectByName('manor-feast') as Group | undefined
  const turntable = root.getObjectByName('manor-turntable') as Group | undefined
  assert.ok(table instanceof Group)
  assert.ok(turntable instanceof Group)

  const game = new Journey()
  game.visit(stations.kitchen - 0.98)
  update(game, 1)

  assert.equal(table.visible, true)
  assert.ok(table.scale.x > 0.85)
  assert.equal(table.position.y, 0.24)

  const box = meshBounds(table)
  assert.ok(Number.isFinite(box.min.x) && Number.isFinite(box.max.x))
  assert.ok(Number.isFinite(box.min.y) && Number.isFinite(box.max.y))
  assert.ok(Number.isFinite(box.min.z) && Number.isFinite(box.max.z))
  assert.ok(box.max.z < -0.2, `table front edge z=${box.max.z} should clear walking path`)
  assert.ok(box.max.x < stations.kitchen + 0.53 - 0.3, `table right edge x=${box.max.x} should clear chick`)
  assert.ok(box.min.x > stations.manor + 0.42 + 0.1, `table left edge x=${box.min.x} should clear Hangzhou milepost`)
})

test('interacting near the reunion table feeds the chick and spins the lazy susan cleanly', () => {
  const root = new Group()
  const update = makeManor(new Models(), root)
  const turntable = root.getObjectByName('manor-turntable') as Group
  const game = new Journey()

  game.visit(stations.kitchen - 0.98)
  assert.equal(game.interactable?.id, 'chick')

  game.visit(stations.kitchen - 0.44)
  assert.equal(game.interactable?.id, 'chick')

  game.time = 1
  update(game, 1)
  const before = turntable.rotation.y

  assert.equal(game.interact(), 'chick')
  update(game, 1)
  game.time = 2.2
  update(game, 1)
  assert.ok(turntable.rotation.y - before > Math.PI)

  game.restart()
  update(game, 1)
  assert.ok(Math.abs(turntable.rotation.y - 0.22) < 1e-6)
})
