import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  MathUtils,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { propsX, smooth } from '../game/level'
import { inTrailRange } from './cull'
import { sheet, surface } from './hero/shape'
import { group } from './models'
import { halo, panel, starGeometry } from './parts'

const brass = '#f7b747'
const cream = '#fff3d6'
const navy = '#254465'
const skin = '#ffe6d2'
const blushTone = '#ff93a4'
const hairTone = '#4d3b38'

const puff = new SphereGeometry(1, 10, 7)

const headRadiusY = 0.355
const headY = 0.615

// Pure sculpted chibi-newborn mochi profile shared by head mesh and flush facial decals.
export function babyHeadWidth(hy: number) {
  const u = MathUtils.clamp(hy / headRadiusY, -1, 1)
  const lat = Math.sqrt(Math.max(1e-5, 1 - u * u))
  const cheek = Math.exp(-(((u + 0.34) / 0.44) ** 2))
  return (0.385 + 0.082 * cheek) * lat ** 0.85
}

export function babyHeadDepth(hx: number, hy: number, front = true) {
  const u = MathUtils.clamp(hy / headRadiusY, -1, 1)
  const lat = Math.sqrt(Math.max(1e-5, 1 - u * u))
  const cheek = Math.exp(-(((u + 0.34) / 0.44) ** 2))
  const width = babyHeadWidth(hy)
  const ux = MathUtils.clamp(hx / Math.max(1e-5, width), -1, 1)
  const v = Math.sqrt(Math.max(0, 1 - ux * ux))
  if (!front)
    return -0.355 * lat ** 0.88 * v
  const pouch = 0.02 * Math.exp(-(((Math.abs(hx) - 0.22) / 0.14) ** 2) - (((hy + 0.1) / 0.12) ** 2))
  const nose = 0.014 * Math.exp(-((hx / 0.036) ** 2) - (((hy + 0.068) / 0.03) ** 2))
  return (0.355 + 0.036 * cheek) * lat ** 0.86 * v + pouch + nose
}

function faceOval(cx: number, cy: number, rx: number, ry: number, offset: number, tint: string, yShift = 0) {
  return sheet(14, 14, (u, v, pos, color) => {
    // Negative angle ensures outward (+Z) winding with sheet().
    const a = -u * Math.PI * 2
    const r = 0.002 + 0.998 * v
    const x = cx + rx * r * Math.cos(a)
    const y = cy + ry * r * Math.sin(a)
    pos.set(x, y - yShift, babyHeadDepth(x, y, true) + offset)
    color.set(tint)
  })
}

function keepsakes1997(m: Models, root: Group) {
  m.box(root, '#82b6cd', [0, 0.109, 0], [3.38, 0.218, 1.11], 0.106)
  m.box(root, '#f6dcaa', [0, 0.213, 0], [3.24, 0.096, 1.018], 0.047)
  const chess = group(root, -1.13, 0.26)
  chess.rotation.y = 0.24
  m.box(chess, navy, [0, 0.047, 0], [0.716, 0.094, 0.716], 0.034)
  for (let i = 0; i < 9; i++)
    m.box(chess, i % 2 ? cream : '#458fc4', [(i % 3 - 1) * 0.224, 0.102, (Math.floor(i / 3) - 1) * 0.224], [0.224, 0.022, 0.224])
  m.mesh(chess, new CylinderGeometry(0.112, 0.146, 0.082, 12), navy, [0, 0.153, 0])
  m.mesh(chess, panel([[-0.104, 0], [-0.102, 0.216], [-0.052, 0.348], [-0.048, 0.449], [0.013, 0.391], [0.089, 0.354], [0.195, 0.223], [0.152, 0.162], [0.039, 0.202], [0.114, 0]], 0.133), '#244785', [0, 0.19, -0.067])
  m.mesh(chess, puff, brass, [0.065, 0.484, 0.07], [0.021, 0.021, 0.009])
  m.batch(chess)

  const mars = group(root, 1.132, 0.26)
  mars.rotation.y = -0.28
  m.mesh(mars, puff, '#ce6d49', [0, 0.028, 0], [0.48, 0.118, 0.39])
  for (const x of [-0.32, 0.29])
    m.ball(mars, '#ef9963', [x, 0.085, 0.156], [0.108, 0.077, 0.082], true)
  m.box(mars, '#ffc464', [0, 0.273, 0], [0.484, 0.131, 0.285], 0.036)
  for (const k of [-1, 1]) {
    for (const x of [-0.215, 0, 0.215]) {
      m.beam(mars, '#37354a', [x, 0.202, k * 0.127], [x, 0.202, k * 0.214], 0.089)
      m.beam(mars, cream, [x, 0.202, k * 0.213], [x, 0.202, k * 0.222], 0.041)
    }
  }
  const deck = group(mars, 0, 0.37)
  deck.rotation.x = 0.24
  m.box(deck, '#98bdd2', [0, 0, 0], [0.63, 0.044, 0.39])
  for (let i = 0; i < 5; i++)
    m.box(deck, '#243869', [(i - 2) * 0.123, 0.024, 0], [0.11, 0.01, 0.36])
  m.batch(deck)
  m.beam(mars, cream, [-0.185, 0.34, 0], [-0.185, 0.61, 0], 0.022)
  m.box(mars, cream, [-0.185, 0.63, 0], [0.19, 0.111, 0.1], 0.023)
  for (const x of [-0.23, -0.14])
    m.beam(mars, navy, [x, 0.63, 0.05], [x, 0.63, 0.067], 0.034)
  m.batch(mars)
  m.batch(root)
}

