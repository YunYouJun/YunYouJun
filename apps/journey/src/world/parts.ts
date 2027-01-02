import type { BufferGeometry, Group } from 'three'
import type { CityId, CoupletEntry } from '../game/level'
import type { Models } from './models'
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, MathUtils, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, RingGeometry, Shape, Sphere, SRGBColorSpace, TorusGeometry } from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { aiCouplets, cities, smooth } from '../game/level'
import { group } from './models'

export interface ArrowOptions {
  left: number
  neck: number
  tip: number
  shaft: number
  head: number
  depth: number
  radius?: number
  bevel?: number
}

export function insetArrowOptions(opts: ArrowOptions, margin: number, depth: number, bevel?: number): ArrowOptions {
  const dx = opts.tip - opts.neck
  const hyp = Math.hypot(dx, opts.head)
  const shaft = opts.shaft - margin
  const tip = opts.tip - margin * hyp / opts.head
  const isClassic = opts.head > opts.shaft + 1e-4
  const neck = isClassic ? opts.neck + margin : opts.neck - margin * (hyp - dx) / opts.head
  const head = isClassic ? Math.max(shaft, opts.head - margin * (hyp + opts.head) / dx) : shaft
  return {
    left: opts.left + margin,
    neck,
    tip,
    shaft,
    head,
    depth,
    radius: Math.max(0.004, (opts.radius ?? 0.024) - margin * 0.4),
    bevel: bevel ?? Math.max(0.003, (opts.bevel ?? 0.012) * 0.5),
  }
}

// Symmetric monolithic rounded arrow with bevelOffset = -bevel so outer dims match opts exactly.
export function roundedArrow(opts: ArrowOptions): BufferGeometry {
  const { left, neck, tip, shaft, head, depth } = opts
  const r = opts.radius ?? 0.024
  const pts: [number, number][] = Math.abs(head - shaft) < 1e-4
    ? [[left, -shaft], [neck, -shaft], [tip, 0], [neck, shaft], [left, shaft]]
    : [[left, -shaft], [neck, -shaft], [neck, -head], [tip, 0], [neck, head], [neck, shaft], [left, shaft]]
  const tipIndex = Math.floor(pts.length / 2)
  const shape = new Shape()
  for (let i = 0; i < pts.length; i++) {
    const [cx, cy] = pts[i]
    const [px, py] = pts[(i + pts.length - 1) % pts.length]
    const [nx, ny] = pts[(i + 1) % pts.length]
    const prevLen = Math.hypot(px - cx, py - cy)
    const nextLen = Math.hypot(nx - cx, ny - cy)
    const d = Math.min(i === tipIndex ? r * 0.65 : r, prevLen * 0.35, nextLen * 0.35)
    const ex = cx + (px - cx) / prevLen * d
    const ey = cy + (py - cy) / prevLen * d
    const ox = cx + (nx - cx) / nextLen * d
    const oy = cy + (ny - cy) / nextLen * d
    if (i === 0)
      shape.moveTo(ex, ey)
    else
      shape.lineTo(ex, ey)
    shape.quadraticCurveTo(cx, cy, ox, oy)
  }
  shape.closePath()
  const b = Math.min(opts.bevel ?? 0.012, depth * 0.42)
  const inner = Math.max(0.002, depth - 2 * b)
  const raw = new ExtrudeGeometry(shape, {
    depth: inner,
    bevelEnabled: true,
    bevelSize: b,
    bevelThickness: b,
    bevelOffset: -b,
    bevelSegments: 3,
    curveSegments: 6,
  })
  raw.translate(0, 0, b)
  raw.deleteAttribute('uv')
  const merged = mergeVertices(raw, 1e-4)
  raw.dispose()
  const creased = toCreasedNormals(merged, Math.PI / 6)
  if (creased !== merged)
    merged.dispose()
  return creased
}

