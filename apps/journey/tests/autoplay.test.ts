import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Keep simulation tests on the built-in runner.
import { test } from 'node:test'
import { defaultTrailBgmUrl, defaultTurnClimaxUrl, resolveTrailBgmUrl, resolveTurnClimaxStart, resolveTurnClimaxUrl, turnClimaxConfig } from '../src/game/audioConfig'
import { Autoplay } from '../src/game/autoplay'
import { Journey } from '../src/game/journey'
import { aiCouplets, birthIsland, cities, cityIndexAt, floorAt, gradHollow, hospitalLines, interactables, jumps, landmarks, memories, memoryForForm, propsX, resolveEggLinks, seaEdge, seaLevel, seaStart, start, stations, vitalDuration, vitalsEvents, yearbook } from '../src/game/level'
import { resolveEggDisplay, resolveHudReadingState } from '../src/game/screenLayout'

for (const fps of [7, 12, 30, 60, 120]) {
  test(`hands-free playback reaches each scene and the meadow at ${fps} fps`, () => {
    const actions: string[] = []
    const chapters = new Set<number>()
    const forms: string[] = []
    const game = new Journey((event) => {
      if (event === 'jump') {
        const next = game.nextJump
        actions.push(next?.x === gradHollow.right && game.gradAttempts > 0 ? '再来一次' : (next?.action ?? 'ADV.JS'))
      }
      if (event === 'change')
        forms.push(game.form)
      assert.notEqual(event, 'return')
    })
    const guide = new Autoplay(game)
    for (let frame = 0; frame < fps * 168 && !guide.finished; frame++) {
      if (game.phase === 'trail')
        chapters.add(game.chapter)
      game.advance(1 / fps, guide.read(game, true), false, true)
    }
    assert.ok(guide.finished)
    assert.deepEqual([...chapters], memories.map((_, i) => i))
    assert.deepEqual(actions, ['放飞纸飞机', '跃过小坡', '再来一次', 'ADV.JS', '弹出通知', '点亮徽章', '切换深色模式', '翻开博客', '翻开小鸡日记', '点燃火炬', '寄出红包', '走出低谷'])
    assert.deepEqual(forms, ['xiaoyun', 'traveller'])
    assert.equal(game.choice, 'sky')
    assert.equal(game.manualChoice, null)
    assert.equal(game.manualPuppyAdopted, false)
    assert.equal(game.manualHospitalOpened, false)
    assert.equal(game.everBacktracked, false)
    assert.equal(game.pokes.has('hospital'), true)
    assert.equal(game.stayed, true)
    assert.equal(game.puppyAdopted, true)
    assert.equal(game.puppyFollowing, true)
    assert.deepEqual(game.collected, [true, true, true])
    assert.equal(game.phase, 'meadow')
    assert.ok(game.time > 142 && game.time < 165)

    // Petting an already-adopted puppy must not record a manual adoption.
    if (fps === 60) {
      game.visit(propsX.puppy)
      assert.equal(game.interact(), 'puppy')
      assert.equal(game.manualPuppyAdopted, false)
    }
  })
}

test('every uphill step has a story action, and walking alone cannot bypass it', () => {
  const game = new Journey()
  const right = { forward: 0, right: 1, orbit: 0 }
  for (const next of jumps) {
    for (let frame = 0; frame < 60 * 18; frame++) {
      if (!game.fanActive && game.interactable?.id === 'electricFan')
        game.interact()
      game.advance(1 / 60, right)
    }
    assert.equal(game.nextJump, next)
    assert.ok(game.grounded && game.x < next.x && game.x > next.x - 0.24)
    game.jump()
    for (let frame = 0; frame < 48; frame++)
      game.advance(1 / 60, right)
    if (next.x === gradHollow.right) {
      assert.equal(game.gradAttempts, 1)
      for (let frame = 0; frame < 60 && !game.grounded; frame++)
        game.advance(1 / 60, right)
      game.jump()
      for (let frame = 0; frame < 48; frame++)
        game.advance(1 / 60, right)
    }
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
      const expectedJumps = cue.x === gradHollow.right ? 2 : 1
      for (let frame = 0; frame < (expectedJumps === 2 ? 120 : 90); frame++)
        game.advance(1 / 30, idle)
      assert.equal(effects.filter(event => event === 'jump').length, expectedJumps, cue.action)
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
  const initial = game.x
  game.visit(stations.plane)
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
  assert.equal(game.x, initial)
})

test('erhu plays silently, Anywhere Door returns to furthest trail, Rhino-Bird awards +7000, and my-home is walkable', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))

  // Erhu emits audio without any caption/egg toast.
  game.visit(propsX.erhu)
  assert.equal(game.interact(), 'erhu')
  assert.ok(events.includes('erhu'))
  assert.equal(game.egg, undefined)

  // Rhino-Bird awards +7000.
  const currentEgg = () => game.egg
  game.visit(propsX.rhinoBird)
  assert.equal(game.interact(), 'rhinoBird')
  assert.equal(game.prizeAmount, 7000)
  assert.ok(currentEgg()?.title.includes('犀牛鸟'))

  // Anywhere Door teleports from 1997 island back onto safe dry main trail.
  const furthest = game.furthest
  game.visit(propsX.doraemon)
  assert.equal(game.interact(), 'doraemon')
  assert.equal(game.x, furthest)
  assert.equal(game.inSea, false)
  assert.ok(game.grounded)
  assert.ok(events.includes('door'))
  assert.ok(currentEgg()?.title.includes('任意门'))

  // Enter real 2-bedroom apartment, interact, walk cleanly, and exit back to meadow.
  game.toMeadow(false)
  game.x = landmarks[0].x - 3.6
  game.z = landmarks[0].z
  const savedX = game.x
  const savedZ = game.z
  assert.equal(game.enterHome(true), true)
  assert.equal(game.phase, 'home')
  assert.equal(game.y, 0)
  assert.equal(game.interactable?.id, 'exitHome')
  game.x = -0.88
  game.z = -2.45
  assert.equal(game.interactable?.id, 'homeSignature')
  assert.equal(game.interact(), 'homeSignature')
  assert.equal(currentEgg()?.text, '希望能创作出可以成为他人回忆的事物。')
  for (let i = 0; i < 60; i++)
    game.advance(1 / 60, { right: 0, forward: -1, orbit: 0 })
  assert.equal(game.phase, 'home')
  assert.ok(Number.isFinite(game.x) && Number.isFinite(game.z))
  assert.equal(game.exitHome(true), true)
  assert.equal(game.phase, 'meadow')
  assert.equal(game.x, savedX)
  assert.equal(game.z, savedZ)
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