function addStroke(m: Models, parent: Group, pts: [number, number, number][], radius: number, color: string) {
  const curve = new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z)), false, 'catmullrom', 0.45)
  m.mesh(parent, new TubeGeometry(curve, Math.max(8, pts.length * 4), radius, 7), color, [0, 0, 0])
  for (const p of [pts[0], pts[pts.length - 1]])
    m.ball(parent, color, p, [radius, radius, radius])
}

function cloudBaby(m: Models, cradle: Group) {
  const baby = group(cradle)
  baby.name = 'Baby1997'

  // Smooth plump "9斤半" dumpling swaddle body with cream wrap collar baked in vertex colors.
  const wrapBlue = new Color('#7acfff')
  const wrapCream = new Color('#fff9ed')
  const wrapShade = new Color('#5cb8ed')
  const bodyGeo = surface(24, 36, (row, angle, pos, tint) => {
    const t = row / 24
    const y = -0.03 + 0.39 * t
    const r = Math.sin(Math.PI * t) ** 0.7
    const bulge = Math.exp(-(((t - 0.42) / 0.36) ** 2))
    const w = (0.325 + 0.125 * bulge) * r
    const d = (0.275 + 0.105 * bulge) * r
    const x = w * Math.sin(angle)
    const z = d * Math.cos(angle)
    pos.set(x, y, z)
    const front = Math.max(0, Math.cos(angle))
    const collar = smooth((t - 0.62 + 0.12 * Math.sin(angle)) / 0.12) * smooth((front - 0.15) / 0.35)
    const trimBand = Math.exp(-(((t - 0.62 - 0.12 * Math.sin(angle)) / 0.055) ** 2)) * smooth((front - 0.1) / 0.28)
    tint.copy(wrapBlue)
      .lerp(wrapShade, Math.max(0, 0.48 - t) * 0.68 + (1 - front) * 0.18)
      .lerp(wrapCream, Math.max(collar * 0.96, trimBand * 0.85))
  })
  m.mesh(baby, bodyGeo, '#fff', [0, 0, 0])

  // Tiny sky-blue & white miniature paper-plane emblem on the front chest.
  const emblem = group(baby, 0, 0.21, 0.365)
  emblem.rotation.set(-0.08, 0, 0.08)
  m.mesh(emblem, panel([[-0.068, -0.008], [0.072, 0.034], [0.044, -0.024]], 0.016), '#389bed', [0, 0, 0])
  m.mesh(emblem, panel([[-0.068, -0.008], [0.072, 0.034], [0.012, -0.004]], 0.009), '#ffffff', [0, 0, 0.014])
  const emblemMesh = m.batch(emblem)
  if (emblemMesh)
    emblemMesh.receiveShadow = false

  // Sculpted porcelain-peach mochi head with soft airbrushed cheek blush.
  const skinColor = new Color(skin)
  const cheekColor = new Color(blushTone)
  const noseColor = new Color('#ffb8a8')
  const crownGlow = new Color('#fff2e6')
  const chinShade = new Color('#f5c5a8')
  const headGeo = surface(32, 48, (row, angle, pos, tint) => {
    const hy = -headRadiusY * Math.cos(row * Math.PI / 32)
    const hx = babyHeadWidth(hy) * Math.sin(angle)
    const front = Math.cos(angle) > 0
    const hz = babyHeadDepth(hx, hy, front)
    pos.set(hx, hy, hz)
    const forward = Math.max(0, Math.cos(angle))
    const cheekGlow = Math.exp(-(((Math.abs(hx) - 0.23) / 0.105) ** 2) - (((hy + 0.105) / 0.072) ** 2))
    const nose = Math.exp(-((hx / 0.04) ** 2) - (((hy + 0.068) / 0.03) ** 2))
    const crown = smooth((hy - 0.12) / 0.2) * (0.45 + 0.55 * forward)
    const under = smooth((-hy - 0.2) / 0.15)
    tint.copy(skinColor)
      .lerp(crownGlow, crown * 0.28)
      .lerp(cheekColor, cheekGlow * forward * 0.55)
      .lerp(noseColor, nose * forward * 0.34)
      .lerp(chinShade, under * 0.32 + (1 - forward) * 0.08)
  })
  m.mesh(baby, headGeo, '#fff', [0, headY, 0])

  // Smooth baby ears with warm pink inner dimples.
  for (const k of [-1, 1]) {
    m.ball(baby, skin, [k * 0.415, headY - 0.035, -0.02], [0.06, 0.072, 0.05])
    m.ball(baby, '#ffb9ad', [k * 0.422, headY - 0.037, 0.008], [0.027, 0.038, 0.022])
  }

  // Lower-set flush curved bean eyes grouped for crisp vertical blinking.
  const eyeCenterY = -0.048
  const eyes = group(baby, 0, headY + eyeCenterY, 0)
  for (const k of [-1, 1]) {
    const ex = k * 0.155
    m.mesh(eyes, faceOval(ex, eyeCenterY, 0.052, 0.06, 0.004, '#2d2026', eyeCenterY), '#fff', [0, 0, 0])
    m.mesh(eyes, faceOval(ex - 0.017, eyeCenterY + 0.02, 0.018, 0.02, 0.0075, '#ffffff', eyeCenterY), '#fff', [0, 0, 0])
    m.mesh(eyes, faceOval(ex + 0.016, eyeCenterY - 0.02, 0.009, 0.009, 0.0075, '#bceeff', eyeCenterY), '#fff', [0, 0, 0])
  }
  m.batch(eyes)
  eyes.traverse((obj) => {
    obj.castShadow = false
    obj.receiveShadow = false
  })

  // Delicate tiny baby eyebrows hugging the curved forehead.
  for (const k of [-1, 1]) {
    const browPts: [number, number, number][] = [0, 0.5, 1].map((t) => {
      const x = k * (0.11 + 0.07 * t)
      const hy = 0.055 + 0.012 * Math.sin(t * Math.PI)
      return [x, headY + hy, babyHeadDepth(x, hy, true) + 0.004]
    })
    addStroke(m, baby, browPts, 0.0052, '#8c6b5c')
  }

  // Sweet tiny curved happy D-smile with soft pink tongue and delicate upper lip arc.
  const mouthCoral = new Color('#e06d7a')
  const mouthTongue = new Color('#ffa5b4')
  const smileGeo = sheet(14, 8, (u, v, pos, color) => {
    const s = 2 * u - 1
    const x = 0.036 * s
    const topY = -0.106 + 0.004 * s * s
    const botY = -0.106 - 0.03 * Math.sqrt(Math.max(0, 1 - s * s))
    const hy = MathUtils.lerp(botY, topY, v)
    pos.set(x, headY + hy, babyHeadDepth(x, hy, true) + 0.005)
    const tongue = Math.exp(-((s / 0.65) ** 2)) * (1 - smooth(v / 0.58))
    color.copy(mouthCoral).lerp(mouthTongue, tongue * 0.92)
  })
  m.mesh(baby, smileGeo, '#fff', [0, 0, 0])
  const lipPts: [number, number, number][] = [-1, -0.5, 0, 0.5, 1].map((s) => {
    const x = 0.038 * s
    const hy = -0.106 + 0.0045 * s * s
    return [x, headY + hy, babyHeadDepth(x, hy, true) + 0.006]
  })
  addStroke(m, baby, lipPts, 0.0045, '#b35461')

  // Almost-bald newborn head with just 3 tiny delicate curly baby hair wisps.
  addStroke(m, baby, [
    [0, headY + 0.34, 0.04],
    [-0.032, headY + 0.41, 0.085],
    [-0.085, headY + 0.398, 0.105],
    [-0.062, headY + 0.368, 0.11],
  ], 0.015, hairTone)
  addStroke(m, baby, [
    [0.022, headY + 0.338, 0.045],
    [0.068, headY + 0.395, 0.078],
    [0.102, headY + 0.368, 0.088],
  ], 0.012, hairTone)
  addStroke(m, baby, [
    [0.005, headY + 0.32, babyHeadDepth(0.005, 0.32, true) + 0.008],
    [0.026, headY + 0.27, babyHeadDepth(0.026, 0.27, true) + 0.008],
    [-0.014, headY + 0.258, babyHeadDepth(-0.014, 0.258, true) + 0.008],
  ], 0.01, hairTone)

  // Short chubby stubby baby arms.
  const hands = [-1, 1].map((k) => {
    const hand = group(baby, k * 0.36, 0.22, 0.12)
    m.ball(hand, '#66c3fa', [0, 0.03, 0], [0.095, 0.088, 0.092])
    m.ball(hand, skin, [0, 0.115, 0.01], [0.086, 0.082, 0.08])
    m.ball(hand, skin, [-k * 0.056, 0.115, 0.038], [0.032, 0.03, 0.028])
    const handMesh = m.batch(hand)
    if (handMesh)
      handMesh.receiveShadow = false
    return hand
  })

  // Tiny chubby kicking baby socks with rosy sole pads.
  const feet = [-1, 1].map((k) => {
    const foot = group(baby, k * 0.165, 0.04, 0.305)
    m.ball(foot, '#66c3fa', [0, 0.01, -0.015], [0.068, 0.056, 0.06])
    m.ball(foot, '#fff8eb', [0, -0.006, 0.042], [0.072, 0.062, 0.082])
    m.ball(foot, '#ffb3c1', [0, -0.01, 0.118], [0.044, 0.038, 0.014])
    const footMesh = m.batch(foot)
    if (footMesh)
      footMesh.receiveShadow = false
    return foot
  })

  const babyMesh = m.batch(baby)
  if (babyMesh)
    babyMesh.receiveShadow = false

  return (age: number) => {
    baby.visible = age >= 0
    if (!baby.visible)
      return
    const rise = smooth(age / 0.53)
    const bounce = Math.sin(12 * age) * Math.exp(-3 * age)
    baby.scale.setScalar(0.03 + 0.97 * rise)
    baby.position.y = 0.095 * rise - 0.19 * bounce + 0.014 * Math.sin(age * 4)
    baby.rotation.z = 0.064 * Math.sin(age * 3.7)
    eyes.scale.y = 1 - 0.94 * smooth(1 - Math.abs(age % 3.2 - 2.87) / 0.124)
    hands.forEach((hand, i) => {
      hand.rotation.z = (1 - 2 * i) * (0.58 + 0.38 * Math.sin(age * 7.8 + i))
    })
    feet.forEach((foot, i) => {
      foot.rotation.x = -0.12 + 0.26 * Math.sin(age * 6.2 + i * Math.PI)
    })
  }
}