export function panel(points: [number, number][], depth: number) {
  const shape = new Shape()
  shape.moveTo(...points[0])
  for (const point of points.slice(1))
    shape.lineTo(...point)
  shape.closePath()
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

// Fade to transparent at the rim without a texture or a light on the player.
export function halo(m: Models, parent: Group, x: number, y: number, radius: number, color = '#ffca4c', z = -0.04) {
  const disc = new RingGeometry(0, radius, 32, 10)
  const pos = disc.attributes.position
  const colours = []
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i)) / radius
    colours.push(1, 1, 1, (1 - r * r) ** 3)
  }
  disc.setAttribute('color', new Float32BufferAttribute(colours, 4))
  const light = new MeshBasicMaterial({ color, transparent: true, vertexColors: true, depthWrite: false })
  const glow = m.mesh(parent, disc, light, [x, y, z])
  glow.castShadow = glow.receiveShadow = false
  return glow
}

export function starGeometry(points: number) {
  const outline: [number, number][] = []
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI * i / points
    const r = i % 2 ? (points === 4 ? 0.27 : 0.48) : 1
    outline.push([Math.sin(a) * r, Math.cos(a) * r])
  }
  return panel(outline, 0.16)
}

interface WindowOptions {
  position: [number, number, number]
  width: number
  height: number
  frame: string
  glass: string
  glow?: boolean
  bars?: string
  sill: string
  transom?: number
  panes?: Group
}

// Draw directly into the facade's batch. A separate pane batch lets the
// seaside town light up all six windows with one emissive material.
export function windowFrame(m: Models, parent: Group, opts: WindowOptions) {
  const { position: [x, y, z], width: w, height: h, frame, glass, bars = frame, sill, transom = 0, panes = parent } = opts
  const d = w * 0.15
  const bar = w * (opts.bars ? 0.13 : 0.084)
  m.box(parent, frame, [x, y, z], [w, h, d], d * 0.42)
  if (opts.glow) {
    // Bake the warm falloff into the glass. It survives material replacement
    // when a building between the camera and traveller becomes translucent.
    const pane = new BoxGeometry(w * 0.84, h * 0.84, d * 0.45, 6, 6)
    const pos = pane.attributes.position
    const tint = new Color(glass)
    const colors = []
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i) / w, pos.getY(i) / h)
      const light = 1 + 1.35 * (1 - smooth(r * 2))
      colors.push(tint.r * light, tint.g * light, tint.b * light)
    }
    pane.setAttribute('color', new Float32BufferAttribute(colors, 3))
    m.mesh(panes, pane, '#fff', [x, y, z + d * 0.54])
  }
  else {
    m.box(panes, glass, [x, y, z + d * 0.54], [w * 0.84, h * 0.84, d * 0.45])
  }
  m.box(parent, bars, [x, y, z + d * 0.86], [bar, h * 0.94, d * 0.44])
  m.box(parent, bars, [x, y + transom, z + d * 0.86], [w * 0.94, bar, d * 0.44])
  m.box(parent, sill, [x, y - h * 0.54, z + d * 0.78], [w * 1.2, d, d * 2], d * 0.2)
}

