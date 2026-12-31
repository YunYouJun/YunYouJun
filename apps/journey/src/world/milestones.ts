import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { InstancedMesh, LatheGeometry, MeshBasicMaterial, Object3D, OctahedronGeometry, SplineCurve, TorusGeometry, Vector2 } from 'three'
import { aiCouplets, floorAt, gradHollow, propsX, smooth, start, stations } from '../game/level'
import { inTrailRange } from './cull'
import { makeMiniHomes } from './miniHomes'
import { group } from './models'
import { cityMilepost, coupletSet, halo, lettering, panel, starGeometry, windowFrame } from './parts'
import { makeWorkEggs } from './workEggs'
import { emblem } from './workshop'

const blue = '#428eda'
const navy = '#254465'
const page = '#fffae3'
const post = '#985a36'

// A cloud curtain unfurls on the blog. The folded note on the far side
// of the valley hints at the paper plane and the title in the final shot.
function blog(m: Models, scene: Group, art: Art) {
  const cloud = group(scene, stations.theme + 1.08, 0.88, -0.76)
  for (const k of [-1, 1])
    m.beam(cloud, post, [k * 0.936, 0, 0], [k * 0.936, 1.82, 0], 0.067)
  m.box(cloud, navy, [0, 1.105, 0], [2.189, 1.528, 0.159], 0.115)
  m.box(cloud, page, [0, 1.105, 0.069], [2.042, 1.38, 0.115], 0.061)
  m.box(cloud, blue, [0, 1.544, 0.129], [1.936, 0.4, 0.055], 0.029)
  m.ball(cloud, '#9dd7fa', [-0.612, 0.871, 0.154], [0.245, 0.245, 0.063])
  for (let i = 0; i < 3; i++)
    m.box(cloud, i ? '#8bb9e4' : '#4173b4', [0.299, 1.104 - 0.203 * i, 0.149], [1.026, 0.061, 0.042])
  m.batch(cloud)
  const crest = group(cloud, 0, 1.841, 0.122)
  for (let i = -1; i <= 1; i++)
    m.ball(crest, '#d7f3ff', [i * 0.39, i ? -0.069 : 0.038, 0], [0.361, i ? 0.312 : 0.442, 0.156])
  for (const k of [-1, 1])
    m.ball(crest, blue, [k * 0.105, -0.02, 0.157], [0.042, 0.106, 0.036])
  m.batch(crest)
  const note = group(scene, stations.landing + 3.48, 0.24, -0.69)
  for (const k of [-1, 1]) {
    m.beam(note, post, [k * 0.721, 0, -0.158], [k * 0.721, 1.544, -0.158], 0.055)
    m.box(note, '#e0b165', [k * 0.49, 1.29, -0.061], [1.012, 1.442, 0.126], 0.041).rotation.y = k * 0.17
    m.box(note, page, [k * 0.467, 1.292, 0.013], [0.922, 1.32, 0.066], 0.032).rotation.y = k * 0.17
  }
  for (let i = 0; i < 5; i++)
    m.box(note, i ? '#b39272' : '#5787af', [-0.455, 1.677 - 0.172 * i, 0.065], [i % 2 ? 0.545 : 0.673, i ? 0.038 : 0.082, 0.014]).rotation.y = -0.17
  const seal = emblem(m, note, art.paper, 1.29, 0.057, 0.62)
  seal.position.x = 0.455
  seal.rotation.y = 0.17
  m.batch(note)
  return (game: Journey, t: number) => {
    const cloudVis = inTrailRange(game.x, cloud.position.x)
    const noteVis = inTrailRange(game.x, note.position.x)
    cloud.visible = cloudVis
    note.visible = noteVis
    if (cloudVis || game.time === 0) {
      crest.position.y = 1.932 + 0.066 * Math.sin(t * 2)
      crest.scale.setScalar(0.58 + 0.42 * smooth((game.x - stations.theme + 1) / 1.79))
    }
    if (noteVis || game.time === 0)
      note.rotation.y = 0.32 - 0.52 * smooth((game.x - stations.landing) / 3.2)
  }
}

