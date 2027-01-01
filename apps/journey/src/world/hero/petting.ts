import type { Group, Object3D } from 'three'
import type { limbs } from './outfit'
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { twoBoneIK } from './ik'

interface Cuddle {
  head: Object3D
  side: number
  amount: number
  look: number
  stroke: number
  press: number
}

export function puppyPetting(body: Group, head: Group, joints: ReturnType<typeof limbs>[]) {
  const solve = twoBoneIK()
  const scarf = body.getObjectByName('Scarf')!
  const eyes = head.getObjectByName('Blink')!
  const anchors = joints.map(joint => ({ ...joint, ankle: new Vector3(), sole: new Quaternion() }))
  const inverse = new Quaternion()
  const rotation = new Quaternion()
  const orientation = new Quaternion()
  const pose = new Euler(0, 0, 0, 'YXZ')
  const target = new Vector3()
  const pole = new Vector3()
  const relative = new Matrix4()
  const axes = new Matrix4()
  const wrist = new Vector3()
  const center = new Vector3()
  let side = 0
  let release = 0
  let depth = 0
  const shoulder = new Quaternion()
  const forearm = new Quaternion()
  const palm = new Quaternion()

  function nuzzle({ head: puppy, stroke, look, press }: Cuddle) {
    const left = side > 0
    // Meet the traveller's eyes, turning about the centre of the skull.
    center.set(0, 0.754, 0).applyQuaternion(puppy.quaternion).add(puppy.position)
    eyes.scale.y = MathUtils.lerp(eyes.scale.y, 1, look)
    eyes.localToWorld(target.set(0, 0, 0.332))
    puppy.parent!.worldToLocal(target).sub(center).normalize()
    const yaw = side * MathUtils.lerp(MathUtils.clamp(side * Math.atan2(target.x, target.z), 0.72, 1.0), 1.18, press)
    const pitch = Math.min(1.075, Math.asin(target.y)) - 0.645 * press
    pose.set(-pitch, yaw, -side * (0.12 + 0.08 * stroke))
    puppy.quaternion.slerp(rotation.setFromEuler(pose), look)
    // Push up and rub across the fingers, opposite the hand's stroke.
    center.y += 0.028 * look + 0.185 * press
    puppy.position.copy(center).add(target.set(-0.14 * stroke * look, -0.754, 0).applyQuaternion(puppy.quaternion))

    // Stroke the exposed crown next to the tilted strawberry beret.
    puppy.updateWorldMatrix(true, false)
    body.updateWorldMatrix(true, false)
    relative.copy(body.matrixWorld).invert().multiply(puppy.matrixWorld)
    const x = (left ? -0.55 : 0.19) + 0.092 * stroke
    const y = (left ? 2.194 : 2.183) + 0.135 * (1 - press) + (left ? 0.02 : 0.009) * stroke
    wrist.set(x, y, left ? -0.45 : -0.715).applyMatrix4(relative)
    orientation.setFromRotationMatrix(axes.extractRotation(relative))
    orientation.multiply(rotation.setFromEuler(pose.set(0, -side * 0.66, side * 0.94)))
  }

  function pat(cuddle: Cuddle | undefined, dt: number) {
    // When the puppy leaves, retract from the last touch in coat space.
    if (cuddle) {
      release = 1
      depth = cuddle.amount
      side = cuddle.side
    }
    else {
      release = dt ? Math.max(0, release - dt * 6.5) : 0
    }
    const amount = release * depth
    // Let the scarf trail back instead of tipping up over the hair.
    scarf.rotation.x = -0.36 * amount
    if (!amount)
      return
    const press = cuddle?.press ?? 0
    const left = side > 0

    // Remember both planted feet before turning at the hips, then bend
    // the knees back to those anchors.
    for (const { leg, knee, foot, ankle, sole } of anchors) {
      sole.copy(body.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).multiply(foot.quaternion)
      ankle.copy(foot.position).applyQuaternion(knee.quaternion).add(knee.position)
      ankle.applyQuaternion(leg.quaternion).add(leg.position)
      ankle.applyQuaternion(body.quaternion).add(body.position)
    }
    // The left boot starts slightly ahead of the right one in the idle pose.
    pose.set((left ? 0.28 : 0.305) * amount, side * 0.92 * amount, (left ? -0.04 : 0.172) * amount)
    body.quaternion.multiply(rotation.setFromEuler(pose))
    body.position.set(-side * 0.042 * amount, 0.6 - 0.049 * amount - 0.19 * amount ** 2, (left ? 0.064 : -0.078) * amount)
      .sub(target.set(0, 0.6, 0).applyQuaternion(body.quaternion))
    inverse.copy(body.quaternion).invert()
    head.position.y += 0.018 * amount
    head.quaternion.slerp(rotation.setFromEuler(pose.set(0.32 + 0.038 * press, side * 0.86, -side * 0.09)), amount)

    if (cuddle)
      nuzzle(cuddle)
    for (const { leg, knee, foot, arm, elbow, hand, k, ankle, sole } of anchors) {
      target.copy(ankle).sub(body.position).applyQuaternion(inverse)
      pole.set(k * 0.12, 0, 1).applyQuaternion(inverse)
      solve(leg, knee, foot, target, pole, sole.premultiply(inverse))
      if (k !== side) {
        arm.rotation.x = MathUtils.lerp(arm.rotation.x, -0.2, amount)
        elbow.rotation.x = MathUtils.lerp(elbow.rotation.x, -0.74, amount)
        hand.rotation.set(0.49 * amount, k * (0.2 - 1.1 * amount), 0)
        continue
      }

      if (!cuddle) {
        arm.quaternion.slerp(shoulder, release)
        elbow.quaternion.slerp(forearm, release)
        hand.quaternion.slerp(palm, release)
        // Lift over the ear before swinging the arm back into the stride.
        const lift = k * 0.64 * Math.sin(Math.PI * release ** 3) * Math.sqrt(depth)
        arm.quaternion.premultiply(rotation.setFromEuler(pose.set(0, 0, lift)))
        continue
      }
      const hover = (1 - press) * cuddle.look
      target.copy(wrist).lerp(pole.set(left ? 0.30 : -0.34, left ? -0.14 : -0.084, 0.01).add(arm.position), hover)
      orientation.slerp(rotation.setFromEuler(pose.set(-0.32, -k * 1.44, k * 1.39)), hover)
      target.y += 0.08 * press * hover + (0.155 + 0.24 * (1 - amount) ** 2) * (1 - amount)
      pole.set(k, 1.55, -1.25)
      elbow.rotation.x -= 1.36 * Math.sin(Math.PI * amount)
      solve(arm, elbow, hand, target, pole, orientation, 1 - (1 - amount) ** 3)
      shoulder.copy(arm.quaternion)
      forearm.copy(elbow.quaternion)
      palm.copy(hand.quaternion)
    }
  }
  return {
    pat,
    get hold() {
      return release
    },
  }
}
