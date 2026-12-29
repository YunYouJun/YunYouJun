import type { HairpinChoice } from './hairpins'
import { pinAt } from './hairpins'
import { clamp, fieldStart, floorAt, ground, jumps, landmarks, memories, smooth, stars, start, stations, trailFacing, viewDirection } from './level'

export type Phase = 'trail' | 'turn' | 'meadow'
export type Effect = 'jump' | 'land' | 'star' | 'wind' | 'grow' | 'letter' | 'turn' | 'return' | 'discover' | 'change'
export type Form = 'traveller' | 'xiaoyun'
export interface Movement {
  right: number
  forward: number
  orbit: number
}

const step = 1 / 120
const turnDuration = 5.2
const gravity = 25
const jumpSpeed = 9.2
const speed = 3.55

function approach(value: number, target: number, change: number) {
  return value + clamp(target - value, -change, change)
}

/** World coordinates are in metres. No Vue or Three objects enter the simulation. */
export class Journey {
  phase: Phase = 'trail'
  time = 0
  x = start
  y = 0
  z = 0
  vx = 0
  vy = 0
  vz = 0
  grounded = true
  facing = trailFacing
  stride = 0
  run = 0
  yaw = viewDirection
  pitch = 0.046
  turn = 0
  meadowTime = 0
  bridge = 0
  posted = false
  form: Form = 'traveller'
  pinChoice: HairpinChoice = 'auto'
  choice: 'sky' | 'path' | null = null
  furthest = start
  collected = stars.map(() => false)
  found = new Set<string>()
  recovering = 0
  private accumulated = 0
  private jumpBuffer = 0
  private grace = 0
  private crossing: number | undefined
  private checkpoint = start
  private gust = 0
  private turnStart = 0
  private entrance: { x: number, z: number, facing: number } | undefined
  private revisiting = false

  constructor(private effect: (event: Effect) => void = () => {}) {}

  get atEdge() {
    return this.phase === 'trail' && this.x >= stations.threshold - 0.4 && this.grounded
  }

  get nearTrail() {
    return this.phase === 'meadow' && this.grounded && Math.hypot(this.x - fieldStart, this.z) <= 9
  }

  get returning() {
    return !!this.entrance
  }

  get unlocked() {
    return this.furthest >= stations.yun
  }

  get pin() {
    return this.pinChoice === 'auto' ? pinAt(this.x) : this.pinChoice
  }

  get nextJump() {
    return jumps.find(jump => this.x >= jump.from && this.x < jump.x)
  }

  get prompt() {
    if (this.phase !== 'trail' || !this.grounded)
      return
    if (!this.choice && this.x >= stations.advStart && this.x < stations.adv)
      return { x: stations.adv, action: '选择天空' }
    return this.nextJump
  }

  get chapter() {
    return memories.findLastIndex(memory => this.x >= memory.x)
  }

  get landmark() {
    if (this.phase !== 'meadow')
      return
    return landmarks.find(item => Math.hypot(item.x - this.x, item.z - this.z) < item.radius + 2.1)
  }

  get floor() {
    return this.phase === 'trail' ? floorAt(this.x, this.bridge) : ground(this.x, this.z)
  }

  restart() {
    Object.assign(this, new Journey(this.effect))
  }

  toEdge() {
    this.visit(stations.threshold)
  }

  // Shortcuts retain earned stars and discoveries without granting any.
  visit(x: number) {
    const { collected, found, form, furthest, pinChoice } = this
    this.restart()
    this.collected = collected
    this.found = found
    this.x = x
    this.furthest = Math.max(x, furthest)
    this.pinChoice = pinChoice
    this.posted = x >= stations.envelope
    this.bridge = x >= stations.badge ? 1 : 0
    if (this.unlocked)
      this.form = form
    this.y = this.floor
    this.checkpoint = x
  }

  transform() {
    if (!this.unlocked || this.phase === 'turn')
      return
    this.form = this.form === 'traveller' ? 'xiaoyun' : 'traveller'
    this.effect('change')
  }

  depart() {
    if (!this.atEdge)
      return
    this.phase = 'turn'
    this.turnStart = this.x
    this.meadowTime = 0
    this.yaw = viewDirection
    this.pitch = 0.046
    this.vx = this.jumpBuffer = 0
    this.effect('turn')
  }

  returnToTrail() {
    if (!this.nearTrail)
      return
    this.entrance = { x: this.x, z: this.z, facing: this.facing }
    this.phase = 'turn'
    this.vx = this.vz = this.jumpBuffer = 0
    this.crossing = undefined
  }