function chat(m: Models, scene: Group) {
  const holder = group(scene)
  const bot = group(holder, stations.mirai + 2.38, 1.143, -0.67)
  // Rounded-pill el-bot-mark head (#3867a4 / #4b86c8) with single centered antenna.
  m.box(bot, '#3867a4', [0, 0, 0], [1.24, 0.90, 0.56], 0.23)
  m.box(bot, '#4b86c8', [0, 0.008, 0.245], [1.10, 0.78, 0.09], 0.19)
  m.beam(bot, '#3867a4', [0, 0.43, 0], [0, 0.68, 0], 0.048)
  m.ball(bot, '#4b86c8', [0, 0.68, 0], [0.048, 0.048, 0.048])
  for (const k of [-1, 1])
    m.box(bot, '#254672', [k * 0.215, 0.035, 0.282], [0.114, 0.322, 0.024], 0.052)
  m.batch(bot)
  const eyes = group(bot, 0, 0.035, 0.298)
  const eyeMat = new MeshBasicMaterial({ color: '#ffffff' })
  for (const k of [-1, 1]) {
    const eye = m.box(eyes, eyeMat, [k * 0.215, 0, 0], [0.092, 0.296, 0.022], 0.042)
    eye.castShadow = false
    eye.userData.keepColor = true
  }
  const reply = group(bot, 0.72, 0.88, 0.135)
  m.box(reply, '#68db9a', [0, 0, 0], [0.973, 0.518, 0.143], 0.071)
  m.box(reply, '#68db9a', [-0.238, -0.206, 0], [0.281, 0.281, 0.111], 0.03).rotation.z = 0.78
  for (let i = -1; i <= 1; i++)
    m.ball(reply, '#ffffff', [i * 0.217, 0, 0.08], [0.062, 0.062, 0.026])
  m.batch(reply)

  // A tiny aviator with brass goggles and a heart-shaped facial mask.
  const penguin = group(holder, stations.mirai + 3.45, 0.24, -0.52)
  const slate = '#1a202c'
  const profile = new SplineCurve([[0, 0.075], [0.23, 0.11], [0.35, 0.26], [0.365, 0.46], [0.322, 0.74], [0.29, 0.935], [0.19, 1.055], [0, 1.1]].map(([r, y]) => new Vector2(r, y)))
  m.mesh(penguin, new LatheGeometry(profile.getPoints(36), 36), slate, [0, 0, 0], [1, 1, 0.87])
  m.ball(penguin, '#ffffff', [0, 0.38, 0.15], [0.289, 0.303, 0.19])
  m.ball(penguin, '#169b9d', [0, 0.966, -0.015], [0.307, 0.195, 0.28])
  m.box(penguin, '#8d5037', [0, 1.04, 0.23], [0.23, 0.045, 0.04], 0.018)
  for (const k of [-1, 1]) {
    m.ball(penguin, '#ff9c1e', [k * 0.158, 0.064, 0.094], [0.147, 0.064, 0.202]).rotation.y = k * 0.28
    m.ball(penguin, '#159b9e', [k * 0.301, 0.852, 0], [0.058, 0.109, 0.096])
    m.ball(penguin, '#ffbf56', [k * 0.12, 1.04, 0.214], [0.112, 0.104, 0.06])
    m.ball(penguin, '#245574', [k * 0.12, 1.04, 0.24], [0.088, 0.081, 0.05])
    m.box(penguin, '#a3f8ff', [k * 0.12 - 0.017, 1.065, 0.287], [0.057, 0.015, 0.01]).rotation.z = 0.61
    m.ball(penguin, '#ffffff', [k * 0.092, 0.807, 0.226], [0.14, 0.149, 0.069]).rotation.z = -k * 0.24
    m.ball(penguin, '#111520', [k * 0.099, 0.826, 0.291], [0.039, 0.063, 0.021])
    m.ball(penguin, '#ffffff', [k * 0.099 - 0.01, 0.848, 0.31], [0.014, 0.014, 0.007])
    m.ball(penguin, '#ffa08a', [k * 0.171, 0.768, 0.28], [0.037, 0.018, 0.012])
  }
  m.ball(penguin, '#eb8210', [0, 0.708, 0.303], [0.09, 0.037, 0.069])
  m.ball(penguin, '#ffaa1d', [0, 0.739, 0.312], [0.124, 0.038, 0.084])
  const scarf = '#e62e3d'
  m.mesh(penguin, new TorusGeometry(0.333, 0.063, 12, 36), scarf, [0, 0.613, 0], [1, 0.91, 1]).rotation.x = Math.PI / 2
  for (const k of [-1, 1]) {
    const tail = group(penguin, 0.172, 0.591, 0.328)
    tail.rotation.z = 0.16 + k * 0.38
    tail.rotation.y = 0.42
    const length = 0.272 - k * 0.046
    m.box(tail, scarf, [0, -length / 2, 0], [0.097, length, 0.061], 0.03)
    m.box(tail, '#ffe1a1', [0, 0.046 - length, 0.03], [0.084, 0.017, 0.01], 0.005)
    m.batch(tail)
  }
  m.ball(penguin, '#ff4852', [0.172, 0.602, 0.334], [0.091, 0.077, 0.065])
  m.batch(penguin)
  const flippers = [-1, 1].map((k) => {
    const wing = group(penguin, k * 0.3, 0.56, 0.02)
    m.ball(wing, slate, [k * 0.069, -0.134, 0], [0.081, 0.218, 0.102]).rotation.z = k * 0.33
    m.batch(wing)
    return { wing, k }
  })

  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stations.mirai + 2.8)
    holder.visible = visible
    if (!visible && game.time > 0)
      return
    const f = smooth((game.x - stations.mirai + 0.56) / 1.06)
    const pulse = game.pulse('bot', 1)
    const bounce = pulse * Math.sin((1 - pulse) * Math.PI * 4)
    const blink = smooth(1 - Math.abs(t % 3.6 - 3.45) / 0.09)
    eyes.scale.y = Math.max(0.12, 1 - 0.88 * blink + 0.14 * Math.abs(bounce))
    reply.scale.setScalar(f * (1 + 0.39 * bounce))
    bot.position.y = 1.196 + 0.083 * Math.cos(3.7 * t) + 0.35 * Math.abs(bounce)
    bot.rotation.y = -0.36 + 0.66 * smooth((game.x - stations.mirai) / 3.99) + 0.29 * bounce
    penguin.position.y = 0.24 + 0.16 * Math.abs(bounce)
    penguin.rotation.z = 0.05 * Math.sin(t * 2.2) + 0.1 * bounce
    flippers.forEach(({ wing, k }) => {
      wing.rotation.z = k * (0.12 + 0.18 * Math.sin(t * 3.1) + (k > 0 ? 1.72 : 0.46) * Math.abs(bounce))
    })
  }
}

