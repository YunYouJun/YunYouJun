import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { FollowCamera } from './camera'
import type { Models } from './models'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, MeshBasicMaterial } from 'three'
import { fieldStart, smooth, stations } from '../game/level'
import { group, randomSource } from './models'

function paperPlane(m: Models, root: Group) {
  const plane = group(root)
  const geo = new BufferGeometry()
  const sides = [
    [-0.55, 0.23, -0.56],
    [-0.28, 0.055, -0.045],
    [-0.43, -0.21, 0],
    [-0.28, 0.055, 0.045],
    [-0.55, 0.23, 0.56],
  ]
  const points: number[] = []
  const colors: number[] = []
  for (let i = 0; i < 4; i++) {
    points.push(0.76, 0.07, 0, ...sides[i], ...sides[i + 1])
    const tint = [[1, 1, 1], [0.45, 0.61, 0.78], [0.59, 0.74, 0.86], [0.94, 1, 1]][i]
    colors.push(...tint, ...tint, ...tint)
  }
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  m.mesh(plane, geo, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), [0, 0, 0])
  return plane
}

function courier(m: Models, root: Group) {
  const plane = paperPlane(m, root)
  const vapour = new MeshBasicMaterial({ color: '#fffbee', transparent: true, opacity: 0.88 })
  const dashes = Array.from({ length: 13 }, (_, i) => {
    const dot = m.ball(root, vapour, [0, 0, 0], [1, 1, 1], true)
    dot.castShadow = false
    dot.scale.setScalar(0.034 - i * 0.00185)
    return dot
  })
  let since = 0
  return (game: Journey, t: number, dt: number) => {
    const up = smooth((game.turn - 0.025) / 0.97)
    const away = Math.min(game.meadowTime, 5)
    since = game.posted && game.x >= stations.envelope && !game.returning ? Math.min(since + dt, 1) : 0
    const launch = smooth(since)
    const arc = t * 2.6
    const bank = Math.sin(up * Math.PI)
    const x = Math.min(game.x, fieldStart) + 1.68 * launch + 0.1 * Math.sin(arc) + 12 * up ** 2 + away * 8
    const y = 2.55 + 0.69 * launch + 0.126 * Math.sin(arc) + 1.14 * up + 0.33 * bank + 2.3 * away
    const z = -0.12 - 1.83 * bank + 1.52 * up - away * 4.9
    plane.visible = since > 0 && away < 4.9
    plane.position.set(x, y, z)
    plane.rotation.set(0.32 + 0.34 * Math.sin(arc * 0.61) - bank * 0.97, 0.26 + 0.44 * up, 0.16 + 0.12 * Math.cos(arc))
    const size = smooth(since * 2) * (1 - smooth((away - 2.2) / 2.6))
    plane.scale.setScalar(size * (0.73 + up * 0.7))
    dashes.forEach((dot, i) => {
      dot.visible = plane.visible && size > 0.9
      const d = 0.41 + i * 0.124
      dot.position.set(x - d * (1 + up * 1.4), y - 0.08 + 0.16 * Math.sin(arc - d * 1.56) - 0.24 * d, z + d * 0.44 * up)
    })
  }
}

// A round, three-lobed travelling companion, using 小云's blue and white eyes.
function littleCloud(m: Models, root: Group) {
  const cloud = group(root)
  const eyes = group(cloud, 0, 0.004, 0)
  const blue = '#4b86c8'
  m.ball(cloud, blue, [0, 0.043, 0], [0.29, 0.29, 0.255])
  m.box(cloud, blue, [0, -0.098, 0], [0.6, 0.282, 0.38], 0.12)
  for (const k of [-1, 1]) {
    m.ball(cloud, blue, [0.273 * k, -0.049, 0], [0.193, 0.19, 0.193])
    m.box(eyes, '#ffffff', [k * 0.089, 0, 0.238], [0.064, 0.164, 0.048], 0.028)
  }
  m.batch(eyes)
  m.batch(cloud)
  return (game: Journey, t: number, camera: FollowCamera) => {
    const r = camera.reveal
    const arrive = smooth((game.x - stations.threshold + 4.1) / 2.7)
    cloud.visible = arrive > 0 && game.form === 'traveller'
    cloud.scale.setScalar(arrive * (1.07 - r * 0.29))
    const sway = t * 2.58
    const look = game.atEdge ? Math.sin(t * 1.77) : -0.6
    const spring = Math.sin(game.turn * Math.PI)
    cloud.position.set(
      MathUtils.lerp(stations.threshold + 1.43, game.x + 0.32 + Math.cos(camera.yaw) * 1.22, r),
      1.86 + (game.y - 0.15) * r + 0.13 * Math.sin(sway) + 0.48 * spring,
      MathUtils.lerp(0.08, game.z + Math.sin(camera.yaw) * 1.22, r),
    )
    cloud.rotation.set(0.12, -camera.yaw + look * 0.56, 0.078 * Math.sin(sway))
    eyes.scale.y = t % 3.61 > 3.49 ? 0.08 : 1
  }
}

export function makeFlight(m: Models, root: Group) {
  const send = courier(m, root)
  const first = paperPlane(m, root)
  const float = littleCloud(m, root)
  const random = randomSource(2019)
  const petal = new MeshBasicMaterial({ color: '#ffd8db' })
  const pollen = new MeshBasicMaterial({ color: '#fff9b5' })
  const petals = Array.from({ length: 42 }, (_, i) => {
    const pink = i % 3 === 1
    const mesh = m.ball(root, pink ? petal : pollen, [0, 0, 0], pink ? [0.046, 0.015, 0.032] : [0.014, 0.014, 0.014], true)
    mesh.castShadow = false
    return { mesh, dx: random() * 24, dy: random() * 5.4, dz: random() * 9 - 6.5 }
  })
  return (game: Journey, t: number, dt: number, camera: FollowCamera) => {
    send(game, t, dt)
    const launch = smooth((game.x - stations.launch + 0.2) / 6)
    first.visible = launch < 1
    const approach = smooth((game.x - stations.launch + 4) / 3.83)
    first.position.set(stations.launch - 1.28 + 1.87 * approach + 10.1 * launch, 2.43 + 0.082 * Math.cos(t * 3) + launch * 3.6 + Math.sin(launch * Math.PI) * 1.13, -0.36)
    first.scale.setScalar(0.85 - 0.77 * launch)
    first.rotation.set(0.57 + 0.42 * Math.sin(launch * 7), -0.12, 0.29 + 0.3 * Math.cos(4.5 * launch))
    float(game, t, camera)
    for (const { mesh, dx, dy, dz } of petals) {
      const height = 5.4 - (dy + t * 0.34) % 5.4
      mesh.position.set(game.x + 14 - (dx + t * 0.88) % 24, game.y * camera.reveal + height, game.z + dz + 0.41 * Math.sin(t + dy))
      mesh.rotation.set(t * 2.6 + dx, dy * 2.42, t * 1.31 + dx)
    }
  }
}
