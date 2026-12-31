import type { PerspectiveCamera } from 'three'
import type { Journey } from '../game/journey'
import { MathUtils, Vector3 } from 'three'
import { birthIsland, clamp, ground, landmarks, seaLevel, smooth, start, stations, storyStops, viewDirection } from '../game/level'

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
  private velocity = 0
  private lift = 0
  private zoom = 0
  private windLift = 0
  private home = 0
  private homeShown = false
  private opening = 1
  private target = new Vector3()
  yaw = 0
  pitch = 0
  reveal = 0
  turnPan = 0

  update(camera: PerspectiveCamera, game: Journey, aspect: number, dt: number, reduced: boolean, watching = false) {
    const portrait = clamp((1.35 - aspect) / 0.88)
    if (game.phase === 'home') {
      const snap = Math.abs(game.x - this.previousX) > 4 || game.time === 0
      this.previousX = game.x
      this.reveal = 1
      this.yaw = game.yaw
      this.pitch = clamp(game.pitch, 0.28, 0.96)
      const desiredTargetX = game.x * 0.82
      const desiredTargetZ = game.z * 0.82
      if (snap || reduced) {
        this.target.set(desiredTargetX, 1.02, desiredTargetZ)
      }
      else {
        this.target.x = damp(this.target.x, desiredTargetX, 6.5, dt)
        this.target.y = damp(this.target.y, 1.02, 6.5, dt)
        this.target.z = damp(this.target.z, desiredTargetZ, 6.5, dt)
      }
      const distance = 7.4 + portrait * 2.2
      const height = 6.2 + portrait * 2.0
      const horizontal = Math.cos(this.pitch) * distance
      camera.position.set(
        this.target.x - Math.sin(this.yaw) * horizontal,
        this.target.y + Math.sin(this.pitch) * distance,
        this.target.z + Math.cos(this.yaw) * horizontal,
      )
      camera.lookAt(this.target)
      camera.far = 120
      projectCamera(camera, aspect, height, distance, 1)
      return
    }
    const t = reduced ? Number(game.turn >= 0.5) : game.turn
    this.turnPan = smooth((t - 0.065) / 0.89)
    this.reveal = smooth(t / 0.69)
    const r = this.reveal
    const crane = reduced ? 0 : Math.sin(t * Math.PI) ** 2
    const snap = Math.abs(game.x - this.previousX) > 4 || game.time === 0
    const ease = (from: number, to: number, rate = 3.6) => snap || reduced ? to : damp(from, to, rate, dt)
    const near = (x: number) => 1 - smooth(Math.abs(game.x - x) / 3.2)
    const seaside = near(start)
    const trail = smooth((stations.threshold - game.x - 3) / 3)
    const beat = trail * (1 - portrait * 0.55)
    this.lift = ease(this.lift, 0.18 * near(stations.hamster + 0.55) - 0.1 * near(stations.kitchen - 1))
    this.zoom = ease(this.zoom, 0.22 * seaside * (1 - portrait) + 0.25 * near(storyStops.fan) - 0.26 * near(storyStops.hospital))
    this.opening = ease(this.opening, seaside * (1 - smooth(Math.abs(game.vx) / 2)))

    // The first push ends as the plane banks. Keep all accents off the yaw curve.
    const push = reduced ? 0 : smooth(t / 0.12) * (1 - smooth((t - 0.12) / 0.23))
    const house = landmarks[0]
    const range = Math.hypot(game.x - house.x, game.z - house.z)
    if (!game.found.has('house'))
      this.homeShown = false
    else if (range >= 9)
      this.homeShown = true
    const assist = game.phase === 'meadow' && !game.orbited && !this.homeShown && !reduced
    const approach = assist ? smooth((9 - range) / 4.8) : 0
    this.home = ease(this.home, approach, game.orbited ? 9 : 4)
    const home = this.home * r
    // Let the story fill the screen when there are no directional controls.
    const focus = watching || game.atEdge ? 1 : 0
    this.closeUp = game.time === 0 || reduced ? focus : damp(this.closeUp, focus, 3.2, dt)
    const trailHeight = 7.75 + portrait * (5 - 0.75 * seaside) - 0.94 * this.closeUp + beat * this.zoom
    // A low manual orbit needs extra room at the sides of the frame.
    const horizon = game.orbited ? 1 - smooth(game.pitch / 0.046) : 0
    const meadowHeight = 6.55 + portrait * 1.8 + 0.75 * horizon
    // Fit the gable across a narrow screen without bringing the eye inside the roof.
    const extraHeight = Math.max(0.5, 9.2 / Math.max(0.45, aspect) - meadowHeight)
    const height = lerp(trailHeight, meadowHeight, r) + 1.25 * crane - 0.12 * push + extraHeight * home
    const distance = lerp(10.5, 7.35 - 4.18 * portrait, smooth((t - 0.29) / 0.7)) + (1.2 + 5.8 * portrait) * home
    this.pitch = lerp(0.081, game.pitch, r) + crane * 0.105 - 0.008 * push + home * 0.09
    // Return via the shortest arc, even after several full orbits.
    const bearing = game.returning ? Math.atan2(Math.sin(game.yaw), Math.cos(game.yaw)) : viewDirection
    this.yaw = game.phase === 'meadow' ? game.yaw - 1.12 * home : bearing * this.turnPan

    // Follow the trail, not every bob of a jump. Stop looking ahead before
    // the last step so that the orbit starts on the traveller's feet.
    const floor = game.floor
    const anchor = game.inSea || game.climbing
      ? Math.max(seaLevel + 0.55, game.y)
      : (game.grounded || r > 0.99 ? floor : this.foot)
    if (Number.isFinite(anchor))
      this.foot = snap ? anchor : damp(this.foot, anchor, 8.5, dt)
    this.previousX = game.x
    if (game.phase === 'trail') {
      this.velocity = ease(this.velocity, game.vx, 6)
      if (snap) {
        this.direction = game.facing < 0 ? -1 : 1
      }
      else if (Math.abs(this.velocity) > 0.42) {
        const target = Math.sign(this.velocity)
        const change = damp(this.direction, target, 3.1, dt) - this.direction
        this.direction += clamp(change, -1.85 * dt, 1.85 * dt)
      }
    }
    else if (game.returning) {
      this.velocity = 0
      this.direction = -1
    }
    const lead = Math.min(3.05, height * aspect * (0.22 - 0.021 * portrait)) - 0.55 * this.opening * (1 - portrait)
    const lookAhead = lead * this.direction
    const trailY = height * (0.259 - 0.033 * portrait)
    const hop = Math.max(0, game.y - this.foot - 1.55)
    const rise = game.windborne ? Math.max(0, game.y - this.foot + 0.12 * game.vy) : 0
    this.windLift = ease(this.windLift, Math.min(0.44, rise * 0.18), 9)
    const halfWidth = (height * aspect) / 2
    const westMargin = Math.min(2.2, halfWidth * 0.55)
    const minTrailX = birthIsland.left - westMargin + halfWidth
    const targetX = game.x + lookAhead * (1 - smooth((game.x - stations.threshold + 5) / 5))
    this.target.set(
      game.phase === 'trail' ? Math.max(minTrailX, targetX) : targetX,
      this.foot + lerp(trailY, 2.08 - portrait * 0.18, r) + hop * 0.48 + beat * this.lift + trail * this.windLift - 0.35 * home,
      game.z,
    )
    // Split the frame between the traveller and front door.
    const right = (house.x - game.x) * Math.cos(this.yaw) + (house.z - game.z) * Math.sin(this.yaw)
    const offset = home * clamp((0.48 + 0.3 * portrait) * right, -2.8, 2.8)
    this.target.x += Math.cos(this.yaw) * offset
    this.target.z += Math.sin(this.yaw) * offset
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
