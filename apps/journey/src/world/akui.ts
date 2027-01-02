import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { Color, MeshBasicMaterial, OctahedronGeometry } from 'three'
import { floorAt, propsX, smooth } from '../game/level'
import { inTrailRange } from './cull'
import { shinyMaterial, trim, eggTurn as turn } from './eggMaterial'
import { group } from './models'
import { halo, panel } from './parts'

// Authentic Arknights PRTS / YunYouJun `ak-ui` token palette.
const obsidian = '#181a1f'
const screenBg = '#12141a'
const slate = '#232730'
const ceramic = '#eceef2'
const ceramicAlt = '#cfd5de'
const cautionYellow = '#f1c644'
const tacticalCyan = '#38bdf8'
const alertRed = '#ff5733'
const rarityColors = ['#9c9c9c', '#d8dd5a', '#4aabea', '#cfc2d1', '#f1c644', '#ff8a2b'] as const

function chamferedPanel(w: number, h: number, c: number, depth: number) {
  const hw = w / 2
  const hh = h / 2
  return panel([
    [-hw + c, -hh],
    [hw - c, -hh],
    [hw, -hh + c],
    [hw, hh - c],
    [hw - c, hh],
    [-hw + c, hh],
    [-hw, hh - c],
    [-hw, -hh + c],
  ], depth)
}

