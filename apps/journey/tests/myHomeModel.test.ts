import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Box3, Group, Mesh, Texture, Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { homeBounds, homeInteractSpots, homeSpawn, homeWallSegments } from '../src/game/layout'
import { disposeWorld } from '../src/world/art'
import { Models } from '../src/world/models'
import { buildMyHomeModel } from '../src/world/myHomeModel'
import { MY_HOME_SPEC } from '../src/world/myHomePlan'
import { desktopQuality, mobileQuality } from '../src/world/quality'
import { buildWatermelonSlice } from '../src/world/watermelon'

function countTriangles(root: Group) {
  let count = 0
  root.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    const index = obj.geometry.index
    count += index ? index.count / 3 : obj.geometry.attributes.position.count / 3
  })
  return count
}

function assertFiniteGeometry(root: Group, label: string) {
  const bounds = new Box3()
  root.updateMatrixWorld(true)
  root.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    const pos = obj.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      assert.ok(
        Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
        `non-finite vertex in ${label}`,
      )
    }
    obj.geometry.computeBoundingBox()
    bounds.union(obj.geometry.boundingBox!.clone().applyMatrix4(obj.matrixWorld))
  })
  return bounds
}

test('MY_HOME_SPEC matches layout exports exactly', () => {
  assert.deepEqual(homeSpawn, MY_HOME_SPEC.spawn)
  assert.deepEqual(homeBounds, MY_HOME_SPEC.bounds)
  assert.deepEqual(homeWallSegments, MY_HOME_SPEC.wallSegments)
  assert.deepEqual(homeInteractSpots, [
    { id: 'exitHome', x: MY_HOME_SPEC.anchors.entryDoor.x, z: MY_HOME_SPEC.anchors.entryDoor.z, radius: MY_HOME_SPEC.anchors.entryDoor.radius },
    { id: 'homeWatermelon', x: MY_HOME_SPEC.anchors.coffeeTable.x, z: MY_HOME_SPEC.anchors.coffeeTable.z, radius: MY_HOME_SPEC.anchors.coffeeTable.radius },
    { id: 'homeSignature', x: MY_HOME_SPEC.anchors.signatureWall.x, z: MY_HOME_SPEC.anchors.signatureWall.interactZ, radius: MY_HOME_SPEC.anchors.signatureWall.radius },
  ])
})

test('buildMyHomeModel supports standard and low detail with named mounts and clean disposal', () => {
  const stdParent = new Group()
  const std = buildMyHomeModel(new Models(desktopQuality), stdParent, { detail: 'standard' })
  const lowParent = new Group()
  const low = buildMyHomeModel(new Models(mobileQuality), lowParent, { detail: 'low' })

  for (const [label, handle] of [['standard', std], ['low', low]] as const) {
    assert.equal(handle.root.name, 'MyHomeLowPoly')
    assert.equal(handle.mounts.coffeeTable.name, 'MountCoffeeTable')
    assert.equal(handle.mounts.deskAccessory.name, 'MountDeskAccessory')
    assert.equal(handle.mounts.signatureWall.name, 'MountSignatureWall')
    assert.deepEqual(
      handle.mounts.coffeeTable.position.toArray(),
      [MY_HOME_SPEC.anchors.coffeeTable.x, MY_HOME_SPEC.anchors.coffeeTable.y, MY_HOME_SPEC.anchors.coffeeTable.z],
    )
    assert.deepEqual(
      handle.mounts.deskAccessory.position.toArray(),
      [MY_HOME_SPEC.anchors.deskAccessory.x, MY_HOME_SPEC.anchors.deskAccessory.y, MY_HOME_SPEC.anchors.deskAccessory.z],
    )
    assert.equal(handle.mounts.deskAccessory.rotation.y, MY_HOME_SPEC.anchors.deskAccessory.yaw)
    assert.deepEqual(
      handle.mounts.signatureWall.position.toArray(),
      [MY_HOME_SPEC.anchors.signatureWall.x, MY_HOME_SPEC.anchors.signatureWall.y, MY_HOME_SPEC.anchors.signatureWall.z],
    )
    assert.equal(handle.parts.plantLeaves.name, 'home-balcony-leaves')
    assert.equal(handle.parts.plantLeaves.userData.dynamic, true)
    assert.equal(handle.parts.lampShades.length, 2)
    assert.ok(handle.parts.glassMaterial.transparent)

    const bounds = assertFiniteGeometry(handle.root, label)
    assert.ok(bounds.min.x <= -5.2 && bounds.max.x >= 5.2, `${label} x bounds unexpected: [${bounds.min.x}, ${bounds.max.x}]`)
    assert.ok(bounds.min.z <= -3.5 && bounds.max.z >= 3.4, `${label} z bounds unexpected: [${bounds.min.z}, ${bounds.max.z}]`)
    assert.ok(bounds.min.y >= -0.3 && bounds.max.y >= 2.4 && bounds.max.y <= 2.8, `${label} y bounds unexpected: [${bounds.min.y}, ${bounds.max.y}]`)
  }

  const stdTris = countTriangles(std.root)
  const lowTris = countTriangles(low.root)
  assert.ok(lowTris < stdTris, `expected low-detail triangles (${lowTris}) < standard (${stdTris})`)

  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  disposeWorld(stdParent, art)
  disposeWorld(lowParent, art)
})

