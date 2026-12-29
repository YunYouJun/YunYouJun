import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Xiaoyun } from './xiaoyun'
import { Color, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, OctahedronGeometry } from 'three'
import { stations } from '../game/level'
import { group } from './models'
import { buildTraveller } from './traveller'

// Both forms share one root. A swap keeps the direction, step in the gait,
// vertical speed and contact shadow, including when the player is mid-jump.
export function makePlayer(m: Models, scene: Group) {
  const root = group(scene)
  const hero = buildTraveller(m, root)
  const greeting = group(scene, stations.yun + 3.14, 0.34, -0.68)
  greeting.rotation.y = -0.18
  let active = hero
  let changedAt = -1
  let lastChoice: Journey['pinChoice'] = 'auto'
  let posingUntil = 0
  const sparks = new InstancedMesh(new OctahedronGeometry(), new MeshBasicMaterial(), 29)
  const spark = new Object3D()
  for (let i = 0; i < sparks.count; i++)
    sparks.setColorAt(i, new Color(['#e5fbff', '#80cdff', '#ffe188'][i % 3]))
  sparks.frustumCulled = false
  root.add(sparks)

  return (game: Journey, dt: number, reduced: boolean, yun?: Xiaoyun) => {
    const current = yun && game.form === 'xiaoyun' ? yun : hero
    if (current !== active) {
      active.root.visible = false
      active = current
      root.add(active.root)
      active.root.visible = true
      changedAt = game.time
    }
    // Use the same instance on the cloud and in the player's hands. Stop
    // Hello before controlling the bones directly so the mixer lets go.
    if (yun) {
      yun.wear(active === yun ? game.pin : 'element')
      if (active === yun && lastChoice !== game.pinChoice)
        posingUntil = game.time + 1.9
      lastChoice = game.pinChoice
      const nearby = game.phase === 'trail' && Math.abs(game.x - stations.yun) < 11
      if (active !== yun) {
        if (yun.root.parent !== greeting)
          greeting.add(yun.root)
        yun.root.visible = nearby
        yun.root.scale.setScalar(1)
      }
      yun.greet(nearby && active !== yun ? (reduced ? 0 : dt) : undefined)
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
    if (active !== yun || reduced || game.phase === 'turn' || !game.grounded || game.run > 0.02 || !game.time)
      posingUntil = 0
    const posing = game.time < posingUntil
    const bearing = game.phase === 'meadow' ? -game.yaw : 0
    const angle = (posing ? bearing + 0.38 : game.facing) - root.rotation.y
    const rate = posing || game.time < posingUntil + 0.45 ? 8 : 19
    root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (game.time === 0 ? 1 : 1 - Math.exp(-rate * dt))
    active.pose({
      time: reduced ? 0 : game.time,
      run: game.run,
      stride: game.stride,
      flight: game.grounded ? 0 : 1,
      turn: MathUtils.smoothstep(game.turn, 0.05, 0.9),
      look: posing ? -0.15 : game.phase === 'trail' ? -Math.sign(game.facing) * 0.28 * (1 - game.run) : 0,
      tilt: game.atEdge ? 0.15 : 0,
      hello: yun && !reduced && game.grounded && game.phase === 'trail'
        ? (1 - game.run) * MathUtils.smoothstep(game.x - stations.yun, 0, 0.56) * (1 - MathUtils.smoothstep(game.x - stations.yun, 1.12, 1.96))
        : 0,
    })
  }
}