export function buildAkui(m: Models, root: Group): (p: number, t: number, game: Journey) => void {
  // 1. Static industrial chamfered base + caution hazard band + PRTS terminal screen recess.
  const base = group(root)
  base.name = 'AkuiBase'

  // Sharp 45°-chamfered obsidian footplate.
  const foot = m.mesh(base, chamferedPanel(0.84, 0.14, 0.045, 0.44), obsidian, [0, 0.07, -0.22])
  foot.userData.ownedGeo = true
  // Ceramic angular side armor clamps.
  for (const k of [-1, 1] as const) {
    const clampPlate = m.mesh(
      base,
      panel([[0, 0], [0.065, 0], [0.095, 0.08], [0.075, 0.2], [0.015, 0.22], [0, 0.15]], 0.34),
      ceramic,
      [k * 0.365, 0.04, -0.17],
    )
    clampPlate.scale.x = k
    clampPlate.userData.ownedGeo = true
  }

  // Lower front diagonal yellow/charcoal hazard caution stripe band (///).
  m.box(base, '#14161b', [0, 0.175, 0.165], [0.68, 0.078, 0.048], 0.004)
  for (let i = -2; i <= 2; i++) {
    const stripe = m.box(base, cautionYellow, [i * 0.125, 0.175, 0.19], [0.056, 0.064, 0.012])
    stripe.rotation.z = -0.58
  }

  // Asymmetric 45°-chamfered PRTS terminal plinth.
  const plinth = m.mesh(
    base,
    panel([[-0.35, 0], [0.35, 0], [0.38, 0.08], [0.38, 0.45], [0.28, 0.55], [-0.38, 0.55], [-0.38, 0.12]], 0.36),
    slate,
    [0, 0.21, -0.18],
  )
  plinth.userData.ownedGeo = true

  // Angled ceramic-white armor deck with cut-corner notch.
  const deck = m.mesh(
    base,
    panel([[-0.41, 0], [0.34, 0], [0.41, 0.07], [0.38, 0.105], [-0.41, 0.105]], 0.42),
    ceramic,
    [0, 0.67, -0.21],
  )
  deck.userData.ownedGeo = true
  // Top cool-grey collar bevel & subtle cyan accent seam.
  m.box(base, ceramicAlt, [-0.04, 0.785, 0], [0.66, 0.025, 0.3], 0.004)

  // Recessed front obsidian PRTS screen.
  m.box(base, screenBg, [0, 0.445, 0.182], [0.64, 0.35, 0.028], 0.006)
  // Tiny right-side white/cyan geometric `ak-ui` UI card wireframe accents.
  m.box(base, ceramic, [0.165, 0.555, 0.199], [0.22, 0.026, 0.008])
  m.box(base, ceramicAlt, [0.145, 0.505, 0.199], [0.18, 0.014, 0.008])
  m.box(base, ceramicAlt, [0.125, 0.468, 0.199], [0.14, 0.014, 0.008])
  m.box(base, '#2a3342', [0.165, 0.412, 0.198], [0.22, 0.024, 0.006])
  m.box(base, cautionYellow, [0.125, 0.412, 0.2], [0.14, 0.02, 0.007])
  m.box(base, ceramicAlt, [0.165, 0.345, 0.199], [0.22, 0.012, 0.006])
  m.box(base, tacticalCyan, [0.1, 0.345, 0.201], [0.09, 0.012, 0.006])
  m.batch(base)

  // Unbatched luminous cyan emitter channel on top deck.
  const emitterMat = new MeshBasicMaterial({ color: tacticalCyan })
  const emitter = m.box(root, emitterMat, [0, 0.796, 0], [0.54, 0.018, 0.24], 0.004)
  trim(emitter, true)

  // 2. Animated 6-tier `ak-ui` rarity meter bars + vermilion status LED on the front screen.
  const barsGroup = group(root, -0.155, 0.295, 0.2)
  barsGroup.name = 'AkuiBars'
  const barMats = rarityColors.map(color => new MeshBasicMaterial({ color }))
  const barMeshes = barMats.map((mat, i) => {
    const bar = m.box(barsGroup, mat, [(i - 2.5) * 0.044, 0.06, 0], [0.03, 0.12, 0.012])
    return bar
  })
  const ledMat = new MeshBasicMaterial({ color: alertRed })
  m.box(barsGroup, ledMat, [0.425, 0.245, 0], [0.034, 0.024, 0.012])
  trim(barsGroup, true)

  // 3. Back halo strictly behind core, orbiting shards, and tactical rings (zero depth slicing!).
  const backGlow = halo(m, root, 0, 1.18, 0.78, tacticalCyan, -0.36)
  backGlow.name = 'AkuiGlow'
  backGlow.userData.keepColor = true
  const backGlowMat = backGlow.material as MeshBasicMaterial

  // 4. Tactical HUD frame centered at (0, 1.18, 0): corner brackets, rotating angular ring, scanline.
  const hudFrame = group(root, 0, 1.18, 0)
  hudFrame.name = 'AkuiHudFrame'

  const bracketRest = 0.295
  const bracketCorners: readonly [number, number][] = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]
  const brackets = bracketCorners.map(([sx, sy]) => {
    const corner = group(hudFrame, sx * bracketRest, sy * bracketRest, 0.14)
    const armLen = 0.125
    const thick = 0.024
    m.box(corner, ceramic, [-sx * armLen / 2, 0, 0], [armLen, thick, 0.014])
    m.box(corner, ceramic, [0, -sy * armLen / 2, 0], [thick, armLen, 0.014])
    m.box(corner, tacticalCyan, [-sx * 0.042, -sy * 0.042, 0.008], [0.042, 0.012, 0.008])
    m.box(corner, tacticalCyan, [-sx * 0.042, -sy * 0.042, 0.008], [0.012, 0.042, 0.008])
    trim(corner, true)
    return { corner, sx, sy }
  })

  // Rotating segmented angular tactical ring behind core (z = -0.14), in front of back halo (-0.36).
  const tacticalRing = group(hudFrame, 0, 0, -0.14)
  const ringRadius = 0.365
  const yellowMat = new MeshBasicMaterial({ color: cautionYellow })
  const cyanMat = new MeshBasicMaterial({ color: tacticalCyan })
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    const seg = group(tacticalRing)
    seg.rotation.z = angle
    m.box(seg, i % 2 === 0 ? yellowMat : cyanMat, [0, ringRadius, 0], [0.22, 0.022, 0.01])
    m.box(seg, i % 2 === 0 ? cautionYellow : tacticalCyan, [0, ringRadius - 0.036, 0], [0.055, 0.014, 0.008])
  }
  trim(tacticalRing, true)

  // Thin horizontal luminous cyan scanline sweeping gently across the HUD frame.
  const scanMat = new MeshBasicMaterial({
    color: '#7ceeff',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  })
  const scanline = m.box(hudFrame, scanMat, [0, 0, 0.17], [0.56, 0.012, 0.006])
  scanline.name = 'AkuiScanline'
  trim(scanline, true)

  // 5. Sleek glossy obsidian Originium diamond/octahedron core (unbatched shinyMaterial!).
  const core = group(root, 0, 1.18, 0)
  core.name = 'AkuiCore'

  const coreEmissiveCyan = new Color('#1e6496')
  const coreEmissiveGold = new Color('#f5b018')
  const cyanTint = new Color(tacticalCyan)
  const goldTint = new Color('#ffd026')

  const coreMat = shinyMaterial({
    color: '#151821',
    roughness: 0.16,
    metalness: 0.42,
    emissive: coreEmissiveCyan.clone(),
    emissiveIntensity: 0.35,
  }, m.mobile)

  const crystal = m.mesh(core, new OctahedronGeometry(1), coreMat, [0, 0, 0], [0.165, 0.285, 0.165])
  crystal.castShadow = true

  const innerWireMat = new MeshBasicMaterial({ color: '#ffd026', wireframe: true })
  const innerWire = m.mesh(core, new OctahedronGeometry(1), innerWireMat, [0, 0, 0], [0.195, 0.325, 0.195])
  innerWire.castShadow = false
  innerWire.userData.keepColor = true

  const outerWireMat = new MeshBasicMaterial({ color: tacticalCyan, wireframe: true })
  const outerWire = m.mesh(core, new OctahedronGeometry(1), outerWireMat, [0, 0, 0], [0.232, 0.368, 0.232])
  outerWire.castShadow = false
  outerWire.userData.keepColor = true

  // 2 tiny orbiting Originium shard diamonds flanking left/right.
  const shardMat = shinyMaterial({
    color: '#1c2230',
    roughness: 0.2,
    metalness: 0.38,
    emissive: '#38bdf8',
    emissiveIntensity: 0.4,
  }, m.mobile)
  const shards = ([-1, 1] as const).map((side) => {
    const shard = m.mesh(core, new OctahedronGeometry(1), shardMat, [side * 0.34, 0, 0], [0.038, 0.068, 0.038])
    shard.castShadow = false
    shard.userData.keepColor = true
    return { shard, side }
  })

  return (p: number, t: number, game: Journey) => {
    const power = Math.sin(p * Math.PI)
    const night = game.nightMode ? 1 : 0
    const bob = 0.032 * Math.sin(t * 2.1)
    const spin = smooth(1 - p) * turn * 1.5

    // Core hovers smoothly upward on poke (controlled tactical hover, never flies off-screen).
    core.position.y = 1.18 + bob + 0.26 * power
    hudFrame.position.y = 1.18 + bob * 0.5 + 0.26 * power
    backGlow.position.y = 1.18 + bob * 0.4 + 0.22 * power

    crystal.rotation.y = t * 0.72 + spin
    innerWire.rotation.y = -t * 0.96 - spin * 1.2
    outerWire.rotation.y = t * 0.52 + spin * 0.85

    // Shift core emissive & back-halo tint from PRTS cyan to blazing 6★ Arknights gold on wake-up.
    coreMat.emissive.copy(coreEmissiveCyan).lerp(coreEmissiveGold, power)
    coreMat.emissiveIntensity = 0.35 + night * 0.28 + power * 0.95
    shardMat.emissive.copy(cyanTint).lerp(goldTint, power)
    shardMat.emissiveIntensity = 0.4 + night * 0.25 + power * 0.85
    emitterMat.color.copy(cyanTint).lerp(goldTint, power)
    backGlowMat.color.copy(cyanTint).lerp(goldTint, power)
    backGlowMat.opacity = 0.24 + night * 0.16 + power * 0.52

    // Orbiting Originium shards flanking left/right.
    shards.forEach(({ shard, side }, i) => {
      const a = t * 1.15 + spin + i * Math.PI
      const rad = 0.33 + 0.06 * power
      shard.position.set(
        Math.cos(a) * rad,
        0.055 * Math.sin(t * 2.4 + side),
        Math.sin(a) * 0.11,
      )
      shard.rotation.y = t * 1.8 * side
    })

    // 4 L-shaped corner targeting brackets snap outward cleanly on poke.
    const spread = bracketRest + 0.075 * power
    for (const { corner, sx, sy } of brackets)
      corner.position.set(sx * spread, sy * spread, 0.14)

    tacticalRing.rotation.z = t * 0.34 - spin * 0.65

    // Scanning line glides softly across the frame and flares brighter on poke.
    scanline.position.y = 0.22 * Math.sin(t * 1.9 + spin * 0.4)
    scanMat.opacity = 0.28 + night * 0.14 + 0.55 * power
    scanMat.color.copy(cyanTint).lerp(goldTint, power * 0.65)

    // 6-tier rarity meter bars surge sequentially upward from 1★ to 6★ on poke.
    barMeshes.forEach((bar, i) => {
      const wave = power > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.08) / 0.55)) : 0
      const baseH = 0.06 + i * 0.02
      const h = baseH + 0.038 * Math.abs(Math.sin(t * 2.8 + i * 0.85)) + 0.085 * wave
      bar.scale.y = h
      bar.position.y = h * 0.5
    })
    const blink = Math.sin(t * 5.2) > 0.15 || power > 0.2 ? 1 : 0.28
    ledMat.color.set(alertRed).multiplyScalar(blink + power * 0.6)
  }
}

export function makeAkui(m: Models, scene: Group): (game: Journey, t: number) => void {
  const stand = group(scene, propsX.akui, floorAt(propsX.akui, 1), -0.9)
  const animate = buildAkui(m, stand)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stand.position.x)
    stand.visible = visible
    if (!visible && game.time > 0)
      return
    animate(game.pulse('akui', 1.25), t, game)
  }
}
