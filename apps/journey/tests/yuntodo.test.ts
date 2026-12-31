import type { BufferGeometry } from 'three'
import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { Box3, Group, Mesh, Texture, Triangle, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { fieldStart, meadowTodoSpot, propsX, stations, viewDirection } from '../src/game/level'
import {
  clampTrialChecks,
  loadTrialChecks,
  loadVisitorWishes,
  sanitizeWishText,
  saveTrialChecks,
  saveVisitorWish,
  YUN_TODO_TRIAL_STORAGE_KEY,
  YUN_TODO_WISHES_STORAGE_KEY,
  yunTodoOverviews,
} from '../src/game/yuntodo'
import { disposeWorld } from '../src/world/art'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { desktopQuality, mobileQuality } from '../src/world/quality'
import { buildYunTodoGlassIcon, buildYunTodoStand } from '../src/world/workEggs'

const idle = { right: 0, forward: 0, orbit: 0 }

function enterMeadow(game: Journey, x = fieldStart, z = 0) {
  game.visit(stations.threshold)
  game.depart()
  for (let i = 0; i < 12; i++)
    game.advance(0.1, idle, true)
  game.yaw = viewDirection
  game.x = x
  game.z = z
  game.y = game.floor
  game.vx = 0
  game.vz = 0
}

test('yuntodo overview exposes only rough counts and omits private list items', async () => {
  assert.equal(yunTodoOverviews.length, 2)
  assert.equal(yunTodoOverviews[0].id, 'bucket100')
  assert.equal(yunTodoOverviews[0].countText, '30+')
  assert.equal(yunTodoOverviews[1].id, 'ideas')
  assert.equal(yunTodoOverviews[1].countText, '100+')

  const source = await readFile(new URL('../src/game/yuntodo.ts', import.meta.url), 'utf8')
  for (const privateTerm of ['bucket100Items', 'ideas108Items', '枕头大战', '低德地图', '同事 Galgame', '滑冰', '去 KTV']) {
    assert.equal(source.includes(privateTerm), false, `unexpected private term "${privateTerm}" in yuntodo.ts`)
  }
})

test('yuntodo trial-check helpers handle corrupt storage and bounds cleanly', () => {
  assert.equal(clampTrialChecks(-5), 0)
  assert.equal(clampTrialChecks(Number.NaN), 0)
  assert.equal(clampTrialChecks('7'), 0)
  assert.equal(clampTrialChecks(12.9), 12)
  assert.equal(clampTrialChecks(5000), 999)

  assert.equal(loadTrialChecks(undefined), 0)
  assert.equal(loadTrialChecks({ getItem: () => null }), 0)
  assert.equal(loadTrialChecks({ getItem: () => '{bad json' }), 0)
  assert.equal(loadTrialChecks({ getItem: () => '9999' }), 999)

  const store = new Map<string, string>()
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
  }
  saveTrialChecks(18, storage)
  assert.ok(store.has(YUN_TODO_TRIAL_STORAGE_KEY))
  assert.equal(loadTrialChecks(storage), 18)
  saveTrialChecks(-3, storage)
  assert.equal(loadTrialChecks(storage), 0)
})

test('visitor wish helpers sanitize, deduplicate, cap, and handle corrupt storage', () => {
  assert.equal(sanitizeWishText('   去海边   发一天呆  '), '去海边 发一天呆')
  assert.equal([...sanitizeWishText('星'.repeat(50))].length, 36)
  assert.deepEqual(loadVisitorWishes(undefined), [])
  assert.deepEqual(loadVisitorWishes({ getItem: () => '{bad' }), [])

  const store = new Map<string, string>()
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
  }
  assert.equal(saveVisitorWish('   ', storage), null)
  const first = saveVisitorWish('看一次烟花', storage)
  assert.ok(first)
  assert.ok(store.has(YUN_TODO_WISHES_STORAGE_KEY))
  assert.equal(loadVisitorWishes(storage).length, 1)

  for (let i = 0; i < 10; i++)
    saveVisitorWish(`愿望 ${i}`, storage)
  assert.equal(loadVisitorWishes(storage).length, 8)
  saveVisitorWish('愿望 9', storage)
  assert.equal(loadVisitorWishes(storage).length, 8)
  assert.equal(loadVisitorWishes(storage)[0]?.text, '愿望 9')
})

function assertDisposes(root: Group, target: Group, art: Art) {
  const pending = new Set<object>()
  target.traverse((child) => {
    if (child instanceof Mesh) {
      for (const resource of [child.geometry, ...[child.material].flat()]) {
        if (pending.has(resource))
          continue
        pending.add(resource)
        resource.addEventListener('dispose', () => pending.delete(resource))
      }
    }
  })
  assert.ok(pending.size > 0)
  disposeWorld(root, art)
  assert.equal(pending.size, 0, 'every attached geometry and material must be disposed')
}

