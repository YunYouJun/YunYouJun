import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { smooth, stations } from '../game/level'
import { group } from './models'
import { emblem } from './workshop'

const blue = '#428eda'
const navy = '#254465'
const page = '#fffae3'
const post = '#985a36'

// A cloud curtain unfurls on the blog. The folded note on the far side
// of the valley hints at the paper plane and the title in the final shot.
function blog(m: Models, scene: Group, art: Art) {
  const cloud = group(scene, stations.theme + 2.74, 0.88, -0.76)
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
  const note = group(scene, stations.landing + 2.81, 0.24, -0.69)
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
    crest.position.y = 1.932 + 0.066 * Math.sin(t * 2)
    crest.scale.setScalar(0.58 + 0.42 * smooth((game.x - stations.theme + 1) / 1.79))
    note.rotation.y = 0.32 - 0.52 * smooth((game.x - stations.landing) / 3.2)
  }
}

function chat(m: Models, scene: Group) {
  const bot = group(scene, stations.mirai + 2.38, 1.143, -0.67)
  m.box(bot, '#dff5ff', [0, 0, 0], [1.35, 0.93, 0.683], 0.265)
  m.box(bot, navy, [0, 0, 0.287], [1.111, 0.736, 0.166], 0.14)
  for (const k of [-1, 1]) {
    m.ball(bot, blue, [k * 0.672, 0, 0], [0.144, 0.243, 0.169])
    m.ball(bot, '#63edff', [k * 0.242, 0.077, 0.388], [0.054, 0.124, 0.026])
    m.beam(bot, '#ffffff', [k * 0.096, -0.083, 0.383], [0, -0.161, 0.383], 0.022)
  }
  m.beam(bot, navy, [0, 0.461, 0], [0, 0.776, 0], 0.025)
  m.ball(bot, '#ffad3f', [0, 0.78, 0], [0.113, 0.113, 0.113])
  m.batch(bot)
  const reply = group(bot, 0.738, 0.924, 0.135)
  m.box(reply, '#68db9a', [0, 0, 0], [0.973, 0.518, 0.143], 0.071)
  m.box(reply, '#68db9a', [-0.238, -0.206, 0], [0.281, 0.281, 0.111], 0.03).rotation.z = 0.78
  for (let i = -1; i <= 1; i++)
    m.ball(reply, '#ffffff', [i * 0.217, 0, 0.08], [0.062, 0.062, 0.026])
  m.batch(reply)
  return (game: Journey, t: number) => {
    const f = smooth((game.x - stations.mirai + 0.56) / 1.06)
    reply.scale.setScalar(f)
    bot.position.y = 1.196 + 0.083 * Math.cos(3.7 * t)
    bot.rotation.y = -0.36 + 0.66 * smooth((game.x - stations.mirai) / 3.99)
  }
}

function driving(m: Models, scene: Group) {
  const chart = group(scene, stations.travel + 2.85, 0.24, -0.99)
  m.box(chart, navy, [0, 1.265, 0], [2.37, 1.446, 0.084], 0.042)
  for (const k of [-1, 1])
    m.box(chart, post, [k * 0.81, 0.258, 0], [0.12, 0.594, 0.143])
  m.batch(chart)
  const bars = [0.42, 0.67, 0.45, 0.75, 1.11].map((h, i) => {
    const column = group(chart, -0.807 + i * 0.41, 0.733, 0.089)
    m.box(column, i === 4 ? '#ffcd54' : '#5cd3f5', [0, h * 0.5, 0], [0.239, h, 0.091])
    return column
  })
  const car = group(scene, 0, 0.24, -0.39)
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
    const d = game.x - stations.travel
    car.position.x = stations.travel + 1.09 + 2.87 * smooth((d + 1.113) / 4.162)
    bars.forEach((column, i) => {
      column.scale.y = 0.16 + 0.84 * smooth((d + 1.52 - i * 0.319) / 1.263)
    })
  }
}

function reunion(m: Models, scene: Group, art: Art) {
  const tree = group(scene, stations.maintain + 2.45, 0.65, -0.941)
  m.beam(tree, post, [0, 0, 0], [0, 1.767, 0], 0.102)
  for (const k of [-1, 1]) {
    m.beam(tree, post, [0, 0.521, 0], [k * 0.861, 1.349, 0], 0.071)
    m.ball(tree, '#9acd4f', [k * 0.799, 1.414, 0], [0.371, 0.426, 0.306], true)
    m.ball(tree, '#68af4d', [k * 0.96, 1.502, 0.14], [0.219, 0.277, 0.178], true)
  }
  m.ball(tree, '#ffffff', [0, 1.891, 0], [0.752, 0.752, 0.136])
  emblem(m, tree, art.ep, 1.89, 0.153, 1.142)
  m.batch(tree)
  const displays = [stations.template, stations.release, stations.fridge].map((x, i) => {
    const sign = group(scene, x + 1.62, 0.24, -0.76)
    m.box(sign, post, [0, 0.784, 0], [0.114, 1.568, 0.108], 0.024)
    const card = group(sign, 0, 1.655, 0.087)
    m.box(card, page, [0, 0, 0], [1.476, 1.589, 0.065], 0.032)
    m.box(card, '#fbd379', [0.044, 0.746, 0.036], [0.489, 0.22, 0.021]).rotation.z = -0.082
    emblem(m, card, [art.novel, art.blog, art.food][i], 0, 0.056, 1.11)
    m.batch(card)
    m.batch(sign)
    return { card, x }
  })
  return (game: Journey, t: number) => {
    tree.scale.setScalar(0.32 + 0.68 * smooth((game.x - stations.maintain + 1.24) / 1.85))
    for (const { card, x } of displays) {
      const f = smooth((game.x - x + 1.06) / 1.11)
      card.rotation.z = 0.08 * Math.sin(t * 1.66 + x)
      card.scale.setScalar(0.483 + 0.517 * f)
    }
  }
}

export function makeMilestones(m: Models, scene: Group, art: Art) {
  const update = [blog(m, scene, art), chat(m, scene), driving(m, scene), reunion(m, scene, art)]
  return (game: Journey, t: number) => {
    for (const animate of update)
      animate(game, t)
  }
}
