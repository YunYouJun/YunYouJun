import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { CatmullRomCurve3, CylinderGeometry, MeshBasicMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { smooth, stations } from '../game/level'
import { group } from './models'

function joystick(m: Models, root: Group) {
  const base = group(root, stations.joystick + 1.33, 0.89, -0.72)
  m.box(base, '#20599b', [0, 0.16, 0], [1.57, 0.32, 0.729], 0.077)
  m.box(base, '#76dbff', [0, 0.35, 0], [1.46, 0.099, 0.698], 0.048)
  m.ball(base, '#284272', [-0.28, 0.405, 0], [0.257, 0.132, 0.223])
  for (let i = 0; i < 2; i++)
    m.mesh(base, new CylinderGeometry(0.093, 0.1, 0.12, 16), i ? '#ef4849' : '#ffca32', [0.255 + i * 0.23, 0.434, 0.089])
  const stick = group(base, -0.28, 0.414)
  m.beam(stick, '#38496a', [0, 0, 0], [0, 0.714, 0], 0.071)
  m.ball(stick, '#ed4053', [0, 0.815, 0], [0.281, 0.281, 0.281])
  m.ball(stick, '#fff7d7', [-0.094, 0.931, 0.224], [0.063, 0.064, 0.032])
  m.batch(stick)
  m.batch(base)
  return (game: Journey, t: number) => {
    stick.rotation.z = -game.vx * 0.09 + Math.sin(t * 3.6) * 0.095
  }
}

function anniversary(m: Models, root: Group) {
  const medal = group(root, stations.badge + 0.17, 2.45, -0.45)
  const rim = '#ffce61'
  for (const k of [-1, 1]) {
    m.box(medal, '#0e9372', [k * 0.23, -0.588, -0.081], [0.257, 0.582, 0.045]).rotation.z = k * 0.38
    m.box(medal, rim, [k * 0.23, -0.588, -0.054], [0.042, 0.581, 0.016]).rotation.z = k * 0.38
  }
  m.mesh(medal, new CylinderGeometry(0.585, 0.585, 0.13, 48), '#006953', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(medal, new TorusGeometry(0.585, 0.062, 8, 48), rim, [0, 0, 0.022])
  m.mesh(medal, new TorusGeometry(0.478, 0.012, 5, 44), '#afffbe', [0, 0, 0.069])
  // An embossed sapling on a green enamel medal, with a tiny anniversary
  // pendant swinging underneath. The arc of energy travels into the tree.
  m.ball(medal, '#52b844', [0, -0.256, 0.08], [0.291, 0.102, 0.051])
  m.beam(medal, '#edffd0', [0, -0.245, 0.108], [0, 0.099, 0.108], 0.04)
  for (const k of [-1, 1]) {
    const y = k > 0 ? 0.118 : 0.005
    m.ball(medal, k > 0 ? '#e1fc68' : '#84ee9e', [k * 0.168, y + 0.075, 0.106], [0.102, 0.217, 0.066]).rotation.z = -k * 0.93
    m.beam(medal, '#fcffce', [0, y - 0.076, 0.169], [k * 0.244, y + 0.131, 0.16], 0.018)
  }
  m.batch(medal)
  const tag = group(medal, 0.424, -0.398, 0.18)
  tag.scale.setScalar(0.5)
  m.mesh(tag, new CylinderGeometry(0.417, 0.417, 0.12, 32), '#ffdf71', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(tag, new TorusGeometry(0.402, 0.043, 6, 32), '#f5982c', [0, 0, 0.073])
  const five = [[0.17, 0.259], [-0.139, 0.259], [-0.163, 0.017], [0.06, 0.037], [0.174, -0.102], [0.092, -0.251], [-0.069, -0.268], [-0.174, -0.213]]
  const path = new CatmullRomCurve3(five.map(([x, y]) => new Vector3(x, y, 0.098)), false, 'catmullrom', 0.36)
  m.mesh(tag, new TubeGeometry(path, 36, 0.057, 8), '#994825', [0, 0, 0])
  for (const i of [0, five.length - 1])
    m.ball(tag, '#994825', [five[i][0], five[i][1], 0.098], [0.057, 0.057, 0.057])
  m.batch(tag)
  const bubbles = [0, 1, 2].map((i) => {
    const bubble = group(root)
    m.ball(bubble, i === 1 ? '#73db85' : '#9de743', [0, 0, 0], [0.161, 0.161, 0.161])
    m.ball(bubble, '#fcffcf', [-0.059, 0.063, 0.126], [0.038, 0.041, 0.024])
    m.batch(bubble)
    return bubble
  })
  const sparks = Array.from({ length: 12 }, (_, i) => m.ball(root, i % 2 ? '#ffde4d' : '#b8f951', [0, 0, 0], [1, 1, 1], true))
  return (game: Journey, t: number) => {
    const f = smooth(game.bridge)
    medal.rotation.y = Math.sin(t * 1.9) * 0.249 + 2 * Math.PI * f
    medal.position.y = 2.38 + Math.sin(t * 2.54) * 0.084 + f * 0.84
    medal.scale.setScalar(1.13 + 0.33 * Math.sin(Math.PI * f) - f * 0.19)
    tag.rotation.z = 0.14 * Math.sin(3.23 * t)
    bubbles.forEach((bubble, i) => {
      const rise = smooth((game.x - stations.forest - i * 0.61) / 2.03)
      const d = 1 - rise
      bubble.visible = d > 0
      bubble.position.set(stations.badge - d * (2.3 - 0.57 * i), 2.38 + d * (0.193 * Math.sin(t * 2 + i) - i * 0.326) + 0.65 * Math.sin(rise * Math.PI), -0.43)
      bubble.scale.setScalar(d * (1.31 - 0.17 * i))
    })
    sparks.forEach((spark, i) => {
      spark.visible = f > 0 && f < 1
      const a = i * Math.PI / 6
      spark.position.set(medal.position.x + (0.54 + 1.3 * f) * Math.cos(a), medal.position.y + (0.54 + f) * Math.sin(a), -0.11)
      spark.rotation.z = a
      spark.scale.set(0.149, 0.067, 0.05).multiplyScalar(Math.sin(f * Math.PI))
    })
  }
}

function torch(m: Models, root: Group) {
  const bowl = group(root, stations.torch + 2.43, 1.101, -1)
  m.mesh(bowl, new CylinderGeometry(0.39, 0.48, 0.169, 24), '#493787', [0, 0.08, 0])
  m.mesh(bowl, new CylinderGeometry(0.197, 0.301, 1.227, 16), '#5651a9', [0, 0.73, 0])
  for (let i = 0; i < 12; i++) {
    const a = i / 6 * Math.PI
    const helix = Array.from({ length: 9 }, (_, j) => {
      const f = j / 8
      const r = 0.326 + 0.414 * f ** 4 - 0.13 * Math.sin(f * Math.PI)
      return new Vector3(r * Math.sin(a + f * 2.1), 0.149 + 1.434 * f, r * Math.cos(a + f * 2.1))
    })
    m.mesh(bowl, new TubeGeometry(new CatmullRomCurve3(helix), 16, 0.062, 6), i % 2 ? '#ffe6a9' : '#bf89ed', [0, 0, 0])
  }
  m.mesh(bowl, new CylinderGeometry(0.768, 0.37, 0.29, 32), '#9a5aa2', [0, 1.447, 0])
  m.mesh(bowl, new TorusGeometry(0.743, 0.077, 8, 32), '#ffd467', [0, 1.607, 0]).rotation.x = Math.PI / 2
  m.batch(bowl)
  const fire = group(bowl, 0, 1.65)
  const spark = m.ball(bowl, new MeshBasicMaterial({ color: '#fff9ae' }), [0, 0, 0], [0.145, 0.145, 0.145])
  const trail = Array.from({ length: 14 }, (_, i) =>
    m.ball(bowl, i % 2 ? '#ff8f22' : '#fff248', [0, 0, 0], [1, 1, 1], true))
  // Layer warm silhouettes so the flames remain clear over a bright sky.
  const flames = ['#f3482c', '#ff8239', '#ffd448', '#fff9af'].map((color, i) => {
    const layer = group(fire)
    const gold = new MeshBasicMaterial({ color })
    for (let j = -1; j <= 1; j++) {
      const h = (1.51 - i * 0.313) * (1 - 0.37 * Math.abs(j))
      const r = (0.413 - 0.066 * i) * (1 - 0.28 * Math.abs(j))
      const tongue = m.mesh(layer, new CylinderGeometry(0.009, r, h, 10), gold, [j * r * 0.96, h * 0.47, i * 0.107])
      tongue.rotation.z = -j * 0.34 + 0.164
      m.ball(layer, gold, [j * r * 0.73, 0.142, i * 0.107], [r, r * 0.79, r])
    }
    return layer
  })
  return (game: Journey, t: number) => {
    const pass = (game.x - stations.torch) / 1.43
    const lit = smooth((pass - 0.8) / 0.46)
    // Relay the light from the airborne traveller's hand to the cauldron.
    for (const [i, mote] of [spark, ...trail].entries()) {
      const f = pass - i * 0.017
      mote.visible = f > 0 && f < 1
      if (mote.visible) {
        mote.position.set(-2.32 * (1 - f), 1.68 + 0.78 * Math.sin(f * Math.PI), 1.3 - f)
        mote.scale.setScalar(0.143 - i * 0.009)
      }
    }
    fire.visible = lit > 0
    fire.scale.setScalar(lit)
    flames.forEach((layer, i) => {
      layer.scale.y = 1 + 0.147 * Math.sin(t * 6.2 + i * 1.3)
      layer.rotation.z = Math.cos(t * 5.6 + i) * 0.144
    })
  }
}

function print(m: Models, root: Group, art: Art) {
  const frame = group(root, stations.yearbook + 2.92, 2.077, -0.8)
  m.box(frame, '#fff8e6', [0, -0.106, 0], [2.938, 2.177, 0.048])
  const image = m.mesh(frame, new PlaneGeometry(2.73, 1.82), new MeshBasicMaterial({ map: art.photo }), [0, 0, 0.029])
  image.castShadow = false
  m.box(frame, '#f6d289', [0, 0.993, 0.049], [0.879, 0.223, 0.01]).rotation.z = -0.077
  frame.rotation.z = 0.072
}

export function makeKeepsakes(m: Models, root: Group, art: Art) {
  const steer = joystick(m, root)
  const light = torch(m, root)
  const badge = anniversary(m, root)
  print(m, root, art)
  return (game: Journey, t: number) => {
    steer(game, t)
    light(game, t)
    badge(game, t)
  }
}