function driving(m: Models, scene: Group) {
  const holder = group(scene)
  const chart = group(holder, stations.travel + 2.85, 0.24, -0.99)
  m.box(chart, navy, [0, 1.265, 0], [2.37, 1.446, 0.084], 0.042)
  for (const k of [-1, 1])
    m.box(chart, post, [k * 0.81, 0.258, 0], [0.12, 0.594, 0.143])
  m.batch(chart)
  const bars = [0.42, 0.67, 0.45, 0.75, 1.11].map((h, i) => {
    const column = group(chart, -0.807 + i * 0.41, 0.733, 0.089)
    m.box(column, i === 4 ? '#ffcd54' : '#5cd3f5', [0, h * 0.5, 0], [0.239, h, 0.091])
    return column
  })
  const car = group(holder, 0, 0.24, -0.39)
  m.box(car, '#ffbf42', [0, 0.337, 0], [1.644, 0.38, 0.655], 0.123)
  m.box(car, '#ffdc55', [-0.111, 0.613, 0], [0.926, 0.448, 0.565], 0.106)
  for (const k of [-1, 1]) {
    m.box(car, '#527d9d', [-0.111 + k * 0.199, 0.636, 0.28], [0.318, 0.241, 0.067], 0.031)
    m.ball(car, '#30334d', [k * 0.503, 0.183, 0.276], [0.187, 0.187, 0.113])
    m.ball(car, '#ccddde', [k * 0.503, 0.183, 0.377], [0.091, 0.091, 0.026])
    m.ball(car, k === 1 ? '#fffbcc' : '#d84b31', [k * 0.742, 0.376, 0.243], [0.096, 0.062, 0.071])
  }
  m.batch(car)
  return (game: Journey) => {
    const visible = inTrailRange(game.x, stations.travel + 2.5)
    holder.visible = visible
    if (!visible && game.time > 0)
      return
    const d = game.x - stations.travel
    car.position.x = stations.travel + 1.09 + 2.87 * smooth((d + 1.113) / 4.162)
    bars.forEach((column, i) => {
      column.scale.y = 0.16 + 0.84 * smooth((d + 1.52 - i * 0.319) / 1.263)
    })
  }
}

