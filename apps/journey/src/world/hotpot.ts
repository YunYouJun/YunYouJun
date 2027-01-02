import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three'
import { smooth } from '../game/level'
import { eggBead as bead, glass, shinyMaterial, trim } from './eggMaterial'
import { group } from './models'
import { halo, starGeometry } from './parts'

// Yin-Yang broth boundary curve in 2D shape coordinates (u = x, v = -z).
const brothRadius = 0.27
const halfRadius = brothRadius / 2
const brothGap = 0.004
const vEnd = brothRadius * 0.985

// Forward showcase tilt so both broths read clearly from the trail's 0.081 rad pitch.
const deckY = 0.46
const deckTilt = 0.44
const cosT = Math.cos(deckTilt)
const sinT = Math.sin(deckTilt)

function sCurveU(v: number): number {
  if (v >= 0)
    return Math.sqrt(Math.max(0, halfRadius * halfRadius - (v - halfRadius) * (v - halfRadius)))
  return -Math.sqrt(Math.max(0, halfRadius * halfRadius - (v + halfRadius) * (v + halfRadius)))
}

function buildBrothShape(side: 'red' | 'white'): Shape {
  const shape = new Shape()
  const samples = 24
  const uCircle = Math.sqrt(brothRadius * brothRadius - vEnd * vEnd)

  if (side === 'red') {
    const angleTop = Math.atan2(vEnd, -uCircle)
    const angleBot = Math.atan2(-vEnd, -uCircle) + Math.PI * 2
    shape.absarc(0, 0, brothRadius, angleTop, angleBot, false)
    shape.lineTo(sCurveU(-vEnd) - brothGap, -vEnd)
    for (let i = 1; i <= samples; i++) {
      const v = -vEnd + (2 * vEnd * i) / samples
      shape.lineTo(sCurveU(v) - brothGap, v)
    }
    shape.closePath()
  }
  else {
    const angleBotR = Math.atan2(-vEnd, uCircle)
    const angleTopR = Math.atan2(vEnd, uCircle)
    shape.absarc(0, 0, brothRadius, angleBotR, angleTopR, false)
    shape.lineTo(sCurveU(vEnd) + brothGap, vEnd)
    for (let i = 1; i <= samples; i++) {
      const v = vEnd - (2 * vEnd * i) / samples
      shape.lineTo(sCurveU(v) + brothGap, v)
    }
    shape.closePath()
  }

  return shape
}

function buildDividerShape(): Shape {
  const shape = new Shape()
  const vDiv = brothRadius - 0.004
  const halfThick = 0.008
  const samples = 28

  for (let i = 0; i <= samples; i++) {
    const v = vDiv - (2 * vDiv * i) / samples
    const u = sCurveU(v) - halfThick
    if (i === 0)
      shape.moveTo(u, v)
    else
      shape.lineTo(u, v)
  }
  for (let i = samples; i >= 0; i--) {
    const v = vDiv - (2 * vDiv * i) / samples
    shape.lineTo(sCurveU(v) + halfThick, v)
  }
  shape.closePath()
  return shape
}

