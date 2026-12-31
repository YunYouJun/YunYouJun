import type { Models } from '../models'
import { Color, Group, MathUtils } from 'three'
import { group } from '../models'
import { hair } from './hair'
import { paint } from './ink'
import { sheet, surface } from './shape'

const { sin, cos, PI, sqrt, exp, abs, max } = Math
const { smoothstep, lerp } = MathUtils
export const skin = '#ffe5d6'
export const headHeight = 1.533
const eyeLine = -0.105
const warm = new Color('#ff9982')
const shadow = new Color('#ffa494')
const ink = '#201f32'

function radius(y: number) {
  return sqrt(max(0.00001, 1 - ((y - 0.014) / 0.333) ** 2))
}

function width(y: number) {
  return 0.368 * radius(y) ** 0.84 * (1 - 0.119 * smoothstep(-y, 0.15, 0.319))
}

// The same cheek surface carries the ink, the eyes and the smile at every
// viewing angle. A short bridge and a rounded chin keep the profile readable.
function depth(x: number, y: number, front = true) {
  const u = x / width(y)
  const v = sqrt(max(0, 1 - u * u))
  const z = 0.009 + 0.127 * smoothstep(-y, 0.063, 0.329)
  if (!front)
    return z - 0.309 * radius(y) * v
  const bump = exp(-((x / 0.031) ** 2) - ((y + 0.166) / 0.031) ** 2)
  return z + 0.347 * radius(y) ** 0.81 * v * (1 + 0.27 * u * u) + 0.015 * bump
}

function face(m: Models, head: Group) {
  const faceRows = m.mobile ? 24 : 56
  const faceSides = m.mobile ? 36 : 84
  const shell = surface(faceRows, faceSides, (i, a, p, color) => {
    const y = 0.014 - 0.333 * cos(i * PI / faceRows)
    const x = width(y) * sin(a)
    p.set(x, y, depth(x, y, cos(a) > 0))
    const cheek = exp(-(((abs(x) - 0.234) / 0.071) ** 2) - ((y + 0.183) / 0.033) ** 2)
    const nose = exp(-((x / 0.036) ** 2) - ((y + 0.166) / 0.025) ** 2)
    const chin = smoothstep(-y, 0.278, 0.318)
    const fringe = smoothstep(y, 0.006 + x * 0.096, 0.043 + x * 0.1)
    color.set(skin).lerp(warm, (cheek * 0.56 + nose * 0.23) * max(0, cos(a)))
    color.lerp(shadow, 0.43 * chin + 0.36 * fringe + 0.22 * (1 - max(0, cos(a))))
  })
  m.mesh(head, shell, '#fff', [0, 0, 0])
  for (const k of [-1, 1]) {
    m.ball(head, '#ffdbc9', [k * 0.353, -0.106, 0.058], [0.065, 0.081, 0.051])
    m.ball(head, '#ffb099', [k * 0.372, -0.101, 0.083], [0.027, 0.044, 0.031])
    m.ball(head, '#ffe4d0', [k * 0.359, -0.12, 0.089], [0.019, 0.028, 0.027])
  }
  paint(m, head, { ink: '#4c3442', line: 0.0058, light: 0 })
}

