import type { Group, Object3D, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  Bone,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Line3,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Shape,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { clamp, floorAt, ground, propsX, resolveHomeWalls, seaEdge, smooth, trailFacing } from '../game/level'
import { inTrailRange } from './cull'
import { group } from './models'

type Point = [number, number, number]
const { abs, cos, exp, min, max, PI, sin, sqrt } = Math

// Normal Puppy's original mold and surface nets (normal-puppy/apps/squishy/scripts).
function blend(a: number, b: number, k: number) {
  const h = max(k - abs(a - b), 0)
  return min(a, b) - (h * h * 0.25) / k
}

function ell(x: number, y: number, z: number, w: number, h: number, d: number) {
  x /= w
  y /= h
  z /= d
  return (sqrt(x * x + y * y + z * z) - 1) * min(w, h, d)
}

function rounded(x: number, y: number, z: number, w: number, h: number, d: number, p: number) {
  return ((abs(x / w) ** p + abs(y / h) ** p + abs(z / d) ** p) ** (1 / p) - 1) * min(w, h, d)
}

function puppyField(x: number, y: number, z: number) {
  const ax = abs(x)
  const u = y - 0.274 - 0.048 * x
  const w = 1.012 - 0.073 * u + 0.087 * exp(-((u + 0.47) ** 2) * 14)
  const head = rounded(x, u, z, w, 0.878, 0.835, 2.24)
  // Soft scallops at the outside of the floppy ears, like the logo.
  const ex = ax - 1.343
  const ey = y - 0.695 - 0.047 * x + 0.16 * ex
  let ear = ell(ex, ey, z + 0.127, 0.461, 0.51, 0.428)
  ear = blend(ear, ell(ex + 0.038, ey - 0.334, z + 0.104, 0.33, 0.304, 0.338), 0.086)
  ear = blend(ear, ell(ex - 0.281, ey + 0.012, z + 0.115, 0.312, 0.361, 0.344), 0.083)
  ear = blend(ear, ell(ex + 0.062, ey + 0.294, z + 0.083, 0.34, 0.316, 0.344), 0.081)
  ear = blend(ear, ell(ex + 0.338, ey - 0.118, z + 0.11, 0.244, 0.346, 0.336), 0.077)
  let face = blend(head, ear, 0.087)
  if (y > -0.22)
    return face
  const body = ell(x, y + 0.915, z + 0.054, 0.55, 0.521, 0.477)
  const a = ax - 0.587
  const b = y + 0.813
  const arm = ell(a * 0.817 + b * 0.577, -a * 0.577 + b * 0.817, z - 0.081, 0.369, 0.222, 0.25)
  const foot = ell(ax - 0.335, y + 1.331 + 0.196 * (ax - 0.335), z - 0.099, 0.266, 0.269, 0.352)
  let torso = blend(body, arm, 0.157)
  torso = blend(torso, foot, 0.115)
  torso = blend(torso, ell(x - 0.165, y + 1.013, z + 0.546, 0.218, 0.224, 0.25), 0.12)
  face = blend(face, torso, 0.098)
  return face
}

// Sample the front of a mold for raised, form-fitting details.
function front(x: number, y: number) {
  let z = 2
  for (let i = 0; i < 45; ++i) {
    const step = puppyField(x, y, z)
    if (abs(step) < 0.00001)
      break
    z -= step
    if (z < -1.8)
      throw new Error(`Outside the mold at ${x}, ${y}`)
  }
  return z
}

// Surface nets. One vertex per cell cut by the zero set, averaged on the
// cell's crossing edges. Triangulate each quad around an oriented grid edge.
function surface() {
  // Offset the lattice to avoid ambiguous crossings at the ear and arm joins.
  const spacing = 0.116
  const [x0, y0, z0, x1, y1, z1] = [-2.088, -1.685, -1.004, 2.088, 1.56, 1.053]
  const nx = Math.ceil((x1 - x0) / spacing) + 1
  const ny = Math.ceil((y1 - y0) / spacing) + 1
  const nz = Math.ceil((z1 - z0) / spacing) + 1
  const row = nx * ny
  const offsets = [
    0,
    1,
    nx,
    nx + 1,
    row,
    row + 1,
    row + nx,
    row + nx + 1,
  ]
  const stride = [1, nx, row]
  const points = new Float32Array(row * nz)
  const cells = new Int32Array(row * nz).fill(-1)
  const vertices: number[] = []
  const indices: number[] = []
  for (let k = 0, idx = 0; k < nz; ++k) {
    for (let j = 0; j < ny; ++j) {
      for (let i = 0; i < nx; ++i) points[idx++] = puppyField(x0 + i * spacing, y0 + j * spacing, z0 + k * spacing)
    }
  }
  const signs = new Float32Array(8)
  for (let k = 0; k < nz - 1; ++k) {
    for (let j = 0; j < ny - 1; ++j) {
      for (let i = 0; i < nx - 1; ++i) {
        const idx = k * row + j * nx + i
        let mask = 0
        for (let t = 0; t < 8; ++t) {
          const f = points[idx + offsets[t]]
          signs[t] = f
          if (f < 0)
            mask |= 1 << t
        }
        if (mask === 0 || mask === 255)
          continue
        let sx = 0
        let sy = 0
        let sz = 0
        let count = 0
        for (let t = 0; t < 7; ++t) {
          for (let bit = 1; bit <= 4; bit *= 2) {
            if ((t & bit) !== 0)
              continue
            const a = signs[t]
            const b = signs[t | bit]
            if ((a < 0) === (b < 0))
              continue
            const f = a / (a - b)
            sx += bit === 1
              ? f
              : t & 1
            sy += bit === 2
              ? f
              : (t >> 1) & 1
            sz += bit === 4
              ? f
              : (t >> 2) & 1
            count++
          }
        }
        const vi = vertices.length / 3
        cells[idx] = vi
        vertices.push(
          x0 + (i + sx / count) * spacing,
          y0 + (j + sy / count) * spacing,
          z0 + (k + sz / count) * spacing,
        )
        for (let axis = 0; axis < 3; ++axis) {
          if ((signs[0] < 0) === (signs[1 << axis] < 0))
            continue
          const u = stride[(axis + 1) % 3]
          const v = stride[(axis + 2) % 3]
          const a = cells[idx - u]
          const b = cells[idx - u - v]
          const c = cells[idx - v]
          if (a < 0 || b < 0 || c < 0)
            throw new Error('Increase sculpt bounds.')
          if (signs[0] < 0)
            indices.push(vi, a, b, vi, b, c)
          else indices.push(vi, c, b, vi, b, a)
        }
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  // Fair the surface to remove grid-aligned ridges; use exact SDF gradients.
  const p = geo.attributes.position.array
  const weights = new Float32Array(p.length / 3)
  const tmp = new Float32Array(p.length)
  for (let pass = 0; pass < 2; pass++) {
    weights.fill(0)
    tmp.fill(0)
    for (let q = 0; q < indices.length; q++) {
      const i = indices[q]
      const j = indices[q % 3 === 2
        ? q - 2
        : q + 1]
      weights[i]++
      for (let c = 0; c < 3; c++) tmp[3 * i + c] += p[3 * j + c]
    }
    for (let q = 0; q < p.length; q++) p[q] += 0.42 * (tmp[q] / weights[Math.floor(q / 3)] - p[q])
  }
  const normals = new Float32Array(p.length)
  const e = 0.003
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]
    const y = p[i + 1]
    const z = p[i + 2]
    const n = new Vector3(
      puppyField(x + e, y, z) - puppyField(x - e, y, z),
      puppyField(x, y + e, z) - puppyField(x, y - e, z),
      puppyField(x, y, z + e) - puppyField(x, y, z - e),
    )
    // Undo shrinkage from fairing, especially around the tiny feet and ears.
    const step = puppyField(x, y, z) / max(n.lengthSq(), 1e-10) * 2 * e
    p[i] -= n.x * step
    p[i + 1] -= n.y * step
    p[i + 2] -= n.z * step
    n.normalize().toArray(normals, i)
  }
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geo
}

function drop(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  roll = 0,
  pitch = 0,
  yaw = 0,
  tweak?: (...point: Point) => Point,
  segments = 10,
) {
  const geo = new SphereGeometry(1, segments, Math.ceil(segments * 0.66))
  if (tweak) {
    const p = geo.attributes.position
    for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...tweak(p.getX(i), p.getY(i), p.getZ(i)))
    geo.computeVertexNormals()
    // Share smooth normals across the parametric seam and poles.
    const n = geo.attributes.normal
    const last = Math.ceil(segments * 0.66)
    for (let j = 0; j <= last; ++j) {
      const i = j * (segments + 1)
      const extra = j === 0 || j === last
        ? segments
        : 1
      const step = segments / extra
      const sum = new Vector3()
      for (let k = 0; k <= extra; ++k) sum.add(new Vector3().fromBufferAttribute(n, i + k * step))
      sum.normalize()
      for (let k = 0; k <= extra; ++k) n.setXYZ(i + k * step, sum.x, sum.y, sum.z)
    }
  }
  return geo.scale(w, h, d).rotateX(pitch).rotateY(yaw).rotateZ(roll).translate(x, y, z)
}

// Bind in mold space before adding the companion to the moving world.
function buildPuppyModel(m: Models, parent: Group) {
  const geometry = surface()
  const position = geometry.attributes.position
  geometry.computeBoundingBox()
  const lift = -geometry.boundingBox!.min.y
  const bones: Bone[] = []
  function joint(name: string, parent: Bone | null, x: number, y: number, z: number) {
    const bone = new Bone()
    bone.name = name
    bone.position.set(x, y, z)
    parent?.add(bone)
    bones.push(bone)
    return bone
  }

  const root = joint('rootBone', null, 0, 0, 0)
  const pelvis = joint('pelvisBone', root, 0, lift - 1.09, 0)
  const spine = joint('spineBone', pelvis, 0, 0.13, 0)
  const head = joint('headBone', spine, 0, 0.48, 0)
  const tail = joint('tailBone', pelvis, 0.09, 0.08, -0.36)
  const sides = [1, -1].map((s) => {
    const side = s > 0 ? 'L' : 'R'
    const ear = joint(`ear${side}Bone`, head, s * 0.94, 1.22, -0.1)
    const arm = joint(`arm${side}Bone`, spine, s * 0.36, 0.02, 0.05)
    const leg = joint(`leg${side}Bone`, pelvis, s * 0.24, -0.03, 0.025)
    return { s, ear, arm, leg }
  })

  // Compact envelopes around each rest segment. Region masks keep the
  // oversized cheeks from following the arms and the tail off the heels.
  root.updateMatrixWorld(true)
  const vertex = new Vector3()
  const nearest = new Vector3()
  function envelope(bone: Bone, tip: Point, radius: number) {
    const start = bone.getWorldPosition(new Vector3())
    start.y -= lift
    const segment = new Line3(start, new Vector3(...tip))
    return () => {
      segment.closestPointToPoint(vertex, true, nearest)
      return smooth(1 - nearest.distanceTo(vertex) / radius)
    }
  }
  const earField = envelope(sides[0].ear, [1.61, 0.64, -0.1], 1.1)
  const armField = envelope(sides[0].arm, [0.78, -0.67, 0.08], 0.55)
  const legField = envelope(sides[0].leg, [0.36, -1.39, 0.1], 0.62)
  const tailField = envelope(tail, [0.17, -1, -0.68], 0.44)
  const colors = new Float32Array(position.count * 3)
  const indices = new Uint16Array(position.count * 4)
  const weights = new Float32Array(indices.length)
  const white = new Color('#fff6ed')
  const blush = new Color('#ff9fb7')
  const tint = new Color()
  const scores = bones.map(() => 0)
  const order = bones.map((_, i) => i)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const ax = abs(x)
    const d = ((ax - 0.6) / 0.238) ** 2 + ((y + 0.122 - 0.047 * x) / 0.2) ** 2
    const paint = clamp((1.65 - d) * 1.32) * (0.54 + 0.39 * exp(-d)) * clamp((z - 0.155) * 4)
    tint.copy(white).lerp(blush, paint).toArray(colors, i * 3)

    scores.fill(0)
    vertex.set(x, y, z)
    const puff = smooth((-z - 0.33) / 0.29) * smooth(tailField() * 1.6)
    vertex.x = ax
    const side = sides[x > 0 ? 0 : 1]
    const skull = smooth((y + 0.67 - 0.21 * ax) / 0.32)
    const flap = smooth((ax - 0.82) / 0.43) * smooth(earField() * 2.3)
    const reach = smooth((ax - 0.31) / 0.39) * smooth(armField() * 1.75)
    const step = smooth((-y - 1.06) / 0.33) * smooth(legField() * 2) * smooth(ax / 0.19)
    const chest = smooth((y + 1.18) / 0.36)
    const torso = (1 - skull) * (1 - puff)
    scores[bones.indexOf(head)] = skull * (1 - flap)
    scores[bones.indexOf(side.ear)] = skull * flap
    scores[bones.indexOf(tail)] = (1 - skull) * puff
    scores[bones.indexOf(side.arm)] = torso * chest * reach
    scores[bones.indexOf(spine)] = torso * chest * (1 - reach)
    scores[bones.indexOf(side.leg)] = torso * (1 - chest) * step
    scores[bones.indexOf(pelvis)] = torso * (1 - chest) * (1 - step)
    order.sort((a, b) => scores[b] - scores[a])
    const sum = scores[order[0]] + scores[order[1]] + scores[order[2]] + scores[order[3]]
    for (let j = 0; j < 4; j++) {
      indices[i * 4 + j] = order[j]
      weights[i * 4 + j] = scores[order[j]] / sum
    }
  }
  geometry.translate(0, lift, 0)
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
  const rootMesh = new SkinnedMesh(geometry, new MeshLambertMaterial({ vertexColors: true }))
  rootMesh.name = 'Marshmallow'
  rootMesh.add(root)
  const skeleton = new Skeleton(bones)
  rootMesh.bind(skeleton)
  rootMesh.frustumCulled = false
  rootMesh.castShadow = rootMesh.receiveShadow = true
  const puppy = group(parent)
  puppy.name = 'NormalPuppy'
  puppy.scale.setScalar(0.18)
  puppy.add(rootMesh)
  const eyes = accessories(m, head, spine)
  return { root, pelvis, spine, head, tail, sides, eyes, hipHeight: pelvis.position.y }
}

