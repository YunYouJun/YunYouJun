import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Group, Mesh, Raycaster, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { propsX, trailFacing } from '../src/game/level'
import { Models } from '../src/world/models'
import { makePlayer } from '../src/world/player'
import { makePuppy } from '../src/world/puppy'

test('puppy faces travel direction on trail, never moonwalks on turnaround, and aligns when idle', () => {
  const game = new Journey()
  const scene = new Group()
  const { update } = makePuppy(new Models(), scene)
  const pet = scene.children[1]

  game.visit(propsX.puppy)
  game.interact()
  update(game, 0.1, 1 / 60, false)
  assert.ok(pet.position.x < game.x, 'puppy starts behind player facing right')
  assert.ok(pet.rotation.y > 0.8, `expected right-facing yaw, got ${pet.rotation.y}`)

  // Walk right steadily at 60fps.
  for (let i = 0; i < 60; i++) {
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.ok(pet.position.x < game.x, 'puppy trails behind hero walking right')
  assert.ok(pet.rotation.y > 0.8, `expected puppy facing right, got ${pet.rotation.y}`)

  // Turn around and walk left: once the hero reverses, the puppy never darts rightward.
  let prevX = pet.position.x
  for (let i = 0; i < 45; i++) {
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
    if (game.vx < 0)
      assert.ok(pet.position.x <= prevX + 0.001, `puppy moved backward/right on turnaround: ${prevX} -> ${pet.position.x}`)
    prevX = pet.position.x
  }
  assert.ok(pet.rotation.y < -0.8, `expected puppy facing left, got ${pet.rotation.y}`)

  // Stop while facing left: puppy keeps facing left.
  for (let i = 0; i < 60; i++) {
    game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.ok(pet.rotation.y < -0.8, `expected idle puppy facing left, got ${pet.rotation.y}`)
})

test('puppy faces movement and idle facing in meadow, and swings lifted leg forward', () => {
  const game = new Journey()
  const scene = new Group()
  const { update } = makePuppy(new Models(), scene)
  const pet = scene.children[1]
  const legL = pet.getObjectByName('legLBone')!
  assert.ok(legL, 'expected legLBone on puppy rig')

  game.visit(propsX.puppy)
  game.interact()
  game.toMeadow(false)
  update(game, game.time, 1 / 60, false)

  // Sample forward gait swing while walking straight.
  let checkedForwardSwing = false
  let prevRotX = legL.rotation.x
  for (let i = 0; i < 90; i++) {
    game.advance(1 / 60, { right: 0, forward: 1, orbit: 0 })
    update(game, game.time, 1 / 60, false)
    if (i > 15 && legL.position.y > -0.02) {
      if (legL.rotation.x < prevRotX - 0.001)
        checkedForwardSwing = true
    }
    prevRotX = legL.rotation.x
  }
  assert.ok(checkedForwardSwing, 'expected lifted left leg to swing forward (negative rotation.x)')
  assert.ok(Math.sin(pet.rotation.y) > 0.7, `expected puppy facing +X in meadow, got yaw=${pet.rotation.y}`)

  // Walk backward toward camera (S / -X) and stop.
  for (let i = 0; i < 60; i++) {
    game.advance(1 / 60, { right: 0, forward: -1, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.ok(Math.sin(pet.rotation.y) < -0.7, `expected puppy facing -X in meadow, got yaw=${pet.rotation.y}`)
  for (let i = 0; i < 60; i++) {
    game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.ok(Math.sin(pet.rotation.y) < -0.7, `expected idle puppy facing -X, got yaw=${pet.rotation.y}`)
})

test('idle puppy looks around, sniffs, waves and cuddles before returning to its follow spot', () => {
  const scene = new Group()
  const game = new Journey()
  game.visit(propsX.puppy)
  game.adoptPuppy(true)
  const { update } = makePuppy(new Models(), scene)
  const pet = scene.getObjectByName('NormalPuppy')!.parent!
  const head = pet.getObjectByName('headBone')!
  const ear = pet.getObjectByName('earRBone')!
  const paw = pet.getObjectByName('armRBone')!
  const hug = pet.getObjectByName('HugPaws')!
  let frame = 0
  function until(seconds: number, reduced = false) {
    while (frame < Math.round(seconds * 60)) {
      game.time = ++frame / 60
      update(game, reduced ? 0 : game.time, 1 / 60, reduced)
    }
  }
  until(0.25)
  const start = pet.position.clone()
  until(1.08)
  assert.ok(Math.abs(ear.rotation.z) > 0.3 && Math.abs(head.rotation.y) > 0.18)
  until(3.2)
  assert.ok(head.rotation.x > 0.12, 'sniffs with nose down')
  until(5.7)
  assert.ok(paw.position.y > 0.1, 'lifts the near paw')
  assert.ok(pet.position.distanceTo(start) < 0.01)
  until(8.5)
  assert.ok(hug.visible && Math.abs(pet.position.x - game.x) < 0.4)
  until(10.8)
  assert.ok(!hug.visible && pet.position.distanceTo(start) < 0.01)

  game.interact()
  until(12.3)
  assert.ok(hug.visible, 'petting also invites a cuddle')
  game.run = 1
  until(12.6)
  assert.ok(!hug.visible && pet.position.distanceTo(start) < 0.01, 'lets go when the traveller moves')
  game.run = 0
  until(23, true)
  assert.ok(!hug.visible && pet.position.distanceTo(start) < 0.01, 'no idle hop with reduced motion')
})

for (const direction of [1, -1]) {
  const boot = direction > 0 ? 'RightBoot' : 'LeftBoot'
  test(`forepaws keep their size and rest just outside the ${boot} and the moving coat`, () => {
    const game = new Journey()
    const scene = new Group()
    const models = new Models()
    const { hero, walk, patPuppy, passengerMount } = makePlayer(models, scene)
    const { update } = makePuppy(models, scene, undefined, passengerMount, hero)
    const paws = scene.getObjectByName('HugPaws')!
    const scale = scene.getObjectByName('NormalPuppy')!.getWorldScale(new Vector3())

    function step(dt = 1 / 60, openBag = false) {
      game.time += dt
      walk(game, dt, false, undefined, openBag, dt || 1 / 60)
      patPuppy(update(game, game.time, dt, false), dt)
      scene.updateMatrixWorld(true)
    }

    function checkContact() {
      const garment = hero.getObjectByName(game.riding ? 'Coat' : boot)!
      assert.ok(paws.visible)
      assert.equal(paws.children.length, 2)
      for (const paw of paws.children) {
        assert.ok(paw instanceof Mesh)
        assert.ok(paw.getWorldScale(new Vector3()).distanceTo(scale) < 1e-6, 'paw stretched')
        // Probe the inward tip against the actual garment. The paws wrap
        // the side and heel of one boot, or opposite sides of the coat.
        const side = Math.sign(paw.position.x)
        const outward = game.riding
          ? new Vector3(side * 0.7, 0, -0.72)
          : side === -direction ? new Vector3(side, 0, 0) : new Vector3(0, 0, -1)
        outward.transformDirection(garment.matrixWorld)
        const tip = new Vector3()
        const vertex = new Vector3()
        const pos = paw.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          vertex.fromBufferAttribute(pos, i).applyMatrix4(paw.matrixWorld)
          if (!i || vertex.dot(outward) < tip.dot(outward))
            tip.copy(vertex)
        }
        const ray = new Raycaster(tip.addScaledVector(outward, 0.05), outward.negate(), 0, 0.1)
        const hit = ray.intersectObject(garment)[0]
        assert.ok(hit && hit.distance >= 0.05 && hit.distance < 0.062, `${garment.name} contact at ${hit?.distance}`)
      }
    }

    game.visit(propsX.puppy)
    game.adoptPuppy(true)
    game.facing = direction * trailFacing
    step(0)
    for (let i = 0; i < 85; i++)
      step(0.1)
    checkContact()
    // Opening the pocket turns the traveller while the game clock is paused.
    for (let i = 0; i < 24; i++)
      step(0, true)
    checkContact()
    for (let i = 0; i < 24; i++)
      step()
    checkContact()
    const pack = hero.getObjectByName('Backpack')!
    assert.ok(game.mount(true))
    step()
    assert.ok(!paws.visible, 'waits for touchdown before holding on')
    assert.equal(hero.getObjectByName('Backpack'), pack, 'waits for the hand to clear the hook')
    for (let i = 0; i < 32; i++)
      step()
    assert.equal(pack.parent?.name, 'BackpackMount')
    checkContact()
    game.run = 1
    game.steer = direction * 0.36
    game.stride = 2.5
    step()
    checkContact()
  })
}

test('turning on dismount releases the original grips and gives the puppy room before the backpack returns', () => {
  const scene = new Group()
  const models = new Models()
  const { hero, walk, passengerMount } = makePlayer(models, scene)
  const { update } = makePuppy(models, scene, undefined, passengerMount, hero)
  const pup = scene.getObjectByName('NormalPuppy')!
  const paws = pup.getObjectByName('HugPaws')!
  const pack = hero.getObjectByName('Backpack')!
  const hand = hero.getObjectByName('RightHand')!
  const game = new Journey()
  const dt = 1 / 60
  function step() {
    game.time += dt
    walk(game, dt, false, undefined, false, dt)
    update(game, game.time, dt, false)
  }

  for (const direction of [1, -1]) {
    game.visit(propsX.puppy)
    game.adoptPuppy(true)
    game.facing = direction * trailFacing
    assert.ok(game.mount(true))
    for (let frame = 0; frame < 60; frame++)
      step()
    const takeoff = pup.getWorldPosition(new Vector3())
    const wrist = hero.worldToLocal(hand.getWorldPosition(new Vector3()))
    assert.ok(paws.visible)
    assert.ok(game.dismount(true))
    game.facing *= -1
    step()
    assert.ok(!paws.visible)
    assert.ok(pup.getWorldPosition(new Vector3()).distanceTo(takeoff) < 0.16, 'starts at the last seat position')
    assert.ok(hero.worldToLocal(hand.getWorldPosition(new Vector3())).distanceTo(wrist) < 0.03, 'hand does not follow parked bike')
    assert.equal(pack.parent?.name, 'BackpackMount')
    for (let frame = 0; frame < 22; frame++)
      step()
    assert.equal(hero.getObjectByName('Backpack'), pack)
    assert.ok((game.x - pup.getWorldPosition(new Vector3()).x) * direction > 0.7, 'lands on the original side')
  }
})

test('puppy sits on scooter rear seat while riding and hops back down on dismount', () => {
  // Without passengerMount (world fallback math).
  const game = new Journey()
  const scene = new Group()
  const { update } = makePuppy(new Models(), scene)
  const pet = scene.children[1]
  const legL = pet.getObjectByName('legLBone')!

  game.visit(propsX.scooter)
  game.adoptPuppy(true)
  game.mount(true)
  for (let i = 0; i < 30; i++) {
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.ok(pet.position.y > game.y + 0.4, `expected puppy on scooter rear seat, got y=${pet.position.y} vs game.y=${game.y}`)
  assert.ok(pet.position.x < game.x, 'expected puppy behind rider along -facing')
  assert.ok(Math.abs(pet.rotation.y - game.facing) < 0.05, `expected puppy aligned with rider facing, got ${pet.rotation.y} vs ${game.facing}`)
  assert.ok(legL.rotation.x < -0.5, `expected seated riding leg pose, got ${legL.rotation.x}`)

  game.dismount(true)
  for (let i = 0; i < 60; i++) {
    game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
    update(game, game.time, 1 / 60, false)
  }
  assert.equal(pet.parent, scene, 'expected puppy back in world scene after dismount')
  assert.ok(pet.position.y < game.y + 0.25, `expected puppy returned to ground level, got y=${pet.position.y} vs game.y=${game.y}`)

  // With passengerMount (direct scooter rig attachment).
  const rigScene = new Group()
  const passengerMount = new Group()
  rigScene.add(passengerMount)
  const rigged = makePuppy(new Models(), rigScene, undefined, passengerMount)
  const riggedPet = rigScene.children[2]
  game.mount(true)
  rigged.update(game, game.time, 1 / 60, false)
  assert.equal(riggedPet.parent, passengerMount, 'expected puppy parented to passengerMount while riding')
  for (let i = 0; i < 20; i++)
    rigged.update(game, game.time + i / 60, 1 / 60, false)
  const paws = riggedPet.getObjectByName('HugPaws')!
  assert.ok(paws.visible, 'holds on once settled')
  game.dismount(true)
  rigged.update(game, game.time, 1 / 60, false)
  assert.equal(paws.visible, false, 'releases the rider on dismount')
  assert.equal(riggedPet.parent, rigScene, 'expected puppy detached back to scene on dismount')

  // Indoors inside my-home apartment.
  game.toMeadow(false)
  game.enterHome(true)
  rigged.update(game, game.time, 1 / 60, false)
  assert.equal(riggedPet.position.y, 0, 'expected puppy grounded indoors on apartment floor')
  for (let i = 0; i < 30; i++) {
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
    rigged.update(game, game.time, 1 / 60, false)
  }
  assert.ok(Number.isFinite(riggedPet.position.x) && Math.abs(riggedPet.position.x) <= 5.2, 'expected puppy kept inside home bounds')
})

test('puppy artist easel and stool mount inside PuppyBed with finite geometry and matching visibility', () => {
  const game = new Journey()
  const scene = new Group()
  const { update } = makePuppy(new Models(), scene)
  const bed = scene.children[0]
  const pet = scene.children[1]
  assert.equal(bed.name, 'PuppyBed')
  assert.ok(pet instanceof Group && pet.name !== 'PuppyEasel' && pet.name !== 'PuppyStool')

  const easel = bed.getObjectByName('PuppyEasel')
  const stool = bed.getObjectByName('PuppyStool')
  assert.ok(easel instanceof Group, 'expected PuppyEasel inside PuppyBed')
  assert.ok(stool instanceof Group, 'expected PuppyStool inside PuppyBed')

  for (const prop of [easel, stool]) {
    let meshCount = 0
    prop.traverse((child) => {
      if (child instanceof Mesh) {
        meshCount++
        const pos = child.geometry.attributes.position
        assert.ok(pos && pos.count > 0)
        for (let i = 0; i < pos.count; i++) {
          assert.ok(Number.isFinite(pos.getX(i)))
          assert.ok(Number.isFinite(pos.getY(i)))
          assert.ok(Number.isFinite(pos.getZ(i)))
        }
      }
    })
    assert.ok(meshCount > 0, `expected meshes inside ${prop.name}`)
  }

  game.visit(propsX.puppy)
  update(game, 0.1, 1 / 60, false)
  assert.equal(bed.visible, true)

  game.visit(-80)
  update(game, 0.2, 1 / 60, false)
  assert.equal(bed.visible, false)
})
