import type { Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'
import type { QualityProfile } from '../src/world/quality'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for journey scene tests.
import { test } from 'node:test'
import { Group, InstancedMesh, Matrix4, Mesh, ShaderLib, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { ground, landmarks, meadowBounds, meadowSurfaceAt, meadowWestWall } from '../src/game/level'
import { disposeWorld } from '../src/world/art'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makePalette } from '../src/world/palette'
import { desktopQuality, mobileQuality } from '../src/world/quality'

function scene(quality: QualityProfile) {
  const meadow = new Group()
  const art = new Proxy({ plants: new Texture(), turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const update = makeMeadow(new Models(quality), meadow, art, quality)
  const relief = meadow.getObjectByName('MeadowRelief')
  assert.ok(relief instanceof Group)
  assert.equal(relief.parent, meadow)
  for (const name of ['MeadowDecor', 'Worldlines'])
    assert.equal(meadow.getObjectByName(name)?.parent, meadow)
  return { meadow, art, relief, update }
}

test('the trail stays flush, the terrace level and the windmill above the bluff', () => {
  const [home, mill] = landmarks
  for (let x = 46; x <= 51; x += 0.25)
    assert.equal(Math.abs(ground(x, 0)), 0)
  for (let z = -36; z <= 36; z++)
    assert.ok(Math.abs(meadowSurfaceAt(45.999, z) - meadowSurfaceAt(46.001, z)) < 0.001)
  for (let i = 0; i < 40; i++)
    assert.equal(ground(home.x + 4 * Math.cos(i), home.z + 4 * Math.sin(i)), ground(home.x, home.z))
  assert.ok(ground(mill.x, mill.z) > ground(76.2, -9.8) + 2)
})

test('meadow relief stays inland, scales down on mobile and releases its GPU resources', () => {
  function measure(quality: QualityProfile) {
    const { meadow, relief, art } = scene(quality)
    const matrix = new Matrix4()
    const point = new Vector3()
    let triangles = 0
    const pending = new Set<{ addEventListener: (type: 'dispose', listener: () => void) => void }>()
    for (const mesh of relief.children) {
      assert.ok(mesh instanceof InstancedMesh && mesh.count > 0 && !mesh.frustumCulled)
      if (quality.mobile)
        assert.equal(mesh.castShadow, false)
      const geo = mesh.geometry
      geo.computeBoundingBox()
      const bounds = geo.boundingBox!
      triangles += mesh.count * (geo.index?.count ?? geo.attributes.position.count) / 3
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        point.setFromMatrixPosition(matrix)
        assert.ok(Math.abs(point.y - ground(point.x, point.z)) < 0.85, mesh.name)
        if (mesh.name === 'CloudSteps') {
          const top = point.y + bounds.max.y * matrix.elements[5] - ground(point.x, point.z)
          assert.ok(top > 0 && top < 0.06)
        }
        for (const x of [bounds.min.x, bounds.max.x]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            point.set(x, 0, z).applyMatrix4(matrix)
            assert.ok(point.x > meadowWestWall(point.z) + 1.2 && point.x < meadowBounds.east, mesh.name)
            assert.ok(point.z > meadowBounds.north && point.z < meadowBounds.south, mesh.name)
          }
        }
      }
    }
    meadow.traverse((mesh) => {
      if (!(mesh instanceof Mesh))
        return
      pending.add(mesh.geometry)
      for (const material of [mesh.material].flat())
        pending.add(material)
      if (mesh instanceof InstancedMesh)
        pending.add(mesh)
    })
    for (const resource of pending)
      resource.addEventListener('dispose', () => pending.delete(resource))
    disposeWorld(meadow, art)
    assert.equal(pending.size, 0)
    return triangles
  }
  assert.ok(measure(mobileQuality) < measure(desktopQuality) * 0.65)
})

test('palette preserves wind, twilight tints the cards and reduced motion freezes both layers', () => {
  const { meadow, relief, art, update } = scene(desktopQuality)
  const root = new Group()
  const trail = new Group()
  root.add(trail, meadow)
  const palette = makePalette(root, trail, meadow)
  const plumes = relief.getObjectByName('Foxtails')
  const glow = relief.getObjectByName('WorldlineEmbers')
  const cards = meadow.children.find(m => m instanceof InstancedMesh && m.material.map === art.plants)
  assert.ok(plumes instanceof InstancedMesh && glow instanceof InstancedMesh && cards instanceof InstancedMesh)
  function compile(material: Material) {
    const shader = { ...ShaderLib.lambert, uniforms: {} } as WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, {} as WebGLRenderer)
    assert.match(shader.fragmentShader, /wetPaint/)
    return shader.uniforms
  }
  const wind = compile(plumes.material).uWind
  const breeze = compile(cards.material).breeze
  const game = new Journey()
  const tick = (time: number, reduced = false) => {
    game.time = time
    update(time, game, new Vector3(47, 3, 0), 1, reduced)
    return [wind.value, breeze.value, glow.material.emissiveIntensity, cards.material.color.g]
  }
  const day = tick(1)
  game.nightMode = true
  const dusk = tick(1.1)
  assert.ok(dusk[0] > day[0] && dusk[1] > day[1])
  const night = tick(2, true)
  assert.deepEqual(night, tick(12, true))
  assert.ok(day[2] < dusk[2] && dusk[2] < night[2])
  assert.ok(day[3] > dusk[3] && dusk[3] > night[3] && night[3] < 0.3)
  assert.deepEqual(tick(20, true).slice(0, 2), [0, 0])
  game.nightMode = false
  assert.deepEqual(tick(21, true).slice(2), day.slice(2))
  palette.dispose()
  disposeWorld(meadow, art)
})

