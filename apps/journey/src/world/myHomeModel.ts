import type { Group, Mesh } from 'three'
import type { Models } from './models'
import { CylinderGeometry, ExtrudeGeometry, MeshLambertMaterial, Shape, ShapeGeometry } from 'three'
import { group } from './models'
import { MY_HOME_SPEC } from './myHomePlan'
import { acBody } from './parts'

export type MyHomeDetail = 'standard' | 'low'

export interface MyHomeModelOptions {
  detail?: MyHomeDetail
  batch?: boolean
}

export interface MyHomeModelHandle {
  root: Group
  mounts: {
    coffeeTable: Group
    deskAccessory: Group
    signatureWall: Group
  }
  parts: {
    plantLeaves: Group
    screenMaterial: MeshLambertMaterial
    shadeMaterial: MeshLambertMaterial
    glassMaterial: MeshLambertMaterial
    lampShades: Mesh[]
  }
}

const { oak, walnut, linen, porcelain, iron, brass, sage, wall, slab: slabColor, tile, grout, woods } = MY_HOME_SPEC.palette
const sides = [-1, 1]

function shell(m: Models, root: Group, glassGroup: Group, glassMaterial: MeshLambertMaterial, isLow: boolean, shouldBatch: boolean) {
  const solid = group(root)
  solid.name = 'home-shell'
  // Shape coordinates are (x, -z), with the extrusion pointing up.
  function footprint(whole: boolean) {
    const s = new Shape()
    s.moveTo(-5.3, 2.195)
    s.lineTo(-2.98, 2.195)
    s.lineTo(-2.98, 3.615)
    if (whole) {
      s.lineTo(4.5, 3.615)
      s.lineTo(4.5, 2.325)
      s.lineTo(5.25, 2.325)
      s.lineTo(5.25, 1.095)
      s.lineTo(4.5, 1.095)
      s.lineTo(4.5, -2.035)
      s.lineTo(3.99, -2.035)
      s.lineTo(3.99, -2.755)
      s.lineTo(2.57, -2.755)
      s.lineTo(2.57, -2.035)
    }
    else {
      s.lineTo(1.17, 3.615)
      s.lineTo(1.17, -2.035)
    }
    s.lineTo(1.2, -2.035)
    s.absarc(0.46, -2.755, 0.74, 0, -Math.PI / 2, true)
    s.lineTo(-3.5, -3.495)
    s.lineTo(-3.5, -2.035)
    s.lineTo(-5.3, -2.035)
    s.closePath()
    return s
  }
  const slab = new ExtrudeGeometry(footprint(true), { depth: 0.17, bevelEnabled: false })
  const trim = new ExtrudeGeometry(footprint(true), { depth: 0.018, bevelEnabled: false })
  for (const [geo, color, y] of [[slab, slabColor, -0.19], [trim, walnut, -0.02], [new ShapeGeometry(footprint(false)), tile, 0]] as const)
    m.mesh(solid, geo.rotateX(-Math.PI / 2), color, [0, y, 0]).userData.ownedGeo = true

  if (!isLow) {
    // Clip grout lines to the notch and quarter circle.
    for (let i = 1; i <= 10; i++) {
      const x = -5.3 + i * 0.62
      const north = x < -2.98 ? -2.195 : -3.615
      const south = x < -3.5 ? 2.035 : 2.755 + Math.sqrt(0.74 ** 2 - Math.max(0, x - 0.46) ** 2)
      m.box(solid, grout, [x, 0, (north + south) / 2], [0.008, 0.002, south - north])
    }
    for (let i = 1; i <= 11; i++) {
      const z = -3.615 + i * 0.62
      const west = z < -2.195 ? -2.98 : z > 2.035 ? -3.5 : -5.3
      const east = z <= 2.035 ? 1.17 : 0.46 + Math.sqrt(0.74 ** 2 - Math.max(0, z - 2.755) ** 2)
      m.box(solid, grout, [(west + east) / 2, 0, z], [east - west, 0.002, 0.008])
    }
  }

  const woodRegions = [
    [1.17, 4.5, -3.615, -0.985, 12],
    [1.17, 4.5, -0.985, 2.035, 14],
    [2.57, 3.99, 2.035, 2.755, 3],
    [4.5, 5.25, -2.325, -1.095, 6],
  ] as const
  if (isLow) {
    for (const [west, east, north, south] of woodRegions)
      m.box(solid, woods[0], [(west + east) / 2, -0.009, (north + south) / 2], [east - west, 0.018, south - north])
  }
  else {
    for (const [west, east, north, south, rows] of woodRegions) {
      const depth = (south - north) / rows
      for (let i = 0; i < rows; i++) {
        let x: number = west
        for (let j = 0; x < east; j++) {
          const end = Math.min(east, x + (j ? 1.42 : 0.34 + (i % 3) * 0.42))
          m.box(solid, woods[(i * 3 + j) % 4], [(x + end) / 2, -0.009, north + (i + 0.5) * depth], [end - x - 0.005, 0.018, depth - 0.005])
          x = end
        }
      }
    }
  }

  for (const [ax, az, bx, bz] of MY_HOME_SPEC.wallSegments) {
    const x = (ax + bx) / 2
    const z = (az + bz) / 2
    const length = Math.hypot(bx - ax, bz - az)
    const angle = Math.atan2(az - bz, bx - ax)
    if (z > 2.05 && x >= -3.5 && x <= 1.2) {
      const pane = m.box(glassGroup, glassMaterial, [x, 0.45, z], [length, 0.9, 0.028])
      pane.rotation.y = angle
      pane.castShadow = false
      m.box(solid, iron, [x, 0.92, z], [length + 0.012, 0.045, 0.05]).rotation.y = angle
      m.beam(solid, iron, [ax, 0, az], [ax, 0.92, az], 0.017)
      continue
    }
    const exterior = z === -3.615 || x === -5.3 || x >= 4.5 || z === -2.195 || (x === -2.98 && z < -2.195)
    const h = exterior ? 2.55 : 0.92
    m.box(solid, wall, [x, h / 2, z], [length, h, 0.1]).rotation.y = angle
    m.box(solid, oak, [x, 0.055, z], [length, 0.11, 0.125]).rotation.y = angle
  }
  if (shouldBatch)
    m.batch(solid)
}