function hospital(m: Models, scene: Group) {
  const ward = group(scene, propsX.hospital, floorAt(propsX.hospital, 1), -0.82)
  ward.scale.setScalar(0.9)
  const white = '#fffdf8'
  const silver = '#a0b6c9'
  m.box(ward, '#ffe5b9', [0, 1.12, -0.24], [2.08, 2.24, 0.14], 0.065)
  m.box(ward, '#efd3a2', [0, 0.1, -0.15], [2.08, 0.2, 0.12])
  windowFrame(m, ward, {
    position: [-0.18, 1.44, -0.1],
    width: 1.19,
    height: 1.02,
    frame: white,
    glass: '#ffda82',
    sill: '#dba372',
    glow: true,
  })
  m.beam(ward, '#d89e60', [-0.99, 2.08, 0.15], [0.63, 2.08, 0.15], 0.029)
  const curtains = [-1, 1].map((side) => {
    const cloth = group(ward, -0.18 + side * 0.76, 1.49, 0.16)
    for (let i = 0; i < 6; i++) {
      const fold = i % 2
      m.box(cloth, fold ? '#abdffe' : '#78b9ec', [-side * (i + 0.5) * 0.092, 0, fold * 0.04], [0.117, 1.19 - fold * 0.035, 0.084], 0.04)
    }
    m.batch(cloth)
    return cloth
  })

  // Keep the bed below the paper crane and the moving curtains.
  m.box(ward, '#4b7795', [-0.1, 0.34, 0.48], [1.57, 0.12, 0.57], 0.05)
  m.box(ward, white, [-0.1, 0.47, 0.48], [1.52, 0.16, 0.56], 0.07)
  m.box(ward, '#f7ffff', [-0.61, 0.62, 0.48], [0.41, 0.18, 0.49], 0.085).rotation.z = -0.22
  m.box(ward, '#58cfd8', [0.16, 0.59, 0.48], [1.01, 0.24, 0.61], 0.11)
  m.box(ward, '#b4f4ed', [-0.27, 0.61, 0.48], [0.17, 0.24, 0.63], 0.075)
  for (const side of [-1, 1]) {
    const x = -0.1 + side * 0.63
    m.box(ward, silver, [x, 0.23, 0.68], [0.086, 0.22, 0.09])
    m.mesh(ward, new TorusGeometry(0.077, 0.034, 6, 16), navy, [x, 0.11, 0.69])
    m.box(ward, white, [-0.1 + side * 0.79, 0.61, 0.48], [0.083, side < 0 ? 0.69 : 0.52, 0.64], 0.041)
    m.box(ward, white, [0.08 + side * 0.33, 0.57, 0.82], [0.05, 0.46, 0.05], 0.022)
  }
  m.box(ward, white, [0.08, 0.8, 0.82], [0.72, 0.065, 0.06], 0.028)

  m.box(ward, white, [0, 2.32, -0.12], [0.65, 0.59, 0.21], 0.1)
  m.box(ward, '#fa5264', [0, 2.34, 0], [0.41, 0.14, 0.08], 0.025)
  m.box(ward, '#fa5264', [0, 2.34, 0], [0.14, 0.41, 0.09], 0.025)
  m.box(ward, white, [-0.72, 1.32, 0.39], [0.67, 0.47, 0.16], 0.06)
  m.box(ward, '#123750', [-0.72, 1.32, 0.48], [0.58, 0.37, 0.05], 0.024)
  const trace = [[-0.96, 1.3], [-0.84, 1.3], [-0.79, 1.36], [-0.73, 1.21], [-0.67, 1.45], [-0.61, 1.3], [-0.48, 1.3]]
  for (let i = 1; i < trace.length; i++)
    m.beam(ward, '#57ffae', [trace[i - 1][0], trace[i - 1][1], 0.51], [trace[i][0], trace[i][1], 0.51], 0.018)

  m.beam(ward, silver, [0.74, 0, 0.32], [0.74, 1.97, 0.32], 0.027)
  m.beam(ward, silver, [0.52, 1.95, 0.32], [0.89, 1.95, 0.32], 0.023)
  m.beam(ward, silver, [0.51, 0.055, 0.32], [0.96, 0.055, 0.32], 0.038)
  m.box(ward, white, [0.55, 1.72, 0.32], [0.199, 0.404, 0.107], 0.05)
  m.box(ward, '#78d9f6', [0.55, 1.666, 0.37], [0.162, 0.192, 0.025], 0.012)
  m.beam(ward, silver, [0.55, 1.52, 0.32], [0.55, 0.82, 0.32], 0.01)
  m.beam(ward, silver, [0.55, 0.82, 0.32], [0.37, 0.52, 0.32], 0.01)
  m.batch(ward)
  const drop = m.ball(ward, new MeshBasicMaterial({ color: '#c4ffff' }), [0.55, 0, 0.35], [0.036, 0.057, 0.036])
  const light = halo(m, ward, -0.18, 1.44, 1.32, '#ffe49c')
  light.position.z = 0.26

  const crane = group(ward, 0, 0, 0.41)
  m.mesh(crane, panel([[-0.33, 0.22], [0.12, 0.035], [0.035, -0.07]], 0.04), '#459be5', [0, 0, 0])
  m.mesh(crane, panel([[-0.33, 0.22], [-0.19, 0.162], [-0.22, 0.133]], 0.005), '#ffb154', [0, 0, 0.042])
  m.mesh(crane, panel([[0, -0.06], [0.19, 0.27], [0.29, 0.17], [0.19, 0.21], [0.11, 0]], 0.04), white, [0, 0, 0])
  const wing = panel([[-0.14, 0], [-0.18, 0.35], [0.11, 0]], 0.016)
  for (const side of [-1, 1])
    m.mesh(crane, wing, side === 1 ? white : '#63baff', [0, 0, side * 0.034]).rotation.set(side * 0.62, side * 0.34, side * 0.26)
  m.batch(crane)
  crane.scale.setScalar(1.26)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, ward.position.x)
    ward.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('hospital', 1.2)
    const open = smooth((1 - pulse) * 3) * smooth(pulse * 2.5)
    for (const cloth of curtains)
      cloth.scale.x = 1 - open * 0.69
    light.material.opacity = 0.16 + 0.43 * open
    drop.position.y = 1.48 - 0.62 * (t * 0.66 % 1)
    crane.position.set(0.04 + 0.28 * open, 1.28 + 0.96 * open + 0.078 * Math.sin(pulse * Math.PI * 2), 0.49)
    crane.rotation.z = -0.24 * Math.sin(pulse * Math.PI * 2)
  }
}