test('export-home.mjs exports a standalone low-poly GLB preserving mounts and bounds', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'journey-home-model-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'my-home-low.glb')
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/export-home.mjs', '--detail', 'low', path], {
    cwd: new URL('../', import.meta.url),
    stdio: 'pipe',
  })
  const bytes = readFileSync(path)
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, '')
  assert.ok(scene.getObjectByName('MyHomeLowPoly'), 'missing MyHomeLowPoly node')
  assert.ok(scene.getObjectByName('MountCoffeeTable'), 'missing MountCoffeeTable mount')
  assert.ok(scene.getObjectByName('MountDeskAccessory'), 'missing MountDeskAccessory mount')
  assert.ok(scene.getObjectByName('MountSignatureWall'), 'missing MountSignatureWall mount')
  assert.ok(scene.getObjectByName('home-balcony-leaves'), 'missing home-balcony-leaves node')
  const bounds = assertFiniteGeometry(scene, 'exported my-home-low.glb')
  assert.ok(bounds.min.x <= -5.2 && bounds.max.x >= 5.2)
  assert.ok(bounds.min.z <= -3.5 && bounds.max.z >= 3.4)
})

test('buildWatermelonSlice supports full and mini detail with disjoint outward-wound layers', () => {
  const fullRoot = new Group()
  buildWatermelonSlice(new Models(desktopQuality), fullRoot, { detail: 'full' })
  const miniPlatterRoot = new Group()
  buildWatermelonSlice(new Models(mobileQuality), miniPlatterRoot, { detail: 'mini', platter: true })
  const miniWedgeRoot = new Group()
  buildWatermelonSlice(new Models(mobileQuality), miniWedgeRoot, { detail: 'mini', platter: false })

  const fullTris = countTriangles(fullRoot)
  const miniPlatterTris = countTriangles(miniPlatterRoot)
  assert.ok(miniPlatterTris < fullTris, `expected mini triangles (${miniPlatterTris}) < full (${fullTris})`)

  for (const [label, root] of [['miniPlatter', miniPlatterRoot], ['miniWedge', miniWedgeRoot]] as const) {
    let transparentCount = 0
    const layerColors = new Set(['39956a', 'e4f6b7', 'ff666e'])
    const tris: { meshIdx: number, color: string, tri: Triangle, centroid: Vector3, normal: Vector3, d: number, min: Vector3, max: Vector3 }[] = []
    let meshIdx = 0
    root.updateMatrixWorld(true)
    root.traverse((obj) => {
      if (!(obj instanceof Mesh))
        return
      const mat = obj.material as { transparent?: boolean, color?: { getHexString?: () => string } }
      if (mat.transparent)
        transparentCount++
      const color = mat.color?.getHexString?.() ?? ''
      const isLayer = layerColors.has(color)
      const pos = obj.geometry.attributes.position
      const norm = obj.geometry.attributes.normal
      const index = obj.geometry.index
      const count = index ? index.count / 3 : pos.count / 3
      for (let i = 0; i < count; i++) {
        const i0 = index ? index.getX(i * 3) : i * 3
        const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1
        const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2
        const a = new Vector3().fromBufferAttribute(pos, i0).applyMatrix4(obj.matrixWorld)
        const b = new Vector3().fromBufferAttribute(pos, i1).applyMatrix4(obj.matrixWorld)
        const c = new Vector3().fromBufferAttribute(pos, i2).applyMatrix4(obj.matrixWorld)
        for (const v of [a, b, c])
          assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `non-finite vertex in ${label}`)
        const tri = new Triangle(a, b, c)
        const normal = new Vector3()
        tri.getNormal(normal)
        if (normal.lengthSq() < 1e-10)
          continue
        if (isLayer && norm) {
          const vn = new Vector3().fromBufferAttribute(norm, i0).transformDirection(obj.matrixWorld)
          assert.ok(normal.dot(vn) > 0.9, `inverted winding in ${label} #${color}`)
        }
        tris.push({
          meshIdx,
          color,
          tri,
          centroid: a.clone().add(b).add(c).multiplyScalar(1 / 3),
          normal,
          d: normal.dot(a),
          min: a.clone().min(b).min(c),
          max: a.clone().max(b).max(c),
        })
      }
      meshIdx++
    })
    assert.equal(transparentCount, 0, `${label} should not include translucent ice meshes`)
    const eps = 1e-4
    for (let i = 0; i < tris.length; i++) {
      const t1 = tris[i]
      for (let j = i + 1; j < tris.length; j++) {
        const t2 = tris[j]
        if (t1.meshIdx === t2.meshIdx || t1.normal.dot(t2.normal) < 0.995 || Math.abs(t1.d - t2.d) > 0.01)
          continue
        const ox = Math.abs(t1.normal.x) > 0.99 || (t1.max.x > t2.min.x + eps && t2.max.x > t1.min.x + eps)
        const oy = Math.abs(t1.normal.y) > 0.99 || (t1.max.y > t2.min.y + eps && t2.max.y > t1.min.y + eps)
        const oz = Math.abs(t1.normal.z) > 0.99 || (t1.max.z > t2.min.z + eps && t2.max.z > t1.min.z + eps)
        if (!ox || !oy || !oz)
          continue
        assert.ok(
          !t2.tri.containsPoint(t1.centroid) && !t1.tri.containsPoint(t2.centroid),
          `coplanar overlap in ${label} between #${t1.color} and #${t2.color}`,
        )
      }
    }
  }

  const wedgeBounds = assertFiniteGeometry(miniWedgeRoot, 'miniWedge')
  assert.ok(Math.abs(wedgeBounds.min.y) < 1e-3, `expected mini wedge to rest at y=0, got ${wedgeBounds.min.y}`)

  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  disposeWorld(fullRoot, art)
  disposeWorld(miniPlatterRoot, art)
  disposeWorld(miniWedgeRoot, art)
})
