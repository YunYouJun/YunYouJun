import type { Object3D } from 'three'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Group, Mesh, Quaternion, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { propsX, trailFacing } from '../src/game/level'
import { Models } from '../src/world/models'
import { makePlayer } from '../src/world/player'
import { makePuppy } from '../src/world/puppy'
import { desktopQuality, mobileQuality } from '../src/world/quality'

function setup(direction = 1, quality = desktopQuality) {
  const game = new Journey()
  game.visit(propsX.puppy)
  game.adoptPuppy(true)
  game.facing = direction * trailFacing
  const scene = new Group()
  const models = new Models(quality)
  const { hero, walk, passengerMount, patPuppy } = makePlayer(models, scene)
  const { update } = makePuppy(models, scene, undefined, passengerMount, hero)
  const find = (name: string) => scene.getObjectByName(name)!
  const height = () => find('Head').getWorldPosition(new Vector3()).y - game.y
  function step(dt = 1 / 60, reduced = false, right = 0) {
    game.advance(dt, { right, forward: 0, orbit: 0 }, reduced)
    walk(game, dt, reduced, undefined, false, dt)
    const hug = update(game, game.time, dt, reduced)
    patPuppy(hug, reduced ? 0 : dt)
    scene.updateMatrixWorld(true)
    return hug
  }
  step(0)
  return { game, find, height, step }
}

// Cast from the closest finger towards the head, leaving room on either
// side of the fingertip to detect both a gap and penetration into the fur.
function checkTouch(hand: Object3D, head: Object3D, fur: Object3D) {
  const mesh = hand.children.find(child => child instanceof Mesh)
  assert.ok(mesh && fur instanceof SkinnedMesh)
  const center = head.localToWorld(new Vector3(0, 0.754, 0))
  const tip = new Vector3()
  const vertex = new Vector3()
  const pos = mesh.geometry.attributes.position
  // The second half of a painted mesh is its outline.
  for (let i = 0; i < pos.count / 2; i++) {
    vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
    if (!i || vertex.distanceToSquared(center) < tip.distanceToSquared(center))
      tip.copy(vertex)
  }
  assert.ok(head.worldToLocal(tip.clone()).y > 1.5, 'reaches the crown')
  const direction = center.sub(tip).normalize()
  const ray = new Raycaster(tip.addScaledVector(direction, -0.04), direction, 0, 0.08)
  fur.skeleton.update()
  fur.computeBoundingSphere()
  const hit = ray.intersectObject(fur, false)[0]
  assert.ok(hit && hit.distance >= 0.04 && hit.distance < 0.046, `touch at ${hit?.distance}`)
}

