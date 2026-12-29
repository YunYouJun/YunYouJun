import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { ExtrudeGeometry, Shape } from 'three'
import { smooth, stations } from '../game/level'
import { group } from './models'

function cottage(m: Models, scene: Group) {
  const barn = group(scene, stations.kitchen + 1.19, 0.24, -1.87)
  const gable = new Shape()
  gable.moveTo(-1.18, 0)
  gable.lineTo(1.18, 0)
  gable.lineTo(1.18, 1.34)
  gable.lineTo(0, 2.25)
  gable.lineTo(-1.18, 1.34)
  gable.closePath()
  m.mesh(barn, new ExtrudeGeometry(gable, { depth: 1.16, bevelEnabled: false }), '#ffda86', [0, 0, -1.16])
  for (const k of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const x = k * (0.18 + 0.277 * row)
      m.box(barn, row % 2 ? '#f25d36' : '#d84030', [x, 2.41 - 0.76 * Math.abs(x), -0.52], [0.47, 0.167, 1.75], 0.046).rotation.z = -k * 0.65
    }
    m.box(barn, '#fff0c9', [k * 1.11, 0.679, 0.021], [0.14, 1.36, 0.1])
    m.box(barn, '#844634', [k * 0.789, 0.841, 0.04], [0.38, 0.51, 0.061], 0.03)
    m.box(barn, '#9ce5ee', [k * 0.789, 0.841, 0.07], [0.32, 0.45, 0.06])
    m.box(barn, '#fff3dc', [k * 0.789, 0.841, 0.1], [0.4, 0.049, 0.06])
    m.box(barn, '#fff3dc', [k * 0.789, 0.841, 0.1], [0.052, 0.51, 0.06])
  }
  m.box(barn, '#fa9356', [0, 0.46, 0.026], [0.962, 1.438, 0.067], 0.03)
  m.box(barn, '#724339', [0, 0.45, 0.064], [0.793, 1.21, 0.067], 0.03)
  m.ball(barn, '#b44425', [0, 1.671, 0.044], [0.318, 0.355, 0.074])
  m.ball(barn, '#fff6df', [0, 1.671, 0.098], [0.289, 0.326, 0.065])
  m.box(barn, '#ae4e36', [0.755, 1.919, -0.63], [0.277, 0.96, 0.314], 0.031)
  m.box(barn, '#fff2ca', [0.755, 2.374, -0.63], [0.368, 0.128, 0.411], 0.029)
  for (const k of [-1, 1]) {
    m.box(barn, '#a95125', [k * 0.798, 0.55, 0.102], [0.46, 0.077, 0.152], 0.019)
    m.ball(barn, '#ff4750', [k * 0.073, 1.671, 0.164], [0.098, 0.163, 0.044]).rotation.z = -k * 0.67
    for (let i = 0; i < 4; i++) {
      const x = 0.58 + i * 0.139
      m.ball(barn, '#6eae37', [k * x, 0.295, 0.154], [0.096, 0.121, 0.115], true)
      m.ball(barn, i % 2 ? '#ffd13a' : '#fff7dc', [k * x, 0.37 - Math.sin(i * 4) * 0.034, 0.206], [0.056, 0.057, 0.052])
    }
    m.ball(barn, '#9e4b2e', [k * 0.73, 0.13, 0.219], [0.36, 0.25, 0.23])
  }
  m.batch(barn)
  return barn
}