test('the 2015 stay choice can be confirmed, auto-resolves silently when walking past, and resets on restart', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))
  game.visit(stations.decision)
  assert.equal(game.stayed, false)
  game.stay()
  assert.equal(game.stayed, true)
  assert.deepEqual(events, ['discover'])
  game.stay()
  assert.deepEqual(events, ['discover'])

  events.length = 0
  game.restart()
  assert.equal(game.stayed, false)
  game.visit(stations.decision)
  for (let i = 0; i < 120; i++)
    game.advance(1 / 30, { right: 1, forward: 0, orbit: 0 })
  assert.ok(game.x >= stations.hamster)
  assert.equal(game.stayed, true)
  assert.equal(game.prizeTriggered, true)
  assert.deepEqual(events, ['coin'])
})

test('interactables respond to poke, decay smoothly, auto-stay at 2015, and reset on restart', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))
  const current = () => game.interactable
  game.visit(start + 1.0)
  assert.equal(current()?.id, 'town')
  assert.equal(game.interact(), 'town')
  assert.ok(game.pulse('town', 1.1) > 0)

  game.visit(stations.decision + 1.4)
  assert.equal(current()?.id, 'decision')
  assert.equal(current()?.label, '选「留下来」')
  assert.equal(game.interact(), 'decision')
  assert.equal(game.stayed, true)
  assert.equal(current()?.label, '拨亮台灯')
  assert.deepEqual(events, ['poke', 'poke'])
  assert.equal(game.pulse('decision', 1.0), 1)
  game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.ok(game.pulse('decision', 1.0) > 0.85 && game.pulse('decision', 1.0) < 0.95)
  for (let i = 0; i < 12; i++)
    game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.pulse('decision', 1.0), 0)

  game.visit(stations.cooling + 0.52)
  assert.equal(current()?.id, 'electricFan')
  assert.equal(game.fanActive, false)
  assert.equal(game.fanSpeed, 0)
  assert.equal(game.interact(), 'electricFan')
  assert.equal(game.fanActive, true)
  assert.equal(game.fanSpeed, 1)
  assert.equal(game.interact(), 'electricFan')
  assert.equal(game.fanSpeed, 2)
  assert.equal(game.interact(), 'electricFan')
  assert.equal(game.fanSpeed, 3)
  assert.equal(game.interact(), 'electricFan')
  assert.equal(game.fanSpeed, 1)

  // Right-bank Air Conditioner cools 26°C -> 16°C to freeze the river into a walkable ice bridge.
  game.visit(propsX.ac)
  assert.equal(current()?.id, 'fan')
  assert.equal(game.acTemp, 26)
  assert.equal(game.riverFrozen, false)
  assert.equal(game.interact(), 'fan')
  assert.equal(game.acTemp, 16)
  assert.equal(game.riverFrozen, true)
  for (let i = 0; i < 60; i++)
    game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
  assert.ok(game.iceProgress > 0.99)
  // Walking back leftward across the frozen river stays grounded without launching into the air.
  for (let i = 0; i < 120 && game.x > stations.fan + 0.2; i++) {
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
    assert.equal(game.windborne, false)
    assert.equal(game.grounded, true)
  }
  assert.ok(game.x < stations.fan + 1)
  game.visit(propsX.ac)
  assert.equal(game.interact(), 'fan')
  assert.equal(game.acTemp, 26)
  assert.equal(game.riverFrozen, false)

  // First Element PR #9993.
  game.visit(propsX.elementPr)
  assert.equal(current()?.id, 'elementPr')
  assert.equal(game.interact(), 'elementPr')
  assert.match(game.egg?.title ?? '', /#9993/)
  assert.match(game.egg?.href ?? '', /ElemeFE\/element\/pull\/9993/)

  // Little Cloud adoption & human Xiaoyun transform separation.
  assert.equal(game.cloudObtained, false)
  game.visit(propsX.littleCloud)
  assert.equal(current()?.id, 'littleCloud')
  assert.equal(game.interact(), 'littleCloud')
  assert.equal(game.cloudObtained, true)
  assert.equal(game.form, 'traveller')
  assert.match(game.egg?.title ?? '', /云朵吉祥物/)
  assert.notEqual(current()?.id, 'littleCloud')

  game.visit(stations.yun + 3.14)
  assert.equal(current()?.id, 'xiaoyun')
  assert.equal(current()?.label, '变身小云')
  assert.equal(game.interact(), 'xiaoyun')
  assert.equal(game.form, 'xiaoyun')
  assert.equal(current()?.label, '变回云游君')

  assert.equal(game.toggleCloudForm(), true)
  assert.equal(game.form, 'cloud')
  game.transform()
  assert.equal(game.form, 'xiaoyun')
  assert.equal(game.toggleCloudForm(), true)
  assert.equal(game.form, 'cloud')
  game.visit(stations.wechat)
  assert.equal(game.cloudObtained, true)
  assert.equal(game.form, 'cloud')
  assert.equal(game.toggleCloudForm(), false)
  assert.equal(game.form, 'traveller')

  // Hamster poke increments prizeSeq for repeatable arcade +3000 animations.
  const seqBefore = game.prizeSeq
  game.visit(propsX.hamster)
  assert.equal(game.interact(), 'hamster')
  assert.ok(game.prizeSeq > seqBefore && game.prizeTimer > 0)

  game.visit(stations.couplets + 1.35)
  assert.equal(current()?.id, 'couplets')
  assert.equal(game.coupletIndex, 0)
  for (let i = 1; i < aiCouplets.length; i++) {
    assert.equal(game.interact(), 'couplets')
    assert.equal(game.coupletIndex, i)
  }
  assert.equal(game.interact(), 'couplets')
  assert.equal(game.coupletIndex, 0)

  game.visit(stations.hospital + 1.35)
  assert.equal(current()?.id, 'hospital')
  assert.equal(game.interact(), 'hospital')
  assert.ok(game.pulse('hospital', 1.2) > 0)
  assert.deepEqual(game.egg, hospitalLines.traveller)
  game.form = 'xiaoyun'
  assert.deepEqual(game.egg, hospitalLines.xiaoyun)
  game.form = 'cloud'
  assert.deepEqual(game.egg, hospitalLines.cloud)
  game.form = 'traveller'

  for (const [x, id, match, hrefMatch] of [
    [propsX.birth1997, 'birth1997', /1997/, undefined],
    [propsX.csPc, 'csPc', /计算机/, undefined],
    [propsX.fantasyStar, 'fantasyStar', /幻星/, undefined],
    [propsX.adobeDuo, 'adobeDuo', /动画辅修/, undefined],
    [propsX.phpVue, 'phpVue', /PHP & Vue/, undefined],
    [propsX.foxtail, 'foxtail', /狗尾巴草/, undefined],
    [propsX.yunlefun, 'yunlefun', /云乐坊/, /https:\/\/yunle\.fun/],
    [propsX.hotpot, 'hotpot', /吃火锅/, /eat-hot-pot-together/],
    [propsX.sponsors, 'sponsors', /冰镇西瓜/, /sponsors\.yunyoujun\.cn/],
    [propsX.fishing, 'fishing', /give-me-money/, undefined],
    [stations.mirai + 2.38, 'bot', /el-bot/, [/YunYouJun\/mirai-ts/, /YunYouJun\/el-bot/]],
    [propsX.augma, 'augma', /Augma/, /YunYouJun\/augma/],
    [propsX.nnrm, 'nnrm', /nnrm/, /YunYouJun\/nnrm/],
    [propsX.home01, 'home01', /折叠燕子窝/, undefined],
    [propsX.webResume, 'webResume', /Web Resume/, /YunYouJun\/web-resume/],
    [propsX.offerChoice, 'offerChoice', /岔路口/, undefined],
    [stations.dark - 0.55, 'chardust', /char-dust/, undefined],
    [propsX.home02, 'home02', /独立大开间/, undefined],
    [propsX.diyPc, 'diyPc', /自组 PC/, undefined],
    [propsX.pixi, 'pixi', /PixiJS/, undefined],
    [propsX.home03, 'home03', /阴森天鹅堡/, undefined],
    [propsX.spine, 'spine', /Spine/, undefined],
    [propsX.firstFlight, 'firstFlight', /第一次坐飞机/, undefined],
    [propsX.galacean, 'galacean', /Galacean/, undefined],
    [propsX.saier, 'saier', /Saier/, /saier\.yunle\.fun/],
    [propsX.gzCockroach, 'gzCockroach', /广东大蟑螂/, undefined],
    [propsX.wxCheckout, 'wxCheckout', /微信支付收银台/, undefined],
    [propsX.home04, 'home04', /商场藏身处/, undefined],
    [propsX.wxIcons, 'wxIcons', /图标库/, undefined],
    [propsX.wxMockery, 'wxMockery', /Mockery/, undefined],
    [propsX.akui, 'akui', /ak-ui/, undefined],
    [propsX.yunTodo, 'yunTodo', /云待办/, /todo\.yunle\.fun/],
    [propsX.aiCodexClaude, 'aiCodexClaude', /Codex & Claude/, undefined],
    [propsX.aiGemini, 'aiGemini', /Gemini/, undefined],
    [propsX.yunPad, 'yunPad', /云板/, /pad\.yunle\.fun/],
    [propsX.bbq, 'bbq', /老友.*烧烤/, undefined],
  ] as const) {
    game.visit(x)
    assert.equal(current()?.id, id)
    assert.equal(game.interact(), id)
    assert.match(game.egg?.title ?? '', match)
    if (hrefMatch) {
      const hrefs: string[] = resolveEggLinks(game.egg).map(link => link.href)
      const patterns = Array.isArray(hrefMatch) ? hrefMatch : [hrefMatch]
      for (const pattern of patterns)
        assert.ok(hrefs.some(href => pattern.test(href)), `expected ${id} links (${hrefs.join(', ')}) to match ${pattern}`)
    }
  }
  for (let i = 0; i < 55; i++)
    game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.egg, undefined)

  game.visit(propsX.wxXiaowei)
  assert.equal(current()?.id, 'wxXiaowei')
  assert.equal(game.interact(), 'wxXiaowei')
  assert.ok(game.pulse('wxXiaowei', 1) > 0)

  assert.ok(stations.elementPr < propsX.hotpot && propsX.hotpot < propsX.foxtail && propsX.foxtail < stations.launch)
  assert.ok(stations.launch < propsX.yunlefun && propsX.yunlefun < stations.joystick)
  assert.equal(floorAt(propsX.hotpot, 1), 0)
  assert.equal(floorAt(propsX.yunlefun, 1), 0.88)
  const foxtailItem = interactables.find(item => item.id === 'foxtail')!
  const yunlefunItem = interactables.find(item => item.id === 'yunlefun')!
  const joystickItem = interactables.find(item => item.id === 'joystick')!
  assert.ok(yunlefunItem.x - yunlefunItem.radius > foxtailItem.x + foxtailItem.radius)
  assert.ok(joystickItem.x - joystickItem.radius > yunlefunItem.x + yunlefunItem.radius)
  const hotpotGame = new Journey()
  for (const [id, x] of [
    ['elementPr', propsX.elementPr],
    ['elementPr', propsX.elementPr - 0.94],
    ['hotpot', propsX.hotpot],
    ['hotpot', propsX.hotpot - 0.4],
    ['foxtail', propsX.foxtail],
    ['yunlefun', propsX.yunlefun],
  ] as const) {
    hotpotGame.visit(x)
    assert.equal(hotpotGame.interactable?.id, id)
  }
  hotpotGame.visit(propsX.hotpot)
  assert.equal(memories[hotpotGame.chapter].x, stations.elementPr)
  assert.equal(hotpotGame.interact(), 'hotpot')
  assert.deepEqual(resolveEggDisplay(hotpotGame.egg, hotpotGame.eggId), {
    mode: 'card',
    category: 'story',
    stamp: '云游明信片',
  })
  assert.ok(propsX.spine < propsX.firstFlight && propsX.firstFlight < propsX.galacean)
  assert.ok(propsX.couplets < propsX.openArtFork && propsX.openArtFork < propsX.wechatLogo)
  assert.ok(stations.envelope < propsX.gzCockroach && propsX.gzCockroach < propsX.wxCheckout)
  assert.ok(stations.manor < propsX.diyPc && propsX.diyPc < propsX.littleCloud)
  assert.ok(propsX.scooter < propsX.aiCodexClaude && propsX.aiCodexClaude < propsX.puppy)
  assert.ok(stations.fridge <= propsX.aiGemini && propsX.aiGemini < propsX.akui)

  const planeSounds: string[] = []
  const planeGame = new Journey(event => planeSounds.push(event))
  planeGame.visit(propsX.firstFlight)
  assert.equal(planeGame.interact(), 'firstFlight')
  assert.ok(planeSounds.includes('wind'))

  planeGame.visit(propsX.openArtFork)
  assert.notEqual(planeGame.interactable?.id, 'openArtFork')

  const roachSounds: string[] = []
  const roachGame = new Journey(event => roachSounds.push(event))
  roachGame.visit(propsX.gzCockroach)
  assert.equal(roachGame.interactable?.id, 'gzCockroach')
  assert.equal(roachGame.interactable?.label, '拨开看看晃动的前须')
  assert.equal(roachGame.interact(), 'gzCockroach')
  assert.ok(roachSounds.includes('wind'))
  assert.equal(resolveEggDisplay(roachGame.egg, roachGame.eggId)?.mode, 'card')
  assert.equal(roachGame.interactable?.label, '再惊动一下广东大蟑螂')
  roachGame.restart()
  roachGame.visit(propsX.gzCockroach)
  assert.equal(roachGame.interactable?.label, '拨开看看晃动的前须')

  planeGame.visit(propsX.littleCloud)
  assert.equal(planeGame.interactable?.id, 'littleCloud')
  assert.equal(game.egg, undefined)

  game.visit(stations.thesis + 1.55)
  assert.equal(game.gradCapUnlocked, true)
  assert.equal(game.wearingGradCap, false)
  assert.equal(game.interact(), 'thesis')
  assert.equal(game.wearingGradCap, true)
  assert.equal(game.toggleGradCap(), false)

  game.visit(stations.toggle + 1.72)
  assert.equal(game.nightMode, false)
  assert.equal(game.interact(), 'darkMode')
  assert.equal(game.nightMode, true)

  game.visit(stations.kitchen + 0.5)
  assert.equal(current()?.id, 'chick')
  assert.equal(game.interact(), 'chick')
  assert.ok(game.pulse('chick', 1.1) > 0)

  game.phase = 'meadow'
  assert.equal(current(), undefined)

  game.restart()
  assert.equal(game.pulse('chick', 1.1), 0)
  assert.equal(game.pokes.size, 0)
  assert.equal(game.coupletIndex, 0)
  assert.equal(game.fanSpeed, 0)
  assert.equal(game.fanActive, false)
  assert.equal(game.nightMode, false)
  assert.equal(game.wearingGradCap, false)
  assert.equal(game.prizeTriggered, false)
  assert.equal(game.prizeSeq, 0)
  assert.equal(game.cloudObtained, false)
  assert.equal(game.acTemp, 26)
  assert.equal(game.riverFrozen, false)
  assert.equal(game.iceProgress, 0)
  assert.equal(game.egg, undefined)
})