function fishing(m: Models, scene: Group) {
  const bank = group(scene, propsX.fishing, 0.24, -0.78)
  const bamboo = '#d39b49'
  m.beam(bank, bamboo, [0, 0, 0], [-1.04, 1.42, 0], 0.041)
  m.beam(bank, '#edc06c', [-1.04, 1.42, 0], [-1.94, 1.81, 0], 0.027)
  for (let i = 1; i <= 4; i++)
    m.ball(bank, '#795337', [-0.26 * i, 0.355 * i, 0], [0.059, 0.056, 0.059])
  m.box(bank, post, [0.16, 0.23, 0], [0.068, 0.46, 0.08])
  m.box(bank, '#b7713d', [0.16, 0.53, 0], [0.51, 0.426, 0.097], 0.046)
  for (const side of [-1, 1])
    m.beam(bank, page, [0.16 + side * 0.106, 0.67, 0.06], [0.16, 0.54, 0.06], 0.02)
  for (const y of [0.545, 0.475])
    m.box(bank, page, [0.16, y, 0.06], [0.21, 0.03, 0.02])
  m.box(bank, page, [0.16, 0.473, 0.06], [0.034, 0.16, 0.02])
  m.batch(bank)

  const line = m.box(bank, navy, [-1.94, 0, 0], [0.015, 1, 0.015])
  const coin = group(bank, -1.94, 0)
  m.beam(coin, '#ffaf20', [0, 0, -0.038], [0, 0, 0.038], 0.194)
  for (const side of [-1, 1]) {
    m.mesh(coin, new TorusGeometry(0.148, 0.019, 6, 20), '#fff186', [0, 0, side * 0.04])
    m.mesh(coin, starGeometry(4), '#fff7bb', [0, 0, side * 0.046], [0.106, 0.106, 0.03])
  }
  m.batch(coin)
  const splash = group(bank, -1.94, -1.37)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      m.ball(splash, '#bdfaff', [side * (0.16 + i * 0.15), 0.37 - i * 0.069, 0], [0.04, 0.11, 0.048]).rotation.z = -side * (0.28 + i * 0.37)
  }
  m.batch(splash)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, bank.position.x)
    bank.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('fishing', 1)
    const dip = Math.sin(Math.PI * pulse) ** 2
    coin.position.y = -0.18 + 0.085 * Math.sin(t * 2.5) - 1.13 * dip
    coin.rotation.y = t * 2 + Math.PI * 4 * smooth(1 - pulse)
    line.scale.y = 1.81 - coin.position.y
    line.position.y = 1.81 - line.scale.y / 2
    splash.scale.setScalar(Math.sin(Math.PI * smooth((0.62 - pulse) / 0.42)))
  }
}

function chardust(m: Models, scene: Group) {
  const easel = group(scene, stations.dark - 0.55, 0.24, -0.82)
  for (const side of [-1, 1])
    m.beam(easel, post, [side * 0.36, 0, 0], [side * 0.06, 1.38, -0.16], 0.042)
  m.box(easel, '#dfa465', [0, 0.43, 0.045], [0.93, 0.073, 0.17])
  m.batch(easel)
  easel.scale.x = 0.91
  const frame = group(easel, 0, 0.88, 0.096)
  m.box(frame, '#b7703e', [0, 0, 0], [0.93, 0.78, 0.088], 0.039)
  m.box(frame, page, [0, 0, 0], [0.828, 0.688, 0.103])
  const colors = ['#77d4ef', '#ffcd58', '#ff7877', '#69dfaf']
  const heart = ['0110110', '1111111', '0111110', '0011100', '0001000']
  for (const [row, pixels] of heart.entries()) {
    for (const [col, filled] of [...pixels].entries()) {
      const x = (col - 3) * 0.111
      const y = (2 - row) * 0.121
      const full = filled === '1'
      m.box(frame, colors[full ? 1 + (row + col) % 2 : (row + col) % 3 ? 0 : 3], [x, y, 0.056], [0.104, 0.114, 0.012])
      // Draw the reverse as ASCII art in relief, using '#' and '.' cells.
      if (full) {
        for (const side of [-1, 1]) {
          m.box(frame, '#263140', [x + side * 0.019, y, -0.056], [0.013, 0.087, 0.012])
          m.box(frame, '#263140', [x, y + side * 0.018, -0.056], [0.078, 0.013, 0.012])
        }
      }
      else {
        m.box(frame, '#747881', [x, y, -0.056], [0.024, 0.024, 0.012])
      }
    }
  }
  m.batch(frame)
  let last: number | undefined
  let from = 0
  let target = 0
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, easel.position.x)
    easel.visible = visible
    if (!visible && game.time > 0)
      return
    const poke = game.pokes.get('chardust')
    if (last !== poke) {
      last = poke
      from = frame.rotation.y
      target = poke === undefined ? 0 : target + Math.PI
    }
    const pulse = game.pulse('chardust', 1)
    frame.rotation.y = t ? from + (target - from) * smooth(1 - pulse) : target
    frame.position.z = 0.096 + 0.38 * Math.abs(Math.sin(frame.rotation.y))
  }
}