  private rewind(dt: number, reduced: boolean) {
    const entry = this.entrance!
    // The button also works from the grassy banks. Walk to the centre
    // of the path before crossing the lip of the raised 2D platform.
    const bend = smooth((Math.abs(entry.z) - 1) / 3)
    const duration = 3.25 + Math.max(0, Math.hypot(entry.x - stations.threshold, entry.z) - 6) * 0.23
    this.turn = clamp(this.turn - dt / (reduced ? 0.45 : duration))
    const t = reduced ? Number(this.turn < 0.5) : 1 - this.turn
    const along = smooth((t - 0.42 * bend) / (1 - 0.42 * bend))
    const x = entry.x + (stations.threshold - 1.1 - entry.x) * along
    const z = entry.z * (1 - smooth(t / (1 - bend * 0.37)))
    this.vx = reduced ? 0 : (x - this.x) / dt
    this.vz = reduced ? 0 : (z - this.z) / dt
    this.x = x
    this.z = z
    this.y = ground(x, z)
    const heading = Math.atan2(this.vx, this.vz)
    const turnToPath = heading - entry.facing
    this.facing = entry.facing + Math.atan2(Math.sin(turnToPath), Math.cos(turnToPath)) * smooth(t * 6)
    const align = -trailFacing - this.facing
    this.facing += Math.atan2(Math.sin(align), Math.cos(align)) * smooth((t - 0.63) / 0.33)
    if (!this.turn) {
      this.phase = 'trail'
      this.revisiting = true
      this.entrance = undefined
      this.vx = this.vz = this.z = 0
      this.facing = -trailFacing
    }
  }

  // A single finger can release the arrow, then tap the story action.
  // Run up to this one ledge, jump with normal physics and stop on the far side.
  pressJump() {
    const prompt = this.prompt
    if (prompt)
      this.crossing = prompt.x
    else if (this.crossing === undefined)
      this.jump()
  }

  jump() {
    if (this.phase !== 'turn')
      this.jumpBuffer = 0.155
  }

  look(yaw: number, pitch: number) {
    if (this.phase === 'meadow') {
      this.yaw += yaw
      this.pitch = clamp(this.pitch + pitch, 0.005, 0.59)
    }
  }

  // Fixed substeps preserve the height of jumps and prevent tunnelling even
  // when a mobile frame is slow. Tab switches must not simulate time away.
  advance(dt: number, input: Movement, reducedMotion = false) {
    this.accumulated += clamp(dt, 0, 0.15)
    while (this.accumulated >= step) {
      this.accumulated -= step
      this.time += step
      this.recovering = Math.max(0, this.recovering - step)
      if (this.returning) {
        this.rewind(step, reducedMotion)
      }
      else if (this.phase === 'turn') {
        this.turn = clamp(this.turn + step / (reducedMotion ? 0.45 : turnDuration))
        const t = reducedMotion ? Number(this.turn >= 0.5) : smooth((this.turn - 0.15) / 0.8)
        const next = this.turnStart + (fieldStart - this.turnStart) * t
        this.vx = reducedMotion ? 0 : (next - this.x) / step
        this.x = next
        this.y = ground(this.x, 0)
        this.facing = trailFacing + (viewDirection - trailFacing) * smooth(this.turn / 0.36)
        if (this.turn === 1) {
          this.phase = 'meadow'
          this.vx = 0
        }
      }
      else {
        if (this.crossing !== undefined) {
          const remaining = this.crossing - this.x
          if (input.right < 0 || remaining <= -1.72)
            this.crossing = undefined
          else if (this.grounded && this.vx >= 0 && remaining > 0 && remaining <= 1.55)
            this.jump()
        }
        if (this.grounded)
          this.grace = 0.1
        if (this.jumpBuffer > 0 && this.grace > 0 && !this.gust) {
          this.vy = jumpSpeed
          this.grace = this.jumpBuffer = 0
          this.grounded = false
          this.effect('jump')
        }
        this.grace -= step
        this.jumpBuffer -= step
        if (this.phase === 'trail')
          this.advanceTrail(this.crossing === undefined ? input.right : 1)
        else
          this.advanceMeadow(input)
        this.vertical()
      }
      const walking = Math.hypot(this.vx, this.vz)
      this.run = approach(this.run, this.grounded ? clamp(walking / speed) : 0, 9 * step)
      this.stride += Math.min(walking, 6) * step * 2.85
    }
  }