test('turn climax audio resolver handles env, query overrides, offline file mode, and unsafe schemes', () => {
  assert.equal(resolveTurnClimaxUrl('', 'https:'), defaultTurnClimaxUrl)
  assert.equal(resolveTurnClimaxUrl('', 'file:'), undefined)
  assert.equal(resolveTurnClimaxUrl('', 'https:', 'https://cos.yunle.fun/journey/turn-climax.mp3'), 'https://cos.yunle.fun/journey/turn-climax.mp3')
  assert.equal(resolveTurnClimaxUrl('?climaxUrl=https%3A%2F%2Fcdn.example.com%2Fclip.mp3', 'https:', 'https://cos.yunle.fun/journey/turn-climax.mp3'), 'https://cdn.example.com/clip.mp3')
  assert.equal(resolveTurnClimaxUrl('', 'file:', 'https://cos.yunle.fun/journey/turn-climax.mp3'), undefined)
  assert.equal(resolveTurnClimaxUrl('?climaxUrl=https%3A%2F%2Fcdn.example.com%2Fclip.mp3', 'file:', ''), undefined)
  assert.equal(resolveTurnClimaxUrl('?climaxUrl=javascript%3Aalert(1)', 'https:', ''), undefined)
  assert.equal(resolveTurnClimaxUrl('?climaxUrl=data%3Aaudio%2Fmp3%3Bbase64%2CAA==', 'https:', ''), undefined)

  assert.equal(resolveTurnClimaxStart('', undefined), turnClimaxConfig.startSec)
  assert.equal(resolveTurnClimaxStart('', '12.5'), 12.5)
  assert.equal(resolveTurnClimaxStart('?climaxStart=0', '12.5'), 0)
  assert.equal(resolveTurnClimaxStart('?climaxStart=-5', '12.5'), 12.5)
})

