import type { Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Group, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera, RGBAFormat, ShaderLib, ShaderMaterial, Sprite, SpriteMaterial, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { start, stations } from '../src/game/level'
import { bpm } from '../src/game/music'
import { backdrop, pickup } from '../src/world/art'
import { FollowCamera } from '../src/world/camera'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makePalette } from '../src/world/palette'

function scene() {
  const root = new Group()
  const trail = new Group()
  const meadow = new Group()
  root.add(trail, meadow)
  return { root, trail, meadow }
}

function setup() {
  const { root, trail, meadow } = scene()
  const game = new Journey()
  const palette = makePalette(root, trail, meadow)
  const plane = { position: new Vector3(), active: false }
  const tick = (dt: number, enabled = true, reduced = false) => palette.update(game, dt, enabled, reduced, plane)
  return { game, plane, tick, ...palette.uniforms, dispose: palette.dispose }
}

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≠ ${expected}`)
}

test('the damped downbeat and three lighter beats keep phase across all five tempos', () => {
  const { game, tick, uBeat, dispose } = setup()
  tick(0)
  close(uBeat.value, 0)
  let expected = 0
  function sample(tempo: number, beats: number, strength: number) {
    const dt = beats * 60 / tempo
    tick(dt)
    expected += (strength - expected) * (1 - Math.exp(-9 * dt))
    close(uBeat.value, expected)
  }
  const peak = 0.72 * 1.52 * Math.exp(-0.16 * 3)
  sample(bpm.seaside, 0.16, peak)
  game.x = stations.launch
  sample(bpm.flight, 0.84, 0)
  sample(bpm.flight, 0.16, peak * 0.66)
  game.x = stations.thesis
  sample(bpm.warmth, 1, peak * 0.66)
  game.phase = 'turn'
  sample(bpm.turn, 1, peak * 0.66)
  game.phase = 'meadow'
  sample(bpm.meadow, 1, peak)
  dispose()
})

test('the beat envelope meets with zero value and slope on both sides of a bar', () => {
  // Undo a single damping step to inspect the envelope, independent of frame rate.
  function envelope(beats: number) {
    const { tick, uBeat, dispose } = setup()
    const dt = beats * 60 / bpm.seaside
    tick(dt)
    dispose()
    return uBeat.value / (1 - Math.exp(-9 * dt))
  }
  close(envelope(4), 0)
  for (const side of [-1, 1]) {
    const h = 0.00001 * side
    const near = envelope(4 + h)
    const far = envelope(4 + 2 * h)
    assert.ok(near > 0 && far > near)
    close((4 * near - far) / (2 * h), 0)
  }
})

test('footfalls and actions accent the pulse, with a cap and reduced motion', () => {
  const { game, tick, uBeat, uReveal, dispose } = setup()
  game.run = 1
  game.stride = Math.PI / 2
  const dt = 0.16 * 60 / bpm.seaside
  tick(dt)
  close(uBeat.value, (0.72 * 1.52 * Math.exp(-0.48) + 0.45) * (1 - Math.exp(-9 * dt)))
  game.interact()
  tick(2)
  close(uBeat.value, 1.35)
  tick(0, false, true)
  assert.equal(uBeat.value, 0)
  assert.equal(uReveal.value, 0)
  tick(0)
  assert.equal(uReveal.value, 1)
  dispose()
})

test('both frontiers ease out, retain the sea after a splash and reset on restart', () => {
  const { game, tick, uLeft, uRight, dispose } = setup()
  game.furthest += 8
  game.leftmost -= 3
  tick(0.1)
  assert.ok(uRight.value > start + 5.2 && uRight.value < game.furthest + 5.2)
  assert.ok(uLeft.value < start - 4.2 && uLeft.value > game.leftmost - 4.2)
  close(uRight.value, start + 5.2 + 8 * (1 - Math.exp(-0.55)))
  tick(4)
  close(uRight.value, game.furthest + 5.2)
  close(uLeft.value, game.leftmost - 4.2)
  game.seaFound = true
  tick(0.1)
  assert.ok(uLeft.value < game.leftmost - 4.2 && uLeft.value > start - 22)
  tick(4)
  close(uLeft.value, start - 22)
  game.restart()
  tick(0.01)
  close(uLeft.value, start - 4.2)
  close(uRight.value, start + 5.2)
  dispose()
})

test('the plane leads a turn-synced bloom that replays at the edge and clears on restart', () => {
  const { game, tick, plane, uPlane, uPlaneWake, uBurst, uBurstRadius, dispose } = setup()
  function checkReset() {
    tick(0)
    assert.deepEqual([uBurst.value, uBurstRadius.value, uPlaneWake.value], [0, 0, 0])
  }
  game.toEdge()
  plane.active = true
  checkReset()
  game.depart()
  let radius = 0
  for (const turn of [0.1, 0.12, 0.21, 0.5, 3 / 5.2, 0.85, 0.9, 1]) {
    game.turn = turn
    plane.position.set(45 + turn * 16, 3 + turn, -1)
    tick(0.1)
    assert.deepEqual(uPlane.value, plane.position)
    assert.notEqual(uPlane.value, plane.position)
    assert.ok(uPlaneWake.value > 0 && uPlaneWake.value <= 1)
    const t = Math.max(0, Math.min(1, (turn - 0.12) / 0.78))
    const burst = t * t * (3 - 2 * t)
    close(uBurst.value, burst)
    close(uBurstRadius.value, 2 * burst + 96 * burst ** 2)
    if (turn > 0.12 && turn <= 0.9)
      assert.ok(uBurstRadius.value > radius)
    radius = uBurstRadius.value
  }
  game.phase = 'meadow'
  game.meadowTime = 1
  tick(0.1)
  close(uBurstRadius.value, 98)
  close(uBurst.value, 1)
  close(uPlaneWake.value, 0.5)
  game.meadowTime = 2
  tick(0.1)
  close(uBurst.value, 1)
  assert.ok(uBurstRadius.value > Math.hypot(70, 44))
  close(uPlaneWake.value, 0)
  game.toEdge()
  assert.ok(game.posted)
  checkReset()
  game.depart()
  game.turn = 0.5
  tick(0.1)
  assert.ok(uBurst.value > 0 && uBurstRadius.value > 0 && uPlaneWake.value > 0)
  game.restart()
  checkReset()
  dispose()
})

test('the feathered meadow brush keeps earlier strokes, blooms at landmarks and clears on restart', () => {
  const { game, tick, uCanvas, dispose } = setup()
  const canvas = uCanvas.value
  const { data, width, height } = canvas.image
  assert.ok(data instanceof Uint8Array)
  assert.deepEqual([width, height, data.length], [128, 128, 128 * 128 * 4])
  assert.equal(canvas.format, RGBAFormat)
  assert.equal(canvas.minFilter, LinearFilter)
  assert.equal(canvas.magFilter, LinearFilter)
  const at = (x: number, z: number) => data[4 * (Math.floor((z + 44) * height / 88) * width + Math.floor((x - 44) * width / 70))]
  game.toEdge()
  game.depart()
  tick(0, true, true)
  assert.equal(at(45, 0), 255)
  assert.ok(at(52, 0) > 0 && at(52, 0) < 255)
  assert.equal(at(55, 0), 0)
  const version = canvas.version
  game.x += 0.34
  tick(0.15)
  assert.equal(canvas.version, version)
  game.x += 0.66
  tick(0.15)
  assert.ok(at(55, 0) > 0)
  game.phase = 'meadow'
  game.x = 68
  game.z = 9
  tick(0, false, true)
  assert.equal(at(68, 9), 255)
  assert.equal(at(68, -9), 0)
  assert.equal(at(81, 9), 0)
  game.found.add('house')
  tick(0)
  const fringe = at(81, 9)
  assert.ok(fringe > 0 && fringe < 255)
  game.x = 89
  game.z = -21
  game.found.add('mill')
  tick(0.1)
  assert.equal(at(81, 9), fringe)
  assert.equal(at(45, 0), 255)
  assert.equal(at(112, 42), 0)
  game.x = 70
  game.z = 18
  game.found.add('peach')
  tick(0.4)
  assert.ok(at(100, 18) > 0 && at(100, 18) < 255)
  assert.equal(at(112, 42), 0)
  tick(2)
  assert.ok(data.every(byte => byte === 255))
  game.visit(stations.exam)
  tick(0.1)
  assert.ok(data.every(byte => byte === 255))
  game.restart()
  tick(0)
  assert.ok(data.every(byte => byte === 0))
  dispose()
})

test('a full splash stops travel brush uploads but the last discovery still finishes from a paused frame', () => {
  const { game, tick, uCanvas, dispose } = setup()
  game.toEdge()
  game.depart()
  tick(0)
  const version = uCanvas.value.version
  game.phase = 'meadow'
  game.turn = 1
  game.meadowTime = 2
  game.x = 70
  game.z = 18
  tick(0.1)
  assert.equal(uCanvas.value.version, version)
  for (const id of ['house', 'mill', 'peach'])
    game.found.add(id)
  tick(0)
  assert.ok(uCanvas.value.version > version)
  tick(1.6)
  const pixels = uCanvas.value.image.data
  assert.ok(pixels instanceof Uint8Array && pixels.every(byte => byte === 255))
  dispose()
})

test('the procedural sky and one fading puff batch share the scenery palette', () => {
  const { root, trail, meadow } = scene()
  const palette = makePalette(root, trail, meadow)
  const sky = backdrop(root, {} as Art, palette.uniforms)
  const puffs = root.children.filter(child => child instanceof InstancedMesh)
  assert.equal(puffs.length, 1)
  const [clouds] = puffs
  assert.equal(clouds.count, 18)
  assert.equal(clouds.castShadow || clouds.receiveShadow, false)
  const layers = root.children.filter(child => child instanceof Mesh && child.material instanceof ShaderMaterial)
  assert.equal(layers.length, 2)
  for (const layer of layers) {
    assert.ok(layer instanceof Mesh)
    for (const key of ['uLeft', 'uRight', 'uBeat', 'uReveal', 'uBurst', 'uBurstRadius', 'uPlane', 'uPlaneWake'] as const)
      assert.equal(layer.material.uniforms[key], palette.uniforms[key])
  }
  const camera = new FollowCamera()
  const view = new PerspectiveCamera()
  const game = new Journey()
  sky(game, camera, 16 / 9, view, 0)
  assert.ok(clouds.visible)
  camera.reveal = 1
  sky(game, camera, 16 / 9, view, 5.2)
  assert.equal(clouds.visible, false)
  palette.dispose()
})

test('night sky exposure follows the camera pan and skips the sweep with reduced motion', () => {
  const { root, trail, meadow } = scene()
  const palette = makePalette(root, trail, meadow)
  const sky = backdrop(root, {} as Art, palette.uniforms)
  const layer = root.children.find(child => child instanceof Mesh && child.material.uniforms?.spin)
  assert.ok(layer instanceof Mesh)
  const { exposure, spin, skyPan } = layer.material.uniforms
  const camera = new FollowCamera()
  const view = new PerspectiveCamera()
  const game = new Journey()
  game.visit(stations.threshold)
  game.depart()
  function sample(turn: number, reduced = false) {
    game.turn = turn
    camera.update(view, game, 16 / 9, 1 / 60, reduced)
    sky(game, camera, 16 / 9, view, 0, 1)
    return Math.atan2(spin.value.y, spin.value.x)
  }
  assert.equal(sample(0), 0)
  assert.equal(exposure.value, 0)
  const middle = sample(0.5)
  assert.ok(middle > 0 && exposure.value > 0.99)
  const end = sample(1)
  assert.ok(end > middle && Math.abs(skyPan.value.x) < 1e-6)
  assert.equal(exposure.value, 0)
  assert.equal(sample(0.5), middle)
  assert.equal(sample(0.4, true), 0)
  assert.equal(sample(0.6, true), end)
  assert.equal(exposure.value, 0)
  palette.dispose()
})

function compile(material: Material, fragmentShader = ShaderLib.lambert.fragmentShader) {
  const shader = { vertexShader: ShaderLib.lambert.vertexShader, fragmentShader, uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

test('shared scenery gets one isolated copy with the original hook and cache key', () => {
  const { root, trail, meadow } = scene()
  const shared = new MeshBasicMaterial()
  shared.customProgramCacheKey = () => 'paper'
  shared.onBeforeCompile = (shader) => {
    shader.uniforms.paper = { value: 7 }
  }
  const original = shared.onBeforeCompile
  const hero = new Mesh(undefined, shared)
  root.add(hero)
  const wall = new Mesh(undefined, shared)
  const roof = new Mesh(undefined, [shared, new SpriteMaterial()])
  trail.add(wall)
  meadow.add(roof)
  const star = new Group()
  const icon = pickup({ items: new Texture() } as Art, star, 0, 1)
  const fleck = new Mesh(undefined, new MeshBasicMaterial())
  const glow = new Sprite()
  star.add(fleck, glow)
  trail.add(star)

  const palette = makePalette(root, trail, meadow)
  assert.equal(hero.material.onBeforeCompile, original)
  assert.equal(shared.customProgramCacheKey(), 'paper')
  assert.notEqual(wall.material, shared)
  assert.equal(wall.material, roof.material[0])
  assert.equal(wall.material.customProgramCacheKey(), 'paper|palette')
  for (const material of [icon.material, fleck.material, glow.material, roof.material[1]])
    assert.ok(!material.customProgramCacheKey().includes('|palette'))
  for (const anchor of ['#include <fog_fragment>', '#include <tonemapping_fragment>', '#include <colorspace_fragment>']) {
    const shader = compile(wall.material, anchor)
    assert.equal(shader.uniforms.paper.value, 7)
    assert.equal(shader.uniforms.uBeat, palette.uniforms.uBeat)
    assert.match(shader.fragmentShader, /if \(uReveal > 0.0\)/)
    assert.ok(shader.fragmentShader.indexOf('colorMask') < shader.fragmentShader.indexOf(anchor))
  }

  let disposed = 0
  const count = () => disposed++
  shared.addEventListener('dispose', count)
  wall.material.addEventListener('dispose', count)
  palette.uniforms.uCanvas.value.addEventListener('dispose', count)
  palette.dispose()
  assert.equal(disposed, 2)
  assert.equal(wall.material, shared)
  assert.equal(roof.material[0], shared)
})

test('the real meadow keeps instanced wind, billboards and turf shading before fog', () => {
  const { root, trail, meadow } = scene()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  makeMeadow(new Models(), meadow, art)
  const tree = meadow.children.find(part => part instanceof InstancedMesh && part.material.customProgramCacheKey() === 'tree')
  const grass = meadow.children.find(part => part instanceof Mesh && part.material.map === art.turf)
  assert.ok(tree instanceof InstancedMesh && grass instanceof Mesh)
  const before = grass.material.onBeforeCompile
  const palette = makePalette(root, trail, meadow)
  const leaves = compile(tree.material)
  assert.match(leaves.vertexShader, /instanceMatrix \* bloomPosition/)
  assert.match(leaves.vertexShader, /modelMatrix \* bloomPosition/)
  assert.match(leaves.vertexShader, /float gust/)
  assert.match(leaves.vertexShader, /float clearView/)
  assert.ok(leaves.uniforms.breeze)
  const turf = compile(grass.material)
  for (const shader of [leaves, turf]) {
    for (const key of ['uBurst', 'uBurstRadius', 'uPlane', 'uPlaneWake'] as const)
      assert.equal(shader.uniforms[key], palette.uniforms[key])
    assert.match(shader.fragmentShader, /float burstMask/)
    assert.match(shader.fragmentShader, /float planeMask/)
    assert.match(shader.fragmentShader, /wetPaint\(ink, gl_FragColor.rgb, colorMask\)/)
  }
  const { fragmentShader } = turf
  assert.match(fragmentShader, /float grain/)
  assert.ok(fragmentShader.indexOf('colorMask') > fragmentShader.indexOf('#include <colorspace_fragment>'))
  assert.ok(fragmentShader.indexOf('colorMask') < fragmentShader.indexOf('#include <fog_fragment>'))
  palette.dispose()
  assert.equal(grass.material.onBeforeCompile, before)
  assert.equal(tree.material.customProgramCacheKey(), 'tree')
})

test('lazy palette.patch applies to meadow built after init and restores cleanly', () => {
  const { root, trail, meadow } = scene()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const palette = makePalette(root, trail, meadow)
  makeMeadow(new Models(), meadow, art)
  const tree = meadow.children.find(part => part instanceof InstancedMesh && part.material.customProgramCacheKey() === 'tree')
  const grass = meadow.children.find(part => part instanceof Mesh && part.material.map === art.turf)
  assert.ok(tree instanceof InstancedMesh && grass instanceof Mesh)
  const before = grass.material.onBeforeCompile
  palette.patch(meadow)
  const leaves = compile(tree.material)
  const turf = compile(grass.material)
  for (const shader of [leaves, turf]) {
    for (const key of ['uBurst', 'uBurstRadius', 'uPlane', 'uPlaneWake'] as const)
      assert.equal(shader.uniforms[key], palette.uniforms[key])
    assert.match(shader.fragmentShader, /wetPaint\(ink, gl_FragColor\.rgb, colorMask\)/)
  }
  assert.equal(tree.material.customProgramCacheKey(), 'tree|palette')
  palette.dispose()
  assert.equal(grass.material.onBeforeCompile, before)
  assert.equal(tree.material.customProgramCacheKey(), 'tree')
})
