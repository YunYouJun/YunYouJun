import type { Object3D } from 'three'
import { MathUtils, Quaternion, Vector3 } from 'three'

// All targets and the preferred elbow/knee direction are in the root
// joint's parent space. Never stretch a segment to reach a distant target.
export function twoBoneIK() {
  const direction = new Vector3()
  const bend = new Vector3()
  const rest = new Vector3()
  const lowerAxis = new Vector3()
  const upper = new Quaternion()
  const lower = new Quaternion()
  const tip = new Quaternion()

  return (root: Object3D, joint: Object3D, end: Object3D, target: Vector3, pole: Vector3, orientation: Quaternion, weight = 1) => {
    const a = joint.position.length()
    const b = end.position.length()
    direction.subVectors(target, root.position)
    const d = MathUtils.clamp(direction.length(), Math.abs(a - b) + 1e-5, a + b)
    const along = (a * a - b * b + d * d) / (2 * d)
    direction.normalize()
    bend.copy(pole).projectOnPlane(direction)
    bend.setLength(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(direction, along)
    lowerAxis.copy(direction).multiplyScalar(d).sub(bend)
    upper.setFromUnitVectors(rest.copy(joint.position).normalize(), bend.normalize())
    lowerAxis.applyQuaternion(tip.copy(upper).invert())
    lower.setFromUnitVectors(rest.copy(end.position).normalize(), lowerAxis.normalize())
    tip.copy(upper).multiply(lower).invert().multiply(orientation)
    root.quaternion.slerp(upper, weight)
    joint.quaternion.slerp(lower, weight)
    end.quaternion.slerp(tip, weight)
  }
}