export function acBody(m: Models, parent: Group, { movable = false } = {}) {
  m.box(parent, '#f5faff', [0, 0, 0], [1.92, 0.62, 0.35], 0.082)
  m.box(parent, '#243b4c', [0, -0.21, 0.17], [1.7, 0.098, 0.063], 0.026)
  m.ball(parent, '#16ddb4', [0.796, 0.022, 0.178], [0.021, 0.021, 0.008])
  m.box(parent, '#2391c5', [-0.79, 0.126, 0.176], [0.135, 0.202, 0.015])
  for (const [i, color] of ['#76d668', '#f7d757', '#fb8c4b'].entries())
    m.box(parent, color, [-0.81 + i * 0.009, 0.14 - i * 0.033, 0.187], [0.082 + i * 0.018, 0.029, 0.012])
  // Seven-segment temperature display: 26 °C (warm) <-> 16 °C (frost/frozen).
  const segWarm = group(parent)
  const segCold = group(parent)
  for (const [target, digits, color] of [
    [segWarm, ['abdeg', 'acdefg'], '#2b858e'],
    [segCold, ['bc', 'acdefg'], '#4ef4ff'],
  ] as const) {
    for (const [j, segments] of digits.entries()) {
      const x = 0.492 + j * 0.118
      for (const [i, key] of [...'abcdefg'].entries()) {
        if (!segments.includes(key))
          continue
        const xx = [0, 1, 1, 0, -1, -1, 0][i]
        const yy = [2, 1, -1, -2, -1, 1, 0][i]
        m.box(target, color, [x + xx * 0.04, 0.08 + yy * 0.04, 0.18], xx ? [0.012, 0.07, 0.008] : [0.08, 0.012, 0.008])
      }
    }
    m.mesh(target, new TorusGeometry(0.017, 0.005, 4, 12), color, [0.697, 0.15, 0.18])
    m.batch(target)
  }
  segCold.visible = false
  const vane = movable ? group(parent, 0, -0.22, 0.208) : undefined
  m.box(vane ?? parent, '#afd5e5', vane ? [0, 0, 0] : [0, -0.22, 0.208], [1.68, 0.044, 0.066]).rotation.x = -0.29
  m.batch(parent)
  if (vane)
    m.batch(vane)
  return (shake: number, frozen = false) => {
    segWarm.visible = !frozen
    segCold.visible = frozen
    if (vane) {
      vane.rotation.x = 0.49 * shake + (frozen ? -0.18 : 0)
      vane.position.y = -0.22 + 0.022 * shake
    }
  }
}

