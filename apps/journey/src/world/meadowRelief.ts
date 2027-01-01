import type { Group } from 'three'
import type { QualityProfile } from './quality'
import {
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Shape,
  Vector2,
  Vector3,
} from 'three'
import { divergenceMeterSpot, ground, landmarks, meadowBounds, meadowTodoSpot, meadowWestWall, smooth } from '../game/level'
import { meadowDecorSpots } from './meadowDecor'
import { group, randomSource } from './models'

// A single scalloped slab has a continuous bevel, even where the lobes meet.
function cloudStone() {
  const cloud = new Shape()
  cloud.moveTo(-0.65, -0.45)
  cloud.bezierCurveTo(-1.13, -0.4, -1.05, 0.27, -0.52, 0.25)
  cloud.bezierCurveTo(-0.41, 0.82, 0.34, 0.84, 0.46, 0.32)
  cloud.bezierCurveTo(1.07, 0.43, 1.19, -0.4, 0.62, -0.45)
  cloud.closePath()
  const geo = new ExtrudeGeometry(cloud, {
    depth: 0.65,
    bevelSegments: 1,
    bevelSize: 0.055,
    bevelThickness: 0.12,
    curveSegments: 5,
  }).rotateX(-Math.PI / 2)
  // Sun-bleached tread, a shaded lip and a dark underside, baked per vertex.
  const normals = geo.attributes.normal
  const points = geo.attributes.position
  const colors = new Float32Array(points.count * 3)
  for (let i = 0; i < points.count; i++) {
    const ny = normals.getY(i)
    const y = points.getY(i)
    const shade = ny > 0.6 ? 1.04 : ny < -0.6 ? 0.5 : 0.6 + 0.26 * smooth(y / 0.77)
    colors.set([shade, shade * (ny > 0.6 ? 1.01 : 0.98), shade * (ny > 0.6 ? 0.96 : 1)], i * 3)
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geo
}

function plane() {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute([
    [0.36, 0.1, 0],
    [-0.25, 0, -0.32],
    [-0.17, 0.04, -0.034],
    [-0.17, -0.11, 0],
    [-0.17, 0.04, 0.034],
    [-0.25, 0, 0.32],
  ].flat(), 3))
  geo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
  geo.computeVertexNormals()
  return geo
}