function office(m: Models, root: Group, glassGroup: Group, glassMaterial: MeshLambertMaterial, isLow: boolean, shouldBatch: boolean) {
  const { entryDoor, desk, deskAccessory, signatureWall, acMount } = MY_HOME_SPEC.anchors
  const room = group(root)
  room.name = 'home-office'
  m.box(room, walnut, [entryDoor.x, 1.06, entryDoor.doorZ], [0.88, 2.12, 0.08], 0.025)
  for (const y of [0.54, 1.56])
    m.box(room, '#b47d55', [entryDoor.x, y, -3.47], [0.69, 0.88, 0.025], 0.012)
  m.beam(room, brass, [-2.24, 1, -3.41], [-2.1, 1, -3.41], 0.026)
  m.ball(room, brass, [-2.12, 1, -3.45], [0.04, 0.05, 0.065])
  m.box(room, '#cd9263', [entryDoor.x, 0.012, entryDoor.z], [0.89, 0.024, 0.52], 0.012)
  if (!isLow) {
    for (let i = -4; i <= 4; i++)
      m.box(room, '#efc48b', [entryDoor.x, 0.025, entryDoor.z + i * 0.05], [0.79, 0.003, 0.012])
  }
  m.box(room, oak, [-2.74, 0.42, -2.56], [0.36, 0.84, 0.62], 0.03)
  for (let i = 0; i < 3; i++)
    m.box(room, linen, [-2.55, 0.15 + i * 0.26, -2.56], [0.025, 0.245, 0.57])
  m.box(room, walnut, [0.85, 0.86, -3.4], [0.5, 1.72, 0.045])
  for (let i = 0; i <= 4; i++) {
    const y = 0.05 + i * 0.41
    m.box(room, oak, [0.85, y, -3.12], [0.51, 0.055, 0.56])
    if (i < 4) {
      m.ball(room, [sage, brass, '#ee9979', '#85bce5'][i], [0.85, y + 0.15, -3.12], [0.115, 0.14, 0.115], true)
      m.ball(room, porcelain, [0.85, y + 0.285, -3.12], [0.052, 0.04, 0.052])
    }
  }
  m.box(glassGroup, glassMaterial, [0.85, 0.86, -3.12], [0.49, 1.6, 0.55]).castShadow = false
  const ac = group(root, acMount.x, acMount.y, acMount.z)
  ac.name = 'home-ac'
  ac.scale.setScalar(acMount.scale)
  acBody(m, ac)
  const x = signatureWall.x
  m.box(room, oak, [x, 0.72, desk.z], [2, 0.08, 0.69], 0.028)
  const screenMaterial = new MeshLambertMaterial({ color: '#aaddef', emissive: '#74cfff' })
  for (const side of sides) {
    m.box(room, walnut, [x + side * 0.89, 0.34, desk.z], [0.07, 0.68, 0.56])
    const mx = x + side * 0.355
    m.box(room, iron, [mx, 0.84, -3.33], [0.055, 0.16, 0.055])
    m.box(room, iron, [mx, 1.06, -3.33], [0.69, 0.4, 0.052], 0.022)
    m.box(root, screenMaterial, [mx, 1.06, -3.3], [0.645, 0.35, 0.01]).userData.keepColor = true
  }
  m.box(room, porcelain, [x, 0.78, -3], [0.48, 0.04, 0.16], 0.018)
  if (!isLow) {
    for (let i = -1; i <= 1; i++)
      m.box(room, '#b7c6ce', [x, 0.801, -3 + i * 0.04], [0.43, 0.003, 0.013])
  }
  m.beam(room, sage, [-1.68, 0.76, -3.05], [-1.68, 0.91, -3.05], 0.075)
  m.beam(room, walnut, [-1.68, 0.91, -3.05], [-1.68, 0.915, -3.05], 0.063)
  m.ball(room, sage, [-1.6, 0.84, -3.05], [0.046, 0.045, 0.02])
  m.beam(room, iron, [x, 0.06, -2.5], [x, 0.45, -2.5], 0.045)
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4
    m.beam(room, iron, [x, 0.1, -2.5], [x + 0.29 * Math.cos(a), 0.025, -2.5 + 0.29 * Math.sin(a)], 0.026)
  }
  m.box(room, '#617786', [x, 0.46, -2.5], [0.56, 0.13, 0.54], 0.065)
  m.box(room, '#617786', [x, 0.73, -2.26], [0.55, 0.56, 0.11], 0.055)
  m.box(room, walnut, [x, signatureWall.y, -3.53], [1.84, 0.72, 0.06], 0.022)
  if (shouldBatch)
    m.batch(room)

  const mountSignatureWall = group(root, signatureWall.x, signatureWall.y, signatureWall.z)
  mountSignatureWall.name = 'MountSignatureWall'
  const mountDeskAccessory = group(root, deskAccessory.x, deskAccessory.y, deskAccessory.z)
  mountDeskAccessory.name = 'MountDeskAccessory'
  mountDeskAccessory.rotation.y = deskAccessory.yaw
  return { screenMaterial, mountSignatureWall, mountDeskAccessory }
}