// Use the fan's original drawing units. The motor pivots on the pole,
// while the spinner and the streamers live in the grille's local frame.
export function electricFanUnit(m: Models, parent: Group) {
  const fan = group(parent)
  fan.scale.setScalar(0.0049)
  const dark = '#2f3745'
  const steel = '#637488'
  const ivory = '#f5f4df'
  m.mesh(fan, new CylinderGeometry(92, 96, 21, 40), dark, [0, 10.5, 0], [1, 1, 0.68])
  m.beam(fan, steel, [0, 19, -16], [0, 186, -16], 7)
  m.beam(fan, dark, [0, 21, -16], [0, 45, -16], 12)
  m.beam(fan, ivory, [47, 21, 9], [47, 33, 9], 16)
  m.box(fan, dark, [47, 34, 1], [2, 2, 11])
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.59
    m.box(fan, ivory, [47 + 21 * Math.sin(a), 21.4, 9 - 21 * Math.cos(a)], [1.4, 1, 4]).rotation.y = -a
  }
  const keys = ['#ff7362', ivory, ivory, ivory].map((color, i) => {
    const key = group(fan, i * 21 - 48, 25, 32)
    m.box(key, color, [0, 0, 0], [18, 13, 22], 2)
    for (let j = 0; j < i; j++)
      m.box(key, dark, [(j - (i - 1) / 2) * 4, 6.5, 0], [2, 1, 8])
    m.batch(key)
    return key
  })
  m.batch(fan)
  const head = group(fan, 0, 186, -16)
  m.beam(head, dark, [0, 0, -24], [0, 0, 26], 27)
  m.beam(head, steel, [0, 20, -10], [0, 37, -10], 5)
  m.beam(head, dark, [0, 36, -10], [0, 45, -10], 9)
  const guard = group(head, 0, 0, 40)
  const height = (r: number) => 30 - (r - 22) * 16 / 96
  for (const r of [33, 63, 94, 118])
    m.mesh(guard, new TorusGeometry(r, r === 118 ? 3.6 : 0.85, 5, 48), dark, [0, 0, height(r)])
  m.mesh(guard, new TorusGeometry(118, 2, 5, 48), steel, [0, 0, -15])
  for (let i = 0; i < 26; i++) {
    const a = i * Math.PI / 13
    const x = Math.cos(a)
    const y = Math.sin(a)
    m.beam(guard, dark, [x * 20, y * 20, 30], [x * 118, y * 118, 14], 0.87)
    m.beam(guard, steel, [x * 20, y * 20, -15], [x * 118, y * 118, -15], 0.78)
    m.beam(guard, dark, [x * 118, y * 118, -15], [x * 118, y * 118, 14], 1)
  }
  m.beam(guard, dark, [0, 0, 25], [0, 0, 33], 22)
  m.beam(guard, '#94e5ee', [0, 0, 33], [0, 0, 35], 15)
  m.batch(guard)
  m.batch(head)
  const rotor = group(guard)
  const blade = new Shape()
  blade.moveTo(0, 10)
  blade.bezierCurveTo(16, 10, 29, 23, 29, 39)
  blade.bezierCurveTo(29, 67, 16, 90, 0, 90)
  blade.bezierCurveTo(-16, 90, -29, 67, -29, 39)
  blade.bezierCurveTo(-29, 23, -16, 10, 0, 10)
  const petal = new ExtrudeGeometry(blade, { depth: 2, curveSegments: 7, bevelEnabled: false })
  for (let i = 0; i < 3; i++)
    m.mesh(rotor, petal, '#4998b4', [0, 0, 0]).rotation.set(0, 0.4, i * Math.PI * 2 / 3, 'ZXY')
  m.beam(rotor, steel, [0, 0, -12], [0, 0, 18], 17)
  m.batch(rotor)

  const ribbons = ['#22d3ee', '#f472b6', '#facc15'].map((color, i) => {
    const a = [-38, 8, 52][i] * Math.PI / 180
    const strip = new PlaneGeometry(7, 70, 1, 7)
    const ribbon = m.mesh(guard, strip, new MeshBasicMaterial({ color, side: DoubleSide }), [104 * Math.sin(a), 104 * Math.cos(a), height(104) + 1])
    strip.boundingSphere = new Sphere()
    strip.boundingSphere.radius = 80
    ribbon.castShadow = ribbon.receiveShadow = false
    return strip.attributes.position
  })
  let speed = 0
  let spin = 0
  return (pulse: number, fanSpeed: number, t: number, dt: number) => {
    const targetSpeed = fanSpeed > 0 ? fanSpeed / 3 : 0
    speed = t ? MathUtils.damp(speed, targetSpeed, 3.6, dt) : targetSpeed
    spin = t ? (spin + speed * dt * 29) % (Math.PI * 2) : 0
    rotor.rotation.z = -spin
    // When turned on, aim the fan head rightward across the ravine with a gentle breeze sway.
    const targetYaw = fanSpeed > 0 ? Math.PI * 0.44 + Math.sin(t * 2.1) * 0.14 : Math.sin(t * 0.7) * 0.12
    head.rotation.y = t ? MathUtils.damp(head.rotation.y, targetYaw, 4.5, dt) : targetYaw
    keys.forEach((key, i) => {
      key.position.y = i === fanSpeed ? 20 - pulse * 2 : 26
    })
    // Integrate along each streamer from its fixed grille attachment.
    ribbons.forEach((positions, i) => {
      let x = 0
      let y = 0
      let z = 0
      for (let j = 0; j <= 7; j++) {
        const wave = Math.sin(t * 19 + i * 2.1 - j * 0.94)
        positions.setXYZ(j * 2, x - 3.5, y, z)
        positions.setXYZ(j * 2 + 1, x + 3.5, y, z)
        const pitch = 0.25 + speed * (1.07 + wave * 0.52)
        const yaw = speed * (wave * 0.34 + (i - 1) * 0.26)
        x += 10 * Math.sin(yaw)
        y -= 10 * Math.cos(pitch) * Math.cos(yaw)
        z += 10 * Math.sin(pitch) * Math.cos(yaw)
      }
      positions.needsUpdate = true
    })
  }
}

