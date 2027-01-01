import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the simulation tests.
import { test } from 'node:test'
import { Group } from 'three'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/level'
import { Models } from '../src/world/models'
import { makeWorkshop } from '../src/world/workshop'

test('Element gains its plus during the stop and before the notification on a fast pass', () => {
  const scene = new Group()
  const update = makeWorkshop(new Models(), scene)
  const game = new Journey()
  const plus = scene.getObjectByName('element-plus')!
  game.x = stations.element + 0.67
  update(game)
  assert.ok(!plus.visible)
  game.time = 0.43
  update(game)
  assert.ok(plus.visible && plus.position.x > 0.42 && plus.rotation.z < 0)
  game.time = 1
  update(game)
  assert.equal(plus.scale.x, 1)
  assert.equal(plus.position.x, 0.42)
  assert.equal(plus.rotation.z, 0)

  game.x = stations.element - 1
  update(game)
  assert.ok(!plus.visible)
  game.x = stations.notification - 0.34
  update(game)
  assert.ok(plus.visible)
  assert.equal(plus.scale.x, 1)
  assert.equal(plus.position.x, 0.42)
})