test('YunTodo glass keeps distinct, finite glass layers after batching on desktop and mobile', () => {
  for (const quality of [desktopQuality, mobileQuality]) {
    const models = new Models(quality)
    const root = new Group()
    const { node, update } = buildYunTodoGlassIcon(models, root)
    models.batch(root)
    assert.equal(node.name, 'YunTodoGlassIcon')
    assert.equal(node.parent, root)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    assert.ok(Math.abs(size.x - 0.18) < 0.001 && Math.abs(size.y - 0.18) < 0.001)
    assert.ok(size.z > 0 && size.z < 0.07)
    const face = node.getObjectByName('YunTodoFace')
    const backplate = node.getObjectByName('YunTodoBackplate')
    assert.ok(face instanceof Mesh && backplate instanceof Mesh)
    assert.equal(backplate.geometry, face.geometry)
    assert.equal(backplate.material, face.material)
    assert.ok(face.position.z > 4 && backplate.position.z === -face.position.z)
    assert.ok(backplate.getWorldDirection(new Vector3()).z < -0.999)
    assert.ok(new Vector3(0, 1, 0).applyQuaternion(backplate.quaternion).y > 0.999)
    const back = node.getObjectByName('YunTodoBackCapsule')
    const knee = node.getObjectByName('YunTodoKneeShadow')
    const front = node.getObjectByName('YunTodoFrontCapsule')
    assert.ok(back instanceof Mesh && knee instanceof Mesh && front instanceof Mesh)
    const kneeZ = new Box3().setFromObject(knee).min.z
    assert.ok(new Box3().setFromObject(back).max.z < kneeZ)
    assert.ok(new Box3().setFromObject(front).min.z > kneeZ)
    assert.ok(back.renderOrder < knee.renderOrder && knee.renderOrder < front.renderOrder)
    node.traverse((child) => {
      if (!(child instanceof Mesh))
        return
      assert.equal(child.userData.keepColor, true)
      assert.equal(child.castShadow, false)
      const geometry: BufferGeometry = child.geometry
      for (const attribute of Object.values(geometry.attributes))
        assert.ok(attribute.array.every(Number.isFinite))
      if (child.material.transparent)
        assert.equal(child.material.depthWrite, false)
    })
    for (const part of [back, front]) {
      assert.equal(part.material.transparent, true)
      assert.equal(part.geometry.attributes.color.itemSize, 4)
      assert.equal(part.material.type, quality.mobile ? 'MeshPhongMaterial' : 'MeshStandardMaterial')
    }
    const rest = node.quaternion.clone()
    update(0.8, 1)
    assert.ok(!node.quaternion.equals(rest))
    update(0.8, 2, true)
    assert.ok(node.quaternion.equals(rest))
    update(0.4, 3, true)
    assert.ok(node.quaternion.equals(rest))
    assertDisposes(root, node, {} as Art)
  }
})

test('YunTodo emblem stays seated in its collar and clear of the rolled glass edge throughout a pulse', () => {
  for (const quality of [desktopQuality, mobileQuality]) {
    const models = new Models(quality)
    const root = new Group()
    const animate = buildYunTodoStand(models, root)
    models.batch(root)
    const emblem = root.getObjectByName('YunTodoGlassIcon')
    const collar = root.getObjectByName('YunTodoCollar')
    const lens = root.getObjectByName('YunTodoLens')
    const rear = emblem?.getObjectByName('YunTodoBackplate')
    assert.ok(emblem instanceof Group && collar instanceof Group)
    assert.ok(lens instanceof Mesh && rear instanceof Mesh)
    assert.ok(emblem.position.z >= 0.148 && emblem.position.z <= 0.168)
    assert.ok(lens.material.transparent && !lens.material.depthWrite && lens.userData.keepColor)
    const seat = new Box3().setFromObject(collar)
    const triangle = new Triangle()
    const vertices = lens.geometry.attributes.position
    for (const [pulse, time] of [[0, 0], [1, Math.PI / 6], [1, Math.PI / 2]]) {
      animate(pulse, time)
      root.updateMatrixWorld(true)
      const back = new Box3().setFromObject(rear, true)
      assert.ok(seat.containsBox(back), 'the entire backplate should stay inside the collar')
      assert.ok(seat.max.z - back.min.z < 0.006, 'the tile should sit just below the collar surface')
      // A bounding box around the lens would fill in the corner cutout.
      const tile = new Box3().setFromObject(emblem, true).expandByScalar(0.001)
      for (let i = 0; i < vertices.count; i += 3) {
        triangle.setFromAttributeAndIndices(vertices, i, i + 1, i + 2)
        triangle.a.applyMatrix4(lens.matrixWorld)
        triangle.b.applyMatrix4(lens.matrixWorld)
        triangle.c.applyMatrix4(lens.matrixWorld)
        assert.ok(!tile.intersectsTriangle(triangle), 'lens must clear the emblem')
      }
    }
    assertDisposes(root, root, {} as Art)
  }
})