// One bent stalk, two folded leaves and a tapered seed head. All rings
// share the same centreline so the head stays attached during a gust.
function foxtail(sides: number) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new Color()
  function point(x: number, y: number, z: number, color: string) {
    positions.push(x + 0.32 * y ** 3, y, z)
    tint.set(color).toArray(colors, colors.length)
  }
  const rings = [
    [-0.09, 0.014, '#46623a'],
    [0.36, 0.012, '#718f40'],
    [0.68, 0.009, '#a3b463'],
    [0.71, 0.035, '#b39a5c'],
    [0.81, 0.046, '#d4b66c'],
    [0.95, 0.032, '#e2c985'],
    [1, 0.004, '#e8d9a6'],
  ] as const
  for (const [row, [y, radius, color]] of rings.entries()) {
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides
      point(radius * Math.cos(a), y, radius * Math.sin(a), color)
      if (row) {
        const i = row * sides + j
        const next = row * sides + (j + 1) % sides
        indices.push(i - sides, i, next, i - sides, next, next - sides)
      }
    }
  }
  // Basal blades hide the bare lower stems, particularly on the sunny side.
  for (let j = 0; j < sides; j++) {
    const i = positions.length / 3
    const a = j * 2.4
    const dx = Math.cos(a)
    const dz = Math.sin(a)
    point(0, -0.09, 0, '#3a5a34')
    point(0.085 * dx - 0.045 * dz, 0.19, 0.085 * dz + 0.045 * dx, '#6e9141')
    point(0.085 * dx + 0.045 * dz, 0.19, 0.085 * dz - 0.045 * dx, '#688b3d')
    point(0.23 * dx, 0.29 + j * 0.032, 0.23 * dz, '#b2bf62')
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  for (const sign of [-1, 1]) {
    const i = positions.length / 3
    point(0, 0.36, 0, '#5f8640')
    point(0.08 * sign, 0.53, -0.043, '#889e48')
    point(0.08 * sign, 0.56, 0, '#a9b75c')
    point(0.08 * sign, 0.53, 0.043, '#6c8a40')
    point(0.28 * sign, 0.58, 0.04, '#aebb5c')
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function coloured(positions: number[], colors: number[], indices: number[]) {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// A wiry stalk carrying either a ring of petals or a dandelion clock.
// Unit height, so the wind shader reads position.y as the tip weight.
function blossom(petalColor: string, centreColor: string, petals: number, spread: number, puff = false) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new Color()
  function point(x: number, y: number, z: number, color: string) {
    positions.push(x, y, z)
    tint.set(color).toArray(colors, colors.length)
    return positions.length / 3 - 1
  }
  const lean = 0.07
  const a = point(-0.018, -0.04, 0, '#3f6a36')
  const b = point(0.018, -0.04, 0, '#3f6a36')
  const c = point(lean - 0.01, 0.9, 0, '#6e9a4a')
  const d = point(lean + 0.01, 0.9, 0, '#6e9a4a')
  indices.push(a, b, c, c, b, d)
  const leafBase = point(0.01, 0.18, 0, '#4f7d3c')
  const leafTip = point(0.2, 0.36, 0.03, '#7aa353')
  const leafSide = point(0.1, 0.32, -0.05, '#5f8c44')
  indices.push(leafBase, leafTip, leafSide)
  const top = 0.93
  if (puff) {
    const head = new IcosahedronGeometry(spread, 0)
    const offset = positions.length / 3
    const p = head.attributes.position
    for (let i = 0; i < p.count; i++)
      point(lean + p.getX(i), top + p.getY(i), p.getZ(i), p.getY(i) > 0 ? '#fffdf4' : '#e9e4d2')
    for (let i = 0; i < p.count; i++)
      indices.push(offset + i)
    head.dispose()
    return coloured(positions, colors, indices)
  }
  const hub = point(lean, top + 0.025, 0, centreColor)
  for (let i = 0; i < petals; i++) {
    const angle = i * Math.PI * 2 / petals
    const dx = Math.cos(angle)
    const dz = Math.sin(angle)
    const w = spread * 0.32
    const root = point(lean + dx * spread * 0.18, top, dz * spread * 0.18, petalColor)
    const left = point(lean + dx * spread * 0.62 - dz * w, top + 0.03, dz * spread * 0.62 + dx * w, petalColor)
    const right = point(lean + dx * spread * 0.62 + dz * w, top + 0.03, dz * spread * 0.62 - dx * w, petalColor)
    const tip = point(lean + dx * spread, top + 0.06, dz * spread, petalColor)
    indices.push(root, left, right, right, left, tip)
    const next = (i + 1) * Math.PI * 2 / petals
    const rim = point(lean + dx * spread * 0.24, top + 0.018, dz * spread * 0.24, centreColor)
    const rim2 = point(lean + Math.cos(next) * spread * 0.24, top + 0.018, Math.sin(next) * spread * 0.24, centreColor)
    indices.push(hub, rim2, rim)
  }
  return coloured(positions, colors, indices)
}

// Three domed leaflets, the way clover hugs the edge of a worn path.
function clover() {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new Color()
  for (let leaf = 0; leaf < 3; leaf++) {
    const a = leaf * Math.PI * 2 / 3
    const cx = Math.cos(a) * 0.55
    const cz = Math.sin(a) * 0.55
    const hub = positions.length / 3
    positions.push(cx, 0.6, cz)
    tint.set('#82b25a').toArray(colors, colors.length)
    for (let i = 0; i <= 6; i++) {
      const t = a - Math.PI * 0.8 + i * Math.PI * 1.6 / 6
      positions.push(cx + Math.cos(t) * 0.5, 0.3, cz + Math.sin(t) * 0.5)
      tint.set(i % 2 ? '#4f8a3f' : '#5a9446').toArray(colors, colors.length)
      if (i)
        indices.push(hub, hub + i + 1, hub + i)
    }
    indices.push(hub, hub + 1, positions.length / 3 - 1)
  }
  return coloured(positions, colors, indices)
}

function petal() {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute([-0.5, 0, 0, 0, 0.04, -0.34, 0.5, 0, 0, 0, 0.04, 0.34], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.computeVertexNormals()
  return geo
}

function tuft() {
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  for (let i = 0; i < 4; i++) {
    const dx = Math.cos(i * 2.4)
    const dz = Math.sin(i * 2.4)
    const h = 1 - i * 0.105
    function point(r: number, w: number, y: number) {
      positions.push(dx * r - dz * w, y * h, dz * r + dx * w)
      normals.push(0, 1, 0)
    }
    const j = positions.length / 3
    point(0.12, -0.17, -0.24)
    point(0.12, 0.17, -0.24)
    point(0.25, -0.11, 0.62)
    point(0.25, 0.11, 0.62)
    point(0.61, 0, 1)
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setIndex(indices)
  return geo
}

export function makeMeadowRelief(parent: Group, quality: QualityProfile, path: (x: number, z: number) => number, turfAt: (x: number, z: number) => Color) {
  const root = group(parent)
  root.name = 'MeadowRelief'
  const random = randomSource(2018)
  const mobile = quality.mobile
  const stone = new MeshLambertMaterial()
  const glow = new MeshLambertMaterial({ emissive: '#ffb357', emissiveIntensity: 0.06 })
  const uWind = { value: 0 }
  const uNight = { value: 0 }
  const uHeroPos = { value: new Vector2() }
  function windMaterial(kind: 'plume' | 'blades' | 'flower') {
    const plume = kind === 'plume'
    const material = new MeshLambertMaterial({ vertexColors: kind !== 'blades', side: DoubleSide })
    material.customProgramCacheKey = () => `meadow-${kind === 'plume' ? 'foxtail' : kind}`
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uWind, uNight, uHeroPos })
      shader.vertexShader = `uniform float uWind;
        uniform vec2 uHeroPos;
        varying vec3 vGrass;
        varying vec2 vTurf;
        ${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 seed = instanceMatrix[3].xz;
          float phase = dot(seed, vec2(.68,.49)) + 1.55 * uWind;
          float tip = max(0., position.y);
          vGrass = vec3(tip, smoothstep(.55,1.,sin(phase)), fract(sin(dot(floor(seed * .8), vec2(12.9898,78.233))) * 43758.5453));
          vTurf = seed;
          vec2 away = seed - uHeroPos;
          float d = length(away);
          float push = 1. - smoothstep(.12,1.35,d);
          vec2 bend = vec2(.68,.49) * (.11 + .23 * sin(phase) + .06 * sin(2.3 * phase))
            + .83 * push * away / max(d,.12);
          // Project world-space deflection into each tuft's rotated local frame.
          transformed.xz += tip * tip * vec2(dot(bend, normalize(instanceMatrix[0].xz)),
            dot(bend, normalize(instanceMatrix[2].xz)));
          transformed.y -= .39 * push * tip * tip;
          ${plume
            ? `// Fold plumes away before they can fill the lens.
               transformed *= smoothstep(1.3, 3.2, distance((modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, cameraPosition));`
            : ''}`)
      shader.fragmentShader = `uniform float uNight;
        uniform float uWind;
        varying vec3 vGrass;
        varying vec2 vTurf;
        // The same drifting cloud shadows that roll across the turf.
        float reliefCloud(vec2 p) {
          vec2 cloudUv = p * 0.042 + vec2(-uWind * 0.038, uWind * 0.016);
          float c1 = sin(cloudUv.x * 2.1 + sin(cloudUv.y * 1.7)) * cos(cloudUv.y * 1.9 - cos(cloudUv.x * 1.3));
          float c2 = sin(cloudUv.x * 3.7 - cloudUv.y * 2.6 + 1.4);
          return smoothstep(0.18, 0.78, c1 * 0.68 + c2 * 0.32);
        }
        ${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
          float tip = vGrass.x;
          float sheen = vGrass.y;
          float warm = vGrass.z;
          vec3 cloudTint = mix(vec3(1.), vec3(.78,.88,.96), reliefCloud(vTurf) * .34);
          ${kind === 'plume'
            ? `float seedHead = smoothstep(.68,.84,tip);
               float rim = 1. - smoothstep(.12,.63,abs(dot(normalize(vNormal),normalize(vViewPosition))));
               diffuseColor.rgb *= (1. + .16 * sheen) * mix(.68, 1., smoothstep(0.,.3,tip)) * cloudTint;
               totalEmissiveRadiance += seedHead * mix(vec3(.14,.08,.02), vec3(.05,.058,.078), uNight)
                 * (.54 + sheen + .68 * rim);`
            : kind === 'blades'
              ? `// Emerald core, gold rim: deep roots, warm sunlit tips, never lemon.
               vec3 body = diffuseColor.rgb * vec3(.8,.93,.86);
               body = mix(body, vec3(.03,.11,.048), .34 * (1. - tip));
               body = mix(body, vec3(.5,.48,.13), .5 * tip * tip * (.55 + .45 * sheen));
               body *= mix(.62, 1., smoothstep(0.,.32,tip));
               body *= mix(vec3(.95,1.,.97), vec3(1.05,1.,.9), warm) * cloudTint;
               diffuseColor.rgb = body * mix(vec3(1.),vec3(.44,.76,1.25),uNight)
                 * (1. + vec3(.16,.08,.03) * sheen);
               totalEmissiveRadiance += tip * tip * mix(vec3(.035,.04,.008),vec3(.021,.048,.077),uNight)
                 * (.55 + sheen);`
              : `diffuseColor.rgb *= mix(.7, 1., smoothstep(0.,.35,tip)) * cloudTint
                 * mix(vec3(1.), vec3(.5,.72,1.15), uNight) * mix(.96, 1.05, warm);
               totalEmissiveRadiance += diffuseColor.rgb * mix(.07, .12, uNight) * smoothstep(.6,1.,tip);`}
        `)
      if (kind === 'blades') {
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
           normal = normalize(vNormal);`)
      }
    }
    return material
  }
  const grass = windMaterial('plume')
  const blades = windMaterial('blades')
  const blooms = windMaterial('flower')
  const stepStone = new MeshLambertMaterial({ vertexColors: true })
  const litter = new MeshLambertMaterial({ side: DoubleSide })

  // Collect transforms first, then allocate exactly one draw per silhouette.
  function layer(name: string, geometry: BufferGeometry, material: MeshLambertMaterial = stone, shadows = true) {
    const matrices: Matrix4[] = []
    const colors: Color[] = []
    function add(x: number, z: number, lift: number, sx: number, sy: number, sz: number, color: string | Color, yaw = 0, follow = false) {
      const matrix = new Matrix4().makeRotationY(yaw)
      matrix.scale(new Vector3(sx, sy, sz))
      if (follow) {
        // Shear the slab along the local tangent without tilting its footprint.
        const dx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const dz = ground(x, z + 0.5) - ground(x, z - 0.5)
        matrix.premultiply(new Matrix4().makeShear(dx, 0, 0, 0, 0, dz))
      }
      matrix.setPosition(x, ground(x, z) + lift, z)
      matrices.push(matrix)
      colors.push(new Color(color))
    }
    function mount() {
      if (!matrices.length) {
        geometry.dispose()
        return
      }
      const mesh = new InstancedMesh(geometry, material, matrices.length)
      mesh.name = name
      mesh.receiveShadow = true
      mesh.castShadow = !mobile && shadows && material !== grass && material !== blades && material !== blooms
      mesh.frustumCulled = false
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, colors[i])
      })
      root.add(mesh)
    }
    return { add, mount }
  }
  const steps = layer('CloudSteps', cloudStone(), stepStone)
  const banks = layer('MossBanks', new DodecahedronGeometry(1))
  const lights = layer('WorldlineEmbers', new IcosahedronGeometry(1, mobile ? 1 : 2), glow)
  const wings = layer('PaperWaymarks', plane(), new MeshLambertMaterial({ side: DoubleSide }))
  const stalks = layer('Foxtails', foxtail(mobile ? 4 : 6), grass)

  // Leave gaps between flights, like the broken line behind the paper plane.
  for (const [ax, az, bx, bz, count] of [
    [48.4, 0, 50.5, 0.1, 3],
    [55.2, 4.9, 58.6, 7, 5],
    [61, 8.3, 64.8, 10, 5],
    [54, -4.9, 57.6, -6.9, 5],
    [62.3, -9.5, 65.7, -11.3, 5],
    [73.2, -15.1, 76.5, -16.8, 4],
    [81, -19.2, 84.6, -21, 5],
  ]) {
    const yaw = Math.atan2(bx - ax, bz - az)
    for (let j = 0; j < count; j++) {
      const t = j / (count - 1)
      const offset = j % 2 ? 0.14 : -0.14
      const x = ax + (bx - ax) * t + offset * Math.cos(yaw)
      const z = az + (bz - az) * t - offset * Math.sin(yaw)
      const r = 0.35 + random() * 0.13
      steps.add(x, z, -0.115, r, 0.2, r, j % 3 ? '#e4d9bd' : '#c3c5a2', yaw + random() * 0.4 - 0.2, true)
      if (j % 2 === 0)
        banks.add(x + 0.83 * Math.cos(yaw), z - 0.83 * Math.sin(yaw), -0.035, 0.17, 0.12, 0.13, '#968969', yaw, true)
      else
        banks.add(x - r * 0.62 * Math.cos(yaw), z + r * 0.62 * Math.sin(yaw), -0.012, 0.07, 0.035, 0.055, '#7c9a48', yaw)
    }
  }

  const [home, mill, peach] = landmarks
  const clearings = [divergenceMeterSpot, meadowTodoSpot, ...meadowDecorSpots, mill, peach]
  function open(x: number, z: number) {
    return path(x, z) <= 0.03 && Math.hypot(x - home.x, z - home.z) > 4.6
      && clearings.every(p => Math.hypot(x - p.x, z - p.z) > p.radius + 0.45)
  }

  function bed(x: number, z: number, r: number) {
    for (let j = 0; j < (mobile ? 4 : 8); j++) {
      const a = j * 2.4
      const size = r * (0.25 + random() * 0.35)
      const px = x + Math.sin(a) * r * 0.59
      const pz = z + Math.cos(a) * r * 0.59
      banks.add(px, pz, size * 0.22, size, size * 0.83, size, ['#386c48', '#698e39', '#91ad47'][j % 3], a)
      for (let k = 0; k < (mobile ? 1 : 3); k++) {
        const bx = px + (random() - 0.5) * size * 0.8
        const bz = pz + (random() - 0.5) * size * 0.8
        const crown = ground(px, pz) - ground(bx, bz) + size * 0.91
        banks.add(bx, bz, crown, 0.074, 0.065, 0.074, j % 2 ? '#fff2ce' : '#f4ab76')
      }
    }
  }

  // Broken dry-stone courses around the terrace, open at the door and yard pad.
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18
    const x = home.x + 3.88 * Math.cos(a)
    const z = home.z + 3.88 * Math.sin(a)
    if (path(x, z) > 0 || (x < 70 && z < 13.6))
      continue
    banks.add(x, z, 0.035, 0.43, 0.22, 0.31, i % 2 ? '#85765f' : '#a39679', Math.PI / 2 - a)
    banks.add(x, z, 0.2, 0.39, 0.1, 0.27, '#879749', Math.PI / 2 - a)
    if (i % 3 === 0)
      bed(x, z, 0.54)
  }

  for (const [x, z, r] of [
    [55.6, 2.1, 0.63],
    [56, 7.5, 0.8],
    [58.1, -4.5, 0.72],
    [56, -10, 1.1],
    [63, 4, 0.93],
    [64.6, 12.3, 0.55],
    [69, 20, 0.95],
    [72.9, 8.2, 0.9],
    [57, 18, 1.12],
    [65, 22, 1.3],
    [73, -7, 1.3],
    [76, -5.5, 1.1],
    [82, -10, 1.24],
    [83, -23, 1.45],
    [87, -18, 1.25],
    [92, -25, 1.6],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const px = x + i * r * 0.61
      const pz = z + r * Math.sin(i) * 0.38
      if (!open(px, pz))
        continue
      const s = r * (0.79 - Math.abs(i) * 0.16)
      banks.add(px, pz, -0.05, s, s * 0.68, s * 0.83, i % 2 ? '#777762' : '#928c71', i)
      banks.add(px, pz, s * 0.44, s * 0.89, s * 0.28, s * 0.75, '#73933e', i)
      if (i % 2)
        bed(px, pz + s * 0.73, s)
    }
  }

  for (const [x, z, yaw] of [[49, -2.5, 0.5], [49.6, 3.8, -0.6], [52, -8, 0.45], [53, 10, -0.58], [59, 9, -1.3], [69, -11, -0.2], [79, -17, 0.48]]) {
    for (let i = 0; i < 3; i++) {
      const r = 0.34 - i * 0.074
      banks.add(x, z, i * 0.183, r, 0.14, r * 0.83, i % 2 ? '#b5aa90' : '#66695b', i)
    }
    lights.add(x, z, 0.255, 0.15, 0.05, 0.14, '#ffd47c')
    wings.add(x, z, 0.59, 0.8, 0.8, 0.8, '#fff4da', yaw)
    // Moss creeping up the base stone, and a few pebbles left by travellers.
    banks.add(x + 0.2 * Math.cos(yaw), z - 0.2 * Math.sin(yaw), 0.03, 0.11, 0.045, 0.08, '#6f8f45', yaw)
    for (let k = 0; k < 3; k++) {
      const a = yaw + 1.1 + k * 2.1
      banks.add(x + 0.52 * Math.cos(a), z + 0.52 * Math.sin(a), -0.01, 0.065, 0.04, 0.055, k % 2 ? '#b8ad93' : '#8d8a78', a)
    }
  }

  // Loose drifts leave windows of short turf between ribbons of gold.
  for (const [x, z, length, yaw] of [
    [54, 1.7, 2, 0.3],
    [57, 8.7, 4, 0.52],
    [61, 6.4, 4, 0.43],
    [54, -8.4, 4, -0.52],
    [58, -4.6, 3, -0.55],
    [60, -11.2, 5, -0.47],
    [64, -7, 4, -0.55],
    [66, 21, 7, 0.1],
    [56, 16, 4, 1.4],
    [73, 18, 4, 1.1],
    [74, -5.1, 6, 0.3],
    [81, -9, 5, -0.57],
    [80, -22, 7, -0.48],
    [89, -18, 6, -0.55],
    [88, -27, 8, -0.2],
  ]) {
    for (let i = 0; i < length * (mobile ? 9 : 23); i++) {
      const u = (random() - 0.5) * length * 1.6
      const v = (random() - 0.5) * 1.45 + 0.32 * Math.sin(u * 1.8)
      const px = x + u * Math.cos(yaw) - v * Math.sin(yaw)
      const pz = z + u * Math.sin(yaw) + v * Math.cos(yaw)
      if (!open(px, pz))
        continue
      const h = (0.51 + random() * 0.51 + 0.12 * Math.sin(u * 2)) * (x < 60 ? 0.78 : 1)
      stalks.add(px, pz, 0, h, h, h, i % 3 ? '#f2ead0' : '#e0e2bf', -0.5 + random() * 1.6)
    }
  }
  const carpet = layer('GrassCarpet', tuft(), blades)
  const attempts = mobile ? 3000 : 8150
  for (let i = 0; i < attempts; i++) {
    // Bias density towards the fork and the first walk across the valley.
    const close = i < attempts * 0.55
    const x = 48 + random() * (close ? 24 : meadowBounds.east - 49)
    const z = (random() - 0.5) * (close ? 32 : meadowBounds.south - meadowBounds.north - 2)
    if (x < meadowWestWall(z) + 1.95 || !open(x, z))
      continue
    const h = (0.23 + random() * 0.21 + 0.06 * Math.sin(x + z * 0.53)) * (mobile ? 1.13 : 1)
    carpet.add(x, z, -0.015, h, h, h, turfAt(x, z), random() * Math.PI * 2)
  }

  // Botanical pockets: a separate seed keeps the carpet layout stable.
  const flora = randomSource(2026)
  const daisies = layer('Daisies', blossom('#fffaf0', '#f2c64b', 7, 0.16), blooms)
  const bluebells = layer('SkyBlossoms', blossom('#9ccaf2', '#fff1b8', 5, 0.13), blooms)
  const puffs = layer('DandelionPuffs', blossom('#ffffff', '#ffffff', 0, 0.1, true), blooms)
  const clovers = layer('CloverRosettes', clover(), blooms)
  const fringe = layer('PathFringe', tuft(), blades)
  const petals = layer('FallenPetals', petal(), litter, false)
  function inland(x: number, z: number) {
    return x > meadowWestWall(z) + 1.95 && x < meadowBounds.east - 2
      && z > meadowBounds.north + 2 && z < meadowBounds.south - 2
  }
  const pockets = mobile ? 14 : 34
  for (let i = 0, placed = 0; i < 400 && placed < pockets; i++) {
    const close = placed < pockets * 0.6
    const cx = 50 + flora() * (close ? 26 : 48)
    const cz = (flora() - 0.5) * (close ? 34 : 64)
    if (!inland(cx, cz) || !open(cx, cz))
      continue
    placed++
    const kind = placed % 5 === 2 ? 1 : placed % 7 === 3 ? 2 : 0
    const count = mobile ? 4 : 7 + Math.floor(flora() * 4)
    for (let k = 0; k < count; k++) {
      const a = k * 2.4 + flora()
      const r = 0.12 + 0.62 * Math.sqrt(flora())
      const x = cx + Math.cos(a) * r
      const z = cz + Math.sin(a) * r
      if (!inland(x, z) || !open(x, z))
        continue
      const h = 0.2 + flora() * 0.14
      const yaw = flora() * Math.PI * 2
      // Most pockets mix a dandelion clock or a sky-blue bloom into the daisies.
      const pick = k === 0 && kind === 0 ? 2 : kind
      const tone = 0.9 + flora() * 0.12
      if (pick === 1)
        bluebells.add(x, z, -0.02, h * 0.95, h * 0.95, h * 0.95, new Color(tone, tone, 1), yaw)
      else if (pick === 2)
        puffs.add(x, z, -0.02, h * 1.2, h * 1.2, h * 1.2, new Color(1, 1, tone), yaw)
      else
        daisies.add(x, z, -0.02, h, h, h, new Color(1, tone, tone * 0.98), yaw)
    }
  }

  // Soften where the worn path meets the turf: short tufts, clover and pebbles.
  const edgeAttempts = mobile ? 3200 : 9000
  for (let i = 0; i < edgeAttempts; i++) {
    const x = 48.5 + flora() * 40
    const z = -24 + flora() * 44
    const worn = path(x, z)
    if (worn < 0.04 || worn > 0.42 || !inland(x, z) || Math.hypot(x - home.x, z - home.z) < 4.6
      || clearings.some(p => Math.hypot(x - p.x, z - p.z) < p.radius + 0.3)) {
      continue
    }
    const roll = flora()
    if (roll < 0.62) {
      const h = (0.13 + flora() * 0.11) * (1 - worn)
      fringe.add(x, z, -0.012, h, h, h, turfAt(x, z).multiplyScalar(0.92), flora() * Math.PI * 2)
    }
    else if (roll < 0.8) {
      const s = 0.07 + flora() * 0.05
      clovers.add(x, z, -0.018, s, s * 0.32, s, new Color(0.92 + flora() * 0.1, 1, 0.92), flora() * Math.PI * 2)
    }
    else if (roll < 0.9) {
      const s = 0.035 + flora() * 0.045
      banks.add(x, z, -s * 0.35, s, s * 0.55, s * 0.8, flora() < 0.5 ? '#b5ab94' : '#948f7d', flora() * 3)
    }
  }

  // Fallen peach petals gather under the crown and drift down toward the path.
  const petalTones = ['#ffc6da', '#ffd9e4', '#f4a9c2', '#fff0f4']
  const petalCount = mobile ? 90 : 260
  for (let i = 0; i < petalCount; i++) {
    const drift = i % 4 === 3
    const a = flora() * Math.PI * 2
    const r = drift ? 0 : 0.6 + 2.9 * Math.sqrt(flora())
    const t = flora()
    const x = drift ? peach.x + (68.2 - peach.x) * t + (flora() - 0.5) * 1.3 : peach.x + Math.cos(a) * r
    const z = drift ? peach.z + (15.4 - peach.z) * t + (flora() - 0.5) * 1.3 : peach.z + Math.sin(a) * r * 0.9
    if (!inland(x, z))
      continue
    const s = 0.08 + flora() * 0.05
    petals.add(x, z, 0.012, s, s, s, petalTones[i % petalTones.length], flora() * Math.PI * 2, true)
  }

  for (const batch of [steps, banks, lights, wings, stalks, carpet, daisies, bluebells, puffs, clovers, fringe, petals])
    batch.mount()

  return (time: number, night: number, heroX: number, heroZ: number) => {
    uWind.value = time
    uNight.value = night
    uHeroPos.value.set(heroX, heroZ)
    glow.emissiveIntensity = 0.08 + night * (0.62 + 0.1 * Math.sin(time * 1.7))
  }
}