test('trail BGM URL resolver handles default path, env, query overrides, offline file mode, and unsafe schemes', () => {
  assert.equal(resolveTrailBgmUrl('', 'https:'), defaultTrailBgmUrl)
  assert.equal(resolveTrailBgmUrl('', 'file:'), undefined)
  assert.equal(resolveTrailBgmUrl('', 'https:', 'https://assets.yunyoujun.cn/journey/audio/trail.mp3'), 'https://assets.yunyoujun.cn/journey/audio/trail.mp3')
  assert.equal(resolveTrailBgmUrl('', 'https:', '/audio/custom.mp3'), '/audio/custom.mp3')
  assert.equal(resolveTrailBgmUrl('', 'https:', '//evil.example.com/a.mp3'), undefined)
  assert.equal(resolveTrailBgmUrl('', 'https:', './audio/../secret.mp3'), undefined)
  assert.equal(resolveTrailBgmUrl('?bgmUrl=https%3A%2F%2Fcdn.example.com%2Ftrail.mp3', 'https:', defaultTrailBgmUrl), 'https://cdn.example.com/trail.mp3')
  assert.equal(resolveTrailBgmUrl('?bgmUrl=javascript%3Aalert(1)', 'https:', defaultTrailBgmUrl), undefined)
  assert.equal(resolveTrailBgmUrl('?bgmUrl=data%3Aaudio%2Fmp3%3Bbase64%2CAA==', 'https:', defaultTrailBgmUrl), undefined)
  assert.equal(resolveTrailBgmUrl('?bgmUrl=.%2Flocal.mp3', 'https:', defaultTrailBgmUrl), undefined)
  assert.equal(resolveTrailBgmUrl('?bgmUrl=https%3A%2F%2Fcdn.example.com%2Ftrail.mp3', 'file:', ''), undefined)
})

