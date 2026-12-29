import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Keep simulation tests on the built-in runner.
import { test } from 'node:test'
import { Autoplay } from '../src/game/autoplay'
import { Journey } from '../src/game/journey'
import { jumps, memories, stations, yearbook } from '../src/game/level'

for (const fps of [7, 12, 30, 60, 120]) {
  test(`hands-free playback reaches each scene and the meadow at ${fps} fps`, () => {
    const actions: string[] = []
    const chapters = new Set<number>()
    const forms: string[] = []
    const game = new Journey((event) => {
      if (event === 'jump')
        actions.push(game.nextJump?.action ?? 'ADV.JS')
      if (event === 'change')
        forms.push(game.form)
      assert.notEqual(event, 'return')
    })
    const guide = new Autoplay(game)
    for (let frame = 0; frame < fps * 150 && !guide.finished; frame++) {
      if (game.phase === 'trail')
        chapters.add(game.chapter)
      game.advance(1 / fps, guide.read(game, true))
    }
    assert.ok(guide.finished)
    assert.deepEqual([...chapters], memories.map((_, i) => i))
    assert.deepEqual(actions, ['放飞纸飞机', 'ADV.JS', '弹出通知', '点亮徽章', '切换深色模式', '翻开博客', '翻开小鸡日记', '点燃火炬', '寄出红包'])
    assert.deepEqual(forms, ['xiaoyun', 'traveller'])
    assert.equal(game.choice, 'sky')
    assert.deepEqual(game.collected, [true, true, true])
    assert.equal(game.phase, 'meadow')
    assert.ok(game.time > 117 && game.time < 143)
  })
}

test('every uphill step has a story action, and walking alone cannot bypass it', () => {
  const game = new Journey()
  const right = { forward: 0, right: 1, orbit: 0 }
  for (const next of jumps) {
    for (let frame = 0; frame < 60 * 18; frame++)
      game.advance(1 / 60, right)
    assert.equal(game.nextJump, next)
    assert.ok(game.grounded && game.x < next.x && game.x > next.x - 0.24)
    game.jump()
    for (let frame = 0; frame < 48; frame++)
      game.advance(1 / 60, right)
    assert.ok(game.furthest > next.x)
  }
  assert.equal(game.choice, 'path')
})

test('one tap on a story prompt lands on the far side, without holding a direction', () => {
  const idle = { forward: 0, right: 0, orbit: 0 }
  for (const cue of [...jumps, { from: stations.advStart, x: stations.adv, action: '选择天空' }]) {
    for (const x of [cue.from, cue.x - 0.2]) {
      const effects: string[] = []
      const game = new Journey(event => effects.push(event))
      game.visit(x)
      assert.equal(game.prompt?.action, cue.action)
      game.pressJump()
      for (let frame = 0; frame < 90; frame++)
        game.advance(1 / 30, idle)
      assert.equal(effects.filter(event => event === 'jump').length, 1, cue.action)
      assert.ok(game.x > cue.x + 1 && game.x < cue.x + 2.15, cue.action)
      assert.ok(game.grounded && !game.recovering && game.vx === 0)
      if (cue.x === stations.adv)
        assert.equal(game.choice, 'sky')
    }
  }
})

test('a left input cancels the run-up, and a restart clears it', () => {
  const game = new Journey()
  const left = { right: -1, forward: 0, orbit: 0 }
  const idle = { ...left, right: 0 }
  const x = game.x
  game.pressJump()
  game.advance(0.09, idle)
  assert.ok(game.x > x)
  game.advance(0.15, left)
  for (let frame = 0; frame < 20; frame++)
    game.advance(0.1, idle)
  assert.equal(game.vx, 0)
  assert.ok(game.x < x + 0.3)
  game.visit(stations.blog)
  game.pressJump()
  game.restart()
  game.advance(0.15, idle)
  assert.equal(game.x, x)
})

test('watching can start mid-jump and after a yearbook visit, even without Xiaoyun', () => {
  for (const x of [stations.launch - 1.6, stations.badge - 0.8, ...yearbook.map(item => item.x)]) {
    const game = new Journey()
    game.visit(x)
    game.jump()
    game.advance(0.12, { right: 1, forward: 0, orbit: 0 })
    const guide = new Autoplay(game)
    for (let frame = 0; frame < 5000 && !guide.finished; frame++) {
      game.advance([0.016, 0.045, 0.08][frame % 3], guide.read(game, false), true)
      assert.equal(game.form, 'traveller')
    }
    assert.equal(game.phase, 'meadow')
    assert.ok(guide.finished)
    assert.ok(game.collected.every((earned, i) => !earned || i !== 0 || x < stations.joystick))
  }
})
