import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { aiCouplets, easterEggs, githubAchievements } from '../src/game/copy'
import { Journey } from '../src/game/journey'
import { fieldStart, homeInteractSpots, interactables, landmarks, meadowTodoSpot, propsX, stations } from '../src/game/level'
import {
  formatStoryCardTitle,
  heroHeadWorldAnchor,
  interactableWorldAnchor,
  layoutScreenPrompts,
  layoutWishRibbon,
  projectWorldToScreen,
  resolveEggDisplay,
  resolveHudReadingState,
} from '../src/world/anchors'
import { projectCamera } from '../src/world/camera'

function isFiniteVec(v: Vector3) {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
}

test('interactableWorldAnchor returns finite coordinates for trail, meadow, home, and dynamic props', () => {
  const game = new Journey()
  const out = new Vector3()

  // All trail interactables.
  for (const item of interactables) {
    game.visit(item.x)
    interactableWorldAnchor(game, item.id, out)
    assert.ok(isFiniteVec(out), `expected finite anchor for trail prop ${item.id}`)
  }

  // Dynamic scooter & puppy following coordinates.
  game.parked = { phase: 'trail', x: 33.2, y: 0.36, z: -0.52, facing: 1.1 }
  interactableWorldAnchor(game, 'scooter', out)
  assert.ok(Math.abs(out.x - 33.2) < 1e-6)
  assert.ok(Math.abs(out.y - (0.36 + 1.38)) < 1e-6)

  game.x = 39.5
  game.y = 0.36
  game.z = 0
  game.puppyAdopted = true
  game.puppyFollowing = true
  interactableWorldAnchor(game, 'puppy', out)
  assert.ok(Math.abs(out.x - 39.5) < 1e-6)
  assert.ok(out.y > game.y + 1)

  // Meadow interactables.
  game.toMeadow(true)
  game.x = fieldStart
  game.z = 0
  for (const id of ['enterHome', 'divergenceMeter', 'meadowTodo'] as const) {
    interactableWorldAnchor(game, id, out)
    assert.ok(isFiniteVec(out), `expected finite anchor for meadow prop ${id}`)
  }
  interactableWorldAnchor(game, 'enterHome', out)
  assert.ok(Math.hypot(out.x - landmarks[0].x, out.z - landmarks[0].z) < 2.2)
  interactableWorldAnchor(game, 'meadowTodo', out)
  assert.ok(Math.abs(out.x - meadowTodoSpot.x) < 1e-6)
  assert.ok(Math.abs(out.z - meadowTodoSpot.z) < 1e-6)

  // Home interior interactables.
  game.enterHome(true)
  for (const spot of homeInteractSpots) {
    interactableWorldAnchor(game, spot.id, out)
    assert.ok(isFiniteVec(out), `expected finite anchor for home prop ${spot.id}`)
  }
})

test('heroHeadWorldAnchor tracks forms, riding, and sea swimming', () => {
  const game = new Journey()
  const out = new Vector3()
  game.x = 12
  game.y = 1.0
  game.z = 0.2

  game.form = 'traveller'
  const travellerY = heroHeadWorldAnchor(game, out).y
  game.form = 'xiaoyun'
  const yunY = heroHeadWorldAnchor(game, out).y
  game.form = 'cloud'
  const cloudY = heroHeadWorldAnchor(game, out).y
  assert.ok(cloudY < travellerY)
  assert.ok(yunY > travellerY)

  game.form = 'traveller'
  game.riding = true
  const ridingY = heroHeadWorldAnchor(game, out).y
  assert.ok(ridingY > travellerY)

  game.riding = false
  game.inSea = true
  const seaY = heroHeadWorldAnchor(game, out).y
  assert.ok(seaY < travellerY)
})

test('projectWorldToScreen handles parallel, perspective, and behind-camera points', () => {
  const cam = new PerspectiveCamera(44, 16 / 9, 0.05, 175)
  cam.position.set(0, 2, 10)
  cam.lookAt(0, 2, 0)
  cam.updateMatrixWorld()

  const anchor = { x: 0, y: 0, visible: false }

  // Parallel projection (blend = 0)
  projectCamera(cam, 16 / 9, 8, 10, 0)
  projectWorldToScreen(new Vector3(0, 2, 0), cam, 1280, 720, anchor)
  assert.equal(anchor.visible, true)
  assert.ok(Math.abs(anchor.x - 640) < 0.5)
  assert.ok(Math.abs(anchor.y - 360) < 0.5)

  // Perspective projection (blend = 1)
  projectCamera(cam, 16 / 9, 8, 10, 1)
  projectWorldToScreen(new Vector3(0, 2, 0), cam, 1280, 720, anchor)
  assert.equal(anchor.visible, true)
  assert.ok(Math.abs(anchor.x - 640) < 0.5)
  assert.ok(Math.abs(anchor.y - 360) < 0.5)

  // Behind camera must be invisible.
  projectWorldToScreen(new Vector3(0, 2, 15), cam, 1280, 720, anchor)
  assert.equal(anchor.visible, false)
})