function accessories(m: Models, head: Bone, spine: Bone) {
  const face = group(head, 0, 0.48, 0)
  const blue = '#86ccfc'
  function add(parent: Group, name: string, geometry: BufferGeometry, color: string) {
    const part = m.mesh(parent, geometry, color, [0, 0, 0])
    part.name = name
    part.userData.ownedGeo = true
  }
  function point(x: number, y: number, depth = 0.009): Point {
    y += 0.048 * x
    return [x, y, front(x, y) + depth]
  }
  const eyes = [-1, 1].map((s) => {
    const eye = group(head, 0, 0.532 + s * 0.419 * 0.048, 0)
    const curve = Array.from({ length: 13 }, (_, i) => {
      const a = PI * i / 12
      return new Vector3(...point(s * 0.419 + 0.092 * cos(a), 0.052 + 0.103 * sin(a)))
    })
    const arc = new TubeGeometry(new CatmullRomCurve3(curve), 12, 0.0355, 7)
    const pos = arc.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 8) / 12
      const center = arc.parameters.path.getPointAt(u)
      const v = new Vector3().fromBufferAttribute(pos, i).lerp(center, 0.24 * (2 * u - 1) ** 4)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    const pivot = 0.48 - eye.position.y
    add(eye, 'Happy eye', arc.translate(0, pivot, 0), '#783a39')
    for (const end of [curve[0], curve[12]])
      add(eye, 'Lash', drop(end.x, end.y + pivot, end.z, 0.027, 0.027, 0.027, 0, 0, 0, undefined, 6), '#783a39')
    m.batch(eye)
    return eye
  })
  const nose = new Mesh(new SphereGeometry(1, 10, 7), new MeshPhongMaterial({ color: '#fc789b', shininess: 42 }))
  nose.position.set(...point(0, 0, 0.018))
  nose.position.y += 0.48
  nose.scale.set(0.054, 0.034, 0.032)
  nose.rotation.z = 0.05
  head.add(nose)

  const smile = new Shape()
  smile.moveTo(-0.152, -0.098)
  smile.bezierCurveTo(-0.115, -0.132, -0.068, -0.132, 0, -0.111)
  smile.bezierCurveTo(0.068, -0.132, 0.115, -0.132, 0.152, -0.098)
  smile.bezierCurveTo(0.106, -0.183, 0.09, -0.276, 0, -0.276)
  smile.bezierCurveTo(-0.09, -0.276, -0.106, -0.183, -0.152, -0.098)
  const edge = smile.getPoints(8).slice(0, -1).map(p => new Vector3(...point(p.x, p.y, 0.012)))
  const mouth = new BufferGeometry().setFromPoints([new Vector3(...point(0, -0.17, 0.012)), ...edge])
  mouth.setIndex(edge.flatMap((_, i) => [0, (i + 1) % edge.length + 1, i + 1]))
  mouth.computeVertexNormals()
  add(face, 'Smile', mouth, '#9a3e4c')
  add(face, 'Smile rim', new TubeGeometry(new CatmullRomCurve3(edge, true), 36, 0.017, 6, true), '#8e3945')
  add(face, 'Tongue', drop(...point(0.001, -0.207, 0.019), 0.078, 0.052, 0.028, 0.05, 0.33), '#ff96a6')

  // Beret: powder-blue piping, berry dome, lemon pompon.
  const tilt = -0.404
  function hat(x: number, y: number, z: number): Point {
    return [0.305 + x * cos(tilt) - y * sin(tilt), 1.102 + x * sin(tilt) + y * cos(tilt), z + 0.315]
  }
  add(face, 'Beret piping', drop(...hat(0, 0, 0), 0.445, 0.153, 0.408, tilt, 0.218, 0, undefined, 16), blue)
  add(face, 'Strawberry beret', drop(
    ...hat(0, 0.132, 0.014),
    0.422,
    0.229,
    0.38,
    tilt,
    0.211,
    0,
    (x, y, z) => [x * (1 - y * 0.141), y + 0.039 * cos(x * 6), z * (1 - y * 0.15)],
    16,
  ), '#ff8bb0')
  add(face, 'Pompon base', drop(...hat(0.015, 0.349, -0.025), 0.178, 0.105, 0.178, tilt), blue)
  add(face, 'Lemon pompon', drop(...hat(0.018, 0.45, -0.028), 0.151, 0.154, 0.152, tilt), '#ffcd59')

  m.batch(face)
  const bow = group(spine, 0, 0.96, 0)
  // Puffy sky-blue ribbon.
  for (const s of [-1, 1]) {
    add(bow, `Bow tail ${s}`, drop(
      s * 0.167,
      -0.823,
      0.402,
      0.093,
      0.215,
      0.062,
      s * 0.724,
      -0.04,
      0,
      (x, y, z) => [x * (1 - 0.195 * y), y, z - 0.37 * y * y],
      9,
    ), '#74bff5')
    add(bow, `Bow loop ${s}`, drop(
      s * 0.18,
      -0.663,
      0.459,
      0.174,
      0.133,
      0.134,
      s * 0.21,
      0,
      s * 0.16,
      (x, y, z) => [x, y * (1 + s * 0.395 * x), z * (1 - 0.18 * exp(-y * y * 12) * clamp(0.55 - s * x))],
      12,
    ), blue)
  }
  add(bow, 'Bow knot', drop(0, -0.678, 0.533, 0.108, 0.114, 0.088, 0.02), '#64b8f3')
  m.batch(bow)
  return eyes
}

