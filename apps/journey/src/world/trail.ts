import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import {
  AdditiveBlending,
  DodecahedronGeometry,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  Shape,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clamp, floorAt, platforms, smooth, stars, start, stations } from '../game/level'
import { Garden, pickup } from './art'
import { group, randomSource } from './models'
import { makeProjects } from './projects'

const wood = '#895338'
const plank = '#b27850'
const rope = '#f1c891'
const earth = '#847040'
const leaf = '#80b431'

export function fence(m: Models, parent: Group, length: number, interval = 1.42) {
  const count = Math.ceil(length / interval)
  const w = length / count
  for (let i = 0; i <= count; i++) {
    const x = i * w
    const lean = 0.092 * Math.sin(x * 2.2)
    m.beam(parent, plank, [x, -0.08, 0], [x + lean, 1.09 + 0.06 * Math.cos(i), 0], 0.083)
    m.beam(parent, '#e1b984', [x + lean, 1.089 + 0.06 * Math.cos(i), 0], [x + lean, 1.116 + 0.06 * Math.cos(i), 0], 0.08)
    for (const y of [0.28, 0.78]) {
      const dy = 0.092 * Math.sin(i * 2.7 + y)
      if (i < count)
        m.beam(parent, y > 0.5 ? '#a27250' : wood, [x, y + dy, 0.054], [x + w, y - dy, 0.054], 0.064)
      for (const k of [-1, 1])
        m.beam(parent, rope, [x + lean * y - 0.062, y - k * 0.085, 0.108], [x + lean * y + 0.062, y + k * 0.085, 0.108], 0.015)
    }
  }
}

function directionSign(m: Models, root: Group, x: number) {
  const sign = group(root, x, 0, -0.55)
  sign.rotation.z = -0.045
  sign.scale.setScalar(1.12)
  m.box(sign, wood, [-0.08, 0.51, 0], [0.124, 1.02, 0.14], 0.019)
  for (const board of [true, false]) {
    const shape = new Shape()
    if (board) {
      shape.moveTo(-0.43, 0.21)
      shape.lineTo(0.205, 0.21)
      shape.lineTo(0.44, -0.01)
      shape.lineTo(0.2, -0.21)
      shape.lineTo(-0.43, -0.21)
    }
    else {
      shape.moveTo(-0.263, 0.046)
      shape.lineTo(0.055, 0.046)
      shape.lineTo(0.055, 0.132)
      shape.lineTo(0.215, 0)
      shape.lineTo(0.055, -0.132)
      shape.lineTo(0.055, -0.046)
      shape.lineTo(-0.263, -0.046)
    }
    shape.closePath()
    const geo = new ExtrudeGeometry(shape, { depth: board ? 0.09 : 0.01, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 })
    m.mesh(sign, geo, board ? plank : '#fff5cc', [0, 0.69, board ? 0.08 : 0.18])
  }
  for (const y of [0.56, 0.82])
    m.ball(sign, '#54382e', [-0.1, y, 0.178], [0.021, 0.021, 0.017], true)
  m.batch(sign)
}

