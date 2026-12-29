import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { ExtrudeGeometry, Shape } from 'three'
import { smooth, stations } from '../game/level'
import { group } from './models'

function cottage(m: Models, scene: Group) {
  const barn = group(scene, stations.kitchen + 0.77, 0.24, -1.87)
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
  for (const k of [-1, 1]) {
    m.ball(barn, '#fff6db', [k * 0.115, 1.671, 0.038], [0.147, 0.217, 0.071]).rotation.z = -k * 0.67
    m.ball(barn, '#9e4b2e', [k * 0.73, 0.13, 0.219], [0.36, 0.25, 0.23])
  }
  m.batch(barn)
  return barn
}

function chick(m: Models, parent: Group) {
  const bird = group(parent)
  const face = group(bird, 0, 0.713)
  const gold = '#ffcc45'
  const beak = '#f48418'
  const wings = [-1, 1].map((k) => {
    m.ball(face, '#522a26', [k * 0.162, 0.018, 0.312], [0.043, 0.057, 0.037])
    m.ball(face, '#ffffff', [k * 0.155, 0.04, 0.346], [0.014, 0.016, 0.01])
    m.ball(face, '#ff9261', [k * 0.237, -0.066, 0.26], [0.064, 0.036, 0.046])
    m.ball(face, '#ff9638', [k * 0.063, 0.361, 0], [0.065, 0.145 - k * 0.028, 0.077]).rotation.z = -k * 0.4
    m.ball(bird, beak, [k * 0.139, 0.047, 0.061], [0.109, 0.047, 0.139])
    const wing = group(bird, 0.26 * k, 0.411, 0.087)
    m.ball(wing, gold, [0, -0.129, 0], [0.115, 0.216, 0.134])
    return wing
  })
  m.ball(bird, '#ffe180', [0, 0.356, 0], [0.345, 0.304, 0.301])
  m.ball(bird, '#fffae5', [0, 0.3, 0.142], [0.262, 0.223, 0.181])
  m.ball(face, gold, [0, 0, 0], [0.404, 0.35, 0.354])
  m.ball(face, beak, [0, -0.051, 0.356], [0.08, 0.044, 0.066])
  m.batch(face)
  m.batch(bird)
  return { bird, face, wings }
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
    const f = smooth((game.furthest - stations.diary) / 1.12)
    // The hinge swings the front cover from the right page to the left.
    cover.position.z = 0.21
    cover.rotation.y = -0.11 - f * (Math.PI - 0.36)
    portrait.bird.visible = f > 0.45
    book.rotation.z = 0.058 * Math.sin(t * 2.3)
    book.position.y = 2.13 + 0.079 * Math.cos(t * 2.3)
    book.position.x = stations.diary + 2.08 + f * 1.106
    portrait.face.rotation.z = 0.18 * Math.cos(t * 3.5)
  }
}

export function makeManor(m: Models, scene: Group) {
  const barn = cottage(m, scene)
  const { bird, face, wings } = chick(m, scene)
  const turnPage = diary(m, scene)
  const plate = group(scene, stations.kitchen - 0.23, 0.336, -0.29)
  m.ball(plate, '#a6defb', [0, 0, 0], [0.43, 0.094, 0.29])
  for (let i = 0; i < 8; i++)
    m.ball(plate, i % 2 ? '#ff4231' : '#fed049', [0.243 * Math.cos(i * 2.4), 0.112, 0.128 * Math.sin(i * 2.4)], [0.105, 0.109, 0.092], true)
  m.batch(plate)
  return (game: Journey, t: number) => {
    const built = smooth((game.furthest - stations.manor + 1.86) / 2.93)
    const serving = smooth((game.furthest - stations.manor - 0.04) / 1.35)
    const read = smooth((game.furthest - stations.diary) / 1.7)
    const hop = Math.abs(Math.sin(4.8 * t))
    barn.scale.setScalar(built)
    plate.scale.setScalar(serving)
    plate.position.y = 0.336 + 0.75 * Math.sin(serving * Math.PI)
    bird.position.set(stations.kitchen + 0.49 + read * 1.23, 0.24 + hop * (0.056 + 0.21 * serving), -0.4)
    bird.rotation.y = -0.46 + 0.97 * read
    face.rotation.z = Math.cos(t * 2.27) * 0.18
    for (const [i, wing] of wings.entries())
      wing.rotation.z = (i * 2 - 1) * (0.31 + serving * hop * 1.39)
    turnPage(game, t)
  }
}
