import type { Group, Texture } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { Color, ExtrudeGeometry, MathUtils, MeshBasicMaterial, Path, PlaneGeometry, Shape } from 'three'
import { smooth, stations } from '../game/level'
import { inTrailRange } from './cull'
import { group } from './models'

const wood = '#92563a'
const blue = '#398de4'
const ink = '#244462'
const pearl = '#fffcf3'

export function emblem(m: Models, stage: Group, map: Texture, y: number, z: number, size: number, alphaToCoverage = m.quality.alphaToCoverage) {
  const material = new MeshBasicMaterial({ map, alphaTest: 0.36, alphaToCoverage })
  const sign = m.mesh(stage, new PlaneGeometry(size, size), material, [0, y, z])
  sign.castShadow = false
  return sign
}

// A hollow, bevelled E with the two strokes cut into the right face.
export function elementSculpture(m: Models, mount: Group, size: number) {
  const outline = new Shape()
  outline.moveTo(0, 0.5)
  outline.lineTo(0.433, 0.25)
  outline.lineTo(0.433, -0.25)
  outline.lineTo(0, -0.5)
  outline.lineTo(-0.433, -0.25)
  outline.lineTo(-0.433, 0.25)
  outline.closePath()
  const cut = new Path()
  cut.moveTo(-0.34, 0.195)
  cut.lineTo(-0.34, -0.195)
  cut.lineTo(0, -0.39)
  cut.lineTo(0.34, -0.195)
  cut.lineTo(0.34, -0.105)
  cut.lineTo(0, -0.3)
  cut.lineTo(0, -0.2)
  cut.lineTo(0.34, 0)
  cut.lineTo(0.34, 0.105)
  cut.lineTo(0, -0.09)
  cut.lineTo(0, 0.015)
  cut.lineTo(0.29, 0.22)
  cut.lineTo(0, 0.39)
  cut.closePath()
  outline.holes.push(cut)
  const body = new ExtrudeGeometry(outline, { depth: 0.16, bevelThickness: 0.014, bevelSize: 0.009, bevelSegments: 2 })
  m.mesh(mount, body, '#309bff', [0, 0, -0.08])
  m.batch(mount)
  mount.scale.setScalar(size)
}

function browserFrame(m: Models, scene: Group, x: number, y: number) {
  const frame = group(scene, x, y, -0.89)
  for (const k of [-1, 1])
    m.box(frame, wood, [k * 0.86, 0.55, 0], [0.115, 1.1, 0.126], 0.02)
  m.box(frame, ink, [0, 1.545, 0], [2.55, 1.84, 0.163], 0.11)
  m.box(frame, '#84c3fa', [0, 2.303, 0.077], [2.433, 0.194, 0.06], 0.026)
  for (const [i, tint] of ['#ff6847', '#ffdc4f', '#5ce699'].entries())
    m.ball(frame, tint, [i * 0.167 - 1.062, 2.304, 0.117], [0.054, 0.054, 0.019])
  m.box(frame, '#c6eaff', [0.153, 2.304, 0.114], [1.15, 0.082, 0.031], 0.022)
  return frame
}

// The notification emerges from the top-right of the window when the
// player jumps onto the ledge. Walking back slides it back into place.
function notification(m: Models, scene: Group) {
  const frame = browserFrame(m, scene, stations.notification + 1.87, 0.93)
  m.box(frame, pearl, [0, 1.44, 0.082], [2.435, 1.49, 0.046], 0.019)
  const mark = group(frame, 0, 1.55, 0.24)
  elementSculpture(m, mark, 0.87)
  const plus = group(mark)
  plus.name = 'element-plus'
  m.box(plus, '#48baff', [0, 0, 0], [0.24, 0.066, 0.14], 0.018)
  m.box(plus, '#48baff', [0, 0, 0], [0.066, 0.24, 0.15], 0.018)
  m.batch(plus)
  const toastStart = stations.notification - 0.34
  const flyStart = stations.element + 1.5
  let arrivedAt: number | undefined
  mark.rotation.set(0.14, -0.24, 0)
  m.box(frame, blue, [0, 0.904, 0.111], [0.719, 0.161, 0.043], 0.035)
  m.batch(frame)
  const toast = group(frame)
  m.box(toast, blue, [0, 0, 0], [1.663, 0.656, 0.119], 0.087)
  m.box(toast, pearl, [0, 0, 0.064], [1.605, 0.593, 0.063], 0.064)
  m.ball(toast, '#55c652', [-0.524, 0, 0.101], [0.189, 0.189, 0.049])
  m.beam(toast, pearl, [-0.62, 0.009, 0.149], [-0.542, -0.06, 0.151], 0.023)
  m.beam(toast, pearl, [-0.542, -0.06, 0.151], [-0.428, 0.065, 0.149], 0.023)
  m.box(toast, ink, [0.082, 0.061, 0.108], [0.72, 0.066, 0.032])
  m.box(toast, '#a6bed6', [0.168, -0.086, 0.108], [0.892, 0.043, 0.032])
  m.batch(toast)
  return (game: Journey) => {
    if (game.x < stations.element || game.time < (arrivedAt ?? 0))
      arrivedAt = undefined
    else if (game.x >= stations.element + 0.25)
      arrivedAt ??= game.time

    const visible = inTrailRange(game.x, frame.position.x)
    frame.visible = visible
    if (!visible && game.time > 0)
      return
    // Animate during the autoplay stop, but land before the toast even on a fast jump.
    const elapsed = game.time - (arrivedAt ?? game.time)
    const travel = (game.x - flyStart) / (toastStart - flyStart)
    const progress = Math.max((elapsed - 0.18) / 0.68, travel)
    const fly = smooth(progress / 0.76)
    const bounce = Math.sin(Math.PI * smooth((progress - 0.6) / 0.4))
    plus.visible = progress > 0
    plus.position.set(0.42 + 0.68 * (1 - fly), 0.48 + 0.24 * Math.sin(Math.PI * fly), 0.18 * (1 - fly))
    plus.rotation.z = (fly - 1) * Math.PI / 2
    plus.scale.setScalar(smooth(progress / 0.44) + 0.3 * bounce)

    const f = smooth((game.x - toastStart) / 1.02)
    toast.visible = f > 0
    toast.scale.setScalar(f * (1 + 0.16 * Math.sin(f * Math.PI)))
    toast.position.set(1.62 - f * 0.399, 1.75 + f * 0.54, 0.26)
  }
}

