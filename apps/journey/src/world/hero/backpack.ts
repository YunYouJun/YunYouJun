import type { Group } from 'three'
import type { Models } from '../models'
import { BoxGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, MathUtils, Vector3 } from 'three'
import { group, randomSource } from '../models'
import { paint } from './ink'
import { sheet, surface } from './shape'

type XYZ = [number, number, number]
const charcoal = '#393b41'
const pewter = '#818184'
const cloudGrey = '#969694'
const graphite = '#505158'
const steel = '#d8d9d7'
const { sin, cos, sign, abs } = Math
const round = (v: number, exponent: number) => sign(v) * abs(v) ** exponent

// Wide woven tape follows the shoulders and the short carrying handle.
function tape(m: Models, bag: Group, guide: XYZ[], width: number, padding: number, paint: string, horizontal = false) {
  const path = new CatmullRomCurve3(guide.map(p => new Vector3(...p)))
  const base = new Color(paint)
  const rows = m.mobile ? 14 : 28
  const sides = m.mobile ? 8 : 16
  const axis = horizontal ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0)
  const sections = Array.from({ length: rows + 1 }, (_, i) => {
    const dir = path.getTangent(i / rows)
    const up = axis.clone().cross(dir).normalize()
    const across = dir.cross(up)
    return { pos: path.getPoint(i / rows), across, up }
  })
  const band = surface(rows, sides, (i, a, p, tint) => {
    const { pos, across, up } = sections[i]
    p.copy(pos).addScaledVector(across, width * round(sin(a), 0.5)).addScaledVector(up, padding * round(cos(a), 0.5))
    const bound = abs(sin(a)) > 0.9
    tint.copy(base).multiplyScalar(bound ? 0.59 : 0.95 + 0.13 * (i % 2))
  })
  m.mesh(bag, band, '#fff', [0, 0, 0])
}