test('merged crowns and grass retain palette hooks, share wind and release the leaf mask', () => {
  const { meadow, relief, art, update } = scene(desktopQuality)
  const root = new Group()
  const trail = new Group()
  root.add(trail, meadow)
  const palette = makePalette(root, trail, meadow)
  const canopy = meadow.getObjectByName('MeadowCanopy')
  const carpet = relief.getObjectByName('GrassCarpet')
  const tails = relief.getObjectByName('Foxtails')
  assert.ok(canopy instanceof Mesh && !(canopy instanceof InstancedMesh))
  assert.ok(carpet instanceof InstancedMesh && carpet.count >= 4500 && carpet.count <= 6500)
  assert.ok(tails instanceof InstancedMesh)
  const mask = canopy.material.map
  assert.ok(mask instanceof Texture && canopy.material.alphaTest > 0)
  let disposed = 0
  mask.addEventListener('dispose', () => disposed++)
  function patch(material: Material) {
    const shader = { ...ShaderLib.lambert, uniforms: {} } as WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, {} as WebGLRenderer)
    assert.equal(shader.vertexShader.match(/#include <begin_vertex>/g)?.length, 1)
    assert.equal(shader.vertexShader.match(/uniform float uWind;/g)?.length, 1)
    assert.equal(shader.fragmentShader.match(/uniform float uNight;/g)?.length, 1)
    assert.match(shader.fragmentShader, /wetPaint\(ink, gl_FragColor/)
    for (const hook of ['fog', 'tonemapping', 'colorspace'])
      assert.ok(shader.fragmentShader.includes(`#include <${hook}_fragment>`))
    return shader.uniforms
  }
  const crown = patch(canopy.material)
  const grass = patch(carpet.material)
  const plume = patch(tails.material)
  assert.equal(grass.uHeroPos, plume.uHeroPos)
  assert.equal(grass.uWind, plume.uWind)
  const game = new Journey()
  function frame(t: number, reduced = false) {
    update(t, game, new Vector3(52, 4, 0), 1, reduced)
    return [grass.uWind.value, crown.uWind.value, grass.uNight.value, crown.uNight.value, ...grass.uHeroPos.value.toArray()]
  }
  game.x = 57
  game.z = -4
  assert.deepEqual(frame(2), [2, 2, 0, 0, 57, -4])
  game.x = 58
  assert.deepEqual(frame(3), [3, 3, 0, 0, 58, -4])
  game.nightMode = true
  const still = frame(4, true)
  assert.deepEqual(still.slice(0, 4), [0, 0, 1, 1])
  game.z = 5
  assert.deepEqual(frame(12, true), still)
  palette.dispose()
  disposeWorld(meadow, art)
  assert.equal(disposed, 1)
})
