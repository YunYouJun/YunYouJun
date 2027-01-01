import type { Group, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import {
  AdditiveBlending,
  BufferGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three'
import { cottageBounds, ground, landmarks, meadowBounds, meadowWestWall, smooth } from '../game/level'
import { group, randomSource } from './models'
import { desktopQuality } from './quality'

/** Lift above the analytic ground so coarse terrain triangles never swallow a blob. */
export const atmosphereGroundLift = 0.07

const up = new Vector3(0, 1, 0)

// Two tiles in one mask: a dappled canopy shadow and a soft contact blob.
// Painted straight into RGBA so headless builds never need a canvas.
function shadowMask() {
  const width = 128
  const height = 64
  const pixels = new Uint8Array(width * height * 4)
  const random = randomSource(1048)
  const holes = Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4 + random()
    const r = 0.22 + random() * 0.42
    return [Math.cos(a) * r, Math.sin(a) * r, 0.1 + random() * 0.12] as const
  })
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = x < 64 ? 0 : 1
      const u = ((x % 64) + 0.5) / 32 - 1
      const v = (y + 0.5) / 32 - 1
      const r = Math.hypot(u, v)
      let alpha: number
      if (tile === 0) {
        const wobble = 0.08 * Math.sin(Math.atan2(v, u) * 5 + 0.7)
        alpha = 1 - smooth((r - 0.42 - wobble) / 0.5)
        for (const [hx, hz, hr] of holes)
          alpha *= 1 - 0.7 * (1 - smooth((Math.hypot(u - hx, v - hz) - hr * 0.35) / hr))
      }
      else {
        alpha = (1 - smooth((r - 0.5) / 0.46)) * 0.92
      }
      pixels.set([255, 255, 255, Math.round(255 * Math.max(0, alpha))], (y * width + x) * 4)
    }
  }
  const texture = new DataTexture(pixels, width, height)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

interface Blob {
  x: number
  z: number
  rx: number
  rz: number
  yaw: number
  tile: 0 | 1
}

