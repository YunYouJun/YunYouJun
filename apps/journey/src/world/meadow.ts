import type { Group, Material, Object3D, Vector3 } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import { Color, CylinderGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three'
import { clamp, cottageBounds, cottageLocal, divergenceMeterSpot, ground, landmarks, meadowSurfaceAt, meadowTodoSpot, meadowWestWall, smooth } from '../game/level'
import { Garden } from './art'
import { makeWorldlineClockwork } from './clockwork'
import { makeDivergenceMeter } from './divergenceMeter'
import { buildMyHomeExterior } from './homeExterior'
import { freezeStaticSubtree } from './matrixUpdate'
import { makeMeadowAtmosphere } from './meadowAtmosphere'
import { makeMeadowDecor, meadowDecorSpots } from './meadowDecor'
import { makeMeadowRelief } from './meadowRelief'
import { group, randomSource } from './models'
import { desktopQuality } from './quality'
import { fence } from './trail'
import { buildAiGrassCharm, buildYunPadDiorama, buildYunTodoGlassIcon, buildYunTodoStand } from './workEggs'
import { makeWorldlines } from './worldlines'

const amber = '#925437'
const plaster = '#fff3d5'

function windmill(m: Models, root: Group) {
  root.rotation.y = -1.03
  m.mesh(root, new CylinderGeometry(1.01, 1.78, 6.08, 16), plaster, [0, 2.68, 0])
  m.mesh(root, new CylinderGeometry(0.038, 1.55, 1.83, 16), '#505974', [0, 6.57, 0])
  m.box(root, amber, [0, 0.96, 1.58], [0.96, 2.07, 0.26])
  m.beam(root, '#a87356', [0, 5.43, 0.33], [0, 5.43, 2.02], 0.15)
  const sails = group(root, 0, 5.43, 2.16)
  m.ball(sails, amber, [0, 0, 0], [0.32, 0.32, 0.25])
  for (let i = 0; i < 4; i++) {
    const blade = group(sails)
    blade.rotation.z = Math.PI * i / 2
    m.box(blade, '#9d6341', [0, 2.28, 0], [0.175, 4.56, 0.18])
    m.box(blade, '#ffe2ae', [-0.49, 2.96, 0], [0.86, 3.16, 0.068])
    m.box(blade, amber, [-0.93, 2.96, 0], [0.074, 3.17, 0.088])
    for (let j = 0; j <= 7; j++)
      m.box(blade, '#bc7a56', [-0.46, 1.38 + j * 0.449, 0], [0.95, 0.055, 0.115])
    m.batch(blade)
  }
  m.batch(root)
  return sails
}

function segmentDistance(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const abx = bx - ax
  const abz = bz - az
  const lenSq = abx * abx + abz * abz
  const t = lenSq > 1e-8 ? clamp(((px - ax) * abx + (pz - az) * abz) / lenSq) : 0
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t))
}

function softTrail(d: number, halfWidth: number, feather: number) {
  return 1 - smooth((d - halfWidth) / feather)
}

function path(x: number, z: number) {
  const entry = softTrail(segmentDistance(x, z, 45.8, 0, 52.0, 0.2), 0.72, 0.62)
  const se = Math.max(
    softTrail(segmentDistance(x, z, 51.4, 0.2, 53.2, 3.6), 0.56, 0.58),
    softTrail(segmentDistance(x, z, 53.2, 3.6, 59.5, 7.6), 0.52, 0.56),
    softTrail(segmentDistance(x, z, 59.5, 7.6, 66.2, 10.6), 0.52, 0.56),
    softTrail(Math.hypot(x - 67.0, z - 11.1), 1.35, 0.95),
    softTrail(segmentDistance(x, z, 66.8, 12.2, 69.4, 17.4), 0.36, 0.44),
  )
  const ne = Math.max(
    softTrail(segmentDistance(x, z, 51.2, 0.0, 51.5, -3.5), 0.54, 0.54),
    softTrail(segmentDistance(x, z, 51.5, -3.5, 63.5, -10.2), 0.48, 0.56),
    softTrail(segmentDistance(x, z, 63.5, -10.2, 76.5, -16.8), 0.44, 0.54),
    softTrail(segmentDistance(x, z, 76.5, -16.8, 85.5, -21.5), 0.42, 0.52),
  )
  return Math.max(entry, se, ne)
}

