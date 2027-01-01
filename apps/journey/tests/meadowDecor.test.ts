import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for journey scene tests.
import { test } from 'node:test'
import { Group, InstancedMesh, Mesh, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { meadowBounds, meadowWestWall } from '../src/game/level'
import { disposeWorld } from '../src/world/art'
import { makeMeadow } from '../src/world/meadow'
import { meadowDecorSpots } from '../src/world/meadowDecor'
import { Models } from '../src/world/models'
import { desktopQuality, mobileQuality } from '../src/world/quality'

test('MeadowDecor mounts sculpted 3D trees and vignettes outside Worldlines, stays in bounds, animates, and disposes cleanly', () => {
  const meadow = new Group()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const explore = makeMeadow(new Models(), meadow, art, desktopQuality)
  const worldlines = meadow.getObjectByName('Worldlines')
  const decor = meadow.getObjectByName('MeadowDecor')
  assert.ok(worldlines instanceof Group)
  assert.ok(decor instanceof Group)
  assert.equal(worldlines.getObjectByName('MeadowDecor'), undefined)

  for (const name of ['MeadowCamp', 'MeadowLighthouse', 'MeadowCloudSwing', 'MeadowSignpost', 'MeadowCloudBench', 'PeachPetals'])
    assert.ok(decor.getObjectByName(name), `missing ${name}`)

  for (const spot of meadowDecorSpots) {
    assert.ok(spot.x > meadowWestWall(spot.z) + 3, `${spot.id} too close to west wall`)
    assert.ok(spot.x < meadowBounds.east - 3, `${spot.id} outside east bound`)
    assert.ok(Math.abs(spot.z) < meadowBounds.south - 3, `${spot.id} outside north/south bound`)
  }

  const petals = decor.getObjectByName('PeachPetals')
  assert.ok(petals instanceof InstancedMesh && petals.frustumCulled === false)
  assert.equal(petals.count, 24)

  const game = new Journey()
  explore(1, game, new Vector3(55, 5, 10), 1, true)
  const frozenA = Array.from(petals.instanceMatrix.array)
  explore(2.4, game, new Vector3(55, 5, 10), 1, true)
  const frozenB = Array.from(petals.instanceMatrix.array)
  assert.deepEqual(frozenA, frozenB)

  game.nightMode = true
  explore(0.5, game, new Vector3(55, 5, 10), 1, false)
  const animA = Array.from(petals.instanceMatrix.array)
  explore(1.2, game, new Vector3(55, 5, 10), 1, false)
  const animB = Array.from(petals.instanceMatrix.array)
  assert.notDeepEqual(animA, animB)
  for (const v of animB)
    assert.ok(Number.isFinite(v))

  // Mobile trims falling petals and sculpted trees.
  const mobileMeadow = new Group()
  makeMeadow(new Models(mobileQuality), mobileMeadow, art, mobileQuality)
  const mobileDecor = mobileMeadow.getObjectByName('MeadowDecor')
  assert.ok(mobileDecor instanceof Group)
  const mobilePetals = mobileDecor.getObjectByName('PeachPetals')
  assert.ok(mobilePetals instanceof InstancedMesh)
  assert.equal(mobilePetals.count, 12)
  assert.ok(mobileDecor.children.length < decor.children.length)

  // Disposal cleans up all geometries, materials, and instanced meshes.
  const disposedGeos = new Set<object>()
  const disposedMats = new Set<object>()
  let disposedInst = 0
  let expectedInst = 0
  decor.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.addEventListener('dispose', () => disposedGeos.add(child.geometry))
      for (const m of [child.material].flat())
        m.addEventListener('dispose', () => disposedMats.add(m))
    }
    if (child instanceof InstancedMesh) {
      expectedInst++
      const orig = child.dispose.bind(child)
      child.dispose = () => {
        disposedInst++
        orig()
      }
    }
  })
  assert.equal(expectedInst, 1)
  disposeWorld(meadow, art)
  assert.ok(disposedGeos.size > 0)
  assert.ok(disposedMats.size > 0)
  assert.equal(disposedInst, expectedInst)
})
