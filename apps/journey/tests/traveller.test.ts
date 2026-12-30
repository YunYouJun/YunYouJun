import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the simulation tests.
import { test } from 'node:test'
import { AnimationMixer, Box3, Group, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Models } from '../src/world/models'
import { buildTraveller } from '../src/world/traveller'

test('the standalone GLB retains its joint animation and grey scarf without any external files', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'journey-model-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'hero.glb')
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/export-hero.mjs', path], {
    cwd: new URL('../', import.meta.url),
    stdio: 'pipe',
  })
  const bytes = readFileSync(path)
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  assert.deepEqual(animations.map(a => a.name), ['Idle', 'Run', 'Jump'])
  const backpack = scene.getObjectByName('Backpack')
  assert.ok(backpack)
  const shell = backpack.children[0]
  assert.ok(shell instanceof Mesh && shell.material.isMeshBasicMaterial)
  const fabric = shell.geometry.getAttribute('color')
  for (let i = 0; i < fabric.count; i++) {
    const rgb = [fabric.getX(i), fabric.getY(i), fabric.getZ(i)]
    assert.ok(Math.max(...rgb) - Math.min(...rgb) < 0.097, 'grey fabric and neutral hardware')
  }
  assert.ok(scene.getObjectByName('RightHand'))
  const scarf = scene.getObjectByName('Scarf')
  assert.ok(scarf instanceof Mesh && scarf.morphTargetInfluences)
  const tint = scarf.geometry.getAttribute('color')
  for (let i = 0; i < tint.count; i++) {
    const rgb = [tint.getX(i), tint.getY(i), tint.getZ(i)]
    assert.ok(Math.max(...rgb) - Math.min(...rgb) < 0.085)
  }
  const bounds = () => new Box3().setFromObject(scene, true)
  assert.ok(Math.abs(bounds().min.y) < 0.01)
  assert.ok(Math.abs(bounds().max.y - 2) < 0.05)
  const mixer = new AnimationMixer(scene)
  const [idle, run, jump] = animations
  const atRest = [...scarf.morphTargetInfluences]
  mixer.clipAction(idle).play()
  mixer.setTime(0.3)
  assert.notDeepEqual(scarf.morphTargetInfluences, atRest)
  mixer.stopAllAction()
  mixer.clipAction(run).play()
  mixer.setTime(0.15)
  const left = scene.getObjectByName('LeftThigh')!
  const right = scene.getObjectByName('RightThigh')!
  assert.ok(left.rotation.x * right.rotation.x < 0)
  mixer.stopAllAction()
  mixer.clipAction(jump).play()
  mixer.setTime(jump.duration / 2)
  assert.ok(bounds().min.y > 0.55)
  mixer.stopAllAction()
  assert.ok(Math.abs(bounds().min.y) < 0.01)
})

test('the animated scarf clears the backpack, grip and open zip throughout a wave', () => {
  const { root, pose } = buildTraveller(new Models(), new Group())
  const tail = root.getObjectByName('Scarf')
  const bag = root.getObjectByName('Backpack')
  assert.ok(bag)
  assert.ok(tail instanceof Mesh && tail.morphTargetInfluences)
  // Padded envelopes in coat coordinates include piping, tape thickness
  // and ink outlines. Follow the actual pack transform for each pose.
  const shell = new Box3(new Vector3(-0.24, 0.53, -0.46), new Vector3(0.24, 1.1, -0.14))
  const handle = new Box3(new Vector3(-0.19, 1, -0.41), new Vector3(0.19, 1.17, -0.29))
  const pocket = new Box3(new Vector3(-0.19, 0.7, -0.51), new Vector3(0.19, 0.86, -0.43))
  const straps = new Box3(new Vector3(-0.232, 0.72, -0.21), new Vector3(0.232, 1.15, 0.19))
  const origin = new Vector3(0, 0.814, -0.298)
  const point = new Vector3()
  for (const [run, flight] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    for (const turn of [0, 0.5, 1]) {
      for (const bagOpen of [0, 0.5, 1]) {
        for (let frame = 0; frame < 16; frame++) {
          const time = frame * 1.2 / 16
          pose({ time, stride: time * Math.PI / 0.3, run, flight, turn, bagOpen, tilt: 0, look: 0 })
          root.updateMatrixWorld()
          const toBag = bag.matrixWorld.clone().invert().multiply(tail.matrixWorld)
          for (let i = 0; i < tail.geometry.attributes.position.count; i++) {
            tail.getVertexPosition(i, point).applyMatrix4(toBag).add(origin)
            assert.ok(shell.distanceToPoint(point) > 0.03)
            assert.ok(handle.distanceToPoint(point) > 0.03)
            assert.ok(pocket.distanceToPoint(point) > 0.03)
            assert.ok(straps.distanceToPoint(point) > 0.03)
          }
        }
      }
    }
  }
})
