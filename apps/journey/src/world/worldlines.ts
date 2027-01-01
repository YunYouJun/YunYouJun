import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import {
  meadowBounds,
  meadowSurfaceAt,
  meadowWestWall,
  smooth,
  worldlineBranches,
  worldlineEmblems,
  worldlineNodes,
} from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { group, randomSource } from './models'
import { desktopQuality } from './quality'

/**
 * Float worldline branches above grass blades (0.14-0.41m) in the meadow
 * and gently above the sunken western flanks (-2.74m) beside the 2D trail.
 */
function worldlineY(x: number, z: number) {
  const groundY = meadowSurfaceAt(x, z)
  const meadowElev = Math.max(groundY + 0.42, 0.28)
  if (x >= 46)
    return meadowElev
  const flankElev = 0.38 + 0.28 * smooth((46 - x) / 20)
  const blend = smooth((46 - x) / 8)
  return meadowElev * (1 - blend) + flankElev * blend
}

function buildRibbonGeometry(
  points: readonly (readonly [number, number])[],
  width: number,
  heightFn: (x: number, z: number, u: number) => number,
  subdivisions = 48,
) {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const samples = curve.getPoints(subdivisions)
  const positions = new Float32Array((subdivisions + 1) * 2 * 3)
  const uvs = new Float32Array((subdivisions + 1) * 2 * 2)
  const indices: number[] = []
  const half = width / 2

  for (let i = 0; i <= subdivisions; i++) {
    const p = samples[i]
    const prev = samples[Math.max(0, i - 1)]
    const next = samples[Math.min(subdivisions, i + 1)]
    const tx = next.x - prev.x
    const tz = next.z - prev.z
    const len = Math.max(1e-5, Math.hypot(tx, tz))
    const nx = -tz / len
    const nz = tx / len
    const u = i / subdivisions

    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1
      const wx = p.x + nx * half * sign
      const wz = p.z + nz * half * sign
      const wy = heightFn(wx, wz, u)
      const vi = i * 2 + side
      positions[vi * 3] = wx
      positions[vi * 3 + 1] = wy
      positions[vi * 3 + 2] = wz
      uvs[vi * 2] = u
      uvs[vi * 2 + 1] = side
    }

    if (i < subdivisions) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, b, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function buildCurtainGeometry(
  points: readonly (readonly [number, number])[],
  height: number,
  baseLift = 0.05,
  subdivisions = 64,
) {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const samples = curve.getPoints(subdivisions)
  const positions = new Float32Array((subdivisions + 1) * 2 * 3)
  const uvs = new Float32Array((subdivisions + 1) * 2 * 2)
  const indices: number[] = []

  for (let i = 0; i <= subdivisions; i++) {
    const p = samples[i]
    const u = i / subdivisions
    const baseY = meadowSurfaceAt(p.x, p.z) + baseLift

    for (let row = 0; row < 2; row++) {
      const vi = i * 2 + row
      positions[vi * 3] = p.x
      positions[vi * 3 + 1] = baseY + row * height
      positions[vi * 3 + 2] = p.z
      uvs[vi * 2] = u
      uvs[vi * 2 + 1] = row
    }

    if (i < subdivisions) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, b, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function branchElevation(x: number, z: number, u: number, baseLift: number, liftEnd: number) {
  return worldlineY(x, z) + baseLift + liftEnd * smooth(u * 1.15)
}

function resolveBranchBaseLift(
  startPt: readonly [number, number],
  placed: readonly { curve: CatmullRomCurve3, baseLift: number, liftEnd: number }[],
) {
  const sx = startPt[0]
  const sz = startPt[1]
  for (const parent of placed) {
    const samples = 48
    let bestD = Infinity
    let bestU = 0
    for (let s = 0; s <= samples; s++) {
      const u = s / samples
      const p = parent.curve.getPoint(u)
      const d = Math.hypot(p.x - sx, p.z - sz)
      if (d < bestD) {
        bestD = d
        bestU = u
      }
    }
    if (bestD < 0.15)
      return parent.baseLift + parent.liftEnd * smooth(bestU * 1.15)
  }
  return 0
}

function makeBranchMaterial(baseAlpha: number, tier: 1 | 2 | 3) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uMeadowTime: { value: 0 },
        uReveal: { value: 0 },
        uGrow: { value: 1 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uReduced: { value: 0 },
        uBaseAlpha: { value: baseAlpha },
        uTier: { value: tier },
        uColorCyan: { value: new Color('#4eb8ff') },
        uColorGold: { value: new Color('#ffd966') },
        uColorTip: { value: new Color('#fff9df') },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec2 aBranchMeta;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec2 vBranchMeta;
      void main() {
        vUv = uv;
        vBranchMeta = aBranchMeta;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uMeadowTime;
      uniform float uReveal;
      uniform float uGrow;
      uniform vec3 uPlayer;
      uniform float uPressure;
      uniform float uReduced;
      uniform float uBaseAlpha;
      uniform float uTier;
      uniform vec3 uColorCyan;
      uniform vec3 uColorGold;
      uniform vec3 uColorTip;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec2 vBranchMeta;
      void main() {
        float across = abs(vUv.y - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.24, across);
        float railDist = abs(across - 0.72);
        float rails = 1.0 - smoothstep(0.0, 0.16, railDist);
        float halo = 1.0 - smoothstep(0.18, 1.0, across);

        float motion = 1.0 - step(0.5, uReduced);
        float u = vUv.x;

        float growWindow = uTier < 1.5 ? 1.8 : (uTier < 2.5 ? 2.1 : 2.4);
        float unfold = smoothstep(0.0, 1.0, clamp((uMeadowTime - vBranchMeta.x * 2.6 + 0.12) / growWindow, 0.0, 1.0));
        float cycle = uTier < 1.5 ? 1.0 : (0.87 + 0.13 * sin(uTime * (0.48 + uTier * 0.08) + vBranchMeta.y));
        float branchGrow = uReduced > 0.5 ? 1.0 : min(1.0, unfold * cycle);

        // Drawn road body up to branchGrow, plus dotted blueprint preview extending ahead.
        float drawn = 1.0 - smoothstep(branchGrow - 0.04, branchGrow + 0.01, u);
        float aheadMask = smoothstep(branchGrow - 0.01, branchGrow + 0.02, u) * (1.0 - smoothstep(branchGrow + 0.06, branchGrow + 0.18, u));
        float previewDash = smoothstep(0.35, 0.55, fract(u * 26.0 - uTime * 0.45 * motion));
        float preview = aheadMask * previewDash * (1.0 - step(0.995, branchGrow)) * 0.65;

        // Bright comet flare traveling at the active tip while extending.
        float tipDist = (u - branchGrow) * 18.0;
        float comet = exp(-(tipDist * tipDist)) * (1.0 - smoothstep(0.97, 1.0, branchGrow)) * (1.0 - step(0.5, uReduced));

        // Outward-streaming energy packets along the rails.
        float speed = uTier < 1.5 ? 0.24 : 0.18;
        float stream = fract(u * (uTier < 1.5 ? 10.0 : 14.0) - uTime * speed * motion);
        float chevron = smoothstep(0.55, 0.92, stream) * (1.0 - smoothstep(0.92, 1.0, stream));
        float packet = mix(0.88, 0.75 + 0.75 * chevron, motion);

        float startFade = smoothstep(0.0, 0.03, u);
        float endFade = 1.0 - smoothstep(0.88, 1.0, u);
        float near = 1.0 - smoothstep(3.0, 22.0, distance(vWorldPos.xz, uPlayer.xz));
        float glow = clamp(near * (0.45 + 0.55 * uPressure) + u * 0.25, 0.0, 1.0);

        float crossShape = core * 0.85 + rails * 0.78 + halo * 0.42;
        vec3 baseColor = mix(uColorCyan, uColorGold, clamp(glow * 0.85 + rails * 0.25, 0.0, 1.0));
        vec3 color = mix(baseColor, uColorTip, clamp(core * 0.45 + comet * 0.95 + preview * 0.4, 0.0, 1.0));
        float bodyAlpha = (drawn * packet + preview + comet * 1.1) * startFade * endFade * crossShape;
        float alpha = clamp(bodyAlpha * (uBaseAlpha + glow * 0.28) * uReveal, 0.0, 0.95);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeRibbonMaterial(isArc: boolean, baseAlpha: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uReduced: { value: 0 },
        uBaseAlpha: { value: baseAlpha },
        uArc: { value: Number(isArc) },
        uNight: { value: 0 },
        uColorInk: { value: new Color('#72caff') },
        uColorGold: { value: new Color('#ffe382') },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uReveal;
      uniform vec3 uPlayer;
      uniform float uPressure;
      uniform float uReduced;
      uniform float uBaseAlpha;
      uniform float uArc;
      uniform float uNight;
      uniform vec3 uColorInk;
      uniform vec3 uColorGold;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float across = abs(vUv.y - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.34, across);
        float halo = 1.0 - smoothstep(0.28, 1.0, across);
        float ends = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float motion = 1.0 - step(0.5, uReduced);
        // Arc UVs run from z=0 outward, so positive drift flows inward toward the 2D trail.
        float drift = uArc > 0.5 ? uTime * 0.36 * motion : -uTime * 0.22 * motion;
        float dash = 0.72 + 0.28 * smoothstep(0.18, 0.48, fract(vUv.x * (uArc > 0.5 ? 22.0 : 14.0) + drift));
        float pulsePos = uArc > 0.5 ? fract(1.0 - uTime * 0.2 * motion) : fract(uTime * 0.16 * motion + 0.15);
        float pulseDist = (vUv.x - pulsePos) * 7.0;
        float pulse = mix(1.0, 0.85 + 0.65 * exp(-(pulseDist * pulseDist)), motion);
        float near = 1.0 - smoothstep(2.0, 16.0, distance(vWorldPos.xz, uPlayer.xz));
        float glow = clamp(near * (0.55 + 0.45 * uPressure) + uArc * uPressure * 0.45, 0.0, 1.0);
        vec3 baseColor = mix(uColorInk, uColorGold, glow);
        vec3 color = mix(baseColor, vec3(1.0, 0.98, 0.88), core * 0.55);
        float alpha = (core * 0.75 + halo * 0.55) * ends * dash * pulse * (uBaseAlpha + glow * (uArc > 0.5 ? 0.36 : 0.26)) * uReveal;
        alpha = clamp(alpha, 0.0, 0.92);
        if (uArc > 0.5) {
          // Gossamer flank thread: thin tapered silk (warm white by day, pale silver-blue
          // at night), capped at 0.35 alpha and dissolved near the camera so it never
          // fills the screen corners at meadow entry.
          float taper = mix(0.3, 1.0, smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x)));
          float thread = 1.0 - smoothstep(0.0, taper, across);
          float camFade = smoothstep(3.0, 6.5, distance(cameraPosition, vWorldPos));
          vec3 silk = mix(vec3(1.0, 0.95, 0.86), vec3(0.76, 0.84, 0.96), uNight);
          color = mix(silk, uColorGold, glow * 0.3);
          alpha = clamp(thread * thread * ends * dash * pulse * (uBaseAlpha + glow * 0.08) * uReveal, 0.0, 0.35) * camFade;
        }
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeCurtainMaterial(isHorizon: boolean) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uReduced: { value: 0 },
        uBaseAlpha: { value: isHorizon ? 0.04 : 0.14 },
        uHorizon: { value: Number(isHorizon) },
        uColorCool: { value: new Color(isHorizon ? '#e6f3ff' : '#8fd0ff') },
        uColorWarm: { value: new Color(isHorizon ? '#fff0c4' : '#ffe382') },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uReveal;
      uniform vec3 uPlayer;
      uniform float uPressure;
      uniform float uReduced;
      uniform float uBaseAlpha;
      uniform float uHorizon;
      uniform vec3 uColorCool;
      uniform vec3 uColorWarm;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float d = distance(vWorldPos.xz, uPlayer.xz);
        float prox = 1.0 - smoothstep(1.5, 14.0, d);
        float rise = smoothstep(0.0, 0.08, vUv.y);
        float fall = 1.0 - smoothstep(0.45, 1.0, vUv.y);
        float baseBand = smoothstep(0.03, 0.1, vUv.y) * (1.0 - smoothstep(0.12, 0.24, vUv.y));
        float wave = uHorizon > 0.5
          ? 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 0.45 * motion + vUv.y * 4.0)
          : 0.5 + 0.5 * sin(vUv.x * 26.0 + uTime * 0.7 * motion);
        float strata = smoothstep(0.68, 0.96, fract(vUv.y * (uHorizon > 0.5 ? 3.0 : 4.0) + wave * 0.08));
        float ripple = mix(0.0, (0.5 + 0.5 * sin(d * 2.8 - uTime * 3.2)) * prox, motion);
        float ends = smoothstep(0.0, 0.03, vUv.x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
        float shimmer = baseBand * 0.8 + strata * (uHorizon > 0.5 ? 0.32 : 0.45) + ripple * 0.38;
        float glow = clamp(prox * (0.72 + 0.28 * uPressure), 0.0, 1.0);
        float camToFrag = distance(cameraPosition, vWorldPos);
        float camToPlayer = distance(cameraPosition, uPlayer);
        float frontFade = 1.0 - 0.75 * (1.0 - smoothstep(camToPlayer - 2.2, camToPlayer - 0.3, camToFrag));
        frontFade *= smoothstep(1.5, 4.0, camToFrag);
        vec3 color = mix(uColorCool, uColorWarm, glow * 0.85 + baseBand * 0.2);
        float alpha = rise * fall * ends * (uBaseAlpha + glow * (uHorizon > 0.5 ? 0.44 : 0.54) + shimmer * (0.1 + glow * 0.28)) * frontFade * uReveal;
        alpha = clamp(alpha, 0.0, 0.72);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeAccentMaterial(baseAlpha: number, tint = '#ffe382', gossamer = false, spin = false) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uReduced: { value: 0 },
        uBaseAlpha: { value: baseAlpha },
        uGossamer: { value: Number(gossamer) },
        uNight: { value: 0 },
        uColorInk: { value: new Color('#8fd0ff') },
        uColorGold: { value: new Color(tint) },
      },
    ]),
    vertexShader: spin
      ? `
      #include <fog_pars_vertex>
      attribute vec3 aPivot;
      attribute vec3 aSpin;
      uniform float uTime;
      uniform float uReduced;
      varying vec3 vWorldPos;
      void main() {
        vec3 local = position - aPivot;
        float angle = uReduced > 0.5 ? aSpin.z : (uTime * aSpin.x + aSpin.y);
        float c = cos(angle);
        float s = sin(angle);
        vec3 spun = vec3(local.x * c + local.z * s, local.y, -local.x * s + local.z * c) + aPivot;
        vec4 worldPos = modelMatrix * vec4(spun, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `
      : `
      #include <fog_pars_vertex>
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uReveal;
      uniform vec3 uPlayer;
      uniform float uPressure;
      uniform float uReduced;
      uniform float uBaseAlpha;
      uniform float uGossamer;
      uniform float uNight;
      uniform vec3 uColorInk;
      uniform vec3 uColorGold;
      varying vec3 vWorldPos;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float breathe = 0.88 + 0.12 * sin(uTime * 1.6 * motion);
        float near = 1.0 - smoothstep(3.0, 20.0, distance(vWorldPos.xz, uPlayer.xz));
        float glow = clamp(near * (0.5 + 0.5 * uPressure), 0.0, 1.0);
        vec3 color = mix(uColorInk, uColorGold, glow);
        float alpha = clamp((uBaseAlpha + glow * 0.34) * breathe * uReveal, 0.0, 0.92);
        if (uGossamer > 0.5) {
          // Gossamer waypoint gate: silk tint, low alpha, dissolved near the camera.
          vec3 silk = mix(vec3(1.0, 0.95, 0.86), vec3(0.76, 0.84, 0.96), uNight);
          color = mix(silk, uColorGold, glow * 0.3);
          float camFade = smoothstep(3.0, 6.5, distance(cameraPosition, vWorldPos));
          alpha = clamp((uBaseAlpha + glow * 0.08) * breathe * uReveal, 0.0, 0.35) * camFade;
        }
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeMoteMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uReduced: { value: 0 },
        uColorCyan: { value: new Color('#8fd8ff') },
        uColorGold: { value: new Color('#fff0a6') },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uReduced;
      varying vec3 vWorldPos;
      varying float vPhase;
      varying vec2 vMoteUv;
      varying float vMoteNear;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        vPhase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;
        vec4 worldPos = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        worldPos.y += sin(uTime * 1.2 + vPhase) * 0.55 * motion;
        worldPos.x -= fract(uTime * 0.08 * motion + fract(vPhase)) * 1.8 * motion;
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        // Round soft billboard, clamped to a few pixels and faded near the lens.
        float dist = max(0.001, -mvPosition.z);
        float pixel = dist / (projectionMatrix[1][1] * 360.0);
        float size = clamp(0.32 * length(instanceMatrix[0].xyz), pixel * 5.0, pixel * 12.0);
        mvPosition.xy += position.xy * size;
        vMoteUv = uv;
        vMoteNear = smoothstep(3.0, 5.0, dist);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uReveal;
      uniform vec3 uPlayer;
      uniform float uPressure;
      uniform float uReduced;
      uniform vec3 uColorCyan;
      uniform vec3 uColorGold;
      varying vec3 vWorldPos;
      varying float vPhase;
      varying vec2 vMoteUv;
      varying float vMoteNear;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 * motion + vPhase * 3.1);
        float near = 1.0 - smoothstep(4.0, 28.0, distance(vWorldPos.xz, uPlayer.xz));
        vec3 color = mix(uColorCyan, uColorGold, clamp(0.45 + 0.55 * twinkle * near, 0.0, 1.0));
        float soft = 1.0 - smoothstep(0.0, 1.0, length(vMoteUv - 0.5) * 2.0);
        float alpha = clamp((0.52 + 0.35 * near + 0.2 * uPressure) * twinkle * uReveal, 0.0, 0.94) * soft * soft * vMoteNear;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function buildWingGeometry() {
  /* eslint-disable antfu/consistent-list-newline -- Keep vertex triples readable. */
  const vertices = new Float32Array([
    0, 0, -0.58,
    0.72, 0.08, 0.34,
    0.04, 0.18, 0.16,
    0, 0, -0.58,
    -0.04, 0.18, 0.16,
    -0.72, 0.08, 0.34,
  ])
  /* eslint-enable antfu/consistent-list-newline */
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

function buildChevronGeometry() {
  /* eslint-disable antfu/consistent-list-newline -- Keep vertex triples readable. */
  const vertices = new Float32Array([
    0, 0.02, -0.34,
    0.34, 0.02, 0,
    0, 0.02, 0.34,
    0, 0.02, -0.34,
    0, 0.02, 0.34,
    -0.34, 0.02, 0,
  ])
  /* eslint-enable antfu/consistent-list-newline */
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

function sampleArc(sign: -1 | 1, maxAbsZ = 38.5) {
  const points: [number, number][] = []
  const count = 20
  for (let i = 0; i <= count; i++) {
    const z = sign * (2.35 + ((maxAbsZ - 2.35) * i) / count)
    points.push([meadowWestWall(z), z])
  }
  return points
}

export function makeWorldlines(_m: Models, root: Group, quality: QualityProfile = desktopQuality) {
  const layer = group(root)
  layer.name = 'Worldlines'
  layer.userData.keepColor = true
  layer.visible = false

  const arcMat = makeRibbonMaterial(true, 0.3)
  const contrailMat = makeRibbonMaterial(false, 0.46)
  const westCurtainMat = makeCurtainMaterial(false)
  const horizonCurtainMat = makeCurtainMaterial(true)
  const accentMat = makeAccentMaterial(0.72, '#ffe382')
  const gateMat = makeAccentMaterial(0.28, '#ffe382', true, true)
  const haloMat = makeAccentMaterial(0.24, '#72caff', true, true)
  const stemMat = makeAccentMaterial(0.22, '#9ad6ff', true)
  const moteMat = makeMoteMaterial()
  const sharedMaterials = [arcMat, contrailMat, westCurtainMat, horizonCurtainMat, accentMat, gateMat, haloMat, stemMat, moteMat]
  let nightBlend = 0
  let lastTime: number | undefined

  // 3-tier, 16-branch soaring world tree merged per tier (3 draw calls total).
  const branches: { mat: ShaderMaterial, tier: 1 | 2 | 3, delay: number, phase: number }[] = []
  const placed: { id: 'pilot' | 'choice', curve: CatmullRomCurve3, baseLift: number, liftEnd: number }[] = []
  const tierGroups = new Map<1 | 2 | 3, { holder: Group, mat: ShaderMaterial, delay: number, phase: number }>()
  for (const tier of [1, 2, 3] as const) {
    const baseAlpha = tier === 1 ? 0.78 : tier === 2 ? 0.64 : 0.52
    const mat = makeBranchMaterial(baseAlpha, tier)
    const holder = group(layer)
    tierGroups.set(tier, { holder, mat, delay: -1, phase: 0 })
    branches.push({ mat, tier, delay: 0, phase: 0 })
  }
  for (let i = 0; i < worldlineBranches.length; i++) {
    const branch = worldlineBranches[i]
    const curve = new CatmullRomCurve3(branch.points.map(([x, z]) => new Vector3(x, 0, z)))
    const baseLift = resolveBranchBaseLift(branch.points[0], placed)
    const entry = tierGroups.get(branch.tier)!
    if (entry.delay < 0) {
      entry.delay = branch.delay
      entry.phase = i * 1.37
      const record = branches[branch.tier - 1]
      record.delay = branch.delay
      record.phase = i * 1.37
    }
    const geo = buildRibbonGeometry(
      branch.points,
      branch.width,
      (x, z, u) => branchElevation(x, z, u, baseLift, branch.liftEnd),
      branch.tier === 1 ? 60 : branch.tier === 2 ? 44 : 32,
    )
    const vertexCount = geo.attributes.position.count
    const meta = new Float32Array(vertexCount * 2)
    for (let v = 0; v < vertexCount; v++) {
      meta[v * 2] = branch.delay
      meta[v * 2 + 1] = i * 1.37
    }
    geo.setAttribute('aBranchMeta', new Float32BufferAttribute(meta, 2))
    const mesh = new Mesh(geo, entry.mat)
    mesh.renderOrder = 2
    mesh.userData.ownedGeo = true
    entry.holder.add(mesh)
    placed.push({ id: branch.id, curve, baseLift, liftEnd: branch.liftEnd })
  }
  for (const { holder, mat } of tierGroups.values()) {
    mergeStaticMeshesByMaterial(holder)
    const merged = holder.children[0]
    if (merged instanceof Mesh) {
      merged.removeFromParent()
      merged.renderOrder = 2
      layer.add(merged)
    }
    holder.removeFromParent()
    mat.uniforms.uGrow.value = 1
  }

  // Drifting worldline starlight motes floating along the exact elevated 16 branches.
  const rng = randomSource(202612)
  const moteGeo = new PlaneGeometry(1, 1)
  const motes = new InstancedMesh(moteGeo, moteMat, quality.worldlineMotes)
  const dummy = new Object3D()
  for (let i = 0; i < motes.count; i++) {
    const idx = i % placed.length
    const info = placed[idx]
    const u = 0.08 + rng() * 0.9
    const p = info.curve.getPoint(u)
    const offsetX = (rng() - 0.5) * 1.4
    const offsetZ = (rng() - 0.5) * 1.4
    const y = branchElevation(p.x, p.z, u, info.baseLift, info.liftEnd) + 0.35 + rng() * 1.6
    dummy.position.set(p.x + offsetX, y, p.z + offsetZ)
    const s = 0.65 + rng() * 1.15
    dummy.scale.set(s, s * 1.5, s)
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
    dummy.updateMatrix()
    motes.setMatrixAt(i, dummy.matrix)
  }
  motes.instanceMatrix.needsUpdate = true
  motes.castShadow = motes.receiveShadow = false
  motes.renderOrder = 3
  layer.add(motes)

  // West flank guide ribbons (flowing inward toward z=0) and reactive vertical curtains.
  for (const sign of [-1, 1] as const) {
    const arcPoints = sampleArc(sign, 38.5)
    const arc = new Mesh(
      buildRibbonGeometry(arcPoints, 0.2, (x, z) => meadowSurfaceAt(x, z) + 0.58, 60),
      arcMat,
    )
    arc.renderOrder = 2
    arc.userData.ownedGeo = true
    layer.add(arc)

    const curtain = new Mesh(buildCurtainGeometry(arcPoints, 3.2, 0.05, 64), westCurtainMat)
    curtain.renderOrder = 2
    curtain.userData.ownedGeo = true
    layer.add(curtain)
  }

  // Horizon mist & wind-thread curtains on East, North, and South edges.
  const northStartX = meadowWestWall(meadowBounds.north)
  const southStartX = meadowWestWall(meadowBounds.south)
  const eastX = meadowBounds.east + 0.1
  const horizonSpecs: readonly (readonly (readonly [number, number])[])[] = [
    [[eastX, meadowBounds.north], [eastX, 0], [eastX, meadowBounds.south]],
    [[northStartX, meadowBounds.north - 0.1], [(northStartX + eastX) / 2, meadowBounds.north - 0.1], [eastX, meadowBounds.north - 0.1]],
    [[southStartX, meadowBounds.south + 0.1], [(southStartX + eastX) / 2, meadowBounds.south + 0.1], [eastX, meadowBounds.south + 0.1]],
  ]
  for (const points of horizonSpecs) {
    const mist = new Mesh(buildCurtainGeometry(points, 3.8, 0.05, 48), horizonCurtainMat)
    mist.renderOrder = 2
    mist.userData.ownedGeo = true
    layer.add(mist)
  }

  // Double-halo waypoint gates at fork junctions (outer halos stay strictly clear of |z| <= 2.25).
  function tagRingSpin(geo: BufferGeometry, px: number, py: number, pz: number, speed: number, phase: number, reducedAngle: number) {
    const count = geo.attributes.position.count
    const pivots = new Float32Array(count * 3)
    const spins = new Float32Array(count * 3)
    for (let v = 0; v < count; v++) {
      pivots[v * 3] = px
      pivots[v * 3 + 1] = py
      pivots[v * 3 + 2] = pz
      spins[v * 3] = speed
      spins[v * 3 + 1] = phase
      spins[v * 3 + 2] = reducedAngle
    }
    geo.setAttribute('aPivot', new Float32BufferAttribute(pivots, 3))
    geo.setAttribute('aSpin', new Float32BufferAttribute(spins, 3))
  }
  const innerGroup = group(layer)
  const outerGroup = group(layer)
  for (let i = 0; i < worldlineNodes.length; i++) {
    const [x, rawZ] = worldlineNodes[i]
    const z = Math.sign(rawZ) * Math.max(Math.abs(rawZ), 3.25)
    const baseY = meadowSurfaceAt(x, z)
    const elevLift = Math.abs(rawZ) < 4 ? 0.65 : resolveBranchBaseLift([x, rawZ], placed)
    const topY = worldlineY(x, z) + elevLift
    const height = Math.max(0.6, topY - baseY)
    const stem = new Mesh(new CylinderGeometry(0.018, 0.03, height, 8), stemMat)
    stem.position.set(x, baseY + height / 2, z)
    stem.renderOrder = 2
    stem.userData.ownedGeo = true
    layer.add(stem)

    const phase = i * 1.1
    const innerGeo = new RingGeometry(0.4, 0.455, 24)
    tagRingSpin(innerGeo, x, topY, z, 0.35, phase, 0)
    const inner = new Mesh(innerGeo, gateMat)
    inner.rotation.set(-Math.PI / 2 + 0.28, 0, z < 0 ? -0.18 : 0.18)
    inner.position.set(x, topY, z)
    inner.renderOrder = 3
    inner.userData.ownedGeo = true
    innerGroup.add(inner)

    const outerGeo = new RingGeometry(0.73, 0.775, 28)
    tagRingSpin(outerGeo, x, topY + 0.04, z, -0.24, phase, 0.25)
    const outer = new Mesh(outerGeo, haloMat)
    outer.rotation.set(-Math.PI / 2 + 0.22, 0, z < 0 ? 0.18 : -0.18)
    outer.position.set(x, topY + 0.04, z)
    outer.renderOrder = 3
    outer.userData.ownedGeo = true
    outerGroup.add(outer)
  }
  mergeStaticMeshesByMaterial(layer)
  mergeStaticMeshesByMaterial(innerGroup)
  mergeStaticMeshesByMaterial(outerGroup)
  for (const holder of [innerGroup, outerGroup]) {
    const merged = holder.children[0]
    if (merged instanceof Mesh) {
      merged.removeFromParent()
      layer.add(merged)
    }
    holder.removeFromParent()
  }

  // Larger, unmistakable floating branch emblems above north (pilot) and south (choice) forks.
  const emblems: { node: Group, baseY: number, baseYaw: number, phase: number, id: 'pilot' | 'choice' }[] = []
  for (let i = 0; i < worldlineEmblems.length; i++) {
    const spot = worldlineEmblems[i]
    const baseY = worldlineY(spot.x, spot.z) + 2.35
    const node = group(layer, spot.x, baseY, spot.z)
    node.userData.dynamic = true
    node.scale.setScalar(1.85)
    let baseYaw = 0
    if (spot.id === 'pilot') {
      const wing = new Mesh(buildWingGeometry(), accentMat)
      wing.rotation.set(0.18, 0.58, 0.12)
      wing.renderOrder = 3
      node.add(wing)

      const contrail = new Mesh(
        buildRibbonGeometry([[spot.x + 1.6, spot.z + 1.4], [spot.x - 1.2, spot.z - 0.8], [spot.x - 4.4, spot.z - 2.9]], 0.26, (x, z, u) => worldlineY(x, z) + 2.15 + u * 0.9, 24),
        contrailMat,
      )
      contrail.renderOrder = 2
      layer.add(contrail)
    }
    else {
      // Face the diverging choice diamonds toward +X so they read cleanly when looking west.
      baseYaw = Math.PI / 2
      node.rotation.y = baseYaw
      const center = new Mesh(buildChevronGeometry(), accentMat)
      center.rotation.set(Math.PI / 2, 0, 0)
      center.scale.setScalar(0.85)
      center.renderOrder = 3
      node.add(center)

      for (const offset of [-0.46, 0.46]) {
        const diamond = new Mesh(buildChevronGeometry(), accentMat)
        diamond.position.set(offset * 0.62, offset * 0.14, offset)
        diamond.rotation.set(Math.PI / 2, 0.48 * Math.sign(offset), 0)
        diamond.renderOrder = 3
        node.add(diamond)
      }
    }
    emblems.push({ node, baseY, baseYaw, phase: i * 1.9, id: spot.id })
  }

  return (t: number, game: Journey, reveal: number, reduced: boolean) => {
    // Track night locally (same easing as the meadow) so gossamer threads tint silver-blue.
    const nightTarget = Number(game.nightMode)
    if (reduced || lastTime === undefined)
      nightBlend = nightTarget
    else
      nightBlend += (nightTarget - nightBlend) * Math.min(1, Math.max(0, t - lastTime) * 2.8)
    lastTime = t

    const vis = smooth((reveal - 0.15) / 0.85)
    layer.visible = vis > 0.001
    if (!layer.visible)
      return

    for (const mat of sharedMaterials) {
      mat.uniforms.uTime.value = t
      mat.uniforms.uReveal.value = vis
      mat.uniforms.uPlayer.value.set(game.x, game.y, game.z)
      mat.uniforms.uPressure.value = game.boundaryIntensity
      mat.uniforms.uReduced.value = Number(reduced)
      if (mat.uniforms.uNight)
        mat.uniforms.uNight.value = nightBlend
    }

    for (const b of branches) {
      b.mat.uniforms.uTime.value = t
      b.mat.uniforms.uMeadowTime.value = game.meadowTime
      b.mat.uniforms.uReveal.value = vis
      b.mat.uniforms.uPlayer.value.set(game.x, game.y, game.z)
      b.mat.uniforms.uPressure.value = game.boundaryIntensity
      b.mat.uniforms.uReduced.value = Number(reduced)
      if (reduced) {
        b.mat.uniforms.uGrow.value = 1
      }
      else {
        const growWindow = b.tier === 1 ? 1.8 : b.tier === 2 ? 2.1 : 2.4
        const unfold = smooth((game.meadowTime - b.delay * 2.6 + 0.12) / growWindow)
        // Outer forks gently breathe between 0.74 and 1.0, sketching into the unknown.
        const cycle = b.tier === 1 ? 1 : 0.87 + 0.13 * Math.sin(t * (0.48 + b.tier * 0.08) + b.phase)
        b.mat.uniforms.uGrow.value = Math.min(1, unfold * cycle)
      }
    }

    for (const item of emblems) {
      const bob = reduced ? 0 : Math.sin(t * 1.4 + item.phase) * 0.14
      item.node.position.y = item.baseY + bob
      if (item.id === 'pilot')
        item.node.rotation.z = reduced ? 0 : Math.sin(t * 0.9 + item.phase) * 0.08
      else
        item.node.rotation.y = item.baseYaw + (reduced ? 0 : Math.sin(t * 0.75 + item.phase) * 0.18)
    }
  }
}