function themeSwitch(m: Models, scene: Group) {
  const frame = browserFrame(m, scene, stations.toggle + 1.72, 0.88)
  const day = new Color('#f5faff')
  const night = new Color('#17274c')
  const screen = new MeshBasicMaterial()
  const thumb = group(frame, -0.44, 1.72, 0.215)
  const stars = group(frame)
  m.box(frame, blue, [0, 1.68, 0.129], [1.336, 0.515, 0.076], 0.074)
  for (let i = 0; i < 3; i++)
    m.box(frame, i % 2 ? '#8cbaf4' : '#649fe3', [i === 1 ? -0.203 : 0, 1.232 - i * 0.172, 0.153], [i === 1 ? 1.549 : 1.954, 0.067, 0.035])
  for (const k of [-1, 1]) {
    for (const y of [1.57, 1.956]) {
      const x = k * (y < 1.6 ? 1.01 : 0.817)
      m.box(stars, '#ffe16e', [x, y, 0.163], [0.041, 0.217, 0.034])
      m.box(stars, '#ffe16e', [x, y, 0.163], [0.152, 0.046, 0.035])
    }
  }
  m.ball(thumb, '#fff4bb', [0, 0, 0], [0.216, 0.216, 0.062])
  m.batch(thumb)
  const shadow = m.ball(thumb, blue, [0.069, 0.048, 0.049], [0.169, 0.169, 0.051])
  m.batch(stars)
  m.batch(frame)
  m.box(frame, screen, [0, 1.44, 0.082], [2.435, 1.49, 0.046])
  let level = 0
  return (game: Journey) => {
    const visible = inTrailRange(game.x, frame.position.x)
    frame.visible = visible
    if (!visible && game.time > 0)
      return
    const target = Number(game.nightMode)
    level = game.time === 0 ? target : MathUtils.lerp(level, target, 0.14)
    if (Math.abs(level - target) < 0.004)
      level = target
    screen.color.lerpColors(day, night, level)
    thumb.position.x = 0.84 * (level - 0.5)
    shadow.scale.set(0.169 * level, 0.169 * level, 0.051 * level)
    stars.visible = level > 0.01
    stars.scale.y = level
    stars.position.y = 1.7 * (1 - level)
  }
}

function starters(m: Models, scene: Group) {
  const boards = [0, 1].map((kind) => {
    const board = group(scene, stations.starters + 2.02 + kind * 1.67, 0.24, -0.83)
    m.box(board, wood, [0, 0.75, 0], [0.116, 1.49, 0.14], 0.032)
    m.box(board, kind ? '#067d69' : '#7650c4', [0, 1.46, 0], [1.411, 1.352, 0.122], 0.122)
    m.box(board, pearl, [0, 1.46, 0.067], [1.315, 1.263, 0.071], 0.076)
    if (kind) {
      // Two peaks for Nuxt.
      for (const a of [-0.17, 0.135]) {
        const tint = a < 0 ? '#05be83' : '#008e76'
        for (const k of [-1, 1])
          m.beam(board, tint, [a, a < 0 ? 1.856 : 1.701, 0.155], [a + k * 0.339, 1.201, 0.155], 0.055)
        m.beam(board, tint, [a - 0.339, 1.201, 0.154], [a + 0.339, 1.201, 0.154], 0.052)
      }
    }
    else {
      for (const k of [-1, 1])
        m.beam(board, k < 0 ? '#46b9fb' : '#8b59e7', [0, 1.022, 0.136], [k * 0.445, 1.813, 0.136], 0.114)
      m.beam(board, '#ffbb2d', [0.062, 1.983, 0.214], [-0.109, 1.553, 0.214], 0.091)
      m.beam(board, '#ffbb2d', [-0.109, 1.559, 0.214], [0.107, 1.585, 0.214], 0.069)
      m.beam(board, '#ffbb2d', [0.107, 1.585, 0.214], [-0.044, 1.189, 0.214], 0.069)
    }
    m.batch(board)
    return board
  })
  return (game: Journey) => {
    for (const [i, board] of boards.entries()) {
      const visible = inTrailRange(game.x, board.position.x)
      board.visible = visible
      if (!visible && game.time > 0)
        continue
      const f = smooth((game.x - stations.starters + 1.22 - i * 0.46) / 1.41)
      board.rotation.z = (i ? -1 : 1) * (0.079 + 0.39 * (1 - f))
      board.scale.setScalar(0.41 + f * 0.59)
    }
  }
}

export function makeWorkshop(m: Models, scene: Group) {
  const notify = notification(m, scene)
  const toggle = themeSwitch(m, scene)
  const start = starters(m, scene)
  return (game: Journey) => {
    notify(game)
    toggle(game)
    start(game)
  }
}