// Miniature brush paths on a 10×10 grid. Each pair is (x,y) from the
// top left. Separate strokes with spaces. No fonts or canvas at startup.
const strokes: Record<string, string> = {
  福: '1021 023205 2436 2429 5090 52828454 5254 459599 4549 4797 7579 4999',
  到: '0151 210444 3345 2429 0656 0958 6266 909979',
  云: '1181 0494 441888 6699',
  间: '1021 0409 31919989 33636838 3338 3565',
  键: '1003 1232 0434 0636 242838 4052 43534739 455889 61818464 5393 7079 5686 4797',
  盘: '3022 1206 12828676 0494 3344 3565 1719 178789 3739 5759 0999',
  敲: '2031 0151 12424414 1214 0509 05555949 16363818 1618 7073 7191 639369 6599',
  出: '12158582 5059 06099996',
  千: '8112 0494 5159',
  里: '1115 11818515 1383 5159 1777 0999',
  月: '111609 11818969 1484 1787',
  纸: '200323 320546 0847 91525969 5594 72769997',
  翼: '01414333 0213 51919383 6273 2426 24848626 2585 5456 1787 2638 7668 0898 3819 6899',
  飞: '0161679987 9265 6598',
  越: '2025 0141 0444 2528 2636 0609 072989 5281 555868 70768897 8192 948669',
  万: '0191 313609 34847869',
  重: '8112 0393 1417 14848717 1585 5059 1888 0999',
  山: '04089894 5058',
  代: '301405 2429 3482 5054799887 7182',
  码: '0141 2105 24444828 2428 519174 6346 46969989 4777',
  生: '2114 2282 5059 1585 0999',
  花: '0292 3033 7073 341605 2529 5458598987 9567',
  风: '111609 1181879987 2467 6427',
  扇: '4051 12929525 222609 26565949 3758 2958 66969989 7788 6988',
  空: '4051 1214 129284 3415 6485 1686 5659 0999',
  调: '1021 03232837 414639 41919989 6265 5383 5575 56767858 5658',
  吹: '0207 02323707 605244 529283 64675949 6599',
  新: '2031 0151 1224 4234 0454 262919 0656 1709 3748 90626959 6494 8489',
  岁: '10138380 5053 341506 35855829 3668',
  番: '8112 0393 1223 7263 5155 4305 6395 1619 16868919 1787 5659',
  茄: '0191 3032 7072 202609 04444939 5459 54949959',
  炒: '0305 202609 4325 2538 707666 5345 8395 967849',
  蛋: '119182 5154 5282 1205 135494 1518 15858717 5459 0988 7799',
  贺: '202304 01414434 5154 51919454 1619 168688 565729 6799',
  早: '1115 11818515 1383 5159 0797',
  春: '1181 1383 0595 403608 6598 2729 27777929 2878',
  游: '1021 0314 1609 3041 2252 333629 34545949 7063 6292 64947679 5797',
  四: '1119 11818919 313416 616576',
  海: '1021 0314 1609 5033 4292 44847969 443898 2696 5566 5768',
  沪: '1021 0314 1609 6061 43939646 434639',
  京: '4051 0292 2426 24747626 565949 2709 7799',
  杭: '2029 0343 2306 2335 6071 4292 545739 5484889997',
  穗: '4022 0444 2129 2407 2436 5191 5356 53939656 5494 7077 4777 5849 67698998 7788 8799',
  皆: '101424 1141 8475 60548992 4636 1619 16868919 1787',
  留: '40121443 3244 51919484 717354 1619 16868919 1787 5659',
  迹: '1021 03232709 173999 5061 3292 525639 727769 4436 8496',
  屏: '111609 11919313 3445 7465 2595 2797 454639 7579',
  幕: '0191 3032 7072 2224 22828424 2383 0595 3507 6597 2729 277779 5659',
  内: '1219 12828979 505426 5487',
  外: '3004 22523609 1335 6069 6496',
  总: '2031 7061 2225 22828525 1709 36388997 4657 7698',
  有: '0292 503506 3439 34848979 3686 3787',
  家: '4051 1214 129284 2484 4406 44596939 5508 5609 8566 6699',
  上: '5059 5383 0999',
  北: '3039 0333 0836 60688997 9365',
  州: '0306 303609 4456 6069 7486 9099',
  广: '4051 1292 121609',
  小: '505949 2306 7396',
  镇: '2003 1232 0434 222938 5191 7072 52828858 5484 5686 4898 5949 8999',
  死: '0191 3106 234328 0636 61698997 9366',
  与: '2024848869 2282 0696',
}