function livingRoom(m: Models, root: Group, isLow: boolean, shouldBatch: boolean) {
  const { coffeeTable, pendantLamp } = MY_HOME_SPEC.anchors
  const room = group(root)
  room.name = 'home-living'
  m.box(room, '#dabf99', [-1.65, 0.014, 0.55], [2.5, 0.028, 2.44], 0.014)
  m.box(room, linen, [-1.65, 0.03, 0.55], [2.4, 0.018, 2.34])
  if (!isLow) {
    for (const s of sides) {
      for (let i = 0; i < 34; i++)
        m.box(room, '#efdabc', [-2.8 + i * 0.07, 0.017, 0.55 + s * 1.25], [0.034, 0.018, 0.08])
      m.box(room, '#e8d1ab', [-1.65, 0.04, 0.55 + s * 1.08], [2.24, 0.004, 0.028])
    }
  }
  m.box(room, '#67aa9c', [-2.46, 0.23, 0.7], [0.88, 0.32, 2.18], 0.1)
  m.box(room, sage, [-2.79, 0.56, 0.7], [0.24, 0.79, 2.16], 0.11)
  for (const s of sides) {
    m.box(room, '#b1ddca', [-2.35, 0.45, 0.7 + s * 0.45], [0.72, 0.21, 0.89], 0.095)
    m.box(room, sage, [-2.44, 0.48, 0.7 + s * 0.99], [0.91, 0.46, 0.2], 0.09)
    m.box(room, s > 0 ? '#ffc68e' : linen, [-2.55, 0.72, 0.7 + s * 0.61], [0.22, 0.45, 0.44], 0.11).rotation.set(s * 0.18, 0, 0.24)
  }
  const { x, z } = coffeeTable
  m.box(room, oak, [x, 0.38, z], [1, 0.08, 0.86], 0.04)
  for (const s of sides) {
    for (const k of sides)
      m.beam(room, walnut, [x + s * 0.39, 0.04, z + k * 0.33], [x + s * 0.33, 0.36, z + k * 0.27], 0.035)
    const cz = 1.22 + s * 0.51
    m.box(room, oak, [0.52, 0.43, cz], [0.42, 0.09, 0.39], 0.04)
    m.box(room, sage, [0.52, 0.66, cz + s * 0.17], [0.42, 0.48, 0.07], 0.035)
    for (const k of sides)
      m.box(room, walnut, [0.52 + k * 0.15, 0.2, cz], [0.045, 0.4, 0.29])
  }
  m.beam(room, walnut, [0.52, 0, 1.22], [0.52, 0.72, 1.22], 0.105)
  m.mesh(room, new CylinderGeometry(0.43, 0.42, 0.075, isLow ? 16 : 24), oak, [0.52, 0.73, 1.22]).userData.ownedGeo = true
  m.beam(room, iron, [pendantLamp.x, pendantLamp.y, pendantLamp.z], [pendantLamp.x, 2.55, pendantLamp.z], 0.012)
  if (shouldBatch)
    m.batch(room)

  const mountCoffeeTable = group(root, coffeeTable.x, coffeeTable.y, coffeeTable.z)
  mountCoffeeTable.name = 'MountCoffeeTable'
  return mountCoffeeTable
}