function buildWeightTag(m: Models, parent: Group) {
  const tag = group(parent, 0.45, -0.02, 0.34)
  tag.name = 'WeightTag1997'
  tag.rotation.y = -0.18
  // Brass trim frame, warm cream plaque, and sky-blue ribbon loop.
  m.box(tag, '#f3b142', [0, 0, -0.004], [0.284, 0.175, 0.028], 0.016)
  m.box(tag, '#fff5d6', [0, 0, 0.003], [0.26, 0.155, 0.03], 0.015)
  m.mesh(tag, new TorusGeometry(0.024, 0.0065, 6, 14), '#5ab9f7', [0, 0.098, 0.002])
  // Sculpted 3D "9.5" digits in warm chestnut brown.
  const ink = '#8a4728'
  const z = 0.021
  addStroke(m, tag, [
    [-0.04, 0.01, z],
    [-0.07, 0.003, z],
    [-0.092, 0.02, z],
    [-0.082, 0.044, z],
    [-0.048, 0.042, z],
    [-0.038, 0.015, z],
    [-0.048, -0.025, z],
    [-0.08, -0.04, z],
  ], 0.009, ink)
  m.ball(tag, ink, [0, -0.035, z], [0.011, 0.011, 0.0085])
  addStroke(m, tag, [
    [0.092, 0.042, z],
    [0.041, 0.042, z],
    [0.039, 0.006, z],
    [0.074, 0.008, z],
    [0.094, -0.011, z],
    [0.086, -0.038, z],
    [0.044, -0.04, z],
    [0.035, -0.031, z],
  ], 0.009, ink)
  const tagMesh = m.batch(tag)
  if (tagMesh)
    tagMesh.receiveShadow = false
}

