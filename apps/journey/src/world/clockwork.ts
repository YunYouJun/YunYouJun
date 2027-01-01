import type { BufferGeometry, Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  OctahedronGeometry,
  Path,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import { meadowSurfaceAt, meadowWestWall, smooth } from '../game/level'
import { group, randomSource } from './models'
import { desktopQuality } from './quality'

export type GearArchetype = 'heavy' | 'clock' | 'pinion' | 'crown'

export interface GearGeometryOptions {
  teeth: number
  spokes: number
  innerRimRadius: number
  hubRadius: number
  boreRadius: number
  toothDepth: number
  thickness: number
  bevel: boolean
}

export const GEAR_SPECS: Record<GearArchetype, Omit<GearGeometryOptions, 'bevel'>> = {
  heavy: {
    teeth: 20,
    spokes: 6,
    innerRimRadius: 0.72,
    hubRadius: 0.25,
    boreRadius: 0.11,
    toothDepth: 0.12,
    thickness: 0.12,
  },
  clock: {
    teeth: 14,
    spokes: 5,
    innerRimRadius: 0.70,
    hubRadius: 0.24,
    boreRadius: 0.10,
    toothDepth: 0.14,
    thickness: 0.11,
  },
  pinion: {
    teeth: 10,
    spokes: 4,
    innerRimRadius: 0.64,
    hubRadius: 0.24,
    boreRadius: 0.09,
    toothDepth: 0.16,
    thickness: 0.13,
  },
  crown: {
    teeth: 28,
    spokes: 8,
    innerRimRadius: 0.80,
    hubRadius: 0.20,
    boreRadius: 0.09,
    toothDepth: 0.095,
    thickness: 0.085,
  },
}

const ARCHETYPES: readonly GearArchetype[] = ['heavy', 'clock', 'pinion', 'crown']
const METAL_COLORS = {
  gunmetalDark: '#2b3442',
  gunmetal: '#384354',
  bronzeDark: '#664731',
  bronze: '#7a5436',
  bronzeLight: '#966941',
  brassDark: '#b28640',
  brass: '#c69a4b',
  brassBright: '#d9ae5e',
} as const

/**
 * Procedural hollow spoked gear centered at origin in the XY plane,
 * with outer tooth tip radius = 1.0 and Z spanning [-thickness/2, +thickness/2].
 */
export function createGearGeometry(options: GearGeometryOptions): BufferGeometry {
  const { teeth, spokes, innerRimRadius, hubRadius, boreRadius, toothDepth, thickness, bevel } = options
  const outerR = 1.0
  const rootR = Math.max(innerRimRadius + 0.04, outerR - toothDepth)
  const pitch = (Math.PI * 2) / teeth

  const shape = new Shape()
  for (let i = 0; i < teeth; i++) {
    const center = i * pitch
    const aRootStart = center - pitch * 0.36
    const aTipStart = center - pitch * 0.17
    const aTipEnd = center + pitch * 0.17
    const aRootEnd = center + pitch * 0.36
    const aNextRootStart = center + pitch * 0.64

    const p0x = Math.cos(aRootStart) * rootR
    const p0y = Math.sin(aRootStart) * rootR
    if (i === 0)
      shape.moveTo(p0x, p0y)
    else
      shape.lineTo(p0x, p0y)

    shape.lineTo(Math.cos(aTipStart) * outerR, Math.sin(aTipStart) * outerR)
    shape.lineTo(Math.cos(aTipEnd) * outerR, Math.sin(aTipEnd) * outerR)
    shape.lineTo(Math.cos(aRootEnd) * rootR, Math.sin(aRootEnd) * rootR)
    shape.lineTo(Math.cos(aNextRootStart) * rootR, Math.sin(aNextRootStart) * rootR)
  }
  shape.closePath()

  // Sector cutouts between spokes.
  const rInner = Math.max(hubRadius + 0.035, 0.24)
  const rOuter = Math.min(innerRimRadius - 0.02, rootR - 0.06)
  if (spokes > 0 && rOuter > rInner + 0.06) {
    const sector = (Math.PI * 2) / spokes
    const halfSpoke = spokes >= 8 ? 0.036 : 0.045
    const padInner = Math.min(sector * 0.32, halfSpoke / rInner)
    const padOuter = Math.min(sector * 0.26, halfSpoke / rOuter)
    const arcSteps = 5

    for (let s = 0; s < spokes; s++) {
      const a0 = s * sector
      const a1 = (s + 1) * sector
      const inStart = a0 + padInner
      const inEnd = a1 - padInner
      const outStart = a0 + padOuter
      const outEnd = a1 - padOuter
      if (inEnd <= inStart + 0.04 || outEnd <= outStart + 0.04)
        continue

      const hole = new Path()
      // Outer arc counter-clockwise -> inner arc clockwise (opposite outer winding).
      for (let k = 0; k <= arcSteps; k++) {
        const a = outEnd - ((outEnd - outStart) * k) / arcSteps
        const x = Math.cos(a) * rOuter
        const y = Math.sin(a) * rOuter
        if (k === 0)
          hole.moveTo(x, y)
        else
          hole.lineTo(x, y)
      }
      for (let k = 0; k <= arcSteps; k++) {
        const a = inStart + ((inEnd - inStart) * k) / arcSteps
        hole.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner)
      }
      hole.closePath()
      shape.holes.push(hole)
    }
  }

  // Center axle bore hole.
  if (boreRadius > 0.02 && boreRadius < hubRadius - 0.02) {
    const bore = new Path()
    const segs = 12
    for (let i = 0; i < segs; i++) {
      const a = -(i * Math.PI * 2) / segs
      const x = Math.cos(a) * boreRadius
      const y = Math.sin(a) * boreRadius
      if (i === 0)
        bore.moveTo(x, y)
      else
        bore.lineTo(x, y)
    }
    bore.closePath()
    shape.holes.push(bore)
  }

  const bevelSize = bevel ? Math.min(0.012, (rootR - innerRimRadius) * 0.12) : 0
  const bevelThick = bevel ? Math.min(0.014, thickness * 0.18) : 0
  const extrudeDepth = Math.max(0.01, thickness - 2 * bevelThick)
  const geo = new ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bevel,
    bevelSegments: 1,
    bevelSize,
    bevelThickness: bevelThick,
    bevelOffset: bevel ? -bevelSize : 0,
    curveSegments: 1,
  })
  geo.translate(0, 0, -thickness / 2 + bevelThick)
  geo.deleteAttribute('uv')
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