for (const direction of [1, -1]) {
  const side = direction > 0 ? 'Right' : 'Left'
  test(`the puppy looks up from the ${side}Boot and rubs against the hand without sliding or stretching`, () => {
    const { step, find, height } = setup(direction, direction > 0 ? desktopQuality : mobileQuality)
    const standing = height()
    const boots = [find('LeftBoot'), find('RightBoot')].map(boot => ({
      boot,
      ankle: boot.getWorldPosition(new Vector3()),
      sole: boot.getWorldQuaternion(new Quaternion()),
    }))
    const arm = find(`${side}UpperArm`)
    const elbow = find(`${side}Forearm`)
    const hand = find(`${side}Hand`)
    const eyes = find('Blink')
    const irises = [find('PuppyIrisL'), find('PuppyIrisR')]
    const distance = (a: Object3D, b: Object3D) => a.getWorldPosition(new Vector3()).distanceTo(b.getWorldPosition(new Vector3()))
    const upper = distance(arm, elbow)
    const lower = distance(elbow, hand)
    let touching = false
    let pats = 0
    let gazeHeight = 0
    let startX = 0
    let rub = 0
    for (let i = 0; i < 75; i++)
      assert.equal(step(0.1), undefined)
    for (let i = 0; i < 180; i++) {
      const hug = step()
      for (const { boot, ankle, sole } of boots) {
        assert.ok(boot.getWorldPosition(new Vector3()).distanceTo(ankle) < 1e-5)
        assert.ok(boot.getWorldQuaternion(new Quaternion()).angleTo(sole) < 1e-5)
      }
      assert.ok(Math.abs(distance(arm, elbow) - upper) < 1e-6)
      assert.ok(Math.abs(distance(elbow, hand) - lower) < 1e-6)
      if (!hug)
        continue
      assert.ok(find('HugPaws').visible)
      const center = hug.head.localToWorld(new Vector3(0, 0.754, 0))
      if (!pats && hug.amount > 0.98 && hug.press < 0.02) {
        const toEyes = eyes.localToWorld(new Vector3(0, 0, 0.332)).sub(center).normalize()
        const forward = new Vector3(0, 0, 1).transformDirection(hug.head.matrixWorld)
        assert.ok(forward.dot(toEyes) > 0.92, 'looks at the crouching traveller')
        assert.ok(eyes.scale.y > 0.9 && irises.every(iris => iris.visible && iris.scale.y > 0.9))
        gazeHeight = center.y
      }
      if (hug.press > 0.99 && !touching) {
        assert.ok(gazeHeight && center.y > gazeHeight + 0.018, 'the puppy lifts into the approaching palm')
        assert.ok(irises.every(iris => !iris.visible), 'smiles with closed eyes on contact')
        assert.ok(height() < standing - 0.22)
        checkTouch(hand, hug.head, find('Marshmallow'))
        startX = hug.head.worldToLocal(hand.getWorldPosition(new Vector3())).x
        pats++
      }
      touching = hug.press > 0.99
      if (touching) {
        const x = hug.head.worldToLocal(hand.getWorldPosition(new Vector3())).x
        rub = Math.max(rub, Math.abs(x - startX))
      }
    }
    assert.equal(pats, 2)
    assert.ok(rub > 0.06, 'the crown moves across the fingers during contact')
    assert.ok(irises.every(iris => !iris.visible))
    assert.ok(Math.abs(height() - standing) < 0.02)
    assert.ok(!find('HugPaws').visible)
  })
}

test('jumping frees the boot immediately and lets the puppy turn back gradually', () => {
  const { game, step, find } = setup()
  for (let i = 0; i < 85; i++)
    step(0.1)
  const head = find('headBone')
  const center = () => head.localToWorld(new Vector3(0, 0.754, 0))
  const before = center()
  const gaze = head.getWorldQuaternion(new Quaternion())
  assert.ok(find('HugPaws').visible && find('PuppyIrisR').visible)
  game.jump()
  assert.equal(step(), undefined)
  assert.ok(!game.grounded && !find('HugPaws').visible)
  assert.ok(center().distanceTo(before) < 0.16)
  assert.ok(head.getWorldQuaternion(new Quaternion()).angleTo(gaze) < 0.4)
})

test('petting invites a hug, lets the traveller move away and respects reduced motion', () => {
  const { game, step, height, find } = setup()
  const standing = height()
  assert.equal(game.interact(), 'puppy')
  for (let i = 0; i < 21; i++)
    step(0.1)
  const low = height()
  assert.ok(low < standing - 0.22)
  assert.equal(game.interact(), 'puppy')
  assert.ok(step() && find('HugPaws').visible, 'another pat keeps the hug')
  for (let i = 0; i < 33; i++)
    step(0.1)
  const rising = height()
  assert.ok(rising > low + 0.08)
  assert.equal(game.interact(), 'puppy')
  assert.ok(step() && Math.abs(height() - rising) < 0.05, 'no snap back to a crouch')
  for (let i = 0; i < 30; i++)
    step()
  assert.equal(step(1 / 60, false, 1), undefined)
  assert.ok(!find('HugPaws').visible)
  assert.ok(height() > low && height() < standing - 0.1, 'rises gradually')
  for (let i = 0; i < 15; i++)
    step()
  assert.ok(height() > standing - 0.05)
  assert.equal(game.interact(), 'puppy')
  for (let i = 0; i < 105; i++) {
    assert.equal(step(0.1, true), undefined)
    assert.ok(Math.abs(height() - standing) < 0.02)
  }
})