function createPuppyCanvasTexture(): CanvasTexture | null {
  if (typeof document === 'undefined')
    return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return null

  // Soft sunlit sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, 128)
  sky.addColorStop(0, '#bfe6ff')
  sky.addColorStop(1, '#fff6e2')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 256, 192)

  // Warm sun.
  ctx.fillStyle = '#ffe58f'
  ctx.beginPath()
  ctx.arc(204, 42, 18, 0, Math.PI * 2)
  ctx.fill()

  // Fluffy clouds.
  ctx.fillStyle = '#fffdf8'
  const clouds: [number, number, number][] = [
    [62, 48, 16],
    [80, 42, 20],
    [98, 49, 15],
    [152, 66, 12],
    [168, 62, 15],
    [182, 68, 11],
  ]
  for (const [cx, cy, r] of clouds) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Rolling sunlit meadow hills.
  ctx.fillStyle = '#8fd67c'
  ctx.beginPath()
  ctx.moveTo(0, 122)
  ctx.quadraticCurveTo(64, 92, 136, 116)
  ctx.quadraticCurveTo(202, 136, 256, 108)
  ctx.lineTo(256, 192)
  ctx.lineTo(0, 192)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#6fc063'
  ctx.beginPath()
  ctx.moveTo(0, 146)
  ctx.quadraticCurveTo(86, 122, 174, 146)
  ctx.quadraticCurveTo(220, 158, 256, 138)
  ctx.lineTo(256, 192)
  ctx.lineTo(0, 192)
  ctx.closePath()
  ctx.fill()

  // Tiny yellow and pink wildflowers.
  const flowers: [number, number, string][] = [
    [28, 144, '#ffe169'],
    [54, 162, '#ff9bb3'],
    [92, 154, '#fff8e0'],
    [126, 168, '#ffe169'],
    [162, 156, '#ff9bb3'],
    [194, 172, '#fff8e0'],
  ]
  for (const [fx, fy, color] of flowers) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(fx, fy, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff9d6'
    ctx.beginPath()
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }

  // Cute strawberry + sky-blue ribbon doodle echoing Normal Puppy.
  ctx.fillStyle = '#f26378'
  ctx.beginPath()
  ctx.moveTo(226, 154)
  ctx.bezierCurveTo(212, 148, 212, 170, 226, 178)
  ctx.bezierCurveTo(240, 170, 240, 148, 226, 154)
  ctx.fill()
  ctx.fillStyle = '#5bb54c'
  ctx.beginPath()
  ctx.ellipse(221, 151, 5, 2.5, -0.4, 0, Math.PI * 2)
  ctx.ellipse(231, 151, 5, 2.5, 0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff1b8'
  for (const [sx, sy] of [[222, 160], [230, 160], [226, 168]]) {
    ctx.beginPath()
    ctx.arc(sx, sy, 1.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#64b8f3'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(212, 174)
  ctx.quadraticCurveTo(202, 166, 198, 176)
  ctx.moveTo(212, 174)
  ctx.quadraticCurveTo(206, 184, 198, 176)
  ctx.stroke()

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function buildArtistEasel(m: Models, bed: Group) {
  const easel = group(bed, 0.56, 0, -0.12)
  easel.name = 'PuppyEasel'
  easel.rotation.y = -0.24

  // Warm pine A-frame legs.
  m.beam(easel, '#a97449', [-0.24, 0, 0.14], [-0.04, 1.12, -0.05], 0.022)
  m.beam(easel, '#a97449', [0.24, 0, 0.14], [0.04, 1.12, -0.05], 0.022)
  m.beam(easel, '#8d5d38', [0, 0, -0.3], [0, 1.06, -0.06], 0.021)
  // Lower crossbar, canvas ledge shelf, and top clamp block.
  m.beam(easel, '#a97449', [-0.18, 0.28, 0.09], [0.18, 0.28, 0.09], 0.015)
  m.box(easel, '#8d5d38', [0, 0.48, 0.09], [0.64, 0.036, 0.09], 0.01)
  m.box(easel, '#8d5d38', [0, 1.02, -0.03], [0.11, 0.06, 0.07], 0.012)

  // Two tiny paintbrushes resting on the ledge.
  m.beam(easel, '#d9aa73', [-0.22, 0.506, 0.112], [-0.06, 0.506, 0.112], 0.008)
  m.ball(easel, '#f26378', [-0.05, 0.506, 0.112], [0.016, 0.01, 0.01])
  m.beam(easel, '#d9aa73', [-0.19, 0.506, 0.088], [-0.03, 0.506, 0.092], 0.008)
  m.ball(easel, '#64b8f3', [-0.02, 0.506, 0.092], [0.016, 0.01, 0.01])

  // Tiny tilted wooden palette with colorful paint dabs on the ledge.
  const palette = group(easel, 0.19, 0.515, 0.11)
  palette.rotation.set(0.28, -0.22, -0.18)
  m.ball(palette, '#d9b382', [0, 0, 0], [0.1, 0.012, 0.072])
  const dabs: [string, number, number][] = [
    ['#f26378', -0.05, -0.02],
    ['#ffd265', -0.01, -0.036],
    ['#64b8f3', 0.038, -0.024],
    ['#67b854', 0.048, 0.016],
  ]
  for (const [color, dx, dz] of dabs)
    m.ball(palette, color, [dx, 0.013, dz], [0.018, 0.008, 0.016])
  m.batch(palette)

  // Tilted canvas frame.
  const board = group(easel, 0, 0.75, 0.032)
  board.rotation.x = -0.17
  m.box(board, '#d5a570', [0, 0, 0], [0.66, 0.5, 0.034], 0.012)
  m.box(board, '#fffaf0', [0, 0, 0.011], [0.6, 0.44, 0.022], 0.006)

  m.batch(easel)
  m.batch(board)

  const texture = createPuppyCanvasTexture()
  const artMat = new MeshLambertMaterial({
    color: texture ? '#ffffff' : '#fff8ec',
    ...(texture ? { map: texture } : {}),
  })
  if (texture)
    artMat.addEventListener('dispose', () => texture.dispose())
  const artMesh = new Mesh(new PlaneGeometry(0.58, 0.42), artMat)
  artMesh.position.set(0, 0, 0.024)
  artMesh.castShadow = false
  artMesh.receiveShadow = true
  artMesh.userData.keepColor = true
  board.add(artMesh)
}

function buildArtistStool(m: Models, bed: Group) {
  const stool = group(bed, -0.52, 0, -0.04)
  stool.name = 'PuppyStool'
  stool.rotation.y = 0.28

  // Low round wooden stool.
  const seat = m.mesh(stool, new CylinderGeometry(0.15, 0.15, 0.035, 16), '#c89462', [0, 0.25, 0])
  seat.userData.ownedGeo = true
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.35
    m.beam(stool, '#9e6b43', [Math.cos(a) * 0.135, 0, Math.sin(a) * 0.135], [Math.cos(a) * 0.095, 0.24, Math.sin(a) * 0.095], 0.016)
  }

  // Ceramic brush cup with water and 3 angled paintbrushes.
  const cup = m.mesh(stool, new CylinderGeometry(0.052, 0.044, 0.11, 12), '#f6f1e6', [-0.03, 0.32, 0])
  cup.userData.ownedGeo = true
  const water = m.mesh(stool, new CylinderGeometry(0.044, 0.044, 0.01, 12), '#9fd7f5', [-0.03, 0.368, 0])
  water.userData.ownedGeo = true
  const brushes: [string, Point][] = [
    ['#f26378', [-0.068, 0.455, 0.025]],
    ['#ffd265', [-0.008, 0.468, -0.028]],
    ['#64b8f3', [0.008, 0.448, 0.03]],
  ]
  for (const [tipColor, tipPos] of brushes) {
    m.beam(stool, '#c99763', [-0.03, 0.31, 0], tipPos, 0.007)
    m.ball(stool, tipColor, tipPos, [0.013, 0.018, 0.013])
  }

  // Rolled cream sketchbook tied with strawberry ribbon.
  const roll = m.mesh(stool, new CylinderGeometry(0.026, 0.026, 0.19, 12), '#fff8e8', [0.065, 0.294, 0.02])
  roll.rotation.set(Math.PI / 2, 0, -0.35)
  roll.userData.ownedGeo = true
  const band = m.mesh(stool, new CylinderGeometry(0.028, 0.028, 0.022, 12), '#f26378', [0.065, 0.294, 0.02])
  band.rotation.set(Math.PI / 2, 0, -0.35)
  band.userData.ownedGeo = true

  m.batch(stool)
}

function buildCushion(m: Models, scene: Group) {
  const bedY = floorAt(propsX.puppy, 1)
  const bed = group(scene, propsX.puppy, bedY, -0.68)
  bed.name = 'PuppyBed'
  m.mesh(bed, new TorusGeometry(0.36, 0.08, 10, 26), '#ffefc2', [0, 0.075, 0]).rotation.x = Math.PI / 2
  m.mesh(bed, new TorusGeometry(0.41, 0.026, 8, 26), '#86ccfc', [0, 0.075, 0]).rotation.x = Math.PI / 2
  m.ball(bed, '#fff9e6', [0, 0.05, 0], [0.32, 0.055, 0.32])
  // Tiny bone charm tucked at the front rim.
  const bone = group(bed, 0.24, 0.095, 0.34)
  bone.rotation.y = 0.25
  m.box(bone, '#fffdf8', [0, 0, 0], [0.12, 0.036, 0.036], 0.012)
  for (const k of [-1, 1]) {
    for (const dy of [-0.016, 0.016])
      m.ball(bone, '#fffdf8', [k * 0.068, dy, 0], [0.022, 0.022, 0.022])
  }
  m.batch(bone)
  m.batch(bed)
  buildArtistEasel(m, bed)
  buildArtistStool(m, bed)
  return bed
}

export function makePuppy(m: Models, scene: Group, softShadow?: Texture, passengerMount?: Object3D) {
  const bed = buildCushion(m, scene)
  const bedY = floorAt(propsX.puppy, 1)
  const pet = group(scene, propsX.puppy, bedY + 0.08, -0.68)
  const model = buildPuppyModel(m, pet)
  const shadow = softShadow
    ? new Mesh(new PlaneGeometry(0.68, 0.56), new MeshBasicMaterial({
        map: softShadow,
        color: '#2d2028',
        opacity: 0.42,
        transparent: true,
        depthWrite: false,
      }))
    : undefined
  if (shadow) {
    shadow.rotation.x = -Math.PI / 2
    scene.add(shadow)
  }

  let px: number = propsX.puppy
  let py = 0.32
  let pz = -0.68
  let yaw = 0.22
  let gait = 0
  let wasFollowing = false
  let wasRiding = false
  let mountHop = 0
  let prevGameX: number = propsX.puppy
  const worldSeatPos = new Vector3()
  const seatFallbackY = 0.525 * 1.38
  const seatFallbackBack = 0.478 * 1.38

  let wag = 0
  let stride = 0
  let flight = 0

  function pose(game: Journey, t: number, dt: number, speed: number, jumping: boolean, seated: boolean, riding = false) {
    stride = MathUtils.damp(stride, speed, 14, dt)
    flight = MathUtils.damp(flight, jumping ? 1 : 0, 16, dt)
    gait += (1 + stride * 11) * dt
    wag += (riding ? 11 + game.run * 9 : game.inSea ? 15 : 5.2 + stride * 8) * dt
    const pulse = game.pulse('puppy', 1.1)
    const spring = pulse * sin((1 - pulse) * PI * 3.5)
    const joy = max(flight, pulse)
    const swing = sin(gait) * stride
    const bounce = (1 - cos(2 * gait)) * stride * 0.5
    const breath = sin(t * 2.6)
    const stretch = 0.19 * spring + 0.07 * flight
    model.root.scale.set(1 - stretch * 0.52, 1 + stretch, 1 - stretch * 0.52)
    model.pelvis.position.y = riding
      ? model.hipHeight + 0.08 + 0.06 * sin(t * 7.5) * game.run + max(0, spring) * 0.6
      : model.hipHeight + 0.19 * bounce + max(0, spring) * 0.7
    model.pelvis.rotation.y = riding ? 0 : -0.12 * swing
    model.spine.position.y = 0.13 + breath * 0.021 + 0.04 * bounce
    model.spine.scale.y = 1 + 0.013 * breath - 0.035 * stride * cos(2 * gait)
    model.spine.rotation.z = riding ? -game.steer * 0.14 * game.run : 0.052 * swing
    model.tail.rotation.y = sin(wag) * (riding ? 0.52 + game.run * 0.18 : 0.46 + stride * 0.16 + joy * 0.2)
    model.tail.rotation.x = 0.14 + 0.16 * cos(wag)
    if (riding) {
      model.head.rotation.y = 0.16 * sin(t * 1.5) + game.steer * 0.35
      model.head.rotation.z = -game.steer * 0.32 * game.run + 0.05 * sin(t * 2.2)
      model.head.rotation.x = -0.06 - 0.07 * joy
    }
    else {
      model.head.rotation.y = 0
      model.head.rotation.z = 0.13 * sin(t * 1.5) ** 5 * (1 - stride) - 0.075 * swing
      model.head.rotation.x = (game.inSea ? 0.12 : -0.045) - 0.12 * joy + 0.055 * stride * sin(2 * gait - 0.6)
    }
    const blink = max(0, cos(t * 1.86)) ** 110
    for (const eye of model.eyes)
      eye.scale.y = 1 - 0.62 * blink
    for (const { s, ear, arm, leg } of model.sides) {
      if (riding) {
        ear.rotation.x = -0.22 - 0.24 * game.run - 0.1 * joy
        ear.rotation.z = s * (0.24 + 0.22 * game.run + 0.12 * sin(t * (8 + 10 * game.run)) + 0.18 * joy)
        arm.rotation.y = 0
        arm.rotation.x = -0.52
        arm.rotation.z = s * (0.32 + 0.16 * game.run + 0.2 * joy)
        leg.rotation.x = -0.82
        leg.position.y = -0.02
      }
      else {
        ear.rotation.z = s * (0.055 * sin(t * 2.2) + 0.19 * stride * sin(2 * gait - 1.1) + 0.32 * joy + 0.17 * spring)
        ear.rotation.x = 0.11 * s * swing - 0.13 * joy
        arm.rotation.x = 0
        arm.rotation.y = 0.58 * swing
        arm.rotation.z = s * (0.47 * joy + 0.035 * breath - 0.1 * bounce)
        leg.rotation.x = (seated ? -0.23 : 0) - s * 0.55 * swing - 0.29 * joy
        leg.position.y = -0.03 + 0.12 * max(0, s * cos(gait)) * stride
      }
    }
  }

  function update(game: Journey, t: number, dt: number, reduced: boolean) {
    const following = game.puppyAdopted && game.puppyFollowing
    const snap = !dt || reduced || Math.abs(game.x - prevGameX) > 4.5 || game.time === 0
    prevGameX = game.x

    bed.visible = inTrailRange(game.x, propsX.puppy)

    if (!following) {
      wasFollowing = false
      wasRiding = false
      mountHop = 0
      if (pet.parent !== scene)
        scene.add(pet)
      const visible = inTrailRange(game.x, propsX.puppy)
      pet.visible = visible
      if (!visible && game.time > 0) {
        if (shadow)
          shadow.visible = false
        return
      }
      px = propsX.puppy
      py = bedY + 0.09
      pz = -0.68
      yaw = 0.24 * Math.sin(t * 0.7)
      pet.position.set(px, py, pz)
      pet.rotation.set(0, yaw, 0)
      pose(game, t, dt, 0, false, true, false)
      if (shadow)
        shadow.visible = false
      return
    }

    const ridingSeat = following && game.riding && !game.inSea && !game.climbing
    if (ridingSeat) {
      if (!wasRiding)
        mountHop = reduced || snap ? 0 : 1
      wasRiding = true
      wasFollowing = true
      mountHop = reduced ? 0 : max(0, mountHop - dt * 3.8)
      const hopArc = Math.sin(mountHop * PI) * 0.26
      pet.visible = true
      if (passengerMount) {
        if (pet.parent !== passengerMount)
          passengerMount.add(pet)
        pet.position.set(0, hopArc, 0)
        pet.rotation.set(0, 0, 0)
        passengerMount.updateWorldMatrix(true, false)
        passengerMount.getWorldPosition(worldSeatPos)
        px = worldSeatPos.x
        py = worldSeatPos.y
        pz = worldSeatPos.z
        yaw = game.facing
      }
      else {
        if (pet.parent !== scene)
          scene.add(pet)
        px = game.x - Math.sin(game.facing) * seatFallbackBack
        pz = game.z - Math.cos(game.facing) * seatFallbackBack
        py = game.y + seatFallbackY + hopArc
        yaw = game.facing
        pet.position.set(px, py, pz)
        pet.rotation.set(0, yaw, 0)
      }
      pose(game, t, dt, 0, mountHop > 0.15, true, true)
      if (shadow)
        shadow.visible = false
      return
    }

    const justDismounted = wasRiding
    if (justDismounted) {
      wasRiding = false
      mountHop = 0
      if (pet.parent !== scene)
        scene.add(pet)
      if (passengerMount) {
        passengerMount.updateWorldMatrix(true, false)
        passengerMount.getWorldPosition(worldSeatPos)
        px = worldSeatPos.x
        py = worldSeatPos.y
        pz = worldSeatPos.z
      }
      else {
        px = game.x - Math.sin(game.facing) * seatFallbackBack
        pz = game.z - Math.cos(game.facing) * seatFallbackBack
        py = game.y + seatFallbackY
      }
      yaw = game.facing
      pet.rotation.set(0, yaw, 0)
    }

    pet.visible = true
    if (!justDismounted && (!wasFollowing || snap)) {
      wasFollowing = true
      if (pet.parent !== scene)
        scene.add(pet)
      if (game.phase === 'home') {
        px = game.x + 1.05
        pz = game.z + 0.38
        const safe = resolveHomeWalls(px, pz, 0.26)
        px = safe.x
        pz = safe.z
        py = 0
        yaw = game.facing
      }
      else if (game.phase === 'meadow') {
        px = game.x - Math.sin(game.facing) * 1.18
        pz = game.z - Math.cos(game.facing) * 1.18
        py = ground(px, pz)
        yaw = game.facing
      }
      else {
        px = Math.max(seaEdge + 0.55, game.x - Math.sign(game.facing || 1) * 0.96)
        pz = 0.16
        const f = floorAt(px, game.bridge, game.riverFrozen)
        py = Number.isFinite(f) ? f : Math.max(0, game.y)
        yaw = game.facing < 0 ? -trailFacing : trailFacing
      }
    }

    let targetX: number = px
    let targetZ = pz
    let targetY = py
    if (game.phase === 'home') {
      const dist = 1.05
      const rx = px - game.x
      const rz = pz - game.z
      const r = Math.hypot(rx, rz)
      if (r > dist) {
        targetX = game.x + (rx / r) * dist
        targetZ = game.z + (rz / r) * dist
      }
      else if (r < 0.62) {
        const nx = r > 0.01 ? rx / r : -Math.sin(game.facing)
        const nz = r > 0.01 ? rz / r : -Math.cos(game.facing)
        targetX = game.x + nx * 0.68
        targetZ = game.z + nz * 0.68
      }
      const clamped = resolveHomeWalls(targetX, targetZ, 0.26)
      targetX = clamped.x
      targetZ = clamped.z
      targetY = 0
    }
    else if (game.phase === 'meadow') {
      const dist = game.riding ? 1.55 : 1.18
      const rx = px - game.x
      const rz = pz - game.z
      const r = Math.hypot(rx, rz)
      if (r > dist) {
        targetX = game.x + (rx / r) * dist
        targetZ = game.z + (rz / r) * dist
      }
      else if (r < 0.65) {
        const nx = r > 0.01 ? rx / r : -Math.sin(game.facing)
        const nz = r > 0.01 ? rz / r : -Math.cos(game.facing)
        targetX = game.x + nx * 0.72
        targetZ = game.z + nz * 0.72
      }
      else {
        targetX = px
        targetZ = pz
      }
      targetY = ground(targetX, targetZ)
    }
    else {
      // Wait loyally on the wooden pier while the player swims in the ocean.
      if (game.inSea || game.climbing) {
        targetX = seaEdge + 0.55
      }
      else {
        const gap = game.riding ? 1.32 : 0.96
        const minX = clamp(game.x - gap, seaEdge + 0.55, 46)
        const maxX = clamp(game.x + gap, seaEdge + 0.55, 46)
        targetX = clamp(px, minX, maxX)
      }
      targetZ = 0.16
      const sampled = floorAt(px, game.bridge, game.riverFrozen)
      const destFloor = floorAt(targetX, game.bridge, game.riverFrozen)
      targetY = Number.isFinite(sampled)
        ? sampled
        : Number.isFinite(destFloor) ? destFloor : Math.max(0, game.y)
    }

    const dx = targetX - px
    const dz = targetZ - pz
    const horizDist = Math.hypot(dx, dz)
    const maxSpeed = game.riding ? 8.2 : 4.8
    const moveStep = reduced ? horizDist : Math.min(horizDist, maxSpeed * dt * Math.max(0.85, Math.min(2.2, horizDist)))
    if (horizDist > 0.004) {
      px += (dx / horizDist) * moveStep
      pz += (dz / horizDist) * moveStep
      if (game.phase === 'home') {
        const safe = resolveHomeWalls(px, pz, 0.26)
        px = safe.x
        pz = safe.z
      }
    }

    const floorHere = game.phase === 'home' ? 0 : (game.phase === 'meadow' ? ground(px, pz) : floorAt(px, game.bridge, game.riverFrozen))
    const gapHop = !Number.isFinite(floorHere)
    if (gapHop) {
      const dest = game.phase === 'meadow' ? ground(targetX, targetZ) : floorAt(targetX, game.bridge, game.riverFrozen)
      const base = Number.isFinite(dest) ? dest : targetY
      py = MathUtils.damp(py, base + 0.65, 8, dt || 0.016)
    }
    else {
      py = reduced || snap ? floorHere : MathUtils.damp(py, floorHere, 11, dt || 0.016)
    }

    const speedRatio = dt > 0 ? clamp(moveStep / (dt * 4.2)) : 0
    const targetYaw = game.inSea || game.climbing
      ? -trailFacing
      : horizDist > 0.004
        ? (game.phase === 'trail' ? (dx >= 0 ? trailFacing : -trailFacing) : Math.atan2(dx, dz))
        : (game.phase === 'trail' ? (game.facing < 0 ? -trailFacing : trailFacing) : game.facing)
    const diff = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw))
    yaw += diff * (reduced || snap ? 1 : 1 - Math.exp(-10 * dt))

    pet.position.set(px, py, pz)
    pet.rotation.set(0, yaw, 0)
    pose(game, t, dt, moveStep > 0.002 ? speedRatio : 0, gapHop, false, false)

    if (shadow) {
      shadow.visible = Number.isFinite(floorHere)
      shadow.position.set(px, (Number.isFinite(floorHere) ? floorHere : py) + 0.036, pz)
      shadow.material.opacity = 0.44 / Math.max(1, py - (Number.isFinite(floorHere) ? floorHere : py) + 1)
    }
  }

  return { update }
}