export function lettering(m: Models) {
  // A pointed entry and a heavier, angled finish catch the light in relief.
  const nib = panel([[-0.07, 0.1], [0.2, 0.52], [0.97, 0.64], [1.05, -0.4], [0.13, -0.46]], 1)
  return (parent: Group, text: string, ink: string, x: number, y: number, z: number, spacing: number, vertical = false) => {
    const unit = spacing / 12
    for (const [i, char] of [...text].entries()) {
      const offset = (i - (text.length - 1) / 2) * spacing
      const cx = x + (vertical ? 0 : offset)
      const cy = y - (vertical ? offset : 0)
      for (const stroke of strokes[char].split(' ')) {
        for (let j = 2; j < stroke.length; j += 2) {
          const u = Number(stroke[j - 2])
          const v = Number(stroke[j - 1])
          const dx = Number(stroke[j]) - u
          const dy = v - Number(stroke[j + 1])
          const point: [number, number, number] = [cx + (u - 4.5) * unit, cy + (4.5 - v) * unit, z]
          m.mesh(parent, nib, ink, point, [Math.hypot(dx, dy) * unit, unit, 0.009]).rotation.z = Math.atan2(dy, dx)
        }
      }
    }
  }
}

type ScrollKind = 'banner' | 'upper' | 'lower' | 'fu'

const coupletCanvasSizes: Record<ScrollKind, [number, number]> = {
  banner: [512, 128],
  upper: [128, 768],
  lower: [128, 768],
  fu: [256, 256],
}

function paintScroll(ctx: CanvasRenderingContext2D, w: number, h: number, entry: CoupletEntry, kind: ScrollKind) {
  const grad = ctx.createLinearGradient(0, 0, w * 0.25, h)
  grad.addColorStop(0, entry.paper)
  grad.addColorStop(1, entry.paperDeep)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Deterministic subtle gold/accent Xuan-paper flecks.
  let seed = 0x5A17C3
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const fleckCount = kind === 'banner' ? 42 : kind === 'fu' ? 28 : 54
  for (let i = 0; i < fleckCount; i++) {
    const fx = nextRand() * w
    const fy = nextRand() * h
    const fr = 1.4 + nextRand() * 3.4
    ctx.globalAlpha = i % 3 === 0 ? 0.18 : 0.24
    ctx.fillStyle = i % 3 === 0 ? '#ffd97a' : entry.accent
    ctx.beginPath()
    ctx.arc(fx, fy, fr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Crisp inner decorative frame with corner ticks.
  const pad = kind === 'fu' ? 14 : 10
  ctx.strokeStyle = entry.accent
  ctx.lineWidth = kind === 'fu' ? 4 : 3
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2)
  ctx.lineWidth = 2
  const tick = kind === 'fu' ? 20 : 14
  for (const [cx, dx] of [[pad, 1], [w - pad, -1]] as const) {
    for (const [cy, dy] of [[pad, 1], [h - pad, -1]] as const) {
      ctx.beginPath()
      ctx.moveTo(cx + dx * 6, cy + dy * tick)
      ctx.lineTo(cx + dx * tick, cy + dy * tick)
      ctx.lineTo(cx + dx * tick, cy + dy * 6)
      ctx.stroke()
    }
  }

  // Project-colored calligraphy text with subtle paper shadow.
  ctx.fillStyle = entry.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(36, 4, 6, 0.45)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 2

  if (kind === 'fu') {
    ctx.save()
    ctx.translate(w / 2, h / 2)
    // Compensate the Three.js plane's +Math.PI / 4 rotation so 福 starts upright.
    ctx.rotate(Math.PI / 4)
    ctx.font = '700 148px "Kaiti SC", STKaiti, KaiTi, BiauKai, "Songti SC", serif'
    ctx.fillText('福', 0, 4)
    ctx.restore()
  }
  else if (kind === 'banner') {
    const chars = [...entry.banner]
    ctx.font = '700 78px "Kaiti SC", STKaiti, KaiTi, BiauKai, "Songti SC", serif'
    const step = (w - 96) / Math.max(1, chars.length - 1)
    chars.forEach((char, i) => {
      ctx.fillText(char, 48 + i * step, h / 2 + 2)
    })
  }
  else {
    const chars = [...(kind === 'upper' ? entry.upper : entry.lower)]
    ctx.font = '700 84px "Kaiti SC", STKaiti, KaiTi, BiauKai, "Songti SC", serif'
    const step = (h - 132) / Math.max(1, chars.length - 1)
    chars.forEach((char, i) => {
      ctx.fillText(char, w / 2, 66 + i * step)
    })
  }

  ctx.shadowColor = 'transparent'
}

function makeScrollFace(kind: ScrollKind, width: number, height: number, entry: CoupletEntry) {
  const material = new MeshLambertMaterial({ color: entry.paper })
  let ctx: CanvasRenderingContext2D | null = null
  let texture: CanvasTexture | null = null
  const [cw, ch] = coupletCanvasSizes[kind]

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    ctx = canvas.getContext('2d')
    if (ctx) {
      paintScroll(ctx, cw, ch, entry, kind)
      texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      material.color.set('#ffffff')
      material.map = texture
    }
  }

  const geometry = new PlaneGeometry(width, height)
  return {
    geometry,
    material,
    update(next: CoupletEntry) {
      if (ctx && texture) {
        paintScroll(ctx, cw, ch, next, kind)
        texture.needsUpdate = true
      }
      else {
        material.color.set(next.paper)
      }
    },
  }
}