export function buildHotpot(m: Models, root: Group): (p: number, t: number, game: Journey) => void {
  // 1. Grounded table legs + forward-tilted tabletop showcase & "大家一起吃" tableware.
  const table = group(root)
  table.name = 'HotpotTable'

  const legs = group(table)
  const brace = m.mesh(legs, new TorusGeometry(0.245, 0.015, 6, 20), '#8f5335', [0, 0.13, 0])
  brace.rotation.x = Math.PI / 2
  brace.userData.ownedGeo = true

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const lx = sx * 0.24
      const ly = -0.036
      const lz = sz * 0.21
      const wy = deckY + ly * cosT - lz * sinT
      const wz = ly * sinT + lz * cosT
      m.beam(legs, '#8f5335', [sx * 0.26, 0, sz * 0.24], [lx, wy, wz], 0.029)
      m.ball(legs, '#6b3d26', [sx * 0.26, 0.015, sz * 0.24], [0.032, 0.015, 0.032])
    }
  }
  m.batch(legs)

  const deck = group(root, 0, deckY, 0)
  deck.name = 'HotpotDeck'
  deck.rotation.x = deckTilt

  const deckTable = group(deck)
  const tabletop = m.mesh(deckTable, new CylinderGeometry(0.4, 0.39, 0.044, 24), '#c47e49', [0, -0.022, 0])
  tabletop.userData.ownedGeo = true
  const apron = m.mesh(deckTable, new CylinderGeometry(0.37, 0.36, 0.028, 24), '#995737', [0, -0.058, 0])
  apron.userData.ownedGeo = true

  // Two ceramic bowls (open-ended wall + inner bottom + plump rounded rice mound: zero coplanar caps).
  const bowls: readonly [number, number, string, string][] = [
    [-0.29, 0.2, '#7bc4ed', '#fff7e6'],
    [0.29, 0.2, '#fff5e0', '#e88c5d'],
  ]
  for (const [bx, bz, outerColor, rimColor] of bowls) {
    const outer = m.mesh(deckTable, new CylinderGeometry(0.068, 0.044, 0.056, 16, 1, true), outerColor, [bx, 0.028, bz])
    outer.userData.ownedGeo = true
    const bottom = m.mesh(deckTable, new CylinderGeometry(0.045, 0.044, 0.012, 16), outerColor, [bx, 0.006, bz])
    bottom.userData.ownedGeo = true
    const rim = m.mesh(deckTable, new TorusGeometry(0.066, 0.008, 6, 16), rimColor, [bx, 0.056, bz])
    rim.rotation.x = Math.PI / 2
    rim.userData.ownedGeo = true
    m.ball(deckTable, '#fffbf2', [bx, 0.052, bz], [0.058, 0.026, 0.058])
  }

  // Two tiny dipping sauce dishes (sauce disk sits cleanly above saucer top).
  for (const sx of [-1, 1] as const) {
    const saucer = m.mesh(deckTable, new CylinderGeometry(0.042, 0.032, 0.018, 14), '#fff8eb', [sx * 0.14, 0.009, 0.3])
    saucer.userData.ownedGeo = true
    const sauce = m.mesh(deckTable, new CylinderGeometry(0.031, 0.031, 0.006, 14), '#5b3424', [sx * 0.14, 0.022, 0.3])
    sauce.userData.ownedGeo = true
  }

  // Rear-left ceramic side platter with lettuce leaf & rolled beef slices.
  const platter = m.mesh(deckTable, new CylinderGeometry(0.088, 0.07, 0.016, 16), '#eef6fa', [-0.29, 0.008, -0.14])
  platter.userData.ownedGeo = true
  m.ball(deckTable, '#6ec24c', [-0.32, 0.026, -0.16], [0.042, 0.013, 0.03]).rotation.y = 0.4
  for (let i = 0; i < 3; i++) {
    const rx = -0.27 + (i - 1) * 0.028
    const rz = -0.125 + (i % 2) * 0.024
    const roll = m.mesh(deckTable, new CylinderGeometry(0.017, 0.017, 0.048, 10), '#d45546', [rx, 0.034, rz])
    roll.rotation.set(0.1, i * 0.4, Math.PI / 2 - 0.15)
    roll.userData.ownedGeo = true
    const fat = m.mesh(deckTable, new CylinderGeometry(0.01, 0.01, 0.05, 8), '#fff2e2', [rx, 0.035, rz])
    fat.rotation.set(0.1, i * 0.4, Math.PI / 2 - 0.15)
    fat.userData.ownedGeo = true
  }
  m.batch(deckTable)

  // 2. Induction stove base + animated glowing burner ring (tilted inside deck).
  const stove = group(deck)
  stove.name = 'HotpotStove'
  const pad = m.mesh(stove, new CylinderGeometry(0.285, 0.3, 0.048, 24), '#2b3444', [0, 0.024, 0])
  pad.userData.ownedGeo = true
  const knob = m.mesh(stove, new CylinderGeometry(0.024, 0.026, 0.026, 12), '#c9d4e0', [0, 0.024, 0.295])
  knob.rotation.x = Math.PI / 2
  knob.userData.ownedGeo = true
  m.ball(stove, '#ff6a3d', [0, 0.032, 0.308], [0.009, 0.009, 0.006])
  m.batch(stove)

  const burner = group(deck)
  burner.name = 'HotpotBurner'
  const burnerMat = new MeshBasicMaterial({ color: '#ff8a2e' })
  const burnerRing = m.mesh(burner, new TorusGeometry(0.268, 0.016, 6, 32), burnerMat, [0, 0.049, 0])
  burnerRing.rotation.x = Math.PI / 2
  trim(burner, true)

  // 3. Glazed crimson-copper Yin-Yang pot with hollow LatheGeometry shell & disjoint broths.
  const pot = group(deck)
  pot.name = 'HotpotPot'

  const potShellMat = shinyMaterial({
    color: '#c84232',
    roughness: 0.28,
    metalness: 0.18,
  }, m.mobile)
  const rimMat = shinyMaterial({
    color: '#e6edf4',
    roughness: 0.22,
    metalness: 0.45,
  }, m.mobile)
  const dividerMat = shinyMaterial({
    color: '#dde5ee',
    roughness: 0.24,
    metalness: 0.42,
  }, m.mobile)
  const gripMat = shinyMaterial({
    color: '#4c2c22',
    roughness: 0.55,
    metalness: 0.05,
  }, m.mobile)

  const profile = [
    new Vector2(0, 0.048),
    new Vector2(0.24, 0.048),
    new Vector2(0.268, 0.085),
    new Vector2(0.288, 0.135),
    new Vector2(0.296, 0.189),
    new Vector2(0.275, 0.189),
    new Vector2(0.271, 0.148),
    new Vector2(0.245, 0.075),
    new Vector2(0, 0.075),
  ]
  m.mesh(pot, new LatheGeometry(profile, 28), potShellMat, [0, 0, 0])

  const potRim = m.mesh(pot, new TorusGeometry(0.285, 0.011, 8, 32), rimMat, [0, 0.189, 0])
  potRim.rotation.x = Math.PI / 2

  for (const side of [-1, 1] as const) {
    const ear = m.mesh(pot, new TorusGeometry(0.05, 0.012, 6, 16, Math.PI), rimMat, [side * 0.296, 0.132, 0])
    ear.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2
    const grip = m.mesh(pot, new CylinderGeometry(0.014, 0.014, 0.046, 8), gripMat, [side * 0.344, 0.132, 0])
    grip.rotation.x = Math.PI / 2
  }

  // Strictly disjoint red (left) & white (right) Yin-Yang broths, separated by 2 * brothGap.
  const redBrothMat = shinyMaterial({
    color: '#e6331e',
    emissive: '#6b1408',
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.04,
  }, m.mobile)
  const whiteBrothMat = shinyMaterial({
    color: '#fff0cc',
    emissive: '#7a6034',
    emissiveIntensity: 0.1,
    roughness: 0.24,
    metalness: 0.03,
  }, m.mobile)

  const redGeo = new ExtrudeGeometry(buildBrothShape('red'), { depth: 0.032, bevelEnabled: false, curveSegments: 20 })
  redGeo.rotateX(-Math.PI / 2)
  const redBroth = m.mesh(pot, redGeo, redBrothMat, [0, 0.15, 0])
  redBroth.name = 'HotpotRedBroth'

  const whiteGeo = new ExtrudeGeometry(buildBrothShape('white'), { depth: 0.032, bevelEnabled: false, curveSegments: 20 })
  whiteGeo.rotateX(-Math.PI / 2)
  const whiteBroth = m.mesh(pot, whiteGeo, whiteBrothMat, [0, 0.15, 0])
  whiteBroth.name = 'HotpotWhiteBroth'

  const dividerGeo = new ExtrudeGeometry(buildDividerShape(), { depth: 0.12, bevelEnabled: false, curveSegments: 24 })
  dividerGeo.rotateX(-Math.PI / 2)
  const divider = m.mesh(pot, dividerGeo, dividerMat, [0, 0.075, 0])
  divider.name = 'HotpotDivider'

  // 4. Plumper simmering ingredients on each side of the S-curve.
  const ingredients = group(deck)
  ingredients.name = 'HotpotIngredients'
  const bobItems: { part: Group, baseY: number, phase: number }[] = []

  const addItem = (x: number, y: number, z: number, phase: number, build: (item: Group) => void) => {
    const item = group(ingredients, x, y, z)
    build(item)
    m.batch(item)
    bobItems.push({ part: item, baseY: y, phase })
  }

  // Red spicy side (v = -z > 0 curves divider right; keep every item strictly left of divider).
  addItem(-0.1, 0.188, -0.14, 0.2, (item) => {
    item.name = 'HotpotRed_Chili1'
    const body = m.mesh(item, new CylinderGeometry(0.015, 0.006, 0.088, 8), '#ff2e20', [0, 0, 0])
    body.rotation.set(0.15, 0.4, 1.32)
    m.beam(item, '#4ea83b', [-0.04, 0.01, -0.012], [-0.056, 0.02, -0.018], 0.005)
  })
  addItem(-0.17, 0.188, -0.02, 1.1, (item) => {
    item.name = 'HotpotRed_Chili2'
    const body = m.mesh(item, new CylinderGeometry(0.013, 0.006, 0.078, 8), '#ff2e20', [0, 0, 0])
    body.rotation.set(-0.2, -0.3, -1.25)
    m.beam(item, '#4ea83b', [0.036, 0.009, 0.01], [0.052, 0.018, 0.016], 0.005)
  })
  addItem(-0.02, 0.198, -0.14, 2.0, (item) => {
    item.name = 'HotpotRed_Meatball1'
    m.ball(item, '#9b3e24', [0, 0, 0], [0.034, 0.029, 0.034])
    m.ball(item, '#cf6a42', [-0.01, 0.018, 0.01], [0.011, 0.007, 0.011])
  })
  addItem(-0.14, 0.196, -0.08, 2.8, (item) => {
    item.name = 'HotpotRed_Meatball2'
    m.ball(item, '#9b3e24', [0, 0, 0], [0.03, 0.026, 0.03])
    m.ball(item, '#cf6a42', [-0.009, 0.016, 0.009], [0.01, 0.006, 0.01])
  })
  addItem(-0.08, 0.192, -0.04, 3.6, (item) => {
    item.name = 'HotpotRed_Beef'
    const beef = m.mesh(item, new CylinderGeometry(0.023, 0.023, 0.062, 10), '#cc4d3e', [0, 0, 0])
    beef.rotation.set(0.1, 0.5, Math.PI / 2)
    const stripe = m.mesh(item, new CylinderGeometry(0.014, 0.014, 0.064, 8), '#fff1e2', [0, 0.001, 0])
    stripe.rotation.set(0.1, 0.5, Math.PI / 2)
  })

  // Creamy bone-broth side (v = -z < 0 curves divider left; keep every item strictly right of divider).
  addItem(0.04, 0.196, 0.13, 0.7, (item) => {
    item.name = 'HotpotWhite_Corn'
    const corn = m.mesh(item, new CylinderGeometry(0.038, 0.038, 0.031, 12), '#ffd442', [0, 0, 0])
    corn.rotation.z = 0.22
    m.mesh(item, new CylinderGeometry(0.019, 0.019, 0.034, 8), '#fff2c4', [0, 0, 0]).rotation.z = 0.22
  })
  addItem(0.15, 0.191, 0.05, 1.6, (item) => {
    item.name = 'HotpotWhite_Tofu1'
    m.box(item, '#fffaf0', [0, 0, 0], [0.042, 0.029, 0.042], 0.006)
  })
  addItem(0.12, 0.191, 0.14, 2.5, (item) => {
    item.name = 'HotpotWhite_Tofu2'
    m.box(item, '#fffaf0', [0, 0, 0], [0.042, 0.029, 0.042], 0.006).rotation.y = 0.45
  })
  addItem(0.02, 0.198, 0.05, 3.3, (item) => {
    item.name = 'HotpotWhite_Mushroom'
    m.ball(item, '#7c4c33', [0, 0, 0], [0.038, 0.024, 0.038])
    m.box(item, '#fff2d6', [0, 0.022, 0], [0.04, 0.007, 0.01])
    m.box(item, '#fff2d6', [0, 0.022, 0], [0.01, 0.007, 0.04])
  })
  addItem(0.18, 0.188, -0.03, 4.1, (item) => {
    item.name = 'HotpotWhite_BokChoy1'
    m.ball(item, '#63be46', [0, 0, 0], [0.036, 0.012, 0.024]).rotation.y = -0.35
    m.ball(item, '#e8f7d6', [-0.018, -0.001, 0.007], [0.019, 0.011, 0.014]).rotation.y = -0.35
  })
  addItem(-0.04, 0.188, 0.15, 4.9, (item) => {
    item.name = 'HotpotWhite_BokChoy2'
    m.ball(item, '#63be46', [0, 0, 0], [0.032, 0.012, 0.022]).rotation.y = 0.55
  })

  // Simmering broth bubbles on both sides.
  const bubbles = (
    [
      ['HotpotRed_Bubble1', -0.05, 0.185, -0.19, '#ff6838', 0],
      ['HotpotRed_Bubble2', -0.17, 0.185, -0.12, '#ff6838', 1.7],
      ['HotpotWhite_Bubble1', 0.08, 0.185, 0.09, '#fff8e6', 0.9],
      ['HotpotWhite_Bubble2', 0.17, 0.185, 0.11, '#fff8e6', 2.4],
    ] as const
  ).map(([name, bx, by, bz, color, phase]) => {
    const bubble = m.mesh(ingredients, bead, new MeshBasicMaterial({ color }), [bx, by, bz], [0.014, 0.01, 0.014])
    bubble.name = name
    bubble.castShadow = false
    bubble.userData.keepColor = true
    return { bubble, phase }
  })

  // 5. World-upright bolder bamboo chopsticks + plump golden morsel & sparkles lifted on poke.
  const chopsticks = group(root)
  chopsticks.name = 'HotpotChopsticks'
  for (const offset of [-0.018, 0.018] as const) {
    const splay = offset > 0 ? 0.01 : -0.01
    m.beam(chopsticks, '#f0bf76', [0, offset, 0], [0.25, offset + splay, 0], 0.0085)
    m.beam(chopsticks, '#b82d26', [0.244, offset + splay, 0], [0.34, offset + splay * 1.35, 0], 0.0094)
  }
  m.batch(chopsticks)

  const morsel = group(chopsticks, -0.016, 0, 0)
  morsel.name = 'HotpotMorsel'
  m.ball(morsel, '#df8642', [0, 0, 0], [0.044, 0.039, 0.044])
  m.ball(morsel, '#ffd596', [-0.013, 0.019, 0.016], [0.014, 0.01, 0.012])
  m.batch(morsel)
  morsel.visible = false

  const sparkles = group(chopsticks, -0.016, 0, 0)
  sparkles.name = 'HotpotSparkles'
  const sparkGeo = starGeometry(4)
  const sparkMat = new MeshBasicMaterial({ color: '#ffe57a' })
  const sparkL = m.mesh(sparkles, sparkGeo, sparkMat, [-0.075, 0.055, 0.03], [0.045, 0.045, 0.018])
  const sparkR = m.mesh(sparkles, sparkGeo, sparkMat, [0.055, 0.075, 0.025], [0.034, 0.034, 0.015])
  trim(sparkles, true)
  sparkles.visible = false

  // 6. World-upright soft rising translucent steam puffs above the pot.
  const steam = group(root)
  steam.name = 'HotpotSteam'
  const puffs = (
    [
      [-0.12, -0.02],
      [0.11, -0.03],
      [-0.05, 0.04],
      [0.06, 0.03],
      [-0.02, -0.01],
      [0.03, -0.04],
    ] as const
  ).map(([sx, sz]) => {
    const mat = glass('#fffaf2', 0.56)
    const mesh = m.mesh(steam, bead, mat, [sx, 0.64, sz])
    return { mesh, mat, baseX: sx, baseZ: sz }
  })
  trim(steam, true)

  // 7. Rear ambient warm glow strictly behind the table (zero depth slicing).
  const glow = halo(m, root, 0, 0.58, 1.12, '#ff9838', -0.46)
  glow.name = 'HotpotGlow'
  glow.userData.keepColor = true
  const glowMat = glow.material as MeshBasicMaterial

  const restPos = { x: 0.24, y: 0.46, z: 0.22 }
  const restRot = { x: 0.08, y: -0.25, z: 0.08 }
  const liftPos = { x: 0.03, y: 0.96, z: 0.06 }
  const liftRot = { x: 0.14, y: -0.08, z: 0.92 }

  // Continuous accumulated phases so steam and bubbles never jump backwards during pokes.
  let initialized = false
  let lastTime = 0
  let steamPhase = 0
  let bubblePhase = 0

  return (p: number, t: number, game: Journey) => {
    if (!initialized || t < lastTime || game.time === 0) {
      initialized = true
      lastTime = t
      steamPhase = t * 0.52
      bubblePhase = t * 6.2
    }
    else {
      const dt = Math.min(0.1, Math.max(0, t - lastTime))
      lastTime = t
      steamPhase += dt * (0.52 + 0.45 * p)
      bubblePhase += dt * (6.2 + 7.5 * p)
    }

    const active = Math.sin(Math.PI * p)
    const night = game.nightMode ? 1 : 0

    // Warm induction burner pulse & cozy broth glow at night.
    const burnerGlow = 0.96 + 0.14 * Math.sin(t * 7) + 0.65 * p + 0.75 * night
    burnerMat.color.set('#ff8a2e').multiplyScalar(burnerGlow)
    burnerRing.scale.setScalar(1 + 0.02 * Math.sin(t * 7) + 0.035 * p)

    redBrothMat.emissiveIntensity = 0.18 + 0.24 * night + 0.12 * active
    whiteBrothMat.emissiveIntensity = 0.1 + 0.22 * night + 0.1 * active

    // Rear glow stays subtle by day, warm and cozy at night, and blooms on poke.
    glowMat.opacity = Math.min(0.9, 0.18 + 0.34 * night + 0.26 * active)

    // Ingredients gently simmer and hop cheerfully on poke.
    for (const { part, baseY, phase } of bobItems) {
      part.position.y = baseY + 0.006 * Math.sin(t * 4.2 + phase) + 0.048 * p * Math.abs(Math.sin(t * 15 + phase))
      part.rotation.z = 0.04 * Math.sin(t * 3.1 + phase)
    }

    // Broth bubbles pulse smoothly using accumulated phase.
    for (const { bubble, phase } of bubbles) {
      const s = 0.48 + 0.76 * (0.5 + 0.5 * Math.sin(bubblePhase + phase))
      bubble.scale.set(0.014 * s, 0.01 * s, 0.014 * s)
    }

    // Chopsticks rest across the front-right bowl; arc cleanly into view holding a morsel on poke.
    if (p === 0) {
      chopsticks.position.set(restPos.x, restPos.y, restPos.z)
      chopsticks.rotation.set(restRot.x, restRot.y, restRot.z)
      morsel.visible = false
      sparkles.visible = false
    }
    else {
      const lift = Math.sin(Math.PI * smooth((1 - p) / 0.92))
      const wobble = Math.sin(t * 10) * 0.02 * lift
      chopsticks.position.set(
        restPos.x + (liftPos.x - restPos.x) * lift,
        restPos.y + (liftPos.y - restPos.y) * lift + wobble,
        restPos.z + (liftPos.z - restPos.z) * lift,
      )
      chopsticks.rotation.set(
        restRot.x + (liftRot.x - restRot.x) * lift,
        restRot.y + (liftRot.y - restRot.y) * lift,
        restRot.z + (liftRot.z - restRot.z) * lift + wobble * 1.4,
      )
      morsel.visible = lift > 0.1
      morsel.scale.setScalar(Math.max(0.001, smooth((lift - 0.08) / 0.28)))
      sparkles.visible = lift > 0.28
      if (sparkles.visible) {
        const sp = Math.max(0.001, smooth((lift - 0.26) / 0.35))
        sparkles.scale.setScalar(sp)
        sparkL.rotation.z = t * 4
        sparkR.rotation.z = -t * 3.5
      }
    }

    // Soft steam curls steadily upward using monotonic accumulated phase.
    for (let i = 0; i < puffs.length; i++) {
      const { mesh, mat, baseX, baseZ } = puffs[i]
      const u = ((steamPhase + i / puffs.length) % 1 + 1) % 1
      const rise = 0.62
      mesh.position.set(
        baseX + 0.042 * Math.sin(t * 2.1 + i * 1.7 + u * 2.6),
        0.64 + u * rise,
        baseZ + 0.022 * Math.cos(t * 1.9 + i),
      )
      const size = 0.032 + u * (0.05 + 0.02 * active)
      mesh.scale.setScalar(size)
      mat.opacity = Math.min(0.84, (0.48 + 0.18 * night + 0.22 * active) * Math.sin(Math.PI * u))
    }
  }
}
