import type { BufferGeometry, MeshBasicMaterial, ShaderMaterial } from 'three'
import type { QualityProfile } from '../src/world/quality'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for journey scene tests.
import { test } from 'node:test'
import { Group, InstancedMesh, Matrix4, Mesh, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { ground, meadowBounds, meadowWestWall } from '../src/game/level'
import { disposeWorld } from '../src/world/art'
import { makeMeadow } from '../src/world/meadow'
import { atmosphereGroundLift } from '../src/world/meadowAtmosphere'
import { Models } from '../src/world/models'
import { makePalette } from '../src/world/palette'
import { desktopQuality, mobileQuality } from '../src/world/quality'

function scene(quality: QualityProfile) {
  const meadow = new Group()
  const art = new Proxy({ plants: new Texture(), turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const update = makeMeadow(new Models(quality), meadow, art, quality)
  const atmosphere = meadow.getObjectByName('MeadowAtmosphere')
  assert.ok(atmosphere instanceof Group)
  assert.equal(atmosphere.parent, meadow)
  for (const owner of ['MeadowDecor', 'MeadowRelief'])
    assert.equal(meadow.getObjectByName(owner)?.getObjectByName('MeadowAtmosphere'), undefined)
  const get = <T extends Group | Mesh>(name: string) => {
    const node = atmosphere.getObjectByName(name)
    assert.ok(node instanceof Group || node instanceof Mesh, `missing ${name}`)
    return node as T
  }
  const motes = get<InstancedMesh<BufferGeometry, ShaderMaterial>>('PollenMotes')
  const ribbons = get<InstancedMesh<BufferGeometry, ShaderMaterial>>('WindRibbons')
  assert.ok(motes instanceof InstancedMesh && ribbons instanceof InstancedMesh)
  return {
    meadow,
    art,
    update,
    atmosphere,
    motes,
    ribbons,
    shadows: get<Mesh<BufferGeometry, MeshBasicMaterial>>('CanopyShadows'),
    glow: get<Mesh<BufferGeometry, MeshBasicMaterial>>('TerraceGlow'),
    terrace: get<Group>('MeadowTerrace'),
  }
}

test('meadow atmosphere drapes canopy shadows, keeps motes and ribbons inland and trims on mobile', () => {
  const desktop = scene(desktopQuality)
  const mobile = scene(mobileQuality)
  const matrix = new Matrix4()
  const point = new Vector3()
  for (const { motes, ribbons } of [desktop, mobile]) {
    for (const mesh of [motes, ribbons]) {
      assert.equal(mesh.frustumCulled, false)
      assert.equal(mesh.castShadow, false)
      assert.equal(mesh.userData.keepColor, true)
      assert.ok(mesh.count > 0)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        point.setFromMatrixPosition(matrix)
        assert.ok(point.x > meadowWestWall(point.z) + 3 && point.x < meadowBounds.east - 3, mesh.name)
        assert.ok(point.z > meadowBounds.north + 3 && point.z < meadowBounds.south - 3, mesh.name)
        const height = point.y - ground(point.x, point.z)
        assert.ok(height > 0.3 && height < 2.6, `${mesh.name} at ${height}`)
      }
    }
  }
  assert.ok(mobile.motes.count < desktop.motes.count * 0.5)
  assert.ok(mobile.ribbons.count < desktop.ribbons.count)

  // Every draped vertex hugs the ground; one dappled blob per tree plus contact blobs.
  const sheet = desktop.shadows.geometry.attributes.position
  for (let i = 0; i < sheet.count; i++) {
    const lift = sheet.getY(i) - ground(sheet.getX(i), sheet.getZ(i))
    assert.ok(Math.abs(lift - atmosphereGroundLift) < 1e-4)
  }
  let canopies = 0
  desktop.meadow.traverse((node) => {
    if (node.name === 'MeadowCanopy')
      canopies++
  })
  assert.ok(canopies > 10)
  assert.ok(sheet.count > canopies * 2 * 81)
  assert.ok(mobile.shadows.geometry.attributes.position.count < sheet.count * 0.5)
  for (const mesh of [desktop.shadows, desktop.glow]) {
    assert.equal(mesh.userData.keepColor, true)
    assert.equal(mesh.material.depthWrite, false)
    assert.equal(mesh.material.transparent, true)
  }
  assert.ok(desktop.terrace.children.length > 0)
  for (const { meadow, art } of [desktop, mobile])
    disposeWorld(meadow, art)
})

test('atmosphere kindles at night, freezes under reduced motion, survives the palette and disposes its mask', () => {
  const { meadow, art, update, motes, ribbons, shadows, glow } = scene(desktopQuality)
  const root = new Group()
  const trail = new Group()
  root.add(trail, meadow)
  const palette = makePalette(root, trail, meadow)
  // keepColor overlays are left untouched by the palette patcher.
  assert.equal(motes.material.type, 'ShaderMaterial')
  assert.equal(shadows.material.customProgramCacheKey().includes('palette'), false)
  const game = new Journey()
  const eye = new Vector3(52, 4, 0)
  const frame = (t: number, reveal: number, reduced = false) => {
    game.time = t
    update(t, game, eye, reveal, reduced)
    return [
      motes.material.uniforms.uTime.value,
      motes.material.uniforms.uNight.value,
      motes.material.uniforms.uFade.value,
      ribbons.material.uniforms.uTime.value,
      shadows.material.opacity,
      glow.material.opacity,
    ] as number[]
  }
  const hidden = frame(0.5, 0)
  assert.equal(hidden[2], 0)
  assert.equal(motes.visible, false)
  assert.equal(ribbons.visible, false)
  const day = frame(1, 1)
  assert.deepEqual(day.slice(0, 4), [1, 0, 1, 1])
  assert.equal(motes.visible, true)
  assert.equal(glow.visible, false)
  game.nightMode = true
  const dusk = frame(1.1, 1)
  assert.ok(dusk[1] > 0 && dusk[1] < 1)
  assert.ok(dusk[4] < day[4] && dusk[5] > day[5])
  const still = frame(2, 1, true)
  assert.deepEqual(still.slice(0, 2), [0, 1])
  assert.deepEqual(frame(14, 1, true), still)
  assert.equal(glow.visible, true)
  game.nightMode = false
  assert.deepEqual(frame(15, 1, true).slice(1, 2), [0])

  const mask = shadows.material.map
  assert.ok(mask instanceof Texture && mask === glow.material.map)
  let released = 0
  mask.addEventListener('dispose', () => released++)
  const pending = new Set<{ addEventListener: (type: 'dispose', listener: () => void) => void }>()
  meadow.getObjectByName('MeadowAtmosphere')!.traverse((node) => {
    if (node instanceof Mesh) {
      pending.add(node.geometry)
      pending.add(node.material)
    }
  })
  for (const resource of pending)
    resource.addEventListener('dispose', () => pending.delete(resource))
  palette.dispose()
  disposeWorld(meadow, art)
  assert.equal(pending.size, 0)
  assert.ok(released > 0)
})