function chick(m: Models, parent: Group) {
  const bird = group(parent)
  const face = group(bird, 0, 0.735, 0.018)
  const eyes = group(face, 0, 0.003, 0.34)
  const gold = '#ffd253'
  const cream = '#fff6d4'
  const beak = '#ff9524'
  // Keep the little yellow traveller from the original illustration. Its
  // heart clasp and blue bandanna match the other two travelling companions.
  const wings = [-1, 1].map((k) => {
    m.ball(eyes, '#542d32', [k * 0.164, 0, 0], [0.046, 0.066, 0.033])
    m.ball(eyes, '#fffdf7', [k * 0.16 - 0.009, 0.026, 0.029], [0.014, 0.018, 0.007])
    m.ball(face, '#ff9974', [k * 0.254, -0.075, 0.288], [0.062, 0.03, 0.031])
    m.ball(face, '#fffaf1', [k * 0.12, -0.078, 0.155], [0.236, 0.211, 0.211])
    m.ball(bird, beak, [k * 0.142, 0.055, 0.049], [0.115, 0.054, 0.139])
    for (const toe of [-1, 0, 1])
      m.ball(bird, '#ffab35', [k * 0.142 + toe * 0.052, 0.044, 0.139], [0.045, 0.038, 0.092 - Math.abs(toe) * 0.022])
    const wing = group(bird, 0.274 * k, 0.405, 0.09)
    m.ball(wing, gold, [k * 0.031, -0.112, 0], [0.114, 0.192, 0.144])
    for (let i = 0; i < 3; i++)
      m.ball(wing, cream, [0.038 * k, -0.183 - i * 0.018, 0.082 - i * 0.071], [0.081, 0.099, 0.06])
    m.batch(wing)
    return wing
  })
  m.ball(bird, gold, [0, 0.338, -0.014], [0.348, 0.304, 0.328])
  m.ball(bird, cream, [0, 0.303, 0.126], [0.283, 0.229, 0.21])
  for (let i = 0; i < 3; i++)
    m.ball(bird, i === 1 ? cream : gold, [0.09 * (i - 1), 0.392, -0.29], [0.077, 0.093, 0.166]).rotation.x = 0.42
  m.ball(face, gold, [0, 0, 0], [0.414, 0.354, 0.362])
  m.ball(face, '#ff7433', [-0.038, 0.37, -0.014], [0.073, 0.137, 0.077]).rotation.z = 0.51
  m.ball(face, '#ff9944', [0.073, 0.348, 0.001], [0.071, 0.102, 0.062]).rotation.z = -0.62
  m.ball(face, '#eb6220', [0, -0.101, 0.363], [0.071, 0.046, 0.074])
  m.ball(face, beak, [0, -0.067, 0.373], [0.09, 0.038, 0.084])
  m.ball(face, '#ffe378', [-0.017, -0.04, 0.414], [0.035, 0.009, 0.013])
  m.ball(bird, '#2598d8', [0, 0.512, 0.016], [0.343, 0.092, 0.323])
  m.ball(bird, '#54bff5', [0, 0.448, 0.255], [0.189, 0.095, 0.076])
  for (const k of [-1, 1])
    m.ball(bird, '#ff5864', [0.027 * k, 0.439, 0.338], [0.035, 0.064, 0.018]).rotation.z = -k * 0.65
  m.batch(eyes)
  m.batch(face)
  m.batch(bird)
  return { bird, face, eyes, wings }
}