test('buildYunTodoStand keeps sparkle beads unbatched so stand stays compact (no giant sphere)', () => {
  const models = new Models()
  const root = new Group()
  const animate = buildYunTodoStand(models, root)
  models.batch(root)

  const sparkles = root.getObjectByName('YunTodoSparkles')
  assert.ok(sparkles instanceof Group, 'expected live YunTodoSparkles group')
  assert.equal(sparkles.children.length, 4)

  const icon = root.getObjectByName('YunTodoGlassIcon')
  assert.ok(icon instanceof Group)
  const bounds = new Box3().setFromObject(root)
  assert.ok(Math.abs(bounds.min.y) < 1e-6)
  const size = bounds.getSize(new Vector3())
  assert.ok(size.x < 1.2, `expected width < 1.2, got ${size.x}`)
  assert.ok(size.y < 1.2, `expected height < 1.2, got ${size.y}`)
  assert.ok(size.z < 0.8, `expected depth < 0.8, got ${size.z}`)

  animate(0.7, 1.2)
  assert.ok(sparkles.children.every(child => child.visible && child.scale.x > 0.001))
  assert.ok(Math.abs(icon.rotation.x) > 0)
  const animatedSize = new Box3().setFromObject(root).getSize(new Vector3())
  assert.ok(animatedSize.x < 1.2, `expected animated width < 1.2, got ${animatedSize.x}`)
  assert.ok(animatedSize.y < 1.2, `expected animated height < 1.2, got ${animatedSize.y}`)
  assert.ok(animatedSize.z < 0.8, `expected animated depth < 0.8, got ${animatedSize.z}`)

  animate(0, 3) // All four strikethroughs fully extended.
  const done = new Box3().setFromObject(root)
  assert.ok(done.min.x >= bounds.min.x && done.max.x <= bounds.max.x)
})

test('trail yunTodo and meadow meadowTodo trigger check effect, egg toast, and reset cleanly', () => {
  const effects: string[] = []
  const game = new Journey(event => effects.push(event))

  game.visit(propsX.yunTodo)
  assert.equal(game.interactable?.id, 'yunTodo')
  assert.equal(game.interact(), 'yunTodo')
  assert.equal(effects.at(-1), 'check')
  assert.match(game.egg?.title ?? '', /云待办/)
  assert.match(game.egg?.href ?? '', /todo\.yunle\.fun/)
  assert.ok(game.pulse('yunTodo', 1.1) > 0)

  enterMeadow(game, meadowTodoSpot.x, meadowTodoSpot.z)
  game.boundaryNotice = 'choice'
  game.boundaryTimer = 3
  assert.equal(game.interactable?.id, 'meadowTodo')
  assert.equal(game.interact(), 'meadowTodo')
  assert.equal(effects.at(-1), 'check')
  assert.equal(game.boundaryNotice, null)
  assert.match(game.egg?.title ?? '', /云待办/)
  assert.match(game.egg?.href ?? '', /todo\.yunle\.fun/)
  assert.ok(game.pulse('meadowTodo', 1.1) > 0)

  game.restart()
  assert.equal(game.pulse('yunTodo', 1.1), 0)
  assert.equal(game.pulse('meadowTodo', 1.1), 0)
})

test('MeadowYunTodo sits outside Worldlines, stays compact, respects reveal visibility, updates, and disposes cleanly', () => {
  const game = new Journey()
  enterMeadow(game, meadowTodoSpot.x, meadowTodoSpot.z)

  const meadow = new Group()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const explore = makeMeadow(new Models(), meadow, art)
  const worldlines = meadow.getObjectByName('Worldlines')
  const stand = meadow.getObjectByName('MeadowYunTodo')
  assert.ok(worldlines instanceof Group)
  assert.ok(stand instanceof Group)
  assert.equal(worldlines.getObjectByName('MeadowYunTodo'), undefined)

  assert.equal(stand.getObjectByName('YunTodoSparkles')?.children.length, 4)
  const icons = stand.getObjectsByProperty('name', 'YunTodoGlassIcon')
  assert.equal(icons.length, 2)
  const charm = icons.find(icon => new Box3().setFromObject(icon).getSize(new Vector3()).y > 0.27)
  assert.ok(charm)
  const standSize = new Box3().setFromObject(stand).getSize(new Vector3())
  assert.ok(standSize.x < 1.5, `expected MeadowYunTodo width < 1.5, got ${standSize.x}`)
  assert.ok(standSize.y < 2.6, `expected MeadowYunTodo height < 2.6, got ${standSize.y}`)
  assert.ok(standSize.z < 1.5, `expected MeadowYunTodo depth < 1.5, got ${standSize.z}`)

  explore(0.5, game, new Vector3(55, 5, 10), 0, false)
  assert.equal(stand.visible, false)

  explore(0.5, game, new Vector3(55, 5, 10), 1, false)
  assert.equal(stand.visible, true)

  game.interact()
  game.time += 0.2
  explore(1.4, game, new Vector3(55, 5, 10), 1, false)
  assert.ok(Math.abs(charm.rotation.x) > 0)
  explore(2.1, game, new Vector3(55, 5, 10), 1, true)
  assert.equal(Math.abs(charm.rotation.x), 0)
  assertDisposes(meadow, stand, art)
})