export function coupletSet(m: Models, parent: Group, { interactive = false }: { interactive?: boolean, style?: 'classic' | 'silk' | 'festive' } = {}) {
  const initial = aiCouplets[0]
  const frame = group(parent)
  const diamond = group(frame, 0, 1)
  diamond.name = 'couplet-diamond'

  const backing = '#c99a3a'
  m.box(frame, backing, [0, 1.9, 0], [1.15, 0.28, 0.034])
  for (const k of [-1, 1])
    m.box(frame, backing, [k * 0.65, 0.93, 0], [0.258, 1.56, 0.034])
  m.box(diamond, backing, [0, 0, 0], [0.56, 0.56, 0.034]).rotation.z = Math.PI / 4

  // Batch solid backing geometry before attaching dynamic CanvasTexture planes.
  m.batch(frame)
  m.batch(diamond)

  const bannerFace = makeScrollFace('banner', 1.11, 0.246, initial)
  m.mesh(frame, bannerFace.geometry, bannerFace.material, [0, 1.9, 0.019])

  const upperFace = makeScrollFace('upper', 0.228, 1.52, initial)
  m.mesh(frame, upperFace.geometry, upperFace.material, [0.65, 0.93, 0.019])

  const lowerFace = makeScrollFace('lower', 0.228, 1.52, initial)
  m.mesh(frame, lowerFace.geometry, lowerFace.material, [-0.65, 0.93, 0.019])

  const fuFace = makeScrollFace('fu', 0.52, 0.52, initial)
  m.mesh(diamond, fuFace.geometry, fuFace.material, [0, 0, 0.019]).rotation.z = Math.PI / 4

  const faces = [bannerFace, upperFace, lowerFace, fuFace]
  const syncMeta = (entry: CoupletEntry) => {
    parent.userData.coupletId = entry.id
    parent.userData.coupletInk = entry.ink
    parent.userData.coupletProject = entry.project
  }
  syncMeta(initial)

  let current = 0
  let from = 0
  let to = 0
  return (index: number, pulse: number, reduced = false) => {
    const next = ((index % aiCouplets.length) + aiCouplets.length) % aiCouplets.length
    if (interactive && current !== next) {
      const entry = aiCouplets[next]
      for (const face of faces)
        face.update(entry)
      syncMeta(entry)
      from = diamond.rotation.z
      current = next
      to = pulse ? to + Math.PI : 0
    }
    diamond.rotation.z = reduced ? to : MathUtils.lerp(from, to, smooth((1 - pulse) * 1.6))
  }
}

