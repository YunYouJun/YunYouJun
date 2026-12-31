import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { QualityProfile } from './quality'
import type { Art } from './textures'
import { CylinderGeometry, TorusGeometry } from 'three'
import { smooth, stations } from '../game/level'
import { inTrailRange } from './cull'
import { makeKeepsakes } from './keepsakes'
import { makeManor } from './manor'
import { makeMilestones } from './milestones'
import { group } from './models'
import { halo, roundedArrow } from './parts'
import { makePrologue } from './prologue'
import { desktopQuality } from './quality'
import { emblem, makeWorkshop } from './workshop'

const wood = '#92563a'
const gold = '#f7b747'

function theatre(m: Models, scene: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const stage = group(scene, stations.adv, 0.24, -0.98)
  for (const k of [-1, 1]) {
    m.box(stage, wood, [k * 1.14, 1.22, 0], [0.12, 2.47, 0.16])
    m.ball(stage, gold, [k * 1.14, 2.66, 0], [0.114, 0.153, 0.114])
    m.box(stage, '#692c69', [1.05 * k, 0.97, 0], [0.35, 1.93, 0.206], 0.084)
    m.ball(stage, '#98467f', [k * 0.91, 1.64, 0.08], [0.263, 0.833, 0.147]).rotation.z = -k * 0.27
    m.box(stage, gold, [1.045 * k, 0.955, 0.077], [0.5, 0.107, 0.242], 0.045)
  }
  m.box(stage, '#412353', [0, 2.34, 0], [2.68, 0.49, 0.259], 0.077)
  for (let i = -5; i <= 5; i++)
    m.ball(stage, '#ffe3a2', [i * 0.223, 2.35, 0.14], [0.059, 0.059, 0.052], true)
  m.box(stage, gold, [0, 2.39, 0.16], [0.94, 0.94, 0.119], 0.071)
  m.batch(stage)
  const crest = emblem(m, stage, art.novel, 2.39, 0.23, 0.86, quality.alphaToCoverage)
  const glow = halo(m, stage, 0, 2.39, 1.35, '#ffe38f')
  glow.position.z = 0.09
  const arrowGeo = roundedArrow({
    left: -0.32,
    neck: 0.05,
    tip: 0.34,
    shaft: 0.062,
    head: 0.175,
    depth: 0.09,
    radius: 0.024,
    bevel: 0.016,
  })
  const choices = [0, 1].map((i) => {
    const arrow = group(stage, 0, 0.69 + i * 0.79, 0.09)
    arrow.rotation.z = i * 0.7
    const colour = i ? '#74cfff' : '#ffda74'
    m.mesh(arrow, arrowGeo, colour, [0, 0, -0.045])
    m.batch(arrow)
    return arrow
  })
  return (game: Journey, time: number) => {
    const visible = inTrailRange(game.x, stage.position.x)
    stage.visible = visible
    if (!visible && game.time > 0)
      return
    const pulse = game.pulse('theatre', 1.2)
    const bounce = pulse * Math.sin((1 - pulse) * Math.PI * 3)
    glow.material.opacity = 0.14 + 0.56 * pulse
    crest.scale.setScalar(1 + 0.16 * bounce)
    choices.forEach((arrow, i) => {
      arrow.visible = !game.choice || game.choice === (i ? 'sky' : 'path')
      arrow.position.x = 0.085 * Math.sin(time * 4)
      arrow.scale.setScalar((game.choice ? 1.5 : 1) + 0.25 * bounce)
    })
  }
}

