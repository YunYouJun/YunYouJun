import type { Group } from 'three'
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ground } from '../game/level'
import { randomSource } from './models'

type Lobe = [number, number, number, number]
type Species = 'peach' | 'oak' | 'cypress'
const crowns: Record<Species, Lobe[]> = {
  peach: [
    [0, 0.72, 0, 1.25],
    [-1.08, 0.22, 0.28, 0.96],
    [1.02, 0.35, -0.22, 0.92],
    [0.22, 0.45, 0.88, 0.88],
    [-0.38, 0.32, -0.82, 0.86],
    [0.62, 1.05, 0.35, 0.78],
    [-0.68, 0.95, -0.18, 0.74],
    [0.08, 1.22, -0.35, 0.72],
    [-1.55, -0.02, 0.02, 0.6],
    [1.48, 0.08, 0.18, 0.62],
    [0.52, -0.08, -0.86, 0.58],
    // Outward sub-clusters that break the silhouette into separate blossom puffs;
    // the first three are fed by visible forked limbs (see PEACH_SUB_CLUSTERS).
    [-2.12, 0.78, 0.92, 0.52],
    [2.08, 0.92, -0.78, 0.54],
    [0.62, 0.42, 1.92, 0.5],
    [-0.78, 1.18, -1.72, 0.46],
  ],
  oak: [
    [0, 0.82, 0, 1.18],
    [-0.86, 0.32, 0.24, 0.86],
    [0.88, 0.36, -0.22, 0.84],
    [0.14, 0.38, 0.78, 0.82],
    [-0.22, 0.24, -0.74, 0.8],
    [0.44, 1.18, 0.24, 0.76],
    [-0.48, 1.04, -0.14, 0.7],
  ],
  cypress: [[0, 0.75, 0, 1.05], [-0.08, 1.65, 0, 0.83], [0.07, 2.48, 0, 0.56]],
}
const PEACH_SUB_CLUSTERS = crowns.peach.slice(-4, -1)

// Linear-space GLSL literal for an sRGB hex colour.
function glsl(hex: string) {
  return `vec3(${new Color(hex).toArray().map(v => v.toFixed(3)).join(',')})`
}

// Paint overlapping pointed strokes directly into RGBA, including in headless builds.
function leafSpray() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  const random = randomSource(721)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4
    const r = i === 25 ? 0 : 37 * Math.sqrt(i / 25)
    const cx = 64 + r * Math.cos(a)
    const cy = 64 + r * Math.sin(a)
    const angle = a + 0.9 * random()
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    const shade = 165 + random() * 90
    for (let y = Math.floor(cy) - 24; y <= cy + 24; y++) {
      for (let x = Math.floor(cx) - 24; x <= cx + 24; x++) {
        const u = ((x - cx) * dx + (y - cy) * dy) / 22
        const v = ((y - cy) * dx - (x - cx) * dy) / 10
        if (u * u + Math.abs(v) < 1)
          pixels.set([v > 0 ? shade : shade * 0.86, 255, 255, 255], (y * size + x) * 4)
      }
    }
  }
  const texture = new DataTexture(pixels, size, size)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function canopy(kind: Species, mobile: boolean) {
  const positions: number[] = []
  const normals: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const random = randomSource(41)
  const centre = new Vector3(0, kind === 'cypress' ? 1.37 : 0.56, 0)
  const core = new IcosahedronGeometry(1, mobile ? 1 : 2)
  const p = new Vector3()
  function vertex(point: Vector3, u: number, v: number) {
    point.toArray(positions, positions.length)
    p.subVectors(point, centre).normalize().toArray(normals, normals.length)
    uv.push(u, v)
  }
  for (const [x, y, z, radius] of crowns[kind]) {
    const offset = new Vector3(x, y, z)
    const scale = new Vector3(1.06, kind === 'cypress' ? 1.13 : 0.82, 1).multiplyScalar(radius)
    for (let i = 0; i < core.attributes.position.count; i++) {
      const dir = new Vector3().fromBufferAttribute(core.attributes.position, i)
      const ripple = Math.sin(dir.x * 9 + dir.z * 5) * Math.cos(dir.y * 11)
      indices.push(positions.length / 3)
      vertex(dir.multiply(scale).multiplyScalar(0.91 + 0.09 * ripple).add(offset), 0.5, 0.5)
    }
    // Tilt alternate sprays across the silhouette, leaving small windows of sky.
    const count = mobile ? 35 : 74
    for (let i = 0; i < count; i++) {
      const dir = new Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + 0.5) / count), i * 2.4)
      const side = new Vector3(dir.z, 0, -dir.x).normalize().applyAxisAngle(dir, random() * Math.PI)
      const up = new Vector3().crossVectors(dir, side).addScaledVector(dir, random() * 2 - 1).normalize()
      const span = (mobile ? 0.46 : 0.36) * (0.7 + random() * 0.55) * Math.sqrt(radius)
      const anchor = dir.multiply(scale).multiplyScalar(0.95 + random() * 0.12).add(offset)
      const j = positions.length / 3
      for (const v of [-1, 1]) {
        for (const u of [-1, 1])
          vertex(anchor.clone().addScaledVector(side, span * u).addScaledVector(up, span * v), (u + 1) / 2, (v + 1) / 2)
      }
      indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
    }
  }
  core.dispose()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return geometry
}

