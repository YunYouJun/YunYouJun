import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  MathUtils,
  MeshLambertMaterial,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
} from 'three'
import { cottageBounds } from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { group } from './models'
import { acBody, halo } from './parts'

const plaster = '#f8efe0'
const plasterDim = '#ede2cf'
const stone = '#c6baa6'
const stepStone = '#d9cbb5'
const oak = '#d7b387'
const oakTrim = '#c9a074'
const cedar = '#c99667'
const walnut = '#8e5c3e'
const iron = '#384a5c'
const slate = '#4d7291'
const slateSeam = '#7198b8'
const brass = '#dfa657'
const sage = '#8fc4b2'
const skyGlow = '#8ac4f5'
const peachGlow = '#f7c9a8'

interface RailingOptions {
  xLeft: number
  zFront: number
  yBottom: number
  yTop: number
  radius: number
  startZ?: number
  cx?: number
  cz?: number
}

function shapePoint(s: Shape, x: number, z: number, move = false) {
  // Shape coords (x, -z) rotated -Math.PI/2 around X map to world (x, y, z).
  if (move)
    s.moveTo(x, -z)
  else
    s.lineTo(x, -z)
}

function makeSlab(m: Models, parent: Group, shape: Shape, depth: number, color: string, y: number) {
  const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })
  geo.rotateX(-Math.PI / 2)
  const mesh = m.mesh(parent, geo, color, [0, y, 0])
  mesh.userData.ownedGeo = true
  return mesh
}

function makeFootprintShape(inset = 0) {
  const s = new Shape()
  const e = inset
  shapePoint(s, -2.68 + e, 1.28 - e, true)
  shapePoint(s, -2.68 + e, -1.04 + e)
  shapePoint(s, -1.52 + e, -1.04 + e)
  shapePoint(s, -1.52 + e, -1.72 + e)
  shapePoint(s, 2.26 - e, -1.72 + e)
  shapePoint(s, 2.26 - e, -1.24 - e)
  // East bay footing
  shapePoint(s, 2.68 - e, -1.24 + e)
  shapePoint(s, 2.68 - e, -0.32 - e)
  shapePoint(s, 2.26 - e, -0.32 + e)
  shapePoint(s, 2.26 - e, 1.28 - e)
  // South Master bay footing
  shapePoint(s, 2.14 - e, 1.28 - e)
  shapePoint(s, 2.14 - e, 1.68 - e)
  shapePoint(s, 1.28 + e, 1.68 - e)
  shapePoint(s, 1.28 + e, 1.28 - e)
  // Curved south-east balcony deck
  shapePoint(s, 1.14 - e, 1.28 - e)
  shapePoint(s, 1.14 - e, 1.56)
  const r = Math.max(0.08, 0.54 - e)
  s.absarc(0.6, -1.56, r, 0, -Math.PI / 2, true)
  shapePoint(s, -1.06 + e, 2.1 - e)
  shapePoint(s, -1.06 + e, 1.28 - e)
  s.closePath()
  return s
}

function makeBalconyDeckShape(inset = 0) {
  const s = new Shape()
  const e = inset
  shapePoint(s, -1.06 + e, 1.24, true)
  shapePoint(s, 1.14 - e, 1.24)
  shapePoint(s, 1.14 - e, 1.56)
  const r = Math.max(0.08, 0.54 - e)
  s.absarc(0.6, -1.56, r, 0, -Math.PI / 2, true)
  shapePoint(s, -1.06 + e, 2.1 - e)
  s.closePath()
  return s
}

function makeCanopyShape() {
  const s = new Shape()
  shapePoint(s, -2.42, 1.12, true)
  shapePoint(s, 1.22, 1.12)
  shapePoint(s, 1.22, 1.56)
  s.absarc(0.6, -1.56, 0.62, 0, -Math.PI / 2, true)
  shapePoint(s, -2.42, 2.18)
  s.closePath()
  return s
}

function makeNameplateMaterial() {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 700
    canvas.height = 200
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff8ea'
      ctx.fillRect(0, 0, 700, 200)
      ctx.strokeStyle = '#c8a67b'
      ctx.lineWidth = 10
      ctx.strokeRect(10, 10, 680, 180)
      // Tiny sky-blue cloud emblem
      ctx.fillStyle = '#4daeff'
      ctx.beginPath()
      ctx.arc(88, 108, 22, 0, Math.PI * 2)
      ctx.arc(116, 90, 28, 0, Math.PI * 2)
      ctx.arc(146, 108, 20, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(88, 104, 58, 26)
      ctx.fillStyle = '#243242'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.font = '700 58px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
      ctx.fillText('05 · 自己的小家', 194, 102, 468)
      const map = new CanvasTexture(canvas)
      map.colorSpace = SRGBColorSpace
      map.anisotropy = 4
      return new MeshLambertMaterial({ color: '#ffffff', map, transparent: true, opacity: 1 })
    }
  }
  return new MeshLambertMaterial({ color: plaster, transparent: true, opacity: 1 })
}