test('mini-home dioramas sit on solid platforms without overlapping adjacent interactables', async () => {
  const { floorAt: floor, interactables: list } = await import('../src/game/level')
  const homes = list.filter(item => item.id.startsWith('home0'))
  assert.equal(homes.length, 4)
  for (const home of homes) {
    assert.ok(Number.isFinite(floor(home.x, 1)), `${home.id} must sit on a solid platform`)
    for (const other of list) {
      if (other.id === home.id)
        continue
      assert.ok(
        Math.abs(home.x - other.x) >= Math.min(home.radius, other.radius) + 0.5,
        `${home.id} too close to ${other.id}`,
      )
    }
  }
})

test('mini-home dioramas stay ordered and clear of nearby 3D stage props', async () => {
  const { Box3, Group, Vector3 } = await import('three')
  const { desktopQuality } = await import('../src/world/quality')
  const { Models } = await import('../src/world/models')
  const { makeProjects } = await import('../src/world/projects')
  const { makeWorkshop } = await import('../src/world/workshop')
  const { makeManor } = await import('../src/world/manor')
  const { makeKeepsakes } = await import('../src/world/keepsakes')

  assert.ok(propsX.home01 < propsX.home02 && propsX.home02 < propsX.home03 && propsX.home03 < propsX.home04)

  const root = new Group()
  const m = new Models(desktopQuality)
  const art = new Proxy({}, { get: () => null }) as unknown as Art
  const updProjects = makeProjects(m, root, art)
  const updWorkshop = makeWorkshop(m, root)
  const updManor = makeManor(m, root)
  const updKeepsakes = makeKeepsakes(m, root, art)

  const homes = [
    ['home01', propsX.home01],
    ['home02', propsX.home02],
    ['home03', propsX.home03],
    ['home04', propsX.home04],
  ] as const

  for (const [id, hx] of homes) {
    const game = new Journey()
    game.visit(hx)
    updProjects(game, 1)
    updWorkshop(game)
    updManor(game, 1)
    updKeepsakes(game, 1)
    root.updateMatrixWorld(true)

    const y = floorAt(hx, 1)
    const homeBox = new Box3(new Vector3(hx - 0.5, y, -1.55), new Vector3(hx + 0.5, y + 2.65, -0.75))
    for (const child of root.children) {
      if (!child.visible)
        continue
      const targets = child.children.length > 0 && child.position.lengthSq() === 0 ? child.children : [child]
      for (const target of targets) {
        if (!target.visible)
          continue
        const box = new Box3().setFromObject(target)
        if (box.isEmpty())
          continue
        const centerX = (box.min.x + box.max.x) / 2
        const centerZ = (box.min.z + box.max.z) / 2
        if (Math.abs(centerX - hx) < 0.05 && Math.abs(centerZ - (-1.16)) < 0.15)
          continue
        if (box.max.z >= -1.6 && box.min.z <= 0.2 && box.max.y > homeBox.min.y && box.min.y < homeBox.max.y) {
          assert.equal(
            box.max.x > homeBox.min.x && box.min.x < homeBox.max.x,
            false,
            `${id} at x=${hx} overlaps prop box [${box.min.x.toFixed(2)}, ${box.max.x.toFixed(2)}]`,
          )
        }
      }
    }
  }
})