// One merged sheet of ground-hugging quads, each draped over the meadow.
function drape(blobs: Blob[], divisions: number) {
  const positions: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  for (const blob of blobs) {
    const c = Math.cos(blob.yaw)
    const s = Math.sin(blob.yaw)
    const first = positions.length / 3
    for (let j = 0; j <= divisions; j++) {
      for (let i = 0; i <= divisions; i++) {
        const lu = (i / divisions) * 2 - 1
        const lv = (j / divisions) * 2 - 1
        const x = blob.x + lu * blob.rx * c + lv * blob.rz * s
        const z = blob.z - lu * blob.rx * s + lv * blob.rz * c
        positions.push(x, ground(x, z) + atmosphereGroundLift, z)
        uv.push(blob.tile * 0.5 + 0.004 + (i / divisions) * 0.492, 0.004 + (j / divisions) * 0.992)
      }
    }
    const row = divisions + 1
    for (let j = 0; j < divisions; j++) {
      for (let i = 0; i < divisions; i++) {
        const a = first + j * row + i
        indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function overlay(map: Texture, color: string, additive = false) {
  const material = new MeshBasicMaterial({
    map,
    color,
    transparent: true,
    depthWrite: false,
    opacity: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  if (additive)
    material.blending = AdditiveBlending
  material.addEventListener('dispose', () => map.dispose())
  return material
}

const hashGlsl = `float atmoHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`

// Sunlit pollen drifting with the breeze; the same motes kindle into
// round, soft fireflies after dusk. Each quad is billboarded in view space.
function moteMaterial() {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uFade: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime, uNight, uFade;
      varying vec2 vUv;
      varying float vAlpha;
      varying float vSeed;
      ${hashGlsl}
      void main() {
        vec3 base = instanceMatrix[3].xyz;
        float size = length(instanceMatrix[0].xyz);
        float seed = atmoHash(base.xz);
        float travel = fract(seed + uTime * (0.03 + 0.03 * seed));
        vec3 p = base;
        p.xz += vec2(0.68, 0.49) * (travel - 0.5) * 5.2;
        p.y += 0.22 * sin(uTime * (0.6 + seed) + seed * 40.0) + 0.3 * sin(travel * 6.2831);
        p.xz += uNight * 0.55 * vec2(sin(uTime * 0.7 + seed * 20.0), cos(uTime * 0.55 + seed * 13.0));
        p.y -= uNight * 0.35 * (1.0 - seed);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float life = smoothstep(0.0, 0.15, travel) * (1.0 - smoothstep(0.82, 1.0, travel));
        float blink = 0.3 + 0.7 * smoothstep(-0.3, 0.9, sin(uTime * (1.2 + seed * 1.6) + seed * 50.0));
        // Keep every mote a few pixels wide, however close it drifts to the lens.
        float dist = max(0.001, -mv.z);
        float pixel = dist / (projectionMatrix[1][1] * 360.0);
        mv.xy += position.xy * clamp(size * mix(1.0, 1.75, uNight), pixel * 5.0, pixel * mix(9.0, 13.0, uNight));
        vAlpha = life * mix(1.0, blink, uNight) * uFade
          * smoothstep(3.0, 5.0, dist) * (1.0 - smoothstep(26.0, 44.0, dist));
        vUv = uv;
        vSeed = seed;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying vec2 vUv;
      varying float vAlpha;
      varying float vSeed;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 1.0, r);
        core *= core;
        vec3 pollen = mix(vec3(1.0, 0.93, 0.7), vec3(1.0, 0.84, 0.52), vSeed);
        vec3 firefly = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.8, 0.36), vSeed);
        float alpha = core * vAlpha * mix(0.5, 0.95, uNight);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(mix(pollen, firefly, uNight) * (1.0 + 0.35 * uNight * core), alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}

// Gossamer BOTW-style wind: thin tapered streaks that race along a ridge,
// curl once into a loop and dissolve. Never additive, never near the lens.
function ribbonMaterial() {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uFade: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `
      uniform float uTime, uNight, uFade;
      varying float vAlpha;
      varying float vW;
      ${hashGlsl}
      void main() {
        vec3 base = instanceMatrix[3].xyz;
        float len = length(instanceMatrix[0].xyz);
        float width = length(instanceMatrix[1].xyz);
        vec2 dir = normalize(instanceMatrix[0].xz);
        vec2 side = vec2(-dir.y, dir.x);
        float seed = atmoHash(base.xz);
        float s = position.x + 0.5;
        float phase = s * 6.9 + uTime * 0.8 + seed * 9.0;
        float ang = smoothstep(0.38, 0.66, s) * 6.2831;
        float loopR = 0.42 + 0.22 * seed;
        vec3 p = base;
        p.xz += dir * ((s - 0.5) * len - sin(ang) * loopR) + side * (0.34 * sin(phase) + 0.18 * sin(ang));
        p.y += 0.2 * sin(phase * 0.7 + 1.3) + (1.0 - cos(ang)) * loopR;
        float twist = s * 3.1 + uTime * 0.45 + seed * 4.0;
        vec3 across = normalize(vec3(side.x * sin(twist), 1.0, side.y * sin(twist)));
        float taper = pow(max(0.0, sin(s * 3.14159)), 0.7);
        p += across * position.y * width * taper;
        float head = fract(uTime * (0.07 + 0.035 * seed) + seed) * 1.7 - 0.2;
        float streak = smoothstep(head - 0.55, head - 0.08, s) * (1.0 - smoothstep(head - 0.02, head + 0.05, s));
        float eye = distance(p, cameraPosition);
        vAlpha = streak * taper * uFade * smoothstep(3.0, 6.0, eye) * (1.0 - smoothstep(38.0, 60.0, eye));
        vW = position.y;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying float vAlpha;
      varying float vW;
      void main() {
        float edge = 1.0 - smoothstep(0.12, 0.5, abs(vW));
        float alpha = vAlpha * edge * mix(0.32, 0.26, uNight);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(mix(vec3(1.0, 0.96, 0.86), vec3(0.6, 0.72, 0.95), uNight), alpha);
        #include <colorspace_fragment>
      }
    `,
  })
}

function inMeadow(x: number, z: number, margin: number) {
  return x > meadowWestWall(z) + 1.2 + margin && x < meadowBounds.east - margin
    && z > meadowBounds.north + margin && z < meadowBounds.south - margin
}

export function makeMeadowAtmosphere(m: Models, parent: Group, quality: QualityProfile = desktopQuality) {
  const mobile = quality.mobile
  const root = group(parent)
  root.name = 'MeadowAtmosphere'
  const mask = shadowMask()
  const sun = new Vector3(6, 12, 5).normalize()

  // Canopy, tent and cottage contact shadows, gathered from what MeadowDecor planted.
  const blobs: Blob[] = []
  const decor = parent.getObjectByName('MeadowDecor')
  decor?.traverse((node) => {
    if (node.name !== 'MeadowCanopy' || !(node instanceof Mesh))
      return
    const tree = node.parent?.parent
    if (!tree)
      return
    node.geometry.computeBoundingBox()
    const box = node.geometry.boundingBox!
    const spread = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * 0.5 * tree.scale.x
    const lift = (node.parent!.position.y + box.max.y * 0.5) * tree.scale.y
    const radius = spread * 0.92
    // Offset a little down-sun so the blob reads as cast, yet stays in contact with the trunk.
    const x = tree.position.x - sun.x / sun.y * lift * 0.32
    const z = tree.position.z - sun.z / sun.y * lift * 0.32
    blobs.push({ x, z, rx: radius, rz: radius * 0.9, yaw: tree.rotation.y, tile: 0 })
    blobs.push({ x: tree.position.x, z: tree.position.z, rx: 0.9 * tree.scale.x, rz: 0.9 * tree.scale.x, yaw: 0, tile: 1 })
  })
  const camp = decor?.getObjectByName('MeadowCamp')
  if (camp) {
    const tent = new Vector3(-0.65, 0, -0.45).applyAxisAngle(up, camp.rotation.y).add(camp.position)
    blobs.push({ x: tent.x, z: tent.z, rx: 1.45, rz: 1.5, yaw: camp.rotation.y + 0.35, tile: 1 })
  }
  const lighthouse = decor?.getObjectByName('MeadowLighthouse')
  if (lighthouse)
    blobs.push({ x: lighthouse.position.x, z: lighthouse.position.z, rx: 1.45, rz: 1.45, yaw: 0, tile: 1 })
  const home = landmarks[0]
  blobs.push({ x: home.x, z: home.z, rx: cottageBounds.halfWidth * 1.12, rz: cottageBounds.halfDepth * 1.18, yaw: cottageBounds.yaw, tile: 1 })

  const shadeMaterial = overlay(mask, '#15322f')
  const shade = new Mesh(drape(blobs, mobile ? 5 : 9), shadeMaterial)
  shade.name = 'CanopyShadows'
  shade.renderOrder = 1
  shade.castShadow = shade.receiveShadow = false
  shade.userData.keepColor = true
  root.add(shade)

  // 05 · 自己的小家: a hooked paper lantern at the gate post and a potted herb
  // on the far rail, framing the stepping stones into the yard.
  const terrace = group(root)
  terrace.name = 'MeadowTerrace'
  const gate = { x: 66.42, z: 9.7 }
  const hook = group(terrace, gate.x, ground(gate.x, gate.z) - 0.04, gate.z)
  hook.rotation.y = -1.2
  m.beam(hook, '#3b3f4a', [0, 0, 0], [0, 1.42, 0], 0.028)
  m.beam(hook, '#3b3f4a', [0, 1.4, 0], [0.34, 1.4, 0], 0.018)
  m.beam(hook, '#c69a4b', [0.33, 1.4, 0], [0.33, 1.27, 0], 0.008)
  m.ball(hook, '#7c5238', [0, 0.04, 0], [0.09, 0.05, 0.09])
  m.mesh(hook, new CylinderGeometry(0.06, 0.1, 0.04, 8), '#8c5d3b', [0.33, 1.28, 0]).userData.ownedGeo = true
  m.mesh(hook, new CylinderGeometry(0.1, 0.07, 0.03, 8), '#8c5d3b', [0.33, 1.05, 0]).userData.ownedGeo = true
  m.batch(hook)
  const lanternMat = new MeshBasicMaterial({ color: '#ffd68a', transparent: true, opacity: 0.4 })
  const lantern = m.mesh(group(hook), new CylinderGeometry(0.085, 0.1, 0.2, mobile ? 8 : 12), lanternMat, [0.33, 1.16, 0])
  lantern.userData.keepColor = true
  lantern.castShadow = false

  const potSpot = { x: 66.62, z: 14.35 }
  const pot = group(terrace, potSpot.x, ground(potSpot.x, potSpot.z) - 0.02, potSpot.z)
  m.mesh(pot, new CylinderGeometry(0.17, 0.12, 0.24, 10), '#c86a42', [0, 0.12, 0]).userData.ownedGeo = true
  m.mesh(pot, new CylinderGeometry(0.19, 0.18, 0.05, 10), '#d98456', [0, 0.235, 0]).userData.ownedGeo = true
  const herbs = randomSource(505)
  for (let i = 0; i < (mobile ? 5 : 9); i++) {
    const a = i * 2.4
    const r = 0.03 + herbs() * 0.08
    m.ball(pot, i % 4 === 3 ? '#9b86c9' : ['#4f7f45', '#6a9b4f', '#5d8a3e'][i % 3], [Math.cos(a) * r, 0.3 + herbs() * 0.1, Math.sin(a) * r], [0.055, 0.075 + herbs() * 0.04, 0.055])
  }
  m.batch(pot)
  if (mobile) {
    terrace.traverse((node) => {
      if (node instanceof Mesh)
        node.castShadow = false
    })
  }

  // Warm pool of lantern light on the path stones after dusk.
  const glowMaterial = overlay(mask, '#ffb45c', true)
  const glowSpot = new Vector3(0.33, 0, 0).applyAxisAngle(up, hook.rotation.y).add(hook.position)
  const glow = new Mesh(drape([{ x: glowSpot.x, z: glowSpot.z, rx: 1.5, rz: 1.25, yaw: 0.4, tile: 1 }], mobile ? 4 : 6), glowMaterial)
  glow.name = 'TerraceGlow'
  glow.renderOrder = 2
  glow.castShadow = glow.receiveShadow = false
  glow.userData.keepColor = true
  root.add(glow)

  const quad = new PlaneGeometry(1, 1)
  const transform = new Matrix4()
  const spin = new Quaternion()
  const scale = new Vector3()
  const position = new Vector3()

  // Pollen favours the first valley walk and the sunny southern slope.
  const random = randomSource(1997)
  const moteCount = mobile ? 72 : 200
  const motes = new InstancedMesh(quad, moteMaterial(), moteCount)
  motes.name = 'PollenMotes'
  for (let i = 0; i < moteCount; i++) {
    let x = 0
    let z = 0
    do {
      const close = i < moteCount * 0.6
      x = 49 + random() * (close ? 28 : 52)
      z = (random() - 0.5) * (close ? 40 : 68)
    } while (!inMeadow(x, z, 3.4))
    const size = 0.07 + random() * 0.05
    position.set(x, ground(x, z) + 0.45 + random() * 1.7, z)
    motes.setMatrixAt(i, transform.compose(position, spin.identity(), scale.setScalar(size)))
  }

  // Ribbons ride the breeze (.68, .49) along the ridges around the valley.
  const ribbonSpots = [
    [58, -13, 9],
    [64, 19, 8],
    [76, -20, 11],
    [82, 6, 10],
    [70, -4, 7],
    [90, -12, 10],
    [56, 8, 7],
    [86, 22, 9],
    [95, -26, 9],
  ] as const
  const ribbonCount = mobile ? 4 : ribbonSpots.length
  const ribbons = new InstancedMesh(new PlaneGeometry(1, 1, mobile ? 20 : 36, 1), ribbonMaterial(), ribbonCount)
  ribbons.name = 'WindRibbons'
  const heading = Math.atan2(-0.49, 0.68)
  for (let i = 0; i < ribbonCount; i++) {
    const [x, z, length] = ribbonSpots[i]
    spin.setFromAxisAngle(up, heading + (random() - 0.5) * 0.5)
    position.set(x, ground(x, z) + 1.5 + random() * 0.9, z)
    ribbons.setMatrixAt(i, transform.compose(position, spin, scale.set(length, 0.075 + random() * 0.03, 1)))
  }

  for (const mesh of [motes, ribbons]) {
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = false
    mesh.userData.keepColor = true
    mesh.renderOrder = 4
    root.add(mesh)
  }
  const moteUniforms = motes.material.uniforms
  const ribbonUniforms = ribbons.material.uniforms

  let nightBlend = 0
  let lastT = 0
  return (t: number, game: Journey, reveal: number, reduced: boolean) => {
    const nightTarget = Number(game.nightMode)
    if (reduced || game.time === 0 || t < lastT) {
      nightBlend = nightTarget
      lastT = t
    }
    else {
      const dt = Math.min(0.1, t - lastT)
      lastT = t
      nightBlend += (nightTarget - nightBlend) * Math.min(1, dt * 2.8)
    }
    const clock = reduced ? 0 : t
    const fade = smooth((reveal - 0.2) / 0.8)
    for (const uniforms of [moteUniforms, ribbonUniforms]) {
      uniforms.uTime.value = clock
      uniforms.uNight.value = nightBlend
      uniforms.uFade.value = fade
    }
    motes.visible = ribbons.visible = fade > 0.001
    shadeMaterial.opacity = 0.3 - 0.16 * nightBlend
    const flicker = reduced ? 0 : 0.04 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 7.3)
    lanternMat.opacity = 0.4 + 0.55 * nightBlend + flicker * nightBlend
    glowMaterial.opacity = nightBlend * (0.34 + flicker)
    glow.visible = glowMaterial.opacity > 0.005
  }
}