function scooterBay(m: Models, scene: Group) {
  const bay = group(scene, propsX.scooter, floorAt(propsX.scooter, 1), 0)
  // Painted parking pad on the ground so the 2026.04 stop reads clearly after riding away.
  m.box(bay, '#fff7e8', [0, 0.012, -0.52], [1.72, 0.014, 0.86], 0.006)
  m.box(bay, '#ff8d3d', [0, 0.018, -0.52], [1.56, 0.014, 0.72], 0.005)
  m.box(bay, '#35485b', [0, 0.021, -0.52], [1.44, 0.014, 0.6], 0.004)
  // Slim white-and-orange smart charging pillar beside the parked spot.
  const pillar = group(bay, 0.96, 0, -0.95)
  m.box(pillar, '#2d3948', [0, 0.04, 0], [0.42, 0.08, 0.32], 0.02)
  m.box(pillar, '#f4f7fb', [0, 0.66, 0], [0.28, 1.24, 0.2], 0.045)
  m.box(pillar, '#ff8433', [0, 1.18, 0], [0.3, 0.14, 0.22], 0.035)
  m.box(pillar, '#1c2a3a', [0, 0.92, 0.105], [0.16, 0.24, 0.025], 0.012)
  m.box(pillar, '#485463', [0.14, 0.56, 0], [0.06, 0.18, 0.06], 0.015)
  m.batch(pillar)
  m.batch(bay)
  const stripMat = new MeshBasicMaterial({ color: '#42e8ff' })
  const strip = m.box(pillar, stripMat, [0, 0.92, 0.122], [0.09, 0.16, 0.012])
  const dot = m.ball(pillar, stripMat, [0, 1.32, 0.02], [0.045, 0.045, 0.045])
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, bay.position.x)
    bay.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.8)
    const charging = game.riding ? 0.35 : 0.8 + 0.4 * pulse
    stripMat.color.set('#42e8ff').multiplyScalar(charging)
    strip.scale.y = 0.16 * (0.72 + 0.28 * (game.riding ? 0.5 : pulse))
    dot.scale.setScalar(0.045 * (game.riding ? 0.75 : 0.9 + 0.2 * pulse))
  }
}

function akui(m: Models, scene: Group) {
  const stand = group(scene, propsX.akui, 0, -0.9)
  const slate = '#1c2b3a'
  const cyan = '#2eeaff'
  m.box(stand, slate, [0.08, 0.186, 0], [0.38, 0.372, 0.32])
  m.mesh(stand, panel([[-0.35, 0.63], [-0.18, 0.285], [0.23, 0.285], [0.37, 0.63]], 0.37), '#354b60', [0, 0, -0.185])
  m.box(stand, slate, [0, 0.67, 0], [0.73, 0.096, 0.41])
  m.box(stand, cyan, [0, 0.723, 0], [0.55, 0.022, 0.32])
  m.batch(stand)
  const glow = halo(m, stand, 0, 1.15, 0.71, cyan)
  const light = new MeshBasicMaterial({ color: cyan })
  const prism = m.mesh(stand, new OctahedronGeometry(1), light, [0, 1.14, 0], [0.198, 0.316, 0.198])
  const cage = m.mesh(stand, new OctahedronGeometry(1), new MeshBasicMaterial({ color: '#ddffff', wireframe: true }), [0, 1.14, 0], [0.257, 0.394, 0.257])
  const bars = [-2, -1, 0, 1, 2].map(i => m.box(stand, light, [0.012 + i * 0.087, 0.468, 0.2], [0.049, 0.1, 0.017]))
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stand.position.x)
    stand.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('akui', 1.1)
    const power = Math.sin(pulse * Math.PI)
    glow.material.opacity = 0.25 + power * 0.72
    light.color.set(cyan).multiplyScalar(0.76 + power * 4)
    glow.position.y = prism.position.y = cage.position.y = 1.2 + 0.056 * Math.sin(t * 2) + power * 1.19
    const spin = smooth(1 - pulse) * Math.PI * 2
    prism.rotation.y = t * 0.9 + spin
    cage.rotation.y = -prism.rotation.y
    bars.forEach((bar, i) => {
      bar.scale.y = 0.049 + (0.045 + power * 0.14) * Math.abs(Math.sin(t * 3 + i * 0.91))
      bar.rotation.z = -0.28 + spin
    })
  }
}

