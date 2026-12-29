import type { PerspectiveCamera } from 'three'
import type { Journey } from '../game/journey'
import { MathUtils, Vector3 } from 'three'
import { clamp, ground, smooth, stations, viewDirection } from '../game/level'

const { lerp, damp } = MathUtils

/**
 * Project a plane at `distance` to precisely the same size in both modes.
 * w is 1 in parallel projection and depth / distance in perspective. Solve
 * the depth row for the same near/far NDC limits throughout the interpolation.
 */
export function projectCamera(camera: PerspectiveCamera, aspect: number, height: number, distance: number, blend: number) {
  const { near, far } = camera
  const a = 1 - blend
  const b = blend / distance
  const z = (2 * a + b * (near + far)) / (far - near)
  camera.aspect = aspect
  camera.fov = 2 * Math.atan(height / (2 * distance)) * 180 / Math.PI
  /* eslint-disable antfu/consistent-list-newline -- Keep the four matrix rows readable. */
  camera.projectionMatrix.set(
    2 / (height * aspect), 0, 0, 0,
    0, 2 / height, 0, 0,
    0, 0, -z, -a - near * (b + z),
    0, 0, -b, a,
  )
  /* eslint-enable antfu/consistent-list-newline */
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

export class FollowCamera {
  private foot = 0
  private previousX = 0
  private closeUp = 0
  private direction = 1
  private target = new Vector3()
  yaw = 0
  pitch = 0
  reveal = 0

  update(camera: PerspectiveCamera, game: Journey, aspect: number, dt: number, reduced: boolean, watching = false) {
    const t = reduced ? Number(game.turn >= 0.5) : game.turn
    const pan = smooth((t - 0.065) / 0.89)
    this.reveal = smooth(t / 0.69)
    const r = this.reveal
    const portrait = clamp((1.35 - aspect) / 0.88)
    const crane = reduced ? 0 : Math.sin(t * Math.PI) ** 2
    // Let the story fill the screen when there are no directional controls.
    const focus = watching || game.atEdge ? 1 : 0
    this.closeUp = game.time === 0 || reduced ? focus : damp(this.closeUp, focus, 3.2, dt)
    const height = lerp(7.75 + portrait * 5 - 0.94 * this.closeUp, 6.55 + portrait * 1.8, r) + 1.25 * crane
    const distance = lerp(10.5, 7.35 - 4.18 * portrait, smooth((t - 0.29) / 0.7))
    this.pitch = lerp(0.081, game.pitch, r) + crane * 0.105
    // Return via the shortest arc, even after several full orbits.
    const bearing = game.returning ? Math.atan2(Math.sin(game.yaw), Math.cos(game.yaw)) : viewDirection
    this.yaw = game.phase === 'meadow' ? game.yaw : bearing * pan

    // Follow the trail, not every bob of a jump. Stop looking ahead before
    // the last step so that the orbit starts on the traveller's feet.
    const snap = Math.abs(game.x - this.previousX) > 4 || game.time === 0
    const floor = game.floor
    const anchor = game.grounded || r > 0.99 ? floor : this.foot
    if (Number.isFinite(anchor))
      this.foot = snap ? anchor : damp(this.foot, anchor, 8.5, dt)
    this.previousX = game.x
    const direction = game.returning || (game.phase === 'trail' && game.facing < 0) ? -1 : 1
    this.direction = snap ? direction : damp(this.direction, direction, 3.1, dt)
    const lookAhead = Math.min(3.05, height * aspect * (0.22 - 0.021 * portrait)) * this.direction
    const trailY = height * (0.259 - 0.033 * portrait)
    const hop = Math.max(0, game.y - this.foot - 1.55)
    this.target.set(
      game.x + lookAhead * (1 - smooth((game.x - stations.threshold + 5) / 5)),
      this.foot + lerp(trailY, 2.08 - portrait * 0.18, r) + hop * 0.48,
      game.z,
    )
    const horizontal = Math.cos(this.pitch) * distance
    camera.position.set(
      this.target.x - Math.sin(this.yaw) * horizontal,
      this.target.y + Math.sin(this.pitch) * distance,
      this.target.z + Math.cos(this.yaw) * horizontal,
    )
    if (game.phase === 'meadow' || game.returning)
      camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 0.75)
    camera.lookAt(this.target)
    camera.far = 30 + 143 * smooth((t - 0.18) / 0.75)
    projectCamera(camera, aspect, height, distance, r)
  }
}