test('city trajectory tracks coastal town through Shanghai, Beijing, Hangzhou, Guangzhou, and home', () => {
  assert.deepEqual(cities.map(c => c.name), ['海边小镇', '上海', '北京', '杭州', '广州', '小家'])
  assert.equal(cityIndexAt('trail', start), 0)
  assert.equal(cityIndexAt('trail', stations.decision), 1)
  assert.equal(cityIndexAt('trail', stations.graduate), 2)
  assert.equal(cityIndexAt('trail', stations.manor), 3)
  assert.equal(cityIndexAt('trail', stations.wechat), 4)
  assert.equal(cityIndexAt('trail', stations.threshold), 5)
  assert.equal(cityIndexAt('meadow', 69), 5)
})

test('Xiaoyun can walk back to leave notes at the town, hotel night, novel, and thesis without changing the originals', () => {
  const game = new Journey()
  assert.match(memories[game.chapter].text, /海边小镇/)
  assert.match(memories[1].text, /差了两分/)
  game.visit(stations.yun + 1)
  game.transform()
  for (let i = 0; i < 60 * 55 && game.x > stations.hamster + 1; i++) {
    if (game.grounded && game.vx === 0)
      game.jump()
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
  }
  assert.equal(memories[game.chapter].x, stations.hamster)
  assert.match(memoryForForm(game.chapter, game.form === 'xiaoyun').title, /小云的批注/)
  game.transform()
  assert.match(memoryForForm(game.chapter, game.form === 'xiaoyun').text, /仓鼠/)

  game.transform()
  for (const [x, expectedX, noteMatch, originalMatch] of [
    [start, seaStart, /小屋的风/, /海与云/],
    [stations.decision + 0.5, stations.decision, /留下/, /宾馆/],
    [stations.thesis + 0.5, stations.thesis, /非确定无限状态机/, /正向动力学/],
  ] as const) {
    game.visit(x)
    assert.equal(memories[game.chapter].x, expectedX)
    assert.equal(game.form, 'xiaoyun')
    assert.match(memoryForForm(game.chapter, true).title, /小云的批注/)
    assert.match(memoryForForm(game.chapter, true).text, noteMatch)
    assert.match(memoryForForm(game.chapter, false).text, originalMatch)
  }
})

test('walking left off the seaside pier splashes into the sea and returns gently to shore', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))
  for (let i = 0; i < 240 && !game.inSea; i++)
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
  assert.equal(game.inSea, true)
  assert.ok(game.x < seaEdge)
  assert.ok(Math.abs(game.y - seaLevel) < 0.1)
  assert.equal(game.seaFound, true)
  assert.ok(events.includes('splash'))
  assert.ok(!events.includes('return'))

  // Free swimming reaches the drift bottle easter egg left of the pier.
  for (let i = 0; i < 180 && game.x > propsX.seaBottle; i++)
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
  assert.equal(game.inSea, true)
  assert.equal(game.interactable?.id, 'seaBottle')
  assert.equal(game.interact(), 'seaBottle')
  assert.match(game.egg?.title ?? '', /漂流字条/)

  // Swimming back right climbs continuously up the wooden pier ladder with no teleportation.
  let sawClimbing = false
  let prevX = game.x
  let prevY = game.y
  let maxStep = 0
  for (let i = 0; i < 360 && (game.inSea || game.climbing); i++) {
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
    if (game.climbing) {
      sawClimbing = true
      maxStep = Math.max(maxStep, Math.hypot(game.x - prevX, game.y - prevY))
    }
    prevX = game.x
    prevY = game.y
  }
  assert.equal(sawClimbing, true, 'expected continuous ladder climb state')
  assert.ok(maxStep < 0.15, `expected smooth ladder steps, got max jump ${maxStep}`)
  assert.equal(game.inSea, false)
  assert.equal(game.climbing, false)
  assert.ok(game.x > seaEdge)
  assert.equal(game.grounded, true)

  game.restart()
  assert.equal(game.inSea, false)
  assert.equal(game.seaFound, false)
  assert.equal(game.seaNotice, 0)
})

