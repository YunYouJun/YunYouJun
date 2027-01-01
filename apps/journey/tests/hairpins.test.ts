import type { Hairpin } from '../src/game/hairpins'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Same built-in runner as the journey simulation.
import { test } from 'node:test'
import { Group, Mesh, MeshPhongMaterial, Raycaster, Vector3 } from 'three'
import { Autoplay } from '../src/game/autoplay'
import { choices, pinAt } from '../src/game/hairpins'
import { Journey } from '../src/game/journey'
import { memories, seaStart, stations, yearbook } from '../src/game/level'
import { attachHairpins } from '../src/world/hairpins'

test('the first pin is Element Plus, followed by the respective projects in both directions', () => {
  const stops: [number, Hairpin][] = [
    [stations.advStart, 'adv'],
    [stations.element, 'element'],
    [stations.blog, 'valaxy'],
    [stations.cookStart, 'cook'],
    [stations.thesis, 'adv'],
    [stations.yun, 'cloud'],
    [stations.reading, 'heart'],
    [stations.games, 'star'],
    [stations.wechat, 'letter'],
    [stations.maintain, 'cloud'],
    [stations.hospital, 'heart'],
    [stations.template, 'adv'],
    [stations.release, 'valaxy'],
    [stations.fridge, 'cook'],
    [stations.yearbook, 'plane'],
  ]
  const game = new Journey()
  game.visit(stations.yun)
  game.transform()
  assert.equal(game.pinChoice, 'cloud')
  for (const [x] of stops) {
    game.visit(x)
    assert.equal(game.pin, 'cloud')
    assert.equal(game.form, 'xiaoyun')
  }
  game.pinChoice = 'auto'
  for (const [x, pin] of [...stops, ...stops.reverse()]) {
    game.visit(x)
    assert.equal(game.pin, pin)
    assert.equal(game.form, 'xiaoyun')
  }
  for (const choice of choices) {
    game.pinChoice = choice
    game.visit(stations.blog)
    assert.equal(game.pin, choice === 'auto' ? 'valaxy' : choice)
    game.transform()
    game.transform()
    game.advance(0.1, { right: 1, forward: 0, orbit: 0 })
    assert.equal(game.pinChoice, choice)
  }
  game.restart()
  assert.equal(game.pinChoice, 'cloud')
  assert.equal(game.unlocked, false)
})

test('only one socket attachment is visible and removing it leaves hair untouched', () => {
  const model = new Group()
  const hair = new Group()
  const socket = new Group()
  socket.name = 'clipSocket'
  model.add(socket, hair)
  for (const id of ['Home', 'Original', 'Star']) {
    const piece = new Group()
    piece.name = `Clip_${id}`
    piece.position.set(-0.002, 0.038, 0.032)
    piece.rotation.set(0, -0.54, 0.25)
    piece.scale.setScalar(0.00001)
    socket.add(piece)
  }
  const wear = attachHairpins(model)
  const original = model.getObjectByName('Clip_Original')!
  const seen = new Set<string>()
  for (const id of choices) {
    if (id === 'auto')
      continue
    wear(id)
    model.rotation.y += 0.38
    model.updateMatrixWorld(true)
    const visible = socket.children.filter(piece => piece.visible)
    assert.equal(visible.length, id === 'none' ? 0 : 1)
    for (const piece of visible) {
      assert.ok(piece.matrixWorld.equals(original.matrixWorld))
      assert.deepEqual(piece.scale, new Vector3(1, 1, 1))
      if (['element', 'adv', 'valaxy', 'cook', 'plane'].includes(id)) {
        assert.equal(piece.children.length, 1)
        const [mark] = piece.children
        assert.ok(mark instanceof Mesh && mark.material instanceof MeshPhongMaterial)
        mark.geometry.computeBoundingBox()
        const size = mark.geometry.boundingBox.getSize(new Vector3())
        assert.ok(size.z > 0.012 && size.z < size.x / 3)
        if (id === 'plane') {
          const { position, normal, color } = mark.geometry.attributes
          assert.ok(mark.material.vertexColors)
          for (const attribute of [position, normal, color]) {
            assert.equal(attribute.count, position.count)
            assert.ok(attribute.array.every(Number.isFinite))
          }

          // Probe the interiors of both wings and the recessed centre fold.
          function surfaceAt(x: number, y: number) {
            const origin = piece.localToWorld(new Vector3(x, y, 0.1))
            const direction = new Vector3(0, 0, -1).transformDirection(piece.matrixWorld)
            const [hit] = new Raycaster(origin, direction).intersectObject(mark)
            assert.ok(hit?.face)
            return { z: piece.worldToLocal(hit.point).z, normal: hit.face.normal }
          }
          const upper = surfaceAt(-0.022, 0.013)
          const lower = surfaceAt(0.009, -0.013)
          const fold = surfaceAt(0, 0)
          assert.ok(upper.z > fold.z && lower.z > fold.z)
          assert.ok(upper.normal.dot(lower.normal) < 0.98)
        }
        if (id === 'element' || id === 'adv') {
          const ray = new Raycaster()
          ray.ray.origin.set(-0.034, 0.013, 0.1).applyMatrix4(piece.matrixWorld)
          ray.ray.direction.set(0, 0, -1).transformDirection(piece.matrixWorld)
          assert.equal(ray.intersectObject(mark).length, 0, 'the logo must remain open to the hair')
          ray.ray.origin.set(-0.02, id === 'adv' ? 0.043 : 0.04, 0.1).applyMatrix4(piece.matrixWorld)
          assert.ok(ray.intersectObject(mark).length > 0, 'the raised rim must be solid')
        }
      }
      seen.add(piece.name)
    }
    assert.equal(hair.visible, true)
    assert.equal(original.visible, false)
  }
  assert.equal(seen.size, choices.length - 2)
})

