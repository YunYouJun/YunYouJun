import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { Group, Mesh, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { fieldStart, meadowTodoSpot, propsX, stations, viewDirection } from '../src/game/level'
import {
  bucket100Items,
  countChecked,
  defaultCheckedIds,
  filterTodoItems,
  hasCustomToggles,
  ideas108Items,
  isRealDoneId,
  loadCheckedIds,
  nextUncheckedItem,
  saveCheckedIds,
  YUN_TODO_STORAGE_KEY,
  yunTodoLists,
} from '../src/game/yuntodo'
import { disposeWorld } from '../src/world/art'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'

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

test('yuntodo datasets preserve counts, uniqueness, pre-completed items, and public safety', () => {
  assert.equal(yunTodoLists.length, 2)
  assert.equal(bucket100Items.length, 32)
  assert.equal(bucket100Items.at(-1)?.num, 100)
  assert.equal(bucket100Items.filter(item => item.done).length, 2)

  assert.equal(ideas108Items.length, 108)
  assert.equal(ideas108Items.filter(item => item.done).length, 3)

  const allItems = [...bucket100Items, ...ideas108Items]
  const idSet = new Set(allItems.map(item => item.id))
  assert.equal(idSet.size, allItems.length)

  const blocked = ['pan.quark.cn', 'qwert', 'pornhub', '泡泡浴', '催眠']
  for (const item of allItems) {
    const haystack = `${item.title} ${item.href ?? ''}`.toLowerCase()
    for (const word of blocked)
      assert.equal(haystack.includes(word), false, `unexpected term "${word}" in ${item.id}`)
  }
})

test('yuntodo pure helpers handle persistence, filtering, counts, and reset detection', () => {
  const defaults = defaultCheckedIds()
  assert.equal(defaults.size, 5)
  assert.equal(hasCustomToggles(defaults), false)
  assert.equal(isRealDoneId('b-19'), true)
  assert.equal(isRealDoneId('b-01'), false)
  assert.equal(countChecked(bucket100Items, defaults), 2)
  assert.equal(countChecked(ideas108Items, defaults), 3)

  // Missing or corrupt storage falls back cleanly to real defaults.
  assert.deepEqual(loadCheckedIds(undefined), defaults)
  assert.deepEqual(loadCheckedIds({ getItem: () => null }), defaults)
  assert.deepEqual(loadCheckedIds({ getItem: () => '{bad json' }), defaults)
  assert.deepEqual(loadCheckedIds({ getItem: () => JSON.stringify({ not: 'array' }) }), defaults)

  // Unknown IDs are stripped while valid IDs persist.
  const store = new Map<string, string>()
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
  }
  const custom = new Set(defaults)
  custom.add('b-01')
  custom.add('i-004')
  assert.equal(hasCustomToggles(custom), true)
  saveCheckedIds(custom, storage)
  assert.ok(store.has(YUN_TODO_STORAGE_KEY))

  store.set(YUN_TODO_STORAGE_KEY, JSON.stringify([...custom, 'bogus-id', 42]))
  const loaded = loadCheckedIds(storage)
  assert.equal(loaded.has('b-01'), true)
  assert.equal(loaded.has('i-004'), true)
  assert.equal(loaded.has('bogus-id'), false)
  assert.equal(loaded.size, custom.size)

  // Filtering by status and search query (title + number).
  assert.equal(filterTodoItems(bucket100Items, defaults, 'done', '').length, 2)
  assert.equal(filterTodoItems(bucket100Items, defaults, 'todo', '').length, 30)
  assert.equal(filterTodoItems(ideas108Items, defaults, 'all', '哆啦').length, 3)
  assert.equal(filterTodoItems(bucket100Items, defaults, 'all', '100')[0]?.id, 'b-100')
  assert.equal(nextUncheckedItem(bucket100Items, defaults)?.id, 'b-01')
  assert.equal(nextUncheckedItem(ideas108Items, defaults)?.id, 'i-004')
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

test('MeadowYunTodo sits outside Worldlines, respects reveal visibility, updates, and disposes cleanly', () => {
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

  explore(0.5, game, new Vector3(55, 5, 10), 0, false)
  assert.equal(stand.visible, false)

  explore(0.5, game, new Vector3(55, 5, 10), 1, false)
  assert.equal(stand.visible, true)

  game.interact()
  game.time += 0.2
  explore(1.4, game, new Vector3(55, 5, 10), 1, false)
  explore(2.1, game, new Vector3(55, 5, 10), 1, true)

  const disposed = new Set<object>()
  stand.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.addEventListener('dispose', () => disposed.add(child.geometry))
      for (const mat of [child.material].flat())
        mat.addEventListener('dispose', () => disposed.add(mat))
    }
  })
  assert.equal(disposed.size, 0)
  disposeWorld(meadow, art)
  assert.ok(disposed.size > 0)
})
