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
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Quaternion,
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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, floorAt, ground, propsX, resolveHomeWalls, seaEdge, smooth, trailFacing } from '../game/level'
import { inTrailRange } from './cull'
import { group } from './models'
import { passengerSeat, scooterScale } from './scooter'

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

function headField(x: number, y: number, z: number) {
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
  return blend(head, ear, 0.087)
}

function bodyField(x: number, y: number, z: number) {
  const ax = abs(x)
  const body = ell(x, y + 0.875, z + 0.054, 0.55, 0.565, 0.477)
  const foot = ell(ax - 0.335, y + 1.331 + 0.196 * (ax - 0.335), z - 0.099, 0.266, 0.269, 0.352)
  let torso = blend(body, foot, 0.115)
  torso = blend(torso, ell(x - 0.165, y + 1.013, z + 0.546, 0.218, 0.224, 0.25), 0.12)
  return torso
}

// Sample the front of a mold for raised, form-fitting details.
function front(x: number, y: number) {
  let z = 2
  for (let i = 0; i < 45; ++i) {
    const step = headField(x, y, z)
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
function surface(field: typeof headField, y0: number, y1: number) {
  // Offset the lattice to avoid ambiguous crossings at the ear joins.
  const spacing = 0.116
  const [x0, z0, x1, z1] = [-2.088, -1.004, 2.088, 1.053]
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
      for (let i = 0; i < nx; ++i) points[idx++] = field(x0 + i * spacing, y0 + j * spacing, z0 + k * spacing)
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
      field(x + e, y, z) - field(x - e, y, z),
      field(x, y + e, z) - field(x, y - e, z),
      field(x, y, z + e) - field(x, y, z - e),
    )
    // Undo shrinkage from fairing, especially around the tiny feet and ears.
    const step = field(x, y, z) / max(n.lengthSq(), 1e-10) * 2 * e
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
  // Independent, overlapping surfaces let the cheeks turn and the arms
  // pivot without stretching shared triangles. Keep one skinned draw call.
  const face = surface(headField, -0.757, 1.56)
  const body = surface(bodyField, -1.685, -0.22)
  const arms = [-1, 1].map((s) => {
    const arm = drop(s * 0.587, -0.813, 0.081, 0.41, 0.25, 0.26, s * 0.615, 0, 0, undefined, m.mobile ? 10 : 14)
    return arm.deleteAttribute('uv')
  })
  const headEnd = face.attributes.position.count
  const bodyEnd = headEnd + body.attributes.position.count
  const parts = [face, body, ...arms]
  const geometry = mergeGeometries(parts)
  for (const part of parts)
    part.dispose()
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

  // Compact envelopes around each rest segment.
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
  const legField = envelope(sides[0].leg, [0.36, -1.39, 0.1], 0.62)
  const tailField = envelope(tail, [0.17, -1, -0.68], 0.44)
  const colors = new Float32Array(position.count * 3)
  const indices = new Uint16Array(position.count * 4)
  const weights = new Float32Array(indices.length)
  const white = new Color('#fff6ed')
  const blush = new Color('#ff9fb7')
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const ax = abs(x)
    const side = sides[x > 0 ? 0 : 1]
    const j = i * 4
    if (i < headEnd) {
      const d = ((ax - 0.6) / 0.238) ** 2 + ((y + 0.122 - 0.047 * x) / 0.2) ** 2
      const paint = clamp((1.65 - d) * 1.32) * (0.54 + 0.39 * exp(-d)) * clamp((z - 0.155) * 4)
      tint.copy(white).lerp(blush, paint).toArray(colors, i * 3)
      vertex.set(ax, y, z)
      const flap = smooth((ax - 0.82) / 0.43) * smooth(earField() * 2.3)
      indices[j] = bones.indexOf(head)
      indices[j + 1] = bones.indexOf(side.ear)
      weights[j] = 1 - flap
      weights[j + 1] = flap
      continue
    }

    white.toArray(colors, i * 3)
    if (i >= bodyEnd) {
      indices[j] = bones.indexOf(side.arm)
      weights[j] = 1
      continue
    }

    vertex.set(x, y, z)
    const puff = smooth((-z - 0.33) / 0.29) * smooth(tailField() * 1.6)
    vertex.x = ax
    const step = smooth((-y - 1.06) / 0.33) * smooth(legField() * 2) * smooth(ax / 0.19)
    const chest = smooth((y + 1.18) / 0.36)
    indices[j] = bones.indexOf(spine)
    indices[j + 1] = bones.indexOf(tail)
    indices[j + 2] = bones.indexOf(side.leg)
    indices[j + 3] = bones.indexOf(pelvis)
    weights[j] = (1 - puff) * chest
    weights[j + 1] = puff
    weights[j + 2] = (1 - puff) * (1 - chest) * step
    weights[j + 3] = (1 - puff) * (1 - chest) * (1 - step)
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
  const paws = huggingPaws(m, puppy, pelvis, spine)
  return { root, pelvis, spine, head, tail, sides, eyes, paws, hipHeight: pelvis.position.y }
}

// Fixed-size, rounded forepaws pivot from the short upper arms. Keep them
// tucked into the chest until the dog is close enough to hold on.
function huggingPaws(m: Models, puppy: Group, pelvis: Bone, spine: Bone) {
  const paws = group(puppy)
  paws.name = 'HugPaws'
  const tips = [-1, 1].map((s) => {
    const shape = drop(0, 0, 0, 0.29, 0.28, 0.55, 0, 0, 0, (x, y, z) => [
      x * (1 + 0.06 * z) + s * 0.18 * (1 - z * z),
      y - 0.14 * (1 - z * z),
      z * (1.34 - 0.34 * z * z) - 0.12 * (1 - z),
    ], m.mobile ? 12 : 18)
    const paw = m.mesh(paws, shape, '#fff6ed', [0, 0, 0])
    paw.userData.ownedGeo = true
    return { s, paw }
  })
  paws.visible = false
  const target = new Vector3()
  const relative = new Matrix4()
  return (hug: number, riding: boolean, leg: number, coat?: Object3D) => {
    paws.visible = hug > 0.01
    if (!paws.visible)
      return
    // Sample the jacket in the puppy's frame. Only the contact point follows
    // the rider's lean and mounting bounce, never the size of the paw.
    if (coat) {
      puppy.updateWorldMatrix(true, false)
      coat.updateWorldMatrix(true, false)
      relative.copy(puppy.matrixWorld).invert().multiply(coat.matrixWorld)
    }
    const y = pelvis.position.y + spine.position.y
    const z = pelvis.position.z + spine.position.z
    const pitch = (riding ? -0.32 : -0.36) * hug
    const pivot = riding ? hug : 1 - (1 - hug) ** 2
    const yaw = MathUtils.lerp(1.3, riding ? 0.46 : 0.14, pivot)
    for (const { s, paw } of tips) {
      if (coat)
        target.set(s * 0.23, 0.654, -0.189).applyMatrix4(relative)
      else if (riding)
        target.set(s * 1.14, y + 0.33, z + 0.66)
      else
        target.set(s * 0.54 - leg * 0.039, y + 0.285, z + 0.645)
      paw.rotation.set(pitch, s * yaw, 0, 'YXZ')
      paw.position.set(s * 0.13, y + 0.075, z + 0.03).lerp(target, hug)
      if (riding)
        paw.position.x += s * 0.16 * sin(PI * hug)
    }
  }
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
    // The familiar smiling arc doubles as an upper lid when looking up.
    const iris = group(eye, s * 0.419, 0, curve[6].z)
    iris.name = s > 0 ? 'PuppyIrisL' : 'PuppyIrisR'
    iris.rotation.y = s * 0.33
    add(iris, 'Chestnut', drop(0, -0.007, 0.014, 0.088, 0.122, 0.042), '#582c2b')
    add(iris, 'Honey', drop(0, -0.078, 0.047, 0.047, 0.026, 0.009), '#bd7141')
    add(iris, 'Catchlight', drop(-0.023, 0.039, 0.057, 0.029, 0.03, 0.01), '#fffdf0')
    m.batch(iris)
    iris.visible = false
    return { eye, iris }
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
  const w = 256
  const h = 192
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return null

  // Deterministic pseudo-random helper so brush wobble stays stable across loads.
  let seed = 199708
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  // Warm cold-press cream watercolor paper base with subtle fiber grain.
  ctx.fillStyle = '#fdf9ee'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(182, 162, 132, 0.08)' : 'rgba(255, 255, 255, 0.25)'
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2.4, 1 + rand() * 1.4)
  }

  // Leave a soft ~7px hand-painted paper border around the watercolor study.
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(8, 9)
  for (let x = 24; x <= w - 8; x += 22)
    ctx.lineTo(x, 6.5 + (rand() - 0.5) * 3.2)
  for (let y = 24; y <= h - 8; y += 22)
    ctx.lineTo(w - 7.5 + (rand() - 0.5) * 3.2, y)
  for (let x = w - 24; x >= 8; x -= 22)
    ctx.lineTo(x, h - 7 + (rand() - 0.5) * 3.2)
  for (let y = h - 24; y >= 8; y -= 22)
    ctx.lineTo(7.5 + (rand() - 0.5) * 3.2, y)
  ctx.closePath()
  ctx.clip()

  // Layered sky wash.
  const sky = ctx.createLinearGradient(0, 6, 0, 128)
  sky.addColorStop(0, '#bce4fc')
  sky.addColorStop(1, '#fff3da')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (const [bx, by, rx, ry, col] of [
    [54, 42, 64, 28, 'rgba(146, 206, 248, 0.28)'],
    [168, 36, 78, 30, 'rgba(176, 224, 252, 0.24)'],
    [118, 98, 92, 26, 'rgba(255, 232, 182, 0.32)'],
  ] as const) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.ellipse(bx, by, rx, ry, (rand() - 0.5) * 0.14, 0, Math.PI * 2)
    ctx.fill()
  }

  // Warm sun dab.
  ctx.save()
  ctx.globalAlpha = 0.45
  ctx.fillStyle = '#ffe38a'
  ctx.beginPath()
  ctx.arc(198, 42, 24, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 0.92
  ctx.beginPath()
  ctx.arc(198, 42, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Fluffy watercolor cloud blotches.
  ctx.save()
  ctx.fillStyle = '#fffdf8'
  const clouds: [number, number, number][] = [
    [60, 48, 16],
    [78, 41, 20],
    [98, 48, 15],
    [148, 66, 12],
    [164, 62, 15],
    [179, 67, 11],
  ]
  for (const [cx, cy, r] of clouds) {
    ctx.globalAlpha = 0.52 + rand() * 0.25
    ctx.beginPath()
    ctx.ellipse(cx + (rand() - 0.5) * 2, cy + (rand() - 0.5) * 2, r * 1.15, r * 0.88, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Distant sunlit meadow hill wash (foreshadowing the 3D meadow).
  ctx.save()
  ctx.globalAlpha = 0.86
  ctx.fillStyle = '#91d67e'
  ctx.beginPath()
  ctx.moveTo(0, 122)
  ctx.bezierCurveTo(64, 96, 134, 118, 256, 104)
  ctx.lineTo(256, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()
  ctx.globalAlpha = 0.24
  ctx.fillStyle = '#bce89a'
  ctx.beginPath()
  ctx.ellipse(84, 118, 64, 16, -0.08, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Tiny cottage, peach blossom tree & distant windmill foreshadowing the finale meadow.
  ctx.save()
  // Distant windmill on right ridge.
  ctx.globalAlpha = 0.82
  ctx.fillStyle = '#efe5d1'
  ctx.beginPath()
  ctx.moveTo(192, 108)
  ctx.lineTo(196, 86)
  ctx.lineTo(201, 86)
  ctx.lineTo(205, 108)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#b9694b'
  ctx.beginPath()
  ctx.arc(198.5, 86, 4, Math.PI, 0)
  ctx.fill()
  ctx.strokeStyle = '#9c7154'
  ctx.lineWidth = 1.6
  for (let i = 0; i < 4; i++) {
    const a = 0.45 + (i * Math.PI) / 2
    ctx.beginPath()
    ctx.moveTo(198.5, 87)
    ctx.lineTo(198.5 + Math.cos(a) * 14, 87 + Math.sin(a) * 14)
    ctx.stroke()
  }

  // Soft pink peach blossom tree beside the cottage.
  ctx.fillStyle = '#8b6346'
  ctx.fillRect(92, 110, 3.2, 13)
  for (const [tx, ty, tr, col] of [
    [90, 106, 7.5, 'rgba(248, 174, 192, 0.86)'],
    [98, 107, 6.5, 'rgba(255, 206, 218, 0.82)'],
    [94, 101, 7, 'rgba(245, 158, 180, 0.76)'],
  ] as const) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(tx, ty, tr, 0, Math.PI * 2)
    ctx.fill()
  }

  // Miniature cream cottage with terracotta roof & warm window.
  ctx.globalAlpha = 0.9
  ctx.fillStyle = '#fff5e0'
  ctx.fillRect(62, 106, 22, 16)
  ctx.fillStyle = '#d47052'
  ctx.beginPath()
  ctx.moveTo(58, 108)
  ctx.lineTo(73, 96)
  ctx.lineTo(88, 108)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#ffd573'
  ctx.fillRect(70, 112, 6, 5.5)
  ctx.fillStyle = '#8a5a3c'
  ctx.fillRect(64, 114, 4, 8)
  ctx.restore()

  // Foreground rolling hill wash.
  ctx.save()
  ctx.globalAlpha = 0.9
  ctx.fillStyle = '#6dbc64'
  ctx.beginPath()
  ctx.moveTo(0, 146)
  ctx.bezierCurveTo(78, 126, 168, 148, 256, 134)
  ctx.lineTo(256, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()
  ctx.globalAlpha = 0.25
  ctx.fillStyle = '#4e964b'
  ctx.beginPath()
  ctx.ellipse(158, 174, 112, 24, -0.05, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Soft watercolor wildflower dabs.
  const flowers: [number, number, string][] = [
    [28, 148, '#ffe169'],
    [54, 164, '#ff9bb3'],
    [92, 155, '#fff8e0'],
    [126, 169, '#ffe169'],
    [156, 154, '#ff9bb3'],
    [176, 170, '#fff8e0'],
    [110, 142, '#ffb6c8'],
    [40, 138, '#fff7cc'],
  ]
  ctx.save()
  for (const [fx, fy, color] of flowers) {
    ctx.globalAlpha = 0.78
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(fx, fy, 4.8 + rand() * 1.6, 3.8 + rand() * 1.2, rand(), 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 0.9
    ctx.fillStyle = '#fff9d6'
    ctx.beginPath()
    ctx.arc(fx, fy, 1.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Puppy's terracotta-coral paw-print signature in the bottom-right corner.
  ctx.save()
  ctx.translate(220, 163)
  ctx.rotate(-0.18)
  ctx.globalAlpha = 0.86
  ctx.fillStyle = '#d96b59'
  ctx.beginPath()
  ctx.ellipse(0, 4, 8.5, 6.8, 0, 0, Math.PI * 2)
  ctx.fill()
  for (const [px, py, rx, ry, rot] of [
    [-9.5, -4, 3.2, 4.2, -0.35],
    [-3.5, -8.5, 3.1, 4.4, -0.1],
    [3.5, -8.5, 3.1, 4.4, 0.1],
    [9.5, -4, 3.2, 4.2, 0.35],
  ] as const) {
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()

  ctx.restore()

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

  // Ceramic water cup and one chunky paintbrush resting cleanly across the stool rim.
  const cup = m.mesh(stool, new CylinderGeometry(0.056, 0.048, 0.115, 12), '#f6f1e6', [-0.025, 0.322, 0])
  cup.userData.ownedGeo = true
  const water = m.mesh(stool, new CylinderGeometry(0.047, 0.047, 0.01, 12), '#9fd7f5', [-0.025, 0.372, 0])
  water.userData.ownedGeo = true
  m.beam(stool, '#c99763', [-0.095, 0.382, 0.032], [0.095, 0.358, -0.024], 0.013)
  m.ball(stool, '#d96b59', [0.104, 0.356, -0.027], [0.022, 0.016, 0.016])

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

function gesture(time: number, start: number, duration: number) {
  return sin(PI * clamp((time - start) / duration)) ** 2
}

export function makePuppy(m: Models, scene: Group, softShadow?: Texture, passengerMount?: Object3D, traveller?: Object3D) {
  const coat = traveller?.getObjectByName('Coat')
  const leftBoot = traveller?.getObjectByName('LeftBoot')
  const rightBoot = traveller?.getObjectByName('RightBoot')
  const ankle = new Vector3()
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
  const mountFrom = new Vector3()
  const seatFallbackY = passengerSeat.height * scooterScale
  const seatFallbackBack = passengerSeat.back * scooterScale

  let wag = 0
  let stride = 0
  let flight = 0
  let idleTime = 0
  let idleBlend = 0
  let peek = -1
  const hugAngle = 0.85
  const nestled = 0.48
  let cuddle = 0
  let legSide = 0
  let hugFacing = 0
  let held = 0
  let crouch = 0
  let release = 0
  const settling = [model.head, ...model.sides.map(side => side.ear)].map(bone => ({ bone, from: new Quaternion() }))
  const lastNeck = new Vector3()
  const petting = { head: model.head, side: 0, amount: 0, look: 0, stroke: 0, press: 0 }

  function pose(game: Journey, t: number, dt: number, speed: number, jumping: boolean, seated: boolean, riding = false) {
    stride = MathUtils.damp(stride, speed, 14, dt)
    flight = MathUtils.damp(flight, jumping ? 1 : 0, 16, dt)
    gait += (1 + stride * 11) * dt
    wag += (riding ? 11 + game.run * 9 : game.inSea ? 15 : 5.2 + stride * 8) * dt
    const pulse = game.pulse('puppy', 1.1) * (1 - smooth(cuddle))
    const spring = pulse * sin((1 - pulse) * PI * 3.5)
    const joy = max(flight, pulse)
    const hug = riding ? 1 - MathUtils.smoothstep(mountHop, 0, 0.5) : MathUtils.smoothstep(cuddle, 0.55, 1)
    const rest = idleBlend * (1 - joy) * (1 - hug)
    const phase = idleTime % 12
    const curious = rest * gesture(phase, 0.45, 1.85)
    const perk = rest * (gesture(phase, 0.92, 0.32) + 0.7 * gesture(phase, 1.31, 0.26))
    const sniff = rest * (gesture(phase, 2.9, 0.6) + gesture(phase, 3.55, 0.52))
    const wave = rest * gesture(phase, 4.8, 1.86)
    const touch = petting.press
    const nuzzle = max(0.88 * petting.amount, idleBlend * (1 - joy) * gesture(phase, 7.9, 2.2))
    const swing = sin(gait) * stride
    const bounce = (1 - cos(2 * gait)) * stride * 0.5
    const breath = sin(t * 2.6)
    const stretch = 0.19 * spring + 0.07 * flight
    model.root.scale.set(1 - stretch * 0.52, 1 + stretch, 1 - stretch * 0.52)
    const seatLift = MathUtils.smoothstep(1 - mountHop, 0, 0.5)
    model.pelvis.position.y = riding
      ? model.hipHeight + (0.08 + 0.06 * sin(t * 7.5) * game.run) * seatLift + max(0, spring) * 0.6
      : model.hipHeight + 0.19 * bounce + max(0, spring) * 0.7
    model.pelvis.position.z = riding ? 0.21 * hug : 0
    model.pelvis.rotation.y = riding ? 0 : -0.12 * swing
    model.spine.position.y = 0.13 + breath * 0.021 + 0.04 * bounce - 0.06 * sniff
    model.spine.position.z = (riding ? 0.22 + 0.19 * game.run : 0.18) * hug
    model.spine.scale.y = 1 + 0.013 * breath - 0.035 * stride * cos(2 * gait)
    model.spine.rotation.z = riding ? -game.steer * 0.14 * game.run : 0.052 * swing
    model.tail.rotation.y = sin(wag) * (0.25 * wave + 0.16 * nuzzle + 0.32 * touch + (riding ? 0.52 + game.run * 0.18 : 0.46 + stride * 0.16 + joy * 0.2))
    model.tail.rotation.x = 0.14 + 0.16 * cos(wag)
    // Peek around the rider's near side while the paws stay on both sides of the waist.
    model.paws(!riding && (!game.grounded || game.run >= 0.03) ? 0 : hug, riding, legSide, riding && game.form === 'traveller' ? coat : undefined)
    model.head.position.x = peek * hug * (riding ? 0.38 : 0.5)
    model.head.position.z = (riding ? -0.44 : -0.38) * hug
    if (riding) {
      model.head.rotation.y = peek * 0.55 * hug + 0.09 * sin(t * 1.5) + game.steer * 0.35
      model.head.rotation.z = -peek * 0.17 * hug - game.steer * 0.32 * game.run + 0.05 * sin(t * 2.2)
      model.head.rotation.x = -0.06 - 0.07 * joy
    }
    else {
      model.head.rotation.y = peek * 1.07 * hug
      model.head.rotation.z = 0.13 * sin(t * 1.5) ** 5 * (1 - stride) * (1 - petting.amount) - 0.075 * swing
      model.head.rotation.x = (game.inSea ? 0.12 : -0.045) - 0.12 * joy + 0.055 * stride * sin(2 * gait - 0.6)
    }
    model.head.rotation.y += peek * (0.28 * curious + 0.18 * wave - 0.16 * nuzzle)
    model.head.rotation.z += peek * (0.3 * curious - 0.12 * wave - 0.16 * nuzzle)
    model.head.rotation.x += 0.21 * sniff - 0.14 * curious - (riding ? 0 : 0.22 * hug)
    model.head.position.y = 0.48
    const blink = max(max(0, cos(t * 1.86)) ** 110, 0.76 * nuzzle, 0.92 * touch)
    const open = petting.look * (1 - smooth(touch / nestled))
    for (const { eye, iris } of model.eyes) {
      eye.scale.y = 1 - 0.62 * blink * (1 - open)
      iris.visible = open > 0.02
      iris.scale.y = open
    }
    for (const { s, ear, arm, leg } of model.sides) {
      const near = s * peek > 0
      if (riding) {
        ear.rotation.x = -0.22 - 0.24 * game.run - 0.1 * joy
        ear.rotation.z = s * (0.24 + 0.22 * game.run + 0.12 * sin(t * (8 + 10 * game.run)) + 0.18 * joy)
        arm.rotation.set(-0.52, 0, s * 0.32)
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
      ear.rotation.z += s * 0.13 * touch
      ear.rotation.z += s * (near ? 0.42 * perk + 0.16 * curious : -0.12 * curious)
      ear.rotation.x += (near ? -0.15 : 0.1) * wave
      const fold = near ? 0 : hug * (riding ? 0.35 : 1.1 + 0.33 * petting.amount)
      ear.rotation.y = s * (0.78 * fold + (near ? 0 : 0.86 * touch))
      ear.rotation.z -= s * 0.36 * fold
      const lift = near && !riding ? wave : 0
      arm.rotation.y -= s * 0.68 * lift
      arm.rotation.z += s * lift * (0.52 + 0.24 * sin(phase * 15))
      arm.position.set(
        s * (0.36 + (riding ? 0.16 : 0.025) * hug + 0.09 * lift),
        0.02 + (riding ? 0.115 : 0.05) * hug + 0.12 * lift,
        0.05 + (riding ? 0.15 : 0.11) * hug + 0.12 * lift,
      )
      arm.rotation.x = MathUtils.lerp(arm.rotation.x, -0.055, hug)
      arm.rotation.y = MathUtils.lerp(arm.rotation.y, -s * (riding ? 0.69 : 1.3), hug)
      arm.rotation.z = MathUtils.lerp(arm.rotation.z, -s * 0.46, hug)
    }
    if (!petting.look && release) {
      release = max(0, release - dt * 7)
      const weight = smooth(release)
      for (const { bone, from } of settling)
        bone.quaternion.slerp(from, weight)
      model.head.position.lerp(lastNeck, weight)
    }
  }

  function update(game: Journey, t: number, dt: number, reduced: boolean) {
    const following = game.puppyAdopted && game.puppyFollowing
    const snap = !dt || reduced || Math.abs(game.x - prevGameX) > 4.5 || game.time === 0
    prevGameX = game.x
    const side = cuddle ? legSide : game.phase === 'trail' && game.facing < 0 ? 1 : -1
    peek = snap ? side : MathUtils.damp(peek, side, 10, dt)
    const resting = !following || (game.grounded && !game.inSea && !game.climbing && game.run < 0.03 && stride < 0.1 && !mountHop)
    idleBlend = reduced ? 0 : MathUtils.damp(idleBlend, Number(resting), 11, dt)
    idleTime = !game.time || idleBlend < 0.01 ? 0 : idleTime + dt
    const canCuddle = following && !reduced && !game.riding && game.form === 'traveller'
      && game.phase !== 'turn' && !game.inSea && !game.climbing
    // When movement interrupts eye contact, ease out of the last look.
    if (snap || !following) {
      release = 0
    }
    else if (petting.look) {
      release = 1
      for (const { bone, from } of settling)
        from.copy(bone.quaternion)
      lastNeck.copy(model.head.position)
    }
    petting.amount = 0
    petting.look = 0
    petting.press = 0
    if (!canCuddle || game.time === 0) {
      cuddle = 0
      held = 0
      crouch = 0
    }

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
      if (!wasRiding) {
        mountHop = reduced || snap || !wasFollowing ? 0 : 1
        if (mountHop && passengerMount) {
          pet.getWorldPosition(mountFrom)
          passengerMount.worldToLocal(mountFrom)
        }
      }
      wasRiding = true
      wasFollowing = true
      mountHop = reduced ? 0 : max(0, mountHop - dt * 1.9)
      // Hop up from the path, clear the backrest and land below the scarf
      // during the first half. Wait for touchdown before reaching forwards.
      const hop = max(0, mountHop * 2 - 1)
      const fromWeight = smooth(hop)
      const hopArc = sin(fromWeight * PI) * 0.15
      pet.visible = true
      if (passengerMount) {
        if (pet.parent !== passengerMount)
          passengerMount.add(pet)
        // A jump from behind only needs to clear the backrest. Going around
        // the rider's legs from the front needs a wider arc.
        const width = MathUtils.lerp(0.54, 0.94, MathUtils.smoothstep(mountFrom.z, -0.12, 0.32))
        const outside = Math.sign(abs(mountFrom.x) < 0.01 ? peek : mountFrom.x) * max(0, width - abs(mountFrom.x))
        pet.position.set(
          mountFrom.x * (1 - (1 - fromWeight) ** 2) + outside * sin(hop * PI),
          mountFrom.y * fromWeight + hopArc,
          mountFrom.z * fromWeight ** 1.5,
        )
        // Unwind the hug on the way up to the seat.
        pet.rotation.set(0, -legSide * hugAngle * smooth(release), 0)
        pet.getWorldPosition(worldSeatPos)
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
        py = game.y + seatFallbackY * (1 - fromWeight) + hopArc
        yaw = game.facing
        pet.position.set(px, py, pz)
        pet.rotation.set(0, yaw, 0)
      }
      pose(game, t, dt, 0, hop > 0.15, true, true)
      if (shadow)
        shadow.visible = false
      return
    }

    const justDismounted = wasRiding
    if (justDismounted) {
      wasRiding = false
      // The seat has already moved with the parked scooter. Take off from
      // the puppy's last rendered position and land at its usual follow spot.
      mountFrom.set(px, py, pz)
      mountHop = snap ? 0 : 1
      idleTime = 0
      idleBlend = 0
    }

    pet.visible = true
    if (justDismounted || !wasFollowing || snap) {
      wasFollowing = true
      if (pet.parent !== scene)
        scene.add(pet)
      const facing = justDismounted && !snap ? yaw : game.facing
      if (game.phase === 'home') {
        px = game.x + 1.05
        pz = game.z + 0.38
        const safe = resolveHomeWalls(px, pz, 0.26)
        px = safe.x
        pz = safe.z
        py = 0
        yaw = facing
      }
      else if (game.phase === 'meadow') {
        px = game.x - Math.sin(facing) * 1.18
        pz = game.z - Math.cos(facing) * 1.18
        py = ground(px, pz)
        yaw = facing
      }
      else {
        px = Math.max(seaEdge + 0.55, game.x - Math.sign(facing || 1) * 0.96)
        pz = 0.16
        const f = floorAt(px, game.bridge, game.riverFrozen)
        py = Number.isFinite(f) ? f : Math.max(0, game.y)
        yaw = facing < 0 ? -trailFacing : trailFacing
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
    if (!mountHop || snap)
      yaw += diff * (reduced || snap ? 1 : 1 - Math.exp(-10 * dt))

    pet.position.set(px, py, pz)
    pet.rotation.set(0, yaw, 0)
    // Give the traveller room to walk past when reversing out of a hug.
    if (game.phase === 'trail' && !game.inSea && !game.climbing)
      pet.position.z += 0.5 * (1 - MathUtils.smoothstep(abs(px - game.x), 0.32, 0.92))
    if (mountHop) {
      mountHop = snap ? 0 : max(0, mountHop - dt * 3.2)
      const landing = pet.position.y
      const arc = sin(PI * mountHop)
      // Step clear of the backrest first, even if we immediately hop back on.
      const sidestep = sin(PI * mountHop ** 2)
      pet.position.lerp(mountFrom, mountHop ** 2)
      pet.position.y = MathUtils.lerp(landing, mountFrom.y, 1 - (1 - mountHop) ** 2) + 0.08 * arc
      if (game.phase === 'trail') {
        pet.position.x -= 0.28 * sin(yaw) * arc
        pet.position.z += 0.21 * sidestep
      }
      else if (game.phase === 'meadow') {
        const across = (mountFrom.x - px) * cos(yaw) - (mountFrom.z - pz) * sin(yaw)
        const offset = max(0, 0.36 - abs(across)) * sidestep
        pet.position.x += cos(yaw) * offset
        pet.position.z -= sin(yaw) * offset
      }
    }
    // Hop over to the nearer shin, then back to the same follow position.
    // Keep the hop out of the gait solver so it can't pull the dog off a ledge.
    if (canCuddle) {
      const rx = px - game.x
      const rz = pz - game.z
      const distance = Math.hypot(rx, rz)
      const phase = idleTime % 12
      const pat = game.pulse('puppy', 3.5)
      const flat = !gapHop && abs(py - game.y) < 0.07 && distance > 0.35 && distance < 1.4
      // Let the excited hop finish first. A repeat pat can extend a hug.
      const invited = pat < 0.78 || cuddle === 1 ? pat * 3.5 : 0
      const remaining = max(phase > 7.5 ? 10 - phase : 0, invited)
      const approach = resting && flat && remaining > 0
      // Opening the backpack turns the model even while simulation time is
      // paused. Follow the visible boot, then let go before a walking turn.
      if (resting && (approach || cuddle)) {
        hugFacing = traveller?.parent?.rotation.y ?? game.facing
        if (!cuddle)
          legSide = rx * cos(hugFacing) - rz * sin(hugFacing) > 0 ? 1 : -1
        const boot = legSide > 0 ? leftBoot : rightBoot
        if (boot) {
          boot.getWorldPosition(ankle)
          ankle.x -= game.x
          ankle.z -= game.z
        }
        else {
          ankle.set(legSide * 0.112, 0, legSide * 0.054).applyAxisAngle(pet.up, hugFacing)
        }
      }
      cuddle = clamp(cuddle + dt * (approach ? 1.9 : resting ? -2.3 : -7.5))
      if (!resting)
        cuddle = min(cuddle, 0.83)
      // Wait for both paws to land. Ease back down if another pat arrives
      // while standing up, without restarting the rhythm of the strokes.
      held = approach && cuddle === 1 ? held + dt : 0
      crouch = held ? min(1, crouch + dt / 0.5, remaining / 0.42) : 0
      if (held && traveller) {
        const beat = max(0, held - 0.48) * 2 * PI / 0.64
        petting.side = legSide
        petting.amount = smooth(crouch)
        petting.look = smooth(crouch / 0.68)
        petting.stroke = sin(beat)
        // Stay nestled against the palm between the two strokes.
        const linger = nestled * smooth((held - 0.76) / 0.32)
        petting.press = MathUtils.lerp(linger, 1, smooth((1 - cos(beat)) / 1.78)) * smooth(2 * crouch - 1)
      }
      if (cuddle > 0) {
        const amount = smooth(cuddle)
        const arc = sin(PI * amount)
        const direction = hugFacing - legSide * hugAngle
        pet.position.x = MathUtils.lerp(px, game.x + ankle.x - sin(direction) * 0.307, amount)
        pet.position.z = MathUtils.lerp(pet.position.z, game.z + ankle.z - cos(direction) * 0.307, amount)
        // Approach from outside the boot, even when the dog starts in front.
        const lateral = abs(rx * cos(hugFacing) - rz * sin(hugFacing))
        const ahead = rx * sin(hugFacing) + rz * cos(hugFacing)
        const outside = max(0, (ahead > 0 ? 0.78 : 0.44) - lateral) * legSide * arc
        const heel = max(0, ahead + 0.29) * amount * (1 - amount)
        pet.position.x += outside * cos(hugFacing) - heel * sin(hugFacing)
        pet.position.z -= outside * sin(hugFacing) + heel * cos(hugFacing)
        pet.position.y = MathUtils.lerp(py, game.grounded ? game.y : py, amount) + 0.075 * arc ** 2
        const turn = direction - yaw
        pet.rotation.y += Math.atan2(sin(turn), cos(turn)) * amount
      }
    }
    pose(game, t, dt, moveStep > 0.002 ? speedRatio : 0, gapHop || mountHop > 0, false, false)

    if (shadow) {
      shadow.visible = Number.isFinite(floorHere)
      shadow.position.set(pet.position.x, (Number.isFinite(floorHere) ? floorHere : py) + 0.036, pet.position.z)
      shadow.material.opacity = 0.44 / Math.max(1, pet.position.y - (Number.isFinite(floorHere) ? floorHere : py) + 1)
    }
    return petting.amount > 0 ? petting : undefined
  }

  return { update }
}