test('layoutScreenPrompts clamps safely, falls back to hero, and separates nearby bubble from prompt', () => {
  // Off-screen interact anchor falls back to hero when interact is invisible.
  const fallback = layoutScreenPrompts(
    {
      interact: { x: 200, y: 200, visible: false },
      hero: { x: 640, y: 400, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: false, compact: false },
  )
  assert.equal(fallback.interactX, 640)
  assert.equal(fallback.interactY, 400)

  // Clamping at extreme edges.
  const clamped = layoutScreenPrompts(
    {
      interact: { x: -50, y: 10, visible: true },
      hero: { x: 2000, y: 1000, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: true, compact: false },
  )
  assert.ok(clamped.interactX >= 112)
  assert.ok(clamped.interactY >= 96)
  assert.ok(clamped.heroX <= 1280 - 155)
  assert.ok(clamped.heroY <= 720 - 96)

  // Anti-overlap lifts speech cloud above nearby [E] button.
  const separated = layoutScreenPrompts(
    {
      interact: { x: 640, y: 420, visible: true },
      hero: { x: 650, y: 400, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: true, compact: false },
  )
  assert.ok(separated.heroY <= separated.interactY - 60)

  // Hero face clearance lifts [E] prompt above the hero's head when prop overlaps the face.
  const faceClear = layoutScreenPrompts(
    {
      interact: { x: 640, y: 440, visible: true },
      hero: { x: 648, y: 380, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: false, compact: false },
  )
  assert.ok(faceClear.interactY < 380 - 12, `expected lifted interactY < 368, got ${faceClear.interactY}`)

  // When horizontally clear of the hero, [E] stays anchored directly over the prop.
  const sideClear = layoutScreenPrompts(
    {
      interact: { x: 820, y: 440, visible: true },
      hero: { x: 648, y: 380, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: false, compact: false },
  )
  assert.equal(sideClear.interactY, 440)

  // Wish ribbon clamps projected positions and falls back to sky arc when off-screen.
  const wishLive = layoutWishRibbon({ x: 10, y: 20, visible: true }, 1280, 720, 0.5)
  assert.ok(wishLive.x >= 150)
  assert.ok(wishLive.y >= 100)
  const wishArcStart = layoutWishRibbon({ x: 0, y: 0, visible: false }, 1280, 720, 0)
  const wishArcEnd = layoutWishRibbon({ x: 0, y: 0, visible: false }, 1280, 720, 1)
  assert.ok(wishArcEnd.x > wishArcStart.x)

  // Avoid top-left chapter card: shift vertically when room exists below card.
  const shiftDown = layoutScreenPrompts(
    {
      interact: { x: 820, y: 520, visible: true },
      hero: { x: 380, y: 260, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    {
      hasInteract: true,
      hasBubble: true,
      compact: false,
      avoidRect: { right: 520, bottom: 230 },
      bubbleSize: { width: 320, height: 100 },
    },
  )
  assert.ok(shiftDown.heroY >= 230 + 12 + 100)
  assert.equal(shiftDown.bubbleDetached, false)

  // Avoid top-left chapter card: detach right when [E] prompt constrains vertical space (ak-ui 1280x720).
  const shiftRight = layoutScreenPrompts(
    {
      interact: { x: 400, y: 330, visible: true },
      hero: { x: 380, y: 360, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    {
      hasInteract: true,
      hasBubble: true,
      compact: false,
      avoidRect: { right: 520, bottom: 250 },
      bubbleSize: { width: 320, height: 100 },
    },
  )
  assert.ok(shiftRight.heroX - 160 >= 520 + 12)
  assert.equal(shiftRight.bubbleDetached, true)

  // Already clear of avoidRect: leave bubble anchored untouched relative to no avoidRect.
  const baseNoAvoid = layoutScreenPrompts(
    {
      interact: { x: 920, y: 420, visible: true },
      hero: { x: 900, y: 380, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    { hasInteract: true, hasBubble: true, compact: false },
  )
  const clearCard = layoutScreenPrompts(
    {
      interact: { x: 920, y: 420, visible: true },
      hero: { x: 900, y: 380, visible: true },
      wish: { x: 0, y: 0, visible: false },
      width: 1280,
      height: 720,
    },
    {
      hasInteract: true,
      hasBubble: true,
      compact: false,
      avoidRect: { right: 520, bottom: 250 },
      bubbleSize: { width: 320, height: 100 },
    },
  )
  assert.equal(clearCard.heroX, baseNoAvoid.heroX)
  assert.equal(clearCard.heroY, baseNoAvoid.heroY)
  assert.equal(clearCard.bubbleDetached, false)
})

test('resolveEggDisplay routes short quips to bubble and links, couplets, achievements, divergence, and long text to card', () => {
  assert.equal(resolveEggDisplay(undefined, null), null)

  // Short non-link quip -> hero speech cloud bubble.
  assert.deepEqual(
    resolveEggDisplay(easterEggs.clash, 'clash'),
    { mode: 'bubble', category: 'story', stamp: '' },
  )

  // External link -> postcard.
  assert.deepEqual(
    resolveEggDisplay(easterEggs.yunTodo, 'yunTodo'),
    { mode: 'card', category: 'story', stamp: '云游明信片' },
  )

  // Multi-link array -> postcard.
  assert.deepEqual(
    resolveEggDisplay(easterEggs.bot, 'bot'),
    { mode: 'card', category: 'story', stamp: '云游明信片' },
  )

  // Long non-link copy -> story note card.
  assert.ok([...easterEggs.birth1997!.text].length > 46)
  assert.deepEqual(
    resolveEggDisplay(easterEggs.birth1997, 'birth1997'),
    { mode: 'card', category: 'story', stamp: '旅途手记' },
  )

  // AI couplets -> couplet card.
  assert.deepEqual(
    resolveEggDisplay({ title: '云游记', text: '上联 · 下联', couplet: aiCouplets[0] }, 'couplets'),
    { mode: 'card', category: 'couplet', stamp: 'AI 春联' },
  )

  // GitHub achievements -> achievement card.
  assert.deepEqual(
    resolveEggDisplay(githubAchievements.arctic, 'arctic'),
    { mode: 'card', category: 'achievement', stamp: 'GitHub 成就' },
  )

  // Divergence meter -> divergence card.
  assert.deepEqual(
    resolveEggDisplay({ title: '1.048596%', text: '世界线收束' }, 'divergenceMeter'),
    { mode: 'card', category: 'divergence', stamp: '世界线观测' },
  )

  // Ensure propsX and stations imports remain sanity-checked via a live station lookup.
  const game = new Journey()
  game.visit(stations.yun)
  assert.ok(propsX.yunTodo > stations.yearbook)
})

test('formatStoryCardTitle strips only an exact leading stamp prefix', () => {
  assert.equal(formatStoryCardTitle('GitHub 成就 · Arctic Code Vault', 'GitHub 成就'), 'Arctic Code Vault')
  assert.equal(formatStoryCardTitle('GitHub 成就 · Pull Shark ×4', 'GitHub 成就'), 'Pull Shark ×4')
  assert.equal(formatStoryCardTitle('云之彼端 · 1.048596%', '世界线观测'), '云之彼端 · 1.048596%')
  assert.equal(formatStoryCardTitle('AI 春联 · 甲 · 乙', 'AI 春联'), '甲 · 乙')
  assert.equal(formatStoryCardTitle('旅途手记 · ', '旅途手记'), '旅途手记 · ')
  assert.equal(formatStoryCardTitle('GitHub 成就 · Arctic', ''), 'GitHub 成就 · Arctic')
})

test('resolveHudReadingState keeps chapter narrative, controls, and 3D stage clear across viewports', () => {
  // Portrait 390x600 autoplay achievement compacts into reading slot so .memory stays visible.
  assert.deepEqual(
    resolveHudReadingState({
      viewportWidth: 390,
      viewportHeight: 600,
      coarsePointer: true,
      meadow: false,
      inHome: false,
      playback: true,
      showStoryCard: true,
      storyCategory: 'achievement',
      storyUserMode: 'auto',
      hasMandatoryMemoryControls: false,
      hasQuickActions: false,
    }),
    {
      compactViewport: true,
      storyMode: 'compact',
      storyDock: 'reading-slot',
      yieldMemory: false,
      collapseTitle: true,
      suppressPostcard: false,
    },
  )

  // User expanding an autoplay achievement yields .memory cleanly into same sky slot.
  const expandedAchievement = resolveHudReadingState({
    viewportWidth: 390,
    viewportHeight: 600,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: true,
    showStoryCard: true,
    storyCategory: 'achievement',
    storyUserMode: 'expanded',
    hasMandatoryMemoryControls: false,
    hasQuickActions: false,
  })
  assert.equal(expandedAchievement.storyMode, 'expanded')
  assert.equal(expandedAchievement.yieldMemory, true)

  // Portrait 390x600 manual puppy card yields .memory cleanly into same sky slot.
  assert.deepEqual(
    resolveHudReadingState({
      viewportWidth: 390,
      viewportHeight: 600,
      coarsePointer: true,
      meadow: false,
      inHome: false,
      playback: false,
      showStoryCard: true,
      storyCategory: 'story',
      storyUserMode: 'auto',
      hasMandatoryMemoryControls: false,
      hasQuickActions: false,
    }),
    {
      compactViewport: true,
      storyMode: 'expanded',
      storyDock: 'reading-slot',
      yieldMemory: true,
      collapseTitle: true,
      suppressPostcard: true,
    },
  )

  // User collapsing a manual egg switches to compact and restores .memory immediately.
  const collapsedManual = resolveHudReadingState({
    viewportWidth: 390,
    viewportHeight: 600,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'compact',
    hasMandatoryMemoryControls: false,
    hasQuickActions: false,
  })
  assert.equal(collapsedManual.storyMode, 'compact')
  assert.equal(collapsedManual.yieldMemory, false)

  // Mandatory memory controls (2015 decision / 2026 yearbook) keep card compact until expanded.
  const decision = resolveHudReadingState({
    viewportWidth: 390,
    viewportHeight: 844,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: true,
    hasQuickActions: false,
  })
  assert.equal(decision.storyMode, 'compact')
  assert.equal(decision.yieldMemory, false)

  // Short landscape docks side-by-side in top-right without hiding .memory when space allows.
  const landscape = resolveHudReadingState({
    viewportWidth: 844,
    viewportHeight: 390,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
    toolsBottom: 120,
  })
  assert.equal(landscape.storyDock, 'top-right')
  assert.equal(landscape.yieldMemory, false)

  // Short landscape with a tall quick-actions stack moves beside actions or to reading-slot to preserve card height.
  const crampedLandscape = resolveHudReadingState({
    viewportWidth: 812,
    viewportHeight: 375,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
    toolsBottom: 264,
    toolsRowBottom: 52,
    quickActionsWidth: 160,
    narrativeRight: 300,
  })
  assert.equal(crampedLandscape.storyDock, 'top-right-beside-actions')

  const narrowCrampedLandscape = resolveHudReadingState({
    viewportWidth: 720,
    viewportHeight: 375,
    coarsePointer: true,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
    toolsBottom: 264,
    toolsRowBottom: 52,
    quickActionsWidth: 200,
    narrativeRight: 320,
  })
  assert.equal(narrowCrampedLandscape.storyDock, 'reading-slot')
  assert.equal(narrowCrampedLandscape.yieldMemory, true)

  // Desktop docks top-right (never bottom-right) when vertical sky space clears the hero.
  const desktop = resolveHudReadingState({
    viewportWidth: 1280,
    viewportHeight: 720,
    coarsePointer: false,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: false,
    toolsBottom: 72,
    heroHeadY: 360,
  })
  assert.equal(desktop.storyDock, 'top-right')
  assert.equal(desktop.yieldMemory, false)

  // Tall quick actions on desktop fall beside actions when horizontally clear of narrative.
  const beside = resolveHudReadingState({
    viewportWidth: 1440,
    viewportHeight: 720,
    coarsePointer: false,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
    toolsBottom: 260,
    toolsRowBottom: 72,
    quickActionsWidth: 190,
    narrativeRight: 520,
    heroHeadY: 350,
  })
  assert.equal(beside.storyDock, 'top-right-beside-actions')

  // If neither top-right dock clears hero & narrative, desktop falls back cleanly to reading-slot.
  const narrowDesktop = resolveHudReadingState({
    viewportWidth: 820,
    viewportHeight: 620,
    coarsePointer: false,
    meadow: false,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'story',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
    toolsBottom: 260,
    toolsRowBottom: 72,
    quickActionsWidth: 200,
    narrativeRight: 420,
    heroHeadY: 300,
  })
  assert.equal(narrowDesktop.storyDock, 'reading-slot')
  assert.equal(narrowDesktop.yieldMemory, true)

  // Meadow and home never yield .memory (no .memory exists there); expanded portrait suppresses postcard.
  const meadowPortrait = resolveHudReadingState({
    viewportWidth: 390,
    viewportHeight: 600,
    coarsePointer: true,
    meadow: true,
    inHome: false,
    playback: false,
    showStoryCard: true,
    storyCategory: 'divergence',
    storyUserMode: 'auto',
    hasMandatoryMemoryControls: false,
    hasQuickActions: true,
  })
  assert.equal(meadowPortrait.yieldMemory, false)
  assert.equal(meadowPortrait.suppressPostcard, true)
})