test('swimming west reaches the 1997 birth island, climbs the west ladder, and plays the birth sequence', () => {
  const game = new Journey()
  for (let i = 0; i < 600 && !game.onBirthIsland; i++)
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
  assert.equal(game.onBirthIsland, true)
  assert.ok(game.x <= birthIsland.right)
  assert.equal(game.birthSeen, true)
  assert.equal(game.grounded, true)

  game.visit(propsX.birth1997)
  assert.equal(game.interactable?.id, 'birth1997')
  const prevAnim = game.birthAnimAt
  game.advance(0.5, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.interact(), 'birth1997')
  assert.ok(game.birthAnimAt > prevAnim)
  assert.match(game.egg?.title ?? '', /1997/)

  // Swimming back east reaches the main pier again.
  for (let i = 0; i < 900 && (game.x <= seaEdge || game.climbing); i++)
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
  assert.equal(game.onBirthIsland, false)
  assert.equal(game.inSea, false)
  assert.equal(game.climbing, false)
  assert.ok(game.x > seaEdge)
})

test('the grad-exam hollow playfully bounces the first jump and clears on the second attempt', () => {
  const game = new Journey()
  game.visit(gradHollow.left - 0.15)
  assert.equal(game.gradAttempts, 0)
  for (let i = 0; i < 80 && (game.x < gradHollow.left + 0.15 || !game.grounded); i++)
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
  assert.equal(game.prompt?.action, '跃过小坡')
  game.jump()
  for (let i = 0; i < 90; i++)
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
  assert.equal(game.gradAttempts, 1)
  assert.ok(game.x < gradHollow.right, 'first jump bounces playfully back into hollow')
  assert.equal(game.prompt?.action, '再来一次')
  game.jump()
  for (let i = 0; i < 45; i++)
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
  assert.ok(game.x > gradHollow.right, 'second jump clears onto 2019.04 ledge')
  assert.ok(Math.abs(game.y - 0.88) < 0.05)
})

test('scooter unlocks at 2026.04, toggles mount/dismount, rides faster, and parks safely at sea', () => {
  const events: string[] = []
  const game = new Journey(event => events.push(event))
  assert.equal(game.scooterUnlocked, false)
  assert.equal(game.mount(), false)

  game.visit(stations.scooter)
  assert.equal(game.scooterUnlocked, true)
  assert.equal(game.riding, false)

  // Mount via interact near the parked scooter at propsX.scooter.
  game.visit(propsX.scooter)
  assert.equal(game.interactable?.id, 'scooter')
  assert.equal(game.interact(), 'scooter')
  assert.equal(game.riding, true)
  assert.ok(events.includes('mount'))
  assert.equal(game.interactable?.id === 'scooter', false)

  // Riding on trail moves faster than walking speed (3.55 m/s).
  const rideStart = game.x
  for (let i = 0; i < 60; i++)
    game.advance(1 / 60, { right: 1, forward: 0, orbit: 0 })
  const rideDist = game.x - rideStart
  assert.ok(rideDist > 4.5, `expected faster trail ride, got ${rideDist}`)
  assert.ok(game.scooterDist > 4)

  // Transform keeps riding active.
  game.visit(stations.scooter)
  game.mount(true)
  game.transform()
  assert.equal(game.form, 'xiaoyun')
  assert.equal(game.riding, true)

  // Dismount parks beside current trail position and re-enables E interact.
  assert.equal(game.dismount(), true)
  assert.equal(game.riding, false)
  assert.equal(game.parked.phase, 'trail')
  assert.ok(Math.abs(game.parked.x - game.x) < 0.01)
  assert.equal(game.interactable?.id, 'scooter')

  // Riding across the turn into meadow stays mounted and rides faster there too.
  game.visit(stations.threshold)
  game.mount(true)
  game.depart()
  for (let i = 0; i < 60 * 6; i++)
    game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
  assert.equal(game.phase, 'meadow')
  assert.equal(game.riding, true)
  const meadowStart = game.x
  for (let i = 0; i < 60; i++)
    game.advance(1 / 60, { right: 0, forward: 1, orbit: 0 })
  assert.ok(game.x - meadowStart > 6.8, `expected faster meadow ride, got ${game.x - meadowStart}`)
  assert.equal(game.dismount(), true)
  assert.equal(game.parked.phase, 'meadow')
  assert.ok(Math.hypot(game.parked.x - game.x, game.parked.z - game.z) > 0.5)

  // Splashing into the sea while riding auto-dismounts safely onto the pier.
  game.visit(start)
  game.mount(true)
  for (let i = 0; i < 240 && !game.inSea; i++)
    game.advance(1 / 60, { right: -1, forward: 0, orbit: 0 })
  assert.equal(game.inSea, true)
  assert.equal(game.riding, false)
  assert.equal(game.parked.phase, 'trail')
  assert.ok(game.parked.x > seaEdge)

  assert.equal(game.puppyAdopted, false)
  const puppyCurrent = () => game.interactable
  game.visit(propsX.puppy)
  assert.equal(puppyCurrent()?.id, 'puppy')
  assert.equal(puppyCurrent()?.label, '领养普通小狗')
  assert.equal(game.interact(), 'puppy')
  assert.equal(game.puppyAdopted, true)
  assert.equal(game.puppyFollowing, true)
  assert.equal(puppyCurrent()?.label, '摸摸普通小狗')
  assert.match(game.egg?.title ?? '', /普通小狗/)
  assert.equal(game.togglePuppy(), false)
  assert.equal(game.puppyFollowing, false)
  assert.equal(game.togglePuppy(), true)
  assert.equal(game.puppyFollowing, true)
  game.visit(stations.scooter)
  assert.equal(game.puppyAdopted, true)
  assert.equal(game.puppyFollowing, true)

  game.restart()
  assert.equal(game.puppyAdopted, false)
  assert.equal(game.puppyFollowing, false)
  assert.equal(game.scooterUnlocked, false)
  assert.equal(game.riding, false)
  assert.equal(game.scooterDist, 0)
  assert.equal(game.parked.x, propsX.scooter)
})