function notebook(m: Models, scene: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const desk = group(scene, stations.book + 1.22, 0.91, -0.81)
  const spine = group(desk, 0, 0.99)
  const mark = emblem(m, spine, art.blog, 0.041, 0.415, 0.9, quality.alphaToCoverage)
  const paper = [-1, 1].map((k) => {
    const book = group(spine)
    m.box(book, '#6239bc', [0.612 * k, 0, -0.121], [1.242, 1.744, 0.131], 0.04)
    m.box(book, '#fff4d4', [0.577 * k, 0, -0.024], [1.153, 1.627, 0.153], 0.046)
    m.box(book, '#fffbe3', [0.562 * k, 0, 0.047], [1.124, 1.611, 0.035], 0.017)
    for (let j = 0; j < 6; j++)
      m.box(book, j ? '#98a1d6' : '#6553b6', [k * 0.66, 0.55 - j * 0.207, 0.065], [j % 3 ? 0.555 : 0.408, j ? 0.032 : 0.08, 0.012])
    if (k < 0)
      m.box(book, '#eb7350', [-0.788, -0.791, -0.004], [0.167, 0.477, 0.027])
    m.batch(book)
    return book
  })
  const leaf = group(spine)
  m.box(leaf, '#fffbeb', [0.56, 0, 0], [1.12, 1.61, 0.016])
  m.box(leaf, '#a99ade', [0.471, 0.535, 0.012], [0.647, 0.071, 0.014])
  m.batch(leaf)
  const sparkle = Array.from({ length: 8 }, (_, i) =>
    m.ball(desk, i % 2 ? '#ffe179' : '#dbceff', [0, 0, 0], [0.057, 0.105, 0.053], true))
  return (game: Journey, time: number) => {
    const visible = inTrailRange(game.x, desk.position.x)
    desk.visible = visible
    if (!visible && game.time > 0)
      return
    const open = smooth((game.x - stations.book + 6.28) / 2.8)
    const turn = smooth((game.x - stations.page) / 1.55)
    spine.position.y = 1.23 + 0.082 * Math.sin(time * 2.9)
    spine.rotation.z = 0.073 * Math.sin(time * 1.64)
    paper.forEach((page, i) => page.rotation.y = (i ? -1 : 1) * (0.254 + 0.98 * (1 - open)))
    leaf.visible = turn > 0 && turn < 1
    leaf.rotation.y = -0.34 - 2.46 * turn
    mark.scale.setScalar(0.89 * open + 0.15 * Math.sin(turn * Math.PI))
    sparkle.forEach((dot, i) => {
      const a = time * 0.6 + i * 2.4
      dot.position.set(Math.cos(a) * 1.59, 1.119 + 0.96 * Math.sin(a), 0.28)
      dot.scale.set(0.056, 0.115, 0.054).multiplyScalar((0.87 + 0.28 * Math.sin(i + time * 4)) * open)
    })
  }
}