function makePlatforms(m: Models, root: Group, art: Art) {
  const rng = randomSource(2018)
  const patch = new Garden()
  const wall = new MeshLambertMaterial({ map: art.rock })
  const stones = group(root)
  const cliffDepth = 2.28
  let fringe = 0
  for (const [left, right, y] of platforms) {
    const span = right - left
    const x = left + span / 2
    const height = y + 4
    const geometry = new RoundedBoxGeometry(span, height, cliffDepth, 2, 0.105)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * span / 2.45, uv.getY(i) * height / 2.45 + 0.17)
    m.mesh(root, geometry, wall, [x, y - height / 2 - 0.069, 0])
    m.box(stones, leaf, [x, y - 0.087, 0], [span, 0.159, cliffDepth + 0.046], 0.074)
    m.box(stones, '#c4b965', [x, y - 0.024, 0], [span, 0.037, 1.19])
    for (let u = left; u < right - 0.035;) {
      const width = Math.min(0.36 + rng() * 0.42, right - u)
      m.ball(stones, rng() > 0.48 ? '#edcf90' : '#ffe2ac', [u + width / 2, y - 0.029, 0.01], [width * 0.62, 0.057, 0.62], true)
      u += width
    }
    // Never overlap wind-blown cards at identical depth. Repeat a lane only
    // after walking farther than the widest tuft, including across seams.
    for (let u = left; u < right; u += 0.081 + rng() * 0.051) {
      const depth = ((fringe++ * 5) % 13 - 6) * 0.005
      patch.place(0, u, y - 0.1 + rng() * 0.085, 1.185 + depth, 0.116 + rng() * 0.137, 0, 0.96 + rng() * 0.54, 1.5)
      patch.place(rng() > 0.89 ? 1 + Math.floor(rng() * 2) : 0, u, y, -0.89 + depth, rng() * 0.26 + 0.12)
      if (rng() < 0.14) {
        const h = 0.24 + rng() * 0.42
        patch.place(3, u, y - h * 0.82, 1.255 + depth, h, 0, 0.81 + rng() * 0.37)
        patch.place(0, u + 0.1, y - h * 0.96, 1.325 + depth, h * 0.49)
      }
    }
    for (let u = left; u < right; u += 0.47) {
      patch.place(3, u, y - 0.12, -1.25 - rng() * 0.66, 0.46 + rng() * 0.86, 0, 0.67 + 0.29 * rng())
      if (rng() < 0.4)
        patch.place(1, u, y - 0.02, -1.15 + 0.06 * Math.sin(u * 4), 0.52 + rng() * 0.21)
    }
  }
  const geometry = new DodecahedronGeometry(1, 1)
  const pos = geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    geometry.attributes.uv.setXY(i, pos.getX(i) * 0.21, pos.getY(i) * 0.26)
  const rocks = new InstancedMesh(geometry, wall, Math.ceil((46 - start + 6) / 0.13))
  const transform = new Object3D()
  rocks.receiveShadow = true
  rocks.count = 0
  root.add(rocks)
  let tuft = 0
  for (let u = start - 6; u < 46; u += 0.13 + rng() * 0.14) {
    if (!Number.isFinite(floorAt(u, 0)))
      continue
    const spread = ((tuft++ * 23) % 37 - 18) * 0.01
    const r = rng()
    const h = clamp(floorAt(u, 1) - 1.22, 0, 0.28)
    patch.place(r < 0.61 ? 0 : r < 0.72 ? 1 : r < 0.86 ? 2 : 3, u, h - 1.42, 2.05 + spread, 0.54 + rng() * 0.7)
    patch.place(rng() < 0.72 ? 0 : 3, u, h - 2.41, 3.05 + spread, 1.18 + rng() * 0.87, 0, 0.31 + rng() * 0.49)
    patch.place(rng() < 0.66 ? 0 : 3, u, h - 4.11, 3.66 + spread, 2.6 + rng() * 0.42, 0, 0.25 + rng() * 0.24)
    if (rng() < 0.32) {
      transform.position.set(u, h - 1.24, 1.43)
      transform.rotation.z = rng() * 2.1
      transform.scale.set(0.43 + rng() * 0.42, 0.64 + rng() * 0.4, 0.46)
      transform.updateMatrix()
      rocks.setMatrixAt(rocks.count++, transform.matrix)
    }
  }
  m.box(stones, earth, [19 + start / 2, -2.89, 1.43], [53 - start, 2.35, 1.48])
  m.batch(stones)
  const rails = group(root)
  const fences = [
    [start - 3.9, 0, 7.7],
    [start + 8.56, 0.88, 2.35],
    [stations.cooling - 1.2, 0.88, 1.05],
    [stations.landing, 0.24, 2.9],
    [stations.advStart, 0.24, 1.72],
    [stations.travel, 0.24, 2.2],
    [stations.forest, 0.24, 1.5],
    [stations.dark - 0.08, 0.24, 1.72],
    [stations.blog, 0.24, 2.7],
    [stations.cookStart + 0.6, 0.24, 3.5],
    [stations.manor - 0.1, 0.24, 1.8],
    [stations.reading - 0.85, 0.24, 2.4],
    [stations.torch + 0.9, 1.12, 1.6],
    [stations.wechat + 0.7, 0.24, 2.6],
    [stations.maintain + 0.1, 0.65, 1.3],
    [stations.template + 0.2, 0.24, 6.8],
    [39.8, 0, 3.03],
  ]
  for (const [x, y, span] of fences) {
    const section = group(rails, x, y, -0.9)
    fence(m, section, span)
    m.batch(section)
  }
  directionSign(m, root, start + 2.72)
  patch.place(5, start - 4.14, -0.64, -1.85, 4.25)
  patch.place(4, start + 10.46, 0.82, -2.01, 3.27, 0, 1, 1.24)
  patch.place(5, stations.cooling + 0.81, 0.07, -2.45, 3.37)
  patch.place(4, stations.mirai - 0.63, 0, -2.48, 3.72)
  patch.place(5, stations.advStart + 0.4, 0, -2.45, 3.49)
  patch.place(4, stations.element + 0.5, 0, -2.13, 3.31)
  patch.place(5, stations.travel + 0.78, 0, -2.38, 3.52)
  patch.place(5, stations.forest - 0.45, 0, -2.37, 3.79)
  patch.place(4, stations.starters + 1.13, 0, -2.33, 3.4)
  patch.place(5, stations.dark + 0.33, 0, -2.46, 3.67)
  patch.place(4, stations.blog + 1.13, -0.31, -2.45, 3.09)
  patch.place(5, stations.cookStart + 1.16, 0, -2.43, 3.5)
  patch.place(5, stations.manor + 0.36, -0.15, -2.43, 3.51)
  patch.place(4, stations.reading + 0.1, 0, -2.41, 3.85)
  patch.place(5, stations.torch + 0.87, 0.67, -1.91, 3.73)
  patch.place(4, stations.wechat + 2.35, 0, -2.45, 3.85)
  patch.place(5, stations.maintain + 0.38, 0.25, -2.44, 3.58)
  patch.place(4, stations.release - 0.65, 0, -2.46, 3.45)
  patch.place(5, 39.46, -0.11, -2, 3.82)
  const water = new MeshBasicMaterial({ color: '#4baac8', side: DoubleSide })
  for (const [x, length] of [[stations.fan + 2.6, 3.28], [(stations.bridgeStart + stations.bridgeEnd) / 2, 4.74]]) {
    m.box(root, water, [x, -1.22, 0], [length, 0.18, 4.4])
    for (let i = 0; i < 15; i++)
      m.box(root, '#b2f9ff', [x + (rng() - 0.5) * length, -1.118, rng() * 4 - 2], [rng() * 0.35, 0.024, 0.074])
  }
  return patch.build(root, art)
}