test('ephemeral HP/MP vitals trigger at key life stops, fade out cleanly, close fast across chapters, retire at home, and reset', () => {
  const game = new Journey()
  const current = () => game.vital
  assert.equal(current(), null)
  for (const [id, expectedHp, expectedMp, expectedDur] of [
    ['lab', 96, 80, 4.6],
    ['work', 90, 78, 4.6],
    ['ant', 82, 62, 4.6],
    ['wechat', 82, 88, 4.6],
    ['surgery', 32, 80, 5.6],
    ['scooter', 72, 94, 4.6],
  ] as const) {
    const expected = vitalsEvents.find(event => event.id === id)!
    assert.equal(expected.hp, expectedHp)
    assert.equal(expected.mp, expectedMp)
    assert.equal(vitalDuration(expected), expectedDur)
    game.visit(expected.x!)
    assert.equal(current()?.id, id)
    assert.equal(game.vitalTimer, 0)
    // Advance until fade-out completes.
    for (let i = 0; i < Math.ceil((expectedDur + 0.2) * 30); i++)
      game.advance(1 / 30, { right: 0, forward: 0, orbit: 0 })
    assert.equal(current(), null)
  }

  // Leaving a vital chapter quickly closes the previous animation without bleed.
  game.visit(stations.hospital)
  assert.equal(current()?.id, 'surgery')
  game.x = stations.maintain + 0.5
  game.advance(0.05, { right: 0, forward: 0, orbit: 0 })
  assert.ok(current()?.id === 'surgery' && game.vitalTimer >= vitalDuration(current()!) - 0.22)
  for (let i = 0; i < 10; i++)
    game.advance(1 / 30, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current(), null)

  // Revisiting a vital chapter replays its bar until the cottage permanently retires vitals.
  game.x = stations.hospital + 0.2
  game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current()?.id, 'surgery')
  assert.ok(game.vitalTimer < 0.02)

  // Moving directly from hospital into scooter switches immediately to scooter.
  game.visit(stations.hospital)
  game.x = stations.scooter + 0.2
  game.advance(1 / 60, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current()?.id, 'scooter')

  // Visiting the cottage triggers home full-sparkle moment, then permanently retires vitals.
  game.phase = 'meadow'
  const home = landmarks[0]
  game.x = home.x - 4
  game.z = home.z
  game.y = game.floor
  game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current()?.id, 'home')
  const homeDur = vitalDuration(current()!)
  assert.equal(homeDur, 5.6)
  for (let i = 0; i < Math.ceil((homeDur + 0.2) * 30); i++)
    game.advance(1 / 30, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current(), null)
  assert.equal(game.vitalHomeDone, true)
  game.phase = 'trail'
  game.x = stations.hospital
  game.vitalSeen.delete('surgery')
  game.advance(0.1, { right: 0, forward: 0, orbit: 0 })
  assert.equal(current(), null)

  game.restart()
  assert.equal(current(), null)
  assert.equal(game.vitalHomeDone, false)
  assert.equal(game.vitalSeen.size, 0)
})

test('Cook stall and newspaper interactables stay distinct and follow Cook -> newspaper -> thesis', () => {
  const game = new Journey()
  game.visit(stations.cook)
  assert.equal(game.interactable?.id, 'cook')

  game.visit(propsX.newspaper)
  assert.equal(game.interactable?.id, 'newspaper')

  game.visit(propsX.newspaper - 0.8)
  assert.equal(game.interactable?.id, 'newspaper')

  assert.ok(stations.cook < propsX.newspaper)
  assert.ok(propsX.newspaper < stations.thesis)
})

test('autoplay on 390x600 portrait never hides any chapter narrative behind achievement cards', () => {
  const game = new Journey()
  const guide = new Autoplay(game)
  const totalFrames = new Map<number, number>()
  const visibleFrames = new Map<number, number>()
  const fps = 60

  for (let frame = 0; frame < fps * 168 && !guide.finished; frame++) {
    if (game.phase === 'trail') {
      const ch = game.chapter
      totalFrames.set(ch, (totalFrames.get(ch) ?? 0) + 1)
      const display = resolveEggDisplay(game.egg, game.eggId)
      const hud = resolveHudReadingState({
        viewportWidth: 390,
        viewportHeight: 600,
        coarsePointer: true,
        meadow: false,
        inHome: false,
        playback: true,
        showStoryCard: Boolean(game.egg && display?.mode === 'card'),
        storyCategory: display?.category ?? null,
        storyUserMode: 'auto',
        hasMandatoryMemoryControls: memories[ch].x === stations.decision || memories[ch].x === stations.yearbook,
        hasQuickActions: false,
      })
      if (!hud.yieldMemory)
        visibleFrames.set(ch, (visibleFrames.get(ch) ?? 0) + 1)
    }
    game.advance(1 / fps, guide.read(game, true), false, true)
  }

  assert.equal(totalFrames.size, memories.length)
  for (let ch = 0; ch < memories.length; ch++) {
    const total = totalFrames.get(ch) ?? 0
    const visible = visibleFrames.get(ch) ?? 0
    assert.equal(visible, total, `chapter ${ch} (${memories[ch].title}) should remain visible in autoplay (${visible}/${total})`)
  }
})
