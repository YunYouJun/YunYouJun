import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the simulation tests.
import { test } from 'node:test'
import { AnimationMixer, Box3, Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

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