export function makeFoliage(mobile: boolean) {
  const uWind = { value: 0 }
  const uNight = { value: 0 }
  const map = leafSpray()
  const leaves = new MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.4, side: DoubleSide })
  leaves.addEventListener('dispose', () => map.dispose())
  leaves.customProgramCacheKey = () => 'meadow-crown'
  leaves.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uWind, uNight })
    shader.vertexShader = `uniform float uWind;
      varying vec3 vCrownNormal;
      varying vec3 vEye;
      varying float vCrownWarm;
      ${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 centre = modelMatrix[3].xyz;
        float gust = dot(centre.xz, vec2(.68,.49)) + 1.55 * uWind;
        transformed.x += .026 * sin(gust * 3. + dot(position, vec3(5.,7.,4.))) * length(uv - .5);
        vCrownNormal = normalize(mat3(modelMatrix) * normal);
        vCrownWarm = fract(sin(dot(centre.xz, vec2(12.9898, 78.233))) * 43758.5453);
        vEye = cameraPosition - (modelMatrix * vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = `uniform float uNight;
      varying vec3 vCrownNormal;
      varying vec3 vEye;
      varying float vCrownWarm;
      ${shader.fragmentShader}`.replace('#include <color_fragment>', `
        vec3 n = normalize(vCrownNormal);
        vec3 eye = normalize(vEye);
        vec3 sunDir = normalize(vec3(6.,12.,5.));
        float stroke = diffuseColor.r - .69;
        float lightBand = dot(n, sunDir) + .44 * stroke;
        float bloom = vColor.r;
        // Three painted tones: cool blue-green / mauve shadow, softened mid, and a
        // warm gold / cream-pink band reserved for the top-sun side only.
        vec3 shade = mix(${glsl('#3b6a5a')}, ${glsl('#a05a78')}, bloom);
        vec3 mid = mix(vec3(.15,.38,.08), ${glsl('#e59ab4')}, bloom);
        vec3 top = mix(${glsl('#c9c46a')}, ${glsl('#ffd6dc')}, bloom);
        // Per-tree warmth, so neighbouring oaks are not one cloned green.
        mid *= mix(vec3(.93,1.,1.05), vec3(1.08,1.02,.9), vCrownWarm * (1. - bloom));
        vec3 paint = mix(shade, mid, smoothstep(-.25,.04,lightBand));
        paint = mix(paint, top, smoothstep(.48,.74,lightBand) * smoothstep(-.15,.45,n.y));
        vec3 moon = mix(vec3(.024,.16,.19), vec3(.23,.078,.27), bloom);
        diffuseColor.rgb = mix(paint, moon * (.55 + smoothstep(-.4,.55,lightBand)), uNight)
          * (1. + .58 * stroke);
        float rim = pow(1. - clamp(abs(dot(n, eye)),0.,1.), 3.);
        float through = max(0., -dot(eye,sunDir));
        float edge = rim * smoothstep(-.23,.58,lightBand) * (.42 + through);
        // Silver moonlight catching the upward-facing crown tops and their rims.
        float moonLit = smoothstep(.15,.8,dot(n, normalize(vec3(.22,1.,-.4))));
        totalEmissiveRadiance += diffuseColor.rgb * mix(.2,.23,uNight)
          + edge * mix(vec3(1.,.76,.27), vec3(.23,.42,.71), uNight)
          + uNight * moonLit * (rim * .34 + .035) * vec3(.62,.7,.86);
      `)
  }
  const bark = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  bark.customProgramCacheKey = () => 'meadow-bark'
  bark.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      vec3 trunkNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
      float sun = smoothstep(.08,.32,dot(trunkNormal, normalize(vec3(6.,12.,5.))));
      diffuseColor.rgb *= mix(vec3(.84,.91,1.),vec3(1.16,1.05,.94),sun);`)
  }
  const shapes = new Map<Species, BufferGeometry>()
  function plant(tree: Group, crown: Group, kind: Species) {
    const peach = kind === 'peach'
    const narrow = kind === 'cypress'
    crown.position.y = peach ? 2.9 : narrow ? 1.3 : 2.55
    if (!shapes.has(kind)) {
      const geo = canopy(kind, mobile)
      const colors = new Float32Array(geo.attributes.position.count * 3)
      colors.fill(Number(peach))
      geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
      shapes.set(kind, geo)
    }
    const foliage = new Mesh(shapes.get(kind), leaves)
    foliage.name = 'MeadowCanopy'
    foliage.castShadow = foliage.receiveShadow = !mobile
    crown.add(foliage)

    const limbs: CylinderGeometry[] = []
    function limb(start: Vector3, end: Vector3, base: number, tip: number) {
      const axis = end.clone().sub(start)
      const geo = new CylinderGeometry(tip, base, axis.length(), mobile ? 6 : 9)
      const middle = start.clone().lerp(end, 0.5)
      geo.rotateX(Math.PI / 2)
      geo.lookAt(axis)
      geo.translate(middle.x, middle.y, middle.z)
      const colors: number[] = []
      const light = new Color('#b6794e')
      for (let i = 0; i < geo.attributes.position.count; i++) {
        const t = Math.min(1, Math.max(0, geo.attributes.position.getY(i) / 2.3))
        new Color('#505331').lerp(light, t).toArray(colors, colors.length)
      }
      geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
      limbs.push(geo)
    }
    const fork = new Vector3(0.09, narrow ? 1.48 : 1.72, -0.07)
    limb(new Vector3(0, -0.14, 0), fork, narrow ? 0.29 : 0.4, 0.19)
    for (let i = 0; i < 5; i++) {
      const a = 1.257 * i
      const end = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(narrow ? 0.57 : 0.84)
      const world = end.clone().applyMatrix4(tree.matrix)
      end.y = (ground(world.x, world.z) - tree.position.y - 0.08) / tree.scale.y
      limb(new Vector3(0, 0.43, 0), end, 0.22, 0.05)
    }
    if (!narrow) {
      for (const [x, , z] of crowns[kind].slice(1, 4))
        limb(fork.clone().multiplyScalar(0.88), new Vector3(x, crown.position.y + 0.15, z), 0.17, 0.075)
    }
    if (peach) {
      // Forked limbs that visibly leave the trunk under the crown and reach the outer
      // blossom puffs, each splitting once into a lead branch and a short side twig.
      const base = fork.clone().multiplyScalar(0.94)
      for (const [x, y, z] of PEACH_SUB_CLUSTERS) {
        const target = new Vector3(x, crown.position.y + y - 0.12, z)
        const split = base.clone().lerp(target, 0.52)
        split.y -= 0.22
        limb(base, split, 0.13, 0.085)
        limb(split, target, 0.085, 0.035)
        const twig = split.clone().lerp(target, 0.55)
        twig.add(new Vector3(-z, 0.5, x).normalize().multiplyScalar(0.42))
        limb(split, twig, 0.06, 0.022)
      }
    }
    const trunk = new Mesh(mergeGeometries(limbs), bark)
    limbs.forEach(g => g.dispose())
    trunk.receiveShadow = trunk.castShadow = !mobile
    tree.add(trunk)
  }
  return { plant, uWind, uNight }
}