function fan(m: Models, root: Group) {
  const unit = group(root, stations.fan - 0.45, 0.4, -1)
  for (const x of [-0.67, 0.67])
    m.box(unit, wood, [x, 0.53, 0], [0.084, 1.25, 0.12])
  m.box(unit, '#f5faff', [0, 1.14, 0], [1.92, 0.62, 0.35], 0.082)
  m.box(unit, '#243b4c', [0, 0.93, 0.17], [1.7, 0.098, 0.063], 0.026)
  m.box(unit, '#afd5e5', [0, 0.92, 0.208], [1.68, 0.044, 0.066]).rotation.x = -0.29
  m.ball(unit, '#16ddb4', [0.796, 1.162, 0.178], [0.021, 0.021, 0.008])
  m.box(unit, '#2391c5', [-0.79, 1.266, 0.176], [0.135, 0.202, 0.015])
  m.box(unit, '#f7d757', [-0.79, 1.211, 0.187], [0.135, 0.058, 0.012])
  // Tiny seven-segment display on the real model.
  for (const [j, segments] of ['abdeg', 'acdefg'].entries()) {
    const x = 0.492 + j * 0.118
    for (const [i, key] of [...'abcdefg'].entries()) {
      if (!segments.includes(key))
        continue
      const xx = [0, 1, 1, 0, -1, -1, 0][i]
      const yy = [2, 1, -1, -2, -1, 1, 0][i]
      m.box(unit, '#2b858e', [x + xx * 0.04, 1.22 + yy * 0.04, 0.18], xx ? [0.012, 0.07, 0.008] : [0.08, 0.012, 0.008])
    }
  }
  m.batch(unit)
  const rings = Array.from({ length: 5 }, () => {
    const effect = new Mesh(new TorusGeometry(0.63, 0.01, 4, 36, Math.PI * 1.63), new MeshBasicMaterial({
      color: '#daffff',
      transparent: true,
      depthWrite: false,
    }))
    root.add(effect)
    return effect
  })
  return (t: number) => {
    rings.forEach((mesh, i) => {
      const f = (t * 0.72 + i / rings.length) % 1
      mesh.rotation.set(Math.PI * 0.44, -0.18, f * Math.PI * 2 + i)
      mesh.position.set(stations.fan + 0.8 * f, 0.46 + f * 2.67, 0)
      mesh.scale.setScalar(0.58 + 0.73 * f)
      mesh.material.opacity = 0.8 * Math.sin(f * Math.PI)
    })
  }
}