function reunion(m: Models, scene: Group, art: Art) {
  // EVA-inspired "死与新生" monolith: Unit-01 purple/green soft-clay slab,
  // rotating hexagonal amber AT-Field rings, vertical black title plaque, and a green sprout.
  const monument = group(scene, stations.maintain + 1.75, 0.65, -0.941)
  const purple = '#59388e'
  const neon = '#7df04b'
  const amber = '#ff8c2a'
  const dark = '#1d2230'
  m.box(monument, dark, [0, 0.12, 0], [1.46, 0.24, 0.88], 0.05)
  m.box(monument, purple, [0, 1.12, -0.05], [0.96, 1.84, 0.42], 0.09)
  // Unit-01 shoulder pylons & neon-green rib bands.
  for (const k of [-1, 1]) {
    m.box(monument, purple, [k * 0.58, 1.56, -0.04], [0.22, 0.96, 0.36], 0.05)
    m.box(monument, neon, [k * 0.58, 1.84, 0.15], [0.1, 0.28, 0.03], 0.01)
    m.box(monument, neon, [k * 0.3, 1.1, 0.165], [0.09, 1.38, 0.03], 0.012)
  }
  m.box(monument, amber, [0, 1.94, 0.165], [0.68, 0.08, 0.04], 0.016)
  // Vertical black plaque with white Mincho-style brushed "死与新生".
  m.box(monument, '#11141c', [0, 1.12, 0.19], [0.46, 1.48, 0.06], 0.018)
  lettering(m)(monument, '死与新生', '#fffdf8', 0, 1.12, 0.226, 0.33, true)
  // Tender green sprout emerging beside the monolith ("新生").
  m.beam(monument, '#6bc94b', [0.76, 0.22, 0.18], [0.78, 0.72, 0.2], 0.036)
  m.ball(monument, '#9af059', [0.64, 0.68, 0.22], [0.16, 0.075, 0.06]).rotation.z = 0.52
  m.ball(monument, '#7be04a', [0.92, 0.65, 0.22], [0.15, 0.07, 0.06]).rotation.z = -0.45
  m.batch(monument)

  // Rotating hexagonal amber AT-Field halo behind the monolith.
  const field = group(monument, 0, 1.32, -0.34)
  const atMat = new MeshBasicMaterial({ color: '#ffaa3b', transparent: true, opacity: 0.72 })
  const innerMat = new MeshBasicMaterial({ color: '#ffe07d', transparent: true, opacity: 0.8 })
  const outerHex = m.mesh(field, new TorusGeometry(1.18, 0.048, 6, 6), atMat, [0, 0, 0])
  const innerHex = m.mesh(field, new TorusGeometry(0.84, 0.034, 6, 6), innerMat, [0, 0, 0.06])
  const coreGlow = halo(m, field, 0, 0, 1.38, '#ff9c38')
  const displays = [stations.template, stations.release, stations.fridge].map((x, i) => {
    const sign = group(scene, x + 0.95, floorAt(x + 0.95, 1), -0.76)
    m.box(sign, post, [0, 0.784, 0], [0.114, 1.568, 0.108], 0.024)
    const card = group(sign, 0, 1.655, 0.087)
    m.box(card, page, [0, 0, 0], [1.476, 1.589, 0.065], 0.032)
    m.box(card, '#fbd379', [0.044, 0.746, 0.036], [0.489, 0.22, 0.021]).rotation.z = -0.082
    emblem(m, card, [art.novel, art.blog, art.food][i], 0, 0.056, 1.11)
    m.batch(card)
    m.batch(sign)
    return { sign, card, x }
  })
  return (game: Journey, t: number) => {
    const monVis = inTrailRange(game.x, monument.position.x)
    monument.visible = monVis
    if (monVis || game.time === 0) {
      const pulse = game.pulse('rebirth', 1.25)
      const wave = Math.sin(pulse * Math.PI)
      const baseScale = 0.42 + 0.58 * smooth((game.x - stations.maintain + 1.24) / 1.85)
      monument.scale.setScalar(baseScale)
      outerHex.rotation.z = t * 0.36 + pulse * Math.PI
      innerHex.rotation.z = -t * 0.54 - pulse * Math.PI * 1.5
      field.scale.setScalar(1 + 0.48 * wave)
      atMat.opacity = 0.52 + 0.42 * wave + (game.nightMode ? 0.18 : 0)
      innerMat.opacity = 0.62 + 0.35 * wave + (game.nightMode ? 0.15 : 0)
      coreGlow.material.opacity = 0.18 + 0.52 * wave + (game.nightMode ? 0.16 : 0)
    }
    for (const { sign, card, x } of displays) {
      const visible = inTrailRange(game.x, sign.position.x)
      sign.visible = visible
      if (!visible && game.time > 0)
        continue
      const f = smooth((game.x - x + 1.06) / 1.11)
      card.rotation.z = 0.08 * Math.sin(t * 1.66 + x)
      card.scale.setScalar(0.483 + 0.517 * f)
    }
  }
}

