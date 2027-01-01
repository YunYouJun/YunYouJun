import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Box3, Group, Mesh, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { cottageBounds, ground, landmarks } from '../src/game/level'
import { buildMyHomeExterior } from '../src/world/homeExterior'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makePalette } from '../src/world/palette'

test('buildMyHomeExterior keeps finite geometry inside bounds with preserved translucent glass', () => {
  const root = new Group()
  const { house, roof } = buildMyHomeExterior(new Models(), root)
  assert.equal(house.rotation.y, cottageBounds.yaw)
  assert.equal(roof.parent, house)

  house.rotation.y = 0
  house.updateMatrixWorld(true)
  const bounds = new Box3()
  let solidCount = 0
  let preservedGlassCount = 0
  house.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    obj.geometry.computeBoundingBox()
    const box = obj.geometry.boundingBox!.clone().applyMatrix4(obj.matrixWorld)
    for (const v of [box.min, box.max])
      assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), 'non-finite vertex in my-home exterior')
    bounds.union(box)
    if (obj.userData.preserveMaterial) {
      preservedGlassCount++
      assert.equal(obj.material.transparent, true)
      assert.equal(obj.castShadow, false)
    }
    else {
      solidCount++
    }
  })

  assert.ok(solidCount >= 2, `expected solid batched draws, got ${solidCount}`)
  assert.ok(preservedGlassCount >= 10, `expected preserved translucent glass & nameplate meshes, got ${preservedGlassCount}`)
  assert.ok(bounds.min.x >= -3.05, `min.x out of bounds: ${bounds.min.x}`)
  assert.ok(bounds.max.x <= 2.95, `max.x out of bounds: ${bounds.max.x}`)
  assert.ok(bounds.min.z >= -2.2, `min.z out of bounds: ${bounds.min.z}`)
  assert.ok(bounds.max.z <= 2.45, `max.z out of bounds: ${bounds.max.z}`)
  assert.ok(bounds.min.y >= -0.3 && bounds.max.y >= 5.2 && bounds.max.y <= 6.2, `y out of bounds: [${bounds.min.y}, ${bounds.max.y}]`)
})

test('makeMeadow integrates my-home exterior with palette patching and camera occluder fading', () => {
  const root = new Group()
  const trail = new Group()
  const meadow = new Group()
  root.add(trail, meadow)
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const update = makeMeadow(new Models(), meadow, art)
  const homeGroup = meadow.getObjectByName('MyHomeExterior')
  assert.ok(homeGroup instanceof Group)

  const preservedMaterials = new Set<any>()
  homeGroup.traverse((node) => {
    if (node instanceof Mesh && node.userData.preserveMaterial)
      preservedMaterials.add(node.material)
  })
  assert.ok(preservedMaterials.size >= 3)

  const palette = makePalette(root, trail, meadow)
  const game = new Journey()
  const home = landmarks[0]
  game.phase = 'meadow'
  game.turn = 0.69
  game.x = home.x + 4
  game.z = home.z
  game.y = ground(game.x, game.z)

  // Unobstructed camera keeps walls, roof, and glass at base opacity.
  update(1, game, new Vector3(home.x + 9, game.y + 3, game.z))
  const unobstructed = [...preservedMaterials].map(mat => mat.opacity)
  assert.ok(unobstructed.every(o => o > 0.25))

  // Camera placed cleanly behind the house fades both solid and preserved glass materials.
  update(1, game, new Vector3(home.x - 8, game.y + 1.2, game.z))
  const faded = [...preservedMaterials].map(mat => mat.opacity)
  assert.ok(faded.every((o, i) => o < unobstructed[i]), `expected preserved glass to fade, before=${unobstructed} after=${faded}`)

  // Returning unobstructed restores original base opacity.
  update(1, game, new Vector3(home.x + 9, game.y + 3, game.z))
  const restored = [...preservedMaterials].map(mat => mat.opacity)
  restored.forEach((o, i) => assert.ok(Math.abs(o - unobstructed[i]) < 1e-6))

  palette.dispose()
})

test('my-home exterior links warm window glow, monitors, lamps, and lantern halos to night mode', () => {
  const root = new Group()
  const { house, update } = buildMyHomeExterior(new Models(), root)
  const nightHalos = house.getObjectByName('MyHomeNightHalos')
  assert.ok(nightHalos instanceof Group)

  const emissiveMaterials = new Set<any>()
  house.traverse((node) => {
    if (
      node instanceof Mesh
      && node.userData.preserveMaterial
      && node.material.emissive
      && (node.material.emissive.r + node.material.emissive.g + node.material.emissive.b) > 0
    ) {
      emissiveMaterials.add(node.material)
    }
  })
  assert.ok(emissiveMaterials.size >= 4, `expected 4 emissive material groups, got ${emissiveMaterials.size}`)

  const game = new Journey()
  update(1, game, true)
  assert.equal(nightHalos.visible, false)
  const dayLevels = [...emissiveMaterials].map(mat => mat.emissiveIntensity)

  game.toggleNight(true)
  update(1, game, true)
  assert.equal(nightHalos.visible, true)
  const nightLevels = [...emissiveMaterials].map(mat => mat.emissiveIntensity)
  nightLevels.forEach((level, i) => assert.ok(level > dayLevels[i] + 0.4, `expected emissive boost at night, day=${dayLevels[i]} night=${level}`))

  game.toggleNight(false)
  update(2, game, true)
  assert.equal(nightHalos.visible, false)
  const resetLevels = [...emissiveMaterials].map(mat => mat.emissiveIntensity)
  resetLevels.forEach((level, i) => assert.ok(Math.abs(level - dayLevels[i]) < 1e-6))
})
