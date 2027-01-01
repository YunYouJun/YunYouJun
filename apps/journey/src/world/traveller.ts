import type { Group } from 'three'
import type { Models } from './models'
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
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

// Solve each arm in coat space so steering, leaning and the mount bounce
// only change joint angles. A grip that's out of reach can never stretch a link.
function handlebarPose(body: Group, bike: Group, rider: Group) {
  const left = { grip: bike.getObjectByName('GripL'), relative: new Matrix4() }
  const right = { grip: bike.getObjectByName('GripR'), relative: new Matrix4() }
  const target = new Vector3()
  const direction = new Vector3()
  const bend = new Vector3()
  const rest = new Vector3()
  const upper = new Quaternion()
  const lower = new Quaternion()
  const wrist = new Quaternion()
  const palm = new Euler()
  const axes = new Matrix4()
  const rotation = new Quaternion()

  return ({ k, arm, elbow, hand }: ReturnType<typeof limbs>, ride: number, steer: number) => {
    const { grip, relative } = k > 0 ? left : right
    hand.rotation.set(0, k * 0.2, 0)
    const hold = bike.parent === rider ? ride : MathUtils.smoothstep(ride, 0, 0.3)
    arm.position.z = (0.078 - 0.11 * k * steer) * hold
    if (!grip || !ride)
      return
    // The bike moves to its parking spot immediately. Release from the
    // last riding pose instead of reaching backwards for the parked grips.
    if (bike.parent === rider) {
      grip.updateWorldMatrix(true, false)
      body.updateWorldMatrix(true, false)
      relative.copy(body.matrixWorld).invert().multiply(grip.matrixWorld)
    }
    target.set(k * 0.012, 0.062, -0.009).applyMatrix4(relative).sub(arm.position)

    // Two-bone IK. Project the outward elbow direction onto the plane
    // perpendicular to the shoulder-to-wrist line, then apply the cosine rule.
    const a = elbow.position.length()
    const b = hand.position.length()
    const d = MathUtils.clamp(target.length(), Math.abs(a - b) + 1e-5, a + b)
    const along = (a * a - b * b + d * d) / (2 * d)
    direction.copy(target).normalize()
    bend.set(k, -1, 1.05).projectOnPlane(direction)
    bend.setLength(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(direction, along)
    target.copy(direction).multiplyScalar(d).sub(bend)
    upper.setFromUnitVectors(rest.copy(elbow.position).normalize(), bend.normalize())
    target.applyQuaternion(wrist.copy(upper).invert())
    lower.setFromUnitVectors(rest.copy(hand.position).normalize(), target.normalize())

    // Turn the fingers down over the lever, independently of elbow flexion.
    wrist.copy(upper).multiply(lower).invert()
    wrist.multiply(rotation.setFromRotationMatrix(axes.extractRotation(relative)))
    wrist.multiply(rotation.setFromEuler(palm.set(-0.76, -k * Math.PI / 2, 0)))
    arm.quaternion.slerp(upper, hold)
    elbow.quaternion.slerp(lower, hold)
    hand.quaternion.slerp(wrist, hold)
  }
}

// Local +Z faces forward. The foot plane, body joints and scarf morphs are
// shared by the live game and the exported animation clips.
export function buildTraveller(m: Models, scene: Group, bike?: Group) {
  const root = group(scene)
  root.name = 'YunYouJun'
  const body = group(root)
  body.name = 'Coat'
  const { head, eyes, gradCap } = portrait(m, body)
  const { zip, hang } = coat(m, body)
  const wave = scarf(m, body)
  const joints = [-1, 1].map(k => limbs(m, body, k))
  const gripPose = bike && handlebarPose(body, bike, scene)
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
    // Use fixed arm angles only for standalone poses without a scooter rig.
    const seated = gripPose ? 0 : ride
    for (const joint of joints) {
      const { leg, knee, foot, arm, elbow, k } = joint
      const swing = k * Math.sin(stride)
      const kick = Math.sin(time * 6.5 + (k > 0 ? 0 : Math.PI))
      const paddle = Math.sin(time * 4.4)
      const rung = Math.sin(climbPhase + (k > 0 ? 0 : Math.PI))
      const legWalk = -swing * 0.65 * run + (k === 1 ? -0.84 : 0.31) * flight - k * 0.109 * (1 - run)
      const kneeWalk = Math.max(0, k * Math.cos(stride)) * 0.76 * run + 0.54 * flight
      const footWalk = -legWalk - kneeWalk + run * Math.max(0, -swing) * 0.67 + flight * 0.32
      let armWalk = swing * 0.69 * run - flight * 0.32 + (0.04 + 0.15 * k) * (1 - run)
      let armZWalk = k * (flight * 0.85 + run * 0.11 + 0.32)
      let elbowWalk = -0.24 - run * 0.79 - flight * 0.17
      let elbowZWalk = -k * 0.21 * (1 - flight)
      if (k === 1) {
        armWalk -= 1.61 * hello
        armZWalk += 0.34 * hello
        elbowZWalk = MathUtils.lerp(elbowZWalk, 0.27, hello)
        elbowWalk -= (0.86 + 0.29 * Math.sin(time * 9)) * hello
      }
      const legSwim = MathUtils.lerp(MathUtils.lerp(legWalk, -1.78, ride), 0.24 + kick * 0.36, swim)
      const kneeSwim = MathUtils.lerp(MathUtils.lerp(kneeWalk, 1.42, ride), 0.3 + Math.max(0, -kick) * 0.3, swim)
      const footSwim = MathUtils.lerp(MathUtils.lerp(footWalk, 0.21, ride), 0.28, swim)
      const armSwim = MathUtils.lerp(MathUtils.lerp(armWalk, -0.62 - k * steer * 0.16, seated), -0.95 + paddle * 0.42, swim)
      const armZSwim = MathUtils.lerp(MathUtils.lerp(armZWalk, -k * 0.14, seated), k * (0.95 + 0.35 * Math.cos(time * 4.4)), swim)
      const elbowSwim = MathUtils.lerp(MathUtils.lerp(elbowWalk, -0.58, seated), -0.55 - 0.25 * paddle, swim)
      leg.rotation.x = MathUtils.lerp(legSwim, -0.78 - rung * 0.45, climb)
      // Spread the knees around the bag but keep the boots facing forward.
      leg.rotation.z = k * 0.44 * ride
      knee.rotation.x = MathUtils.lerp(kneeSwim, 0.95 + Math.max(0, rung) * 0.48, climb)
      knee.rotation.y = -k * 0.44 * ride
      foot.rotation.x = MathUtils.lerp(footSwim, 0.14, climb)
      arm.rotation.set(
        MathUtils.lerp(armSwim, -2.05 + rung * 0.55, climb),
        0,
        MathUtils.lerp(armZSwim, k * 0.18, climb),
      )
      elbow.rotation.set(
        MathUtils.lerp(elbowSwim, -0.62 - Math.max(0, -rung) * 0.42, climb),
        0,
        MathUtils.lerp(elbowZWalk, 0, Math.max(seated, swim, climb)),
      )
      gripPose?.(joint, ride, steer)
    }
    wave(breath * 4, Math.max(run, flight, ride * (0.28 + 0.85 * run), swim * 0.55, climb * 0.45), turn)
  }
  return { root, pose, hangBag: hang }
}