function bedrooms(m: Models, root: Group, shouldBatch: boolean) {
  for (const master of [true, false]) {
    const room = group(root)
    room.name = master ? 'home-bedroom-a' : 'home-bedroom-b'
    const x = master ? 3.37 : 3.58
    const z = master ? 0.72 : -2.46
    const length = master ? 2.08 : 1.69
    const width = master ? 1.61 : 1.25
    const cover = master ? '#8ac4f5' : '#f7c9a8'
    m.box(room, oak, [x, 0.2, z], [length, 0.36, width], 0.055)
    m.box(room, walnut, [x + length / 2 - 0.04, 0.51, z], [0.09, 1, width], 0.04)
    m.box(room, porcelain, [x, 0.46, z], [length - 0.1, 0.23, width - 0.04], 0.095)
    m.box(room, cover, [x - 0.26, 0.57, z], [length - 0.46, 0.22, width + 0.03], 0.11)
    m.box(room, linen, [x + length / 2 - 0.56, 0.68, z], [0.18, 0.072, width], 0.036)
    const wx = master ? 3.3 : 1.78
    const wz = master ? -0.68 : -3.28
    const panels = master ? 4 : 2
    m.box(room, oak, [wx, 1.06, wz], [panels * 0.52, 2.12, 0.49], 0.028)
    for (let i = 0; i < panels; i++) {
      const px = wx + (i - (panels - 1) / 2) * 0.52
      m.box(room, linen, [px, 1.07, wz + 0.25], [0.5, 2.02, 0.035])
      m.box(room, brass, [px + (i % 2 ? -0.19 : 0.19), 1.02, wz + 0.28], [0.019, 0.22, 0.03])
    }
    const nz = master ? 1.72 : -3.33
    m.box(room, oak, [4.21, 0.28, nz], [0.4, 0.56, 0.35], 0.035)
    m.ball(room, brass, [3.998, 0.42, nz], [0.025, 0.027, 0.027])
    const bx = master ? 3.28 : 4.84
    const bz = master ? 2.36 : -1.71
    m.box(room, oak, [bx, 0.25, bz], [master ? 1.3 : 0.65, 0.5, master ? 0.6 : 1.11])
    m.box(room, cover, [bx, 0.56, bz], [master ? 1.3 : 0.65, 0.15, master ? 0.6 : 1.11], 0.074)
    for (const s of sides) {
      m.box(room, linen, [x + length / 2 - 0.305, 0.66, z + s * width / 4], [0.39, 0.21, width * 0.44], 0.105).rotation.z = 0.15
      if (master) {
        m.box(room, iron, [1.58, 0.13, 0.76 + s * 0.31], [0.43, 0.05, 0.05])
        for (const k of sides)
          m.ball(room, iron, [1.58 + k * 0.17, 0.06, 0.76 + s * 0.31], [0.06, 0.06, 0.037])
      }
    }
    if (master) {
      m.beam(room, brass, [4.21, 0.56, nz], [4.21, 0.84, nz], 0.034)
      m.box(room, iron, [1.58, 0.15, 0.76], [0.09, 0.06, 0.7])
      m.box(room, iron, [1.58, 0.56, 0.76], [0.06, 0.8, 0.09])
      m.box(room, iron, [1.58, 1.04, 0.76], [0.085, 0.64, 1.06], 0.035)
      m.box(room, '#203045', [1.626, 1.04, 0.76], [0.01, 0.57, 0.99])
    }
    if (shouldBatch)
      m.batch(room)
  }
}