// A single soft-sided case with boxed corners and a continuous zip. The
// mottling is baked into the vertex colours, independent of the source photo.
export function backpack(m: Models, body: Group) {
  const back = group(body, 0, 0.814, -0.298)
  const bag = group(back)
  bag.name = 'Backpack'
  const rng = randomSource(1209)
  const fabric = new Color(cloudGrey)
  const width = 0.221
  const height = 0.265
  // A regular grid gives the weave a consistent scale across the flat faces.
  // Round the eight corners around a smaller box without stretching the yarn.
  const fabricMesh = new BoxGeometry(
    width * 2,
    height * 2,
    0.282,
    m.mobile ? 18 : 49,
    m.mobile ? 24 : 64,
    m.mobile ? 9 : 21,
  )
  const vertices = fabricMesh.attributes.position
  const tints: number[] = []
  const point = new Vector3()
  const centre = new Vector3()
  const radii = new Vector3(0.059, 0.066, 0.041)
  const tint = new Color()
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i)
    centre.set(MathUtils.clamp(point.x, -width + radii.x, width - radii.x), MathUtils.clamp(point.y, -height + radii.y, height - radii.y), MathUtils.clamp(point.z, -0.141 + radii.z, 0.141 - radii.z))
    point.sub(centre).divide(radii).normalize().multiply(radii).add(centre)
    const y = point.y / height
    const warp = 0.039 * sin(point.x * 463 + point.y * 519)
    const light = 0.787 + 0.162 * y + 0.252 * rng() + warp
    tint.copy(fabric).multiplyScalar(light)
    tints.push(tint.r, tint.g, tint.b)
    point.z += y * 0.009 + 0.005 * (point.z / 0.141) * (1 - y * y) * (1 - (point.x / width) ** 2)
    point.x *= 1 - 0.036 * y
    vertices.setXYZ(i, point.x, point.y, point.z)
  }
  fabricMesh.setAttribute('color', new Float32BufferAttribute(tints, 3))
  fabricMesh.computeVertexNormals()
  m.mesh(bag, fabricMesh, '#fff', [0, 0, 0])

  function piping(z: number, thickness: number, extension: number, colour: string) {
    const pipeRows = m.mobile ? 4 : 6
    const pipeSides = m.mobile ? 32 : 80
    const trim = surface(pipeRows, pipeSides, (i, a, p, c) => {
      const ripple = extension + 0.004 * sin(Math.PI * i / pipeRows)
      const x = sign(sin(a)) * (width - radii.x) + sin(a) * (radii.x + ripple)
      const y = sign(cos(a)) * (height - radii.y) + cos(a) * (radii.y + ripple)
      p.set(x * (1 - 0.036 * y / height), y, z + y / height * 0.009 - thickness * (i / pipeRows - 0.5))
      c.set(colour).multiplyScalar(i === 1 || i === pipeRows - 1 ? 1.24 : 1)
    })
    m.mesh(bag, trim, '#fff', [0, 0, 0])
  }
  piping(0.066, 0.052, 0, graphite)
  piping(0.025, 0.026, 0.002, charcoal)
  piping(0.025, 0.006, 0.006, '#66686c')
  piping(0.005, 0.011, 0.002, '#aaaba8')
  piping(-0.089, 0.011, 0, '#5d6067')

  // Recess the teeth between the two folded edges of the outer pocket.
  const seam = 0.02
  const edge = [cloudGrey, '#adadaa', graphite, '#2e3138', '#2e3138', graphite, cloudGrey]
  const seamCols = m.mobile ? 16 : 32
  m.mesh(bag, sheet(seamCols, edge.length - 1, (u, v, p, c) => {
    const x = (u - 0.5) * 0.37
    p.set(x, seam + (0.5 - v) * 0.017, -0.148 + x * x * 0.12)
    c.set(edge[Math.round(v * (edge.length - 1))])
  }), '#fff', [0, 0, 0])
  const toothStep = m.mobile ? 2 : 1
  for (let i = -22; i <= 22; i += toothStep) {
    const x = i * 0.008
    m.box(bag, i % 2 ? graphite : pewter, [x, seam - 0.001, -0.149 + x * x * 0.12], [0.004, 0.002, 0.001])
  }

  // Top grip and its two folded grey fabric anchors.
  tape(m, bag, [[-0.156, 0.214, -0.051], [-0.137, 0.292, -0.051], [-0.081, 0.331, -0.068], [0.092, 0.331, -0.068], [0.14, 0.291, -0.051], [0.16, 0.213, -0.051]], 0.034, 0.012, charcoal, true)
  for (const k of [-1, 1]) {
    m.box(bag, pewter, [k * 0.145, 0.256, -0.056], [0.061, 0.055, 0.081], 0.013).rotation.z = -0.27 * k

    m.box(bag, '#2e3138', [k * 0.018, 0.272, 0.022], [0.03, 0.018, 0.031], 0.006)
    m.box(bag, charcoal, [k * 0.024, 0.272, -0.02], [0.019, 0.01, 0.071], 0.004).rotation.y = -k * 0.16

    const y = k === 1 ? 0.073 : 0.114
    m.box(bag, steel, [k * 0.229, y, 0.028], [0.021, 0.049, 0.025], 0.009)
    m.box(bag, '#292c37', [k * 0.239, y - 0.043, 0.016], [0.015, 0.078, 0.029], 0.006).rotation.x = 0.22
    m.box(bag, steel, [k * 0.249, y - 0.027, 0.021], [0.006, 0.02, 0.011])
  }
  const finish = { line: 0.0032, ink: '#282d40', light: 0.82 }
  paint(m, bag, finish)

  // Keep the shoulder loops separate so they can lie flat against the hanging bag.
  const straps = group(bag)
  straps.name = 'ShoulderStraps'
  for (const k of [-1, 1]) {
    const x = 0.179 * k
    tape(m, straps, [[x * 0.73, 0.191, 0.107], [x, 0.282, 0.209], [x, 0.309, 0.33], [x * 0.97, 0.236, 0.429], [x * 0.97, 0.133, 0.462], [x * 1.14, -0.038, 0.439]], 0.038, 0.015, pewter)
    tape(m, straps, [[x * 1.13, -0.011, 0.439], [k * 0.246, -0.085, 0.396], [k * 0.245, -0.144, 0.235], [k * 0.188, -0.205, 0.076]], 0.022, 0.009, graphite)
    m.box(straps, charcoal, [x * 1.082, 0.015, 0.461], [0.073, 0.061, 0.025], 0.011).rotation.z = 0.21 * k
    m.box(straps, '#b8b9bd', [x * 1.082, 0.02, 0.473], [0.05, 0.011, 0.006]).rotation.z = 0.21 * k
  }
  paint(m, straps, finish)

  function hang(mount = back) {
    if (bag.parent === mount)
      return
    mount.add(bag)
    if (mount === back) {
      straps.position.z = 0
      straps.scale.setScalar(1)
    }
    else {
      straps.position.z = 0.12
      straps.scale.set(0.85, 0.8, 0.13)
    }
  }

  const slider = group(bag, 0.135, seam, -0.155)
  slider.name = 'PocketSlider'
  m.box(slider, '#292c32', [0, 0, 0], [0.028, 0.018, 0.015], 0.005)
  m.box(slider, steel, [0, 0, -0.009], [0.013, 0.008, 0.008], 0.003)
  const sliderMesh = paint(m, slider, { line: 0.001 })
  if (sliderMesh)
    sliderMesh.castShadow = false
  const pull = group(slider, 0, 0, -0.013)
  pull.name = 'PocketPull'
  m.box(pull, '#25272e', [0, -0.024, 0], [0.013, 0.048, 0.007], 0.003)
  m.box(pull, pewter, [0, -0.009, -0.004], [0.005, 0.01, 0.002])
  const pullMesh = paint(m, pull, { line: 0.001 })
  if (pullMesh)
    pullMesh.castShadow = false

  // The open section grows from the left stop to just behind the slider.
  // A single folded sheet runs from the dark lining over the lip to the shell.
  const pocket = group(bag, 0.135, seam - 0.002, -0.15)
  pocket.name = 'PocketMouth'
  const folds = [
    [0, 0, '#23242a'],
    [0.012, 0.004, '#39383b'],
    [0.026, 0.014, '#ffe4b5'],
    [0.034, 0.023, '#504944'],
    [0.039, 0.033, '#292a30'],
    [0.044, 0.036, '#b7b6b3'],
    [0.053, 0.035, cloudGrey],
    [0.107, -0.012, pewter],
  ] as const
  m.mesh(pocket, sheet(seamCols, folds.length - 1, (u, v, p, c) => {
    const [drop, depth, colour] = folds[Math.round(v * (folds.length - 1))]
    const arc = Math.sin(u * Math.PI)
    p.set((u - 1) * 0.29, -drop * arc, -depth * arc)
    c.set(colour).multiplyScalar(0.4 + 0.6 * arc)
  }), '#fff', [0, 0, 0])
  const pocketMesh = paint(m, pocket, { line: 0, light: 0 })
  if (pocketMesh)
    pocketMesh.castShadow = false

  function zip(open: number, time: number) {
    slider.position.x = 0.135 - 0.29 * open
    pull.rotation.z = 0.23 + Math.sin(open * Math.PI) * (0.38 + 0.19 * sin(time * 24 + open * 10))
    pocket.visible = open > 0
    pocket.scale.setScalar(open)
  }
  zip(0, 0)
  return { zip, hang }
}