function festival(m: Models, scene: Group) {
  const stand = group(scene, propsX.couplets, 0.24, -0.88)
  stand.scale.setScalar(1.14)
  const gold = '#ffcf61'
  const timber = '#9e5130'
  for (const k of [-1, 1]) {
    m.box(stand, timber, [k * 0.65, 0.965, 0], [0.271, 1.93, 0.18], 0.023)
    m.box(stand, '#673728', [k * 0.65, 0.062, 0], [0.355, 0.124, 0.395], 0.023)
    m.box(stand, gold, [k * 0.65, 1.745, 0], [0.293, 0.046, 0.202])
  }
  m.box(stand, timber, [0, 1.9, 0], [1.67, 0.31, 0.18], 0.025)
  m.box(stand, '#703828', [0, 2.083, 0], [1.76, 0.082, 0.26], 0.025)
  m.box(stand, gold, [0, 2.134, 0], [1.79, 0.033, 0.267])
  m.beam(stand, gold, [0, 1.78, 0.047], [0, 1.31, 0.047], 0.012)
  const star = starGeometry(4)
  m.mesh(stand, star, gold, [0, 2.318, 0]).scale.setScalar(0.205)
  m.mesh(stand, star, '#ffeb99', [0.178, 2.46, 0]).scale.setScalar(0.078)
  m.batch(stand)
  const change = coupletSet(m, group(stand, 0, 0, 0.108), { interactive: true })
  const sparkMat = new MeshBasicMaterial({ color: aiCouplets[0].spark })
  const sparks = new InstancedMesh(star, sparkMat, 16)
  const spark = new Object3D()
  sparks.frustumCulled = sparks.visible = false
  stand.add(sparks)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stand.position.x)
    stand.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('couplets', 1.1)
    change(game.coupletIndex, pulse, !t)
    sparks.visible = pulse > 0 && t > 0
    if (!sparks.visible)
      return
    sparkMat.color.set(aiCouplets[game.coupletIndex % aiCouplets.length].spark)
    for (let i = 0; i < sparks.count; i++) {
      const a = i * 2.4
      const radius = (1 - pulse ** 3) * (0.76 + i % 4 * 0.17)
      spark.position.set(radius * Math.cos(a), 1 + radius * Math.sin(a) + pulse * (1 - pulse) * 2.1, 0.2)
      spark.rotation.z = a + pulse * Math.PI
      spark.scale.setScalar(0.092 * Math.sin(pulse * Math.PI))
      spark.updateMatrix()
      sparks.setMatrixAt(i, spark.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}

export function makeMilestones(m: Models, scene: Group, art: Art) {
  // Leave space beside the thesis desk and its moving arm.
  const posts = ([
    ['town', start - 2.15],
    ['shanghai', stations.exam - 0.55],
    ['beijing', gradHollow.right + 0.15],
    ['hangzhou', stations.manor + 0.42],
    ['guangzhou', stations.wechat + 0.82],
  ] as const).map(([city, x]) => {
    const z = city === 'town' ? -0.64 : city === 'guangzhou' ? -0.57 : city === 'hangzhou' ? -0.58 : -0.62
    const postGroup = group(scene, x, floorAt(x, 1), z)
    cityMilepost(m, postGroup, city)
    return { postGroup, x }
  })
  const update = [
    blog(m, scene, art),
    fishing(m, scene),
    chat(m, scene),
    driving(m, scene),
    chardust(m, scene),
    festival(m, scene),
    hospital(m, scene),
    scooterBay(m, scene),
    reunion(m, scene, art),
    akui(m, scene),
    makeMiniHomes(m, scene),
    makeWorkEggs(m, scene, art),
  ]
  return (game: Journey, t: number) => {
    for (const { postGroup, x } of posts)
      postGroup.visible = inTrailRange(game.x, x)
    for (const animate of update)
      animate(game, t)
  }
}
