import type { Group, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Xiaoyun } from './xiaoyun'
import { Color, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry } from 'three'
import { clamp, stations } from '../game/level'
import { buildCloudAvatar } from './cloudAvatar'
import { inTrailRange } from './cull'
import { group } from './models'
import { createScooter } from './scooter'
import { buildTraveller } from './traveller'

// All forms share one root. A swap keeps the direction, step in the gait,
// vertical speed and contact shadow, including when the player is mid-jump.
export function makePlayer(m: Models, scene: Group, softShadow?: Texture, cloudUrl?: string) {
  const root = group(scene)
  const scooter = createScooter(m.mobile)
  const hero = buildTraveller(m, root, scooter.root)
  const cloudAvatar = buildCloudAvatar(m, root, cloudUrl)
  const greeting = group(scene, stations.yun + 3.14, 0.34, -0.68)
  greeting.rotation.y = -0.18
  const parked = group(scene)
  parked.name = 'ParkedScooter'
  parked.add(scooter.root)
  if (softShadow) {
    const parkedShadow = new Mesh(new PlaneGeometry(1.15, 2.05), new MeshBasicMaterial({
      map: softShadow,
      color: '#241920',
      opacity: 0.58,
      transparent: true,
      depthWrite: false,
    }))
    parkedShadow.rotation.x = -Math.PI / 2
    parkedShadow.position.y = 0.032
    parked.add(parkedShadow)
  }

  // Cute cloud swim ring visible when paddling in the coastal sea.
  const swimRing = group(root, 0, 0.52, 0)
  swimRing.name = 'CloudRing'
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    m.ball(swimRing, i % 2 ? '#e9f8ff' : '#ffffff', [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [0.22, 0.16, 0.22])
  }
  m.batch(swimRing)
  swimRing.visible = false

  let active: Pick<typeof hero, 'root' | 'pose'> = hero
  let changedAt = -1
  let lastChoice: Journey['pinChoice'] = 'cloud'
  let posingUntil = 0
  let bagProgress = 0
  let wasRiding = false
  let rideBlend = 0
  let swimBlend = 0
  let climbBlend = 0
  const sparks = new InstancedMesh(new OctahedronGeometry(), new MeshBasicMaterial(), 29)
  const spark = new Object3D()
  for (let i = 0; i < sparks.count; i++)
    sparks.setColorAt(i, new Color(['#e5fbff', '#80cdff', '#ffe188'][i % 3]))
  sparks.frustumCulled = false
  root.add(sparks)

  function walk(game: Journey, dt: number, reduced: boolean, yun: Xiaoyun | undefined, bagOpen: boolean, frame: number) {
    const current = game.form === 'cloud'
      ? cloudAvatar
      : (yun && game.form === 'xiaoyun' ? yun : hero)
    if (current !== active) {
      active.root.visible = false
      active.root.position.set(0, 0, 0)
      active = current
      root.add(active.root)
      active.root.visible = true
      changedAt = game.time
    }
    if (game.riding !== wasRiding) {
      wasRiding = game.riding
      changedAt = game.time
    }
    // Use the same instance on the cloud and in the player's hands. Stop
    // Hello before controlling the bones directly so the mixer lets go.
    if (yun) {
      yun.wear(active === yun ? game.pin : 'cloud')
      if (active === yun && lastChoice !== game.pinChoice)
        posingUntil = game.time + 1.9
      lastChoice = game.pinChoice
      const nearby = game.phase === 'trail' && Math.abs(game.x - stations.yun) < 11
      if (active !== yun) {
        if (yun.root.parent !== greeting)
          greeting.add(yun.root)
        yun.root.position.set(0, 0, 0)
        yun.root.visible = nearby
        yun.root.scale.setScalar(1)
      }
      yun.greet(nearby && active !== yun ? (reduced ? 0 : dt) : undefined)
    }

    const rideTarget = Number(game.riding)
    rideBlend = reduced || game.time === 0 ? rideTarget : MathUtils.damp(rideBlend, rideTarget, 14, frame || dt)
    if (Math.abs(rideBlend - rideTarget) < 0.01)
      rideBlend = rideTarget
    // Leave the bag on the hook until the puppy has cleared the rider's back.
    const unloading = rideBlend > 0.24 && game.puppyFollowing && !bagOpen
    // On boarding mid-pat, wait for the free hand to clear the hook.
    const petting = active === hero ? hero.petting.hold : 0
    const standingUp = game.riding && rideBlend < 0.58 && petting > 0.5
    hero.hangBag(active === hero && !standingUp && (game.riding || unloading) ? scooter.bagMount : undefined)

    if (game.riding) {
      if (scooter.root.parent !== root)
        root.add(scooter.root)
      scooter.root.position.set(0, -game.rideBounce * 0.032, 0)
      const airPitch = !game.grounded ? clamp(-game.vy * 0.025, -0.14, 0.2) : 0
      const turnRoll = -game.steer * 0.22 * game.run
      scooter.root.rotation.set(airPitch, 0, turnRoll)
      scooter.kickstand.rotation.x = reduced || game.time === 0
        ? 1.06
        : MathUtils.damp(scooter.kickstand.rotation.x, 1.06, 12, frame || dt)
      scooter.steering.rotation.y = game.steer
      for (const wheel of scooter.wheels)
        wheel.rotation.x = game.scooterDist / (wheel.userData.radius * scooter.scale)
      parked.visible = false
    }
    else {
      if (scooter.root.parent !== parked)
        parked.add(scooter.root)
      scooter.root.position.set(0, 0, 0)
      scooter.root.rotation.set(0, 0, 0)
      scooter.kickstand.rotation.x = reduced || game.time === 0
        ? 0
        : MathUtils.damp(scooter.kickstand.rotation.x, 0, 12, frame || dt)
      scooter.steering.rotation.y = reduced || game.time === 0
        ? 0.16
        : MathUtils.damp(scooter.steering.rotation.y, 0.16, 8, frame || dt)
      parked.position.set(game.parked.x, game.parked.y, game.parked.z)
      parked.rotation.y = game.parked.facing
      parked.visible = game.parked.phase === 'trail'
        ? game.phase === 'trail' && inTrailRange(game.x, game.parked.x)
        : game.phase === 'meadow'
    }
    active.root.position.set(
      0,
      rideBlend * (active === cloudAvatar ? 0.1 : active === yun ? 0.115 : 0.135),
      rideBlend * (active === cloudAvatar ? -0.18 : active === yun ? -0.225 : -0.26),
    )
    // Keep the rider's knees aligned with the chassis and bag on turns and jumps.
    if (active === hero) {
      hero.root.quaternion.copy(scooter.root.quaternion)
      hero.root.position.applyQuaternion(hero.root.quaternion).add(scooter.root.position)
    }

    const f = reduced || game.time < changedAt ? 1 : Math.min(1, (game.time - changedAt) / 0.61)
    if (f === 1)
      changedAt = -1
    const pulse = Math.sin(f * Math.PI)
    sparks.visible = f < 1
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 2.4 + f * 4
        const radius = (0.37 + pulse * 0.49) * (1 + i % 4 * 0.098)
        spark.position.set(radius * Math.cos(a), 0.13 + i * 0.057 + f * 0.71, radius * Math.sin(a))
        spark.scale.set(0.052, 0.107, 0.052).multiplyScalar(pulse)
        spark.rotation.z = a
        spark.updateMatrix()
        sparks.setMatrixAt(i, spark.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
    active.root.scale.setScalar(1 + 0.056 * pulse)
    root.position.set(game.x, game.y, game.z)
    // Show a manually selected pin to the camera while standing still.
    // This only changes the model's pose, never the direction of travel.
    if (active !== yun || reduced || game.phase === 'turn' || !game.grounded || game.run > 0.02 || !game.time || game.riding)
      posingUntil = 0
    const posing = game.time < posingUntil
    const bearing = game.phase === 'meadow' ? -game.yaw : 0
    // Only the display pose advances while the simulation is paused. Turn
    // towards the camera first, so the entire slide is visible from behind.
    const opening = bagOpen && active === hero && !game.riding
    const showBag = opening && game.grounded && game.phase !== 'turn' && !reduced
    const target = Number(opening)
    bagProgress = reduced || game.riding ? target : MathUtils.damp(bagProgress, target, 5.5, frame)
    if (Math.abs(bagProgress - target) < 0.05)
      bagProgress = target
    const back = bearing + Math.PI - 0.32 * Math.sign(game.facing || 1)
    const angle = (showBag ? back : posing ? bearing + 0.38 : game.facing) - root.rotation.y
    const rate = posing || game.time < posingUntil + 0.45 ? 8 : 19
    const blend = showBag ? 1 - Math.exp(-14 * frame) : game.time === 0 ? 1 : 1 - Math.exp(-rate * dt)
    root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend
    const swimTarget = Number(game.inSea)
    swimBlend = reduced || game.time === 0 ? swimTarget : MathUtils.damp(swimBlend, swimTarget, 10, frame || dt)
    if (Math.abs(swimBlend - swimTarget) < 0.01)
      swimBlend = swimTarget
    const climbTarget = Number(game.climbing)
    climbBlend = reduced || game.time === 0 ? climbTarget : MathUtils.damp(climbBlend, climbTarget, 12, frame || dt)
    if (Math.abs(climbBlend - climbTarget) < 0.01)
      climbBlend = climbTarget
    const ringFade = game.climbing ? 1 - MathUtils.smoothstep(game.climbProgress, 0.18, 0.48) : 1
    swimRing.visible = swimBlend * ringFade > 0.05
    if (swimRing.visible) {
      swimRing.position.y = (active === cloudAvatar ? 0.45 : active === yun ? 0.48 : 0.56) + 0.03 * Math.sin(game.time * 4.2)
      swimRing.rotation.y = game.time * 0.35
      swimRing.scale.setScalar((0.85 + 0.15 * swimBlend) * ringFade)
    }

    active.pose({
      time: reduced ? 0 : game.time,
      bagOpen: MathUtils.smoothstep(bagProgress, 0.55, 0.95),
      run: showBag ? game.run * (1 - bagProgress) : game.run,
      stride: game.stride,
      // Give the puppy time to let go before kicking the feet back.
      flight: game.grounded || game.inSea || game.climbing ? 0 : 1 - petting,
      turn: Math.max(bagProgress, MathUtils.smoothstep(game.turn, 0.05, 0.9)),
      look: posing ? -0.15 : game.phase === 'trail' ? -Math.sign(game.facing) * 0.28 * (1 - game.run) : 0,
      tilt: game.atEdge ? 0.15 : 0,
      hello: yun && !reduced && game.grounded && game.phase === 'trail' && !game.riding && !game.inSea && !game.climbing
        ? (1 - game.run) * MathUtils.smoothstep(game.x - stations.yun, 0, 0.56) * (1 - MathUtils.smoothstep(game.x - stations.yun, 1.12, 1.96))
        : 0,
      ride: rideBlend,
      steer: game.steer,
      gradCap: game.wearingGradCap,
      swim: swimBlend,
      climb: climbBlend,
      climbPhase: game.climbProgress * Math.PI * 4,
    })
    return bagProgress
  }
  return { walk, hero: hero.root, patPuppy: hero.petting.pat, scooter, parked, passengerMount: scooter.passengerMount }
}
