import type { Group, Vector3 } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import { Color, CylinderGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three'
import { clamp, cottageBounds, cottageLocal, ground, landmarks, meadowSurfaceAt, meadowTodoSpot, smooth } from '../game/level'
import { Garden } from './art'
import { makeDivergenceMeter } from './divergenceMeter'
import { group, randomSource } from './models'
import { acBody, coupletSet, windowFrame } from './parts'
import { desktopQuality } from './quality'
import { fence } from './trail'
import { buildAiGrassCharm, buildYunPadDiorama, buildYunTodoStand } from './workEggs'
import { makeWorldlines } from './worldlines'

const amber = '#925437'
const plaster = '#fff3d5'

function cottage(m: Models, root: Group) {
  const house = group(root)
  house.rotation.y = cottageBounds.yaw
  const roof = group(house)
  m.box(house, '#93897c', [0, 0.04, 0], [4.9, 0.54, 3.72], 0.06)
  m.box(house, plaster, [0, 1.42, 0], [4.8, 2.24, 3.6], 0.11)
  m.box(house, '#b96e44', [0, 0.34, 0], [4.86, 0.14, 3.68], 0.035)
  // A square section rotated by 45 degrees fills the end gables.
  m.box(house, plaster, [0, 2.37, 0], [4.78, 2.534, 2.534]).rotation.x = Math.PI / 4
  m.box(roof, '#3e6282', [0, 4.28, 0], [5.56, 0.22, 0.3], 0.105)
  for (const k of [-1, 1]) {
    const side = group(roof, 0, 4.25, 0)
    side.rotation.x = k * Math.PI / 4
    m.box(side, '#3e6282', [0, 0, k * 1.58], [5.45, 0.155, 3.19])
    for (let x = -2.7; x <= 2.72; x += 0.225)
      m.beam(side, '#618cb2', [x, 0.08, 0], [x, 0.08, 3.19 * k], 0.046)
    m.box(side, amber, [0, -0.134, k * 3.11], [5.45, 0.15, 0.117], 0.035)
    for (const x of [-2.71, 2.71])
      m.box(side, amber, [x, 0, k * 1.59], [0.12, 0.22, 3.21], 0.035)
    m.batch(side)
    for (const x of [-2.33, 2.33])
      m.box(house, amber, [x, 1.36, 1.79 * k], [0.18, 2.23, 0.175], 0.045)
    for (const wall of [0, Math.PI / 2]) {
      const window = group(house, wall ? k * 2.39 : k * 1.43, 1.42, wall ? 0 : 1.81)
      window.rotation.y = wall * k
      windowFrame(m, window, {
        position: [0, 0, 0],
        width: 0.98,
        height: 1.12,
        frame: amber,
        glass: '#ffdc84',
        glow: true,
        sill: '#c07d52',
      })
      m.batch(window)
    }
  }
  // Keep the AC on the gable, clear of the roof and the side window.
  const ac = group(house, 2.551, 2.676, 0)
  ac.rotation.y = Math.PI / 2
  ac.scale.setScalar(0.92)
  acBody(m, ac)
  m.box(house, amber, [0, 1.16, 1.81], [1.05, 1.93, 0.13])
  m.box(house, '#b96e44', [0, 1.148, 1.876], [0.88, 1.74, 0.036], 0.017)
  m.ball(house, '#eaae58', [0.364, 0.89, 1.914], [0.068, 0.068, 0.069])
  const entrance = group(house, 0, 0.206, 1.911)
  entrance.scale.set(1, 0.785, 1)
  for (const k of [-1, 1])
    m.box(house, amber, [k * 0.65, 0.949, 1.846], [0.25, 1.33, 0.095])
  coupletSet(m, entrance, { style: 'festive' })

  // Warm glass is baked into the same vertex colours as the trim so the
  // alpha-hashed occluder fades the lamp, windows and walls together.
  m.beam(house, amber, [0.854, 1.926, 1.78], [0.854, 1.926, 2.063], 0.028)
  m.mesh(house, new CylinderGeometry(0.05, 0.106, 0.104, 12), '#634436', [0.854, 1.86, 2.058])
  m.ball(house, '#ffe186', [0.854, 1.74, 2.058], [0.087, 0.132, 0.087])
  m.beam(house, amber, [0.854, 1.622, 2.058], [0.854, 1.66, 2.058], 0.084)
  for (const k of [-1, 1]) {
    const x = k * 1.26
    m.mesh(house, new CylinderGeometry(0.257, 0.18, 0.366, 14), '#c05c36', [x, 0.19, 2.106])
    m.beam(house, '#f59a64', [x, 0.32, 2.106], [x, 0.394, 2.106], 0.281)
    for (let i = -2; i <= 2; i++) {
      const y = 0.574 + 0.08 * Math.cos(i * 2)
      const z = 2.106 + 0.105 * Math.sin(i * 4)
      m.ball(house, i % 2 ? '#619848' : '#8abd42', [x + i * 0.091, y - 0.074, z], [0.117, 0.207, 0.096]).rotation.z = -i * 0.38
      m.ball(house, i % 2 ? '#ff7464' : '#ffdf67', [x + i * 0.13, y + 0.08, z + 0.052], [0.08, 0.083, 0.074])
    }
  }
  m.box(house, '#945339', [0, 0.269, 2.086], [1.08, 0.028, 0.374], 0.013)
  m.box(house, '#df9c5c', [0, 0.285, 2.086], [1, 0.009, 0.31])
  for (const k of [-1, 1])
    m.box(house, '#934c34', [k * 0.409, 0.291, 2.086], [0.03, 0.008, 0.31])
  m.box(roof, '#c08e77', [-1.48, 3.78, -0.6], [0.54, 1.73, 0.5], 0.05)
  m.box(roof, '#77614e', [-1.48, 4.66, -0.6], [0.65, 0.21, 0.64], 0.05)
  for (const i of [0, 1])
    m.box(house, '#c0ac91', [0, 0.068 + i * 0.12, 2.36 - i * 0.3], [1.36, 0.13, 0.46], 0.035)
  m.batch(roof)
  m.batch(house)
  return roof
}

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

function path(x: number, z: number) {
  const centre = 0.34 * Math.sin((x - 46) * 0.39)
  return smooth((1.12 - Math.abs(z - centre)) * 2.4) * (1 - smooth((x - 49) / 7))
}

function terrain(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const [segX, segZ] = quality.terrainSegments
  const mesh = new PlaneGeometry(188, 152, segX, segZ)
  mesh.rotateX(-Math.PI / 2)
  mesh.translate(62, 0, 0)
  const random = randomSource(50)
  const points = mesh.attributes.position
  const colours = new Float32BufferAttribute(new Float32Array(points.count * 3), 3)
  const shady = new Color('#69a33e')
  const light = new Color('#cade50')
  const sand = new Color('#edc880')
  const colour = new Color()
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const z = points.getZ(i)
    const bank = smooth((46 - x) / 4)
    points.setY(i, meadowSurfaceAt(x, z))
    const h = 0.52 + 0.26 * Math.cos(x * 0.41 + z * 0.4) + 0.15 * Math.sin(x * 1.41 - z * 0.86) + 0.16 * (random() - 0.5)
    colour.copy(shady).lerp(light, h).lerp(sand, path(x, z) * (1 - bank)).multiplyScalar(0.91 + 0.13 * random())
    colours.setXYZ(i, colour.r, colour.g, colour.b)
  }
  mesh.setAttribute('color', colours)
  mesh.computeVertexNormals()
  const material = new MeshLambertMaterial({ vertexColors: true, map: art.turf })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 pigment = texture2D(map, vMapUv).rgb;
        float grain = dot(pigment, vec3(.3,.62,.08));
        diffuseColor.rgb *= .46 + 1.04 * grain;`)
  }
  m.mesh(root, mesh, material, [0, 0, 0]).castShadow = false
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

function fadeSurface(building: Group) {
  const surface = new MeshLambertMaterial({ vertexColors: true, alphaHash: true })
  building.traverse((part) => {
    if (part instanceof Mesh)
      part.material = surface
  })
  return surface
}

function cottageOccluder(building: Group, eaves: Group) {
  const surface = fadeSurface(building)
  const roof = fadeSurface(eaves)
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
    const above = smooth((Math.min(eye.y, game.y + 1.18) - building.position.y - 4.77 * scale) / 0.4)
    const wallGap = clearance(sx, sz, rx, rz, 2.46 * scale, 1.95 * scale)
    const roofGap = clearance(sx, sz, rx, rz, halfWidth, halfDepth)
    const wallAlpha = Math.max(above, smooth((wallGap - 0.14) / 0.24))
    const roofAlpha = Math.max(above, smooth((roofGap - 0.02) / 0.14))
    surface.opacity = wallAlpha >= 0.95 ? 1 : wallAlpha
    roof.opacity = roofAlpha >= 0.95 ? 1 : roofAlpha
    building.visible = Math.max(surface.opacity, roof.opacity) > 0.01
  }
}

function occluder(building: Group, radius: number) {
  const surface = fadeSurface(building)
  return (game: Journey, eye: Vector3) => {
    const dx = eye.x - game.x
    const dz = eye.z - game.z
    const x = building.position.x - game.x
    const z = building.position.z - game.z
    const t = clamp((x * dx + z * dz) / (dx * dx + dz * dz))
    const distance = Math.hypot(x - dx * t, z - dz * t)
    surface.opacity = 1 - smooth(t * 6) * (1 - smooth((distance - radius) / 1.12))
    building.visible = surface.opacity > 0.01
  }
}

export function makeMeadow(m: Models, root: Group, art: Art, quality: QualityProfile = desktopQuality) {
  terrain(m, root, art, quality)
  const random = randomSource(1106)
  const garden = new Garden()
  const rocks = group(root)
  const [home, mill, peach] = landmarks
  const farm = group(root, home.x, ground(home.x, home.z), home.z)
  farm.scale.setScalar(cottageBounds.scale)
  const roof = cottage(m, farm)
  const padRoot = group(root, 68.2, ground(68.2, 8.2), 8.2)
  padRoot.rotation.y = cottageBounds.yaw
  padRoot.scale.setScalar(1.12)
  const animateYardPad = buildYunPadDiorama(m, padRoot)
  const yardAiCharms = (
    [
      ['codex', 66.5, 7.7, 0.25],
      ['claude', 67.3, 6.8, -0.18],
      ['gemini', 69.5, 7.3, -0.28],
    ] as const
  ).map(([kind, x, z, yaw]) => {
    const holder = group(root, x, ground(x, z), z)
    holder.rotation.y = yaw
    return buildAiGrassCharm(m, holder, kind, 0.68)
  })
  const tower = group(root, mill.x, ground(mill.x, mill.z), mill.z)
  tower.scale.setScalar(0.74)
  const sails = windmill(m, tower)
  const showHome = cottageOccluder(farm, roof)
  const showMill = occluder(tower, 1.88)

  function tree(x: number, z: number, size: number, flower = false) {
    garden.place(flower ? 4 : 5, x, ground(x, z) - 0.18, z, size, 0, 0.92 + random() * 0.13)
  }
  tree(peach.x, peach.z, 5.48, true)
  tree(55.5, -14.35, 7.5)
  tree(72.6, 9.6, 4.85)
  tree(94.1, -33.4, 4.44)
  for (let i = 0; i < 108; i++) {
    const x = 55 + random() * 89
    const z = random() * 121 - 60
    if (Math.abs(z) > 41 || (x > 112 && Math.abs(z) > 22))
      tree(x, z, 3.26 + random() * 5.8)
  }
  for (const [x, z, l, a] of [[65.5, 7.1, 3, -1.3], [66.2, 14.7, 4.8, -1.83], [81, -24, 5.8, -1.51]]) {
    const rail = group(root, x, ground(x, z), z)
    rail.rotation.y = a
    rail.rotation.z = Math.atan((ground(x + l * Math.cos(a), z - l * Math.sin(a)) - rail.position.y) / l)
    fence(m, rail, l)
    m.batch(rail)
  }
  for (let i = 0; i < 146; i++) {
    const x = 48.8 + random() * 66
    const z = (random() - 0.5) * 93
    if (Math.abs(z) < 3 && x < 61)
      continue
    if (Math.hypot(x - meadowTodoSpot.x, z - meadowTodoSpot.z) < 1.8)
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
    if (path(x, z) > random())
      continue
    const colour = Math.sin(x * 0.82 - z * 0.31) + Math.cos(z * 0.75)
    const kind = random() < 0.25 + colour * 0.12 ? (random() > 0.57 ? 2 : 1) : 0
    const h = (0.14 + 0.27 * random()) * (kind ? 1.08 : 0.86) * grassScale
    garden.place(kind, x, ground(x, z) - 0.046, z, h, -Math.PI / 2 + (random() - 0.5) * 2.82, 0.69 + random() * 0.41, 1.26)
  }
  // Soften the edge of the long, front-facing rows at the foot of the
  // cliff. The bank is visible only after the camera opens into the field.
  for (let i = 0; i < bankCount; i++) {
    const x = 46 - 74 * random() ** 1.65
    const d = random()
    const z = 3.34 + d ** 2 * 8.5 + 0.41 * Math.sin(x * 1.42)
    const kind = random() < 0.73 ? 0 : random() < 0.5 ? 1 : 3
    const h = (0.22 + random() * 0.36) * (1 + 1.24 * (1 - d) ** 2) * grassScale
    garden.place(kind, x, meadowSurfaceAt(x, z) - h * 0.18, z, h, random() * Math.PI, 0.81 + 0.22 * random())
  }
  const breeze = garden.build(root, art, quality.alphaToCoverage)
  const updateWorldlines = makeWorldlines(m, root, quality)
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
  m.box(todoCharm, new MeshBasicMaterial({ color: '#1c84ff' }), [0, 0, 0], [0.22, 0.22, 0.055], 0.05)
  m.box(todoCharm, new MeshBasicMaterial({ color: '#33c9ff' }), [0, 0.072, 0.004], [0.18, 0.048, 0.052], 0.024)
  m.beam(todoCharm, new MeshBasicMaterial({ color: '#d8f1ff' }), [-0.058, 0.002, 0.035], [-0.015, -0.042, 0.035], 0.018)
  m.beam(todoCharm, new MeshBasicMaterial({ color: '#ffffff' }), [-0.018, -0.046, 0.04], [0.062, 0.046, 0.04], 0.018)
  todoCharm.traverse((child) => {
    child.castShadow = false
    child.userData.keepColor = true
  })
  return (t: number, game: Journey, eye: Vector3, reveal = smooth(game.turn / 0.69), reduced = false) => {
    animateYardPad(0, t, game)
    for (const animateCharm of yardAiCharms)
      animateCharm(0, t, game)
    showHome(game, eye)
    showMill(game, eye)
    breeze(t)
    sails.rotation.z = 0.7 - t * 0.38
    updateWorldlines(t, game, reveal, reduced)
    updateDivergenceMeter(t, game, reveal, reduced)
    const todoVis = smooth((reveal - 0.15) / 0.85)
    meadowTodoGroup.visible = todoVis > 0.001
    if (meadowTodoGroup.visible) {
      const pulse = Math.max(game.pulse('meadowTodo', 1.1), game.pulse('yunTodo', 1.1))
      animateMeadowTodo(pulse, reduced ? 1.8 : t, game)
      todoCharm.position.y = 1.82 + (reduced ? 0 : Math.sin(t * 2.2) * 0.06) + pulse * 0.1
      todoCharm.rotation.y = reduced ? 0 : Math.sin(t * 0.9) * 0.25
    }
  }
}
