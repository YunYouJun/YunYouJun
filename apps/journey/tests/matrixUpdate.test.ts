import type { Object3D } from 'three'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Scene, SkinnedMesh, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/level'
import { mergeStaticMeshesByMaterial } from '../src/world/batch'
import { freezeStaticSubtree, updateVisibleWorldMatrices } from '../src/world/matrixUpdate'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makePlayer } from '../src/world/player'
import { makePuppy } from '../src/world/puppy'
import { mobileQuality } from '../src/world/quality'
import { makeTrail } from '../src/world/trail'

registerHooks({
  resolve(spec, context, next) {
    if (spec.endsWith('.glb?url'))
      return { url: 'journey-stub:cloud.glb', shortCircuit: true }
    return next(spec, context)
  },
  load(url, context, next) {
    if (url === 'journey-stub:cloud.glb')
      return { format: 'module', source: 'export default "stub://cloud.glb"', shortCircuit: true }
    return next(url, context)
  },
})

function assertMatricesClose(actual: ArrayLike<number>, expected: ArrayLike<number>, label: string) {
  for (let i = 0; i < 16; i++) {
    assert.ok(
      Math.abs(actual[i] - expected[i]) < 1e-5,
      `${label} matrix[${i}] mismatch: ${actual[i]} vs ${expected[i]}`,
    )
  }
}

test('updateVisibleWorldMatrices skips hidden subtrees and frozen nodes while cascading dirty ancestors', () => {
  const scene = new Scene()
  scene.matrixWorldAutoUpdate = false
  scene.matrixAutoUpdate = false

  const hidden = new Group()
  hidden.visible = false
  const hiddenChild = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
  let hiddenCalls = 0
  hiddenChild.updateMatrix = () => {
    hiddenCalls++
  }
  hidden.add(hiddenChild)
  scene.add(hidden)

  const dynamicParent = new Group()
  const frozenChild = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
  frozenChild.position.set(2, 0, 0)
  let frozenCalls = 0
  dynamicParent.add(frozenChild)
  scene.add(dynamicParent)

  freezeStaticSubtree(frozenChild)
  const origUpdate = frozenChild.updateMatrix.bind(frozenChild)
  frozenChild.updateMatrix = () => {
    frozenCalls++
    origUpdate()
  }

  scene.updateMatrixWorld(true)
  hiddenCalls = 0
  frozenCalls = 0
  dynamicParent.position.set(5, 1, -3)
  updateVisibleWorldMatrices(scene)

  assert.equal(hiddenCalls, 0)
  assert.equal(frozenCalls, 0)
  const expected = new Vector3(7, 1, -3)
  const actual = new Vector3().setFromMatrixPosition(frozenChild.matrixWorld)
  assert.ok(actual.distanceTo(expected) < 1e-6)
})