function bridge(m: Models, root: Group) {
  const count = 14
  const { bridgeStart, bridgeEnd } = stations
  const width = (bridgeEnd - bridgeStart) / count
  const planks = Array.from({ length: count }, (_, i) => {
    const x = bridgeStart + (i + 0.5) * width
    const step = group(root, x, floorAt(x, 1), 0)
    m.box(step, i % 2 ? plank : '#e2a85c', [0, -0.081, 0], [width * 0.96, 0.15, 1.69], 0.035)
    m.box(step, '#785328', [0, -0.173, 0], [width * 1.09, 0.095, 1.21])
    for (const z of [-0.71, 0.71]) {
      m.ball(step, '#493c2d', [0, -0.008, z], [0.03, 0.02, 0.03], true)
      m.ball(step, i % 2 ? '#7fc03d' : leaf, [0.024, -0.192, z * 1.09], [0.185, 0.059, 0.092], true).rotation.z = 0.5
    }
    m.batch(step)
    return step
  })
  return (amount: number) => {
    planks.forEach((obj, i) => {
      const k = smooth((amount * (count + 2) - i) / 3)
      obj.visible = k > 0
      obj.scale.setScalar(k)
      obj.rotation.z = -1.4 * (1 - k)
    })
  }
}

export function makeTrail(m: Models, root: Group, art: Art) {
  const garden = makePlatforms(m, root, art)
  const projects = makeProjects(m, root, art)
  const blow = fan(m, root)
  const grow = bridge(m, root)
  const sapling = new Garden()
  sapling.place(5, 0, 0, 0, 3.73)
  const tree = group(root, stations.badge + 0.98, 0.84, -1.81)
  const rustle = sapling.build(tree, art)
  const mailbox = group(root, stations.envelope, 0.99, -0.93)
  m.box(mailbox, wood, [0, 0.53, 0], [0.1, 0.99, 0.1])
  m.box(mailbox, '#da3824', [0, 0.97, 0], [0.72, 0.46, 0.4], 0.105)
  m.box(mailbox, '#942b23', [0, 0.991, 0.199], [0.47, 0.069, 0.022])
  m.box(mailbox, '#ffbd4c', [0, 0.941, 0.218], [0.49, 0.04, 0.045])
  m.batch(mailbox)
  const gifts = [
    ...stars.map(s => ({ ...s, kind: 0 })),
    { x: stations.envelope, y: 2.69, kind: 2 },
  ].map(({ x, y, kind }) => {
    const item = group(root, x, y, 0.17)
    pickup(art, item, kind, kind ? 1.06 : 0.81)
    const glow = new Sprite(new SpriteMaterial({
      map: art.soft,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      color: ['#ffb631', '#caff4f', '#ff7839'][kind],
    }))
    glow.scale.set(1.67, 1.67, 1)
    glow.renderOrder = 1
    item.add(glow)
    const flecks = Array.from({ length: 6 }, (_, j) => {
      const diamond = m.ball(item, '#fff5a2', [0, 0, 0], [0.016, 0.035, 0.016], true)
      diamond.position.set(Math.cos(j * 2.4) * 0.48, Math.sin(j * 2.4) * 0.4, 0.08)
      return diamond
    })
    return { item, glow, flecks, y, kind, since: 0 }
  })
  return (game: Journey, t: number, dt: number) => {
    garden(t)
    projects(game, t)
    rustle(t)
    blow(t)
    grow(game.bridge)
    tree.scale.setScalar(smooth(game.bridge))
    tree.visible = game.bridge > 0
    gifts.forEach((gift, i) => {
      const { item, glow, flecks, y, kind } = gift
      const taken = kind === 0 ? game.collected[i] : game.posted
      gift.since = taken ? clamp(gift.since + dt * 2.5) : 0
      const a = gift.since
      item.visible = a < 1
      item.position.y = y + 0.088 * Math.sin(2.65 * t + i) + a * 0.62
      item.scale.setScalar(1 - a * a)
      item.rotation.y = 0.33 * Math.sin(2.1 * t) + a * Math.PI
      glow.material.opacity = 0.57 + 0.11 * Math.cos(t * 3.8) + a
      flecks.forEach((fleck, j) => {
        fleck.visible = Math.sin(j + t * 4.5) > 0.15
      })
    })
  }
}
