import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Keep simulation tests on the built-in runner.
import { test } from 'node:test'
import { Box3, Group } from 'three'
import { Journey } from '../src/game/journey'
import { gradHollow } from '../src/game/level'
import { Models } from '../src/world/models'
import { makePrologue } from '../src/world/prologue'

function boxOf(obj: Group) {
  obj.updateWorldMatrix(true, true)
  const box = new Box3()
  const next = new Box3()
  obj.traverse((child) => {
    if ('geometry' in child && child.geometry && 'isMesh' in child && child.isMesh && !('isInstancedMesh' in child && child.isInstancedMesh)) {
      next.setFromObject(child)
      box.union(next)
    }
  })
  return box
}

test('grad-exam hollow springboard clears cliff walls, pit floor, and hero boots across all states', () => {
  const root = new Group()
  const update = makePrologue(new Models(), root)
  const springboard = root.getObjectByName('GradSpringboard') as Group
  const board = root.getObjectByName('GradSpringBoard') as Group
  assert.ok(springboard)
  assert.ok(board)

  const pitFloorY = gradHollow.y - 0.24
  const checkBounds = (label: string) => {
    const springBox = boxOf(springboard)
    assert.ok(springBox.min.x > gradHollow.left + 0.1, `${label}: left wall clearance (${springBox.min.x})`)
    assert.ok(springBox.max.x < gradHollow.right - 0.1, `${label}: right wall clearance (${springBox.max.x})`)
    assert.ok(springBox.min.y >= pitFloorY - 0.005, `${label}: pit floor clearance (${springBox.min.y})`)
    return boxOf(board)
  }

  const game = new Journey()

  // 1. Idle before attempt 1.
  game.visit(gradHollow.left - 0.35)
  update(game, 0.4)
  checkBounds('idle')

  // 2. Hero standing directly inside the hollow.
  game.visit((gradHollow.left + gradHollow.right) / 2)
  update(game, 0.8)
  const standingBoard = checkBounds('standing')
  assert.ok(Math.abs(standingBoard.max.y - gradHollow.y) < 0.01, `standing deck flush (${standingBoard.max.y})`)

  // 3. Mid-bounce after first attempt.
  game.gradAttempts = 1
  game.gradBounceAt = game.time
  game.time += 0.1
  update(game, 1.0)
  checkBounds('mid-bounce')

  // 4. Settled after first attempt.
  game.time = game.gradBounceAt + 1.0
  update(game, 2.0)
  const settledBoard = checkBounds('settled')
  assert.ok(Math.abs(settledBoard.max.y - gradHollow.y) < 0.01, `settled deck flush (${settledBoard.max.y})`)
})