function utilities(m: Models, root: Group, glassGroup: Group, glassMaterial: MeshLambertMaterial, isLow: boolean, shouldBatch: boolean) {
  const kitchen = group(root)
  kitchen.name = 'home-kitchen'
  for (const [x, z, w, d] of [[-4.95, 0.83, 0.57, 2.28], [-4.18, 1.69, 0.97, 0.56]]) {
    m.box(kitchen, sage, [x, 0.41, z], [w, 0.82, d])
    m.box(kitchen, porcelain, [x, 0.85, z], [w + 0.03, 0.07, d], 0.024)
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.02 + i * 0.56
    m.box(kitchen, oak, [-5.04, 1.91, z], [0.41, 0.72, 0.55], 0.018)
    m.box(kitchen, brass, [-4.82, 1.63, z], [0.03, 0.025, 0.2])
    m.box(kitchen, '#78b2a1', [-4.66, 0.45, z], [0.024, 0.68, 0.54])
  }
  m.box(kitchen, iron, [-4.95, 0.9, 0.83], [0.49, 0.04, 0.91], 0.02)
  for (const z of [0.62, 1.04]) {
    m.beam(kitchen, '#8294a1', [-4.95, 0.92, z], [-4.95, 0.94, z], 0.17)
    m.beam(kitchen, iron, [-4.95, 0.94, z], [-4.95, 0.96, z], 0.12)
  }
  m.box(kitchen, '#dce9ed', [-3.36, 0.93, 1.68], [0.62, 1.86, 0.58], 0.045)
  m.box(kitchen, iron, [-3.36, 0.67, 1.39], [0.58, 0.023, 0.01])
  m.box(kitchen, iron, [-3.6, 0.98, 1.37], [0.029, 0.38, 0.04])
  m.box(kitchen, walnut, [-4.02, 0.915, 1.72], [0.54, 0.06, 0.21])
  for (const [i, color] of ['#c26142', brass, '#699877'].entries()) {
    const x = -4.18 + i * 0.16
    m.beam(kitchen, color, [x, 0.945, 1.72], [x, 1.13, 1.72], 0.063)
    m.beam(kitchen, oak, [x, 1.13, 1.72], [x, 1.17, 1.72], 0.065)
  }
  if (shouldBatch)
    m.batch(kitchen)

  const bath = group(root)
  bath.name = 'home-bathroom'
  m.box(bath, oak, [-4.8, 0.39, -0.68], [0.85, 0.78, 0.49], 0.03)
  m.box(bath, porcelain, [-4.8, 0.82, -0.68], [0.89, 0.14, 0.52], 0.064)
  m.ball(bath, '#b7d8e1', [-4.8, 0.885, -0.68], [0.31, 0.018, 0.16])
  m.beam(bath, brass, [-5.18, 0.89, -0.68], [-5.18, 1.08, -0.68], 0.023)
  m.beam(bath, brass, [-5.18, 1.08, -0.68], [-5, 1.08, -0.68], 0.023)
  m.box(bath, brass, [-5.22, 1.49, -0.76], [0.05, 0.74, 0.63], 0.025)
  m.box(bath, '#c8e4ed', [-5.19, 1.49, -0.76], [0.015, 0.68, 0.57])
  m.box(bath, porcelain, [-4.89, 0.41, -2.02], [0.46, 0.82, 0.22], 0.06)
  m.ball(bath, porcelain, [-4.89, 0.24, -1.78], [0.25, 0.26, 0.33])
  m.ball(bath, '#e6edf1', [-4.89, 0.46, -1.72], [0.25, 0.052, 0.32])
  m.box(bath, porcelain, [-4.08, 0.04, -1.72], [0.69, 0.08, 0.83], 0.034)
  m.beam(bath, iron, [-3.99, 0.8, -2.1], [-3.99, 2, -2.1], 0.018)
  m.beam(bath, iron, [-3.99, 2, -2.1], [-3.99, 2, -1.83], 0.018)
  m.beam(bath, iron, [-3.99, 2, -1.83], [-3.99, 1.96, -1.83], 0.12)
  m.box(glassGroup, glassMaterial, [-4.42, 1, -1.72], [0.025, 2, 0.82]).castShadow = false
  m.box(glassGroup, glassMaterial, [-4.08, 1, -1.31], [0.7, 2, 0.025]).castShadow = false
  if (shouldBatch)
    m.batch(bath)

  const balcony = group(root)
  balcony.name = 'home-balcony'
  m.box(balcony, porcelain, [-3.14, 0.44, 2.74], [0.56, 0.88, 0.63], 0.046)
  m.beam(balcony, iron, [-2.87, 0.39, 2.74], [-2.81, 0.39, 2.74], 0.23)
  m.beam(balcony, '#7194aa', [-2.81, 0.39, 2.74], [-2.8, 0.39, 2.74], 0.18)
  m.box(balcony, iron, [-2.85, 0.76, 2.61], [0.03, 0.09, 0.19])
  for (let i = 0; i < 10; i++)
    m.beam(balcony, i % 2 ? oak : '#c99963', [-2.27, i * 0.047, 3.18], [-2.27, (i + 1) * 0.047, 3.18], 0.17 + i * 0.008)
  m.ball(balcony, linen, [-2.27, 0.46, 3.18], [0.21, 0.09, 0.19])
  const plant = MY_HOME_SPEC.anchors.balconyPlant
  m.mesh(balcony, new CylinderGeometry(0.23, 0.16, 0.41, isLow ? 10 : 16), '#ce805d', [plant.x, 0.205, plant.z]).userData.ownedGeo = true
  const plantLeaves = group(balcony, plant.x, plant.y, plant.z)
  plantLeaves.name = 'home-balcony-leaves'
  plantLeaves.userData.dynamic = true
  const leafCount = isLow ? 8 : 12
  for (let i = 0; i < leafCount; i++) {
    const a = i * 2.4
    const y = 0.24 + i * (isLow ? 0.11 : 0.076)
    const r = 0.26 - i * (isLow ? 0.02 : 0.015)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    m.beam(plantLeaves, '#56835b', [0, 0, 0], [x, y, z], 0.013)
    const leaf = m.ball(plantLeaves, ['#498965', '#78ac69', '#9dc977'][i % 3], [x, y, z], [0.105, 0.245, 0.065], true)
    leaf.rotation.set(0, -a, -1.2 + i * (isLow ? 0.11 : 0.077), 'YXZ')
  }
  if (shouldBatch) {
    m.batch(plantLeaves)
    m.batch(balcony)
  }
  return plantLeaves
}