function terrain(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const [segX, segZ] = quality.terrainSegments
  const mesh = new PlaneGeometry(188, 152, segX, segZ)
  mesh.rotateX(-Math.PI / 2)
  mesh.translate(62, 0, 0)
  const random = randomSource(50)
  const points = mesh.attributes.position
  const colours = new Float32BufferAttribute(new Float32Array(points.count * 3), 3)
  const shady = new Color('#2b8268')
  const spring = new Color('#62b24b')
  const light = new Color('#bfd45f')
  const sand = new Color('#dfc99c')
  const colour = new Color()
  for (let i = 0; i < points.count; i++)
    points.setY(i, meadowSurfaceAt(points.getX(i), points.getZ(i)))

  // Reuse the height grid for a roughly three-metre contour sample on both LODs.
  const stride = segX + 1
  const dx = Math.round(3 * segX / 188)
  const dz = Math.round(3 * segZ / 152) * stride
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const z = points.getZ(i)
    const bank = smooth((46 - x) / 4)
    const y = points.getY(i)
    const west = i % stride >= dx ? points.getY(i - dx) : y
    const east = i % stride + dx < stride ? points.getY(i + dx) : y
    const north = i >= dz ? points.getY(i - dz) : y
    const south = i + dz < points.count ? points.getY(i + dz) : y
    const contour = y - (west + east + north + south) / 4
    const h = clamp(
      0.48 + contour * 0.68 + (east - west) * 0.09
      + 0.24 * Math.cos(x * 0.11 + z * 0.09)
      + 0.16 * Math.sin(x * 0.065 - z * 0.13)
      + 0.08 * Math.cos(x * 0.27 - z * 0.21)
      + 0.03 * (random() - 0.5),
    )
    const track = path(x, z) * (1 - bank)
    if (h < 0.5)
      colour.copy(shady).lerp(spring, h * 2)
    else
      colour.copy(spring).lerp(light, h * 2 - 1)
    colour.lerp(sand, track).multiplyScalar(0.97 + 0.045 * random() - 0.76 * track * (1 - track))
    colours.setXYZ(i, colour.r, colour.g, colour.b)
  }
  mesh.setAttribute('color', colours)
  mesh.computeVertexNormals()

  // Use the same triangle diagonal and barycentric weights as PlaneGeometry.
  function turfAt(x: number, z: number) {
    const u = (x + 32) * segX / 188
    const v = (z + 76) * segZ / 152
    const i = Math.floor(u) + Math.floor(v) * stride
    const a = u % 1
    const b = v % 1
    const far = a + b > 1
    const result = new Color().fromBufferAttribute(colours, far ? i + stride + 1 : i)
    result.multiplyScalar(Math.abs(1 - a - b))
    result.add(new Color().fromBufferAttribute(colours, i + 1).multiplyScalar(far ? 1 - b : a))
    result.add(new Color().fromBufferAttribute(colours, i + stride).multiplyScalar(far ? 1 - a : b))
    return result
  }
  const cloudClock = { value: 0 }
  const wlNight = { value: 0 }
  const wlReveal = { value: 0 }
  const wlSurge = { value: 0 }
  const wlShock = { value: 0 }
  const wlReduced = { value: 0 }
  let nightBlend = 0
  let lastTime = 0
  const material = new MeshLambertMaterial({ vertexColors: true, map: art.turf })
  material.customProgramCacheKey = () => 'meadow-terrain'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCloudTime = cloudClock
    shader.uniforms.uWlNight = wlNight
    shader.uniforms.uWlReveal = wlReveal
    shader.uniforms.uWlSurge = wlSurge
    shader.uniforms.uWlShock = wlShock
    shader.uniforms.uWlReduced = wlReduced
    shader.vertexShader = `varying vec2 vMeadowPos;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
        vMeadowPos = position.xz;`,
    )
    shader.fragmentShader = `
      uniform float uCloudTime;
      uniform float uWlNight;
      uniform float uWlReveal;
      uniform float uWlSurge;
      uniform float uWlShock;
      uniform float uWlReduced;
      varying vec2 vMeadowPos;
      float wlHash(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      ${shader.fragmentShader}`
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pigment = texture2D(map, vMapUv).rgb;
        float grain = dot(pigment, vec3(.3,.62,.08));
        diffuseColor.rgb *= .78 + .32 * grain;
        vec2 cloudUv = vMeadowPos * 0.042 + vec2(-uCloudTime * 0.038, uCloudTime * 0.016);
        float c1 = sin(cloudUv.x * 2.1 + sin(cloudUv.y * 1.7)) * cos(cloudUv.y * 1.9 - cos(cloudUv.x * 1.3));
        float c2 = sin(cloudUv.x * 3.7 - cloudUv.y * 2.6 + 1.4);
        float cloudShadow = smoothstep(0.18, 0.78, c1 * 0.68 + c2 * 0.32);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.76, 0.87, 0.96), cloudShadow * 0.34);
        float wave = sin(dot(vMeadowPos, vec2(.68, .49)) + uCloudTime * 1.55);
        vec3 slopeNormal = transformDirectionByInverseViewMatrix(normalize(vNormal), viewMatrix);
        float slope = dot(slopeNormal, normalize(vec3(6.,12.,5.)));
        diffuseColor.rgb *= mix(vec3(.78,.91,1.), vec3(1.06,1.02,.94), smoothstep(.69,.89,slope));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.44,.76,1.25), uWlNight)
          * (1. + vec3(.26,.115,.045) * smoothstep(.55, 1., wave));
        float absZ = abs(vMeadowPos.y);
        float sEdge = max(0.0, absZ - 2.25);
        float westWall = 46.1 + 0.18 * sEdge * smoothstep(0.0, 4.5, sEdge);
        float shoreNoise = 0.65 * sin(vMeadowPos.y * 0.42 + vMeadowPos.x * 0.17) + 0.35 * cos(vMeadowPos.y * 0.85 - vMeadowPos.x * 0.23);
        float westSide = smoothstep(westWall + 1.8 + shoreNoise, westWall - 3.6 + shoreNoise, vMeadowPos.x);
        float offTrail = smoothstep(2.35, 5.2, absZ);
        float wlMask = westSide * offTrail * uWlReveal;
        if (wlMask > 0.001) {
          float motion = 1.0 - step(0.5, uWlReduced);
          vec2 drift = vec2(-uCloudTime * 0.045 * motion, uCloudTime * 0.02 * motion);
          float mistA = 0.5 + 0.5 * sin(vMeadowPos.x * 0.09 + drift.x + cos(vMeadowPos.y * 0.08 + drift.y));
          float mistB = 0.5 + 0.5 * cos(vMeadowPos.x * 0.16 - vMeadowPos.y * 0.13 + drift.y * 1.4);
          vec3 dayBase = mix(vec3(0.843, 0.914, 0.973), vec3(0.961, 0.980, 1.0), mistA * 0.6 + mistB * 0.4);
          float abyssDepth = smoothstep(46.0, 4.0, vMeadowPos.x);
          vec3 nightBase = mix(vec3(0.027, 0.063, 0.149), vec3(0.019, 0.043, 0.110), abyssDepth);
          vec3 wlBase = mix(dayBase, nightBase, uWlNight);
          diffuseColor.rgb = mix(diffuseColor.rgb, wlBase, wlMask);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (wlMask > 0.001) {
          float motion = 1.0 - step(0.5, uWlReduced);
          vec2 rel = vMeadowPos - vec2(46.1, 0.0);
          float rad = length(rel);
          float ang = atan(rel.y, rel.x);
          float majorRing = 1.0 - smoothstep(0.0, 0.09, abs(fract(rad / 6.0 + 0.5) - 0.5) * 6.0);
          float minorRing = 1.0 - smoothstep(0.0, 0.045, abs(fract(rad / 2.0 + 0.5) - 0.5) * 2.0);
          float spokeDist = abs(fract((ang + 3.14159265) / 6.2831853 * 24.0 + 0.5) - 0.5) * (6.2831853 / 24.0) * rad;
          float spokes = (1.0 - smoothstep(0.0, 0.055, spokeDist)) * smoothstep(3.5, 6.5, rad);
          float gridX = 1.0 - smoothstep(0.0, 0.04, abs(fract(vMeadowPos.x / 3.0 + 0.5) - 0.5) * 3.0);
          float gridZ = 1.0 - smoothstep(0.0, 0.04, abs(fract(vMeadowPos.y / 3.0 + 0.5) - 0.5) * 3.0);
          float fineGrid = max(gridX, gridZ);
          float shoreRim = 4.0 * wlMask * (1.0 - wlMask);
          float shorePulse = 0.85 + 0.15 * sin(uCloudTime * 1.9 * motion + vMeadowPos.y * 0.25);
          float scanPos = fract(rad * 0.035 - uCloudTime * 0.14 * motion);
          float scanWave = smoothstep(0.84, 0.99, scanPos) * (0.45 + 0.85 * uWlSurge);
          vec3 dayLift = vec3(0.20, 0.24, 0.28) * (0.85 + 0.15 * sin(vMeadowPos.x * 0.07 + vMeadowPos.y * 0.05));
          vec3 dayLines = vec3(0.239, 0.620, 0.851) * (majorRing * 0.50 + minorRing * 0.18 + spokes * 0.26 + fineGrid * 0.16 + scanWave * 0.30)
            + vec3(0.839, 0.667, 0.298) * (majorRing * 0.24 + shoreRim * 0.38 * shorePulse);
          vec3 nightLines = vec3(0.322, 0.749, 1.0) * (majorRing * 0.62 + minorRing * 0.2 + spokes * 0.28 + fineGrid * 0.14 + scanWave * 0.45)
            + vec3(1.0, 0.612, 0.220) * (majorRing * 0.34 + shoreRim * 0.65 * shorePulse + uWlSurge * 0.28 * minorRing);
          if (uWlShock > 0.001) {
            float dMeter = length(vMeadowPos - vec2(51.2, -3.8));
            float shockRad = uWlShock * 95.0;
            float shockRing = (1.0 - smoothstep(0.0, 3.6, abs(dMeter - shockRad))) * (1.0 - smoothstep(0.75, 1.0, uWlShock));
            vec3 shockTint = mix(vec3(1.0, 0.612, 0.220), vec3(0.78, 0.94, 1.0), 0.35);
            dayLines += shockTint * shockRing * 0.85;
            nightLines += shockTint * shockRing * 1.15;
          }
          if (uWlNight > 0.01) {
            vec2 starCell = floor(vMeadowPos * 0.65);
            vec2 starF = fract(vMeadowPos * 0.65) - 0.5;
            float starSeed = wlHash(starCell);
            if (starSeed > 0.915) {
              vec2 starOff = (vec2(wlHash(starCell + 1.7), wlHash(starCell + 4.3)) - 0.5) * 0.55;
              float starD = length(starF - starOff);
              float twinkle = 0.65 + 0.35 * sin(uCloudTime * 2.8 * motion + starSeed * 31.4);
              float starDot = (1.0 - smoothstep(0.02, 0.14, starD)) * twinkle;
              vec3 starTint = starSeed > 0.96 ? vec3(1.0, 0.84, 0.58) : vec3(0.76, 0.92, 1.0);
              nightLines += starTint * starDot * 0.85;
            }
          }
          totalEmissiveRadiance += mix(dayLift + dayLines, nightLines, uWlNight) * wlMask;
        }`)
  }
  m.mesh(root, mesh, material, [0, 0, 0]).castShadow = false
  function updateClouds(time: number, game: Journey, reveal: number, reduced: boolean) {
    cloudClock.value = reduced ? 0 : time
    const nightTarget = Number(game.nightMode)
    if (reduced || game.time === 0 || time < lastTime) {
      nightBlend = nightTarget
      lastTime = time
    }
    else {
      const dt = Math.min(0.1, time - lastTime)
      lastTime = time
      nightBlend += (nightTarget - nightBlend) * Math.min(1, dt * 2.8)
    }
    wlNight.value = nightBlend
    wlReveal.value = smooth((reveal - 0.15) / 0.85)
    wlSurge.value = reduced ? 0 : game.pulse('divergenceMeter', 2.2)
    wlShock.value = wlSurge.value > 0.001 ? smooth((1.0 - wlSurge.value - 0.1) / 0.85) : 0
    wlReduced.value = Number(reduced)
    return nightBlend
  }
  return { updateClouds, turfAt }
}

// Separating axes of a segment and a rectangle: the two wall normals
// and the perpendicular to the sightline. Preserve both finite endpoints.
function clearance(x: number, z: number, dx: number, dz: number, w: number, d: number) {
  const side = Math.abs(x * dz - z * dx) - w * Math.abs(dz) - d * Math.abs(dx)
  return Math.max(
    Math.abs(x + dx / 2) - Math.abs(dx / 2) - w,
    Math.abs(z + dz / 2) - Math.abs(dz / 2) - d,
    side / Math.max(0.001, Math.hypot(dx, dz)),
  )
}

function fadeSurface(building: Group, exclude?: Object3D) {
  const opaque = new MeshLambertMaterial({ vertexColors: true })
  const fade = new MeshLambertMaterial({ vertexColors: true, alphaHash: true })
  const solidMeshes: Mesh[] = []
  const preserved = new Map<Material, number>()
  const walk = (node: Object3D) => {
    if (node === exclude)
      return
    if (node instanceof Mesh) {
      if (node.userData.preserveMaterial && !Array.isArray(node.material)) {
        node.material.transparent = true
        if (!preserved.has(node.material))
          preserved.set(node.material, node.material.opacity)
      }
      else {
        node.material = opaque
        solidMeshes.push(node)
      }
    }
    for (const child of node.children)
      walk(child)
  }
  walk(building)
  if (solidMeshes.length > 0)
    solidMeshes[0].userData.extraMaterials = [fade]
  let isFading = false
  return (alpha: number) => {
    const shouldFade = alpha < 0.99
    if (shouldFade !== isFading) {
      const nextMat = shouldFade ? fade : opaque
      for (const mesh of solidMeshes)
        mesh.material = nextMat
      isFading = shouldFade
    }
    if (shouldFade)
      fade.opacity = alpha
    for (const [material, baseOpacity] of preserved)
      material.opacity = baseOpacity * alpha
  }
}

function cottageOccluder(building: Group, eaves: Group) {
  const setWall = fadeSurface(building, eaves)
  const setRoof = fadeSurface(eaves)
  return (game: Journey, eye: Vector3) => {
    const head = cottageLocal(game.x, game.z)
    const camera = cottageLocal(eye.x, eye.z)
    const dx = camera.x - head.x
    const dz = camera.z - head.z
    const len = Math.hypot(dx, dz)
    const step = len > 0.001 ? Math.min(0.14, 0.36 / len) : 0
    const sx = head.x + dx * step
    const sz = head.z + dz * step
    const rx = dx * (1 - step)
    const rz = dz * (1 - step)
    // Start the sightline just ahead of the hero toward the camera so a
    // house standing cleanly behind the player never dithers into speckles.
    const { halfWidth, halfDepth, scale } = cottageBounds
    const above = smooth((Math.min(eye.y, game.y + 1.18) - building.position.y - 6.05 * scale) / 0.4)
    const wallGap = clearance(sx, sz, rx, rz, 2.46 * scale, 1.95 * scale)
    const roofGap = clearance(sx, sz, rx, rz, halfWidth, halfDepth)
    const wallAlpha = Math.max(above, smooth((wallGap - 0.14) / 0.24))
    const roofAlpha = Math.max(above, smooth((roofGap - 0.02) / 0.14))
    const wallOut = wallAlpha >= 0.95 ? 1 : wallAlpha
    const roofOut = roofAlpha >= 0.95 ? 1 : roofAlpha
    setWall(wallOut)
    setRoof(roofOut)
    building.visible = Math.max(wallOut, roofOut) > 0.01
  }
}

function occluder(building: Group, radius: number) {
  const opaque = new MeshLambertMaterial({ vertexColors: true })
  const fade = new MeshLambertMaterial({ vertexColors: true, alphaHash: true })
  const meshes: Mesh[] = []
  building.traverse((part) => {
    if (part instanceof Mesh) {
      part.material = opaque
      meshes.push(part)
    }
  })
  if (meshes.length > 0)
    meshes[0].userData.extraMaterials = [fade]
  let isFading = false
  return (game: Journey, eye: Vector3) => {
    const dx = eye.x - game.x
    const dz = eye.z - game.z
    const x = building.position.x - game.x
    const z = building.position.z - game.z
    const t = clamp((x * dx + z * dz) / (dx * dx + dz * dz))
    const distance = Math.hypot(x - dx * t, z - dz * t)
    const alpha = 1 - smooth(t * 6) * (1 - smooth((distance - radius) / 1.12))
    const shouldFade = alpha < 0.99
    if (shouldFade !== isFading) {
      const nextMat = shouldFade ? fade : opaque
      for (const mesh of meshes)
        mesh.material = nextMat
      isFading = shouldFade
    }
    if (shouldFade)
      fade.opacity = alpha
    building.visible = alpha > 0.01
  }
}

export function makeMeadow(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const { updateClouds, turfAt } = terrain(m, root, art, quality)
  const random = randomSource(1106)
  const garden = new Garden()
  const rocks = group(root)
  const [home, mill, peach] = landmarks
  const farm = group(root, home.x, ground(home.x, home.z), home.z)
  farm.scale.setScalar(cottageBounds.scale)
  const { roof, update: updateHome } = buildMyHomeExterior(m, farm)
  const padRoot = group(root, 68.2, ground(68.2, 8.2), 8.2)
  padRoot.rotation.y = cottageBounds.yaw
  padRoot.scale.setScalar(1.12)
  const animateYardPad = buildYunPadDiorama(m, padRoot)
  if (quality.mobile) {
    padRoot.traverse((child) => {
      if (child instanceof Mesh)
        child.castShadow = false
    })
  }
  const yardAiCharms = (
    [
      ['codex', 66.5, 7.7, 0.25],
      ['claude', 67.3, 6.8, -0.18],
      ['gemini', 69.5, 7.3, -0.28],
    ] as const
  ).map(([kind, x, z, yaw]) => {
    const holder = group(root, x, ground(x, z), z)
    holder.rotation.y = yaw
    const animate = buildAiGrassCharm(m, holder, kind, 0.68)
    if (quality.mobile) {
      holder.traverse((child) => {
        if (child instanceof Mesh)
          child.castShadow = false
      })
    }
    return animate
  })
  const tower = group(root, mill.x, ground(mill.x, mill.z), mill.z)
  tower.scale.setScalar(0.74)
  const sails = windmill(m, tower)
  sails.userData.dynamic = true
  const showHome = cottageOccluder(farm, roof)
  const showMill = occluder(tower, 1.88)

  function tree(x: number, z: number, size: number, flower = false) {
    garden.place(flower ? 4 : 5, x, ground(x, z) - 0.18, z, size, 0, 0.92 + random() * 0.13)
  }
  // Keep only soft distant horizon-rim billboard trees; playable meadow hills use sculpted 3D trees.
  for (let i = 0; i < 108; i++) {
    const x = 55 + random() * 89
    const z = random() * 121 - 60
    if ((Math.abs(z) > 47 || x > 114) && random() < 0.55)
      tree(x, z, 3.26 + random() * 5.8)
  }
  for (const [x, z, l, a] of [[65.5, 7.1, 3, -1.3], [66.2, 14.7, 4.8, -1.83], [81, -24, 5.8, -1.51]]) {
    const rail = group(root, x, ground(x, z), z)
    rail.rotation.y = a
    rail.rotation.z = Math.atan((ground(x + l * Math.cos(a), z - l * Math.sin(a)) - rail.position.y) / l)
    fence(m, rail, l)
    m.batch(rail)
  }
  for (let i = 0; i < 28; i++) {
    const x = 48.8 + random() * 66
    const z = (random() - 0.5) * 93
    if (path(x, z) > 0.14)
      continue
    if (Math.hypot(x - meadowTodoSpot.x, z - meadowTodoSpot.z) < 3.8)
      continue
    if (Math.hypot(x - divergenceMeterSpot.x, z - divergenceMeterSpot.z) < 3.5)
      continue
    if (Math.hypot(x - 67.2, z - 10.8) < 6.0)
      continue
    if (Math.hypot(x - peach.x, z - peach.z) < 4.2)
      continue
    if (meadowDecorSpots.some(spot => Math.hypot(x - spot.x, z - spot.z) < 3.6))
      continue
    const y = ground(x, z)
    const r = 0.22 + random() * 0.52
    m.ball(rocks, random() < 0.4 ? '#acaa86' : '#928c73', [x, y - 0.13, z], [r, r * 0.71, r * 0.94], true)
    garden.place(3, x - 0.5, meadowSurfaceAt(x - 0.5, z + 0.33) - 0.09, z + 0.33, r * 1.45, -1.57)
  }
  const rocksBatch = m.batch(rocks)
  if (rocksBatch && quality.mobile)
    rocksBatch.castShadow = false
  const [closeCount, fieldCount, bankCount] = quality.meadowGrass
  const grassScale = quality.meadowGrassScale
  for (let i = 0; i < fieldCount; i++) {
    const close = i < closeCount
    const x = 46 + random() * (close ? 18 : 66)
    const z = (random() - 0.5) * (close ? 29 : 87)
    let shoreScale = 1
    if (Math.abs(z) > 2.35) {
      const westEdge = meadowWestWall(z)
      if (x < westEdge + 0.35)
        continue
      const shoreT = smooth((x - (westEdge + 0.35)) / 2.65)
      if (shoreT < 1 && random() > 0.35 + 0.65 * shoreT)
        continue
      shoreScale = 0.55 + 0.45 * shoreT
    }
    const pathVal = path(x, z)
    if (pathVal > 0.22 + random() * 0.42)
      continue
    const calmZone = Math.hypot(x - meadowTodoSpot.x, z - meadowTodoSpot.z) < 3.2
      || Math.hypot(x - divergenceMeterSpot.x, z - divergenceMeterSpot.z) < 3.0
      || Math.hypot(x - 67.2, z - 10.8) < 4.6
      || meadowDecorSpots.some(spot => Math.hypot(x - spot.x, z - spot.z) < 2.6)
    if (!calmZone && random() < 0.34)
      continue
    let kind = 0
    if (!calmZone) {
      const cottageGarden = Math.hypot(x - 65.5, z - 14.8) < 3.4 || Math.hypot(x - 65.4, z - 7.1) < 2.8
      const dPeach = Math.hypot(x - peach.x, z - peach.z)
      const nearPeach = dPeach > 1.8 && dPeach < 7.5
      const macroPatch = Math.sin(x * 0.13 + z * 0.11) * Math.cos(x * 0.08 - z * 0.15)
      if (cottageGarden && random() < 0.26)
        kind = random() > 0.45 ? 1 : 2
      else if (nearPeach && random() < 0.18)
        kind = 1
      else if (macroPatch > 0.36 && random() < 0.16)
        kind = Math.sin(x * 0.09 - z * 0.12) >= 0 ? 1 : 2
      else if (pathVal < 0.08 && random() < 0.025)
        kind = 3
    }
    const patch = Math.sin(x * 0.94 + z * 0.5) * Math.cos(z * 0.83 - x * 0.4)
    const growth = calmZone || pathVal > 0.08 ? 0.61 : 0.91 + patch * 0.48
    const h = growth * (0.14 + 0.27 * random()) * (kind === 1 || kind === 2 ? 1.02 : kind === 3 ? 0.78 : 0.68) * grassScale * shoreScale
    const tint = kind === 0 ? 0.43 + random() * 0.14 + patch * 0.09 : kind === 3 ? 0.5 + random() * 0.16 : 0.68 + random() * 0.18
    garden.place(kind, x, ground(x, z) - 0.046, z, h, -Math.PI / 2 + (random() - 0.5) * 2.82, tint, 1.26)
  }
  // Soften the edge of the long, front-facing rows at the foot of the
  // cliff without scattering grass under the western clockwork floor.
  for (let i = 0; i < bankCount; i++) {
    const x = 46 - 74 * random() ** 1.65
    const d = random()
    const z = 2.0 + d * 1.35 + 0.14 * Math.sin(x * 1.42)
    const kind = random() < 0.73 ? 0 : random() < 0.5 ? 1 : 3
    const h = (0.22 + random() * 0.32) * (1 + 0.85 * (1 - d) ** 2) * grassScale
    garden.place(kind, x, meadowSurfaceAt(x, z) - h * 0.18, z, h, random() * Math.PI, 0.81 + 0.22 * random())
  }
  const breeze = garden.build(root, art, quality.alphaToCoverage, true)
  const updateRelief = makeMeadowRelief(root, quality, path, turfAt)
  const updateDecor = makeMeadowDecor(m, root, quality)
  const updateAtmosphere = makeMeadowAtmosphere(m, root, quality)
  const updateWorldlines = makeWorldlines(m, root, quality)
  const updateClockwork = makeWorldlineClockwork(m, root, quality)
  const updateDivergenceMeter = makeDivergenceMeter(m, root)
  const meadowTodoGroup = group(
    root,
    meadowTodoSpot.x,
    ground(meadowTodoSpot.x, meadowTodoSpot.z),
    meadowTodoSpot.z,
  )
  meadowTodoGroup.name = 'MeadowYunTodo'
  meadowTodoGroup.rotation.y = -2.42
  const todoPedestal = group(meadowTodoGroup)
  m.box(todoPedestal, '#5c3f2e', [0, 0.05, 0], [0.76, 0.1, 0.52], 0.04)
  m.box(todoPedestal, '#7d563c', [0, 0.31, 0], [0.36, 0.44, 0.3], 0.03)
  m.box(todoPedestal, '#5c3f2e', [0, 0.55, 0], [0.84, 0.06, 0.54], 0.025)
  m.batch(todoPedestal)
  const todoTop = group(meadowTodoGroup, 0, 0.58, 0)
  todoTop.scale.setScalar(1.15)
  const animateMeadowTodo = buildYunTodoStand(m, todoTop)
  m.batch(todoTop)
  const todoCharm = group(meadowTodoGroup, 0, 1.82, 0.05)
  todoCharm.userData.dynamic = true
  const todoIcon = buildYunTodoGlassIcon(m, todoCharm, 0.28)
  if (quality.mobile) {
    meadowTodoGroup.traverse((child) => {
      if (child instanceof Mesh)
        child.castShadow = false
    })
  }
  const nightHalos = farm.getObjectByName('MyHomeNightHalos')
  if (nightHalos) {
    nightHalos.traverse((child) => {
      child.userData.dynamic = true
    })
  }
  root.updateMatrixWorld(true)
  for (const name of ['MeadowRelief', 'MeadowAtmosphere', 'MeadowDecor', 'Worldlines', 'WorldlineClockwork', 'DivergenceMeter']) {
    const node = root.getObjectByName(name)
    if (node)
      freezeStaticSubtree(node)
  }
  freezeStaticSubtree(farm)
  freezeStaticSubtree(tower)
  freezeStaticSubtree(rocks)
  for (const child of root.children) {
    if (child instanceof Mesh)
      child.matrixAutoUpdate = false
  }
  return (t: number, game: Journey, eye: Vector3, reveal = smooth(game.turn / 0.69), reduced = false) => {
    animateYardPad(0, t, game)
    for (const animateCharm of yardAiCharms)
      animateCharm(0, t, game)
    showHome(game, eye)
    updateHome(t, game, reduced)
    showMill(game, eye)
    const windTime = reduced ? 0 : t
    const night = updateClouds(windTime, game, reveal, reduced)
    breeze(windTime, night)
    updateRelief(windTime, night, reduced ? 0 : game.x, reduced ? 0 : game.z)
    sails.rotation.z = 0.7 - windTime * 0.38
    updateWorldlines(t, game, reveal, reduced)
    updateClockwork(t, game, reveal, reduced)
    updateDecor(t, game, reveal, reduced)
    updateAtmosphere(t, game, reveal, reduced)
    updateDivergenceMeter(t, game, reveal, reduced)
    const todoVis = smooth((reveal - 0.15) / 0.85)
    meadowTodoGroup.visible = todoVis > 0.001
    if (meadowTodoGroup.visible) {
      const pulse = Math.max(game.pulse('meadowTodo', 1.1), game.pulse('yunTodo', 1.1))
      animateMeadowTodo(pulse, reduced ? 1.8 : t, game)
      todoIcon.update(pulse, t, reduced)
      todoCharm.position.y = 1.82 + (reduced ? 0 : Math.sin(t * 2.2) * 0.06) + pulse * 0.1
      todoCharm.rotation.y = reduced ? 0 : Math.sin(t * 0.9) * 0.25
    }
  }
}
