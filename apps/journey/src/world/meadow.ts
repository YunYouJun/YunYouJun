import type { Group, Vector3 } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { Color, CylinderGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three'
import { clamp, ground, landmarks, smooth } from '../game/level'
import { Garden } from './art'
import { group, randomSource } from './models'
import { fence } from './trail'

const amber = '#925437'
const plaster = '#fff3d5'

function cottage(m: Models, root: Group) {
  const house = group(root)
  house.rotation.y = -1.23
  m.box(house, '#93897c', [0, 0.04, 0], [4.9, 0.54, 3.72])
  m.box(house, plaster, [0, 1.42, 0], [4.8, 2.24, 3.6])
  // A square section rotated by 45 degrees fills the end gables.
  m.box(house, plaster, [0, 2.37, 0], [4.78, 2.534, 2.534]).rotation.x = Math.PI / 4
  for (const k of [-1, 1]) {
    const side = group(house, 0, 4.25, 0)
    side.rotation.x = k * Math.PI / 4
    m.box(side, '#3e6282', [0, 0, k * 1.58], [5.45, 0.155, 3.19])
    for (let x = -2.7; x <= 2.72; x += 0.225)
      m.beam(side, '#618cb2', [x, 0.08, 0], [x, 0.08, 3.19 * k], 0.046)
    m.box(side, amber, [0, -0.134, k * 3.11], [5.45, 0.15, 0.117])
    for (const x of [-2.71, 2.71])
      m.box(side, amber, [x, 0, k * 1.59], [0.12, 0.22, 3.21])
    m.batch(side)
    for (const x of [-2.33, 2.33])
      m.box(house, amber, [x, 1.36, 1.79 * k], [0.18, 2.23, 0.175])
    for (const wall of [0, Math.PI / 2]) {
      const window = group(house, wall ? k * 2.39 : k * 1.43, 1.42, wall ? 0 : 1.81)
      window.rotation.y = wall * k
      m.box(window, amber, [0, 0, 0], [0.98, 1.12, 0.13])
      m.box(window, '#77a8be', [0, 0, 0.072], [0.84, 0.92, 0.047])
      m.box(window, amber, [0, 0, 0.104], [0.084, 1.04, 0.056])
      m.box(window, amber, [0, 0, 0.104], [0.92, 0.074, 0.058])
      m.box(window, '#c07d52', [0, -0.56, 0.094], [1.15, 0.1, 0.24])
      m.batch(window)
    }
  }
  m.box(house, amber, [0, 1.16, 1.81], [1.05, 1.93, 0.13])
  m.ball(house, '#eaae58', [0.37, 1.14, 1.914], [0.068, 0.068, 0.069])
  m.box(house, '#c08e77', [-1.48, 3.78, -0.6], [0.54, 1.73, 0.5])
  m.box(house, '#77614e', [-1.48, 4.66, -0.6], [0.65, 0.21, 0.64])
  for (const i of [0, 1])
    m.box(house, '#c0ac91', [0, 0.068 + i * 0.12, 2.38 - i * 0.32], [1.36, 0.13, 0.46])
  m.batch(house)
}

function windmill(m: Models, root: Group) {
  root.rotation.y = -1.03
  m.mesh(root, new CylinderGeometry(1.01, 1.78, 6.08, 16), plaster, [0, 2.68, 0])
  m.mesh(root, new CylinderGeometry(0.038, 1.55, 1.83, 16), '#505974', [0, 6.57, 0])
  m.box(root, amber, [0, 0.96, 1.58], [0.96, 2.07, 0.26])
  m.beam(root, '#a87356', [0, 5.43, 0.33], [0, 5.43, 2.02], 0.15)
  const sails = group(root, 0, 5.43, 2.16)
  m.ball(sails, amber, [0, 0, 0], [0.32, 0.32, 0.25], true)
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

function surfaceAt(x: number, z: number) {
  const bank = smooth((46 - x) / 4)
  const bankY = -2.74 - Math.abs(z) * 0.045 + Math.sin(x * 0.42 - z * 0.32) * 0.34
  return ground(x, z) * (1 - bank) + bankY * bank - 0.019
}

function terrain(m: Models, root: Group, art: Art) {
  const mesh = new PlaneGeometry(188, 152, 376, 272)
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
    points.setY(i, surfaceAt(x, z))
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

// Fade only scenery that crosses the segment from the camera to the player.
function occluder(building: Group, radius: number) {
  const surface = new MeshLambertMaterial({ vertexColors: true, alphaHash: true })
  building.traverse((part) => {
    if (part instanceof Mesh)
      part.material = surface
  })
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

export function makeMeadow(m: Models, root: Group, art: Art) {
  terrain(m, root, art)
  const random = randomSource(1106)
  const garden = new Garden()
  const rocks = group(root)
  const [home, mill, peach] = landmarks
  const farm = group(root, home.x, ground(home.x, home.z), home.z)
  farm.scale.setScalar(0.83)
  cottage(m, farm)
  const tower = group(root, mill.x, ground(mill.x, mill.z), mill.z)
  tower.scale.setScalar(0.74)
  const sails = windmill(m, tower)
  const showHome = occluder(farm, 3.26)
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
    const y = ground(x, z)
    const r = 0.22 + random() * 0.52
    m.ball(rocks, random() < 0.4 ? '#acaa86' : '#928c73', [x, y - 0.13, z], [r, r * 0.71, r * 0.94], true)
    garden.place(3, x - 0.5, surfaceAt(x - 0.5, z + 0.33) - 0.09, z + 0.33, r * 1.45, -1.57)
  }
  m.batch(rocks)
  for (let i = 0; i < 22000; i++) {
    const close = i < 4100
    const x = 46 + random() * (close ? 18 : 66)
    const z = (random() - 0.5) * (close ? 29 : 87)
    if (path(x, z) > random())
      continue
    const colour = Math.sin(x * 0.82 - z * 0.31) + Math.cos(z * 0.75)
    const kind = random() < 0.25 + colour * 0.12 ? (random() > 0.57 ? 2 : 1) : 0
    const h = (0.14 + 0.27 * random()) * (kind ? 1.08 : 0.86)
    garden.place(kind, x, ground(x, z) - 0.046, z, h, -Math.PI / 2 + (random() - 0.5) * 2.82, 0.69 + random() * 0.41, 1.26)
  }
  // Soften the edge of the long, front-facing rows at the foot of the
  // cliff. The bank is visible only after the camera opens into the field.
  for (let i = 0; i < 2600; i++) {
    const x = 46 - 74 * random() ** 1.65
    const d = random()
    const z = 3.34 + d ** 2 * 8.5 + 0.41 * Math.sin(x * 1.42)
    const kind = random() < 0.73 ? 0 : random() < 0.5 ? 1 : 3
    const h = (0.22 + random() * 0.36) * (1 + 1.24 * (1 - d) ** 2)
    garden.place(kind, x, surfaceAt(x, z) - h * 0.18, z, h, random() * Math.PI, 0.81 + 0.22 * random())
  }
  const breeze = garden.build(root, art)
  return (t: number, game: Journey, eye: Vector3) => {
    showHome(game, eye)
    showMill(game, eye)
    breeze(t)
    sails.rotation.z = 0.7 - t * 0.38
  }
}
