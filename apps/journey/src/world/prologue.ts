import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Sphere,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { birthIsland, gradHollow, propsX, seaEdge, seaLevel, smooth, start, stations } from '../game/level'
import { birth1997 } from './birth1997'
import { inTrailRange } from './cull'
import { surface } from './hero/shape'
import { group, randomSource } from './models'
import { halo, insetArrowOptions, panel, roundedArrow, starGeometry, windowFrame } from './parts'

const wood = '#995737'
const plank = '#ce854b'
const brass = '#f7b747'
const cream = '#fff3d6'
const navy = '#254465'
const teal = '#228b9e'

function tricycle(m: Models, town: Group) {
  const red = '#ec5b41'
  // Stagger the rear pair just enough to see both tyres from the trail.
  for (const [x, z, r] of [[0.61, 0.068, 0.082], [0.69, 0.204, 0.082], [0.954, 0.136, 0.112]]) {
    m.mesh(town, new TorusGeometry(r - 0.021, 0.021, 6, 16), navy, [x, r, z])
    for (let i = 0; i < 3; i++)
      m.box(town, cream, [x, r, z], [r * 1.6, 0.012, 0.012]).rotation.z = i * Math.PI / 3
    m.beam(town, brass, [x, r, z - 0.018], [x, r, z + 0.027], 0.03)
  }
  m.beam(town, red, [0.61, 0.082, 0.068], [0.69, 0.082, 0.204], 0.023)
  m.beam(town, red, [0.65, 0.082, 0.136], [0.71, 0.235, 0.136], 0.024)
  m.beam(town, red, [0.68, 0.145, 0.136], [0.92, 0.254, 0.136], 0.026)
  m.box(town, brass, [0.695, 0.241, 0.136], [0.162, 0.05, 0.127], 0.024)
  m.beam(town, red, [0.954, 0.112, 0.167], [0.886, 0.372, 0.136], 0.019)
  m.beam(town, brass, [0.849, 0.357, 0.055], [0.923, 0.387, 0.217], 0.021)
  m.ball(town, teal, [0.923, 0.387, 0.217], [0.031, 0.031, 0.031])
}

function seasidePier(m: Models, scene: Group) {
  const pier = group(scene, seaEdge)
  const nail = new SphereGeometry(1, 7, 4)
  const boards = ['#c58c60', '#e0ae79', '#ce986a', '#d5a375', '#ba8359', '#daad7f', '#cb9060']
  const width = 1.25 / boards.length
  for (const [i, tint] of boards.entries()) {
    const x = -0.55 + (i + 0.5) * width
    // Clear the rounded stones on the path where the boards meet land.
    m.box(pier, tint, [x, -0.02, -0.08], [width - 0.01, 0.108, 1.42 + 0.045 * Math.sin(i * 4)], 0.016)
    for (const z of [-0.6, 0.44])
      m.mesh(pier, nail, '#684937', [x, 0.034, z], [0.019, 0.009, 0.019])
  }
  for (const z of [-0.6, 0.44]) {
    m.box(pier, wood, [0.075, -0.13, z], [1.21, 0.125, 0.14], 0.018)
    for (const x of [-0.43, -0.1])
      m.beam(pier, '#895b46', [x, seaLevel - 0.6, z], [x, -0.14, z], 0.078)
  }
  m.beam(pier, plank, [-0.43, -0.09, -0.65], [-0.43, 0.51, -0.65], 0.085)
  m.beam(pier, '#f2c692', [-0.43, 0.51, -0.65], [-0.43, 0.53, -0.65], 0.083)
  const coil = new TorusGeometry(0.093, 0.019, 6, 16)
  for (const y of [0.29, 0.33, 0.37])
    m.mesh(pier, coil, '#ffe1a6', [-0.43, y, -0.65]).rotation.x = Math.PI / 2
  // Wooden ladder mounted on the left outer edge of the pier for climbing out of the sea.
  const ladderX = -0.56
  for (const z of [-0.22, 0.22]) {
    m.beam(pier, '#965d3f', [ladderX, seaLevel - 0.38, z], [ladderX, 0.28, z], 0.036)
    m.ball(pier, brass, [ladderX, 0.3, z], [0.042, 0.032, 0.042])
  }
  for (const y of [-1.24, -0.92, -0.6, -0.28, 0.02]) {
    m.beam(pier, '#dca874', [ladderX - 0.01, y, -0.22], [ladderX - 0.01, y, 0.22], 0.028)
    for (const z of [-0.18, 0.18])
      m.mesh(pier, nail, '#684937', [ladderX - 0.035, y, z], [0.013, 0.013, 0.01])
  }
  m.batch(pier)
  const west = pier.clone()
  west.scale.x = -1
  west.position.x = birthIsland.right
  scene.add(west)
  return west
}

function seaSplash(m: Models, scene: Group) {
  const splash = group(scene, 0, seaLevel + 0.05)
  const rim = new TorusGeometry(1, 0.035, 6, 48)
  function ring(parent: Group) {
    const foam = new MeshBasicMaterial({ color: '#d6ffff', transparent: true, depthWrite: false })
    const mesh = m.mesh(parent, rim, foam, [0, 0, 0])
    mesh.rotation.x = -Math.PI / 2
    mesh.visible = mesh.castShadow = mesh.receiveShadow = false
    return mesh
  }
  const rings = Array.from({ length: 3 }, () => ring(splash))
  const ripple = ring(scene)
  const drops = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshBasicMaterial({ color: '#e4ffff' }), 12)
  const drop = new Object3D()
  drops.visible = drops.frustumCulled = false
  splash.add(drops)

  return (game: Journey) => {
    const elapsed = game.time - game.seaSplashAt
    splash.position.x = game.seaSplashX
    splash.visible = elapsed >= 0 && elapsed <= 1.35
    rings.forEach((wave, i) => {
      const delay = i * 0.16
      wave.visible = splash.visible && elapsed >= delay
      if (!wave.visible)
        return
      const f = (elapsed - delay) / (1.35 - delay)
      const radius = 0.17 + (1.29 - i * 0.24) * f * (2 - f)
      wave.scale.set(radius, radius, 0.78 - 0.5 * f)
      wave.material.opacity = 0.93 * (1 - smooth(f))
    })
    drops.visible = splash.visible && elapsed < 0.9
    if (drops.visible) {
      for (let i = 0; i < drops.count; i++) {
        const angle = i * 2.4
        const duration = 0.54 + (i % 5) * 0.09
        const radius = 0.16 + elapsed * (1.18 + 0.42 * (i % 3))
        const height = 5.8 * elapsed * (duration - elapsed)
        const size = (0.038 + 0.009 * (i % 3)) * (1 - smooth((elapsed / duration - 0.73) / 0.27))
        drop.position.set(radius * Math.cos(angle), height, radius * Math.sin(angle))
        drop.scale.set(size, size * 1.65, size)
        drop.rotation.z = -0.55 * Math.cos(angle)
        drop.updateMatrix()
        drops.setMatrixAt(i, drop.matrix)
      }
      drops.instanceMatrix.needsUpdate = true
    }
    ripple.visible = game.inSea
    if (game.inSea) {
      const pulse = Math.sin(game.time * 4.8)
      ripple.position.set(game.x, seaLevel + 0.05, 0)
      ripple.scale.set(0.53 + pulse * 0.07, 0.53 + pulse * 0.07, 0.52)
      ripple.material.opacity = 0.62 + pulse * 0.16
    }
  }
}