function buildBabyScale(m: Models, root: Group) {
  const scale = group(root, 0, 0.305, 0.48)
  scale.rotation.x = -0.18
  // Pastel-blue foot connecting dial cleanly to pedestal front.
  m.box(scale, '#72c2f0', [0, -0.078, -0.018], [0.14, 0.12, 0.072], 0.02)
  m.mesh(scale, new CylinderGeometry(0.125, 0.125, 0.04, 32), '#fffaf0', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(scale, new TorusGeometry(0.126, 0.014, 8, 32), '#f5b642', [0, 0, 0.012])

  // Colored weight arcs: light green (left), mid yellow (top), heavyweight red (right).
  const arcZ = 0.0215
  m.mesh(scale, new RingGeometry(0.076, 0.109, 16, 1, Math.PI * 0.68, Math.PI * 0.38), '#7fd89b', [0, 0, arcZ])
  m.mesh(scale, new RingGeometry(0.076, 0.109, 16, 1, Math.PI * 0.3, Math.PI * 0.38), '#ffcf66', [0, 0, arcZ])
  m.mesh(scale, new RingGeometry(0.076, 0.109, 16, 1, -Math.PI * 0.06, Math.PI * 0.36), '#ff6b72', [0, 0, arcZ])
  const scaleMesh = m.batch(scale)
  if (scaleMesh)
    scaleMesh.receiveShadow = false

  const needle = group(scale, 0, 0, 0.029)
  needle.name = 'ScaleNeedle1997'
  m.beam(needle, '#e63946', [0, -0.012, 0], [0, 0.092, 0], 0.0075)
  m.ball(needle, '#e63946', [0, 0.094, 0], [0.011, 0.011, 0.008])
  m.ball(needle, '#f5b642', [0, 0, 0.004], [0.019, 0.019, 0.012])
  const needleMesh = m.batch(needle)
  if (needleMesh)
    needleMesh.receiveShadow = false
  return needle
}

export function birth1997(m: Models, scene: Group) {
  const root = group(scene, propsX.birth1997, 0, -0.78)
  keepsakes1997(m, root)

  const cradlePivot = group(root, 0, 0.54, -0.04)
  cradlePivot.name = 'Cradle1997'

  const cloudBed = group(cradlePivot)
  cloudBed.name = 'CloudBed1997'
  m.ball(cloudBed, '#b5e4ff', [0, -0.01, 0], [0.51, 0.185, 0.37])
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const tint = i % 3 === 0 ? '#b5e4ff' : i % 3 === 1 ? '#fffdf8' : '#dff4ff'
    m.ball(cloudBed, tint, [0.365 * Math.cos(a), 0.072 - 0.052 * Math.sin(a), 0.25 * Math.sin(a)], [0.175, 0.142 + (i % 2) * 0.026, 0.15])
  }
  const cloudMesh = m.batch(cloudBed)
  if (cloudMesh)
    cloudMesh.receiveShadow = false

  const rock = cloudBaby(m, cradlePivot)
  buildWeightTag(m, cradlePivot)
  const needle = buildBabyScale(m, root)

  const star = starGeometry(4)
  const glint = new MeshBasicMaterial({ color: brass })
  const stars = Array.from({ length: 9 }, (_, i) => {
    const spark = m.mesh(root, star, glint, [(i - 4) * 0.354, 0.113, 0.561])
    spark.castShadow = false
    return spark
  })

  const comet = group(root)
  const ice = '#89faff'
  const gold = '#fff297'
  m.mesh(comet, puff, gold, [0, 0, 0], [0.144, 0.144, 0.144])
  for (const k of [-1, 1]) {
    const length = k > 0 ? 1.67 : 1.29
    const angle = 0.9 + k * 0.097
    m.mesh(comet, new CylinderGeometry(0, 0.092, length, 7), k > 0 ? ice : gold, [-length * Math.sin(angle) / 2, length * Math.cos(angle) / 2, -0.059]).rotation.z = angle
  }
  const aura = halo(m, comet, 0, 0, 0.47, '#6fffff', -0.17)
  aura.material.opacity = 0.74
  for (let i = 0; i < 13; i++) {
    const spark = m.mesh(comet, star, i % 2 ? ice : gold, [-0.18 - i * 0.126, 0.133 + i * 0.102 + 0.19 * Math.sin(i * 4), 0.06])
    spark.scale.setScalar(0.055 - i * 0.003)
  }
  m.batch(comet)!.material = new MeshBasicMaterial({ vertexColors: true })
  comet.traverse((part) => {
    part.castShadow = false
    part.userData.keepColor = true
  })
  const rings = ['#ffda76', '#a5ffff'].map((color) => {
    const paint = new MeshBasicMaterial({ color, transparent: true, depthWrite: false })
    const rim = m.mesh(root, new TorusGeometry(1, 0.035, 5, 32), paint, [0, 0.674, 0.512])
    rim.castShadow = false
    rim.userData.keepColor = true
    return rim
  })
  return (game: Journey, t: number) => {
    root.visible = inTrailRange(game.x, propsX.birth1997, 26)
    if (!root.visible && game.time > 0)
      return
    const elapsed = game.birthSeen ? Math.max(0, game.time - game.birthAnimAt) : -1
    const age = game.time === 0 && game.birthSeen ? 2.5 : elapsed
    const babyAge = age - 0.9
    const landed = babyAge >= 0
    const squish = landed ? smooth(babyAge / 0.28) : 0
    const wobble = landed ? Math.sin(14 * babyAge) * Math.exp(-3.4 * babyAge) : 0

    cradlePivot.position.y = 0.54 - 0.075 * squish - 0.016 * Math.max(0, wobble)
    cradlePivot.rotation.z = 0.053 * Math.sin(t * 2.16)
    cloudBed.scale.set(
      1 + 0.1 * squish,
      1 - 0.17 * squish,
      1 + 0.09 * squish,
    )
    needle.rotation.z = landed
      ? 1.72 + (-1.18 - 1.72) * squish + 0.34 * wobble
      : 1.72
    rock(babyAge)
    stars.forEach((spark, i) => spark.scale.setScalar(0.055 + 0.022 * Math.sin(t * 3.5 + i * 2)))
    comet.visible = age >= 0 && age <= 0.85
    if (comet.visible) {
      const f = 1 - age / 0.85
      comet.position.set(-4.6 * f, 0.674 + 3.64 * f, 0.097)
      comet.scale.setScalar(smooth(f * 7))
    }
    rings.forEach((rim, i) => {
      rim.visible = age >= 0.75 && age <= 1.35
      if (!rim.visible)
        return
      const f = (age - 0.75) / 0.6
      rim.material.opacity = 0.88 * Math.sin(Math.PI * f)
      rim.scale.setScalar(0.11 + (1.22 - i * 0.23) * (1 - (1 - f) ** 2))
    })
  }
}