function makeNixieCoreMaterial() {
  return new ShaderMaterial({
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPlayer: { value: new Vector3() },
        uPressure: { value: 0 },
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
        uDeep: { value: new Color('#ff6c14') },
        uBody: { value: new Color('#ffad3d') },
        uCore: { value: new Color('#fff3cc') },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 vWorldPos;
      varying float vPhase;
      varying float vHeight;
      void main() {
        vHeight = position.y;
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vPhase = instanceMatrix[3].x * 0.27 + instanceMatrix[3].z * 0.31;
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPhase = worldPos.x * 0.27 + worldPos.z * 0.31;
        #endif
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      uniform vec3 uDeep;
      uniform vec3 uBody;
      uniform vec3 uCore;
      varying vec3 vWorldPos;
      varying float vPhase;
      varying float vHeight;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float pulse = 0.88 + 0.12 * sin(uTime * 2.1 * motion + vPhase);
        float radial = 1.0 - smoothstep(0.0, 0.52, abs(vHeight));
        float near = 1.0 - smoothstep(6.0, 38.0, distance(vWorldPos.xz, uPlayer.xz));
        float hot = clamp(0.28 + radial * 0.44 + uSurge * 0.48 + uNight * 0.24 + near * 0.18 + uPressure * 0.14, 0.0, 1.0);
        vec3 baseCol = mix(uDeep, uBody, pulse * 0.85);
        vec3 color = mix(baseCol, uCore, clamp(hot * 0.72, 0.0, 1.0)) * (0.9 + uNight * 0.22 + uSurge * 0.35);
        gl_FragColor = vec4(color, clamp(uReveal, 0.0, 1.0));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeCalibrationHaloMaterial() {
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
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vTint;
      varying float vPhase;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #else
          vTint = vec3(1.0, 0.72, 0.28);
        #endif
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vPhase = instanceMatrix[3].x * 0.19 + instanceMatrix[3].z * 0.23;
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPhase = 0.0;
        #endif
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vTint;
      varying float vPhase;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        vec2 centered = vUv - 0.5;
        float angle = atan(centered.y, centered.x) / 6.2831853 + 0.5;
        float tickA = smoothstep(0.45, 0.75, fract(angle * 24.0 + uTime * 0.08 * motion + vPhase));
        float sweep = 0.72 + 0.28 * sin(angle * 6.2831853 * 2.0 - uTime * 0.9 * motion + vPhase * 2.0);
        float near = 1.0 - smoothstep(6.0, 42.0, distance(vWorldPos.xz, uPlayer.xz));
        float alpha = (0.34 + 0.24 * tickA + 0.18 * near + 0.22 * uPressure + 0.28 * uSurge + 0.14 * uNight) * sweep * uReveal;
        vec3 color = mix(vTint, vec3(1.0, 0.95, 0.8), clamp(uSurge * 0.55 + tickA * 0.2, 0.0, 1.0));
        alpha = clamp(alpha, 0.0, 0.88);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

interface RimUniforms {
  uRimNight: { value: number }
  uRimSurge: { value: number }
  uRimReveal: { value: number }
}

function applyClockworkRimShader(mat: MeshLambertMaterial, uniforms: RimUniforms) {
  mat.customProgramCacheKey = () => 'clockwork-metal'
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = `
      uniform float uRimNight;
      uniform float uRimSurge;
      uniform float uRimReveal;
      ${shader.fragmentShader}`
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        float rimBand = smoothstep(0.26, 0.92, rim);
        float nightMask = uRimNight * uRimReveal;
        vec3 daySheen = vec3(0.18, 0.14, 0.08) * rimBand * 0.25 + vec3(1.0, 0.68, 0.26) * uRimSurge * rimBand * 0.45;
        vec3 nightRim = vec3(1.0, 0.612, 0.220) * (rimBand * 0.56 + 0.08)
          + vec3(0.494, 0.784, 1.0) * rimBand * 0.28
          + vec3(1.0, 0.72, 0.34) * uRimSurge * (rimBand * 0.65 + 0.16);
        totalEmissiveRadiance += mix(daySheen, nightRim, nightMask);`)
  }
}

function makeSurfaceRippleMaterial() {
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
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vPhase;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vPhase = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.33;
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPhase = 0.0;
        #endif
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vPhase;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float d = length((vUv - 0.5) * 2.0);
        if (d > 1.0) discard;
        float t = uTime * 0.38 * motion + vPhase;
        float r1 = fract(t);
        float r2 = fract(t + 0.333);
        float r3 = fract(t + 0.666);
        float ring1 = (1.0 - smoothstep(0.0, 0.075, abs(d - r1))) * (1.0 - r1);
        float ring2 = (1.0 - smoothstep(0.0, 0.065, abs(d - r2))) * (1.0 - r2);
        float ring3 = (1.0 - smoothstep(0.0, 0.055, abs(d - r3))) * (1.0 - r3);
        float core = (1.0 - smoothstep(0.05, 0.34, d)) * 0.38;
        float rings = ring1 + ring2 * 0.85 + ring3 * 0.7;
        float edgeFade = 1.0 - smoothstep(0.82, 1.0, d);
        float near = 1.0 - smoothstep(6.0, 44.0, distance(vWorldPos.xz, uPlayer.xz));
        vec3 dayCol = mix(vec3(0.42, 0.76, 0.96), vec3(0.95, 0.78, 0.42), clamp(core * 1.4 + uSurge * 0.5, 0.0, 1.0));
        vec3 nightCol = mix(vec3(0.32, 0.76, 1.0), vec3(1.0, 0.62, 0.22), clamp(core * 1.2 + ring1 * 0.65 + uSurge * 0.5, 0.0, 1.0));
        vec3 color = mix(dayCol, nightCol, uNight);
        float alpha = (rings * (0.42 + uNight * 0.32) + core * (0.28 + uNight * 0.32)) * (0.85 + near * 0.28 + uPressure * 0.25 + uSurge * 0.45) * edgeFade * uReveal;
        alpha = clamp(alpha, 0.0, 0.85);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeCloudSeaMaterial() {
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
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uReduced;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        float motion = 1.0 - step(0.5, uReduced);
        vec3 p = position;
        p.y += sin(p.x * 0.12 + uTime * 0.28 * motion) * 0.22 + cos(p.z * 0.14 - uTime * 0.22 * motion) * 0.18;
        vec4 worldPos = modelMatrix * vec4(p, 1.0);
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float absZ = abs(vWorldPos.z);
        float sEdge = max(0.0, absZ - 2.25);
        float westWall = 46.1 + 0.18 * sEdge * smoothstep(0.0, 4.5, sEdge);
        float westMask = smoothstep(westWall - 0.5, westWall - 6.5, vWorldPos.x);
        float trailFade = smoothstep(3.4, 8.2, absZ);
        float outerFade = (1.0 - smoothstep(38.0, 46.0, absZ)) * smoothstep(-32.0, -20.0, vWorldPos.x);
        float mask = westMask * trailFade * outerFade;
        vec2 p = vWorldPos.xz * 0.085;
        float w1 = 0.5 + 0.5 * sin(p.x * 2.1 + uTime * 0.16 * motion + cos(p.y * 1.9 - uTime * 0.11 * motion));
        float w2 = 0.5 + 0.5 * cos(p.x * 3.4 - p.y * 2.6 - uTime * 0.12 * motion);
        float wisp = smoothstep(0.24, 0.86, w1 * 0.6 + w2 * 0.4);
        vec3 dayCol = mix(vec3(0.86, 0.94, 1.0), vec3(1.0, 1.0, 1.0), wisp);
        vec3 nightCol = mix(vec3(0.04, 0.10, 0.24), vec3(0.16, 0.34, 0.58), wisp)
          + vec3(0.95, 0.58, 0.22) * uSurge * wisp * 0.24;
        vec3 color = mix(dayCol, nightCol, uNight);
        float alpha = mask * mix(0.26 + 0.26 * wisp, 0.14 + 0.2 * wisp, uNight) * uReveal;
        alpha = clamp(alpha, 0.0, 0.62);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function escapementClock(time: number) {
  const whole = Math.floor(time)
  const frac = time - whole
  if (frac >= 0.18)
    return whole + 1
  const u = frac / 0.18
  return whole + smooth(u) + Math.sin(u * Math.PI) * 0.065
}

function emergeDelayFor(x: number) {
  if (x >= 32)
    return 0
  if (x >= 22)
    return 0.14
  if (x >= -6)
    return 0.28
  return 0.42
}

function makeConvergencePillarMaterial() {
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
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        vViewPos = -mvPosition.xyz;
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float edge = abs(dot(normalize(vNormalView), normalize(vViewPos)));
        float coreFade = smoothstep(0.08, 0.85, edge);
        float vFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float pulse = 0.82 + 0.18 * sin(vUv.y * 14.0 - uTime * 1.4 * motion);
        vec3 dayCol = mix(vec3(0.48, 0.78, 0.98), vec3(0.95, 0.82, 0.50), 0.35 + 0.45 * uSurge);
        vec3 nightCol = mix(vec3(1.0, 0.612, 0.220), vec3(0.48, 0.82, 1.0), smoothstep(0.2, 0.85, vUv.y) * 0.65);
        vec3 color = mix(dayCol, nightCol, uNight);
        float intensity = mix(0.16, 0.36, uNight) + uSurge * 0.36 + uPressure * 0.14;
        float alpha = clamp(coreFade * vFade * pulse * intensity * uReveal, 0.0, 0.72);
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function makeMechanicalSparkMaterial() {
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
        uSurge: { value: 0 },
        uNight: { value: 0 },
        uReduced: { value: 0 },
      },
    ]),
    vertexShader: `
      #include <fog_pars_vertex>
      uniform float uTime;
      uniform float uReduced;
      varying float vLife;
      varying float vSeed;
      varying vec3 vWorldPos;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        #ifdef USE_INSTANCING
          vec4 baseWorld = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vSeed = fract(sin(instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233) * 43758.5453);
        #else
          vec4 baseWorld = modelMatrix * vec4(position, 1.0);
          vSeed = 0.5;
        #endif
        float life = fract(uTime * (0.075 + vSeed * 0.055) * motion + vSeed);
        vLife = motion > 0.5 ? life : 0.45;
        baseWorld.y += vLife * 9.5;
        baseWorld.x += sin(uTime * 0.9 * motion + vSeed * 18.0) * 0.65 * motion;
        baseWorld.z += cos(uTime * 0.75 * motion + vSeed * 14.0) * 0.55 * motion;
        vWorldPos = baseWorld.xyz;
        vec4 mvPosition = viewMatrix * baseWorld;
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
      uniform float uSurge;
      uniform float uNight;
      uniform float uReduced;
      varying float vLife;
      varying float vSeed;
      varying vec3 vWorldPos;
      void main() {
        float motion = 1.0 - step(0.5, uReduced);
        float lifeFade = smoothstep(0.0, 0.16, vLife) * (1.0 - smoothstep(0.68, 1.0, vLife));
        float twinkle = 0.65 + 0.35 * sin(uTime * 3.4 * motion + vSeed * 25.0);
        vec3 dayCol = mix(vec3(0.95, 0.76, 0.36), vec3(0.55, 0.85, 1.0), step(0.65, vSeed));
        vec3 nightCol = mix(vec3(1.0, 0.612, 0.220), vec3(1.0, 0.94, 0.76), clamp(twinkle * 0.6 + uSurge * 0.4, 0.0, 1.0));
        vec3 color = mix(dayCol, nightCol, uNight);
        float alpha = clamp(lifeFade * twinkle * (mix(0.42, 0.82, uNight) + uSurge * 0.3 + uPressure * 0.16) * uReveal, 0.0, 0.95);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

interface GearRecord {
  archetype: GearArchetype
  position: Vector3
  clusterQuat: Quaternion
  radius: number
  thickness: number
  basePhase: number
  speed: number
  color: string
  tickWeight: number
  emergeDelay: number
}

interface NixieRecord {
  position: Vector3
  quat: Quaternion
  radius: number
  length: number
}

interface HaloRecord {
  position: Vector3
  quat: Quaternion
  radius: number
  color: string
}

interface RippleRecord {
  position: Vector3
  radius: number
}

interface TrainNode {
  parent?: number
  angle?: number
  coaxial?: boolean
  archetype: GearArchetype
  radius: number
  offsetZ?: number
  color: string
  speed?: number
  nixie?: boolean
  halo?: 'amber' | 'cyan'
}

interface TrainSpec {
  origin: readonly [number, number, number]
  rotation: readonly [number, number, number]
  baseSpeed: number
  mobileKeep: boolean
  support?: boolean
  nodes: readonly TrainNode[]
}

const HALO_AMBER = '#ffaa3c'
const HALO_CYAN = '#6fd0ff'

function clampSafePosition(pos: Vector3, quat: Quaternion, radius: number, thickness: number) {
  const axle = new Vector3(0, 0, 1).applyQuaternion(quat)
  const wx = Math.abs(axle.x)
  const wz = Math.abs(axle.z)
  const halfT = thickness / 2
  const xExtent = radius * Math.sqrt(Math.max(0, 1 - wx * wx)) + halfT * wx
  const zExtent = radius * Math.sqrt(Math.max(0, 1 - wz * wz)) + halfT * wz

  // Enforce strict corridor clearance |z| - zExtent >= 2.65.
  const minAbsZ = zExtent + 2.75
  if (Math.abs(pos.z) < minAbsZ)
    pos.z = (pos.z < 0 ? -1 : 1) * minAbsZ

  // Enforce strict meadow west-wall clearance pos.x + xExtent <= meadowWestWall(pos.z) - 0.6.
  const maxX = meadowWestWall(pos.z) - 0.6 - xExtent
  if (pos.x > maxX)
    pos.x = maxX
}

function buildTrainSpecs(): TrainSpec[] {
  const specs: TrainSpec[] = []
  for (const sign of [-1, 1] as const) {
    const isNorth = sign < 0
    // Band 1: Near Gateway interlocking walls framing behind/outside the worldlineEmblems (40.5, -10.2) & (40.2, 10.6).
    specs.push({
      origin: [35.4, 3.3, sign * 18.0],
      rotation: [sign * 0.14, sign * -0.92, 0.08],
      baseSpeed: isNorth ? 0.16 : -0.15,
      mobileKeep: true,
      support: true,
      nodes: [
        { archetype: 'crown', radius: 4.1, color: METAL_COLORS.brassDark, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'pinion', radius: 1.75, offsetZ: 0.42, color: METAL_COLORS.bronzeLight, speed: -0.34 },
        { parent: 0, angle: -2.25, archetype: 'clock', radius: 2.35, offsetZ: 0.1, color: METAL_COLORS.gunmetal, nixie: true },
        { parent: 0, angle: 0.55, archetype: 'heavy', radius: 2.55, offsetZ: -0.12, color: METAL_COLORS.bronze, nixie: true, halo: 'cyan' },
        { parent: 3, angle: 1.55, archetype: 'pinion', radius: 1.45, offsetZ: 0.06, color: METAL_COLORS.brass },
      ],
    })
    specs.push({
      origin: [39.6, 1.35, sign * 20.8],
      rotation: [sign * -0.18, sign * -1.16, 0.12],
      baseSpeed: isNorth ? -0.22 : 0.21,
      mobileKeep: true,
      support: true,
      nodes: [
        { archetype: 'heavy', radius: 3.1, color: METAL_COLORS.gunmetal, nixie: true, halo: 'cyan' },
        { parent: 0, angle: 2.35, archetype: 'clock', radius: 1.9, offsetZ: 0.12, color: METAL_COLORS.brass, nixie: true },
        { parent: 0, angle: -0.5, archetype: 'pinion', radius: 1.3, offsetZ: -0.08, color: METAL_COLORS.bronzeLight },
      ],
    })

    // Band 2: Sunken Valley-Bed Horizontal Gear Floor (half-submerged beneath worldline ribbons).
    specs.push({
      origin: [29.5, -1.25, sign * 13.8],
      rotation: [-Math.PI / 2 + sign * 0.08, 0.12 * sign, 0],
      baseSpeed: isNorth ? 0.12 : -0.11,
      mobileKeep: true,
      nodes: [
        { archetype: 'heavy', radius: 4.5, color: METAL_COLORS.bronzeDark, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'pinion', radius: 1.9, offsetZ: 0.24, color: METAL_COLORS.brassDark, speed: -0.28 },
        { parent: 0, angle: 0.45, archetype: 'clock', radius: 2.8, offsetZ: -0.06, color: METAL_COLORS.gunmetalDark, nixie: true },
        { parent: 0, angle: 3.15, archetype: 'heavy', radius: 3.0, offsetZ: 0.04, color: METAL_COLORS.bronze, halo: 'cyan' },
      ],
    })
    specs.push({
      origin: [32.8, -1.35, sign * 24.5],
      rotation: [-Math.PI / 2 - sign * 0.06, -0.08 * sign, 0],
      baseSpeed: isNorth ? -0.14 : 0.13,
      mobileKeep: false,
      nodes: [
        { archetype: 'crown', radius: 4.9, color: METAL_COLORS.gunmetalDark, nixie: true, halo: 'cyan' },
        { parent: 0, angle: -1.65, archetype: 'clock', radius: 2.6, offsetZ: 0.12, color: METAL_COLORS.bronzeLight },
      ],
    })

    // Band 3: Midground Towering Gear Walls (hero silhouette rising against sky & ribbons).
    specs.push({
      origin: [18.5, 4.8, sign * 21.5],
      rotation: [sign * 0.06, sign * -0.78, -0.05 * sign],
      baseSpeed: isNorth ? 0.11 : -0.12,
      mobileKeep: true,
      support: true,
      nodes: [
        { archetype: 'crown', radius: 6.2, color: METAL_COLORS.brass, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'heavy', radius: 3.2, offsetZ: 0.46, color: METAL_COLORS.gunmetal, speed: -0.19, nixie: true },
        { parent: 0, angle: -0.58, archetype: 'heavy', radius: 3.4, offsetZ: -0.22, color: METAL_COLORS.bronze, nixie: true, halo: 'cyan' },
        { parent: 2, angle: 1.05, archetype: 'clock', radius: 2.4, offsetZ: 0.14, color: METAL_COLORS.brassBright, nixie: true },
        { parent: 0, angle: 2.15, archetype: 'clock', radius: 2.9, offsetZ: 0.16, color: METAL_COLORS.gunmetalDark },
        { parent: 4, angle: 1.2, archetype: 'pinion', radius: 1.75, offsetZ: 0.12, color: METAL_COLORS.bronzeLight },
      ],
    })
    specs.push({
      origin: [21.5, 2.5, sign * 11.2],
      rotation: [sign * 0.24, sign * -1.04, 0.1 * sign],
      baseSpeed: isNorth ? -0.15 : 0.14,
      mobileKeep: false,
      support: true,
      nodes: [
        { archetype: 'heavy', radius: 3.9, color: METAL_COLORS.bronzeDark, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'pinion', radius: 1.75, offsetZ: 0.34, color: METAL_COLORS.brassBright, speed: 0.31 },
        { parent: 0, angle: 0.9, archetype: 'clock', radius: 2.25, offsetZ: -0.14, color: METAL_COLORS.gunmetal },
        { parent: 0, angle: -2.05, archetype: 'pinion', radius: 1.55, offsetZ: 0.12, color: METAL_COLORS.bronzeLight },
      ],
    })
    specs.push({
      origin: [6.8, 5.9, sign * 16.5],
      rotation: [sign * 0.08, sign * -0.96, 0.06 * sign],
      baseSpeed: isNorth ? 0.095 : -0.09,
      mobileKeep: false,
      support: true,
      nodes: [
        { archetype: 'heavy', radius: 5.5, color: METAL_COLORS.gunmetal, nixie: true, halo: 'cyan' },
        { parent: 0, coaxial: true, archetype: 'crown', radius: 3.1, offsetZ: 0.42, color: METAL_COLORS.brassDark, speed: -0.16, nixie: true },
        { parent: 0, angle: 0.42, archetype: 'clock', radius: 3.2, offsetZ: -0.18, color: METAL_COLORS.bronzeLight, nixie: true },
        { parent: 2, angle: -0.92, archetype: 'pinion', radius: 1.9, offsetZ: 0.16, color: METAL_COLORS.brass },
        { parent: 0, angle: -2.3, archetype: 'heavy', radius: 2.9, offsetZ: 0.12, color: METAL_COLORS.bronzeDark },
      ],
    })
    specs.push({
      origin: [-3.5, 4.4, sign * 29.0],
      rotation: [sign * -0.05, sign * -0.62, -0.08 * sign],
      baseSpeed: isNorth ? -0.1 : 0.105,
      mobileKeep: false,
      support: true,
      nodes: [
        { archetype: 'crown', radius: 5.8, color: METAL_COLORS.bronze, nixie: true, halo: 'amber' },
        { parent: 0, angle: 0.25, archetype: 'heavy', radius: 3.5, offsetZ: 0.14, color: METAL_COLORS.gunmetalDark, nixie: true },
        { parent: 1, angle: 1.45, archetype: 'clock', radius: 2.5, offsetZ: -0.12, color: METAL_COLORS.brass },
        { parent: 0, angle: 2.6, archetype: 'pinion', radius: 2.1, offsetZ: 0.18, color: METAL_COLORS.bronzeLight },
      ],
    })

    // Band 4: Far Horizon Titans veiled in atmospheric fog (38..104m).
    specs.push({
      origin: [-21.5, 9.2, sign * 25.5],
      rotation: [0.04 * sign, sign * -1.18, 0.03 * sign],
      baseSpeed: isNorth ? 0.06 : -0.055,
      mobileKeep: true,
      support: true,
      nodes: [
        { archetype: 'crown', radius: 10.6, color: METAL_COLORS.gunmetalDark, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'heavy', radius: 5.8, offsetZ: 0.65, color: METAL_COLORS.bronzeDark, speed: -0.11, nixie: true },
        { parent: 0, angle: -0.45, archetype: 'heavy', radius: 6.1, offsetZ: -0.35, color: METAL_COLORS.brassDark, nixie: true, halo: 'cyan' },
        { parent: 0, angle: 2.15, archetype: 'clock', radius: 4.8, offsetZ: 0.25, color: METAL_COLORS.gunmetal },
      ],
    })
    specs.push({
      origin: [-11.5, -1.6, sign * 20.0],
      rotation: [-Math.PI / 2 + 0.08 * sign, -0.06 * sign, 0],
      baseSpeed: isNorth ? -0.075 : 0.07,
      mobileKeep: false,
      nodes: [
        { archetype: 'crown', radius: 8.6, color: METAL_COLORS.bronzeDark, nixie: true, halo: 'cyan' },
        { parent: 0, coaxial: true, archetype: 'clock', radius: 4.4, offsetZ: 0.48, color: METAL_COLORS.brassDark, speed: 0.14 },
        { parent: 0, angle: -1.1, archetype: 'heavy', radius: 4.8, offsetZ: 0.12, color: METAL_COLORS.gunmetalDark },
      ],
    })
    specs.push({
      origin: [-24.5, 11.4, sign * 14.5],
      rotation: [-0.04 * sign, sign * -1.42, -0.04 * sign],
      baseSpeed: isNorth ? -0.05 : 0.055,
      mobileKeep: true,
      support: true,
      nodes: [
        { archetype: 'heavy', radius: 7.8, color: METAL_COLORS.bronze, nixie: true, halo: 'amber' },
        { parent: 0, coaxial: true, archetype: 'pinion', radius: 3.6, offsetZ: 0.55, color: METAL_COLORS.brass, speed: 0.13 },
      ],
    })
  }
  return specs
}

interface ClockDialSpec {
  position: readonly [number, number, number]
  rotation: readonly [number, number, number]
  radius: number
  mobileKeep: boolean
  phase: number
}

interface AstrolabeSpec {
  position: readonly [number, number, number]
  radius: number
  mobileKeep: boolean
  phase: number
}

interface PendulumSpec {
  pivot: readonly [number, number, number]
  yaw: number
  length: number
  bobRadius: number
  archHeight: number
  freq: number
  mobileKeep: boolean
  phase: number
}

export function makeWorldlineClockwork(m: Models, root: Group, quality: QualityProfile = desktopQuality) {
  const isMobile = quality.worldlineClockworkDetail === 'mobile'
  const clockwork = group(root)
  clockwork.name = 'WorldlineClockwork'
  clockwork.visible = false

  const staticFrame = group(clockwork)
  const dynamicGroup = group(clockwork)
  dynamicGroup.userData.dynamicSubtree = true
  const glowLayer = group(clockwork)
  glowLayer.userData.keepColor = true

  const gearsByType: Record<GearArchetype, GearRecord[]> = {
    heavy: [],
    clock: [],
    pinion: [],
    crown: [],
  }
  const nixies: NixieRecord[] = []
  const halos: HaloRecord[] = []
  const ripples: RippleRecord[] = []
  const rimUniforms: RimUniforms = {
    uRimNight: { value: 0 },
    uRimSurge: { value: 0 },
    uRimReveal: { value: 0 },
  }

  const tmpEuler = new Euler()
  const tmpLocal = new Vector3()
  const tmpWorld = new Vector3()
  const tmpColor = new Color()
  const tmpSpin = new Quaternion()
  const tmpZAxis = new Vector3(0, 0, 1)
  const tmpScale = new Vector3()
  const tmpMatrix = new Matrix4()
  const tmpObj = new Object3D()

  // Populate mathematically meshed gear trains.
  const trains = buildTrainSpecs()
  for (const train of trains) {
    if (isMobile && !train.mobileKeep)
      continue
    tmpEuler.set(train.rotation[0], train.rotation[1], train.rotation[2])
    const clusterQuat = new Quaternion().setFromEuler(tmpEuler)
    const origin = new Vector3(train.origin[0], train.origin[1], train.origin[2])
    const placed: {
      lx: number
      ly: number
      lz: number
      radius: number
      teeth: number
      basePhase: number
      speed: number
      worldPos: Vector3
    }[] = []

    for (let i = 0; i < train.nodes.length; i++) {
      const node = train.nodes[i]
      const spec = GEAR_SPECS[node.archetype]
      let lx = 0
      let ly = 0
      let lz = node.offsetZ ?? 0
      let basePhase = (i * 0.41) % (Math.PI * 2)
      let speed = node.speed ?? train.baseSpeed

      if (node.parent !== undefined) {
        const parent = placed[node.parent]
        if (node.coaxial) {
          lx = parent.lx
          ly = parent.ly
          lz = parent.lz + (node.offsetZ ?? 0.35)
          speed = node.speed ?? -parent.speed * 1.4
        }
        else {
          const theta = node.angle ?? 0
          const dist = (parent.radius + node.radius) * 0.935
          lx = parent.lx + Math.cos(theta) * dist
          ly = parent.ly + Math.sin(theta) * dist
          lz = parent.lz + (node.offsetZ ?? 0)
          speed = node.speed ?? (-parent.speed * (parent.teeth / spec.teeth))

          const parentPitch = (Math.PI * 2) / parent.teeth
          const childPitch = (Math.PI * 2) / spec.teeth
          const pFrac = (theta - parent.basePhase) / parentPitch
          basePhase = theta + Math.PI - childPitch * (0.5 - pFrac)
        }
      }

      const thickness = spec.thickness * node.radius
      tmpLocal.set(lx, ly, lz).applyQuaternion(clusterQuat)
      const worldPos = origin.clone().add(tmpLocal)
      clampSafePosition(worldPos, clusterQuat, node.radius, thickness)

      gearsByType[node.archetype].push({
        archetype: node.archetype,
        position: worldPos,
        clusterQuat: clusterQuat.clone(),
        radius: node.radius,
        thickness,
        basePhase,
        speed,
        color: node.color,
        tickWeight: train.origin[0] >= -6 ? 0.24 : 0,
        emergeDelay: emergeDelayFor(train.origin[0]),
      })

      if (train.support && i === 0) {
        ripples.push({
          position: new Vector3(worldPos.x, meadowSurfaceAt(worldPos.x, worldPos.z) + 0.14, worldPos.z),
          radius: Math.max(3.6, node.radius * 1.15),
        })
      }

      if (node.nixie) {
        nixies.push({
          position: worldPos.clone(),
          quat: clusterQuat.clone(),
          radius: Math.max(0.2, node.radius * 0.14),
          length: Math.max(0.32, thickness * 1.6),
        })
      }
      if (node.halo) {
        halos.push({
          position: worldPos.clone(),
          quat: clusterQuat.clone(),
          radius: node.radius * 1.09,
          color: node.halo === 'cyan' ? HALO_CYAN : HALO_AMBER,
        })
      }

      placed.push({ lx, ly, lz, radius: node.radius, teeth: spec.teeth, basePhase, speed, worldPos })
    }
  }

  // Create 4 instanced meshes (1 per gear archetype) sharing a single rim-lit Lambert material.
  const gearMat = new MeshLambertMaterial({ color: '#ffffff', fog: true })
  applyClockworkRimShader(gearMat, rimUniforms)
  const gearMeshes: { mesh: InstancedMesh, records: GearRecord[] }[] = []
  const bevel = !isMobile
  for (const type of ARCHETYPES) {
    const records = gearsByType[type]
    if (records.length === 0)
      continue
    const geo = createGearGeometry({ ...GEAR_SPECS[type], bevel })
    const inst = new InstancedMesh(geo, gearMat, records.length)
    inst.name = `ClockworkGears_${type}`
    inst.castShadow = false
    inst.receiveShadow = false
    inst.frustumCulled = false
    for (let i = 0; i < records.length; i++) {
      tmpColor.set(records[i].color)
      inst.setColorAt(i, tmpColor)
    }
    if (inst.instanceColor)
      inst.instanceColor.needsUpdate = true
    clockwork.add(inst)
    gearMeshes.push({ mesh: inst, records })
  }

  // Monumental Steins;Gate clock dial assemblies.
  const dialSpecs: ClockDialSpec[] = [
    { position: [31.2, 4.1, -18.2], rotation: [0.06, Math.PI / 2 - 0.34, 0], radius: 3.85, mobileKeep: true, phase: 0.4 },
    { position: [31.0, 4.2, 18.4], rotation: [-0.06, Math.PI / 2 + 0.34, 0], radius: 3.9, mobileKeep: true, phase: 2.1 },
    { position: [-9.8, 7.6, -19.2], rotation: [0.03, Math.PI / 2 - 0.18, 0], radius: 6.9, mobileKeep: false, phase: 1.2 },
    { position: [-10.2, 7.8, 19.6], rotation: [-0.03, Math.PI / 2 + 0.18, 0], radius: 7.0, mobileKeep: false, phase: 3.7 },
  ]
  const clockHandMat = new MeshLambertMaterial({ color: METAL_COLORS.brassBright, fog: true })
  const secondHandMat = new MeshLambertMaterial({ color: '#e69b3a', fog: true })
  applyClockworkRimShader(clockHandMat, rimUniforms)
  applyClockworkRimShader(secondHandMat, rimUniforms)
  const clockHands: {
    pivotGroup: Group
    baseY: number
    emergeDelay: number
    hourPivot: Group
    minutePivot: Group
    secondPivot: Group
    phase: number
  }[] = []
  for (const dial of dialSpecs) {
    if (isMobile && !dial.mobileKeep)
      continue
    const [dx, dy, dz] = dial.position
    const r = dial.radius
    const holder = group(staticFrame, dx, dy, dz)
    holder.rotation.set(dial.rotation[0], dial.rotation[1], dial.rotation[2])
    const outerBezel = m.mesh(holder, new TorusGeometry(r, r * 0.055, 8, isMobile ? 28 : 40), METAL_COLORS.gunmetalDark, [0, 0, 0])
    outerBezel.castShadow = false
    outerBezel.userData.ownedGeo = true
    const innerBezel = m.mesh(holder, new TorusGeometry(r * 0.87, r * 0.025, 6, isMobile ? 24 : 36), METAL_COLORS.brass, [0, 0, 0.06])
    innerBezel.castShadow = false
    innerBezel.userData.ownedGeo = true
    for (let h = 0; h < 12; h++) {
      const ang = (h * Math.PI * 2) / 12
      const tickLen = h % 3 === 0 ? r * 0.2 : r * 0.11
      const tickW = h % 3 === 0 ? r * 0.048 : r * 0.028
      const tr = r * 0.77
      const tick = m.mesh(
        holder,
        new BoxGeometry(tickW, tickLen, r * 0.05),
        h % 3 === 0 ? METAL_COLORS.brassBright : METAL_COLORS.bronzeLight,
        [Math.cos(ang) * tr, Math.sin(ang) * tr, 0.05],
      )
      tick.rotation.z = ang - Math.PI / 2
      tick.castShadow = false
      tick.userData.ownedGeo = true
    }
    m.batch(holder)
    ripples.push({
      position: new Vector3(dx, meadowSurfaceAt(dx, dz) + 0.14, dz),
      radius: Math.max(3.8, r * 1.2),
    })

    const dQuat = new Quaternion().setFromEuler(new Euler(...dial.rotation))
    nixies.push({ position: new Vector3(dx, dy, dz), quat: dQuat, radius: r * 0.1, length: r * 0.18 })
    halos.push({ position: new Vector3(dx, dy, dz), quat: dQuat, radius: r * 1.12, color: HALO_AMBER })

    const pivotGroup = group(dynamicGroup, dx, dy, dz)
    pivotGroup.rotation.set(dial.rotation[0], dial.rotation[1], dial.rotation[2])
    const hourPivot = group(pivotGroup, 0, 0, r * 0.04)
    const hourGeo = new BoxGeometry(r * 0.055, r * 0.48, r * 0.035)
    hourGeo.translate(0, r * 0.19, 0)
    const hourMesh = new Mesh(hourGeo, clockHandMat)
    hourMesh.castShadow = hourMesh.receiveShadow = false
    hourPivot.add(hourMesh)

    const minutePivot = group(pivotGroup, 0, 0, r * 0.075)
    const minGeo = new BoxGeometry(r * 0.038, r * 0.72, r * 0.028)
    minGeo.translate(0, r * 0.31, 0)
    const minMesh = new Mesh(minGeo, clockHandMat)
    minMesh.castShadow = minMesh.receiveShadow = false
    minutePivot.add(minMesh)

    const secondPivot = group(pivotGroup, 0, 0, r * 0.105)
    const secGeo = new BoxGeometry(r * 0.018, r * 0.84, r * 0.018)
    secGeo.translate(0, r * 0.32, 0)
    const secMesh = new Mesh(secGeo, secondHandMat)
    secMesh.castShadow = secMesh.receiveShadow = false
    secondPivot.add(secMesh)

    clockHands.push({
      pivotGroup,
      baseY: dy,
      emergeDelay: emergeDelayFor(dx),
      hourPivot,
      minutePivot,
      secondPivot,
      phase: dial.phase,
    })
  }

  // North flank (pilot, z < 0): 3-Axis Gyroscopic Astrolabe Towers.
  const astrolabeSpecs: AstrolabeSpec[] = [
    { position: [25.5, 3.8, -14.0], radius: 2.9, mobileKeep: true, phase: 0.3 },
    { position: [4.5, 8.6, -21.5], radius: 4.3, mobileKeep: false, phase: 1.8 },
  ]
  const gyroRings: { base: Group, baseY: number, emergeDelay: number, outer: Mesh, mid: Mesh, inner: Mesh, phase: number }[] = []
  const ringBronzeMat = new MeshLambertMaterial({ color: METAL_COLORS.bronzeLight, fog: true })
  const ringBrassMat = new MeshLambertMaterial({ color: METAL_COLORS.brass, fog: true })
  const ringGunmetalMat = new MeshLambertMaterial({ color: METAL_COLORS.gunmetal, fog: true })
  applyClockworkRimShader(ringBronzeMat, rimUniforms)
  applyClockworkRimShader(ringBrassMat, rimUniforms)
  applyClockworkRimShader(ringGunmetalMat, rimUniforms)
  for (const astro of astrolabeSpecs) {
    if (isMobile && !astro.mobileKeep)
      continue
    const [ax, ay, az] = astro.position
    const r = astro.radius

    const baseY = meadowSurfaceAt(ax, az) + 0.14
    ripples.push({
      position: new Vector3(ax, baseY, az),
      radius: Math.max(3.4, r * 1.35),
    })
    const contactQuat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)
    halos.push({
      position: new Vector3(ax, baseY + 0.04, az),
      quat: contactQuat,
      radius: Math.max(1.25, r * 0.52),
      color: HALO_AMBER,
    })

    const base = group(dynamicGroup, ax, ay, az)
    // Floating burnished-bronze collar ring beneath the outer gimbal (no vertical dark pole).
    const collar = new Mesh(new TorusGeometry(r * 0.36, r * 0.045, 7, isMobile ? 20 : 28), ringBronzeMat)
    collar.rotation.x = Math.PI / 2
    collar.position.set(0, -r * 1.06, 0)
    collar.castShadow = collar.receiveShadow = false
    base.add(collar)

    const outer = new Mesh(new TorusGeometry(r, r * 0.048, 8, isMobile ? 28 : 40), ringGunmetalMat)
    const mid = new Mesh(new TorusGeometry(r * 0.79, r * 0.042, 8, isMobile ? 24 : 36), ringBrassMat)
    const inner = new Mesh(new TorusGeometry(r * 0.58, r * 0.036, 7, isMobile ? 20 : 30), ringBronzeMat)
    outer.castShadow = outer.receiveShadow = false
    mid.castShadow = mid.receiveShadow = false
    inner.castShadow = inner.receiveShadow = false
    base.add(outer)
    outer.add(mid)
    mid.add(inner)
    gyroRings.push({ base, baseY: ay, emergeDelay: emergeDelayFor(ax), outer, mid, inner, phase: astro.phase })

    nixies.push({
      position: new Vector3(ax, ay, az),
      quat: new Quaternion(),
      radius: r * 0.24,
      length: r * 0.46,
    })
  }

  // South flank (choice, z > 0): Grand Clockwork Pendulum & Escapement Arches.
  const pendulumSpecs: PendulumSpec[] = [
    { pivot: [25.0, meadowSurfaceAt(25.0, 14.5) + 8.2, 14.5], yaw: Math.PI / 2 - 0.36, length: 5.8, bobRadius: 0.92, archHeight: 8.2, freq: 1.05, mobileKeep: true, phase: 0.2 },
    { pivot: [4.0, meadowSurfaceAt(4.0, 22.0) + 11.5, 22.0], yaw: Math.PI / 2 - 0.22, length: 8.2, bobRadius: 1.32, archHeight: 11.5, freq: 0.82, mobileKeep: false, phase: 1.5 },
  ]
  const pendulums: { pivotGroup: Group, pivot: Group, baseY: number, emergeDelay: number, freq: number, phase: number }[] = []
  for (const pend of pendulumSpecs) {
    if (isMobile && !pend.mobileKeep)
      continue
    const [px, py, pz] = pend.pivot
    const arch = group(staticFrame, px, py, pz)
    arch.rotation.y = pend.yaw
    const halfSpan = pend.bobRadius * 2.4
    const legDrop = pend.archHeight + 2.2
    for (const side of [-1, 1]) {
      m.beam(arch, METAL_COLORS.gunmetalDark, [0, 0, side * 0.35], [side * halfSpan, -legDrop, side * 0.35], pend.bobRadius * 0.24).castShadow = false
      m.beam(arch, METAL_COLORS.bronzeDark, [side * halfSpan * 0.48, -legDrop * 0.45, side * 0.35], [side * halfSpan * 0.82, -legDrop * 0.45, -side * 0.35], pend.bobRadius * 0.1).castShadow = false
    }
    m.box(arch, METAL_COLORS.brassDark, [0, 0.14, 0], [halfSpan * 0.9, 0.42, 1.05]).castShadow = false
    m.batch(arch)

    const baseY = meadowSurfaceAt(px, pz) + 0.14
    ripples.push({
      position: new Vector3(px, baseY, pz),
      radius: Math.max(4.0, pend.bobRadius * 3.8),
    })
    const contactQuat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)
    halos.push({
      position: new Vector3(px, baseY + 0.04, pz),
      quat: contactQuat,
      radius: Math.max(1.6, pend.bobRadius * 1.9),
      color: HALO_CYAN,
    })

    const pivot = group(dynamicGroup, px, py, pz)
    pivot.rotation.y = pend.yaw
    const armHolder = group(pivot)
    const rod = new Mesh(new CylinderGeometry(pend.bobRadius * 0.08, pend.bobRadius * 0.08, pend.length, 8), ringGunmetalMat)
    rod.position.set(0, -pend.length / 2, 0)
    rod.castShadow = rod.receiveShadow = false
    const bob = new Mesh(new CylinderGeometry(pend.bobRadius, pend.bobRadius, pend.bobRadius * 0.24, 24), ringBrassMat)
    bob.rotation.x = Math.PI / 2
    bob.position.set(0, -pend.length, 0)
    bob.castShadow = bob.receiveShadow = false
    armHolder.add(rod, bob)
    pendulums.push({ pivotGroup: pivot, pivot: armHolder, baseY: py, emergeDelay: emergeDelayFor(px), freq: pend.freq, phase: pend.phase })

    const pQuat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), pend.yaw)
    nixies.push({
      position: new Vector3(px, py, pz),
      quat: pQuat,
      radius: pend.bobRadius * 0.26,
      length: 0.9,
    })
  }

  // Batch static gunmetal/brass frame once.
  const batchedFrame = m.batch(staticFrame)
  if (batchedFrame)
    batchedFrame.castShadow = batchedFrame.receiveShadow = false

  // Nixie-amber axle cores (InstancedMesh, keepColor).
  const nixieMat = makeNixieCoreMaterial()
  const nixieGeo = new CylinderGeometry(1, 1, 1, 12)
  nixieGeo.rotateX(Math.PI / 2)
  const nixieMesh = new InstancedMesh(nixieGeo, nixieMat, Math.max(1, nixies.length))
  nixieMesh.name = 'ClockworkNixieCores'
  nixieMesh.castShadow = nixieMesh.receiveShadow = false
  nixieMesh.frustumCulled = false
  nixieMesh.count = nixies.length
  for (let i = 0; i < nixies.length; i++) {
    const n = nixies[i]
    tmpScale.set(n.radius, n.radius, n.length)
    tmpMatrix.compose(n.position, n.quat, tmpScale)
    nixieMesh.setMatrixAt(i, tmpMatrix)
  }
  nixieMesh.instanceMatrix.needsUpdate = true
  glowLayer.add(nixieMesh)

  // Luminous calibration halo rings (InstancedMesh, keepColor).
  const haloMat = makeCalibrationHaloMaterial()
  const haloGeo = new RingGeometry(0.92, 1.0, isMobile ? 32 : 48)
  const haloMesh = new InstancedMesh(haloGeo, haloMat, Math.max(1, halos.length))
  haloMesh.name = 'ClockworkCalibrationHalos'
  haloMesh.castShadow = haloMesh.receiveShadow = false
  haloMesh.frustumCulled = false
  haloMesh.renderOrder = 2
  haloMesh.count = halos.length
  for (let i = 0; i < halos.length; i++) {
    const h = halos[i]
    tmpScale.set(h.radius, h.radius, 1)
    tmpMatrix.compose(h.position, h.quat, tmpScale)
    haloMesh.setMatrixAt(i, tmpMatrix)
    tmpColor.set(h.color)
    haloMesh.setColorAt(i, tmpColor)
  }
  haloMesh.instanceMatrix.needsUpdate = true
  if (haloMesh.instanceColor)
    haloMesh.instanceColor.needsUpdate = true
  glowLayer.add(haloMesh)

  // Expanding luminous surface ripples beneath floating gear clusters & hero devices.
  const rippleMat = makeSurfaceRippleMaterial()
  const rippleGeo = new PlaneGeometry(2, 2)
  rippleGeo.rotateX(-Math.PI / 2)
  const rippleMesh = new InstancedMesh(rippleGeo, rippleMat, Math.max(1, ripples.length))
  rippleMesh.name = 'ClockworkRipples'
  rippleMesh.castShadow = rippleMesh.receiveShadow = false
  rippleMesh.frustumCulled = false
  rippleMesh.renderOrder = 2
  rippleMesh.count = ripples.length
  const identityQuat = new Quaternion()
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i]
    tmpScale.set(rp.radius, 1, rp.radius)
    tmpMatrix.compose(rp.position, identityQuat, tmpScale)
    rippleMesh.setMatrixAt(i, tmpMatrix)
  }
  rippleMesh.instanceMatrix.needsUpdate = true
  glowLayer.add(rippleMesh)

  // Low-lying drifting cloud-sea veil (white OP clouds by day, deep astral mist by night).
  const cloudSeaMat = makeCloudSeaMaterial()
  const cloudSeaGroup = group(glowLayer)
  cloudSeaGroup.name = 'ClockworkCloudSea'
  const cloudSegs = isMobile ? 20 : 32
  for (const sign of [-1, 1] as const) {
    const sheetGeo = new PlaneGeometry(88, 42.8, cloudSegs, Math.round(cloudSegs * 0.55))
    sheetGeo.rotateX(-Math.PI / 2)
    const sheet = new Mesh(sheetGeo, cloudSeaMat)
    sheet.position.set(12, -0.35, sign * 24.6)
    sheet.castShadow = sheet.receiveShadow = false
    sheet.renderOrder = 1
    cloudSeaGroup.add(sheet)
  }

  // Twin Worldline Convergence Light Pillars rising from the colossal Band 4 titan hubs.
  const pillarMat = makeConvergencePillarMaterial()
  const pillarGroup = group(glowLayer)
  pillarGroup.name = 'ClockworkPillars'
  for (const sign of [-1, 1] as const) {
    const pillar = new Mesh(new CylinderGeometry(0.45, 1.15, 36, 16, 1, true), pillarMat)
    pillar.position.set(-21.5, 14.5, sign * 25.5)
    pillar.castShadow = pillar.receiveShadow = false
    pillar.renderOrder = 2
    pillarGroup.add(pillar)
  }

  // Rising Nixie-amber mechanical sparks drifting up between the floating gear trains.
  const sparkMat = makeMechanicalSparkMaterial()
  const sparkCount = isMobile ? 28 : 64
  const sparkGeo = new OctahedronGeometry(0.14, 0)
  const sparkMesh = new InstancedMesh(sparkGeo, sparkMat, sparkCount)
  sparkMesh.name = 'ClockworkSparks'
  sparkMesh.castShadow = sparkMesh.receiveShadow = false
  sparkMesh.frustumCulled = false
  sparkMesh.renderOrder = 3
  const sparkRng = randomSource(202701)
  for (let i = 0; i < sparkCount; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const sx = -24 + sparkRng() * 62
    const sz = side * (5 + sparkRng() * 27)
    const sy = meadowSurfaceAt(sx, sz) + 0.8 + sparkRng() * 6.5
    const s = 0.65 + sparkRng() * 0.9
    tmpObj.position.set(sx, sy, sz)
    tmpObj.rotation.set(sparkRng() * Math.PI, sparkRng() * Math.PI, sparkRng() * Math.PI)
    tmpObj.scale.set(s, s * 1.4, s)
    tmpObj.updateMatrix()
    sparkMesh.setMatrixAt(i, tmpObj.matrix)
  }
  sparkMesh.instanceMatrix.needsUpdate = true
  glowLayer.add(sparkMesh)

  function applyDynamicPose(baseTime: number, vis: number, reduced: boolean) {
    const tickedTime = reduced ? baseTime : escapementClock(baseTime)
    for (const { mesh, records } of gearMeshes) {
      for (let i = 0; i < records.length; i++) {
        const g = records[i]
        const clusterTime = reduced ? 0 : baseTime + g.tickWeight * (tickedTime - baseTime)
        const angle = g.basePhase + clusterTime * g.speed
        const localVis = reduced ? 1 : smooth((vis - g.emergeDelay) / 0.45)
        const yOffset = -5.2 * (1 - localVis)
        const scaleMul = 0.86 + 0.14 * localVis
        tmpSpin.setFromAxisAngle(tmpZAxis, angle)
        tmpObj.position.set(g.position.x, g.position.y + yOffset, g.position.z)
        tmpObj.quaternion.copy(g.clusterQuat).multiply(tmpSpin)
        const s = g.radius * scaleMul
        tmpObj.scale.set(s, s, s)
        tmpObj.updateMatrix()
        mesh.setMatrixAt(i, tmpObj.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    for (const dial of clockHands) {
      const localVis = reduced ? 1 : smooth((vis - dial.emergeDelay) / 0.45)
      dial.pivotGroup.position.y = dial.baseY - 5.2 * (1 - localVis)
      dial.hourPivot.rotation.z = -(dial.phase + baseTime * 0.045)
      dial.minutePivot.rotation.z = -(dial.phase * 3.1 + tickedTime * 0.09)
      dial.secondPivot.rotation.z = -(dial.phase * 5.3 + tickedTime * ((Math.PI * 2) / 60))
    }

    for (const gyro of gyroRings) {
      const localVis = reduced ? 1 : smooth((vis - gyro.emergeDelay) / 0.45)
      gyro.base.position.y = gyro.baseY - 5.2 * (1 - localVis)
      gyro.outer.rotation.set(0.25 + baseTime * 0.14 + gyro.phase, baseTime * 0.22, 0.1)
      gyro.mid.rotation.set(baseTime * 0.28, -baseTime * 0.18 + gyro.phase, 0.32)
      gyro.inner.rotation.set(-baseTime * 0.36 + gyro.phase, baseTime * 0.26, baseTime * 0.14)
    }

    for (const pend of pendulums) {
      const localVis = reduced ? 1 : smooth((vis - pend.emergeDelay) / 0.45)
      pend.pivotGroup.position.y = pend.baseY - 5.2 * (1 - localVis)
      pend.pivot.rotation.z = Math.sin(baseTime * pend.freq + pend.phase) * 0.3
    }
  }

  // Initialize static pose immediately so bounds tests & initial frames are valid.
  applyDynamicPose(0, 1, true)
  let reducedPoseApplied = true
  let lastT = 0
  let lastPoseT = 0
  let extraPhase = 0
  let nightBlend = 0

  return (t: number, game: Journey, reveal: number, reduced: boolean) => {
    const vis = smooth((reveal - 0.15) / 0.85)
    clockwork.visible = vis > 0.001
    if (!clockwork.visible)
      return

    const nightTarget = Number(game.nightMode)
    const surge = reduced ? 0 : game.pulse('divergenceMeter', 2.2)
    clockwork.position.y = 0
    if (reduced) {
      nightBlend = nightTarget
      lastT = t
      lastPoseT = t
      extraPhase = 0
      if (!reducedPoseApplied) {
        applyDynamicPose(0, 1, true)
        reducedPoseApplied = true
      }
    }
    else {
      if (t === 0 || t < lastT) {
        lastT = t
        lastPoseT = t
        extraPhase = 0
        nightBlend = nightTarget
      }
      else {
        const dt = Math.min(0.1, t - lastT)
        lastT = t
        let surgeVel = 0
        if (surge > 0.001) {
          const progress = 1 - surge
          if (progress < 0.16)
            surgeVel = -2.4 * Math.sin((progress / 0.16) * Math.PI)
          else if (progress < 0.72)
            surgeVel = 6.5 * Math.sin(((progress - 0.16) / 0.56) * Math.PI)
          else
            surgeVel = 0.8 * (1 - (progress - 0.72) / 0.28)
        }
        extraPhase += dt * (surgeVel + game.boundaryIntensity * 1.35)
        nightBlend += (nightTarget - nightBlend) * Math.min(1, dt * 3.0)
      }
      reducedPoseApplied = false
      const interval = isMobile && vis >= 0.99 && surge <= 0.001
        ? (game.x > 74 ? 0.048 : game.x > 58 ? 0.032 : 0)
        : 0
      if (interval === 0 || t === 0 || t < lastPoseT || t - lastPoseT >= interval) {
        lastPoseT = t
        applyDynamicPose(t + extraPhase, vis, false)
      }
    }

    tmpWorld.set(game.x, game.y, game.z)
    rimUniforms.uRimNight.value = nightBlend
    rimUniforms.uRimSurge.value = surge
    rimUniforms.uRimReveal.value = vis
    for (const mat of [nixieMat, haloMat, rippleMat, cloudSeaMat, pillarMat, sparkMat]) {
      mat.uniforms.uTime.value = reduced ? 0 : t
      mat.uniforms.uReveal.value = vis
      mat.uniforms.uPlayer.value.copy(tmpWorld)
      mat.uniforms.uPressure.value = game.boundaryIntensity
      mat.uniforms.uSurge.value = surge
      mat.uniforms.uNight.value = nightBlend
      mat.uniforms.uReduced.value = Number(reduced)
    }
  }
}
