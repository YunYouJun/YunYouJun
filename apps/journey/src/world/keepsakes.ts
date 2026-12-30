import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { CatmullRomCurve3, Color, CylinderGeometry, MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { smooth, stations } from '../game/level'
import { inTrailRange } from './cull'
import { group } from './models'

function joystick(m: Models, root: Group) {
  const base = group(root, stations.joystick + 1.33, 0.89, -0.72)
  m.box(base, '#20599b', [0, 0.16, 0], [1.57, 0.32, 0.729], 0.077)
  m.box(base, '#76dbff', [0, 0.35, 0], [1.46, 0.099, 0.698], 0.048)
  m.ball(base, '#284272', [-0.28, 0.405, 0], [0.257, 0.132, 0.223])
  m.batch(base)
  const cap = new CylinderGeometry(0.093, 0.1, 0.12, 16)
  const buttons = ['#ffca32', '#ef4849'].map((colour, i) =>
    m.mesh(base, cap, colour, [0.255 + i * 0.23, 0.434, 0.089]))
  const stick = group(base, -0.28, 0.414)
  m.beam(stick, '#38496a', [0, 0, 0], [0, 0.714, 0], 0.071)
  m.ball(stick, '#ed4053', [0, 0.815, 0], [0.281, 0.281, 0.281])
  m.ball(stick, '#fff7d7', [-0.094, 0.931, 0.224], [0.063, 0.064, 0.032])
  m.batch(stick)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, base.position.x)
    base.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('joystick', 0.9)
    const beat = (1 - pulse) * Math.PI * 5
    stick.rotation.z = -game.vx * 0.09 + Math.sin(t * 3.6) * 0.095 + 0.74 * pulse * Math.sin(beat)
    buttons.forEach((button, i) => {
      const press = Math.max(0, beat - i * Math.PI)
      const depth = Math.sin(press) * smooth(pulse * 2)
      button.position.y = 0.434 - (depth > 0 ? 0.084 : 0.019) * depth
    })
  }
}