function kitchen(m: Models, scene: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const stall = group(scene, stations.cook, 0.24, -0.83)
  for (const k of [-1, 1]) {
    m.box(stall, wood, [1.178 * k, 1.199, -0.306], [0.1, 2.398, 0.116])
    m.box(stall, wood, [1.082 * k, 0.298, 0.219], [0.14, 0.597, 0.142])
  }
  for (let i = -4; i <= 4; i++) {
    const tint = i % 2 ? '#fff2ce' : '#e56449'
    m.box(stall, tint, [i * 0.35, 2.437, -0.046], [0.35, 0.102, 1.19], 0.013).rotation.x = 0.192
    m.box(stall, tint, [i * 0.35, 2.237, 0.474], [0.353, 0.32, 0.176], 0.085)
  }
  m.box(stall, '#f9d292', [0, 0.596, 0], [2.742, 0.136, 0.86], 0.045)
  m.box(stall, '#4a5059', [0, 0.741, 0.031], [1.118, 0.181, 0.76], 0.055)
  const pan = group(stall, 0, 0.848)
  m.mesh(pan, new CylinderGeometry(0.647, 0.416, 0.435, 28), '#bb4331', [0, 0.217, 0])
  m.mesh(pan, new TorusGeometry(0.639, 0.047, 6, 32), '#ffe9ae', [0, 0.439, 0]).rotation.x = Math.PI / 2
  for (const k of [-1, 1])
    m.box(pan, '#532f27', [k * 0.726, 0.326, 0], [0.32, 0.116, 0.221], 0.045)
  m.batch(pan)
  emblem(m, stall, art.food, 1.985, 0.66, 0.629, quality.alphaToCoverage).position.x = 1.13
  m.batch(stall)
  const meal = group(pan, 0, 0.413)
  const portions = [group(meal), group(meal), group(meal)]
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i) * 0.122
    m.ball(portions[i % portions.length], i % 2 ? '#ffd03e' : '#fa5834', [r * Math.cos(a), 0.157 - 0.185 * r, r * Math.sin(a)], [0.147, 0.123, 0.151], true)
  }
  for (const portion of portions)
    m.batch(portion)
  const steam = [0, 1, 2, 3].map(() => m.ball(stall, '#fff7e9', [0, 0, 0], [0.076, 0.131, 0.08]))
  const tomato = group(stall)
  m.ball(tomato, '#ff4231', [0, 0, 0], [0.322, 0.286, 0.296])
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    m.ball(tomato, '#83be32', [0.132 * Math.sin(a), 0.259, 0.132 * Math.cos(a)], [0.062, 0.028, 0.152]).rotation.y = a
  }
  m.batch(tomato)
  const egg = group(stall)
  m.ball(egg, '#ffedd0', [0, 0, 0], [0.213, 0.285, 0.211])
  m.batch(egg)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stall.position.x)
    stall.visible = visible
    if (!visible && game.time > 0)
      return
    // Cross each ingredient and it arcs into the pan before the player arrives.
    const d = stations.cook - game.x
    for (const [i, item] of [tomato, egg].entries()) {
      const gap = 5.2 - 2.42 * i
      const f = smooth((gap + 0.72 - d) / (gap * 0.68))
      item.visible = f < 1
      item.position.set(-gap * (1 - f), 1.18 + 1.25 * Math.sin(f * Math.PI) + 0.078 * Math.sin(t * 3 + i), 0.88 * (1 - f))
      item.rotation.z = 0.21 * Math.cos(t * 2.16) - 4 * f
    }
    const pulse = game.pulse('cook', 1)
    const beat = (1 - pulse) * Math.PI * 2
    const toss = pulse * Math.sin(beat * 2)
    pan.position.y = 0.848 + 0.09 * Math.abs(toss)
    pan.rotation.z = 0.17 * toss
    const hot = Math.max(smooth((1.29 - d) / 0.86), smooth(pulse * 3))
    meal.scale.setScalar(hot)
    portions.forEach((portion, i) => {
      const lift = pulse * Math.abs(Math.sin(Math.max(0, beat - 0.16 * i)))
      portion.position.y = (0.34 + 0.11 * i) * lift
      portion.rotation.y = (i - 1) * 0.82 * lift
    })
    steam.forEach((dot, i) => {
      const f = (t * 0.73 + 1 - pulse ** 2 + 0.25 * i) % 1
      dot.position.set((0.196 + 0.21 * pulse) * Math.sin(i * 4 + f * 2.59), 1.377 + f * 0.62 + 0.21 * pulse, 0)
      dot.scale.setScalar(hot * Math.sin(Math.PI * f) * (0.111 + 0.091 * pulse))
    })
  }
}

export function makeProjects(m: Models, scene: Group, art: Art, quality: QualityProfile = desktopQuality) {
  const prologue = makePrologue(m, scene)
  const keepsakes = makeKeepsakes(m, scene, art)
  const milestones = makeMilestones(m, scene, art)
  const workshop = makeWorkshop(m, scene, art, quality)
  const manor = makeManor(m, scene)
  const branch = theatre(m, scene, art, quality)
  const write = notebook(m, scene, art, quality)
  const cook = kitchen(m, scene, art, quality)
  const cloud = group(scene, stations.yun + 3.14, 0.25, -0.68)
  for (const k of [-2, -1, 0, 1, 2])
    m.ball(cloud, '#ecfaff', [k * 0.42, 0, 0], [0.5, 0.096 + 0.11 * Math.abs(k), 0.43])
  m.batch(cloud)
  return (game: Journey, time: number) => {
    prologue(game, time)
    keepsakes(game, time)
    milestones(game, time)
    workshop(game)
    manor(game, time)
    branch(game, time)
    write(game, time)
    cook(game, time)
    cloud.visible = inTrailRange(game.x, cloud.position.x)
  }
}