function preserveMesh(mesh: ReturnType<Models['mesh']>) {
  mesh.userData.preserveMaterial = true
  mesh.castShadow = false
  return mesh
}

function addBalconyRailing(
  m: Models,
  solid: Group,
  glassGroup: Group,
  glassMat: MeshLambertMaterial,
  opts: RailingOptions,
) {
  const { xLeft, zFront, yBottom, yTop, radius, startZ = 1.28, cx = 0.6, cz = 1.56 } = opts
  const pts: [number, number][] = [
    [xLeft, startZ],
    [xLeft, zFront],
    [cx, zFront],
  ]
  const arcSteps = 6
  for (let i = 1; i <= arcSteps; i++) {
    const a = Math.PI / 2 - (Math.PI / 2) * (i / arcSteps)
    pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius])
  }
  pts.push([cx + radius, startZ])

  const railH = yTop - yBottom
  const yMid = (yBottom + yTop) / 2

  for (let i = 0; i < pts.length; i++) {
    const [px, pz] = pts[i]
    m.beam(solid, iron, [px, yBottom, pz], [px, yTop, pz], 0.024)
    if (i === pts.length - 1)
      continue
    const [nx, nz] = pts[i + 1]
    const dx = nx - px
    const dz = nz - pz
    const len = Math.hypot(dx, dz)
    const mx = (px + nx) / 2
    const mz = (pz + nz) / 2
    const angle = Math.atan2(-dz, dx)

    const pane = m.box(glassGroup, glassMat, [mx, yMid, mz], [Math.max(0.02, len - 0.02), railH - 0.08, 0.024])
    pane.rotation.y = angle
    preserveMesh(pane)

    const bottomRail = m.box(solid, iron, [mx, yBottom + 0.03, mz], [len + 0.02, 0.04, 0.04])
    bottomRail.rotation.y = angle
    const topBar = m.box(solid, iron, [mx, yTop, mz], [len + 0.02, 0.036, 0.044])
    topBar.rotation.y = angle
    const oakCap = m.box(solid, oak, [mx, yTop + 0.032, mz], [len + 0.03, 0.032, 0.068])
    oakCap.rotation.y = angle
  }
}

