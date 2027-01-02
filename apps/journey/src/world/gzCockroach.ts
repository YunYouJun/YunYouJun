import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { CatmullRomCurve3, CylinderGeometry, DoubleSide, MeshBasicMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { smooth } from '../game/level'
import { glass, shinyMaterial, trim, eggTurn as turn } from './eggMaterial'
import { group } from './models'
import { panel, starGeometry } from './parts'

// Stylized glossy vinyl-toy "广东大蟑螂 / 双马尾" Easter egg tucked under a curbside stone.
// Unrevealed: only its two long twitching antennae peek out of the dark crevice.
// Interacting bursts the chunky Q-version roach out with a comic "!", a buzz-flight loop,
// and then perches it proudly on top of the stone.
export function buildGzCockroach(m: Models, root: Group): (p: number, t: number, game: Journey) => void {
  const shelter = group(root)
  shelter.name = 'GzCockroachShelter'
  // Mossy base pad + dark hollow gap facing front-right.
  m.ball(shelter, '#4f6d43', [0, 0.014, 0], [0.27, 0.024, 0.18], true)
  m.box(shelter, '#1b1d26', [0.04, 0.056, 0.02], [0.28, 0.092, 0.18], 0.028)
  // Slightly tilted warm granite curb slab lifting its front-right side over the hollow.
  const slab = m.box(shelter, '#d8d4c9', [-0.01, 0.132, 0], [0.42, 0.075, 0.26], 0.026)
  slab.rotation.set(0.06, 0.14, 0.11)
  // Companion pebble anchoring the front-left corner.
  m.ball(shelter, '#c4c0b6', [-0.21, 0.042, 0.09], [0.075, 0.048, 0.062], true)
  // Soft rounded tropical grass blades hugging the back/left edge.
  const grassShades = ['#5aa84a', '#76c256', '#8dd464']
  const blades: readonly [number, number, number, number, number][] = [
    [-0.19, -0.11, 0.19, 0.24, -0.2],
    [-0.11, -0.14, 0.24, 0.12, -0.08],
    [-0.01, -0.15, 0.22, -0.06, 0.05],
    [-0.24, 0.01, 0.16, 0.34, 0.16],
    [0.14, -0.13, 0.17, -0.26, -0.12],
  ]
  blades.forEach(([bx, bz, h, tiltZ, tiltY], i) => {
    const blade = m.mesh(
      shelter,
      panel([[-0.036, 0], [0, h], [0.036, 0]], 0.016),
      grassShades[i % grassShades.length],
      [bx, 0.02, bz],
    )
    blade.rotation.set(-0.18, tiltY, tiltZ)
    blade.userData.ownedGeo = true
  })
  // Tiny yellow wildflower peeking from the left side.
  m.beam(shelter, '#5aa84a', [-0.17, 0.02, 0.1], [-0.2, 0.13, 0.12], 0.009)
  m.ball(shelter, '#ffd866', [-0.2, 0.135, 0.12], [0.028, 0.021, 0.026], true)
  m.ball(shelter, '#fff3b8', [-0.2, 0.15, 0.132], [0.012, 0.009, 0.011], true)
  m.batch(shelter)

  // Creature pivot root (kept unbatched so shiny materials & animated joints survive).
  const roach = group(root)

  // Iconic glossy chestnut carapace material (unbatched!).
  const shellMat = shinyMaterial({
    color: '#7d3820',
    roughness: 0.22,
    metalness: 0.06,
    emissive: '#2c1008',
    emissiveIntensity: 0.12,
  }, m.mobile)
  const wingCoverMat = shinyMaterial({
    color: '#883f24',
    roughness: 0.2,
    metalness: 0.06,
    emissive: '#2c1008',
    emissiveIntensity: 0.1,
  }, m.mobile)
  const eyeMat = shinyMaterial({
    color: '#1a1d26',
    roughness: 0.12,
    metalness: 0.1,
  }, m.mobile)

  // Always-visible "双马尾" antennae peeking out from under the tilted slab.
  const antennae = group(roach, 0.135, 0.055, 0)
  antennae.name = 'GzCockroachAntennae'
  const antennaMat = shinyMaterial({
    color: '#8c3f23',
    roughness: 0.34,
    metalness: 0.04,
  }, m.mobile)
  const tipMat = new MeshBasicMaterial({ color: '#e59247' })
  const antennaPivots = ([-1, 1] as const).map((side) => {
    const pivot = group(antennae, 0, 0, side * 0.026)
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.09, 0.08, side * 0.03),
      new Vector3(0.2, 0.175, side * 0.075),
      new Vector3(0.3, 0.245, side * 0.12),
    ])
    m.mesh(pivot, new TubeGeometry(curve, 16, 0.0125, 6, false), antennaMat, [0, 0, 0])
    const tip = m.mesh(pivot, new SphereGeometry(0.0145, 8, 6), tipMat, [0.3, 0.245, side * 0.12])
    tip.castShadow = false
    tip.userData.keepColor = true
    return { pivot, side }
  })

  // Chunky Q-version vinyl-toy body (~0.40m long, 0.22m wide, 0.15m tall).
  const body = group(roach)
  body.name = 'GzCockroachBody'
  body.visible = false

  // Plump rounded abdomen + tan underbelly.
  m.ball(body, shellMat, [-0.045, 0.058, 0], [0.165, 0.058, 0.106])
  m.ball(body, '#d9a06a', [-0.02, 0.028, 0], [0.145, 0.032, 0.088])
  // Iconic American-cockroach pronotum shield with warm cream-amber collar band.
  m.ball(body, '#a8552a', [0.068, 0.075, 0], [0.082, 0.048, 0.095])
  m.ball(body, '#e8b26a', [0.078, 0.082, 0], [0.068, 0.041, 0.084])
  m.ball(body, '#8b4322', [0.062, 0.092, 0], [0.05, 0.032, 0.065])

  // Cute round chestnut head with glossy dark-ink button eyes & white catchlights.
  m.ball(body, '#6b311c', [0.132, 0.052, 0], [0.058, 0.05, 0.064])
  for (const side of [-1, 1] as const) {
    m.mesh(body, new SphereGeometry(0.017, 10, 8), eyeMat, [0.168, 0.064, side * 0.034])
    const catchlight = m.mesh(body, new SphereGeometry(0.006, 6, 4), new MeshBasicMaterial({ color: '#ffffff' }), [0.181, 0.071, side * 0.036])
    catchlight.castShadow = false
    catchlight.userData.keepColor = true
    m.ball(body, '#df8259', [0.158, 0.038, side * 0.046], [0.014, 0.009, 0.008])
  }

  // Two tiny V-shaped rear tail cerci.
  for (const side of [-1, 1] as const)
    m.beam(body, '#6b311c', [-0.185, 0.05, side * 0.03], [-0.235, 0.065, side * 0.065], 0.01)

  // Outer split wing covers hinged at the shoulders.
  const wingCovers = ([-1, 1] as const).map((side) => {
    const cover = group(body, 0.04, 0.065, side * 0.025)
    m.ball(cover, wingCoverMat, [-0.095, 0.014, side * 0.034], [0.135, 0.022, 0.055]).rotation.y = side * 0.08
    return { cover, side }
  })

  // Translucent ivory-amber inner flight wings tucked beneath the covers until airborne.
  const wings = group(body, 0.035, 0.072, 0)
  wings.name = 'GzCockroachWings'
  wings.visible = false
  const innerWingMat = glass('#ffe9be', 0.62)
  innerWingMat.side = DoubleSide
  const flightWings = ([-1, 1] as const).map((side) => {
    const wing = group(wings, 0, 0, side * 0.02)
    const blade = m.mesh(
      wing,
      panel([[0, 0], [-0.06, side * 0.14], [-0.19, side * 0.19], [-0.24, side * 0.1], [-0.16, side * 0.015]], 0.006),
      innerWingMat,
      [0, 0, 0],
    )
    blade.rotation.x = Math.PI / 2
    return { wing, side }
  })
  trim(wings, true)

  // Six short stubby rounded bean legs (3 per side) — cute vinyl-toy silhouette.
  const legs: { leg: Group, side: number, idx: number }[] = []
  const legXs = [0.068, -0.008, -0.09]
  for (const side of [-1, 1] as const) {
    legXs.forEach((lx, idx) => {
      const leg = group(body, lx, 0.028, side * 0.075)
      m.ball(leg, '#8a4629', [idx === 0 ? 0.018 : idx === 2 ? -0.018 : 0, -0.018, side * 0.028], [0.02, 0.017, 0.032])
      legs.push({ leg, side, idx })
    })
  }

  // Luminous comic alert "!" + two tiny 4-point sparkles displayed during burst/flight.
  const alert = group(root)
  alert.name = 'GzCockroachAlert'
  alert.visible = false
  const alertMat = new MeshBasicMaterial({ color: '#ffcf48' })
  const sparkMat = new MeshBasicMaterial({ color: '#fff199' })
  m.mesh(alert, new CylinderGeometry(0.032, 0.016, 0.145, 10), alertMat, [0, 0.08, 0])
  m.mesh(alert, new SphereGeometry(0.024, 10, 8), alertMat, [0, -0.032, 0])
  const sparkGeo = starGeometry(4)
  const sparkL = m.mesh(alert, sparkGeo, sparkMat, [-0.1, 0.1, 0.02], [0.055, 0.055, 0.02])
  const sparkR = m.mesh(alert, sparkGeo, sparkMat, [0.105, 0.04, 0.02], [0.044, 0.044, 0.02])
  trim(alert, true)

  const tuckedPos = new Vector3(-0.05, 0.075, 0.01)
  const perchedPos = new Vector3(0.02, 0.21, 0.01)
  const fullScale = 1.24
  let wasRevealed = false
  let burstFromHidden = false

  return (p: number, t: number, game: Journey) => {
    const poked = game.pokes.has('gzCockroach')
    const revealed = poked || p > 0
    const lively = game.nightMode ? 1.35 : 1

    if (!revealed) {
      wasRevealed = false
      burstFromHidden = false
      body.visible = false
      wings.visible = false
      alert.visible = false
      roach.position.copy(tuckedPos)
      roach.rotation.set(0, 0.34, 0)
      roach.scale.setScalar(fullScale)
      antennaPivots.forEach(({ pivot, side }, i) => {
        const flick = Math.sin(t * 3.1 * lively + i * 1.4) + 0.38 * Math.sin(t * 8.2 * lively + i * 2.1) ** 3
        pivot.rotation.y = side * (0.08 + 0.12 * flick)
        pivot.rotation.z = 0.06 * Math.cos(t * 2.7 * lively + i)
      })
      wingCovers.forEach(({ cover }) => cover.rotation.set(0, 0, 0))
      legs.forEach(({ leg }) => leg.rotation.set(0, 0, 0))
      return
    }

    if (p > 0 && !wasRevealed) {
      wasRevealed = true
      burstFromHidden = true
    }
    else if (p === 0) {
      wasRevealed = true
      burstFromHidden = false
    }

    body.visible = true

    if (p === 0) {
      wings.visible = false
      alert.visible = false
      roach.position.set(perchedPos.x, perchedPos.y + 0.006 * Math.sin(t * 2.6 * lively), perchedPos.z)
      roach.rotation.set(0.06, 0.3, 0.08)
      roach.scale.setScalar(fullScale)
      wingCovers.forEach(({ cover }) => cover.rotation.set(0, 0, 0))
      legs.forEach(({ leg }) => leg.rotation.set(0, 0, 0))
      antennaPivots.forEach(({ pivot, side }, i) => {
        const wave = Math.sin(t * 2.6 * lively + i * 1.2)
        pivot.rotation.y = side * (0.06 + 0.11 * wave)
        pivot.rotation.z = 0.05 + 0.07 * Math.cos(t * 3.2 * lively + i)
      })
      return
    }

    const u = 1 - p
    const emerge = burstFromHidden ? smooth(u / 0.22) : 1
    const popScale = burstFromHidden ? 0.3 + 0.94 * smooth(u / 0.14) : fullScale
    const air = Math.sin(Math.PI * smooth((u - 0.1) / 0.82))

    roach.scale.setScalar(popScale)
    roach.position.lerpVectors(tuckedPos, perchedPos, emerge)

    if (air > 0.04) {
      roach.position.x += 0.22 * Math.sin(u * turn) * air
      roach.position.y += 0.66 * air + 0.035 * Math.sin(u * Math.PI * 6) * air
      roach.position.z += 0.09 * Math.sin(u * turn * 2) * air
      roach.rotation.set(
        0.18 * Math.sin(u * turn * 2) * air,
        0.3 + 0.42 * Math.sin(u * turn) * air,
        0.08 + 0.28 * air,
      )
      wingCovers.forEach(({ cover, side }) => {
        cover.rotation.y = side * 0.44 * air
        cover.rotation.x = side * 0.26 * air
      })
      wings.visible = true
      const buzz = Math.sin(u * 58)
      flightWings.forEach(({ wing, side }) => {
        wing.rotation.x = side * 0.52 * buzz
        wing.rotation.z = -0.18 * air
      })
      legs.forEach(({ leg, side, idx }) => {
        leg.rotation.z = Math.sin(u * 32 + idx * 1.9 + side) * 0.35 * air
      })
    }
    else {
      roach.rotation.set(0.06, 0.3, 0.08)
      wingCovers.forEach(({ cover }) => cover.rotation.set(0, 0, 0))
      wings.visible = false
      legs.forEach(({ leg }) => leg.rotation.set(0, 0, 0))
    }

    antennaPivots.forEach(({ pivot, side }, i) => {
      const frantic = Math.sin(u * 30 + i * 1.6)
      pivot.rotation.y = side * (0.1 + 0.24 * frantic * air + 0.08 * Math.sin(t * 2.8 + i))
      pivot.rotation.z = 0.08 + 0.14 * Math.cos(u * 26 + i) * air
    })

    const flare = Math.sin(Math.PI * smooth(u / 0.72))
    alert.visible = flare > 0.03
    if (alert.visible) {
      alert.position.set(0.04, 0.92 + 0.26 * flare, 0.04)
      alert.scale.setScalar(Math.max(0.001, 1.25 * flare))
      sparkL.rotation.z = u * turn * 1.5
      sparkR.rotation.z = -u * turn * 1.5
    }
  }
}