// Draw a tapered brush stroke directly on the curved face, without a texture
// or any dependence on the camera. Coordinates are local to the head.
function features(m: Models, head: Group) {
  const lines = group(head)
  const eyes = group(head, 0, eyeLine)
  eyes.name = 'Blink'

  function strip(parent: Group, side: number, offset: number, from: number, to: number, bottom: (u: number) => number, top: (u: number) => number, tint: string | ((v: number, u: number, c: Color) => void), rows = 2) {
    const cols = m.mobile ? 12 : 26
    const segRows = m.mobile ? Math.max(1, rows > 2 ? Math.ceil(rows / 2) : rows) : rows
    const shape = sheet(cols, segRows, (u, v, p, color) => {
      const t = side > 0 ? u : 1 - u
      const x = side * lerp(from, to, t)
      const y = lerp(bottom(t), top(t), v)
      p.set(x, y - parent.position.y, depth(x, y) + offset)
      if (typeof tint === 'string')
        color.set(tint)
      else
        tint(v, t, color)
    })
    m.mesh(parent, shape, '#fff', [0, 0, 0])
  }

  function stroke(parent: Group, k: number, z: number, from: number, to: number, curve: (t: number) => number, thickness: (t: number) => number, tone: string) {
    const half = (t: number) => 0.00025 + thickness(t) * Math.sin(PI * t) ** 0.62
    strip(parent, k, z, from, to, t => curve(t) - half(t), t => curve(t) + half(t), tone, 1)
  }
  const iris = new Color('#8c624f')
  const amber = new Color('#ffcb80')
  const pearl = new Color('#d4d2e1')
  const arch = (t: number) => max(0, 1 - (2 * t - 1) ** 2) ** 0.6
  const high = (t: number) => eyeLine + 0.057 * arch(t) + 0.021 * t - 0.012
  const low = (t: number) => eyeLine - 0.057 * arch(t) + 0.022 * t - 0.011
  for (const k of [-1, 1]) {
    // Tilted almond opening. Clip the irises to both lids.
    strip(eyes, k, 0.0038, 0.053, 0.259, low, high, (v, _u, c) => c.set('#fffdf3').lerp(pearl, smoothstep(v, 0.63, 0.83) * 0.87), 8)
    for (const [w, h, y, z, colour] of [
      [0.069, 0.082, -0.093, 0.0056, '#292136'],
      [0.061, 0.078, -0.093, 0.0074, 'iris'],
      [0.034, 0.052, -0.089, 0.0092, '#1c1b30'],
    ] as const) {
      const band = (t: number) => sqrt(max(0.00016, 1 - (2 * t - 1) ** 2))
      const u = (t: number) => (0.145 + w * (2 * t - 1) - 0.053) / 0.206
      strip(eyes, k, z, 0.145 - w, 0.145 + w, t => max(low(u(t)), y - h * band(t)), t => Math.min(high(u(t)), y + h * band(t)), colour === 'iris'
        ? (v, u, c) => c.set('#292139').lerp(iris, 1 - smoothstep(v, 0.11, 0.86)).lerp(amber, 0.94 * (1 - smoothstep(v, 0.01, 0.26)) * arch(u))
        : colour, 13)
    }
    for (const [dx, y, size, tint] of [
      [-0.021, -0.083, 0.0155, '#fff'],
      [0.024, -0.121, 0.007, '#fff5ce'],
      [-0.039, -0.104, 0.005, '#bdcffa'],
    ] as const) {
      const x = 0.145 * k + dx
      m.ball(eyes, tint, [x, y - eyeLine, depth(x, y) + 0.011], [size, size * 1.05, size * 0.31])
    }
    stroke(eyes, k, 0.013, 0.048, 0.264, t => high(MathUtils.clamp((t * 0.216 - 0.005) / 0.206, 0, 0.973)) + 0.001 + 0.001 * smoothstep(t, 0.83, 1), t => 0.0065 + 0.008 * t, ink)
    stroke(eyes, k, 0.006, 0.192, 0.255, t => low(0.675 + 0.303 * t), t => 0.002 + 0.003 * t, '#6e4042')
    stroke(lines, k, 0.004, 0.065, 0.254, t => -0.015 + 0.037 * sin(t * 2.15) - 0.002 * t, t => 0.0175 - 0.009 * t, '#282237')
    stroke(lines, k, 0.003, 0.101, 0.228, t => -0.038 + 0.016 * sin(2.39 * t), () => 0.003, '#e29279')
    for (let i = 0; i < 3; i++) {
      const x = 0.217 + i * 0.017
      stroke(lines, k, 0.003, x - 0.005, x + 0.006, t => -0.19 + 0.018 * t + i * 0.003, () => 0.004, '#f6897a')
    }
  }
  stroke(lines, 1, 0.004, -0.012, 0.011, t => -0.176 + 0.006 * t, () => 0.0027, '#d98879')
  stroke(lines, 1, 0.004, -0.058, 0.061, t => -0.232 + 0.012 * (2 * t - 1) ** 2 + 0.009 * t, () => 0.0047, '#803d45')
  const linesMesh = paint(m, lines, { line: 0, light: 0 })
  if (linesMesh)
    linesMesh.castShadow = false
  const eyesMesh = paint(m, eyes, { line: 0, light: 0 })
  if (eyesMesh)
    eyesMesh.castShadow = false
  return eyes
}

export function buildGradCap(m: Models, scale = 1) {
  const cap = group(new Group())
  cap.name = 'GradCap'
  cap.scale.setScalar(scale)
  const navy = '#1f2b3d'
  const trim = '#4ca6ff'
  const gold = '#ffd55a'
  m.box(cap, navy, [0, 0.05, 0], [0.46, 0.12, 0.46], 0.038)
  m.box(cap, trim, [0, 0.008, 0], [0.478, 0.028, 0.478], 0.012)
  const board = group(cap, 0, 0.118, 0)
  board.rotation.y = Math.PI / 4
  m.box(board, navy, [0, 0, 0], [0.66, 0.038, 0.66], 0.014)
  m.box(board, trim, [0, 0.021, 0], [0.59, 0.01, 0.59], 0.004)
  m.ball(cap, gold, [0, 0.148, 0], [0.036, 0.022, 0.036])
  const tassel = group(cap, 0, 0.145, 0)
  tassel.name = 'GradTassel'
  m.beam(tassel, gold, [0, 0, 0], [0.26, -0.02, 0.22], 0.012)
  m.beam(tassel, gold, [0.26, -0.02, 0.22], [0.268, -0.2, 0.22], 0.014)
  m.ball(tassel, gold, [0.268, -0.225, 0.22], [0.032, 0.054, 0.032])
  m.batch(cap)
  m.batch(board)
  m.batch(tassel)
  return { cap, tassel }
}

export function portrait(m: Models, body: Group) {
  const head = group(body, 0, headHeight, 0.016)
  head.name = 'Head'
  face(m, head)
  const eyes = features(m, head)
  hair(m, head)
  const gradCap = buildGradCap(m, 1)
  gradCap.cap.position.set(0, 0.415, -0.005)
  gradCap.cap.rotation.set(-0.04, 0, -0.06)
  gradCap.cap.visible = false
  head.add(gradCap.cap)
  return { head, eyes, gradCap }
}