function seasideOcean(m: Models, parent: Group) {
  const scene = group(parent)
  const west = seasidePier(m, scene)
  const splash = seaSplash(m, scene)
  const left = birthIsland.left - 24
  // A distant strip beyond the pier. Thin wavelets stay horizontal even
  // in parallel projection and dissolve gently into sky mist and coastal cliffs.
  const span = stations.exam - left
  const clock = { value: 0 }
  const night = { value: 0 }
  const horizon = m.mesh(scene, new PlaneGeometry(span, 2.45), new ShaderMaterial({
    uniforms: { clock, night },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 water;
      void main() {
        #include <begin_vertex>
        water = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: `
      uniform float clock;
      uniform float night;
      varying vec2 water;
      void main() {
        float x = water.x * 28.0;
        float y = water.y;
        float phase = clock * 0.65;
        vec3 daySea = mix(vec3(0.10, 0.72, 0.74), vec3(0.028, 0.29, 0.64), smoothstep(0.35, 0.92, y));
        vec3 nightSea = mix(vec3(0.05, 0.20, 0.38), vec3(0.02, 0.08, 0.22), smoothstep(0.35, 0.92, y));
        vec3 sea = mix(daySea, nightSea, night);
        float waves = y * 38.0 + 0.12 * sin(2.7 * x + phase) + 0.06 * sin(6.1 * x - phase);
        float light = sin(4.0 * x + 83.0 * floor(waves) + phase) + cos(10.0 * x - phase * 1.4);
        float glints = smoothstep(0.55, 1.75, light) * smoothstep(0.68, 1.0, cos(waves * 6.283));
        float foam = 0.14 * smoothstep(0.9, 1.0, sin(waves * 1.7));
        vec3 crestTint = mix(vec3(0.88, 1.0, 1.0), vec3(0.56, 0.74, 0.98), night);
        vec3 mistTint = mix(vec3(0.80, 0.91, 0.97), vec3(0.09, 0.19, 0.39), night);
        vec3 color = mix(sea, crestTint, (0.58 - 0.22 * night) * glints + foam);
        float horizonFade = 1.0 - smoothstep(0.76, 1.0, y);
        color = mix(color, mistTint, smoothstep(0.66, 0.98, y) * 0.55);
        float alpha = (1.0 - smoothstep(0.88, 1.0, water.x)) * horizonFade;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  }), [left + span / 2, -0.28, -4.1])
  horizon.castShadow = horizon.receiveShadow = false
  const width = seaEdge + 0.3 - left
  const sea = group(scene, left + width / 2, seaLevel, -0.5)
  // Blend the sunlit shallows into the deeper blue on the cutaway face.
  const water = new BoxGeometry(width, 3, 7.4, 16, 4, 1)
  const pos = water.attributes.position
  const deep = new Color('#2885c2')
  const blue = new Color('#3fa5d8')
  const aqua = new Color('#68dcd9')
  const tint = new Color()
  const colours = []
  for (let i = 0; i < pos.count; i++) {
    const shore = smooth(1 - (width / 2 - pos.getX(i)) / 4)
    const surface = smooth(pos.getY(i) / 1.5)
    tint.copy(blue).lerp(aqua, 0.65 * shore + 0.3 * Number(pos.getZ(i) < 0)).lerp(deep, 1 - surface)
    colours.push(tint.r, tint.g, tint.b)
  }
  water.setAttribute('color', new Float32BufferAttribute(colours, 3))
  m.mesh(sea, water, '#3fa5d8', [0, -1.5, 0])
  const seaBatch = m.batch(sea)
  if (seaBatch)
    seaBatch.castShadow = false

  const waves = Array.from({ length: 3 }, (_, i) => {
    const path = Array.from({ length: 25 }, (_, j) => {
      const z = j * 0.3 - 3.6
      return new Vector3(0.12 * Math.sin(z * 2.8 + i) + 0.06 * Math.cos(z * 5), 0.023 * Math.cos(z * 4 + i), z)
    })
    const foam = new MeshBasicMaterial({ color: '#b2f9ff', transparent: true, depthWrite: false })
    const wave = m.mesh(sea, new TubeGeometry(new CatmullRomCurve3(path), 48, 0.036, 5), foam, [0, 0, 0])
    wave.castShadow = wave.receiveShadow = false
    return wave
  })
  const rng = randomSource(17)
  const glints = Array.from({ length: 3 }, () => {
    const band = group(sea)
    for (let i = 0; i < 22; i++)
      m.ball(band, i % 3 ? '#a2ecfa' : '#edffff', [(rng() - 0.5) * (width - 1), 0, rng() * 7 - 3.5], [0.07 + rng() * 0.26, 0.014, 0.066], true)
    const shine = m.batch(band)!
    shine.castShadow = shine.receiveShadow = false
    return band
  })

  // Bobbing origami boat + corked drift bottle at propsX.seaBottle.
  const drift = group(scene, propsX.seaBottle, seaLevel + 0.02, -0.1)
  const boat = group(drift)
  m.mesh(boat, panel([[-0.42, 0.02], [0.42, 0.02], [0.28, -0.14], [-0.28, -0.14]], 0.24), '#fff9ec', [0, 0, -0.12])
  m.mesh(boat, panel([[-0.18, 0.02], [0.02, 0.42], [0.18, 0.02]], 0.04), '#7ecbf5', [0, 0, -0.02])
  m.ball(boat, '#7ce3d6', [0.34, 0.04, 0.14], [0.075, 0.11, 0.075]).rotation.z = -0.58
  m.batch(boat)
  const bottle = group(boat, 0.34, 0.04, 0.14)
  bottle.rotation.z = -0.58
  const cork = m.mesh(bottle, new CylinderGeometry(0.043, 0.033, 0.071, 8), '#cc8545', [0, 0.114, 0])
  cork.name = 'BottleCork'
  const note = m.box(bottle, cream, [0, 0, 0.067], [0.087, 0.055, 0.012])
  note.rotation.z = 0.22
  const glint = m.mesh(bottle, starGeometry(4), new MeshBasicMaterial({ color: '#ffcf43' }), [0, 0, 0.084])
  glint.name = 'BottleGlint'
  glint.userData.keepColor = true
  glint.visible = glint.castShadow = glint.receiveShadow = false
  glint.scale.setScalar(0.001)
  // Tiny red-and-white coastal buoy beside the drift boat.
  const buoy = group(drift, -0.78, 0, -0.52)
  m.mesh(buoy, new CylinderGeometry(0.11, 0.17, 0.22, 16), '#e55849', [0, 0.07, 0])
  m.mesh(buoy, new CylinderGeometry(0.08, 0.12, 0.12, 16), '#fff9ec', [0, 0.22, 0])
  m.ball(buoy, '#ffdc70', [0, 0.34, 0], [0.048, 0.048, 0.048], true)
  m.batch(buoy)
  // A golden 2026 return paper boat appears near the pier once unlocked.
  const returnBoat = group(scene, seaEdge - 1.45, seaLevel + 0.03, 0.22)
  m.mesh(returnBoat, panel([[-0.34, 0.02], [0.34, 0.02], [0.22, -0.11], [-0.22, -0.11]], 0.2), '#ffd96a', [0, 0, -0.1])
  m.mesh(returnBoat, panel([[-0.14, 0.02], [0.02, 0.32], [0.14, 0.02]], 0.035), '#fff5c4', [0, 0, -0.017])
  m.batch(returnBoat)

  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, start, 36)
    scene.visible = visible
    if (!visible && game.time > 0)
      return
    clock.value = t
    night.value = game.nightMode ? 1 : 0
    west.visible = inTrailRange(game.x, birthIsland.right)
    splash(game)
    const poke = game.pulse('seaBottle', 1.2)
    const bob = Math.sin((1 - poke) * Math.PI * 3)
    cork.position.y = 0.114 + 0.22 * poke * Math.abs(bob)
    cork.rotation.z = 0.55 * poke * bob
    glint.visible = poke > 0
    glint.position.x = 0.1 * (0.5 - poke)
    glint.rotation.z = (1 - poke) * Math.PI
    glint.scale.setScalar(0.001 + Math.sin(poke * Math.PI) * (0.046 + 0.051 * bob ** 2))
    drift.position.y = seaLevel + 0.03 + 0.045 * Math.sin(t * 2.1) + 0.22 * Math.sin(poke * Math.PI)
    boat.rotation.z = 0.09 * Math.sin(t * 1.8) + 0.28 * Math.sin(poke * Math.PI * 2) * poke
    buoy.rotation.z = -0.12 * Math.sin(t * 2.3 + 0.6)
    returnBoat.visible = game.unlocked || game.scooterUnlocked
    returnBoat.position.y = seaLevel + 0.03 + 0.035 * Math.cos(t * 2.2)
    returnBoat.rotation.z = 0.07 * Math.sin(t * 1.6 + 1)
    waves.forEach((wave, i) => {
      const f = (t * 0.21 + i / waves.length + 0.22) % 1
      wave.position.x = width / 2 - 0.3 - 3.6 * (1 - f)
      wave.position.y = 0.014 + 0.017 * Math.sin(t * 2 + i)
      wave.material.opacity = 0.68 * Math.sin(Math.PI * f)
    })
    glints.forEach((band, i) => {
      const phase = t * 1.46 + i * 2.1
      band.position.x = 0.14 * Math.sin(phase)
      band.position.y = 0.006 + 0.021 * Math.cos(phase)
    })
  }
}

function seasideTown(m: Models, scene: Group) {
  const town = group(scene, start + 1.1, 0, -0.78)
  const tile = '#e57350'
  const windows = group(town)
  // The fence ropes reach z = -0.777. Keep the facade just in front.
  m.box(town, '#d39b69', [-0.1, 0.08, 0.117], [1.24, 0.16, 0.19], 0.026)
  m.box(town, cream, [-0.1, 0.91, 0.098], [1.1, 1.5, 0.15], 0.023)
  for (let floor = 0; floor < 3; floor++) {
    const y = 0.41 + floor * 0.5
    m.box(town, wood, [-0.1, y + 0.207, 0.119], [1.16, 0.052, 0.19])
    m.box(town, tile, [-0.1, y + 0.25, 0.128], [1.24, 0.071, 0.218], 0.021)
    for (const k of [-1, 1]) {
      const x = -0.1 + k * (floor ? 0.26 : 0.345)
      windowFrame(m, town, {
        position: [x, y, 0.178],
        width: 0.219,
        height: 0.285,
        frame: wood,
        glass: '#ffce6b',
        panes: windows,
        sill: tile,
        transom: 0.038,
      })
      if (floor) {
        for (const side of [-1, 1])
          m.box(town, teal, [x + side * 0.153, y, 0.183], [0.061, 0.256, 0.029])
      }
    }
  }
  m.box(town, teal, [-0.1, 0.351, 0.184], [0.257, 0.4, 0.053], 0.026)
  m.mesh(town, new TorusGeometry(0.061, 0.014, 5, 16), brass, [-0.1, 0.438, 0.213])
  m.beam(windows, '#ffce6b', [-0.1, 0.438, 0.209], [-0.1, 0.438, 0.216], 0.057)
  m.ball(town, brass, [-0.013, 0.306, 0.218], [0.021, 0.021, 0.021])
  tricycle(m, town)

  // The folded quilt sits in front of the terrace rail.
  for (let i = -2; i <= 2; i++)
    m.beam(town, wood, [-0.1 + i * 0.277, 1.68, 0.046], [-0.1 + i * 0.277, 1.91, 0.046], 0.018)
  m.box(town, plank, [-0.1, 1.902, 0.046], [1.16, 0.035, 0.043])
  for (const x of [-0.654, 0.454])
    m.beam(town, wood, [x, 1.902, 0.046], [x, 1.698, 0.222], 0.017)
  m.box(town, '#e76674', [-0.338, 1.742, 0.151], [0.52, 0.098, 0.162], 0.044)
  m.box(town, '#ff9992', [-0.366, 1.828, 0.151], [0.464, 0.094, 0.162], 0.044)
  for (const x of [-0.523, -0.466])
    m.box(town, cream, [x, 1.788, 0.151], [0.025, 0.168, 0.165])
  m.box(town, '#fff9ed', [-0.284, 1.922, 0.162], [0.314, 0.13, 0.169], 0.061).rotation.z = 0.12

  m.beam(town, teal, [0.24, 1.68, 0.126], [0.24, 2.176, 0.126], 0.025)
  m.beam(town, brass, [0.24, 2.176, 0.126], [0.24, 2.176, 0.221], 0.032)
  const rotor = group(town, 0.24, 2.176, 0.19)
  const blade = panel([[0, 0], [-0.135, 0.27], [0.093, 0.315], [0.083, 0.115]], 0.025)
  const fold = panel([[0, 0], [-0.135, 0.27], [-0.044, 0.159]], 0.008)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    m.mesh(rotor, blade, '#42a8dc', [0, 0, 0]).rotation.z = a
    m.mesh(rotor, fold, '#8ce4ff', [0, 0, 0.025]).rotation.z = a
  }
  m.ball(rotor, brass, [0, 0, 0.036], [0.068, 0.068, 0.043])
  m.batch(rotor)
  m.batch(town)
  const panes = m.batch(windows)!
  const paneMat = new MeshLambertMaterial({ vertexColors: true, emissive: '#ff9626', emissiveIntensity: 0.4 })
  panes.material = paneMat

  const waves = ['#42a8dc', '#8ce4ff'].map((color, i) => {
    const wave = group(town, -0.13, 0, 0.224 + i * 0.026)
    const outline: [number, number][] = [[-0.61, 0], [0.61, 0]]
    for (let j = 0; j <= 48; j++) {
      const x = 0.61 - j * 1.22 / 48
      outline.push([x, 0.137 - i * 0.055 + 0.032 * Math.sin(j * Math.PI / 6 + i * 2)])
    }
    m.mesh(wave, panel(outline, 0.022), color, [0, 0, 0])
    m.batch(wave)
    return wave
  })
  const glint = starGeometry(4)
  const shine = new MeshBasicMaterial({ color: '#f1ffff' })
  const flecks = [-0.58, -0.2, 0.25].map((x) => {
    const fleck = m.mesh(town, glint, shine, [x, 0.14, 0.266])
    fleck.scale.setScalar(0.029)
    fleck.castShadow = fleck.receiveShadow = false
    return fleck
  })
  const curl = new Shape()
  curl.moveTo(0, 0)
  curl.bezierCurveTo(0.4, 0.04, 0.45, 0.41, 0.87, 0.31)
  curl.bezierCurveTo(0.46, 0.49, 0.38, 0.11, 0, 0)
  const ribbon = new ShapeGeometry(curl)
  const breeze = Array.from({ length: 4 }, (_, i) => {
    const mist = new MeshBasicMaterial({ color: '#d6faff', transparent: true, depthWrite: false })
    const wisp = m.mesh(town, ribbon, mist, [0, 0, 0.273])
    wisp.visible = wisp.castShadow = wisp.receiveShadow = false
    wisp.rotation.z = 0.35 + i * 0.17
    return wisp
  })

  let spin = 0
  return (game: Journey, t: number, dt: number) => {
    const visible = inTrailRange(game.x, town.position.x)
    town.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('town', 1.1)
    const lift = pulse * Math.sin((1 - pulse) * Math.PI)
    paneMat.emissiveIntensity = game.nightMode ? 1.55 + 0.12 * Math.sin(t * 1.4) : 0.42
    spin = t ? (spin + dt * (1.05 + 13 * pulse)) % (2 * Math.PI) : 0
    rotor.rotation.z = 0.28 - spin
    waves.forEach((wave, i) => {
      const phase = t * 2.4 + i * 2
      wave.position.x = -0.13 + 0.055 * Math.sin(phase)
      wave.scale.y = 1 + 0.13 * Math.cos(phase) + 1.25 * lift
    })
    flecks.forEach((fleck, i) => {
      const twinkle = Math.sin(t * 3.1 + i * 2)
      fleck.position.y = 0.14 + 0.028 * twinkle + 0.21 * lift
      fleck.scale.setScalar(0.029 + 0.019 * twinkle + 0.024 * lift)
    })
    breeze.forEach((wisp, i) => {
      const progress = smooth((1 - pulse - 0.07 * i) / 0.79)
      wisp.visible = progress > 0 && progress < 1
      wisp.position.y = 0.17 + progress * (1.95 + 0.18 * i)
      wisp.position.x = -0.86 + i * 0.37 + 0.29 * progress
      wisp.material.opacity = 0.76 * Math.sin(Math.PI * progress)
    })
  }
}

function cassette(m: Models, scene: Group) {
  const stand = group(scene, stations.exam + 1.05, 0, -0.72)
  for (const k of [-1, 1]) {
    m.box(stand, wood, [k * 0.59, 0.41, 0.056], [0.105, 0.82, 0.113], 0.016)
    m.box(stand, plank, [k * 0.59, 0.063, 0.071], [0.25, 0.126, 0.195], 0.024)
  }
  m.box(stand, plank, [0, 0.77, 0.068], [1.55, 0.12, 0.185], 0.031)
  m.batch(stand)
  const pivot = group(stand, 0, 0.83)
  pivot.name = 'CassetteHousing'
  const housing = group(pivot, 0, -0.83)
  m.box(housing, navy, [0, 1.31, 0.04], [1.69, 1.055, 0.15], 0.073)
  m.box(housing, cream, [0, 1.354, 0.11], [1.59, 0.867, 0.062], 0.031)
  m.box(housing, '#ec7042', [0, 1.63, 0.143], [1.32, 0.067, 0.013])
  m.box(housing, brass, [0, 1.566, 0.143], [1.32, 0.034, 0.013])
  m.box(housing, navy, [0, 1.292, 0.143], [1.29, 0.439, 0.052], 0.026)
  m.box(housing, '#91c5d8', [0, 1.292, 0.17], [0.336, 0.143, 0.014])
  for (let i = -2; i <= 2; i++)
    m.box(housing, navy, [i * 0.06, 1.249, 0.179], [0.014, i ? 0.05 : 0.089, 0.01])
  m.mesh(housing, panel([[-0.51, 0], [-0.42, 0.19], [0.42, 0.19], [0.51, 0]], 0.04), '#486788', [0, 0.823, 0.125])
  const reels = [-1, 1].map((k) => {
    for (const y of [0.995, 1.71])
      m.ball(housing, navy, [k * 0.714, y, 0.142], [0.031, 0.031, 0.014])
    m.ball(housing, '#182d44', [k * 0.31, 0.913, 0.165], [0.045, 0.045, 0.012])
    const hub = group(housing, k * 0.395, 1.292, 0.18)
    m.mesh(hub, new TorusGeometry(0.145, 0.03, 6, 24), cream, [0, 0, 0])
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3
      m.box(hub, i ? cream : brass, [0.112 * Math.cos(a), 0.112 * Math.sin(a), 0], [0.083, 0.053, 0.038]).rotation.z = a
    }
    m.batch(hub)
    return hub
  })
  m.batch(housing)
  const loop = group(housing, 0, 0.893, 0.183)
  const path = new CatmullRomCurve3([
    new Vector3(-0.31, 0, 0),
    new Vector3(-0.25, -0.37, 0),
    new Vector3(0.057, -0.48, 0),
    new Vector3(0.245, -0.29, 0),
    new Vector3(0.31, 0, 0),
  ])
  const tape = new TubeGeometry(path, 28, 0.019, 5)
  m.mesh(loop, tape, '#3c2733', [0, 0, 0]).name = 'CassetteTape'
  const vertices = tape.attributes.position
  const rest = vertices.array.slice()
  const sparks = group(housing, 0, 1.43, 0.22)
  sparks.name = 'CassetteSparks'
  sparks.userData.keepColor = true
  sparks.visible = false
  const amber = new MeshBasicMaterial({ color: '#ffb332' })
  const cyan = new MeshBasicMaterial({ color: '#45eaff' })
  for (let i = 0; i < 4; i++) {
    const dot = m.ball(sparks, i % 2 ? cyan : amber, [0, 0, 0], [0.001, 0.001, 0.001], true)
    dot.castShadow = dot.receiveShadow = false
  }

  let wasPuffed = false
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stand.position.x)
    stand.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('cassette', 1.3)
    const u = 1 - pulse
    const shake = pulse ** 2 * Math.sin(u * Math.PI * 6)
    pivot.rotation.z = 0.135 * shake
    // Feed two turns of slack, then snap back past the stop and settle.
    const spin = 4 * Math.PI * (smooth(u / 0.42) - smooth((u - 0.48) / 0.32))
      - 0.64 * Math.sin(Math.PI * smooth((u - 0.77) / 0.23))
    sparks.visible = pulse > 0 && u < 0.64
    if (sparks.visible) {
      for (let i = 0; i < sparks.children.length; i++) {
        const dot = sparks.children[i]
        const f = smooth((u - i * 0.03) / 0.55)
        const side = i < 2 ? -1 : 1
        const high = i === 1 || i === 2
        dot.position.x = side * (0.39 + f * (high ? 0.25 : 0.86))
        dot.position.y = f * ((high ? 2.6 : 1.8) - 1.68 * f)
        dot.scale.setScalar(0.001 + 0.061 * Math.sin(f * Math.PI))
      }
    }
    const puff = smooth(u / 0.19) * (1 - smooth((u - 0.48) / 0.32))
    if (puff || wasPuffed) {
      // Displace whole tube rings together, pinning both ends at the slots.
      const stride = tape.parameters.radialSegments + 1
      for (let i = 0; i <= tape.parameters.tubularSegments; i++) {
        const s = i / tape.parameters.tubularSegments
        const weight = Math.sin(s * Math.PI) * puff
        const wave = Math.sin((s * 4 - u * 9) * Math.PI)
        const dx = weight * (0.49 * (s - 0.5) + 0.11 * wave)
        const dy = weight * (0.071 * wave - 0.2 - 0.061 * Math.sin(u * Math.PI * 11))
        for (let j = i * stride; j < (i + 1) * stride; j++)
          vertices.setXYZ(j, rest[j * 3] + dx, rest[j * 3 + 1] + dy, rest[j * 3 + 2] + weight * 0.19)
      }
      vertices.needsUpdate = true
      tape.computeVertexNormals()
    }
    wasPuffed = puff > 0
    // Subtract the stalled part of each cycle so the reels resume in place.
    const cycle = t % 4
    const stall = Math.max(0, cycle - 3.42)
    const kick = Math.sin(stall * 4 * Math.PI / 0.58) * Math.exp(-stall * 5) * (1 - puff)
    const travel = t - Math.floor(t / 4) * 0.58 - stall
    reels[0].rotation.z = -travel * 2.44 + kick * 0.42 - spin
    reels[1].rotation.z = -travel * 2.17 + kick * 0.32 - spin
    loop.scale.y = 1 + 0.028 * Math.sin(t * 4.6) + kick * 0.23
    loop.rotation.z = kick * 0.063
  }
}

function bedside(m: Models, scene: Group) {
  const room = group(scene, stations.decision + 1.45, 0, -0.85)
  const table = group(room, -0.39)
  for (const k of [-1, 1]) {
    for (const z of [-0.163, 0.163])
      m.box(table, wood, [k * 0.333, 0.256, z], [0.091, 0.512, 0.093], 0.016)
    m.box(table, brass, [k * 0.333, 0.075, 0.163], [0.097, 0.045, 0.097])
  }
  m.box(table, plank, [0, 0.219, 0], [0.705, 0.062, 0.391])
  m.box(table, wood, [0, 0.554, 0], [0.8, 0.31, 0.487], 0.032)
  m.box(table, '#e99954', [0, 0.56, 0.249], [0.719, 0.204, 0.034], 0.016)
  m.ball(table, brass, [0, 0.56, 0.288], [0.061, 0.052, 0.044])
  m.box(table, '#efb16d', [0, 0.742, 0], [0.926, 0.092, 0.581], 0.033)
  m.beam(table, brass, [0, 0.79, 0], [0, 1.825, 0], 0.041)
  m.beam(table, teal, [0, 0.788, 0], [0, 0.864, 0], 0.219)
  m.ball(table, '#48b6b2', [0, 1.002, 0], [0.16, 0.205, 0.16])
  m.ball(table, brass, [0, 1.807, 0], [0.067, 0.072, 0.067])
  for (const [y, r] of [[1.287, 0.436], [1.76, 0.259]]) {
    const rim = m.mesh(table, new TorusGeometry(r, 0.025, 5, 16), '#e58c34', [0, y, 0])
    rim.rotation.x = Math.PI / 2
    rim.scale.y = 0.68
  }
  m.batch(table)
  const chain = group(table, 0.268, 1.32, 0.09)
  chain.name = 'LampChain'
  const cord = m.beam(chain, brass, [0, 0, 0], [0, -0.237, 0], 0.013)
  const bob = m.ball(chain, '#eb6845', [0, -0.259, 0], [0.046, 0.061, 0.046])
  const lamp = group(table)
  lamp.userData.keepColor = true
  const shade = new MeshLambertMaterial({ color: '#ffd073', emissive: '#ffad32' })
  m.mesh(lamp, new CylinderGeometry(0.26, 0.44, 0.473, 16), shade, [0, 1.524, 0]).scale.z = 0.68
  const glow = halo(m, lamp, 0, 1.47, 1.04, undefined, -0.32)
  glow.name = 'LampGlow'
  const sign = group(room, 0.52)
  sign.name = 'DecisionSign'
  m.box(sign, wood, [0, 0.769, 0], [0.126, 1.538, 0.14], 0.025)
  m.ball(sign, brass, [0, 1.581, 0], [0.094, 0.114, 0.093])
  m.batch(sign)
  const boardOpts = {
    left: -0.365,
    neck: 0.245,
    tip: 0.51,
    shaft: 0.126,
    head: 0.207,
    depth: 0.068,
    radius: 0.024,
    bevel: 0.012,
  }
  const board = roundedArrow(boardOpts)
  const inlay = roundedArrow(insetArrowOptions(boardOpts, 0.034, 0.018, 0.005))
  function arrow(y: number, color: string) {
    const pivot = group(sign, 0, y, 0.05)
    m.mesh(pivot, board, wood, [0, 0, 0])
    m.ball(pivot, cream, [-0.215, 0, 0.082], [0.033, 0.033, 0.015])
    m.batch(pivot)
    const paint = new MeshLambertMaterial({ color, emissive: '#ffad24', emissiveIntensity: 0 })
    m.mesh(group(pivot), inlay, paint, [0, 0, 0.06])
    return { pivot, paint }
  }
  const sky = arrow(1.324, '#7acfff')
  const road = arrow(0.759, '#ffac45')
  const blue = new Color('#7acfff')
  const dusk = new Color('#77869b')
  let stayed = 0
  return (game: Journey, t: number, dt: number) => {
    const visible = inTrailRange(game.x, room.position.x)
    room.visible = visible
    if (!visible && game.time > 0)
      return
    const near = smooth((3.85 - Math.abs(game.x - room.position.x)) / 2.46)
    const pulse = game.pulse('decision', 1.2)
    const u = 1 - pulse
    const beat = u * Math.PI * 4
    const tug = smooth(u / 0.12) * (1 - smooth((u - 0.12) / 0.18))
    const length = 0.237 + 0.16 * tug
    cord.scale.y = length
    cord.position.y = -length / 2
    bob.position.y = -length - 0.022
    chain.rotation.z = 0.87 * pulse * Math.sin(Math.max(0, u - 0.12) * Math.PI * 5)
    sign.rotation.z = -0.072 * pulse * Math.sin(beat)
    const bloom = pulse * smooth(u / 0.13) * (0.8 + 0.2 * Math.sin(beat))
    stayed = t ? MathUtils.damp(stayed, Number(game.stayed), 5, dt) : Number(game.stayed)
    const light = 0.43 * near + 0.53 * stayed
    shade.emissiveIntensity = 0.065 + light + 2.35 * bloom
    glow.scale.setScalar(1 + 0.82 * bloom)
    glow.material.opacity = Math.min(1, (0.13 + light) * (0.89 + 0.058 * Math.sin(t * 3)) + 0.78 * bloom)
    sky.pivot.rotation.z = 0.79 - stayed * 0.21
    sky.paint.color.copy(blue).lerp(dusk, stayed)
    road.pivot.rotation.z = -0.065 + stayed * 0.16 - 0.31 * pulse * Math.sin(beat)
    road.paint.emissiveIntensity = stayed * 0.84 + bloom
  }
}

function hamster(m: Models, scene: Group) {
  const base = group(scene, propsX.hamster, 0, -0.88)
  m.box(base, navy, [0, 0.102, 0], [0.94, 0.204, 0.52], 0.058)
  m.box(base, brass, [0, 0.206, 0], [0.82, 0.055, 0.464], 0.022)
  m.mesh(base, new CylinderGeometry(0.132, 0.337, 0.263, 10), teal, [0, 0.36, 0])
  m.batch(base)
  const orbit = group(base, 0, 1.19)
  const sun = group(orbit)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    m.ball(sun, i % 2 ? brass : '#ff9239', [0.53 * Math.cos(a), 0.53 * Math.sin(a), -0.245], [i % 2 ? 0.1 : 0.158, 0.078, 0.052]).rotation.z = a
  }
  m.mesh(sun, new TorusGeometry(0.377, 0.026, 6, 16, 0.72), '#fff8c9', [0, 0, 0.225]).rotation.z = 1.92
  m.ball(sun, cream, [-0.115, 0.372, 0.219], [0.043, 0.043, 0.033])
  m.mesh(sun, starGeometry(4), '#fff7ae', [0.236, -0.184, 0.269]).scale.setScalar(0.104)
  m.batch(sun)
  const fire = new MeshLambertMaterial({ color: '#ffcf4a', emissive: '#ff7615', emissiveIntensity: 0.56 })
  m.mesh(sun, new SphereGeometry(0.535, 24, 18), fire, [0, 0, 0], [1, 1, 0.58])
  const glow = halo(m, orbit, 0, 0, 1.06, undefined, -0.34)
  const motes = group(orbit)
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7
    const r = i % 2 ? 0.038 : 0.063
    m.ball(motes, i % 2 ? '#fff4ae' : brass, [0.807 * Math.cos(a), 0.676 * Math.sin(a), -0.23], [r, r, r])
  }
  m.batch(motes)!.castShadow = false

  const pet = group(orbit)
  const honey = new Color('#eda258')
  const milk = new Color('#fff5e2')
  const blush = new Color('#ff9188')
  const pink = '#ffaaa0'
  const berry = '#371d30'
  // Taper the crown, but let the lower half spread like soft mochi.
  // Paint the blush on the curved pouches so it wraps round in profile.
  function fluff(cheek = false) {
    return surface(36, 56, (i, a, p, tint) => {
      const angle = Math.PI * i / 36
      const y = -Math.cos(angle)
      const r = Math.sin(angle) * (1 - (cheek ? 0.04 : 0.16) * y)
      p.set(r * Math.sin(a), y, r * Math.cos(a))
      if (cheek) {
        const spot = (p.x / 0.52) ** 2 + ((y - 0.12) / 0.29) ** 2
        tint.copy(milk).lerp(honey, 0.58 * smooth(y + 0.13))
        tint.lerp(blush, Math.exp(-spot) * smooth(p.z * 2))
      }
      else {
        tint.copy(honey).lerp(milk, smooth((p.z * 0.48 - y - 0.16) * 1.85))
      }
    })
  }
  const fur = fluff()
  const cheek = fluff(true)
  m.ball(pet, '#fffdf5', [-0.482, 0.282, 0.032], [0.108, 0.102, 0.11])
  m.mesh(pet, fur, '#fff', [-0.119, 0.346, 0], [0.407, 0.321, 0.289])
  const face = group(pet, 0.147, 0.477, 0.045)
  face.rotation.y = 0.29
  m.mesh(face, fur, '#fff', [0, 0, 0], [0.371, 0.343, 0.286])
  const eyes = group(face, 0, 0.04, 0.256)
  const smile = group(face, 0, 0.04, 0.256)
  const arc = new TorusGeometry(0.051, 0.012, 7, 20, Math.PI)
  const lip = new TorusGeometry(0.029, 0.0058, 6, 16, Math.PI)
  const ears = [-1, 1].map((k) => {
    const ear = group(face, k * 0.234, 0.213, -0.056)
    m.ball(ear, '#dc864c', [0, 0.045, 0], [0.129, 0.135, 0.08])
    m.ball(ear, '#ffc1ab', [0, 0.051, 0.032], [0.105, 0.109, 0.061])
    m.ball(ear, '#f79084', [0, 0.038, 0.047], [0.079, 0.084, 0.052])
    m.batch(ear)
    m.mesh(face, cheek, '#fff', [k * 0.201, -0.103, 0.155], [0.207, 0.16, 0.149])
    m.ball(face, '#fff0c9', [k * 0.141, 0.157, 0.216], [0.047, 0.023, 0.027]).rotation.z = -k * 0.27
    const x = k * 0.155
    m.ball(eyes, berry, [x, 0, 0.009], [0.066, 0.071, 0.055])
    m.ball(eyes, '#fff', [x - 0.017, 0.026, 0.059], [0.021, 0.022, 0.009])
    m.ball(eyes, '#ffe9cd', [x + 0.022, -0.019, 0.059], [0.01, 0.01, 0.006])
    m.mesh(smile, arc, berry, [x, -0.016, 0.021], [1, 0.85, 1]).rotation.y = k * 0.37
    m.mesh(face, lip, '#743745', [k * 0.029, -0.062, 0.339], [1, 0.76, 1]).rotation.z = Math.PI
    return ear
  })
  m.ball(face, '#fff5e2', [0, -0.068, 0.259], [0.131, 0.094, 0.083])
  m.ball(face, '#f4777c', [0, -0.038, 0.342], [0.038, 0.026, 0.021])
  m.ball(face, '#ffe7da', [-0.011, -0.028, 0.36], [0.009, 0.006, 0.004])
  m.batch(eyes)
  m.batch(smile)
  m.batch(face)
  m.batch(pet)
  function blink(t: number, happy: boolean) {
    smile.visible = happy
    eyes.visible = !happy
    eyes.scale.y = 1 - 0.94 * smooth(1 - Math.abs(t % 3.57 - 3.34) / 0.113)
  }
  const legs = [-1, 1].flatMap(k => [-1, 1].map((side) => {
    const leg = group(pet, k * 0.184 - 0.053, 0.157, side * 0.146)
    m.ball(leg, '#fff5e2', [0, -0.047, 0], [0.061, 0.092, 0.066])
    m.ball(leg, pink, [0.028, -0.146, 0], [0.079, 0.046, 0.06])
    for (const toe of [-1, 0, 1])
      m.ball(leg, '#ffc1b0', [0.091, -0.147, toe * 0.032], [0.029, 0.03, 0.022])
    m.batch(leg)
    return { leg, direction: k * side }
  }))
  const dust = new InstancedMesh(starGeometry(4), new MeshBasicMaterial({ color: '#fff8ae' }), 8)
  const mote = new Object3D()
  dust.boundingSphere = new Sphere(new Vector3(-0.66, 0.48, 0.22), 0.62)
  orbit.add(dust)

  // Golden +¥3000 coin burst arcing out of the star wheel when triggered.
  const coinGeo = new CylinderGeometry(0.088, 0.088, 0.03, 16)
  coinGeo.rotateX(Math.PI / 2)
  const coins = new InstancedMesh(coinGeo, new MeshBasicMaterial({ color: '#ffd94f' }), 14)
  coins.frustumCulled = coins.visible = false
  orbit.add(coins)
  const coinMat = new Object3D()

  // Integrate speed, not absolute time, to keep the footfalls continuous.
  let phase = 0
  return (game: Journey, t: number, dt: number) => {
    const visible = inTrailRange(game.x, base.position.x)
    base.visible = visible
    if (!visible && game.time > 0)
      return
    const near = smooth((4 - Math.abs(game.x - base.position.x)) / 2.72)
    const pulse = game.pulse('hamster', 1.2)
    phase = t ? phase + dt * (1.34 + near * 0.64 + 2.85 * pulse) : 0
    const step = Math.sin(phase * 10)
    orbit.position.y = 1.19 + 0.042 * Math.sin(t * 2.5)
    sun.rotation.z = phase
    motes.rotation.z = -phase * 0.68
    glow.material.opacity = 0.72 + 0.1 * Math.cos(phase * 3) + 0.17 * pulse
    pet.position.y = 0.498 + step ** 2 * (0.028 + 0.017 * near + 0.095 * pulse)
    pet.rotation.z = (0.066 + 0.083 * pulse) * step
    blink(t, pulse > 0.16)
    face.rotation.z = 0.044 * step + 0.16 * pulse
    ears.forEach((ear, i) => {
      ear.rotation.z = (1 - i * 2) * (0.35 + (0.11 + 0.21 * pulse) * Math.sin(phase * 5 + i))
    })
    for (const { leg, direction } of legs) {
      leg.rotation.z = direction * step * 0.83
      leg.position.y = 0.157 + 0.041 * direction * Math.cos(phase * 10)
    }
    for (let i = 0; i < dust.count; i++) {
      const f = (phase * 5 / Math.PI + i / dust.count) % 1
      mote.position.set(-0.26 - f * (0.54 + pulse * 0.25), 0.455 + Math.sin(f * Math.PI) * (0.08 + i % 3 * 0.061) - 0.12 * f, 0.22)
      mote.rotation.z = f * 3 + i
      mote.scale.setScalar((0.037 + 0.026 * pulse) * Math.sin(f * Math.PI))
      mote.updateMatrix()
      dust.setMatrixAt(i, mote.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
    const prize = game.prizeTimer > 0 ? 1 - game.prizeTimer / 3.2 : -1
    coins.visible = prize >= 0 && prize < 0.72
    if (coins.visible) {
      const f = prize / 0.72
      for (let i = 0; i < coins.count; i++) {
        const angle = (i / (coins.count - 1) - 0.5) * 1.45
        const spread = Math.sin(angle) * 2.1
        const lift = 1.85 + (i % 3) * 0.42
        coinMat.position.set(spread * f, 0.72 + lift * f - 2.0 * f * f, 0.25 + (i % 2) * 0.16)
        coinMat.rotation.set(f * 3 + i, f * 11 + i * 0.8, f * 2)
        const s = Math.sin(f * Math.PI) * (0.9 + (i % 3) * 0.14)
        coinMat.scale.setScalar(Math.max(0.01, s))
        coinMat.updateMatrix()
        coins.setMatrixAt(i, coinMat.matrix)
      }
      coins.instanceMatrix.needsUpdate = true
    }
  }
}

function admission(m: Models, scene: Group) {
  const post = group(scene, stations.graduate + 1.65, 0.88, -0.74)
  const gold = '#ffd56b'
  m.box(post, wood, [0, 0.335, 0.088], [0.164, 0.67, 0.134], 0.017)
  m.box(post, plank, [0, 0.084, 0.088], [0.368, 0.168, 0.204], 0.029)
  m.box(post, '#a52f42', [0, 1.16, -0.006], [1.72, 1.218, 0.038], 0.017)
  // Compress the hinge's sweep in depth to fit between the lining and card.
  const fold = group(post, 0, 1.77, 0.018)
  fold.scale.z = 0.125
  const flap = group(fold)
  m.mesh(flap, panel([[-0.86, 0], [0, -0.407], [0.86, 0]], 0.019), '#fa5648', [0, 0, 0])
  m.batch(flap)
  const pocket = panel([[-0.86, 0], [-0.86, 1.2], [0, 0.865], [0.86, 1.2], [0.86, 0]], 0.043)
  m.mesh(post, pocket, '#da3045', [0, 0.56, 0.128])
  m.mesh(post, panel([[-0.84, 0], [0, 0.752], [0.84, 0]], 0.012), '#f24643', [0, 0.575, 0.173])
  for (const k of [-1, 1]) {
    m.beam(post, gold, [k * 0.85, 1.758, 0.177], [0, 1.425, 0.177], 0.021)
    m.beam(post, gold, [k * 0.849, 0.575, 0.17], [k * 0.849, 1.756, 0.17], 0.017)
  }
  m.box(post, gold, [0, 0.574, 0.188], [1.7, 0.036, 0.018])
  m.beam(post, gold, [0, 1.391, 0.174], [0, 1.391, 0.21], 0.146)
  m.mesh(post, starGeometry(5), '#c63e37', [0, 1.391, 0.212]).scale.setScalar(0.093)
  m.batch(post)
  const card = group(post, 0, 0, 0.091)
  m.box(card, '#fff7df', [0, 0.838, 0], [1.449, 0.828, 0.032], 0.016)
  m.box(card, '#dbb98e', [0, 0.768, 0.021], [0.84, 0.034, 0.012])
  m.box(card, gold, [0, 1.191, 0.021], [1.334, 0.033, 0.012])
  m.box(card, navy, [-0.357, 0.991, 0.021], [0.512, 0.25, 0.012])
  for (const [i, tint] of ['#f48758', '#ffd468', '#52bdc8'].entries()) {
    const x = -0.51 + i * 0.153
    m.box(card, tint, [x, 0.991, 0.03], [0.121, 0.127, 0.011])
    for (const k of [-1, 1])
      m.box(card, cream, [x, 0.991 + k * 0.095, 0.03], [0.069, 0.025, 0.011])
  }
  m.box(card, '#da3045', [0.34, 1.052, 0.022], [0.533, 0.079, 0.014])
  m.box(card, brass, [0.275, 0.935, 0.022], [0.404, 0.039, 0.014])
  m.batch(card)
  const glint = starGeometry(4)
  const shine = new MeshBasicMaterial({ color: '#ffe469' })
  const goldLight = shine.color.clone()
  const white = new Color('#fffde8')
  const sparks = [-0.93, 0.587, -0.58, 0.93, 0.157].map((x) => {
    const spark = m.mesh(post, glint, shine, [x, 0, 0.1])
    spark.castShadow = spark.receiveShadow = false
    return spark
  })
  let open = 0
  return (game: Journey, t: number, dt: number) => {
    const visible = inTrailRange(game.x, post.position.x)
    post.visible = visible
    if (!visible && game.time > 0)
      return
    const near = smooth((3.38 - Math.abs(game.x - post.position.x)) / 2)
    const pulse = game.pulse('graduate', 1.1)
    const bounce = pulse * Math.abs(Math.sin((1 - pulse) * Math.PI * 2))
    const flash = pulse * Math.sin(pulse * Math.PI * 4) ** 2
    open = t ? MathUtils.damp(open, near, 5, dt) : near
    flap.rotation.x = -2.94 * smooth(open / 0.62)
    card.position.y = 0.16 + 0.817 * smooth((open - 0.36) / 0.64) + 0.49 * bounce
    shine.color.copy(goldLight).lerp(white, flash)
    sparks.forEach((spark, i) => {
      const f = (t * 0.71 + i * 0.2) % 1
      spark.position.y = (Math.abs(spark.position.x) > 0.8 ? 1.62 : 2.21) + 0.81 * f + 0.49 * bounce
      spark.rotation.z = f * 0.89
      spark.scale.setScalar((0.138 + 0.17 * flash) * Math.sin(f * Math.PI) * smooth((open - 0.56) / 0.44))
    })
  }
}

function thesis(m: Models, scene: Group) {
  const desk = group(scene, stations.thesis + 1.55, 0.24, -0.82)
  m.box(desk, wood, [-0.132, 0.071, 0], [1.261, 0.142, 0.496], 0.039)
  m.box(desk, plank, [-0.132, 0.391, 0], [0.806, 0.546, 0.325], 0.04)
  m.box(desk, wood, [-0.132, 0.595, 0], [1.214, 0.089, 0.42], 0.026)
  m.box(desk, '#edab6a', [-0.132, 0.688, 0], [1.528, 0.127, 0.53], 0.031)
  m.box(desk, brass, [-0.132, 0.361, 0.17], [0.143, 0.143, 0.033], 0.016).rotation.z = Math.PI / 4
  // Miniature resting mortarboard on the left edge; lifts away once worn.
  const deskCap = group(desk, -0.68, 0.8, 0.08)
  deskCap.rotation.y = 0.38
  m.box(deskCap, navy, [0, 0.03, 0], [0.24, 0.07, 0.24], 0.02)
  const deskBoard = group(deskCap, 0, 0.075, 0)
  deskBoard.rotation.y = Math.PI / 4
  m.box(deskBoard, navy, [0, 0, 0], [0.34, 0.022, 0.34], 0.008)
  m.box(deskBoard, '#3b6db0', [0, 0.013, 0], [0.3, 0.006, 0.3], 0.003)
  m.ball(deskCap, '#ffd25a', [0, 0.09, 0], [0.022, 0.014, 0.022])
  m.beam(deskCap, '#ffd25a', [0, 0.088, 0], [0.16, 0.055, 0.12], 0.007)
  m.batch(deskCap)
  m.batch(deskBoard)
  const book = group(desk, -0.279, 1.118, -0.063)
  book.rotation.x = -0.241
  for (const k of [-1, 1]) {
    const page = group(book)
    page.rotation.y = -k * 0.19
    m.box(page, teal, [k * 0.267, 0, -0.05], [0.542, 0.792, 0.06], 0.024)
    m.box(page, cream, [k * 0.254, 0, 0.003], [0.509, 0.72, 0.073], 0.029)
    for (let i = 0; i < 5; i++)
      m.box(page, i ? '#cfb495' : '#9a6c56', [k * 0.254, 0.236 - i * 0.098, 0.041], [i % 3 ? 0.344 : 0.234, i ? 0.023 : 0.045, 0.01])
    if (k > 0)
      m.box(page, '#f35a45', [0.368, -0.351, 0.052], [0.079, 0.216, 0.018])
    m.batch(page)
  }
  m.beam(desk, teal, [0.478, 0.75, 0], [0.478, 0.934, 0], 0.129)
  m.batch(desk)

  function link(parent: Group, x: number, y: number, length: number, colour: string) {
    const joint = group(parent, x, y)
    m.box(joint, colour, [0, length / 2, 0], [0.135, length, 0.105], 0.041)
    m.box(joint, cream, [0, length / 2, 0.055], [0.031, length - 0.234, 0.01])
    m.beam(joint, brass, [0, 0, -0.099], [0, 0, 0.098], 0.119)
    m.beam(joint, wood, [0, 0, 0.098], [0, 0, 0.113], 0.061)
    m.ball(joint, '#ffde8b', [0, 0, 0.115], [0.032, 0.032, 0.019])
    m.batch(joint)
    return joint
  }
  // Each link starts in its parent's frame. The star inherits all three turns.
  const shoulder = link(desk, 0.478, 0.946, 0.77, plank)
  const elbow = link(shoulder, 0, 0.77, 0.551, teal)
  const wrist = link(elbow, 0, 0.551, 0.422, plank)
  const tip = group(wrist, 0, 0.422, 0.073)
  const shape = starGeometry(5)
  m.mesh(tip, shape, '#ed8b23', [0, 0, 0]).scale.setScalar(0.214)
  m.batch(tip)
  const shine = new MeshBasicMaterial({ color: '#ffea72' })
  m.mesh(tip, shape, shine, [0, 0, 0.036]).scale.setScalar(0.166)
  const glow = halo(m, tip, 0, 0, 0.436)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, desk.position.x)
    desk.visible = visible
    if (!visible && game.time > 0)
      return
    const near = smooth((3.8 - Math.abs(game.x - desk.position.x)) / 2.57)
    deskCap.visible = !game.wearingGradCap
    deskCap.position.y = 0.8 + 0.025 * Math.sin(t * 2.4) * near
    const wave = t * 3.25
    const pulse = game.pulse('thesis', 1.1)
    const swing = (1 - pulse) * Math.PI * 4
    const reach = pulse * smooth((1 - pulse) * 6)
    shoulder.rotation.z = 0.095 + near * (0.013 + 0.13 * Math.sin(wave)) - 0.36 * pulse * Math.sin(swing)
    elbow.rotation.z = 1.154 - near * (0.33 + 0.38 * Math.sin(wave - 0.86)) - 0.54 * reach * Math.sin(swing - 0.85)
    wrist.rotation.z = -0.498 - near * (0.34 + 0.55 * Math.cos(wave - 1.3)) - 0.87 * reach * Math.sin(swing - 1.7)
    shine.color.setRGB(1, 0.82 + 0.22 * reach, 0.17 + 0.95 * reach)
    glow.scale.setScalar(1 + reach)
    glow.material.opacity = Math.min(1, 0.61 + near * (0.23 + 0.135 * Math.sin(wave * 2)) + reach)
  }
}

function goldenBurst(root: Group, y: number, z: number) {
  const dust = new InstancedMesh(starGeometry(4), new MeshBasicMaterial({ color: '#ffde68' }), 9)
  dust.visible = dust.castShadow = dust.frustumCulled = false
  dust.userData.keepColor = true
  root.add(dust)
  const mote = new Object3D()
  return (f: number) => {
    dust.visible = f > 0 && f < 1
    if (!dust.visible)
      return
    for (let i = 0; i < dust.count; i++) {
      const spread = (i - 4) * 0.151
      mote.position.set(spread * f, y + f * (1.32 + i % 3 * 0.21 - f * 1.12), z + 0.07 * Math.sin(i))
      mote.rotation.z = i + f * 4
      mote.scale.setScalar((0.026 + i % 2 * 0.016) * Math.sin(Math.PI * f))
      mote.updateMatrix()
      dust.setMatrixAt(i, mote.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
  }
}

function foxtail(m: Models, scene: Group, x: number, y: number, size: number) {
  const root = group(scene, x, y, -0.61)
  const tuft = group(root)
  tuft.scale.setScalar(size)
  if (x > gradHollow.right - 0.36 || (x > propsX.hotpot && x < stations.launch))
    tuft.rotation.y = Math.PI
  const head = new SphereGeometry(1, 7, 6)
  const bristle = new CylinderGeometry(0, 0.019, 0.084, 4)
  for (const k of [-1, 0, 1]) {
    const h = 0.707 - 0.116 * Math.abs(k) + k * 0.046
    const bend = k * 0.225 + 0.065
    const path = new CatmullRomCurve3([new Vector3(0.055 * k, 0, 0), new Vector3(0.079 * k, h * 0.56, 0), new Vector3(bend, h, 0)])
    m.mesh(tuft, new TubeGeometry(path, 6, 0.012, 5), '#619445', [0, 0, 0])
    m.mesh(tuft, head, k ? '#83b847' : '#619445', [k * 0.132, 0.181, 0.048], [0.044, 0.218, 0.027]).rotation.z = -k * 0.62
    const ear = group(tuft, bend, h)
    ear.rotation.z = -0.27 - k * 0.49
    m.mesh(ear, head, '#c4be49', [0, 0.121, 0], [0.052, 0.156, 0.05])
    for (let j = 0; j < 5; j++) {
      for (const side of [-1, 1]) {
        const r = 0.024 + 0.017 * Math.sin(j * Math.PI / 4)
        m.mesh(ear, bristle, j < 2 ? '#b0ce54' : '#f1d36b', [side * r, 0.036 + j * 0.052, 0.014]).rotation.z = -side * 0.48
      }
    }
    ear.updateMatrix()
    for (const part of [...ear.children]) {
      part.applyMatrix4(ear.matrix)
      tuft.add(part)
    }
    tuft.remove(ear)
  }
  m.batch(tuft)
  const pollen = x === propsX.foxtail ? goldenBurst(root, 0.846, 0.09) : undefined
  return (game: Journey, t: number) => {
    root.visible = inTrailRange(game.x, x)
    if (!root.visible && game.time > 0)
      return
    const p = pollen ? game.pulse('foxtail', 1.2) : 0
    tuft.rotation.z = (y ? 0.064 : 0.114) * Math.sin(t * 2.6 + x * 3) + p * 0.56 * Math.sin((1 - p) * 19)
    pollen?.(1 - p)
  }
}

function springPlank(m: Models, scene: Group) {
  const pitY = gradHollow.y - 0.24
  const root = group(scene, (gradHollow.left + gradHollow.right) / 2, pitY, 0)
  root.name = 'GradSpringboard'
  // Grounded stone/iron base plate and brass lower collar inside the recessed pit.
  m.box(root, '#7c6a5e', [0, 0.018, 0], [0.46, 0.036, 0.56], 0.012)
  m.mesh(root, new CylinderGeometry(0.115, 0.128, 0.022, 16), brass, [0, 0.044, 0])
  m.batch(root)
  const coil = Array.from({ length: 43 }, (_, i) => {
    const angle = i * Math.PI * 7 / 42
    return new Vector3(0.092 * Math.cos(angle), 0.115 * i / 42, 0.092 * Math.sin(angle))
  })
  const spring = m.mesh(root, new TubeGeometry(new CatmullRomCurve3(coil), 48, 0.017, 6), brass, [0, 0.046, 0])
  const saddle = group(root)
  m.mesh(saddle, new CylinderGeometry(0.108, 0.108, 0.02, 16), brass, [0, 0, 0])
  m.ball(saddle, brass, [0, 0.014, 0], [0.058, 0.022, 0.18])
  m.batch(saddle)
  const board = group(root)
  board.name = 'GradSpringBoard'
  m.box(board, wood, [0, -0.014, 0], [0.71, 0.034, 0.74], 0.014)
  m.box(board, '#e5a262', [0, 0.014, 0], [0.75, 0.036, 0.78], 0.014)
  for (const k of [-1, 1]) {
    m.box(board, '#b76f42', [0, 0.0325, k * 0.135], [0.68, 0.003, 0.01])
    m.beam(board, brass, [k * 0.255, 0.01, 0.378], [k * 0.255, 0.01, 0.394], 0.02)
  }
  m.batch(board)
  const trim = m.box(board, new MeshBasicMaterial({ color: '#ffdc81' }), [0, 0.014, 0.394], [0.64, 0.016, 0.006])
  trim.castShadow = false
  const restY = 0.208
  const sparks = goldenBurst(root, 0.24, 0.4)
  return (game: Journey, t: number) => {
    root.visible = inTrailRange(game.x, root.position.x)
    if (!root.visible && game.time > 0)
      return
    const locked = game.gradAttempts >= 1
    const onBoard = game.phase === 'trail' && game.grounded && game.x > gradHollow.left && game.x < gradHollow.right
    const f = locked ? MathUtils.clamp((game.time - game.gradBounceAt) / 0.85, 0, 1) : 0
    const wobble = Math.cos(f * 16) * (1 - f) ** 2
    const dip = Math.sin(f * 16) * (1 - f) ** 2
    if (locked) {
      board.rotation.z = -0.1 * wobble
      board.position.y = restY - 0.052 * dip
    }
    else if (onBoard) {
      board.rotation.z = 0
      board.position.y = restY
    }
    else {
      board.rotation.z = -0.1 + 0.025 * Math.sin(t * 3)
      board.position.y = restY + 0.012 * Math.sin(t * 4)
    }
    saddle.position.y = board.position.y - 0.042
    spring.scale.y = Math.max(0.25, (board.position.y - 0.09) / 0.115)
    trim.visible = locked
    sparks(f)
  }
}

export function makePrologue(m: Models, scene: Group) {
  const birth = birth1997(m, scene)
  const grass = [
    foxtail(m, scene, -92.2, 0, 0.69),
    foxtail(m, scene, -91.91, 0, 0.5),
    foxtail(m, scene, propsX.foxtail, 0, 1),
    foxtail(m, scene, -89.26, 0, 0.55),
    foxtail(m, scene, -80.58, gradHollow.y - 0.24, 0.53),
    foxtail(m, scene, -79.88, gradHollow.y - 0.24, 0.48),
  ]
  const step = springPlank(m, scene)
  const ocean = seasideOcean(m, scene)
  const breeze = seasideTown(m, scene)
  const play = cassette(m, scene)
  const decide = bedside(m, scene)
  const run = hamster(m, scene)
  const reveal = admission(m, scene)
  const wave = thesis(m, scene)
  let previous = 0
  return (game: Journey, time: number) => {
    const dt = Math.max(0, time - previous)
    previous = time
    birth(game, time)
    for (const sway of grass)
      sway(game, time)
    step(game, time)
    ocean(game, time)
    breeze(game, time, dt)
    play(game, time)
    decide(game, time, dt)
    run(game, time, dt)
    reveal(game, time, dt)
    wave(game, time)
  }
}