export function cityMilepost(m: Models, parent: Group, city: Exclude<CityId, 'home'>) {
  const wood = '#996041'
  const gold = '#ffc35a'
  const enamel = '#31687a'
  const white = '#fff3ce'
  parent.scale.setScalar(1.18)
  m.box(parent, wood, [0, 0.37, 0], [0.082, 0.74, 0.082], 0.013)
  m.box(parent, wood, [0, 0.695, 0], [0.55, 0.258, 0.105], 0.035)
  m.box(parent, enamel, [0, 0.695, 0.055], [0.494, 0.215, 0.028], 0.013)
  lettering(m)(parent, cities.find(stop => stop.id === city)!.short, white, 0, 0.695, 0.069, 0.18)
  for (const k of [-1, 1])
    m.ball(parent, gold, [k * 0.21, 0.695, 0.073], [0.014, 0.014, 0.01], true)
  if (city === 'town') {
    // Miniature coastal lighthouse & cresting wave for the seaside starting town.
    m.mesh(parent, new CylinderGeometry(0.056, 0.095, 0.34, 16), white, [0, 0.99, 0])
    m.mesh(parent, new CylinderGeometry(0.066, 0.079, 0.09, 16), '#e56254', [0, 0.98, 0])
    m.box(parent, '#ffe892', [0, 1.19, 0], [0.1, 0.09, 0.1], 0.022)
    m.mesh(parent, new CylinderGeometry(0.008, 0.095, 0.11, 14), '#e56254', [0, 1.29, 0])
    m.mesh(parent, new TorusGeometry(0.18, 0.022, 6, 18, Math.PI), '#76dcf2', [0, 0.83, 0.01], [1.18, 0.52, 1])
  }
  else if (city === 'shanghai') {
    for (const k of [-1, 1])
      m.beam(parent, white, [k * 0.117, 0.82, 0], [0, 1, 0], 0.018)
    m.beam(parent, enamel, [0, 0.82, 0], [0, 1.46, 0], 0.016)
    for (const [y, r] of [[0.966, 0.102], [1.23, 0.072], [1.36, 0.026]]) {
      m.ball(parent, '#e56271', [0, y, 0], [r, r, r])
      m.beam(parent, gold, [0, y - 0.01, 0], [0, y + 0.01, 0], r * 1.04)
    }
  }
  else if (city === 'beijing') {
    for (const k of [-1, 1]) {
      m.box(parent, '#ad3234', [k * 0.13, 0.93, 0], [0.046, 0.22, 0.06])
      m.beam(parent, gold, [0, 1.15, 0], [k * 0.267, 1.025, 0], 0.022)
      m.beam(parent, gold, [k * 0.25, 1.025, 0], [k * 0.304, 1.06, 0], 0.021)
    }
    m.mesh(parent, panel([[-0.278, 1.03], [0, 1.15], [0.278, 1.03], [0.21, 0.994], [-0.21, 0.994]], 0.082), '#a92829', [0, 0, -0.041])
    m.ball(parent, '#fa4736', [0, 0.936, 0.026], [0.079, 0.071, 0.066])
    m.box(parent, gold, [0, 0.864, 0.022], [0.044, 0.032, 0.04])
  }
  else if (city === 'hangzhou') {
    m.mesh(parent, new TorusGeometry(0.16, 0.042, 6, 22, Math.PI), white, [0, 0.82, 0], [1.26, 1, 1])
    m.mesh(parent, new TorusGeometry(0.248, 0.012, 5, 22, Math.PI), '#95b6af', [0, 0.82, 0], [1.16, 1, 1])
    for (let i = -2; i <= 2; i++) {
      const y = 0.82 + 0.24 * Math.cos(i * 0.49)
      m.beam(parent, white, [i * 0.115, y - 0.09, 0], [i * 0.115, y + 0.038, 0], 0.014)
    }
  }
  else {
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9
      m.beam(parent, i % 2 ? '#56bec9' : '#cc89bf', [0.13 * Math.cos(a), 0.82, 0.084 * Math.sin(a)], [0.085 * Math.cos(a + 2.58), 1.31, 0.064 * Math.sin(a + 2.58)], 0.01)
    }
    m.beam(parent, gold, [0, 1.294, 0], [0, 1.332, 0], 0.089)
    m.beam(parent, enamel, [0, 1.332, 0], [0, 1.473, 0], 0.012)
  }
  m.batch(parent)
}
