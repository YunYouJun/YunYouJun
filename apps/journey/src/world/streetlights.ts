import type { Group, Vector3 } from 'three'
import type { Journey, Phase } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  DodecahedronGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
} from 'three'
import { floorAt, ground } from '../game/level'
import { inTrailRange } from './cull'
import { group, randomSource } from './models'
import { desktopQuality } from './quality'
import { bakeBeamFade, featherLightShell, radialLightPool } from './softLight'

const trailLampXs = [
  -107.6,
  -98.8,
  -87.4,
  -78.6,
  -68.4,
  -60.6,
  -54.5,
  -46.8,
  -32.2,
  -27.45,
  -13.2,
  -6.2,
  3.2,
  14.0,
  23.6,
  33.9,
  42.2,
]

const meadowLampSpots: readonly (readonly [number, number])[] = [
  [54.2, -2.0],
  [61.2, 4.0],
  [65.8, 9.0],
  [73.0, 14.2],
]

function makeLightConeGeometry() {
  const geo = new ConeGeometry(2.15, 3.35, 24, 1, true)
  geo.translate(0, -1.675, 0)
  // Vertical gradient: brightest at the lamp head, exactly 0 where it meets the ground.
  return bakeBeamFade(geo, [1, 0.875, 0.55], (_x, y) => -y / 3.35, 1.7)
}

