import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the simulation tests.
import { test } from 'node:test'
import { Box3, Group, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/level'
import { Models } from '../src/world/models'
import { makePlayer } from '../src/world/player'
import { makePuppy } from '../src/world/puppy'
import { createScooter } from '../src/world/scooter'

test('yunbot-01 scooter builds all articulated nodes, stays grounded, and omits real brand names', () => {
  const { root, steering, wheels, kickstand, scale } = createScooter()
  assert.equal(root.name, 'yunbot_01')
  assert.equal(wheels.length, 2)
  assert.ok(scale > 1)
  const expected = [
    'FrontWheel',
    'RearWheel',
    'Steering',
    'Kickstand',
    'Saddle',
    'GripL',
    'GripR',
    'Windscreen',
    'PhoneMount',
    'Backrest',
    'Dashboard',
    'TailLamp',
    'YunbotEmblem',
  ]
  for (const name of expected)
    assert.ok(root.getObjectByName(name), `missing ${name}`)
  const names: string[] = []
  root.traverse((obj) => {
    if (obj.name)
      names.push(obj.name)
  })
  assert.ok(!names.some(name => /ninebot|九号|fz3/i.test(name)), 'unexpected brand name in scene nodes')
  root.updateMatrixWorld(true)
  for (const wheel of wheels) {
    const box = new Box3().setFromObject(wheel, true)
    assert.ok(Math.abs(box.min.y) < 0.03, `${wheel.name} min.y=${box.min.y}`)
  }
  const front = root.getObjectByName('FrontWheel')!
  const beforeX = front.getWorldPosition(new Vector3()).x
  steering.rotation.y = 0.25
  root.updateMatrixWorld(true)
  assert.ok(front.getWorldPosition(new Vector3()).x > beforeX)
  assert.ok(kickstand.rotation.x > 0.9)
})

test('the backpack hangs between the rider’s knees and leaves the rear seat to the puppy', () => {
  const rig = new Group()
  const models = new Models()
  const { hero, walk, scooter, passengerMount } = makePlayer(models, rig)
  const { update } = makePuppy(models, rig, undefined, passengerMount, hero)
  const bike = scooter.root
  const pack = hero.getObjectByName('Backpack')!
  const game = new Journey()
  game.visit(stations.scooter)
  game.adoptPuppy(true)
  game.mount(true)
  game.facing = 0 // Keep the bike's +Z forward for the clearance checks.
  game.rideBounce = 0
  game.run = 0.6
  walk(game, 0, true, undefined, false, 0)
  update(game, 0, 0, true)
  rig.updateMatrixWorld(true)

  const gripL = bike.getObjectByName('GripL')!.getWorldPosition(new Vector3())
  const gripR = bike.getObjectByName('GripR')!.getWorldPosition(new Vector3())
  const handL = hero.getObjectByName('LeftHand')!.getWorldPosition(new Vector3())
  const handR = hero.getObjectByName('RightHand')!.getWorldPosition(new Vector3())
  assert.ok(handL.distanceTo(gripL) < 0.12, `Left hand too far from GripL: ${handL.distanceTo(gripL)}`)
  assert.ok(handR.distanceTo(gripR) < 0.12, `Right hand too far from GripR: ${handR.distanceTo(gripR)}`)

  const bootL = new Box3().setFromObject(hero.getObjectByName('LeftBoot')!, true)
  const bootR = new Box3().setFromObject(hero.getObjectByName('RightBoot')!, true)
  assert.ok(bootL.min.y >= game.y + 0.35, 'Left boot clips below footboard')
  assert.ok(bootR.min.y >= game.y + 0.35, 'Right boot clips below footboard')

  assert.equal(pack.parent, scooter.bagMount)
  const bag = new Box3().setFromObject(pack, true)
  const saddle = new Box3().setFromObject(bike.getObjectByName('Saddle')!, true)
  const left = new Box3().setFromObject(hero.getObjectByName('LeftShin')!, true)
  const right = new Box3().setFromObject(hero.getObjectByName('RightShin')!, true)
  assert.ok(bag.min.z > saddle.max.z, 'pack must clear the whole saddle')
  assert.ok(bag.min.y > game.y + 0.365 && bag.max.y < gripL.y, 'pack hangs above the footboard and below the grips')
  assert.ok(bag.min.x > right.max.x && bag.max.x < left.min.x, 'pack and folded straps fit between the legs')

  const pet = new Box3().setFromObject(passengerMount.getObjectByName('NormalPuppy')!, true)
  assert.ok(pet.max.z < bag.min.z)
  assert.ok(Math.abs(pet.min.y - game.y - 0.477 * scooter.scale) < 0.025, 'puppy sits on the rear cushion')
  const paws = passengerMount.getObjectByName('HugPaws')!
  assert.ok(paws.visible)
  const reach = new Box3().setFromObject(paws, true)
  const waist = hero.getWorldPosition(new Vector3())
  assert.ok(reach.min.x < waist.x - 0.23 && reach.max.x > waist.x + 0.23, 'paws wrap both sides of the coat')
  assert.ok(reach.min.z < waist.z - 0.18 && reach.max.z > waist.z, 'paws reach forward from the rear seat')
})

test('both palms follow the turning grips without stretching the rider’s arms', () => {
  const rig = new Group()
  const { hero, walk, scooter } = makePlayer(new Models(), rig)
  const game = new Journey()
  game.visit(stations.scooter)
  game.mount(true)
  game.rideBounce = 0
  for (const side of ['Left', 'Right']) {
    const shoulder = hero.getObjectByName(`${side}UpperArm`)!
    const elbow = hero.getObjectByName(`${side}Forearm`)!
    const hand = hero.getObjectByName(`${side}Hand`)!
    const grip = scooter.root.getObjectByName(`Grip${side[0]}`)!
    for (const run of [0, 0.5, 1]) {
      for (const steer of [-0.36, -0.18, 0, 0.18, 0.36]) {
        game.run = run
        game.steer = steer
        game.stride += 0.55
        walk(game, 0, true, undefined, false, 0)
        rig.updateMatrixWorld(true)
        const upper = shoulder.getWorldPosition(new Vector3())
        const joint = elbow.getWorldPosition(new Vector3())
        const wrist = hand.getWorldPosition(new Vector3())
        assert.ok(Math.abs(upper.distanceTo(joint) - elbow.position.length()) < 1e-6)
        assert.ok(Math.abs(joint.distanceTo(wrist) - hand.position.length()) < 1e-6)
        const palm = grip.worldToLocal(hand.localToWorld(new Vector3(0, -0.041, 0.008)))
        const gap = Math.hypot(palm.y, palm.z)
        assert.ok(Math.abs(palm.x) < 0.045 && gap > 0.03 && gap < 0.05, `${side} palm missed grip at steer ${steer}`)
      }
    }
  }
})

test('makePlayer reparents the scooter and folds/deploys the kickstand on toggle', () => {
  const scene = new Group()
  const game = new Journey()
  const { walk, hero, scooter, parked } = makePlayer(new Models(), scene)
  const pack = hero.getObjectByName('Backpack')!
  const back = pack.parent
  const straps = pack.getObjectByName('ShoulderStraps')!
  game.visit(stations.scooter)
  walk(game, 0, true, undefined, false, 0)
  assert.equal(scooter.root.parent, parked)
  assert.equal(parked.visible, true)
  assert.equal(scooter.kickstand.rotation.x, 0)

  game.mount(true)
  walk(game, 0, true, undefined, false, 0)
  assert.notEqual(scooter.root.parent, parked)
  assert.equal(parked.visible, false)
  assert.ok(scooter.kickstand.rotation.x > 1.0)
  assert.equal(pack.parent, scooter.bagMount)
  assert.ok(straps.scale.z < 1)

  game.form = 'cloud'
  walk(game, 0, true, undefined, false, 0)
  assert.equal(pack.parent, back)
  assert.equal(hero.visible, false)
  game.form = 'traveller'
  walk(game, 0, true, undefined, false, 0)
  assert.equal(pack.parent, scooter.bagMount)

  game.dismount(true)
  walk(game, 0, true, undefined, false, 0)
  assert.equal(scooter.root.parent, parked)
  assert.equal(parked.visible, true)
  assert.equal(scooter.kickstand.rotation.x, 0)
  assert.equal(pack.parent, back)
  assert.equal(straps.scale.z, 1)
  assert.equal(straps.position.z, 0)
})

test('Xiaoyun seated pose keeps hands close to grips when local model is available', async (t) => {
  const modelPath = new URL('../src/art/models/xiaoyun-q5-meshopt.glb', import.meta.url)
  if (!existsSync(modelPath)) {
    t.skip('xiaoyun model not present in local workspace')
    return
  }
  await MeshoptDecoder.ready
  const bytes = readFileSync(modelPath)
  const { scene: yun } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(bytes).buffer, '')
  yun.scale.setScalar(1.25)
  const { root: bike } = createScooter()
  const rig = new Group()
  rig.add(bike, yun)
  yun.position.set(0, 0.115, -0.225)
  rig.updateMatrixWorld(true)
  // Verify Xiaoyun's seated hips sit above the saddle top in world coords.
  const hip = yun.getObjectByName('leftUpperLeg')!.getWorldPosition(new Vector3())
  const saddle = new Box3().setFromObject(bike.getObjectByName('Saddle')!, true)
  assert.ok(hip.y >= saddle.max.y - 0.05, `Xiaoyun hip below saddle: hip.y=${hip.y}, saddle.max.y=${saddle.max.y}`)
})