export function buildMyHomeModel(m: Models, parent: Group, options: MyHomeModelOptions = {}): MyHomeModelHandle {
  const detail = options.detail ?? 'standard'
  const isLow = detail === 'low'
  const shouldBatch = options.batch ?? true
  const root = group(parent)
  root.name = 'MyHomeLowPoly'

  // Keep translucent and emissive meshes outside the static colour batches.
  const glassMaterial = new MeshLambertMaterial({ color: '#a8e0ff', transparent: true, opacity: 0.38, depthWrite: false })
  const glassGroup = group(root)
  glassGroup.name = 'home-glass'

  shell(m, root, glassGroup, glassMaterial, isLow, shouldBatch)
  const { screenMaterial, mountSignatureWall, mountDeskAccessory } = office(m, root, glassGroup, glassMaterial, isLow, shouldBatch)
  const mountCoffeeTable = livingRoom(m, root, isLow, shouldBatch)
  bedrooms(m, root, shouldBatch)
  const plantLeaves = utilities(m, root, glassGroup, glassMaterial, isLow, shouldBatch)

  const shadeMaterial = new MeshLambertMaterial({ color: '#ffe1a3', emissive: '#ffad42' })
  const { pendantLamp, bedsideLamp } = MY_HOME_SPEC.anchors
  const lampShades = [pendantLamp, bedsideLamp].map(({ x, y, z, radius }) => {
    const shade = m.mesh(root, new CylinderGeometry(radius * 0.52, radius, radius, isLow ? 12 : 20), shadeMaterial, [x, y, z])
    shade.userData.keepColor = true
    shade.userData.ownedGeo = true
    return shade
  })

  return {
    root,
    mounts: {
      coffeeTable: mountCoffeeTable,
      deskAccessory: mountDeskAccessory,
      signatureWall: mountSignatureWall,
    },
    parts: {
      plantLeaves,
      screenMaterial,
      shadeMaterial,
      glassMaterial,
      lampShades,
    },
  }
}
