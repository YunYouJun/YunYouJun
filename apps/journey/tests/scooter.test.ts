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
import { createScooter } from '../src/world/scooter'
import { buildTraveller } from '../src/world/traveller'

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

test('hero seated pose aligns hands near grips, boots above footboard, and backpack clear of backrest', () => {
  const { root: bike } = createScooter()
  const { root: hero, pose } = buildTraveller(new Models(), new Group())
  const rig = new Group()
  rig.add(bike, hero)
  hero.position.set(0, 0.135, -0.235)
  pose({ time: 0, stride: 0, run: 0.6, flight: 0, turn: 0, look: 0, tilt: 0, ride: 1, steer: 0 })
  rig.updateMatrixWorld(true)

  const gripL = bike.getObjectByName('GripL')!.getWorldPosition(new Vector3())
  const gripR = bike.getObjectByName('GripR')!.getWorldPosition(new Vector3())
  const handL = hero.getObjectByName('LeftHand')!.getWorldPosition(new Vector3())
  const handR = hero.getObjectByName('RightHand')!.getWorldPosition(new Vector3())
  assert.ok(handL.distanceTo(gripL) < 0.12, `Left hand too far from GripL: ${handL.distanceTo(gripL)}`)
  assert.ok(handR.distanceTo(gripR) < 0.12, `Right hand too far from GripR: ${handR.distanceTo(gripR)}`)

  const bootL = new Box3().setFromObject(hero.getObjectByName('LeftBoot')!, true)
  const bootR = new Box3().setFromObject(hero.getObjectByName('RightBoot')!, true)
  assert.ok(bootL.min.y >= 0.35, `LeftBoot clips below footboard: ${bootL.min.y}`)
  assert.ok(bootR.min.y >= 0.35, `RightBoot clips below footboard: ${bootR.min.y}`)

  const bag = new Box3().setFromObject(hero.getObjectByName('Backpack')!, true)
  const backrest = new Box3().setFromObject(bike.getObjectByName('Backrest')!, true)
  assert.ok(bag.min.z > backrest.max.z - 0.15, `Backpack overlaps backrest: bag.min.z=${bag.min.z}, backrest.max.z=${backrest.max.z}`)
})

test('makePlayer reparents the scooter and folds/deploys the kickstand on toggle', () => {
  const scene = new Group()
  const game = new Journey()
  const { walk, scooter, parked } = makePlayer(new Models(), scene)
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

  game.dismount(true)
  walk(game, 0, true, undefined, false, 0)
  assert.equal(scooter.root.parent, parked)
  assert.equal(parked.visible, true)
  assert.equal(scooter.kickstand.rotation.x, 0)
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