  private advanceTrail(right: number) {
    const dir = clamp(right, -1, 1)
    this.vx = this.gust || approach(this.vx, dir * speed, step * (dir ? 35 : 42))
    const next = clamp(this.x + this.vx * step, start - 2, stations.threshold)
    // Test the leading toe against each riser. Once airborne the same face
    // can be cleared, without snapping the character to the higher platform.
    const foot = floorAt(next + Math.sign(this.vx) * 0.18, this.bridge)
    // Backtracking is a reading mode. Hop up the backs of the ledges
    // without requiring the forward-facing story prompts again.
    if (this.revisiting && dir < 0 && this.grounded && foot > this.y + 0.065)
      this.jump()
    if (foot > this.y + 0.065 || next === this.x) {
      this.vx = 0
    }
    else {
      this.x = next
      this.facing = Math.sign(this.vx) * trailFacing
    }

    this.furthest = Math.max(this.furthest, this.x)
    if (this.x >= stations.adv && !this.choice && this.x < stations.adv + 0.3)
      this.choice = this.grounded ? 'path' : 'sky'

    // A stream of air launches the traveller across the ravine, in either
    // direction, so a missed collectible is always reachable on the way back.
    if (!this.gust && this.x >= stations.fan && this.x <= stations.landing + 0.75 && this.vx
      && (this.vx > 0 ? this.x < stations.fan + 1 : this.x > stations.landing)) {
      this.vx = this.gust = Math.sign(this.vx) * 5.85
      this.vy = 11.1
      this.grounded = false
      this.grace = this.jumpBuffer = 0
      this.effect('wind')
    }
    if (this.bridge > 0 || this.x >= stations.badge) {
      if (!this.bridge)
        this.effect('grow')
      this.bridge = clamp(this.bridge + step / 0.98)
    }
    if (this.x >= stations.envelope && !this.posted) {
      this.posted = true
      this.effect('letter')
    }
    stars.forEach((star, i) => {
      if (!this.collected[i] && Math.abs(star.x - this.x) < 0.56 && this.y < star.y + 0.38 && this.y + 1.98 > star.y) {
        this.collected[i] = true
        this.effect('star')
      }
    })
    if (this.grounded && this.x > stations.landing + 0.75) {
      this.checkpoint = this.x > stations.bridgeEnd + 0.85
        ? stations.starters + 0.7
        : this.x > stations.forest ? stations.forest + 0.7 : stations.landing + 1.35
    }
    else if (this.grounded && this.x > stations.fan - 2.7 && this.x < stations.fan) {
      this.checkpoint = stations.fan - 1.5
    }
  }

  private advanceMeadow({ right, forward, orbit }: Movement) {
    this.meadowTime += step
    this.look(orbit * 1.9 * step, 0)
    const scale = 5.65 / Math.max(1, Math.hypot(right, forward))
    const c = Math.cos(this.yaw)
    const s = Math.sin(this.yaw)
    this.vx = approach(this.vx, (forward * s + right * c) * scale, 34 * step)
    this.vz = approach(this.vz, (right * s - forward * c) * scale, 34 * step)
    if (Math.hypot(this.vx, this.vz) > 0.1)
      this.facing = Math.atan2(this.vx, this.vz)
    this.x = clamp(this.x + this.vx * step, 46.1, 105)
    this.z = clamp(this.z + this.vz * step, -39, 39)
    if (this.nearTrail && this.x <= fieldStart - 2 && Math.abs(this.z) <= 2.25 && forward * s + right * c < -0.1) {
      this.returnToTrail()
      return
    }
    for (const item of landmarks) {
      const dx = this.x - item.x
      const dz = this.z - item.z
      const distance = Math.hypot(dx, dz)
      if (distance < item.radius) {
        this.x = item.x + (distance ? dx / distance : -1) * item.radius
        this.z = item.z + (distance ? dz / distance : 0) * item.radius
      }
    }
    const spot = this.landmark
    if (spot && !this.found.has(spot.id)) {
      this.found.add(spot.id)
      this.effect('discover')
    }
  }

  private vertical() {
    const groundY = this.floor
    if (this.grounded && Math.abs(this.y - groundY) < 0.1) {
      this.y = groundY
      return
    }
    this.grounded = false
    this.vy -= gravity * step
    this.y += this.vy * step
    if (this.y <= groundY && this.vy <= 0) {
      if (this.vy < -4)
        this.effect('land')
      this.y = groundY
      this.vy = this.gust = 0
      this.grounded = true
    }
    if (this.y < -4 && this.phase === 'trail') {
      this.x = this.checkpoint
      this.y = this.floor
      this.grounded = true
      this.gust = this.vx = this.vy = 0
      this.recovering = 1.6
      this.effect('return')
    }
  }
}