function diary(m: Models, scene: Group) {
  const book = group(scene, stations.diary + 2.35, 2.13, -0.77)
  const cover = group(book)
  for (const panel of [book, cover]) {
    m.box(panel, '#ee8052', [0.536, 0, -0.09], [1.116, 1.43, 0.134], 0.039)
    m.box(panel, '#ffefcd', [0.517, 0, 0], [1.02, 1.3, 0.1], 0.031)
  }
  for (let i = 0; i < 5; i++)
    m.box(book, '#bea479', [0.478, 0.41 - i * 0.147, 0.061], [i % 2 ? 0.53 : 0.75, 0.029, 0.016])
  m.box(book, '#f24746', [0.827, -0.61, 0.074], [0.123, 0.432, 0.018])
  m.box(cover, '#ffe1b6', [0.552, 0.21, 0.067], [0.85, 0.57, 0.036], 0.016)
  for (const k of [-1, 1]) {
    m.ball(cover, '#f88c38', [0.552 + 0.086 * k, 0.216, 0.093], [0.11, 0.166, 0.031]).rotation.z = -k * 0.58
  }
  const portrait = chick(m, cover)
  portrait.bird.position.set(0.558, -0.458, -0.18)
  portrait.bird.rotation.y = Math.PI
  portrait.bird.scale.setScalar(0.821)
  m.batch(book)
  m.batch(cover)
  return (game: Journey, t: number) => {
    const f = smooth((game.x - stations.diary) / 1.12)
    // The hinge swings the front cover from the right page to the left.
    cover.position.z = 0.21
    cover.rotation.y = -0.11 - f * (Math.PI - 0.36)
    portrait.bird.visible = f > 0.45
    book.rotation.z = 0.058 * Math.sin(t * 2.3)
    book.position.y = 2.13 + 0.079 * Math.cos(t * 2.3)
    book.position.x = stations.diary + 2.08 + f * 1.106
    portrait.eyes.scale.y = t % 3.33 > 3.211 ? 0.065 : 1
    portrait.face.rotation.z = 0.18 * Math.cos(t * 3.5)
  }
}

export function makeManor(m: Models, scene: Group) {
  const barn = cottage(m, scene)
  const { bird, face, eyes, wings } = chick(m, scene)
  const turnPage = diary(m, scene)
  const egg = group(scene, stations.kitchen + 1.28, 0.56, -0.38)
  m.ball(egg, '#fffbe6', [0, 0, 0], [0.214, 0.278, 0.19])
  for (const k of [-1, 1])
    m.ball(egg, '#ff4750', [k * 0.039, 0, 0.19], [0.053, 0.091, 0.029]).rotation.z = -k * 0.62
  m.batch(egg)
  const plate = group(scene, stations.kitchen - 0.34, 0.336, -0.29)
  m.ball(plate, '#a6defb', [0, 0, 0], [0.43, 0.094, 0.29])
  const supper = group(plate)
  for (let i = 0; i < 8; i++)
    m.ball(supper, i % 2 ? '#ff4231' : '#fed049', [0.243 * Math.cos(i * 2.4), 0.112, 0.128 * Math.sin(i * 2.4)], [0.105, 0.109, 0.092], true)
  m.batch(supper)
  m.batch(plate)
  return (game: Journey, t: number) => {
    const built = smooth((game.x - stations.manor + 1.86) / 2.93)
    const serving = smooth((game.x - stations.manor - 0.04) / 1.35)
    const bite = smooth((game.x - stations.kitchen + 2.68) / 1.28)
    const peck = Math.sin(Math.PI * bite)
    const fed = smooth((game.x - stations.kitchen + 1.78) / 0.94)
    supper.scale.setScalar(1 - 0.78 * bite)
    supper.position.set(0.42 * peck, 0.54 * peck, 0.38 * peck)
    egg.scale.setScalar(fed)
    egg.position.y = 0.57 + 0.54 * Math.sin(fed * Math.PI) + fed * (0.15 + Math.cos(t * 3.2) * 0.059)
    eyes.scale.y = t % 3.33 > 3.211 ? 0.065 : 1
    const read = smooth((game.x - stations.kitchen + 0.81) / 1.8)
    const hop = Math.abs(Math.sin(4.8 * t))
    barn.scale.setScalar(built)
    plate.scale.setScalar(serving)
    plate.position.y = 0.336 + 0.75 * Math.sin(serving * Math.PI)
    bird.scale.setScalar(1.34)
    bird.position.set(stations.kitchen + 0.53, 0.24 + hop * (0.048 + 0.15 * serving), -0.4)
    bird.rotation.y = -0.46 - 0.48 * peck + 0.97 * read
    face.rotation.x = 0.55 * peck
    face.rotation.z = Math.cos(t * 2.27) * 0.18
    for (const [i, wing] of wings.entries())
      wing.rotation.z = (i * 2 - 1) * (0.27 + serving * hop * 1.2)
    turnPage(game, t)
  }
}