test('hands-free playback keeps the cloud hairpin by default and showcases project pins in auto mode', () => {
  const defaultGame = new Journey()
  const defaultGuide = new Autoplay(defaultGame)
  const defaultSequence = new Set<Hairpin>()
  for (let i = 0; i < 1500 && !defaultGuide.finished; i++) {
    defaultGame.advance(0.1, defaultGuide.read(defaultGame, true))
    if (defaultGame.form === 'xiaoyun') {
      defaultSequence.add(defaultGame.pin)
      assert.equal(defaultGame.pin, 'cloud')
    }
  }
  assert.deepEqual([...defaultSequence], ['cloud'])
  assert.equal(defaultGame.form, 'traveller')

  const game = new Journey()
  game.pinChoice = 'auto'
  const guide = new Autoplay(game)
  const sequence = new Set<Hairpin>()
  for (let i = 0; i < 1500 && !guide.finished; i++) {
    game.advance(0.1, guide.read(game, true))
    if (game.form === 'xiaoyun') {
      sequence.add(game.pin)
      assert.equal(game.pin, pinAt(game.x))
    }
  }
  assert.deepEqual([...sequence], ['cloud', 'heart', 'star', 'letter', 'adv', 'valaxy', 'cook', 'plane'])
  assert.equal(game.form, 'traveller')
})

test('the route, credited dates and 2026 milestones stay in chronological order', () => {
  let previous = -Infinity
  let date = 0
  for (const { x, title } of memories) {
    assert.ok(previous < x)
    previous = x
    const mark = /^(\d{4})(?:\.(\d{2}))?(?:\.(\d{2}))?/.exec(title)
    if (!mark) {
      assert.ok(x === seaStart || x === stations.reading)
      continue
    }
    const current = Number(mark[1] + (mark[2] ?? '01') + (mark[3] ?? '01'))
    assert.ok(current >= date, title)
    date = current
  }
  for (const [x, title] of [
    [stations.exam, '2014'],
    [stations.launch, '2019.04'],
    [stations.cooling, '2019.08'],
    [stations.advStart, '2020.10'],
    [stations.element, '2021.02'],
    [stations.forest, '2021.07'],
    [stations.starters, '2021.07–10'],
    [stations.dark, '2022.02'],
    [stations.blog, '2022.03'],
    [stations.cookStart, '2022.04'],
    [stations.thesis, '2022.06'],
    [stations.manor, '2022.07'],
    [stations.yun, '2023.03.23'],
    [stations.couplets, '2024.02'],
    [stations.hospital, '2025.11'],
    [stations.scooter, '2026.04'],
  ] as const)
    assert.ok(memories.find(m => m.x === x)?.title.startsWith(title), title)
  const months = yearbook.map(e => e.month)
  assert.deepEqual(months, [...months].sort())
  assert.ok(yearbook.every(entry => entry.x < stations.maintain))
})