export function makeStreetlights(m: Models, trailRoot: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const iron = '#233245'
  const ironLight = '#34475e'
  const brass = '#f5c15d'
  const bulbDay = new Color('#fff6dc')
  const bulbNight = new Color('#ffe388')
  const bulbMat = new MeshBasicMaterial({ color: bulbDay.clone() })
  const coneGeo = makeLightConeGeometry()
  const poolGeo = new PlaneGeometry(5.8, 4.6)
  poolGeo.rotateX(-Math.PI / 2)
  // Feathered light shell: vertical fade × view-facing falloff, so no hard wedge edges.
  const coneMat = featherLightShell(new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  }), 1.5)
  // Warm elliptical pool on the ground (procedural radial gradient in the shader).
  const poolMat = radialLightPool(new MeshBasicMaterial({
    color: '#ffc870',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  }))
  const haloMat = new SpriteMaterial({
    map: art.soft,
    color: '#ffdf8c',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  })

  const positions: { phase: 'trail' | 'meadow', x: number, y: number, z: number }[] = []
  const trailLamps: { root: Group, x: number, haloSprite: Sprite, cone: Mesh, pool: Mesh }[] = []
  const meadowLamps: { haloSprite: Sprite, cone: Mesh, pool: Mesh }[] = []
  let meadowMounted = false

  function placeLamp(parent: Group, phase: 'trail' | 'meadow', x: number, y: number, z: number) {
    const lamp = group(parent, x, y, z)
    // Taller vintage shepherd's-hook lamp post clearing characters and roadside props.
    m.box(lamp, iron, [0, 0.09, 0], [0.3, 0.18, 0.3], 0.045)
    m.box(lamp, ironLight, [0, 0.22, 0], [0.2, 0.14, 0.2], 0.032)
    m.beam(lamp, iron, [0, 0.24, 0], [0, 3.12, 0], 0.05)
    m.mesh(lamp, new TorusGeometry(0.07, 0.018, 6, 16), brass, [0, 0.78, 0]).rotation.x = Math.PI / 2
    m.mesh(lamp, new TorusGeometry(0.064, 0.016, 6, 16), brass, [0, 2.58, 0]).rotation.x = Math.PI / 2
    // Wider curved shepherd's-hook arm arching cleanly forward over the path.
    const arm = new TorusGeometry(0.28, 0.032, 6, 20, Math.PI)
    const hook = m.mesh(lamp, arm, iron, [0, 3.12, 0.28])
    hook.rotation.y = Math.PI / 2
    m.mesh(lamp, new ConeGeometry(0.2, 0.13, 18), iron, [0, 3.22, 0.56])
    m.ball(lamp, brass, [0, 3.3, 0.56], [0.042, 0.05, 0.042])
    m.mesh(lamp, new TorusGeometry(0.165, 0.02, 6, 18), brass, [0, 3.15, 0.56]).rotation.x = Math.PI / 2
    m.batch(lamp)

    const bulb = m.ball(lamp, bulbMat, [0, 3.02, 0.56], [0.125, 0.145, 0.125])
    bulb.castShadow = false
    bulb.userData.keepColor = true

    const haloSprite = new Sprite(haloMat)
    haloSprite.position.set(0, 3.02, 0.56)
    haloSprite.scale.set(2.85, 2.85, 1)
    haloSprite.userData.keepColor = true
    haloSprite.visible = false
    lamp.add(haloSprite)

    const cone = new Mesh(coneGeo, coneMat)
    cone.position.set(0, 3.04, 0.56)
    cone.userData.keepColor = true
    cone.castShadow = cone.receiveShadow = false
    cone.visible = false
    lamp.add(cone)

    const pool = new Mesh(poolGeo, poolMat)
    pool.position.set(0, 0.038, 0.56)
    pool.userData.keepColor = true
    pool.castShadow = pool.receiveShadow = false
    pool.visible = false
    lamp.add(pool)

    positions.push({ phase, x, y: y + 3.02, z: z + 0.56 })
    if (phase === 'trail')
      trailLamps.push({ root: lamp, x, haloSprite, cone, pool })
    else
      meadowLamps.push({ haloSprite, cone, pool })
  }

  for (const x of trailLampXs) {
    const y = floorAt(x, 1)
    if (Number.isFinite(y))
      placeLamp(trailRoot, 'trail', x, y, -1.18)
  }

  function mountMeadowLamps(meadowRoot: Group) {
    if (meadowMounted)
      return
    meadowMounted = true
    for (const [x, z] of meadowLampSpots)
      placeLamp(meadowRoot, 'meadow', x, ground(x, z), z)
  }

  // Warm floating golden fireflies drifting near the grass at night.
  const rng = randomSource(202511)
  const fireflyMat = new MeshBasicMaterial({
    color: '#ffe885',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  })
  const fireflies = new InstancedMesh(new DodecahedronGeometry(1, 0), fireflyMat, quality.fireflyCount)
  fireflies.userData.keepColor = true
  fireflies.frustumCulled = false
  fireflies.visible = false
  trailRoot.add(fireflies)
  const flySeeds = Array.from({ length: fireflies.count }, (_, i) => ({
    offset: (i / fireflies.count) * 24 - 12,
    height: 0.42 + rng() * 1.45,
    z: -0.95 + rng() * 1.9,
    speed: 0.9 + rng() * 1.15,
    phase: rng() * Math.PI * 2,
  }))
  const dummy = new Object3D()

  function nearestLampPositions(x: number, z: number, phase: Phase, outA: Vector3, outB: Vector3) {
    const targetPhase = phase === 'meadow' ? 'meadow' : 'trail'
    let bestA: typeof positions[number] | undefined
    let bestB: typeof positions[number] | undefined
    let distA = Infinity
    let distB = Infinity
    for (const p of positions) {
      if (p.phase !== targetPhase)
        continue
      const d = Math.hypot(p.x - x, p.z - z)
      if (d < distA) {
        bestB = bestA
        distB = distA
        bestA = p
        distA = d
      }
      else if (d < distB) {
        bestB = p
        distB = d
      }
    }
    if (!bestA)
      return
    const second = bestB ?? bestA
    outA.set(bestA.x, bestA.y, bestA.z)
    outB.set(second.x, second.y, second.z)
  }

  function update(game: Journey, t: number, nightBlend: number) {
    bulbMat.color.copy(bulbDay).lerp(bulbNight, nightBlend)
    const glowOn = nightBlend > 0.01
    const breathe = 0.94 + 0.06 * Math.sin(t * 2.2)
    haloMat.opacity = nightBlend * 0.56 * breathe
    coneMat.opacity = nightBlend * 0.085 * breathe
    poolMat.opacity = nightBlend * 0.42 * breathe

    for (const lamp of trailLamps) {
      const near = inTrailRange(game.x, lamp.x, 26)
      lamp.root.visible = near
      const showGlow = near && glowOn
      lamp.haloSprite.visible = showGlow
      lamp.cone.visible = showGlow
      lamp.pool.visible = showGlow
    }
    for (const lamp of meadowLamps) {
      lamp.haloSprite.visible = glowOn
      lamp.cone.visible = glowOn
      lamp.pool.visible = glowOn
    }

    fireflies.visible = nightBlend > 0.05 && game.phase === 'trail'
    if (fireflies.visible) {
      fireflyMat.opacity = nightBlend * 0.85
      for (let i = 0; i < flySeeds.length; i++) {
        const s = flySeeds[i]
        const fx = game.x + s.offset + Math.sin(t * s.speed * 0.5 + s.phase) * 0.7
        const baseFloor = floorAt(fx, game.bridge, game.riverFrozen)
        const fy = (Number.isFinite(baseFloor) ? baseFloor : 0.3) + s.height + Math.sin(t * s.speed * 1.6 + s.phase) * 0.25
        const twinkle = 0.55 + 0.45 * Math.sin(t * (2.5 + s.speed) + s.phase)
        dummy.position.set(fx, fy, s.z + Math.cos(t * 0.8 + s.phase) * 0.22)
        dummy.scale.setScalar(0.032 * twinkle)
        dummy.updateMatrix()
        fireflies.setMatrixAt(i, dummy.matrix)
      }
      fireflies.instanceMatrix.needsUpdate = true
    }
  }

  return { update, nearestLampPositions, mountMeadowLamps }
}