test('updateVisibleWorldMatrices matches native updateMatrixWorld on real skinned puppy, hero, trail, and meadow', () => {
  const art = new Proxy({ turf: new Texture(), plants: new Texture(), soft: new Texture(), rock: new Texture() } as Art, {
    get: (o, k: keyof Art) => o[k] ?? new Texture(),
  })
  const models = new Models(mobileQuality)
  const scene = new Scene()
  scene.matrixWorldAutoUpdate = false
  scene.matrixAutoUpdate = false
  const root = new Group()
  root.matrixAutoUpdate = false
  scene.add(root)
  scene.updateMatrixWorld(true)

  const trail = new Group()
  const meadow = new Group()
  const puppyGroup = new Group()
  root.add(trail, meadow, puppyGroup)
  const { walk, hero, passengerMount } = makePlayer(models, root, art.soft)
  const updateTrail = makeTrail(models, trail, art, mobileQuality)
  const updateMeadow = makeMeadow(models, meadow, art, mobileQuality)
  const updatePuppy = makePuppy(models, puppyGroup, art.soft, passengerMount, hero).update

  const game = new Journey()
  game.visit(stations.scooter)
  game.puppyAdopted = true
  game.puppyFollowing = true
  game.mount(true)
  game.time = 1.5

  for (const riding of [false, true]) {
    if (riding)
      game.mount(true)
    else
      game.dismount(true)
    game.x += 1.2
    walk(game, 0.016, false, undefined, false, 0.016)
    updateTrail(game, game.time, 0.016)
    updatePuppy(game, game.time, 0.016, false)
    trail.visible = true
    meadow.visible = false

    updateVisibleWorldMatrices(scene)
    const fastMats = new Map<string, number[]>()
    const fastVerts = new Map<string, number[]>()
    const vertex = new Vector3()
    const collectVisible = (obj: Object3D) => {
      if (!obj.visible)
        return
      if (obj instanceof SkinnedMesh) {
        obj.getVertexPosition(0, vertex).applyMatrix4(obj.matrixWorld)
        fastVerts.set(obj.uuid, vertex.toArray())
      }
      fastMats.set(obj.uuid, Array.from(obj.matrixWorld.elements))
      for (const child of obj.children)
        collectVisible(child)
    }
    collectVisible(root)

    scene.updateMatrixWorld(true)
    root.traverse((obj) => {
      const prev = fastMats.get(obj.uuid)
      if (!prev)
        return
      assertMatricesClose(prev, obj.matrixWorld.elements, obj.name || obj.type)
      if (obj instanceof SkinnedMesh) {
        obj.getVertexPosition(0, vertex).applyMatrix4(obj.matrixWorld)
        const prevV = fastVerts.get(obj.uuid)!
        for (let i = 0; i < 3; i++)
          assert.ok(Math.abs(prevV[i] - vertex.getComponent(i)) < 1e-4, `skinned vertex mismatch on ${obj.name}`)
      }
    })
  }

  // Meadow check (with trail hidden) and verify animated meadow pivots still move between t=1 and t=2.
  game.toMeadow(true)
  trail.visible = false
  meadow.visible = true
  walk(game, 0.016, false, undefined, false, 0.016)
  updateMeadow(1, game, new Vector3(55, 5, 10), 1, false)
  updateVisibleWorldMatrices(scene)
  const snapshotDynamic = () => {
    const out = new Map<string, number[]>()
    meadow.traverse((obj) => {
      if (obj.userData.dynamic === true || obj.userData.dynamicSubtree === true) {
        out.set(obj.uuid, Array.from(obj.matrixWorld.elements))
        if (obj.userData.dynamicSubtree === true) {
          obj.traverse((child) => {
            out.set(child.uuid, Array.from(child.matrixWorld.elements))
          })
        }
      }
    })
    return out
  }
  const beforeAnim = snapshotDynamic()

  updateMeadow(2, game, new Vector3(55, 5, 10), 1, false)
  updateVisibleWorldMatrices(scene)
  const afterAnim = snapshotDynamic()
  let movedDynamic = 0
  for (const [uuid, prev] of beforeAnim) {
    const next = afterAnim.get(uuid)
    if (next && prev.some((v, i) => Math.abs(v - next[i]) > 1e-5))
      movedDynamic++
  }
  assert.ok(movedDynamic >= 5, `expected animated meadow nodes to move under updateVisibleWorldMatrices, moved=${movedDynamic}`)

  const meadowMats = new Map<string, number[]>()
  const collectMeadow = (obj: Object3D) => {
    if (!obj.visible)
      return
    meadowMats.set(obj.uuid, Array.from(obj.matrixWorld.elements))
    for (const child of obj.children)
      collectMeadow(child)
  }
  collectMeadow(meadow)
  scene.updateMatrixWorld(true)
  meadow.traverse((obj) => {
    const prev = meadowMats.get(obj.uuid)
    if (prev)
      assertMatricesClose(prev, obj.matrixWorld.elements, obj.name || obj.type)
  })
})

test('mergeStaticMeshesByMaterial preserves material identity, renderOrder, and reduces draw calls', () => {
  const holder = new Group()
  const matA = new MeshBasicMaterial({ color: '#ff0000', transparent: true, opacity: 0.5 })
  const matB = new MeshBasicMaterial({ color: '#00ff00' })
  for (let i = 0; i < 4; i++) {
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), matA)
    mesh.position.x = i * 2
    mesh.renderOrder = 3
    mesh.userData.ownedGeo = true
    mesh.userData.preserveMaterial = true
    holder.add(mesh)
  }
  const unique = new Mesh(new BoxGeometry(1, 1, 1), matB)
  holder.add(unique)

  const saved = mergeStaticMeshesByMaterial(holder)
  assert.equal(saved, 3)
  assert.equal(holder.children.length, 2)
  const merged = holder.children.find(c => c instanceof Mesh && c.material === matA) as Mesh
  assert.ok(merged)
  assert.equal(merged.renderOrder, 3)
  assert.equal(merged.userData.preserveMaterial, true)
  assert.ok(holder.children.includes(unique))
})
