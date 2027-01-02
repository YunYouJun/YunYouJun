import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import {
  AdditiveBlending,
  CatmullRomCurve3,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { birthIsland, clamp, floorAt, gradHollow, platforms, propsX, seaEdge, smooth, stars, start, stations } from '../game/level'
import { Garden, pickup } from './art'
import { getTrailCullMargin, inTrailRange } from './cull'
import { freezeStaticSubtree } from './matrixUpdate'
import { group, randomSource } from './models'
import { acBody, electricFanUnit, roundedArrow } from './parts'
import { makeProjects } from './projects'
import { desktopQuality } from './quality'

const wood = '#895338'
const plank = '#b27850'
const rope = '#f1c891'
const earth = '#847040'
const leaf = '#80b431'

type TrailZone = 'coastal' | 'campus' | 'city' | 'home'

const trailFocusX: number[] = [
  ...Object.values(propsX),
  stations.exam,
  stations.decision,
  stations.plane,
  stations.launch,
  stations.joystick,
  stations.theme,
  stations.graduate,
  stations.mirai,
  stations.adv,
  stations.element,
  stations.forest,
  stations.dark,
  stations.toggle,
  stations.blog,
  stations.cook,
  stations.thesis,
  stations.manor,
  stations.kitchen,
  stations.yun,
  stations.torch,
  stations.wechat,
  stations.envelope,
  stations.maintain,
  stations.template,
  stations.release,
  stations.fridge,
  stations.yearbook,
  (gradHollow.left + gradHollow.right) / 2,
  start + 2.72,
  start + 3.85,
  gradHollow.right + 0.15,
  stations.manor + 0.42,
  stations.wechat - 0.9,
]

function propClearance(x: number) {
  let min = Infinity
  for (const p of trailFocusX) {
    const d = Math.abs(x - p)
    if (d < min)
      min = d
  }
  return min
}

function clusterWave(x: number) {
  return 0.5 + 0.5 * Math.sin(x * 0.46 + Math.sin(x * 0.19) * 1.5)
}

function zoneAt(x: number): TrailZone {
  if (x < stations.exam - 0.8)
    return 'coastal'
  if (x < stations.landing)
    return 'campus'
  if (x < stations.scooter)
    return 'city'
  return 'home'
}

function buildZonedDecor(m: Models, root: Group, art: Art) {
  const rng = randomSource(2027)
  const chunkSize = 25
  const decorChunks = new Map<number, Group>()
  const chunkFor = (x: number) => {
    const key = Math.floor(x / chunkSize)
    let bucket = decorChunks.get(key)
    if (!bucket) {
      bucket = group(root)
      decorChunks.set(key, bucket)
    }
    return bucket
  }
  const bollards: { x: number, lamp: Mesh, glow: Sprite, lens: MeshBasicMaterial, glowMat: SpriteMaterial, phase: number }[] = []
  let lastBollardX = -Infinity

  for (const [left, right, y] of platforms) {
    if (left === gradHollow.left && right === gradHollow.right)
      continue
    if (left === birthIsland.left)
      continue
    for (let u = left + 0.65; u < right - 0.65; u += 1.65 + rng() * 0.95) {
      const clearance = propClearance(u)
      if (clearance < 0.88)
        continue
      const staticDecor = chunkFor(u)
      const zone = zoneAt(u)
      const z = -0.92 - rng() * 0.14
      const roll = rng()

      if (zone === 'coastal') {
        if (roll < 0.5) {
          // Smooth coastal pebble cluster.
          const shades = ['#d8d0c3', '#c2bbb0', '#e7decb']
          for (let i = 0; i < 3; i++) {
            const r = 0.055 + rng() * 0.05
            m.ball(staticDecor, shades[i % shades.length], [u + (i - 1) * 0.095, y + r * 0.48, z + (i % 2) * 0.045], [r * 1.25, r * 0.62, r], true)
          }
        }
        else if (roll < 0.78) {
          // Short weathered mooring bollard with hemp rope wrap.
          m.box(staticDecor, '#9d7a5b', [u, y + 0.16, z - 0.04], [0.11, 0.34, 0.11], 0.032)
          m.box(staticDecor, rope, [u, y + 0.21, z - 0.04], [0.128, 0.045, 0.128], 0.016)
          m.box(staticDecor, rope, [u, y + 0.155, z - 0.04], [0.128, 0.035, 0.128], 0.014)
        }
        else {
          // Tiny pastel shell / starfish on the front verge.
          const color = rng() > 0.5 ? '#f6cfb4' : '#f2b5a2'
          m.ball(staticDecor, color, [u, y + 0.028, 0.76], [0.068, 0.032, 0.058], true)
          m.ball(staticDecor, '#fff4ea', [u + 0.11, y + 0.022, 0.78], [0.048, 0.024, 0.042], true)
        }
      }
      else if (zone === 'campus') {
        if (roll < 0.42) {
          // Moss-capped smooth stone.
          const w = 0.14 + rng() * 0.06
          m.ball(staticDecor, '#9aa4ad', [u, y + 0.065, z], [w, 0.09, w * 0.8], true)
          m.ball(staticDecor, '#7db356', [u + 0.02, y + 0.12, z], [w * 0.65, 0.045, w * 0.52], true)
        }
        else if (roll < 0.78) {
          // Delicate daisy / dandelion tuft.
          for (let i = 0; i < 3; i++) {
            const dx = (i - 1) * 0.075 + (rng() - 0.5) * 0.02
            const h = 0.18 + rng() * 0.09
            m.beam(staticDecor, '#6ba353', [u + dx, y, z], [u + dx + (i - 1) * 0.025, y + h, z], 0.008)
            m.ball(staticDecor, '#fffdf5', [u + dx + (i - 1) * 0.025, y + h + 0.015, z], [0.032, 0.024, 0.028], true)
            if (i === 1)
              m.ball(staticDecor, '#ffe072', [u + dx, y + h + 0.024, z + 0.02], [0.015, 0.014, 0.014], true)
          }
        }
        else {
          // Scattered golden fallen leaves.
          for (let i = 0; i < 3; i++)
            m.ball(staticDecor, i % 2 ? '#e9b24c' : '#f2c45a', [u + (i - 1) * 0.13, y + 0.008, 0.72 + (i % 2) * 0.09], [0.048, 0.009, 0.032], true)
        }
      }
      else if (zone === 'city') {
        if (clearance > 1.15 && u - lastBollardX > 7.4) {
          // Low warm garden lawn bollard.
          lastBollardX = u
          const postX = u
          const postZ = -0.94
          m.box(staticDecor, '#344254', [postX, y + 0.145, postZ], [0.072, 0.29, 0.072], 0.014)
          m.box(staticDecor, '#263140', [postX, y + 0.34, postZ], [0.115, 0.034, 0.115], 0.012)
          const lens = new MeshBasicMaterial({ color: '#fff2c4' })
          const lamp = m.box(root, lens, [postX, y + 0.295, postZ], [0.056, 0.072, 0.056], 0.01)
          lamp.castShadow = false
          lamp.userData.keepColor = true
          const glowMat = new SpriteMaterial({
            map: art.soft,
            color: '#ffd479',
            transparent: true,
            opacity: 0.14,
            blending: AdditiveBlending,
            depthWrite: false,
          })
          const glow = new Sprite(glowMat)
          glow.position.set(postX, y + 0.295, postZ + 0.08)
          glow.scale.set(0.68, 0.68, 1)
          glow.renderOrder = 2
          glow.userData.keepColor = true
          root.add(glow)
          bollards.push({ x: postX, lamp, glow, lens, glowMat, phase: u * 0.37 })
        }
        else if (roll < 0.68) {
          // Neat trimmed low boxwood hedge with stone planter kerb.
          const width = 0.62 + rng() * 0.24
          m.box(staticDecor, '#dad7ce', [u, y + 0.045, z], [width, 0.09, 0.26], 0.018)
          const count = width > 0.72 ? 3 : 2
          for (let i = 0; i < count; i++) {
            const dx = (i - (count - 1) / 2) * 0.22
            const r = 0.13 + (i % 2) * 0.025
            m.ball(staticDecor, i % 2 ? '#6eb063' : '#5d9e58', [u + dx, y + 0.165, z], [r * 1.18, r * 0.85, r * 0.9], true)
          }
        }
        else {
          // Flat light stepping pebble accent.
          m.ball(staticDecor, '#cfc9be', [u, y + 0.016, 0.74], [0.11, 0.02, 0.08], true)
          m.ball(staticDecor, '#dedad2', [u + 0.18, y + 0.014, 0.79], [0.072, 0.018, 0.056], true)
        }
      }
      else {
        if (clearance > 1.2 && u - lastBollardX > 4.2) {
          // Warm low path lantern welcoming the player toward the meadow.
          lastBollardX = u
          const postZ = -0.92
          m.box(staticDecor, '#8a5d3b', [u, y + 0.14, postZ], [0.078, 0.28, 0.078], 0.018)
          m.box(staticDecor, '#694329', [u, y + 0.34, postZ], [0.135, 0.036, 0.135], 0.014)
          const lens = new MeshBasicMaterial({ color: '#ffefc2' })
          const lamp = m.box(root, lens, [u, y + 0.295, postZ], [0.068, 0.078, 0.068], 0.014)
          lamp.castShadow = false
          lamp.userData.keepColor = true
          const glowMat = new SpriteMaterial({
            map: art.soft,
            color: '#ffd27a',
            transparent: true,
            opacity: 0.2,
            blending: AdditiveBlending,
            depthWrite: false,
          })
          const glow = new Sprite(glowMat)
          glow.position.set(u, y + 0.295, postZ + 0.09)
          glow.scale.set(0.76, 0.76, 1)
          glow.renderOrder = 2
          glow.userData.keepColor = true
          root.add(glow)
          bollards.push({ x: u, lamp, glow, lens, glowMat, phase: u * 0.43 })
        }
        else if (roll < 0.55) {
          // Honey-wood garden border pegs + smooth pebble.
          for (let i = 0; i < 2; i++)
            m.box(staticDecor, '#c68c58', [u + i * 0.15, y + 0.105, z], [0.068, 0.21, 0.068], 0.022)
          m.ball(staticDecor, '#e0d8c8', [u + 0.28, y + 0.032, z + 0.04], [0.068, 0.042, 0.056], true)
        }
        else {
          // Cheerful white & buttercup daisy cluster.
          for (let i = 0; i < 3; i++) {
            const dx = (i - 1) * 0.09
            const h = 0.14 + rng() * 0.06
            m.beam(staticDecor, '#6faa52', [u + dx, y, z], [u + dx, y + h, z], 0.008)
            m.ball(staticDecor, i === 1 ? '#ffe682' : '#fffdf6', [u + dx, y + h + 0.014, z], [0.034, 0.026, 0.03], true)
          }
        }
      }
    }
  }
  const chunks: { group: Group, centerX: number, halfSpan: number }[] = []
  for (const [key, bucket] of decorChunks) {
    const batched = m.batch(bucket)
    if (batched)
      batched.castShadow = false
    bucket.userData.staticChunk = true
    chunks.push({ group: bucket, centerX: (key + 0.5) * chunkSize, halfSpan: chunkSize / 2 })
  }

  let nightBlend = 0
  return (game: Journey, t: number, dt: number) => {
    const margin = getTrailCullMargin()
    for (const chunk of chunks)
      chunk.group.visible = Math.abs(game.x - chunk.centerX) <= chunk.halfSpan + margin
    const target = game.nightMode ? 1 : 0
    nightBlend = dt > 0 ? nightBlend + (target - nightBlend) * Math.min(1, dt * 4) : target
    for (const { x, lamp, glow, lens, glowMat, phase } of bollards) {
      const visible = inTrailRange(game.x, x, margin)
      lamp.visible = visible
      glow.visible = visible
      if (!visible && game.time > 0)
        continue
      const shimmer = 0.04 * Math.sin(t * 2.2 + phase)
      glowMat.opacity = 0.12 + 0.62 * nightBlend + shimmer * (0.4 + nightBlend)
      lens.color.setRGB(1, 0.92 + 0.05 * nightBlend, 0.72 + 0.12 * (1 - nightBlend))
    }
  }
}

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

function ivyRail(m: Models, parent: Group, length: number, seed: number, gap?: [number, number]) {
  const rng = randomSource(seed)
  const stems = ['#3a7a3e', '#488d45']
  const greens = ['#4f9c46', '#67b854', '#82cc65']
  const blossoms = ['#fff4c2', '#ffd2dc']
  const inGap = (x: number) => Boolean(gap && x >= gap[0] && x <= gap[1])

  function addVine(points: Vector3[], radius: number, leafCount: number, bloom = false) {
    const curve = new CatmullRomCurve3(points)
    const stem = m.mesh(parent, new TubeGeometry(curve, Math.max(10, points.length * 4), radius, 5, false), stems[rng() > 0.45 ? 0 : 1], [0, 0, 0])
    stem.userData.ownedGeo = true
    for (let i = 0; i < leafCount; i++) {
      const t = (i + 0.25 + rng() * 0.5) / leafCount
      const p = curve.getPointAt(Math.min(1, Math.max(0, t)))
      if (inGap(p.x))
        continue
      const side = i % 2 === 0 ? 1 : -1
      const size = 0.85 + rng() * 0.35
      const leafZ = Math.min(0.165, Math.max(0.068, p.z + (rng() - 0.35) * 0.055))
      const leafMesh = m.ball(
        parent,
        greens[Math.floor(rng() * greens.length)],
        [p.x + (rng() - 0.5) * 0.03, p.y + side * (0.03 + rng() * 0.025), leafZ],
        [0.068 * size, 0.045 * size, 0.018],
      )
      leafMesh.rotation.set((rng() - 0.5) * 0.55, (rng() - 0.5) * 0.65, side * (0.5 + rng() * 0.55))
      if (bloom && rng() < 0.16)
        m.ball(parent, blossoms[rng() > 0.45 ? 0 : 1], [p.x, p.y + 0.03, Math.min(0.168, leafZ + 0.014)], [0.024, 0.024, 0.018])
    }
  }

  // Upper winding vine along the top rail.
  const upperSteps = Math.max(6, Math.round(length * 2.2))
  const upperPts: Vector3[] = []
  for (let i = 0; i <= upperSteps; i++) {
    const u = i / upperSteps
    const x = u * length
    const y = 0.78 + 0.055 * Math.sin(u * Math.PI * 3.2 + seed * 0.01) + (rng() - 0.5) * 0.04
    const z = 0.102 + 0.018 * Math.sin(u * Math.PI * 4)
    upperPts.push(new Vector3(x, y, z))
  }
  addVine(upperPts, 0.018, Math.max(12, Math.round(length * 5.2)), true)

  // Lower secondary vine along the bottom rail.
  const lowerSteps = Math.max(5, Math.round(length * 1.6))
  const lowerPts: Vector3[] = []
  for (let i = 0; i <= lowerSteps; i++) {
    const u = i / lowerSteps
    const x = length * (0.06 + u * 0.88)
    const y = 0.28 + 0.048 * Math.cos(u * Math.PI * 2.8 + seed * 0.02)
    const z = 0.098 + 0.016 * Math.cos(u * Math.PI * 3.5)
    lowerPts.push(new Vector3(x, y, z))
  }
  addVine(lowerPts, 0.015, Math.max(8, Math.round(length * 3.2)), false)

  // Climbing coils spiraling up fence posts.
  const postFractions = length >= 4 ? [0.02, 0.35, 0.75] : [0.06, 0.88]
  for (const frac of postFractions) {
    const px = frac * length
    const coilPts: Vector3[] = []
    for (let i = 0; i <= 6; i++) {
      const u = i / 6
      const y = 0.06 + u * 1.0
      const lean = 0.092 * Math.sin(px * 2.2) * y
      coilPts.push(new Vector3(px + lean + 0.055 * Math.sin(u * Math.PI * 2.4 + frac * 7), y, 0.1 + 0.02 * Math.cos(u * Math.PI * 2.4)))
    }
    addVine(coilPts, 0.015, 7, true)
  }

  // Organic clusters of 2–3 cascading tendrils with open gaps between groups.
  let cursor = 0.28 + rng() * 0.26
  let clusterIdx = 0
  while (cursor < length - 0.22) {
    const groupSize = 2 + (rng() > 0.45 ? 1 : 0)
    for (let j = 0; j < groupSize; j++) {
      const tx = cursor + j * (0.14 + rng() * 0.1)
      if (tx >= length - 0.14)
        break
      if (!inGap(tx)) {
        const dropY = 0.16 + rng() * 0.32
        const sway = (rng() - 0.5) * 0.18
        const baseZ = 0.088 + rng() * 0.067
        const pts = [
          new Vector3(tx, 0.82, baseZ),
          new Vector3(tx + sway * 0.5, (0.82 + dropY) * 0.56, Math.min(0.158, baseZ + (rng() - 0.5) * 0.024)),
          new Vector3(tx + sway, dropY, Math.max(0.082, baseZ - 0.008 + (rng() - 0.5) * 0.02)),
        ]
        addVine(pts, 0.013, 4 + (j % 2), (clusterIdx + j) % 2 === 0)
      }
    }
    cursor += groupSize * 0.22 + 0.55 + rng() * 0.65
    clusterIdx++
  }
}

function directionSign(m: Models, root: Group, x: number) {
  const sign = group(root, x, 0, -0.55)
  sign.rotation.z = -0.045
  sign.scale.setScalar(1.12)
  m.box(sign, wood, [-0.08, 0.51, 0], [0.124, 1.02, 0.14], 0.019)
  const plankGeo = roundedArrow({
    left: -0.43,
    neck: 0.2,
    tip: 0.44,
    shaft: 0.21,
    head: 0.21,
    depth: 0.11,
    radius: 0.032,
    bevel: 0.014,
  })
  const inlayGeo = roundedArrow({
    left: -0.25,
    neck: 0.04,
    tip: 0.24,
    shaft: 0.048,
    head: 0.132,
    depth: 0.024,
    radius: 0.018,
    bevel: 0.007,
  })
  m.mesh(sign, plankGeo, plank, [0, 0.69, 0.05])
  m.mesh(sign, inlayGeo, '#fff5cc', [0, 0.69, 0.152])
  for (const y of [0.56, 0.82])
    m.ball(sign, '#54382e', [-0.1, y, 0.162], [0.021, 0.021, 0.014])
  m.batch(sign)
}

function makePlatforms(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const rng = randomSource(2018)
  const patch = new Garden()
  const wall = new MeshLambertMaterial({ map: art.rock })
  const stones = group(root)
  const platformChunks: { group: Group, centerX: number, halfSpan: number }[] = []
  const cliffDepth = 2.28
  let fringe = 0
  for (const [left, right, y] of platforms) {
    const isHollow = left === gradHollow.left && right === gradHollow.right
    const surfaceY = isHollow ? y - 0.24 : y
    const span = right - left
    const x = left + span / 2
    const height = surfaceY + 4
    const geometry = new RoundedBoxGeometry(span, height, cliffDepth, 2, 0.105)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * span / 2.45, uv.getY(i) * height / 2.45 + 0.17)
    m.mesh(root, geometry, wall, [x, surfaceY - height / 2 - 0.069, 0]).castShadow = false
    const platStones = group(root)
    m.box(platStones, leaf, [x, surfaceY - 0.087, 0], [span, 0.159, cliffDepth + 0.046], 0.074)
    m.box(platStones, '#c4b965', [x, surfaceY - 0.024, 0], [span, 0.037, 1.19])
    for (let u = left; u < right - 0.035;) {
      const width = Math.min(0.36 + rng() * 0.42, right - u)
      m.ball(platStones, rng() > 0.48 ? '#edcf90' : '#ffe2ac', [u + width / 2, surfaceY - 0.029, 0.01], [width * 0.62, 0.057, 0.62], true)
      u += width
    }
    const platBatch = m.batch(platStones)
    if (platBatch)
      platBatch.castShadow = false
    platStones.userData.staticChunk = true
    platformChunks.push({ group: platStones, centerX: x, halfSpan: span / 2 })
    // Never overlap wind-blown cards at identical depth. Repeat a lane only
    // after walking farther than the widest tuft, including across seams.
    for (let u = left; u < right; u += 0.145 + rng() * 0.095) {
      const depth = ((fringe++ * 5) % 13 - 6) * 0.005
      const zone = zoneAt(u)
      const wave = clusterWave(u)
      patch.place(0, u, surfaceY - 0.1 + rng() * 0.085, 1.185 + depth, 0.1 + rng() * 0.1, 0, (0.94 + rng() * 0.44) * 0.86, 1.5)
      if (!isHollow && propClearance(u) >= 0.68 && wave >= (zone === 'city' ? 0.52 : 0.34))
        patch.place(rng() > 0.88 ? 1 + Math.floor(rng() * 2) : 0, u, surfaceY, -0.89 + depth, rng() * 0.14 + 0.09)
      if (rng() < 0.09) {
        const h = 0.22 + rng() * 0.34
        patch.place(3, u, surfaceY - h * 0.82, 1.255 + depth, h, 0, (0.8 + rng() * 0.32) * 0.86)
        patch.place(0, u + 0.1, surfaceY - h * 0.96, 1.325 + depth, h * 0.46, 0, 0.86)
      }
    }
    for (let u = left; u < right; u += 0.82) {
      const zone = zoneAt(u)
      if (isHollow || propClearance(u) < 1.05 || clusterWave(u) < (zone === 'city' ? 0.72 : 0.48))
        continue
      patch.place(3, u, surfaceY - 0.1, -1.25 - rng() * 0.62, 0.36 + rng() * 0.42, 0, 0.62 + 0.24 * rng())
      if (rng() < 0.24)
        patch.place(1, u, surfaceY - 0.02, -1.15 + 0.06 * Math.sin(u * 4), 0.38 + rng() * 0.18)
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
  for (let u = start - 6; u < 46; u += 0.24 + rng() * 0.18) {
    if (!Number.isFinite(floorAt(u, 0)))
      continue
    const spread = ((tuft++ * 23) % 37 - 18) * 0.01
    const r = rng()
    const zone = zoneAt(u)
    const wave = clusterWave(u)
    const heightScale = zone === 'city' ? 0.78 : 1
    const h = clamp(floorAt(u, 1) - 1.22, 0, 0.28)
    if (wave >= (zone === 'city' ? 0.42 : 0.26))
      patch.place(r < 0.61 ? 0 : r < 0.72 ? 1 : r < 0.86 ? 2 : 3, u, h - 1.42, 2.05 + spread, (0.48 + rng() * 0.56) * heightScale)
    if (wave >= 0.32 || rng() < 0.35)
      patch.place(rng() < 0.72 ? 0 : 3, u, h - 2.41, 3.05 + spread, (1.02 + rng() * 0.72) * heightScale, 0, 0.3 + rng() * 0.42)
    if (wave >= 0.28 || rng() < 0.42)
      patch.place(rng() < 0.66 ? 0 : 3, u, h - 4.11, 3.66 + spread, (2.25 + rng() * 0.38) * heightScale, 0, 0.24 + rng() * 0.22)
    if (rng() < 0.28) {
      transform.position.set(u, h - 1.24, 1.43)
      transform.rotation.z = rng() * 2.1
      transform.scale.set(0.43 + rng() * 0.42, 0.64 + rng() * 0.4, 0.46)
      transform.updateMatrix()
      rocks.setMatrixAt(rocks.count++, transform.matrix)
    }
  }
  const earthLeft = seaEdge + 0.1
  const earthSpan = 46 - earthLeft
  m.box(stones, earth, [earthLeft + earthSpan / 2, -2.89, 1.43], [earthSpan, 2.35, 1.48])
  const islandSpan = birthIsland.right - birthIsland.left
  m.box(stones, earth, [birthIsland.left + islandSpan / 2, -2.89, 1.43], [islandSpan, 2.35, 1.48])
  const stonesBatch = m.batch(stones)
  if (stonesBatch)
    stonesBatch.castShadow = false
  stones.userData.staticChunk = true
  const rails = group(root)
  rails.userData.staticChunk = true
  const fences: [number, number, number, number?, [number, number]?][] = [
    [seaEdge + 0.45, 0, 7.0],
    [stations.launch + 4.56, 0.88, 2.35],
    [stations.cooling - 1.2, 0.88, 1.05],
    [stations.landing + 2.45, 0.24, 1.05],
    [stations.advStart, 0.24, 1.72],
    [stations.travel, 0.24, 2.2],
    [stations.forest, 0.24, 1.5],
    [stations.dark - 0.08, 0.24, 1.72],
    [stations.blog, 0.24, 2.7],
    [stations.cookStart + 0.6, 0.24, 3.5],
    [stations.manor + 0.04, 0.24, 0.58],
    [stations.reading - 0.85, 0.24, 2.4],
    [stations.torch + 0.9, 1.12, 1.6],
    [stations.wechat + 0.68, 0.24, 1.72],
    [stations.maintain + 0.1, 0.65, 1.0],
    [stations.template + 0.2, 0.36, 5.2, 3565, [1.15, 2.25]],
    [41.4, 0, 2.2],
  ]
  const fenceEntries: { section: Group, centerX: number, halfSpan: number }[] = []
  for (const [x, y, span, ivySeed, ivyGap] of fences) {
    const section = group(rails, x, y, -0.9)
    fence(m, section, span)
    if (ivySeed)
      ivyRail(m, section, span, ivySeed, ivyGap)
    const fenceBatch = m.batch(section)
    if (fenceBatch && quality.mobile)
      fenceBatch.castShadow = false
    fenceEntries.push({ section, centerX: x + span / 2, halfSpan: span / 2 })
  }
  directionSign(m, root, start + 2.72)
  root.children.at(-1)!.userData.staticChunk = true
  patch.place(5, seaEdge + 1.05, -0.64, -1.85, 4.25)
  patch.place(5, stations.cooling + 0.15, 0.07, -2.45, 3.35)
  patch.place(4, stations.element + 0.5, 0, -2.13, 3.31)
  patch.place(5, stations.forest - 0.45, 0, -2.37, 3.79)
  patch.place(5, stations.dark + 0.33, 0, -2.46, 3.67)
  patch.place(5, stations.cookStart + 1.16, 0, -2.43, 3.5)
  patch.place(5, 43.2, -0.11, -2.1, 3.75)
  const highlights = group(root)
  const water = new MeshBasicMaterial({ color: '#4baac8', side: DoubleSide })
  for (const [x, length] of [[stations.fan + 2.6, 3.28], [(stations.bridgeStart + stations.bridgeEnd) / 2, 4.74]]) {
    m.box(root, water, [x, -1.22, 0], [length, 0.18, 4.4]).castShadow = false
    for (let i = 0; i < 15; i++)
      m.box(highlights, '#b2f9ff', [x + (rng() - 0.5) * length, -1.118, rng() * 4 - 2], [rng() * 0.35, 0.024, 0.074])
  }
  m.batch(highlights)!.castShadow = false
  highlights.userData.staticChunk = true
  const breeze = patch.build(root, art, quality.alphaToCoverage)
  return (gameX: number, t: number) => {
    const margin = getTrailCullMargin()
    for (const chunk of platformChunks)
      chunk.group.visible = Math.abs(gameX - chunk.centerX) <= chunk.halfSpan + margin
    for (const fenceEntry of fenceEntries)
      fenceEntry.section.visible = Math.abs(gameX - fenceEntry.centerX) <= fenceEntry.halfSpan + margin
    breeze(t)
  }
}

function fan(m: Models, root: Group) {
  const holder = group(root)
  // Right bank: Air conditioner lowers temp to 16°C and freezes river #1 into a walkable ice bridge.
  const unit = group(holder, propsX.ac, 0.24, -1.08)
  unit.rotation.y = -0.18
  unit.scale.setScalar(0.88)
  for (const x of [-0.67, 0.67])
    m.box(unit, wood, [x, 1.05, 0], [0.084, 2.1, 0.12])
  m.batch(unit)
  const vane = acBody(m, group(unit, 0, 2.1), { movable: true })

  // Left bank: Electric fan blows the player rightward across the river chasm.
  const spin = electricFanUnit(m, group(holder, propsX.electricFan, 0.38, -0.6))
  const rings = Array.from({ length: 5 }, () => {
    const effect = new Mesh(new TorusGeometry(0.63, 0.01, 4, 36, Math.PI * 1.63), new MeshBasicMaterial({
      color: '#daffff',
      transparent: true,
      depthWrite: false,
    }))
    holder.add(effect)
    return effect
  })

  // Frost sheen over river water + sculpted translucent ice bridge slabs growing right -> left.
  const riverLeft = stations.fan + 1
  const riverRight = stations.landing
  const riverSpan = riverRight - riverLeft
  const frostSheenMat = new MeshBasicMaterial({
    color: '#c8f6ff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })
  const frostSheen = m.box(holder, frostSheenMat, [(riverLeft + riverRight) / 2, -1.11, 0], [riverSpan + 0.08, 0.028, 4.35])
  frostSheen.castShadow = false

  const iceMat = new MeshLambertMaterial({
    color: '#b6f1ff',
    emissive: '#38bdf8',
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.86,
  })
  const trimMat = new MeshBasicMaterial({ color: '#eefcff', transparent: true, opacity: 0.9 })
  const slabCount = 12
  const slabW = riverSpan / slabCount
  const slabs = Array.from({ length: slabCount }, (_, i) => {
    const x = riverRight - (i + 0.5) * slabW
    const y = floorAt(x, 0, true)
    const slab = group(holder, x, y, 0)
    const deckGeo = new RoundedBoxGeometry(slabW * 1.02, 0.18, 1.92, 1, 0.036)
    deckGeo.translate(0, -0.09, 0)
    const iceGeos = [deckGeo.index ? deckGeo.toNonIndexed() : deckGeo]
    for (const z of [-0.72, 0.08, 0.72]) {
      const len = 0.22 + ((i * 7 + (z > 0 ? 3 : 1)) % 5) * 0.09
      const icicleGeo = new RoundedBoxGeometry(0.09, len, 0.09, 1, 0.02)
      icicleGeo.translate(((i % 2) - 0.5) * 0.06, -0.18 - len * 0.45, z)
      iceGeos.push(icicleGeo.index ? icicleGeo.toNonIndexed() : icicleGeo)
    }
    const mergedIce = mergeGeometries(iceGeos)!
    iceGeos.forEach(geo => geo.dispose())
    if (deckGeo.index)
      deckGeo.dispose()
    const iceMesh = m.mesh(slab, mergedIce, iceMat, [0, 0, 0])
    iceMesh.castShadow = false
    iceMesh.userData.ownedGeo = true
    const cap = m.box(slab, trimMat, [0, -0.006, 0], [slabW * 0.94, 0.025, 1.72], 0.01)
    cap.castShadow = false
    return slab
  })

  // Chilly frost mist rings blowing leftward from the AC onto the river.
  const frostRings = Array.from({ length: 4 }, () => {
    const mist = new Mesh(new TorusGeometry(0.46, 0.018, 5, 24, Math.PI * 1.45), new MeshBasicMaterial({
      color: '#d8fbff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }))
    mist.userData.keepColor = true
    holder.add(mist)
    return mist
  })

  let gust = 0
  return (game: Journey, t: number, dt: number) => {
    const visible = inTrailRange(game.x, -72, 24)
    holder.visible = visible
    if (!visible && game.time > 0)
      return
    spin(game.pulse('electricFan', 1.2), game.fanSpeed, t, dt)
    const pulse = game.pulse('fan', 1.2)
    gust = t ? (gust + dt * pulse * 1.34) % 1 : 0
    const shake = pulse * Math.sin((1 - pulse) * Math.PI * 12)
    vane(shake, game.riverFrozen)
    rings.forEach((mesh, i) => {
      mesh.visible = game.fanActive && !game.riverFrozen
      if (!mesh.visible)
        return
      const f = (t * (0.62 + 0.18 * game.fanSpeed) + gust + i / rings.length) % 1
      mesh.rotation.set(Math.PI * 0.46, Math.PI * 0.36, f * Math.PI * 2 + i)
      mesh.position.set(propsX.electricFan + 0.4 + f * 3.8, 1.15 + f * 1.45, -0.35 * (1 - f))
      mesh.scale.setScalar((0.46 + 0.78 * f) * (1 + 0.35 * pulse + 0.12 * game.fanSpeed))
      mesh.material.opacity = (0.68 + 0.12 * game.fanSpeed) * Math.sin(f * Math.PI)
    })

    const ice = game.iceProgress
    frostSheen.visible = ice > 0.01
    frostSheenMat.opacity = ice * 0.78
    slabs.forEach((slab, i) => {
      const k = smooth((ice * (slabCount + 2) - i) / 3)
      slab.visible = k > 0.01
      slab.scale.set(k, Math.max(0.15, k), 0.7 + 0.3 * k)
    })

    frostRings.forEach((mist, i) => {
      mist.visible = game.riverFrozen || pulse > 0.05
      if (!mist.visible)
        return
      const f = (t * 0.72 + i / frostRings.length) % 1
      mist.position.set(propsX.ac - 0.55 - f * 3.6, 1.85 - f * 1.42, -0.92 + f * 0.85)
      mist.rotation.set(0.35, -0.5, f * 3.2 + i)
      mist.scale.setScalar(0.55 + f * 0.9)
      mist.material.opacity = (game.riverFrozen ? 0.56 : 0.7 * pulse) * Math.sin(f * Math.PI)
    })
  }
}

function bridge(m: Models, root: Group) {
  const holder = group(root)
  const count = 14
  const { bridgeStart, bridgeEnd } = stations
  const width = (bridgeEnd - bridgeStart) / count
  const midX = (bridgeStart + bridgeEnd) / 2
  const planks = Array.from({ length: count }, (_, i) => {
    const x = bridgeStart + (i + 0.5) * width
    const step = group(holder, x, floorAt(x, 1), 0)
    m.box(step, i % 2 ? plank : '#e2a85c', [0, -0.081, 0], [width * 0.96, 0.15, 1.69], 0.035)
    m.box(step, '#785328', [0, -0.173, 0], [width * 1.09, 0.095, 1.21])
    for (const z of [-0.71, 0.71]) {
      m.ball(step, '#493c2d', [0, -0.008, z], [0.03, 0.02, 0.03], true)
      m.ball(step, i % 2 ? '#7fc03d' : leaf, [0.024, -0.192, z * 1.09], [0.185, 0.059, 0.092], true).rotation.z = 0.5
    }
    m.batch(step)
    return step
  })
  return (game: Journey) => {
    const visible = inTrailRange(game.x, midX, 24)
    holder.visible = visible
    if (!visible && game.time > 0)
      return
    const amount = game.bridge
    planks.forEach((obj, i) => {
      const k = smooth((amount * (count + 2) - i) / 3)
      obj.visible = k > 0
      obj.scale.setScalar(k)
      obj.rotation.z = -1.4 * (1 - k)
    })
  }
}

export function makeTrail(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const garden = makePlatforms(m, root, art, quality)
  const updateDecor = buildZonedDecor(m, root, art)
  const projects = makeProjects(m, root, art, quality)
  const contacts = [
    [propsX.hamster, -0.8, 1.58],
    [propsX.hotpot, -0.66, 0.96],
    [propsX.electricFan, -0.56, 1.48],
    [stations.kitchen - 0.44, -0.68, 1.12],
    [stations.kitchen + 0.53, -0.69, 1.22],
    [propsX.couplets - 0.74, -0.83, 0.94],
    [propsX.couplets + 0.74, -0.83, 0.94],
  ]
  const shade = new InstancedMesh(new PlaneGeometry(), new MeshBasicMaterial({
    map: art.soft,
    color: '#32212a',
    opacity: 0.59,
    transparent: true,
    depthWrite: false,
  }), contacts.length)
  const decal = new Object3D()
  decal.rotation.x = -Math.PI / 2
  contacts.forEach(([x, z, width], i) => {
    decal.position.set(x, floorAt(x, 1) + 0.032, z)
    decal.scale.set(width, 0.91, 1)
    decal.updateMatrix()
    shade.setMatrixAt(i, decal.matrix)
  })
  root.add(shade)
  shade.userData.staticChunk = true
  const blow = fan(m, root)
  const grow = bridge(m, root)
  const sapling = new Garden()
  sapling.place(5, 0, 0, 0, 3.73)
  const tree = group(root, stations.badge + 0.98, 0.84, -1.81)
  const rustle = sapling.build(tree, art, quality.alphaToCoverage)
  const post = group(root, stations.envelope, 0.99, -0.93)
  m.box(post, wood, [0, 0.53, 0], [0.1, 0.99, 0.1])
  m.batch(post)
  const mailbox = group(post, 0, 0.74)
  m.box(mailbox, '#da3824', [0, 0.23, 0], [0.72, 0.46, 0.4], 0.105)
  m.box(mailbox, '#942b23', [0, 0.251, 0.199], [0.47, 0.069, 0.022])
  m.box(mailbox, '#ffbd4c', [0, 0.201, 0.218], [0.49, 0.04, 0.045])
  m.batch(mailbox)
  const badgeTextures = {
    arctic: art.ghArctic,
    pullShark: art.ghPullShark,
    starstruck: art.ghStarstruck,
  } as const
  const badgeAccents = {
    arctic: { glow: '#fff1b0', rim: '#88c9e8', fleck: '#eaf8ff' },
    pullShark: { glow: '#ffd24c', rim: '#e0b354', fleck: '#fff5a2' },
    starstruck: { glow: '#ffb631', rim: '#e09a42', fleck: '#fff5a2' },
  } as const
  const gifts = [
    ...stars.map(s => ({ ...s, kind: 0 as const })),
    { id: undefined, x: stations.envelope, y: 2.69, kind: 2 as const },
  ].map(({ id, x, y, kind }) => {
    const item = group(root, x, y, 0.17)
    if (kind === 0 && id) {
      item.userData.keepColor = true
      const backing = new Mesh(
        new CylinderGeometry(0.465, 0.465, 0.028, 28),
        new MeshLambertMaterial({ color: '#fffaf0' }),
      )
      backing.rotation.x = Math.PI / 2
      backing.renderOrder = 2
      backing.userData.keepColor = true
      item.add(backing)

      const rim = new Mesh(
        new TorusGeometry(0.465, 0.017, 8, 32),
        new MeshLambertMaterial({ color: badgeAccents[id].rim }),
      )
      rim.renderOrder = 2
      rim.userData.keepColor = true
      item.add(rim)

      const backRing = new Mesh(
        new TorusGeometry(0.24, 0.01, 6, 24),
        new MeshLambertMaterial({ color: '#e7dcc6' }),
      )
      backRing.position.z = -0.015
      backRing.renderOrder = 2
      backRing.userData.keepColor = true
      item.add(backRing)

      const badge = new Mesh(new PlaneGeometry(0.84, 0.84), new MeshBasicMaterial({
        map: badgeTextures[id],
        transparent: true,
        alphaTest: 0.12,
      }))
      badge.position.z = 0.017
      badge.renderOrder = 3
      badge.userData.keepColor = true
      item.add(badge)
    }
    else {
      pickup(art, item, kind, 1.06)
    }
    const accent = id ? badgeAccents[id] : undefined
    const glow = new Mesh(
      new PlaneGeometry(1.67, 1.67),
      new MeshBasicMaterial({
        map: art.soft,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        color: accent?.glow ?? '#ff7839',
      }),
    )
    glow.position.z = -0.032
    glow.renderOrder = 1
    glow.userData.keepColor = true
    item.add(glow)
    const flecks = Array.from({ length: 6 }, (_, j) => {
      const diamond = m.ball(item, accent?.fleck ?? '#fff5a2', [0, 0, 0], [0.016, 0.035, 0.016], true)
      diamond.position.set(Math.cos(j * 2.4) * 0.48, Math.sin(j * 2.4) * 0.4, 0.08)
      return diamond
    })
    return { item, glow, flecks, x, y, kind, since: 0 }
  })
  root.updateMatrixWorld(true)
  for (const child of root.children) {
    if (child.userData.staticChunk || (child instanceof Mesh && !child.userData.dynamic))
      freezeStaticSubtree(child)
  }
  return (game: Journey, t: number, dt: number) => {
    garden(game.x, t)
    updateDecor(game, t, dt)
    projects(game, t)
    const treeVis = inTrailRange(game.x, tree.position.x)
    tree.visible = treeVis && game.bridge > 0
    if (tree.visible || game.time === 0) {
      rustle(t)
      tree.scale.setScalar(smooth(game.bridge))
    }
    blow(game, t, dt)
    const postVis = inTrailRange(game.x, post.position.x)
    post.visible = postVis
    if (postVis || game.time === 0) {
      const pulse = game.pulse('mailbox', 0.9)
      mailbox.rotation.z = 0.32 * pulse * Math.sin((1 - pulse) * Math.PI * 6)
    }
    grow(game)
    gifts.forEach((gift, i) => {
      const { item, glow, flecks, x, y, kind } = gift
      const taken = kind === 0 ? game.collected[i] : game.posted
      gift.since = taken ? clamp(gift.since + dt * 2.5) : 0
      const a = gift.since
      item.visible = a < 1 && inTrailRange(game.x, x)
      if (!item.visible)
        return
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