function anniversary(m: Models, root: Group) {
  const holder = group(root)
  const medal = group(holder, stations.badge + 0.17, 2.45, -0.45)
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
    const bubble = group(holder)
    m.ball(bubble, i === 1 ? '#73db85' : '#9de743', [0, 0, 0], [0.161, 0.161, 0.161])
    m.ball(bubble, '#fcffcf', [-0.059, 0.063, 0.126], [0.038, 0.041, 0.024])
    m.batch(bubble)
    return bubble
  })
  const sparks = Array.from({ length: 12 }, (_, i) => m.ball(holder, i % 2 ? '#ffde4d' : '#b8f951', [0, 0, 0], [1, 1, 1], true))
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stations.badge)
    holder.visible = visible
    if (!visible && game.time > 0)
      return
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
  const goldTrim = '#ffcf68'
  let bottom = 0
  for (const [base, top, height, color] of [
    [0.51, 0.46, 0.1, '#493787'],
    [0.47, 0.435, 0.053, goldTrim],
    [0.436, 0.337, 0.117, '#8558c6'],
    [0.347, 0.305, 0.047, '#ffe8a6'],
    [0.29, 0.143, 0.667, '#51359a'],
    [0.143, 0.346, 0.303, '#7745b2'],
    [0.346, 0.737, 0.303, '#9956b9'],
  ] as const) {
    m.mesh(bowl, new CylinderGeometry(top, base, height, 32), color, [0, bottom + height / 2, 0])
    bottom += height
  }
  const rim = []
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const petal = Array.from({ length: 13 }, (_, j) => {
      const f = j / 12
      const r = 0.337 - 0.161 * Math.sin(f * Math.PI) + 0.423 * f ** 4
      const angle = a - 1.82 * (1 - f)
      return new Vector3(r * Math.sin(angle), 0.279 + 1.361 * f, r * Math.cos(angle))
    })
    const curve = new CatmullRomCurve3(petal)
    m.mesh(bowl, new TubeGeometry(curve, 24, 0.056, 8), i % 2 ? '#b08aea' : '#8959cd', [0, 0, 0])
    m.mesh(bowl, new TubeGeometry(curve, 24, 0.021, 6), goldTrim, [0, 0, 0], [1.105, 1, 1.105])
    for (let j = 0; j < 6; j++) {
      const angle = a + j * Math.PI / 36
      const crest = Math.cos(12 * angle)
      const r = 0.75 + 0.023 * crest
      rim.push(new Vector3(r * Math.sin(angle), 1.604 + 0.043 * crest, r * Math.cos(angle)))
    }
  }
  m.mesh(bowl, new TubeGeometry(new CatmullRomCurve3(rim, true), 144, 0.045, 8, true), '#ffe291', [0, 0, 0])
  m.batch(bowl)

  const ar = group(bowl)
  ar.userData.keepColor = true
  const lights = ['#5cf2ff', '#ffe178'].map(color => new MeshBasicMaterial({ color, transparent: true, depthWrite: false }))
  for (const k of [-1, 1]) {
    for (const side of [-1, 1]) {
      const y = side > 0 ? 3.16 : 0.16
      m.box(ar, lights[0], [k * 0.969, y, 0.53], [0.32, 0.041, 0.035], 0.017)
      m.box(ar, lights[0], [k * 1.108, y - side * 0.145, 0.53], [0.041, 0.321, 0.035], 0.017)
      m.box(ar, lights[1], [k * 1.008, y - side * 0.102, 0.53], [0.067, 0.067, 0.035], 0.01).rotation.z = Math.PI / 4
    }
  }
  const rings = [0.96, 2.196].map((y, i) => {
    const tilt = group(ar, 0, y)
    tilt.rotation.z = i ? -0.244 : 0.319
    const orbit = group(tilt)
    const arc = new TorusGeometry(i ? 0.826 : 0.878, 0.014, 6, 26, 1.757)
    for (let j = 0; j < 3; j++)
      m.mesh(orbit, arc, lights[j === i ? 1 : 0], [0, 0, 0]).rotation.set(Math.PI / 2, 0, j * Math.PI * 2 / 3)
    return orbit
  })
  const diamond = new OctahedronGeometry()
  const motes = Array.from({ length: 16 }, (_, i) => m.mesh(ar, diamond, lights[i % 2], [0, 0, 0]))
  const waveLight = lights[0].clone()
  const wave = m.mesh(ar, new TorusGeometry(1, 0.026, 8, 64), waveLight, [0, 0, 0])
  wave.rotation.x = Math.PI / 2
  ar.traverse((part) => {
    part.castShadow = part.receiveShadow = false
  })
  const fire = group(bowl, 0, 1.65)
  const spark = m.ball(bowl, new MeshBasicMaterial({ color: '#fff9ae' }), [0, 0, 0], [0.145, 0.145, 0.145])
  const trail = Array.from({ length: 14 }, (_, i) =>
    m.ball(bowl, i % 2 ? '#ff8f22' : '#fff248', [0, 0, 0], [1, 1, 1], true))
  // Layer warm silhouettes so the flames remain clear over a bright sky.
  const highlight = new Color('#fffbd1')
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
    m.batch(layer)!.material = gold
    return { layer, gold, base: gold.color.clone() }
  })
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, bowl.position.x)
    bowl.visible = visible
    if (!visible && game.time > 0)
      return
    const pass = (game.x - stations.torch) / 1.43
    const pulse = game.pulse('torch', 1.1)
    const flare = pulse * smooth((1 - pulse) * 8)
    const lit = Math.max(smooth((pass - 0.8) / 0.46), smooth(flare * 2))
    const scan = 1 - pulse
    wave.visible = pulse > 0
    wave.position.y = 0.18 + 3.13 * scan
    wave.scale.setScalar(0.42 + 0.94 * scan)
    waveLight.opacity = smooth(scan * 12) * smooth(pulse * 5)
    lights.forEach((light, i) => {
      light.opacity = Math.min(1, 0.74 + 0.09 * Math.sin(t * 3 + i) + flare)
      light.color.set(i ? '#ffe178' : '#5cf2ff').lerp(highlight, flare * 0.62)
      rings[i].rotation.y = (i ? -1 : 1) * (t * 0.86 + Math.PI * 2 * smooth(scan))
    })
    motes.forEach((mote, i) => {
      const f = (t * 0.34 + i / motes.length + smooth(scan)) % 1
      const a = i * 2.4 + f * 4.7
      const r = 0.935 - 0.71 * f ** 3
      mote.position.set(r * Math.sin(a), 0.49 + f * 1.83, r * Math.cos(a))
      mote.scale.setScalar((0.051 + flare * 0.048) * Math.sin(f * Math.PI))
      mote.scale.y *= 1.55
      mote.rotation.y = a
    })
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
    fire.scale.set(lit, lit * (1 + 0.59 * flare), lit)
    flames.forEach(({ layer, gold, base }, i) => {
      gold.color.copy(base).lerp(highlight, 0.46 * flare)
      layer.scale.y = 1 + 0.147 * Math.sin(t * 6.2 + i * 1.3) + 0.11 * flare * Math.sin(t * 23 + i)
      layer.rotation.z = Math.cos(t * 5.6 + i) * 0.144 + 0.19 * flare * Math.sin(t * 18 - i)
    })
  }
}

function print(m: Models, root: Group, art: Art) {
  const frame = group(root, stations.yearbook + 2.0, 2.44, -0.8)
  const border = new MeshLambertMaterial({ color: '#fff8e6', transparent: true })
  const photo = new MeshBasicMaterial({ map: art.photo, transparent: true })
  const tape = new MeshLambertMaterial({ color: '#f6d289', transparent: true })
  m.box(frame, border, [0, -0.106, 0], [2.938, 2.177, 0.048])
  const image = m.mesh(frame, new PlaneGeometry(2.73, 1.82), photo, [0, 0, 0.029])
  image.castShadow = false
  image.renderOrder = 1
  const strip = m.box(frame, tape, [0, 0.993, 0.049], [0.879, 0.223, 0.01])
  strip.rotation.z = -0.077
  strip.renderOrder = 2
  frame.rotation.z = 0.072
  return (game: Journey) => {
    const fade = 1 - smooth((game.turn - 0.35) / 0.25)
    frame.visible = fade > 0 && inTrailRange(game.x, frame.position.x)
    if (!frame.visible)
      return
    border.opacity = photo.opacity = tape.opacity = fade
  }
}

export function makeKeepsakes(m: Models, root: Group, art: Art) {
  const steer = joystick(m, root)
  const light = torch(m, root)
  const badge = anniversary(m, root)
  const photograph = print(m, root, art)
  return (game: Journey, t: number) => {
    photograph(game)
    steer(game, t)
    light(game, t)
    badge(game, t)
  }
}