export function buildMyHomeExterior(m: Models, root: Group): { house: Group, roof: Group, update: (t: number, game: Journey, reduced?: boolean) => void } {
  const house = group(root)
  house.name = 'MyHomeExterior'
  house.rotation.y = cottageBounds.yaw
  const roof = group(house)
  const glassGroup = group(house)
  glassGroup.name = 'MyHomeGlass'
  const roofGlassGroup = group(roof)
  roofGlassGroup.name = 'MyHomeSkylight'

  const railGlass = new MeshLambertMaterial({ color: '#bce8ff', transparent: true, opacity: 0.4, depthWrite: false })
  const doorGlass = new MeshLambertMaterial({ color: '#c4ecff', transparent: true, opacity: 0.3, depthWrite: false })
  const bayGlass = new MeshLambertMaterial({ color: '#cceeff', transparent: true, opacity: 0.34, depthWrite: false })
  const windowGlass = new MeshLambertMaterial({ color: '#d8f1ff', transparent: true, opacity: 0.36, depthWrite: false, side: DoubleSide })
  const warmWindowMat = new MeshLambertMaterial({ color: '#ffebb8', emissive: '#ffbe55', emissiveIntensity: 0.08, transparent: true, opacity: 1 })
  const clerestoryMat = new MeshLambertMaterial({ color: '#fff3b8', emissive: '#ffc45e', emissiveIntensity: 0.12, transparent: true, opacity: 1 })
  const monitorMat = new MeshLambertMaterial({ color: '#a8e4ff', emissive: '#58c4ff', emissiveIntensity: 0.16, transparent: true, opacity: 1 })
  const lampMat = new MeshLambertMaterial({ color: '#ffeca8', emissive: '#ffb845', emissiveIntensity: 0.18, transparent: true, opacity: 1 })

  // 1. Stepped foundation plinth & 1F curved balcony slab
  makeSlab(m, house, makeFootprintShape(0), 0.46, stone, -0.24)
  makeSlab(m, house, makeFootprintShape(-0.02), 0.04, walnut, 0.22)
  makeSlab(m, house, makeBalconyDeckShape(0.03), 0.022, '#f3e8d6', 0.255)
  for (let i = -3; i <= 3; i++)
    m.box(house, '#dfd0ba', [i * 0.28, 0.278, 1.66], [0.01, 0.004, 0.8])
  for (let i = 0; i <= 2; i++)
    m.box(house, '#dfd0ba', [0.02, 0.278, 1.44 + i * 0.24], [1.96, 0.004, 0.01])

  // Front-left entry porch & two pale-stone steps meeting the footpath
  m.box(house, stone, [-1.72, 0.0, 1.62], [1.14, 0.46, 0.68], 0.03)
  m.box(house, oakTrim, [-1.72, 0.24, 1.62], [1.18, 0.04, 0.72], 0.02)
  m.box(house, stepStone, [-1.72, 0.11, 2.09], [1.06, 0.15, 0.26], 0.025)
  m.box(house, oak, [-1.72, 0.19, 2.2], [1.06, 0.022, 0.05])
  m.box(house, stepStone, [-1.72, 0.0, 2.27], [1.14, 0.12, 0.22], 0.025)
  m.box(house, oak, [-1.72, 0.065, 2.36], [1.14, 0.02, 0.04])

  // 2. 1F stepped exterior walls (y = 0.24 .. 2.46) with recessed living-room alcove
  m.box(house, plaster, [-2.06, 1.35, 0.11], [1.14, 2.22, 2.26], 0.05)
  m.box(house, plaster, [0.36, 1.35, -0.46], [3.74, 2.22, 2.44], 0.05)
  m.box(house, plaster, [1.57, 1.35, 1.0], [1.3, 2.22, 0.48], 0.04)
  m.box(house, plaster, [-1.22, 1.35, 1.0], [0.56, 2.22, 0.48], 0.03)
  m.box(house, plaster, [-0.01, 2.34, 1.0], [1.88, 0.24, 0.48], 0.02)
  // 1F base skirting & crisp vertical oak corner pilasters
  m.box(house, oakTrim, [-2.06, 0.3, 0.11], [1.18, 0.12, 2.3], 0.015)
  m.box(house, oakTrim, [0.36, 0.3, -0.46], [3.78, 0.12, 2.48], 0.015)
  for (const [cx, cz] of [[-2.62, 1.24], [-2.62, -1.02], [-1.5, -1.68], [2.22, -1.68], [2.22, 1.24], [-0.94, 1.24], [0.92, 1.24]])
    m.box(house, oakTrim, [cx, 1.35, cz], [0.11, 2.22, 0.11], 0.02)

  // 1F living-room alcove interior: sage sofa, coffee table, chilled watermelon platter, warm pendant
  preserveMesh(m.box(glassGroup, warmWindowMat, [-0.01, 1.25, 0.78], [1.84, 1.94, 0.05]))
  m.box(house, '#e8cfa6', [-0.01, 0.29, 1.02], [1.84, 0.04, 0.48])
  m.box(house, sage, [-0.32, 0.56, 0.92], [0.84, 0.38, 0.26], 0.06)
  m.box(house, '#fff6e6', [-0.52, 0.78, 0.87], [0.22, 0.22, 0.09], 0.03)
  m.box(house, '#ffc68e', [-0.1, 0.77, 0.88], [0.2, 0.2, 0.08], 0.03)
  m.box(house, oak, [0.18, 0.42, 1.06], [0.5, 0.08, 0.24], 0.02)
  // Tiny watermelon platter echo from homeInterior.ts
  m.beam(house, '#fffdfa', [0.2, 0.46, 1.06], [0.2, 0.49, 1.06], 0.095)
  m.ball(house, '#e85a4f', [0.18, 0.51, 1.06], [0.065, 0.036, 0.05])
  m.ball(house, '#5d9e59', [0.23, 0.5, 1.07], [0.05, 0.028, 0.04])
  m.beam(house, iron, [-0.04, 1.88, 1.02], [-0.04, 2.22, 1.02], 0.014)
  preserveMesh(m.ball(glassGroup, lampMat, [-0.04, 1.8, 1.02], [0.135, 0.095, 0.135]))

  // 1F walnut entry door, Fu diamond, mat & brass porch sconce
  m.box(house, walnut, [-1.72, 1.18, 1.25], [0.94, 1.88, 0.12], 0.03)
  m.box(house, '#ae7650', [-1.72, 1.16, 1.3], [0.78, 1.76, 0.04], 0.02)
  for (const py of [0.72, 1.54])
    m.box(house, '#996240', [-1.72, py, 1.325], [0.58, 0.58, 0.02], 0.012)
  m.box(house, '#cc4533', [-1.72, 1.44, 1.345], [0.22, 0.22, 0.016]).rotation.z = Math.PI / 4
  m.box(house, '#f5d073', [-1.72, 1.44, 1.356], [0.09, 0.09, 0.012]).rotation.z = Math.PI / 4
  m.ball(house, brass, [-1.42, 1.06, 1.345], [0.048, 0.048, 0.055])
  m.box(house, '#cd9263', [-1.72, 0.268, 1.62], [0.84, 0.022, 0.36], 0.012)
  for (let i = -2; i <= 2; i++)
    m.box(house, '#efc48b', [-1.72 + i * 0.15, 0.28, 1.62], [0.05, 0.004, 0.28])
  m.beam(house, iron, [-2.22, 1.76, 1.23], [-2.22, 1.76, 1.4], 0.02)
  m.mesh(house, new CylinderGeometry(0.05, 0.095, 0.08, 12), iron, [-2.22, 1.7, 1.4])
  preserveMesh(m.ball(glassGroup, lampMat, [-2.22, 1.6, 1.4], [0.075, 0.105, 0.075]))

  // 1F sliding glass doors & curved balcony railing
  for (const mx of [-0.94, -0.32, 0.3, 0.92])
    m.box(house, iron, [mx, 1.25, 1.23], [0.05, 1.94, 0.065])
  m.box(house, iron, [-0.01, 2.2, 1.23], [1.91, 0.06, 0.075])
  m.box(house, iron, [-0.01, 0.3, 1.23], [1.91, 0.05, 0.075])
  preserveMesh(m.box(glassGroup, doorGlass, [-0.01, 1.25, 1.23], [1.84, 1.86, 0.026]))

  addBalconyRailing(m, house, glassGroup, railGlass, {
    xLeft: -1.03,
    zFront: 2.07,
    yBottom: 0.28,
    yTop: 1.04,
    radius: 0.51,
    startZ: 1.28,
  })

  // 1F balcony props: front-load washer, laundry basket, corner leafy plant
  m.box(house, '#f4f8fa', [-0.8, 0.56, 1.64], [0.44, 0.56, 0.44], 0.035)
  m.box(house, '#d6e0e6', [-0.8, 0.78, 1.855], [0.36, 0.07, 0.02])
  m.beam(house, iron, [-0.8, 0.53, 1.85], [-0.8, 0.53, 1.88], 0.145)
  m.beam(house, '#6b94ad', [-0.8, 0.53, 1.87], [-0.8, 0.53, 1.89], 0.11)
  m.beam(house, '#cfa373', [-0.4, 0.28, 1.82], [-0.4, 0.5, 1.82], 0.13)
  m.ball(house, '#fff4df', [-0.4, 0.51, 1.82], [0.115, 0.05, 0.11])
  m.mesh(house, new CylinderGeometry(0.16, 0.115, 0.28, 14), '#ce805d', [0.72, 0.42, 1.62])
  for (let i = 0; i < 8; i++) {
    const a = i * 2.35
    const r = 0.18 - i * 0.01
    const lx = 0.72 + Math.cos(a) * r
    const lz = 1.62 + Math.sin(a) * r
    const ly = 0.62 + i * 0.052
    m.beam(house, '#56835b', [0.72, 0.54, 1.62], [lx, ly, lz], 0.011)
    m.ball(house, ['#498965', '#78ac69', '#9dc977'][i % 3], [lx, ly, lz], [0.075, 0.15, 0.048], true).rotation.set(0, -a, -1.05 + i * 0.06, 'YXZ')
  }

  // 1F South Master Bedroom bay window (sky-blue glow & cushion)
  m.box(house, plaster, [1.72, 0.62, 1.46], [0.96, 0.14, 0.46], 0.025)
  m.box(house, oakTrim, [1.72, 0.53, 1.46], [0.92, 0.05, 0.42], 0.015)
  m.box(house, plaster, [1.72, 2.18, 1.46], [0.98, 0.12, 0.48], 0.025)
  m.box(house, slate, [1.72, 2.26, 1.47], [1.02, 0.06, 0.52], 0.02)
  for (const sx of [1.28, 2.16])
    m.box(house, plasterDim, [sx, 1.4, 1.46], [0.1, 1.46, 0.44], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [1.72, 1.4, 1.28], [0.78, 1.34, 0.06]))
  m.box(house, skyGlow, [1.72, 0.77, 1.47], [0.76, 0.15, 0.34], 0.04)
  m.box(house, iron, [1.72, 1.4, 1.67], [0.045, 1.46, 0.05])
  m.box(house, iron, [1.72, 0.69, 1.67], [0.84, 0.05, 0.06])
  m.box(house, iron, [1.72, 2.12, 1.67], [0.84, 0.05, 0.06])
  preserveMesh(m.box(glassGroup, bayGlass, [1.72, 1.4, 1.66], [0.78, 1.39, 0.024]))

  // 1F East garden casement window & AC outdoor unit #1
  m.box(house, iron, [2.23, 1.42, -0.78], [0.045, 1.1, 0.88], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [2.255, 1.42, -0.78], [0.02, 0.96, 0.74]))
  m.box(house, oakTrim, [2.27, 0.85, -0.78], [0.12, 0.06, 0.96], 0.015)
  const ac1 = group(house, 2.34, 1.84, 0.62)
  ac1.rotation.y = Math.PI / 2
  ac1.scale.setScalar(0.68)
  acBody(m, ac1)

  // 1F West kitchen/bathroom windows & continuous downspout to 2F eaves
  m.box(house, iron, [-2.63, 1.38, 0.42], [0.045, 0.88, 0.78], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [-2.655, 1.38, 0.42], [0.02, 0.76, 0.66]))
  m.box(house, sage, [-2.66, 0.92, 0.42], [0.1, 0.07, 0.86], 0.02)
  m.box(house, iron, [-2.63, 1.84, -0.52], [0.045, 0.5, 0.54], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [-2.655, 1.84, -0.52], [0.02, 0.38, 0.42]))
  m.beam(house, iron, [-2.66, 0.24, 1.2], [-2.66, 2.48, 1.2], 0.036)
  m.beam(house, iron, [-2.4, 2.66, 1.08], [-2.4, 4.52, 1.08], 0.032)

  // 1F North rear garden window & tall stairwell vertical slit window linking 1F -> 2F
  m.box(house, iron, [0.15, 1.47, -1.69], [1.46, 1.02, 0.045], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [0.15, 1.47, -1.715], [1.34, 0.88, 0.02]))
  m.box(house, iron, [1.58, 2.5, -1.69], [0.46, 2.5, 0.045], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [1.58, 2.5, -1.715], [0.34, 2.36, 0.02]))

  // 3. Inter-floor slab, 2F cedar sun-terrace deck & "05 · 自己的小家" signboard
  makeSlab(m, house, makeCanopyShape(), 0.1, oak, 2.46)
  makeSlab(m, house, makeCanopyShape(), 0.06, slate, 2.56)
  makeSlab(m, house, makeCanopyShape(), 0.05, '#e2be92', 2.62)
  for (let cx = -2.26; cx <= 0.96; cx += 0.36)
    m.box(house, oakTrim, [cx, 2.44, 1.64], [0.08, 0.045, 0.88], 0.01)
  for (let i = 0; i <= 3; i++)
    m.box(house, '#c7a074', [-0.62, 2.672, 1.32 + i * 0.24], [3.46, 0.004, 0.01])

  // Two slender charcoal-iron columns supporting the 2F terrace slab
  m.beam(house, iron, [-2.22, 0.25, 1.9], [-2.22, 2.48, 1.9], 0.038)
  m.beam(house, iron, [0.6, 1.04, 2.07], [0.6, 2.48, 2.07], 0.038)

  // Hanging globe lantern beneath the 1F balcony soffit
  m.beam(house, iron, [-0.08, 2.28, 1.66], [-0.08, 2.46, 1.66], 0.014)
  preserveMesh(m.ball(glassGroup, lampMat, [-0.08, 2.22, 1.66], [0.095, 0.09, 0.095]))

  // Nameplate mounted cleanly on the inter-floor terrace front fascia
  m.box(house, walnut, [-1.72, 2.58, 2.19], [0.82, 0.26, 0.042], 0.015)
  preserveMesh(m.mesh(glassGroup, new PlaneGeometry(0.76, 0.21), makeNameplateMaterial(), [-1.72, 2.58, 2.214]))

  // 4. 2F setback sunlit studio loft, curved sky-terrace & east peach-tree bay window
  // NW setback west wing (x ∈ [-2.36, -1.48], z ∈ [-0.98, +1.12])
  m.box(house, plaster, [-1.92, 3.59, 0.07], [0.88, 1.9, 2.1], 0.04)
  // Core north/back volume behind 2F studio shadow-box (x ∈ [-1.48, +2.16], z ∈ [-1.62, +0.68])
  m.box(house, plaster, [0.34, 3.59, -0.47], [3.64, 1.9, 2.3], 0.05)
  // Left pier flanking studio panoramic glass (x ∈ [-1.48, -1.20], z ∈ [+0.68, +1.12])
  m.box(house, plaster, [-1.34, 3.59, 0.9], [0.28, 1.9, 0.44], 0.025)
  // Right front bedroom wall (x ∈ [+0.92, +2.16], z ∈ [+0.68, +1.12])
  m.box(house, plaster, [1.54, 3.59, 0.9], [1.24, 1.9, 0.44], 0.035)
  // Lintel beam above 2F studio sliding glass (y ∈ [4.30, 4.54])
  m.box(house, plaster, [-0.14, 4.42, 0.9], [2.14, 0.24, 0.44], 0.02)
  // 2F oak cornice trim & vertical corner pilasters
  m.box(house, oakTrim, [0.34, 4.5, -0.25], [3.7, 0.08, 2.78], 0.02)
  m.box(house, oakTrim, [-1.92, 4.5, 0.07], [0.94, 0.08, 2.16], 0.02)
  for (const [cx, cz] of [[-2.36, 1.12], [-2.36, -0.98], [-1.48, -1.62], [2.16, -1.62], [2.16, 1.12], [-1.2, 1.12], [0.92, 1.12]])
    m.box(house, oakTrim, [cx, 3.59, cz], [0.1, 1.9, 0.1], 0.02)

  // Warm vertical cedar timber louver accent slats on front-left 2F studio facade
  for (let i = 0; i < 6; i++)
    m.box(house, cedar, [-2.26 + i * 0.165, 3.59, 1.14], [0.068, 1.74, 0.055], 0.012)

  // 2F recessed studio interior shadow-box: oak desk, glowing dual monitors, brass lamp & calligraphy bar
  preserveMesh(m.box(glassGroup, warmWindowMat, [-0.14, 3.52, 0.7], [2.1, 1.56, 0.05]))
  m.box(house, '#e8cfa6', [-0.14, 2.74, 0.9], [2.1, 0.04, 0.42])
  m.box(house, oak, [-0.12, 3.16, 0.88], [1.46, 0.07, 0.24], 0.018)
  for (const lx of [-0.76, 0.52])
    m.box(house, walnut, [lx, 2.95, 0.88], [0.06, 0.4, 0.2])
  // Dual glowing sky-blue monitors in the 2F studio
  m.box(house, iron, [-0.36, 3.44, 0.84], [0.46, 0.28, 0.04], 0.012)
  preserveMesh(m.box(glassGroup, monitorMat, [-0.36, 3.44, 0.865], [0.4, 0.22, 0.02]))
  m.box(house, iron, [0.18, 3.44, 0.84], [0.42, 0.28, 0.04], 0.012)
  preserveMesh(m.box(glassGroup, monitorMat, [0.18, 3.44, 0.865], [0.36, 0.22, 0.02]))
  // Miniature calligraphy plaque above monitors & warm desk lamp
  m.box(house, walnut, [-0.1, 3.86, 0.74], [0.96, 0.24, 0.03], 0.01)
  m.box(house, '#fff8ea', [-0.1, 3.86, 0.758], [0.88, 0.18, 0.015])
  m.beam(house, brass, [-0.72, 3.2, 0.9], [-0.72, 3.46, 0.9], 0.014)
  preserveMesh(m.ball(glassGroup, lampMat, [-0.72, 3.49, 0.9], [0.08, 0.065, 0.08]))

  // 2F panoramic 3-panel sliding glass doors
  for (const mx of [-1.2, -0.49, 0.21, 0.92])
    m.box(house, iron, [mx, 3.52, 1.11], [0.048, 1.58, 0.065])
  m.box(house, iron, [-0.14, 4.29, 1.11], [2.16, 0.055, 0.075])
  m.box(house, iron, [-0.14, 2.75, 1.11], [2.16, 0.05, 0.075])
  preserveMesh(m.box(glassGroup, doorGlass, [-0.14, 3.52, 1.11], [2.06, 1.5, 0.024]))

  // 2F right front window above 1F master bay window (warm glow seated cleanly in front of dark frame backing)
  m.box(house, iron, [1.64, 3.63, 1.115], [0.78, 1.22, 0.045], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [1.64, 3.63, 1.14], [0.68, 1.1, 0.02]))
  m.box(house, peachGlow, [1.64, 3.16, 1.15], [0.68, 0.12, 0.03])
  m.box(house, iron, [1.64, 3.63, 1.158], [0.036, 1.18, 0.024])
  preserveMesh(m.box(glassGroup, bayGlass, [1.64, 3.63, 1.152], [0.68, 1.1, 0.018]))

  // 2F East Bedroom-B projecting bay window (facing the pink peach tree!)
  m.box(house, plaster, [2.4, 2.94, -0.76], [0.48, 0.14, 0.96], 0.025)
  m.box(house, oakTrim, [2.4, 2.85, -0.76], [0.44, 0.05, 0.92], 0.015)
  m.box(house, plaster, [2.4, 4.34, -0.76], [0.5, 0.12, 0.98], 0.025)
  m.box(house, slate, [2.41, 4.42, -0.76], [0.54, 0.055, 1.02], 0.02)
  for (const sz of [-1.2, -0.32])
    m.box(house, plasterDim, [2.4, 3.64, sz], [0.46, 1.28, 0.1], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [2.2, 3.64, -0.76], [0.06, 1.24, 0.78]))
  m.box(house, peachGlow, [2.41, 3.09, -0.76], [0.34, 0.15, 0.76], 0.04)
  m.box(house, iron, [2.63, 3.64, -0.76], [0.05, 1.28, 0.042])
  m.box(house, iron, [2.63, 3.02, -0.76], [0.06, 0.05, 0.84])
  m.box(house, iron, [2.63, 4.26, -0.76], [0.06, 0.05, 0.84])
  preserveMesh(m.box(glassGroup, bayGlass, [2.62, 3.64, -0.76], [0.024, 1.22, 0.78]))

  // 2F AC outdoor unit #2 on east gable
  const ac2 = group(house, 2.26, 3.84, 0.54)
  ac2.rotation.y = Math.PI / 2
  ac2.scale.setScalar(0.64)
  acBody(m, ac2)

  // 2F curved glass sky-terrace railing wrapping the full upper deck
  addBalconyRailing(m, house, glassGroup, railGlass, {
    xLeft: -2.32,
    zFront: 2.06,
    yBottom: 2.66,
    yTop: 3.4,
    radius: 0.5,
    startZ: 1.14,
  })

  // 2F terrace props: oak bistro table, porcelain mug, sage lounge chair, corner flower planter & brass sconce
  m.beam(house, walnut, [-1.46, 2.67, 1.62], [-1.46, 2.95, 1.62], 0.032)
  m.beam(house, oak, [-1.46, 2.95, 1.62], [-1.46, 2.99, 1.62], 0.21)
  m.beam(house, '#fffdfa', [-1.42, 2.99, 1.58], [-1.42, 3.06, 1.58], 0.034)
  // Terrace wooden lounge chair with sage cushion
  m.box(house, oak, [-1.88, 2.86, 1.66], [0.36, 0.06, 0.34], 0.02)
  m.box(house, sage, [-1.88, 2.91, 1.66], [0.32, 0.055, 0.3], 0.02)
  m.box(house, oak, [-2.03, 3.05, 1.66], [0.06, 0.36, 0.34], 0.02)
  for (const lz of [1.52, 1.8]) {
    for (const lx of [-2.02, -1.74])
      m.beam(house, walnut, [lx, 2.67, lz], [lx, 2.85, lz], 0.02)
  }
  // Curved-corner wooden planter box with leafy greenery & cream blossoms
  m.box(house, cedar, [0.68, 2.82, 1.62], [0.44, 0.3, 0.38], 0.025)
  m.box(house, '#5d4232', [0.68, 2.96, 1.62], [0.38, 0.03, 0.32])
  for (let i = 0; i < 7; i++) {
    const a = i * 2.15
    const rx = 0.68 + Math.cos(a) * (0.1 + (i % 2) * 0.06)
    const rz = 1.62 + Math.sin(a) * (0.08 + (i % 2) * 0.05)
    m.ball(house, ['#498965', '#78ac69', '#9dc977'][i % 3], [rx, 3.06 + (i % 3) * 0.055, rz], [0.09, 0.12, 0.075], true)
    if (i % 2 === 0)
      m.ball(house, '#fff8e8', [rx + 0.03, 3.16 + (i % 2) * 0.04, rz + 0.02], [0.04, 0.038, 0.04])
  }
  // 2F warm brass sconce lantern
  m.beam(house, iron, [-1.32, 3.74, 1.12], [-1.32, 3.74, 1.28], 0.018)
  m.mesh(house, new CylinderGeometry(0.045, 0.085, 0.075, 12), iron, [-1.32, 3.68, 1.28])
  preserveMesh(m.ball(glassGroup, lampMat, [-1.32, 3.59, 1.28], [0.068, 0.095, 0.068]))

  // 2F West & North windows
  m.box(house, iron, [-2.37, 3.62, -0.18], [0.045, 1.0, 0.84], 0.02)
  preserveMesh(m.box(glassGroup, warmWindowMat, [-2.395, 3.62, -0.18], [0.02, 0.88, 0.72]))
  m.box(house, sage, [-2.4, 3.1, -0.18], [0.1, 0.07, 0.92], 0.02)
  m.box(house, iron, [0.0, 3.77, -1.63], [1.76, 0.78, 0.045], 0.02)
  preserveMesh(m.box(glassGroup, monitorMat, [0.0, 3.77, -1.655], [1.64, 0.64, 0.02]))

  // 5. Crowning modern Ghibli sheltering roof (y = 4.52 .. 5.96)
  const run = 3.54
  const rise = 0.92
  const zMid = -0.19
  const yMid = 5.18
  const pitch = Math.atan2(rise, run)
  const slopeLen = Math.hypot(run, rise)

  // Clerestory plaster wedge sitting flush on top of 2F walls
  const wedgeShape = new Shape()
  wedgeShape.moveTo(1.62, 4.52)
  wedgeShape.lineTo(-1.12, 4.52)
  wedgeShape.lineTo(-1.12, 5.46)
  wedgeShape.closePath()
  const wedgeGeo = new ExtrudeGeometry(wedgeShape, { depth: 4.52, bevelEnabled: false })
  wedgeGeo.rotateY(Math.PI / 2)
  wedgeGeo.translate(-2.36, 0, 0)
  m.mesh(roof, wedgeGeo, plasterDim, [0, 0, 0]).userData.ownedGeo = true

  // Golden glowing front clerestory ribbon window beneath the high eaves
  m.box(roof, walnut, [-0.1, 4.9, 1.14], [3.96, 0.42, 0.08], 0.02)
  preserveMesh(m.box(roofGlassGroup, clerestoryMat, [-0.1, 4.9, 1.17], [3.76, 0.3, 0.035]))
  for (let i = -3; i <= 3; i++)
    m.box(roof, iron, [-0.1 + i * 0.54, 4.9, 1.185], [0.034, 0.32, 0.035])

  // Tilted slate roof deck with standing seams, oak soffit & exposed cedar front rafters
  const deck = group(roof, -0.1, yMid, zMid)
  deck.rotation.x = -pitch
  m.box(deck, slate, [0, 0.06, 0], [5.32, 0.14, slopeLen], 0.03)
  m.box(deck, oakTrim, [0, -0.04, 0], [5.26, 0.08, slopeLen - 0.06], 0.02)
  m.box(deck, walnut, [0, 0.02, slopeLen / 2 - 0.03], [5.36, 0.16, 0.09], 0.025)
  m.box(deck, walnut, [0, 0.02, -slopeLen / 2 + 0.03], [5.36, 0.16, 0.09], 0.025)
  for (let sx = -2.4; sx <= 2.41; sx += 0.36)
    m.box(deck, slateSeam, [sx, 0.155, 0], [0.055, 0.06, slopeLen - 0.06], 0.015)
  for (let rx = -2.28; rx <= 2.29; rx += 0.46)
    m.box(deck, oak, [rx, -0.095, 1.44], [0.09, 0.075, 0.68], 0.015)

  // Flush rooftop glass skylight above the studio loft
  m.box(deck, iron, [-0.22, 0.17, -0.04], [1.04, 0.1, 0.8], 0.02)
  preserveMesh(m.box(roofGlassGroup, monitorMat, [-0.32, 5.34, -0.23], [0.88, 0.03, 0.64])).rotation.x = -pitch
  preserveMesh(m.box(roofGlassGroup, windowGlass, [-0.32, 5.36, -0.23], [0.92, 0.03, 0.68])).rotation.x = -pitch

  // Tiny YunYouJun cloud weathervane perched cleanly on the upper right roof ridge
  m.beam(roof, brass, [1.76, 5.66, 1.22], [1.76, 5.9, 1.22], 0.02)
  m.ball(roof, brass, [1.76, 5.67, 1.22], [0.06, 0.04, 0.06])
  m.ball(roof, '#fffdf8', [1.76, 5.91, 1.22], [0.1, 0.08, 0.07])
  m.ball(roof, '#fffdf8', [1.68, 5.88, 1.22], [0.075, 0.06, 0.06])
  m.ball(roof, '#fffdf8', [1.84, 5.88, 1.22], [0.072, 0.058, 0.058])
  m.box(roof, '#55b6ff', [1.95, 5.89, 1.22], [0.16, 0.032, 0.024], 0.01)

  // Warm night lantern halos (visibility driven by nightBlend; opacity scaled cleanly by fadeSurface).
  const nightHalos = group(glassGroup)
  nightHalos.name = 'MyHomeNightHalos'
  nightHalos.visible = false
  const haloSpecs = [
    [-2.22, 1.6, 1.44, 0.42],
    [-0.08, 2.22, 1.7, 0.52],
    [-1.32, 3.59, 1.32, 0.4],
  ] as const
  const haloDiscs = haloSpecs.map(([x, y, z, radius]) => {
    const disc = halo(m, nightHalos, x, y, radius, '#ffc860')
    disc.position.set(x, y, z)
    disc.material.opacity = 0.44
    disc.userData.keepColor = true
    return preserveMesh(disc)
  })

  m.batch(deck)
  m.batch(roof)
  m.batch(house)
  mergeStaticMeshesByMaterial(glassGroup)
  mergeStaticMeshesByMaterial(roofGlassGroup)

  let nightBlend = 0
  let lastTime = 0
  const update = (t: number, game: Journey, reduced = false) => {
    const target = game.nightMode ? 1 : 0
    if (reduced || game.time === 0 || t <= lastTime) {
      nightBlend = target
    }
    else {
      const dt = Math.min(0.1, t - lastTime)
      nightBlend = MathUtils.damp(nightBlend, target, 4.2, dt)
    }
    lastTime = t
    const breathe = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.7)
    warmWindowMat.emissiveIntensity = 0.08 + nightBlend * (0.64 + 0.1 * breathe)
    clerestoryMat.emissiveIntensity = 0.12 + nightBlend * (0.72 + 0.1 * breathe)
    monitorMat.emissiveIntensity = 0.16 + nightBlend * (0.72 + 0.12 * breathe)
    lampMat.emissiveIntensity = 0.18 + nightBlend * (0.85 + 0.14 * breathe)
    nightHalos.visible = nightBlend > 0.01
    if (nightHalos.visible) {
      const s = 0.35 + 0.65 * nightBlend * (0.94 + 0.06 * breathe)
      for (const disc of haloDiscs)
        disc.scale.setScalar(s)
    }
  }
  return { house, roof, update }
}
