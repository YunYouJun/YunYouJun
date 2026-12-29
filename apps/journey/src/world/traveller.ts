import type { Group } from 'three'
import type { Models } from './models'
import { MathUtils } from 'three'
import { paint } from './hero/ink'
import { coat, limbs } from './hero/outfit'
import { headHeight, portrait } from './hero/portrait'
import { scarf } from './hero/scarf'
import { group } from './models'

export interface Pose {
  time: number
  stride: number
  run: number
  flight: number
  turn: number
  look: number
  tilt: number
  hello?: number
}

// Local +Z faces forward. The foot plane, body joints and scarf morphs are
// shared by the live game and the exported animation clips.
export function buildTraveller(m: Models, scene: Group) {
  const root = group(scene)
  root.name = 'YunYouJun'
  const body = group(root)
  body.name = 'Coat'
  const { head, eyes } = portrait(m, body)
  coat(m, body)
  const wave = scarf(m, body)
  const joints = [-1, 1].map(k => limbs(m, body, k))
  paint(m, body)
  function pose({ time, stride, run, flight, turn, look, tilt, hello = 0 }: Pose) {
    body.position.y = run * 0.039 * Math.sin(stride) ** 2
    body.rotation.x = run * 0.083 + flight * 0.045
    const breath = time * Math.PI / 2.4
    head.rotation.x = Math.sin(breath * 2) * 0.022 - run * 0.055 - tilt
    head.position.y = headHeight + 0.009 * Math.sin(breath * 2)
    head.rotation.y = 0.048 * Math.sin(breath) + look
    head.rotation.z = 0.016 * Math.cos(breath) - look * 0.104
    eyes.scale.y = 1 - 0.94 * MathUtils.smoothstep(0.12 - Math.abs(time % 4.8 - 3.6), 0, 0.105)
    for (const { leg, knee, foot, arm, elbow, k } of joints) {
      const swing = k * Math.sin(stride)
      leg.rotation.x = -swing * 0.65 * run + (k === 1 ? -0.84 : 0.31) * flight - k * 0.109 * (1 - run)
      knee.rotation.x = Math.max(0, k * Math.cos(stride)) * 0.76 * run + 0.54 * flight
      foot.rotation.x = -leg.rotation.x - knee.rotation.x + run * Math.max(0, -swing) * 0.67 + flight * 0.32
      arm.rotation.x = swing * 0.69 * run - flight * 0.32 + (0.04 + 0.15 * k) * (1 - run)
      arm.rotation.z = k * (flight * 1.08 + run * 0.12 + 0.08)
      elbow.rotation.x = -0.24 - run * 0.79 - flight * 0.17
      if (k === 1) {
        arm.rotation.x -= 1.61 * hello
        arm.rotation.z += 0.34 * hello
        elbow.rotation.z = 0.27 * hello
        elbow.rotation.x -= (0.86 + 0.29 * Math.sin(time * 9)) * hello
      }
    }
    wave(breath * 4, Math.max(run, flight), turn)
  }
  return { root, pose }
}
