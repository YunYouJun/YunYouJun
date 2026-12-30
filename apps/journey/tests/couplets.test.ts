import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the journey tests.
import { test } from 'node:test'
import { Group } from 'three'
import { aiCouplets } from '../src/game/copy'
import { Journey } from '../src/game/journey'
import { storyStops } from '../src/game/level'
import { Models } from '../src/world/models'
import { coupletSet } from '../src/world/parts'

function luminance(hex: string) {
  const value = hex.replace('#', '')
  const channels = [0, 2, 4].map((offset) => {
    const c = Number.parseInt(value.slice(offset, offset + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrast(a: string, b: string) {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

test('aiCouplets covers YunYouJun projects with valid metre and accessible project colors', () => {
  assert.ok(aiCouplets.length >= 12)
  const ids = new Set<string>()
  const inks = new Set<string>()
  const hex = /^#[0-9a-f]{6}$/i

  for (const entry of aiCouplets) {
    assert.equal(ids.has(entry.id), false, `duplicate id: ${entry.id}`)
    ids.add(entry.id)
    inks.add(entry.ink.toLowerCase())
    assert.ok(entry.project.trim().length > 0)
    assert.equal([...entry.banner].length, 4, entry.id)
    assert.equal([...entry.upper].length, 7, entry.id)
    assert.equal([...entry.lower].length, 7, entry.id)
    for (const color of [entry.ink, entry.accent, entry.paper, entry.paperDeep, entry.spark])
      assert.match(color, hex, `${entry.id}: ${color}`)
    assert.ok(contrast(entry.ink, entry.paper) >= 4.5, `${entry.id} ink/paper contrast`)
    assert.ok(contrast(entry.ink, entry.paperDeep) >= 4.5, `${entry.id} ink/paperDeep contrast`)
  }
  assert.ok(inks.size >= 10, `expected diverse ink colors, got ${inks.size}`)
})

test('coupletSet cycles every project entry, updates metadata, rotates diamond, and supports festive mode', () => {
  const root = new Group()
  const update = coupletSet(new Models(), root, { interactive: true })
  const diamond = root.getObjectByName('couplet-diamond') as Group | undefined
  assert.ok(diamond instanceof Group)
  assert.equal(root.userData.coupletId, aiCouplets[0].id)
  assert.equal(root.userData.coupletInk, aiCouplets[0].ink)

  for (let i = 1; i < aiCouplets.length; i++) {
    update(i, 1, false)
    assert.equal(root.userData.coupletId, aiCouplets[i].id)
    assert.equal(root.userData.coupletInk, aiCouplets[i].ink)
    update(i, 0, true)
    assert.ok(Math.abs(diamond.rotation.z - i * Math.PI) < 1e-6)
  }

  update(0, 0, true)
  assert.equal(root.userData.coupletId, aiCouplets[0].id)
  assert.equal(root.userData.coupletInk, aiCouplets[0].ink)
  assert.equal(diamond.rotation.z, 0)

  const festiveRoot = new Group()
  const festiveUpdate = coupletSet(new Models(), festiveRoot, { style: 'festive' })
  festiveUpdate(3, 1, true)
  assert.equal(festiveRoot.userData.coupletId, aiCouplets[0].id)
})

test('game.cycleCouplet advances through all entries, pokes the stand, and wraps around', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))
  game.time = 2

  for (let i = 1; i < aiCouplets.length; i++) {
    assert.equal(game.cycleCouplet(), i)
    assert.equal(game.coupletIndex, i)
    assert.equal(game.pokes.get('couplets'), 2)
  }
  assert.equal(game.cycleCouplet(), 0)
  assert.equal(game.coupletIndex, 0)
  assert.equal(game.eggId, 'couplets')
  assert.equal(game.egg?.couplet?.id, aiCouplets[0].id)
  assert.equal(events.filter(event => event === 'poke').length, aiCouplets.length)
})

test('couplets interactable triggers left of the gate and shows an ephemeral themed toast', () => {
  const game = new Journey()
  game.visit(storyStops.couplets)
  assert.equal(game.interactable?.id, 'couplets')
  assert.equal(game.interactable?.label, '换一副 AI 春联')

  assert.equal(game.interact(), 'couplets')
  assert.equal(game.coupletIndex, 1)
  assert.equal(game.eggId, 'couplets')
  const firstEgg = game.egg
  assert.equal(game.egg, firstEgg)
  assert.equal(firstEgg?.couplet?.id, aiCouplets[1].id)
  assert.ok(firstEgg?.title.includes(aiCouplets[1].project))
  assert.ok(firstEgg?.text.includes(aiCouplets[1].upper))
  assert.equal(game.interactable?.label, `换一副 AI 春联（2/${aiCouplets.length}）`)

  for (let i = 0; i < 45; i++)
    game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.eggId, null)
  assert.equal(game.egg, undefined)
})
