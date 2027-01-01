import type { Group } from 'three'
import type { Models } from '../models'
import { ExtrudeGeometry, Shape } from 'three'
import { group } from '../models'
import { backpack } from './backpack'
import { paint } from './ink'
import { skin } from './portrait'
import { tailor } from './shape'

const jacket = '#2c2f3d'
const cuff = '#20212a'
const trousers = '#242739'
const boot = '#282a39'

export function coat(m: Models, body: Group) {
  const sides = m.mobile ? 12 : 20
  m.box(body, trousers, [0, 0.589, 0], [0.428, 0.177, 0.321], 0.081)
  m.mesh(body, tailor(jacket, [
    [0.578, 0.205, 0.148, 0, 0, 0.7],
    [0.596, 0.242, 0.176],
    [0.642, 0.247, 0.184],
    [0.73, 0.24, 0.182],
    [0.821, 0.232, 0.176],
    [0.947, 0.245, 0.18],
    [1.053, 0.254, 0.164],
    [1.113, 0.221, 0.151],
    [1.164, 0.107, 0.105, 0, 0, 0.6],
  ], 0.65, sides), '#fff', [0, 0, 0])
  m.box(body, '#11131b', [0, 0.79, 0.181], [0.016, 0.367, 0.011])
  for (let i = 0; i < 4; i++)
    m.ball(body, '#85889c', [0.026, 0.653 + 0.079 * i, 0.184], [0.011, 0.011, 0.006], true)

  for (const k of [-1, 1]) {
    const lapel = new Shape()
    lapel.moveTo(0, 0)
    lapel.lineTo(0.108, 0.14)
    lapel.lineTo(0.078, 0.156)
    lapel.lineTo(0.136, 0.173)
    lapel.lineTo(0.092, 0.259)
    lapel.lineTo(0.035, 0.213)
    lapel.closePath()
    const fold = new ExtrudeGeometry(lapel, { depth: 0.016, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 })
    if (k === -1)
      fold.rotateY(Math.PI).translate(0, 0, 0.016)
    m.mesh(body, fold, '#3c3e47', [k * 0.008, 0.889, 0.189]).rotation.y = k * 0.26
    m.beam(body, '#44444e', [k * 0.137, 0.666, 0.176], [k * 0.191, 0.766, 0.144], 0.009)
  }
  return backpack(m, body)
}

function shoe(m: Models, foot: Group) {
  m.box(foot, '#16151a', [0, -0.079, 0.042], [0.209, 0.054, 0.333], 0.024)
  m.box(foot, '#59596a', [0, -0.051, 0.042], [0.21, 0.021, 0.331], 0.01)
  m.box(foot, boot, [0, -0.005, 0.04], [0.208, 0.124, 0.324], 0.059)
  m.box(foot, boot, [0, 0.047, -0.005], [0.198, 0.19, 0.214], 0.046)
  m.box(foot, '#181820', [0, 0.128, -0.005], [0.206, 0.042, 0.218], 0.02)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 0.115 - i * 0.024
      const z = 0.105 + i * 0.005
      m.beam(foot, '#999bab', [side * 0.051, y, z], [-side * 0.051, y - 0.024, z + 0.006], 0.0048)
    }
  }
  paint(m, foot)
}

export function limbs(m: Models, body: Group, k: number) {
  const sides = m.mobile ? 12 : 20
  const side = k > 0 ? 'Left' : 'Right'
  const arm = group(body, k * 0.233, 1.044, 0)
  arm.name = `${side}UpperArm`
  m.mesh(arm, tailor(jacket, [
    [-0.239, 0.093, 0.094, 0.048 * k, -0.012, 0.76],
    [-0.185, 0.102, 0.111, 0.05 * k, -0.012],
    [-0.07, 0.11, 0.119, 0.029 * k],
    [0.015, 0.108, 0.109],
    [0.063, 0.077, 0.074],
    [0.081, 0.024, 0.025],
  ], 0.8, sides), '#fff', [0, 0, 0])
  const elbow = group(arm, k * 0.048, -0.205, -0.014)
  elbow.name = `${side}Forearm`
  m.mesh(elbow, tailor(jacket, [
    [-0.193, 0.079, 0.079, -0.019 * k],
    [-0.154, 0.096, 0.096, -0.015 * k],
    [-0.043, 0.097, 0.1],
    [0.018, 0.096, 0.097],
    [0.064, 0.047, 0.051],
  ], 0.8, sides), '#fff', [0, 0, 0])
  m.beam(elbow, cuff, [-0.018 * k, -0.171, 0], [-0.019 * k, -0.217, 0], 0.079)
  const hand = group(elbow, -0.017 * k, -0.205, 0)
  hand.name = `${side}Hand`
  hand.rotation.y = k * 0.2
  m.ball(hand, skin, [0, -0.041, 0.008], [0.043, 0.063, 0.066])
  m.ball(hand, '#ffceb6', [-0.02 * k, -0.044, 0.071], [0.022, 0.036, 0.023]).rotation.x = -0.67
  for (let j = 0; j < 4; j++) {
    const len = [0.04, 0.051, 0.056, 0.052][j]
    const finger = m.ball(hand, skin, [-0.005 * k, -0.063 - len / 2, -0.039 + j * 0.031], [0.024, len, 0.018])
    finger.rotation.z = -k * 0.23
    finger.rotation.x = (1.6 - j) * 0.17
  }
  const handMesh = paint(m, hand, { line: 0.0035, ink: '#7a4c48', light: 0.16 })
  if (handMesh && m.mobile)
    handMesh.castShadow = false

  const leg = group(body, k * 0.112, 0.6, 0)
  leg.name = `${side}Thigh`
  m.mesh(leg, tailor(trousers, [
    [-0.247, 0.09, 0.103],
    [-0.218, 0.109, 0.119, 0, 0.014],
    [-0.185, 0.106, 0.119],
    [-0.081, 0.114, 0.143],
    [0.016, 0.113, 0.147],
  ], 0.8, sides), '#fff', [0, 0, 0])
  const knee = group(leg, 0, -0.229, 0)
  knee.name = `${side}Shin`
  m.mesh(knee, tailor(trousers, [
    [-0.174, 0.077, 0.086],
    [-0.143, 0.103, 0.11],
    [-0.122, 0.09, 0.1, 0, 0, 0.83],
    [-0.083, 0.102, 0.112, 0, -0.008],
    [-0.02, 0.103, 0.113],
    [0.02, 0.108, 0.128],
    [0.069, 0.088, 0.09],
  ], 0.8, sides), '#fff', [0, 0, 0])
  const foot = group(knee, 0, -0.265, 0)
  foot.name = `${side}Boot`
  shoe(m, foot)
  for (const joint of [arm, elbow, leg, knee])
    paint(m, joint)
  return { arm, elbow, hand, leg, knee, foot, k }
}
