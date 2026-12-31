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
  bagOpen?: number
  ride?: number
  steer?: number
  gradCap?: boolean
  swim?: number
  climb?: number
  climbPhase?: number
}

// Local +Z faces forward. The foot plane, body joints and scarf morphs are
// shared by the live game and the exported animation clips.
export function buildTraveller(m: Models, scene: Group) {
  const root = group(scene)
  root.name = 'YunYouJun'
  const body = group(root)
  body.name = 'Coat'
  const { head, eyes, gradCap } = portrait(m, body)
  const { zip, hang } = coat(m, body)
  const wave = scarf(m, body)
  const joints = [-1, 1].map(k => limbs(m, body, k))
  paint(m, body)
  function pose({ time, stride, run, flight, turn, look, tilt, hello = 0, bagOpen = 0, ride = 0, steer = 0, gradCap: wearing = false, swim = 0, climb = 0, climbPhase = 0 }: Pose) {
    zip(bagOpen, time)
    gradCap.cap.visible = wearing
    if (wearing)
      gradCap.tassel.rotation.z = 0.08 * Math.sin(time * 3.1) + Math.min(0.26, run * 0.2 + flight * 0.22)
    const walkY = run * 0.039 * Math.sin(stride) ** 2
    const rideY = 0.01 * Math.sin(stride * 1.4) * run
    body.position.y = MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(walkY, rideY, ride), -0.34, swim), 0.02 * Math.sin(climbPhase), climb)
    body.rotation.x = MathUtils.lerp(MathUtils.lerp(MathUtils.lerp(run * 0.083 + flight * 0.045, 0.12 + 0.05 * run, ride), 0.16 * Math.sin(time * 2.8) * 0.35 + 0.14, swim), 0.22, climb)
    const breath = time * Math.PI / 2.4
    head.rotation.x = Math.sin(breath * 2) * 0.022 - run * 0.055 - tilt - 0.18 * swim - 0.12 * climb
    head.position.y = headHeight + 0.009 * Math.sin(breath * 2)
    head.rotation.y = 0.048 * Math.sin(breath) + look + steer * 0.35 * ride
    head.rotation.z = 0.016 * Math.cos(breath) - look * 0.104
    eyes.scale.y = 1 - 0.94 * MathUtils.smoothstep(0.12 - Math.abs(time % 4.8 - 3.6), 0, 0.105)
    for (const { leg, knee, foot, arm, elbow, k } of joints) {
      const swing = k * Math.sin(stride)
      const kick = Math.sin(time * 6.5 + (k > 0 ? 0 : Math.PI))
      const paddle = Math.sin(time * 4.4)
      const rung = Math.sin(climbPhase + (k > 0 ? 0 : Math.PI))
      const legWalk = -swing * 0.65 * run + (k === 1 ? -0.84 : 0.31) * flight - k * 0.109 * (1 - run)
      const kneeWalk = Math.max(0, k * Math.cos(stride)) * 0.76 * run + 0.54 * flight
      const footWalk = -legWalk - kneeWalk + run * Math.max(0, -swing) * 0.67 + flight * 0.32
      let armWalk = swing * 0.69 * run - flight * 0.32 + (0.04 + 0.15 * k) * (1 - run)
      let armZWalk = k * (flight * 1.08 + run * 0.12 + 0.08)
      let elbowWalk = -0.24 - run * 0.79 - flight * 0.17
      let elbowZWalk = 0
      if (k === 1) {
        armWalk -= 1.61 * hello
        armZWalk += 0.34 * hello
        elbowZWalk = 0.27 * hello
        elbowWalk -= (0.86 + 0.29 * Math.sin(time * 9)) * hello
      }
      const legSwim = MathUtils.lerp(MathUtils.lerp(legWalk, -1.78, ride), 0.24 + kick * 0.36, swim)
      const kneeSwim = MathUtils.lerp(MathUtils.lerp(kneeWalk, 1.42, ride), 0.3 + Math.max(0, -kick) * 0.3, swim)
      const footSwim = MathUtils.lerp(MathUtils.lerp(footWalk, 0.21, ride), 0.28, swim)
      const armSwim = MathUtils.lerp(MathUtils.lerp(armWalk, -0.62 - k * steer * 0.16, ride), -0.95 + paddle * 0.42, swim)
      const armZSwim = MathUtils.lerp(MathUtils.lerp(armZWalk, -k * 0.14, ride), k * (0.95 + 0.35 * Math.cos(time * 4.4)), swim)
      const elbowSwim = MathUtils.lerp(MathUtils.lerp(elbowWalk, -0.58, ride), -0.55 - 0.25 * paddle, swim)
      leg.rotation.x = MathUtils.lerp(legSwim, -0.78 - rung * 0.45, climb)
      // Spread the knees around the bag but keep the boots facing forward.
      leg.rotation.z = k * 0.44 * ride
      knee.rotation.x = MathUtils.lerp(kneeSwim, 0.95 + Math.max(0, rung) * 0.48, climb)
      knee.rotation.y = -k * 0.44 * ride
      foot.rotation.x = MathUtils.lerp(footSwim, 0.14, climb)
      arm.rotation.x = MathUtils.lerp(armSwim, -2.05 + rung * 0.55, climb)
      arm.rotation.z = MathUtils.lerp(armZSwim, k * 0.18, climb)
      elbow.rotation.x = MathUtils.lerp(elbowSwim, -0.62 - Math.max(0, -rung) * 0.42, climb)
      elbow.rotation.z = MathUtils.lerp(elbowZWalk, 0, Math.max(ride, swim, climb))
    }
    wave(breath * 4, Math.max(run, flight, ride * (0.28 + 0.85 * run), swim * 0.55, climb * 0.45), turn)
  }
  return { root, pose, hangBag: hang }
}
