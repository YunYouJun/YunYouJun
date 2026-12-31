import type { BufferGeometry, Group, MeshPhongMaterialParameters, MeshStandardMaterialParameters, Object3D } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import type { Art } from './textures'
import { CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, LatheGeometry, MathUtils, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three'
import { floorAt, propsX, smooth } from '../game/level'
import { erhuDuration } from '../game/sound'
import { inTrailRange } from './cull'
import { group } from './models'
import { halo, panel, starGeometry } from './parts'
import { elementSculpture } from './workshop'

const jade = '#07c160'
const ivory = '#f5fff8'
const ink = '#283953'
const amber = '#ff9d3b'
const colors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C']
const turn = Math.PI * 2

const cream = '#fff1d6'
const wood = '#bc8057'
const bead = new SphereGeometry(1, 10, 6)

// Apply after batching: Models.batch creates a fresh shadow caster.
function trim<T extends Object3D>(part: T, keepColor = false) {
  part.traverse((child) => {
    child.castShadow = false
    if (keepColor)
      child.userData.keepColor = true
  })
  return part
}

function glass(color: string, opacity: number) {
  return new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
}

function shinyMaterial(params: MeshStandardMaterialParameters, mobile: boolean): MeshStandardMaterial | MeshPhongMaterial {
  if (!mobile)
    return new MeshStandardMaterial(params)
  const roughness = params.roughness ?? 0.5
  const metalness = params.metalness ?? 0
  const phong: MeshPhongMaterialParameters = {
    shininess: Math.round((1 - roughness) * 90 + 15),
    specular: metalness > 0.25 ? '#fff3d6' : '#333b48',
  }
  if (params.color !== undefined)
    phong.color = params.color
  if (params.vertexColors !== undefined)
    phong.vertexColors = params.vertexColors
  if (params.emissive !== undefined)
    phong.emissive = params.emissive
  if (params.emissiveIntensity !== undefined)
    phong.emissiveIntensity = params.emissiveIntensity
  if (params.transparent !== undefined)
    phong.transparent = params.transparent
  if (params.opacity !== undefined)
    phong.opacity = params.opacity
  if (params.depthWrite !== undefined)
    phong.depthWrite = params.depthWrite
  if (params.side !== undefined)
    phong.side = params.side
  return new MeshPhongMaterial(phong)
}

function stand(m: Models, root: Group, color = ink) {
  m.box(root, color, [0, 0.08, 0], [0.83, 0.16, 0.51], 0.075)
  m.box(root, ivory, [0, 0.167, 0], [0.69, 0.066, 0.423], 0.031)
}

function element(m: Models, root: Group) {
  const post = group(root, -0.94, 0, 0.05)
  stand(m, post, colors[0])
  m.box(post, '#acdfff', [0, 0.37, 0], [0.36, 0.36, 0.28], 0.05)
  m.box(post, colors[0], [0, 0.56, 0], [0.59, 0.084, 0.35], 0.04)
  post.scale.setScalar(0.86)
  m.batch(post)
  const badge = group(post, 0, 1.17)
  elementSculpture(m, badge, 0.92)

  stand(m, root, '#9f603a')
  m.box(root, '#cb8d55', [0, 0.35, 0], [0.166, 0.4, 0.15], 0.034)
  m.box(root, ivory, [0, 0.814, 0], [1.05, 0.861, 0.132], 0.059)
  m.box(root, colors[0], [0, 1.14, 0.065], [0.99, 0.142, 0.055], 0.026)
  const buttons = group(root)
  for (let i = 0; i < 3; i++)
    m.ball(buttons, ivory, [-0.397 + i * 0.08, 1.14, 0.097], [0.022, 0.022, 0.012])
  m.batch(buttons)
  trim(buttons)
  const board = group(root)
  const cards = colors.map(color => m.box(board, color, [0, 0, 0.102], [0.416, 0.241, 0.084], 0.035))
  let fixed = false
  let fixedAt = 0
  return (p: number, t: number, game: Journey) => {
    const cheer = Math.sin(Math.PI * p)
    badge.position.y = 1.17 + 0.015 * Math.sin(t * 2.4) + 0.06 * cheer
    badge.rotation.y = -0.27 - 0.42 * cheer
    badge.rotation.z = 0.24 * p * Math.sin(turn * (1 - p))
    if (game.time === 0) {
      fixed = false
    }
    else if (p > 0 && !fixed) {
      fixed = true
      fixedAt = game.time - (1 - p)
    }
    const crooked = fixed ? 1 - smooth((game.time - fixedAt) * 6) : 1
    cards.forEach((card, i) => {
      const tilt = crooked * Math.sin(t * 1.6 + i * 2 + 1)
      card.rotation.z = tilt * 0.17
      card.position.x = (i % 2 ? 1 : -1) * 0.226 + tilt * 0.046
      card.position.y = (i < 2 ? 0.894 : 0.603) + tilt * 0.028
      card.scale.setScalar(1 + 0.07 * p * Math.sin((1 - p) * 14))
    })
  }
}

function newspaper(m: Models, root: Group) {
  const red = '#c9252d'
  const gold = '#ffca54'
  m.box(root, '#9f603a', [0, 0.05, 0], [0.8, 0.1, 0.46], 0.04)
  m.box(root, wood, [0, 0.114, 0], [0.74, 0.04, 0.4], 0.018)
  m.box(root, wood, [0, 0.32, -0.15], [0.12, 0.42, 0.08], 0.022).rotation.x = -0.14
  for (let i = 0; i < 3; i++)
    m.box(root, '#f3e7cf', [0, 0.151 + i * 0.033, 0.112], [0.59, 0.034, 0.184], 0.014).rotation.y = (i - 1) * 0.035
  for (const x of [-0.17, 0.17])
    m.box(root, '#bd9056', [x, 0.184, 0.112], [0.018, 0.11, 0.205], 0.008)

  // Pivot at the fold behind the bundled copies.
  const page = group(root, 0, 0.13, -0.05)
  m.box(page, '#f3e7cf', [0.012, 0.384, -0.02], [0.66, 0.768, 0.028], 0.013)
  m.box(page, '#fffaf0', [0, 0.39, 0], [0.66, 0.78, 0.036], 0.017)
  m.box(page, red, [0, 0.686, 0.022], [0.6, 0.13, 0.014], 0.007)
  m.box(page, red, [0, 0.602, 0.021], [0.6, 0.006, 0.006])

  // 人民日报 in short raised strokes, measured on a small local grid.
  const glyphs = [
    [[4, 9, 3, 4], [3, 4, 0, 0], [4, 6, 8, 0]],
    [[0, 0, 0, 9], [0, 9, 7, 9], [7, 9, 7, 6], [0, 6, 7, 6], [0, 3.5, 8, 3.5], [4, 6, 7, 0], [0, 0, 3, 1]],
    [[1, 0, 1, 9], [7, 0, 7, 9], [1, 9, 7, 9], [1, 4.5, 7, 4.5], [1, 0, 7, 0]],
    [[1, 0, 1, 9], [-0.5, 7, 3, 7], [-0.5, 3, 3, 4], [4, 0, 4, 9], [4, 9, 8, 9], [8, 9, 7, 6], [4, 5, 8, 5], [8, 5, 5, 0], [5, 4, 8, 0]],
  ]
  glyphs.forEach((strokes, i) => {
    const x = -0.246 + i * 0.115
    for (const [a, b, c, d] of strokes)
      m.beam(page, '#ffffff', [x + a * 0.009, 0.646 + b * 0.009, 0.032], [x + c * 0.009, 0.646 + d * 0.009, 0.032], 0.006)
  })
  m.mesh(page, new CylinderGeometry(0.05, 0.05, 0.016, 16), '#96322d', [0.232, 0.686, 0.035]).rotation.x = Math.PI / 2
  m.mesh(page, starGeometry(5), gold, [0.232, 0.686, 0.046]).scale.setScalar(0.043)

  const headline = '#2b394a'
  m.box(page, headline, [-0.045, 0.557, 0.023], [0.51, 0.034, 0.01])
  for (let i = 0; i < 3; i++) {
    const left = -0.3 + i * 0.205
    const top = i ? 0.513 : 0.315
    m.box(page, headline, [left + 0.078, top, 0.022], [0.156, 0.018, 0.008])
    for (let j = 1; j <= (i ? 10 : 4); j++) {
      const width = j % 3 ? 0.18 : 0.123
      m.box(page, '#8494a5', [left + width / 2, top - j * 0.033, 0.021], [width, 0.011, 0.006])
    }
  }

  // Cook cover illustration.
  m.box(page, '#ffe0ad', [-0.21, 0.432, 0.024], [0.18, 0.168, 0.016], 0.008)
  m.ball(page, '#fff1d6', [-0.21, 0.428, 0.033], [0.082, 0.068, 0.01])
  m.ball(page, '#ed4838', [-0.236, 0.439, 0.048], [0.043, 0.042, 0.026])
  m.ball(page, '#ffffff', [-0.183, 0.413, 0.056], [0.046, 0.035, 0.016])
  m.ball(page, '#ffb11c', [-0.182, 0.416, 0.073], [0.022, 0.021, 0.013])
  for (const side of [-1, 1])
    m.ball(page, '#57954c', [-0.236 + side * 0.014, 0.478, 0.063], [0.021, 0.009, 0.008]).rotation.z = side * 0.56
  m.batch(page)
  trim(page)
  const glint = trim(m.mesh(page, starGeometry(4), new MeshBasicMaterial({ color: gold }), [0.28, 0.74, 0.065]), true)
  return (p: number) => {
    const hop = Math.sin(Math.PI * p)
    page.position.y = 0.13 + 0.11 * hop
    page.rotation.x = -0.14 + 0.09 * p * Math.sin(turn * 3 * (1 - p))
    page.rotation.z = 0.06 * hop
    glint.visible = p > 0
    glint.scale.setScalar(0.072 * hop ** 3)
    glint.rotation.z = turn * p
  }
}

function pixi(m: Models, root: Group, art?: Art) {
  stand(m, root)
  m.box(root, '#bf8253', [0, 0.34, 0], [0.18, 0.38, 0.17], 0.035)
  const pink = '#e72264'
  const screen = group(root, 0, 0.756)
  m.box(screen, ink, [0, 0, 0], [1.16, 0.68, 0.176], 0.085)
  m.box(screen, pink, [0, 0, 0.085], [1.084, 0.594, 0.08], 0.04)
  m.batch(screen)
  trim(m.box(screen, new MeshBasicMaterial({ color: '#fffdf9' }), [0, 0, 0.125], [1.028, 0.536, 0.034], 0.017), true)
  if (art?.pixiLogo) {
    const logo = new MeshBasicMaterial({ map: art.pixiLogo, transparent: true, alphaTest: 0.15 })
    trim(m.mesh(screen, new PlaneGeometry(0.96, 0.378), logo, [0, 0, 0.148]), true)
  }
  else {
    trim(m.box(screen, pink, [0, 0, 0.15], [0.76, 0.18, 0.035], 0.017))
  }

  const spark = starGeometry(4)
  const pixels = Array.from({ length: 8 }, (_, i) => {
    const pivot = group(screen, 0, 0, 0.191)
    if (i % 2)
      m.mesh(pivot, spark, '#fff18a', [0, 0, 0]).scale.setScalar(0.066)
    else
      m.box(pivot, i % 4 ? '#62fdf6' : '#ffbf41', [0, 0, 0], [0.076, 0.076, 0.028], 0.013)
    return trim(pivot)
  })
  return (p: number, t: number) => {
    const burst = Math.sin(Math.PI * smooth((1 - p) * 1.6))
    screen.position.y = 0.756 + 0.065 * burst
    screen.rotation.z = 0.12 * p * Math.sin((1 - p) * turn * 2)
    pixels.forEach((pixel, i) => {
      const a = i * turn / 8 + t * 0.64
      pixel.position.x = (0.75 + 0.23 * burst) * Math.cos(a)
      pixel.position.y = (0.48 + 0.18 * burst) * Math.sin(a) + 0.018 * Math.cos(t * 6 + i)
      pixel.rotation.z = a - turn * smooth(p)
    })
  }
}

function spine(m: Models, root: Group) {
  stand(m, root)
  m.beam(root, ink, [0, 0.18, -0.06], [0, 0.792, -0.06], 0.042)
  const bird = group(root, 0, 0.7)
  m.ball(bird, '#53bdec', [0, 0, 0], [0.154, 0.207, 0.106])
  m.ball(bird, ivory, [0, 0.209, 0], [0.169, 0.146, 0.124])
  m.ball(bird, amber, [0, 0.17, 0.116], [0.068, 0.038, 0.061])
  const wings = [-1, 1].map((k) => {
    m.ball(bird, ink, [k * 0.066, 0.239, 0.114], [0.021, 0.029, 0.016])
    m.beam(bird, ivory, [k * 0.052, -0.115, 0], [k * 0.112, -0.292, 0], 0.03)
    m.ball(bird, amber, [k * 0.126, -0.297, 0], [0.079, 0.043, 0.056])
    const arm = group(bird, k * 0.111, 0.022, 0.063)
    const tip = group(arm, k * 0.227, 0, 0.013)
    for (const bone of [arm, tip]) {
      m.mesh(bone, panel([[0, 0], [k * 0.072, 0.059], [k * 0.231, 0], [k * 0.072, -0.059]], 0.046), ivory, [0, 0, 0])
      m.box(bone, amber, [0, 0, 0.041], [0.101, 0.101, 0.072], 0.018).rotation.z = Math.PI / 4
      m.batch(bone)
    }
    return { arm, tip, k }
  })
  m.batch(bird)
  return (p: number, t: number) => {
    const beat = 3 * t + 4 * turn * smooth(1 - p)
    bird.rotation.z = (0.09 + p * 0.39) * Math.sin(beat)
    for (const { arm, tip, k } of wings) {
      arm.rotation.z = k * (0.18 + 0.57 * Math.sin(beat + k))
      tip.rotation.z = k * (0.52 + 0.73 * Math.cos(beat + k))
    }
  }
}

function galacean(m: Models, root: Group) {
  stand(m, root)
  m.box(root, '#514592', [0, 0.227, 0], [0.594, 0.093, 0.392], 0.043)
  const gem = group(root, 0, 0.743)
  m.mesh(gem, new IcosahedronGeometry(0.33), '#3b82f6', [0, 0, 0])
  m.mesh(gem, new IcosahedronGeometry(0.313), '#7c5cff', [0, 0, 0]).rotation.y = 0.7
  m.batch(gem)
  const tilt = group(root, 0, 0.741)
  tilt.rotation.z = 0.45
  const brush = group(tilt)
  const stroke = Array.from({ length: 21 }, (_, i) => new Vector3(0.498 * Math.sin(i * 0.267), i * 0.012 - 0.12, 0.498 * Math.cos(i * 0.267)))
  const ribbon = new TubeGeometry(new CatmullRomCurve3(stroke), 40, 0.08, 8)
  const pos = ribbon.attributes.position
  for (let i = 0; i <= 40; i++) {
    const center = ribbon.parameters.path.getPointAt(i / 40)
    const width = 0.09 + 0.91 * Math.sin(Math.PI * i / 46) ** 2
    for (let j = i * 9; j < i * 9 + 9; j++) {
      const v = new Vector3().fromBufferAttribute(pos, j).sub(center).multiplyScalar(width).add(center)
      pos.setXYZ(j, v.x, v.y, v.z)
    }
  }
  ribbon.computeVertexNormals()
  m.mesh(brush, ribbon, '#24204b', [0, 0, 0])
  const gold = new Color('#ffe178')
  const tip = new MeshBasicMaterial({ color: '#4cffe1' })
  m.ball(brush, tip, stroke[20].toArray(), [0.058, 0.058, 0.058]).userData.keepColor = true
  trim(brush)
  const aura = halo(m, tilt, 0, 0, 0.59, '#765cff')
  aura.userData.keepColor = true
  return (p: number, t: number) => {
    brush.rotation.y = t * 1.62 + turn * 2 * smooth(1 - p)
    gem.rotation.y = -brush.rotation.y
    gem.rotation.x = 0.43 * Math.sin(t)
    gem.position.y = 0.743 + 0.056 * Math.cos(t * 3)
    aura.material.opacity = 0.48 + 0.52 * p
    tip.color.set('#4cffe1').lerp(gold, p)
  }
}

function offerChoice(m: Models, root: Group) {
  const brass = '#f5c15d'
  const white = '#ffffff'
  const pebble = new SphereGeometry(1, 8, 4)
  m.mesh(root, bead, wood, [0, 0.064, 0], [0.334, 0.064, 0.242])
  m.mesh(root, bead, '#91c657', [0, 0.105, 0], [0.327, 0.095, 0.239])
  m.beam(root, '#8b5636', [0, 0.12, 0], [0, 1.414, 0], 0.081)
  m.beam(root, brass, [0, 1.355, 0], [0, 1.398, 0], 0.096)
  m.mesh(root, bead, brass, [0, 1.432, 0], [0.088, 0.075, 0.088])
  for (const k of [-1, 1]) {
    m.mesh(root, pebble, k < 0 ? '#ffad39' : '#ff7946', [0.155 * k, 0.205, 0.07], [0.044, 0.098, 0.027]).rotation.z = -k * 0.71
    m.mesh(root, pebble, '#629e42', [0.113 * k, 0.184, 0.122], [0.036, 0.065, 0.029]).rotation.z = -k * 0.32
  }
  m.mesh(root, bead, brass, [0, 0.92, 0.108], [0.061, 0.061, 0.055])
  m.mesh(root, starGeometry(4), '#914523', [0, 0.92, 0.148], [0.043, 0.043, 0.12]).rotation.z = -0.42

  // Taper the tails so the two boards can rock apart without clipping.
  const outline = new Shape()
  outline.moveTo(-0.375, -0.061)
  outline.quadraticCurveTo(-0.375, -0.096, -0.339, -0.1)
  outline.lineTo(-0.205, -0.137)
  outline.lineTo(0.14, -0.137)
  outline.lineTo(0.14, -0.181)
  outline.quadraticCurveTo(0.14, -0.211, 0.17, -0.187)
  outline.lineTo(0.376, -0.024)
  outline.quadraticCurveTo(0.406, 0, 0.376, 0.024)
  outline.lineTo(0.17, 0.187)
  outline.quadraticCurveTo(0.14, 0.211, 0.14, 0.181)
  outline.lineTo(0.14, 0.137)
  outline.lineTo(-0.205, 0.137)
  outline.lineTo(-0.339, 0.1)
  outline.quadraticCurveTo(-0.375, 0.096, -0.375, 0.061)
  outline.closePath()
  const arrow = new ExtrudeGeometry(outline, { depth: 0.072, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 3 })
  const plaques = ['#1677ff', jade].map((color, i) => {
    const sign = i ? -1 : 1
    const board = group(root, 0, 0.92 + sign * 0.222, 0.085)
    board.rotation.z = sign * 0.16
    m.mesh(board, arrow, color, [0, 0, 0])
    m.mesh(board, pebble, brass, [-0.304, 0, 0.087], [0.025, 0.025, 0.014])
    const body = m.batch(board)!
    const paint = shinyMaterial({ vertexColors: true, roughness: 0.78 }, m.mobile)
    body.material = paint
    const logo = group(board, -0.046, 0, 0.086)
    if (!i) {
      const badge = new Shape()
      badge.moveTo(-0.082, -0.133)
      badge.lineTo(0.082, -0.133)
      badge.quadraticCurveTo(0.133, -0.133, 0.133, -0.082)
      badge.lineTo(0.133, 0.082)
      badge.quadraticCurveTo(0.133, 0.133, 0.082, 0.133)
      badge.lineTo(-0.082, 0.133)
      badge.quadraticCurveTo(-0.133, 0.133, -0.133, 0.082)
      badge.lineTo(-0.133, -0.082)
      badge.quadraticCurveTo(-0.133, -0.133, -0.082, -0.133)
      m.mesh(logo, new ExtrudeGeometry(badge, { depth: 0.009, bevelEnabled: false, curveSegments: 3 }), '#0956cc', [0, 0, -0.002])
      // Raised 支 with a long, sweeping final stroke.
      const cap = new SphereGeometry(0.015, 6, 4)
      const stroke = (points: [number, number][]) => {
        const path = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0.012)))
        m.mesh(logo, new TubeGeometry(path, points.length * 2, 0.015, 5), white, [0, 0, 0])
        for (const end of [0, 1])
          m.mesh(logo, cap, white, path.getPoint(end).toArray())
      }
      stroke([[0, 0.109], [0, 0.003]])
      stroke([[-0.099, 0.062], [0.099, 0.062]])
      stroke([[-0.083, 0.006], [0.066, 0.006], [0.05, -0.029], [-0.013, -0.077], [-0.104, -0.102]])
      stroke([[-0.065, -0.016], [-0.006, -0.065], [0.109, -0.101]])
    }
    else {
      m.mesh(logo, new SphereGeometry(1, 18, 6), white, [0, 0.009, 0], [0.166, 0.123, 0.025])
      m.mesh(logo, panel([[-0.104, -0.063], [-0.119, -0.135], [-0.027, -0.092]], 0.012), white, [0, 0, 0])
      const tick = panel([[-0.095, 0.032], [-0.032, -0.058], [-0.012, -0.058], [0.144, 0.087], [-0.026, -0.001]], 0.009)
      m.mesh(logo, tick, '#00824b', [0, 0, 0.025])
    }
    const mark = m.batch(logo)!
    mark.material = new MeshBasicMaterial({ vertexColors: true })
    trim(mark, true)
    return { board, sign, paint }
  })

  return (p: number, t: number) => {
    const swing = Math.sin(turn * (1 - p)) * Math.sin(Math.PI * p)
    for (const { board, sign, paint } of plaques) {
      const pulse = Math.max(0, sign * swing)
      board.rotation.z = sign * (0.16 + 0.093 * swing) + 0.014 * Math.sin(t * 1.8 + sign * 0.6)
      board.position.y = 0.92 + sign * (0.222 + 0.036 * Math.abs(swing))
      board.scale.setScalar(1 + 0.045 * pulse)
      paint.color.setScalar(1 + 0.85 * pulse)
    }
  }
}

function wechat(m: Models, root: Group) {
  stand(m, root, jade)
  const logo = group(root, 0, 0.777)
  for (const k of [-1, 1]) {
    const front = k > 0
    const x = front ? 0.247 : -0.181
    const y = front ? -0.108 : 0.107
    const z = front ? 0.132 : -0.06
    const r = front ? 0.377 : 0.46
    const color = front ? ivory : jade
    m.ball(logo, color, [x, y, z], [r, r * 0.836, r * 0.385])
    m.mesh(logo, panel([[0.291 * k, -0.626], [0.71 * k, -1.009], [0.614 * k, -0.451]], 0.124), color, [x, y, z - 0.031], [r, r, r])
    for (const side of [-1, 1])
      m.ball(logo, front ? jade : '#025c44', [x + side * r * 0.345, y + r * 0.187, z + r * 0.355], [0.046, 0.046, 0.024])
  }
  m.batch(logo)
  return (p: number, t: number, game: Journey) => {
    const near = smooth(1 - Math.abs(game.x - propsX.wechatLogo) / 1.56)
    logo.position.y = 0.777 + 0.047 * Math.sin(t * 2.8) + 0.154 * Math.max(p, near) * Math.abs(Math.sin(t * 6))
    logo.rotation.z = (0.043 + 0.11 * near) * Math.sin(t * 3.5)
  }
}

function checkout(m: Models, root: Group) {
  stand(m, root, '#a6bad0')
  m.box(root, '#a6bad0', [0, 0.37, -0.056], [0.246, 0.45, 0.19], 0.051)
  const terminal = group(root, 0, 0.681)
  terminal.rotation.x = -0.253
  m.box(terminal, ivory, [0, 0, 0], [0.705, 0.737, 0.162], 0.076)
  m.box(terminal, ink, [0, 0.019, 0.077], [0.613, 0.599, 0.079], 0.039)
  trim(m.box(group(terminal), jade, [0, -0.183, 0.121], [0.352, 0.032, 0.02], 0.01))
  m.batch(terminal)
  const badge = group(terminal, 0, 0.081, 0.164)
  m.ball(badge, jade, [0, 0, 0], [0.213, 0.213, 0.046])
  m.beam(badge, ivory, [-0.116, 0, 0.048], [-0.034, -0.084, 0.048], 0.024)
  m.beam(badge, ivory, [-0.047, -0.084, 0.048], [0.12, 0.088, 0.048], 0.024)
  m.batch(badge)
  trim(badge)
  const coin = group(root)
  m.ball(coin, '#ffb125', [0, 0, 0], [0.126, 0.126, 0.04])
  m.mesh(coin, new TorusGeometry(0.093, 0.013, 6, 20), '#ffed8b', [0, 0, 0.026])
  m.batch(coin)
  trim(coin)
  return (p: number, t: number) => {
    const pop = Math.sin(p * Math.PI)
    badge.scale.setScalar(1 + 0.043 * Math.sin(t * 4) + 0.23 * pop)
    coin.visible = p > 0
    coin.position.set(0.316 * (1 - p), 0.914 + 0.502 * pop, 0.194)
    coin.scale.setScalar(smooth(pop * 4))
    coin.rotation.y = turn * 2 * p
  }
}

function icons(m: Models, root: Group) {
  stand(m, root)
  m.box(root, ink, [0, 0.71, -0.038], [1.081, 1.096, 0.157], 0.074)
  m.box(root, '#fff3da', [0, 0.71, 0.031], [1.038, 1.053, 0.086], 0.042)
  const tiles = ['#fe647b', '#ffac28', '#478af5', '#9968ed', jade, '#ff7254', '#2bb4c9', '#fe8b36', '#7269df'].map((color, i) => {
    const tile = group(root, (i % 3 - 1) * 0.319, 1.03 - Math.floor(i / 3) * 0.319, 0.119)
    m.box(tile, color, [0, 0, 0], [0.291, 0.291, 0.084], 0.041)
    const glyph = (w: number, h: number) => m.box(tile, ivory, [0, 0, 0.051], [w, h, 0.026], 0.012)
    switch (i) {
      case 0:
        for (const k of [-1, 1])
          m.ball(tile, ivory, [k * 0.034, 0, 0.051], [0.054, 0.096, 0.019]).rotation.z = k * -0.654
        break
      case 1:
        m.mesh(tile, starGeometry(5), ivory, [0, 0, 0.042], [0.111, 0.111, 0.111])
        break
      case 2:
        m.ball(tile, ivory, [0, 0, 0.05], [0.066, 0.066, 0.02])
        break
      case 3:
        glyph(0.17, 0.046)
        break
      case 4:
        glyph(0.132, 0.132).rotation.z = Math.PI / 4
        break
      case 5:
      case 8:
        m.mesh(tile, new TorusGeometry(0.073, 0.02, 6, 24, i === 5 ? turn : Math.PI), ivory, [0, i === 5 ? 0 : -0.033, 0.051])
        break
      case 6:
        glyph(0.17, 0.043)
        glyph(0.043, 0.17)
        break
      case 7:
        m.mesh(tile, panel([[-0.092, -0.069], [0, 0.092], [0.092, -0.069]], 0.024), ivory, [0, 0, 0.041])
    }
    m.batch(tile)
    trim(tile)
    return tile
  })
  return (p: number, t: number) => {
    tiles.forEach((tile, i) => {
      const f = smooth((1 - p - 0.07 * i) / 0.42)
      tile.rotation.y = turn * f
      tile.position.z = 0.129 + 0.008 * Math.sin(3 * t - i) + 0.175 * Math.sin(Math.PI * f)
    })
  }
}

function mockery(m: Models, root: Group) {
  stand(m, root)
  m.box(root, '#394964', [0, 0.544, 0], [0.942, 0.759, 0.457], 0.085)
  m.box(root, '#122235', [0, 0.622, 0.224], [0.803, 0.448, 0.059], 0.029)
  m.beam(root, ink, [-0.31, 0.89, -0.04], [-0.406, 1.178, -0.04], 0.022)
  trim(m.ball(group(root), '#34d399', [-0.406, 1.178, -0.04], [0.056, 0.056, 0.056]))
  const display = group(root, 0, 0.622, 0.263)
  const green = new MeshBasicMaterial({ color: '#34d399' })
  for (const k of [-1, 1]) {
    const points = [[0.226, 0.151], [0.151, 0.124], [0.136, 0.039], [0.083, 0], [0.136, -0.039], [0.151, -0.124], [0.226, -0.151]]
    const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(k * (0.311 - x), y, 0)))
    m.mesh(display, new TubeGeometry(curve, 24, 0.024, 8), green, [0, 0, 0]).userData.keepColor = true
  }
  const leds = ['#34d399', '#fbbf24', '#38bdf8'].map((color, i) => {
    const light = new MeshBasicMaterial({ color })
    m.ball(display, light, [(i - 1) * 0.152, -0.31, -0.033], [0.044, 0.044, 0.024]).userData.keepColor = true
    return { light, base: light.color.clone() }
  })
  trim(display)
  const flag = group(root, 0.121, 0.889, 0)
  m.box(flag, ivory, [-0.247, 0.196, 0], [0.032, 0.409, 0.039])
  m.box(flag, '#029c55', [0, 0.311, 0], [0.536, 0.271, 0.078], 0.038)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.153
    if (i === 0) {
      for (const y of [-0.081, 0, 0.081])
        m.box(flag, ivory, [x, 0.311 + y, 0.044], [0.119, 0.031, 0.018])
      for (const k of [-1, 1])
        m.box(flag, ivory, [x + k * 0.044, 0.311 + k * 0.04, 0.044], [0.031, 0.081, 0.018])
    }
    else {
      m.mesh(flag, new TorusGeometry(0.064, 0.018, 6, 18), ivory, [x, 0.311, 0.044], [0.75, 1.21, 1])
    }
  }
  m.batch(flag)
  return (p: number, t: number) => {
    leds.forEach(({ light, base }, i) => {
      light.color.copy(base).multiplyScalar(0.25 + 0.75 * Math.abs(Math.sin(t * 4 + i)))
    })
    flag.visible = p > 0
    flag.scale.y = smooth(p * 4) * smooth((1 - p) * 7)
    flag.rotation.z = 0.103 * Math.sin(16 * t)
  }
}

function kiosk(m: Models, root: Group) {
  stand(m, root, '#749c99')
  m.box(root, '#71899a', [0, 0.623, 0], [0.802, 0.918, 0.174], 0.086)
  m.box(root, '#f7fffb', [0, 0.623, 0.054], [0.749, 0.862, 0.131], 0.065)
  trim(m.box(group(root), jade, [0, 0.919, 0.113], [0.458, 0.114, 0.104], 0.052))

  const progress = new MeshBasicMaterial({ color: amber })
  const done = new Color(jade)
  let tick: Group | undefined
  const rows = [0.74, 0.55, 0.36].map((y, i) => {
    const row = group(root, 0, y, 0.12)
    const width = [0.397, 0.32, 0.364][i]
    m.box(row, i === 2 ? '#557b89' : '#96b6b6', [width / 2 - 0.115, 0, 0], [width, 0.058, 0.055], 0.027)
    const dot = group(row, -0.226, 0, 0.007)
    if (i < 2) {
      m.ball(dot, jade, [0, 0, 0], [0.067, 0.067, 0.026])
      m.beam(dot, ivory, [-0.036, 0, 0.026], [-0.009, -0.028, 0.026], 0.011)
      m.beam(dot, ivory, [-0.017, -0.028, 0.026], [0.036, 0.028, 0.026], 0.011)
      m.batch(dot)
    }
    else {
      m.ball(dot, progress, [0, 0, 0], [0.051, 0.051, 0.026]).userData.keepColor = true
      tick = group(dot)
      m.beam(tick, ivory, [-0.036, 0, 0.026], [-0.009, -0.028, 0.026], 0.011)
      m.beam(tick, ivory, [-0.017, -0.028, 0.026], [0.036, 0.028, 0.026], 0.011)
      m.batch(tick)
      tick.visible = false
    }
    trim(row)
    return { row, dot, y }
  })
  return (p: number, t: number) => {
    rows.forEach(({ row, dot, y }, i) => {
      const wave = Math.sin(Math.PI * smooth((1 - p - i * 0.125) / 0.4))
      row.position.y = y + wave * 0.036
      dot.scale.setScalar(1 + wave * 0.23 + (i === 2 ? 0.1 * Math.sin(t * 3.8) : 0))
      if (i === 2) {
        progress.color.set(amber).lerp(done, wave)
        if (tick) {
          tick.visible = wave > 0.05
          tick.scale.setScalar(wave)
        }
      }
    })
  }
}

export function buildWatermelonPlatter(m: Models, root: Group) {
  m.mesh(root, new CylinderGeometry(0.49, 0.37, 0.09, 24), cream, [0, 0.045, 0], [1, 1, 0.68])
  m.mesh(root, new TorusGeometry(0.48, 0.024, 6, 24), '#ffdaaa', [0, 0.09, 0], [1, 0.68, 1]).rotation.x = Math.PI / 2
  // Nested half-ellipses share a cut edge. Each layer stands slightly proud.
  for (const [i, color] of ['#39956a', '#e4f6b7', '#ff666e'].entries()) {
    const arc: [number, number][] = []
    for (let j = 0; j <= 18; j++) {
      const a = Math.PI * j / 18
      arc.push([(0.44 - i * 0.043) * Math.cos(a), -(0.41 - i * 0.043) * Math.sin(a)])
    }
    const depth = 0.23 + i * 0.012
    m.mesh(root, panel(arc, depth), color, [0, 0.496, -depth / 2])
  }
  const seed = panel([[0, 0.038], [0.018, -0.009], [0.013, -0.024], [0, -0.029], [-0.013, -0.024], [-0.018, -0.009]], 0.012)
  for (const x of [-2, -1, 0, 1, 2])
    m.mesh(root, seed, '#563847', [x * 0.115, 0.3 + x * x * 0.031, 0.126]).rotation.z = x * 0.34
  const ice = group(root)
  const frost = glass('#a3f5ff', 0.64)
  for (const k of [-1, 1]) {
    m.box(ice, frost, [k * 0.27, 0.17, 0.132], [0.15, 0.15, 0.15], 0.032).rotation.set(0.12, k * 0.45, k * 0.16)
    m.box(ice, ivory, [k * 0.262, 0.201, 0.216], [0.042, 0.012, 0.009]).rotation.z = 0.48
  }
  trim(ice)
}

function sponsors(m: Models, root: Group) {
  buildWatermelonPlatter(m, root)
  const heart = panel([[0, -1], [0.88, -0.08], [1, 0.38], [0.79, 0.78], [0.38, 0.85], [0, 0.51], [-0.38, 0.85], [-0.79, 0.78], [-1, 0.38], [-0.88, -0.08]], 0.34)
  const hearts = [-1, 0, 1].map(k => trim(m.mesh(group(root), heart, k ? '#ff89ac' : '#ff477d', [0, 0, 0])))
  return (p: number, t: number) => {
    hearts.forEach((item, i) => {
      const u = smooth((1 - p - i * 0.09) / 0.8)
      item.visible = u > 0 && u < 1
      item.position.set((i - 1) * (0.16 + u * 0.16), 0.51 + u * 0.56, 0.07)
      item.scale.setScalar(0.097 * Math.sin(Math.PI * u) ** 0.5)
      item.rotation.z = 0.23 * Math.sin(t * 6 + i)
    })
  }
}

function augma(m: Models, root: Group) {
  m.box(root, ink, [0, 0.076, 0], [0.74, 0.152, 0.46], 0.073)
  m.box(root, '#526583', [0, 0.29, -0.09], [0.143, 0.43, 0.14], 0.059)
  const cuff = group(root, 0, 0.5)
  cuff.rotation.z = -0.79
  m.mesh(cuff, new TorusGeometry(0.228, 0.058, 8, 26, 4.55), ivory, [0, 0, 0])
  m.mesh(cuff, bead, ivory, [0.228, 0, 0], [0.096, 0.135, 0.085])
  m.mesh(cuff, bead, '#64dae8', [-0.037, -0.225, 0], [0.078, 0.059, 0.059])
  m.batch(cuff)
  const optics = group(cuff)
  m.mesh(optics, new TorusGeometry(0.064, 0.013, 5, 16), '#46dff3', [0.228, 0, 0.076])
  const visor = group(root)
  const lens = glass('#57eaff', 0.42)
  lens.side = DoubleSide
  m.mesh(visor, new CylinderGeometry(0.51, 0.47, 0.17, 18, 1, true, -0.91, 1.82), lens, [0, 0, -0.21])
  m.mesh(visor, new TorusGeometry(0.51, 0.009, 5, 18, 1.82), '#b6ffff', [0, 0.085, -0.21]).rotation.set(Math.PI / 2, 0, Math.PI / 2 - 0.91)
  const reticle = new TorusGeometry(0.047, 0.01, 4, 4)
  const cyan = new MeshBasicMaterial({ color: '#70faff' })
  const dots = Array.from({ length: 3 }, () => m.mesh(visor, reticle, cyan, [0, 0, 0]))
  trim(optics, true)
  trim(visor, true)
  return (p: number, t: number) => {
    visor.position.y = 0.73 + 0.034 * Math.sin(t * 2)
    dots.forEach((dot, i) => {
      const a = t * 1.4 + turn * (i / 3 + smooth(1 - p))
      dot.position.set((0.31 + p * 0.1) * Math.cos(a), (0.115 + p * 0.1) * Math.sin(a), 0.33)
      dot.scale.setScalar(1 + p * 0.45)
      dot.rotation.z = a
    })
  }
}

function nnrm(m: Models, root: Group) {
  m.box(root, '#40617a', [0, 0.226, 0], [0.76, 0.45, 0.44], 0.086)
  const face = group(root, 0, 0.328, 0.144)
  face.rotation.x = -0.57
  m.box(face, cream, [0, 0, 0], [0.79, 0.55, 0.134], 0.066)
  m.box(face, ink, [0, -0.096, 0.067], [0.51, 0.108, 0.049], 0.024)
  const lights = group(face)
  const leds = ['#ef4444', '#f97316', '#22d3ee'].map((color, i) => {
    const x = (i - 1) * 0.215
    m.mesh(face, bead, ink, [x, 0.133, 0.067], [0.081, 0.081, 0.024])
    return m.mesh(lights, bead, new MeshBasicMaterial({ color }), [x, 0.133, 0.083], [0.056, 0.056, 0.027])
  })
  m.batch(face)
  trim(lights, true)
  const lever = group(face, 0, -0.096, 0.089)
  m.beam(lever, shinyMaterial({ color: '#c9d9ef', metalness: 0.38, roughness: 0.32 }, m.mobile), [0, 0, 0], [0, 0.105, 0.226], 0.033)
  m.box(lever, '#f59057', [0, 0.105, 0.226], [0.145, 0.135, 0.135], 0.06)
  let selected = 0
  let previous = 0
  let start = 0
  return (p: number, t: number, game: Journey) => {
    if (!game.time) {
      selected = 0
    }
    else if (p > previous) {
      start = lever.rotation.y
      selected = (selected + 1) % 3
    }
    previous = p
    const angle = (selected - 1) * 0.96
    lever.rotation.y = start + (angle - start) * smooth((1 - p) * 7)
    leds.forEach((led, i) => {
      led.scale.set(0.056, 0.056, 0.027).multiplyScalar(i === selected ? 1.19 + 0.045 * Math.sin(t * 5) : 0.76)
    })
  }
}

function webResume(m: Models, root: Group) {
  m.box(root, ink, [0, 0.077, 0.045], [0.71, 0.154, 0.53], 0.062)
  m.box(root, cream, [0, 0.268, 0], [0.83, 0.368, 0.476], 0.088)
  m.box(root, '#4b6081', [0, 0.446, -0.065], [0.638, 0.046, 0.107], 0.022)
  m.box(root, ink, [0, 0.228, 0.236], [0.596, 0.071, 0.03], 0.014)
  m.box(root, '#667a95', [0, 0.177, 0.298], [0.634, 0.041, 0.201], 0.02)
  trim(m.mesh(group(root), bead, new MeshBasicMaterial({ color: '#24ddbf' }), [0.286, 0.349, 0.234], [0.034, 0.034, 0.015]), true)
  const page = group(root, 0, 0.45, -0.065)
  page.rotation.x = -0.18
  m.box(page, '#fffefa', [0, 0, 0], [0.496, 0.655, 0.022], 0.01)
  m.box(page, '#7ad4df', [-0.139, 0.218, 0.013], [0.132, 0.132, 0.008])
  m.mesh(page, bead, ivory, [-0.139, 0.237, 0.018], [0.033, 0.033, 0.008])
  m.mesh(page, bead, ivory, [-0.139, 0.169, 0.018], [0.052, 0.026, 0.008])
  for (const [i, w] of [0.194, 0.131, 0.385, 0.312, 0.363, 0.226].entries())
    m.box(page, i % 2 ? '#8eacc1' : ink, [(i < 2 ? -0.024 : -0.195) + w / 2, 0.253 - i * 0.073, 0.013], [w, 0.024, 0.009])
  m.batch(page)
  return (p: number, t: number) => {
    const feed = smooth((1 - p) * 4) * smooth(p * 2.2)
    page.position.y = 0.486 + feed * 0.22
    page.rotation.z = feed * 0.083 * Math.sin(t * 21)
  }
}

function saier(m: Models, root: Group) {
  m.box(root, '#435470', [0, 0.05, 0], [0.69, 0.1, 0.49], 0.048)
  m.beam(root, ink, [0, 0.08, -0.198], [0, 0.421, -0.045], 0.068)
  const tablet = group(root, 0, 0.359)
  tablet.rotation.x = -0.48
  m.box(tablet, ink, [0, 0, 0], [0.9, 0.601, 0.108], 0.052)
  m.batch(tablet)
  const canvas = group(tablet, 0, 0, 0.054)
  m.box(canvas, cream, [0, 0, 0], [0.802, 0.505, 0.029], 0.014)
  const paints = ['#ff7498', '#ffc25c', '#65dab0', '#56baff', '#bc8cff']
  paints.forEach((color, i) => {
    const x = i * 0.119 - 0.24
    m.mesh(canvas, bead, color, [x, 0.07 * Math.sin(i * 1.6), 0.016], [0.061, 0.147, 0.013]).rotation.z = -0.61
  })
  m.batch(canvas)
  trim(canvas)
  m.beam(root, '#516989', [-0.31, 0.121, 0.228], [0.299, 0.121, 0.228], 0.024)
  m.beam(root, ivory, [0.23, 0.121, 0.228], [0.267, 0.121, 0.228], 0.026)
  m.mesh(root, new CylinderGeometry(0.003, 0.024, 0.075, 8), amber, [0.336, 0.121, 0.228]).rotation.z = -Math.PI / 2

  const points = Array.from({ length: 17 }, (_, i) => {
    const a = i * 0.433
    return new Vector3(0.39 * Math.sin(a), 0.019 * i, 0.32 * Math.cos(a))
  })
  const path = new CatmullRomCurve3(points)
  const tube = new TubeGeometry(path, 32, 0.051, 6)
  const pos = tube.attributes.position
  const tint = paints.map(color => new Color(color))
  const gradient = []
  for (let i = 0; i <= 32; i++) {
    const u = i / 32
    const center = path.getPointAt(u)
    const k = Math.min(3, Math.floor(u * 4))
    const color = tint[k].clone().lerp(tint[k + 1], u * 4 - k)
    for (let j = i * 7; j < i * 7 + 7; j++) {
      const v = new Vector3().fromBufferAttribute(pos, j).lerp(center, 1 - Math.sin(Math.PI * u))
      pos.setXYZ(j, v.x, v.y, v.z)
      gradient.push(color.r, color.g, color.b)
    }
  }
  tube.setAttribute('color', new Float32BufferAttribute(gradient, 3))
  const swirl = group(root)
  m.mesh(swirl, tube, new MeshBasicMaterial({ vertexColors: true }), [0, 0, 0])
  const sparkle = starGeometry(4)
  const gold = new MeshBasicMaterial({ color: '#ffda63' })
  const stars = [3, 9, 15].map(i => m.mesh(swirl, sparkle, gold, points[i].toArray()))
  trim(swirl, true)
  return (p: number, t: number) => {
    swirl.position.y = 0.695 + 0.027 * Math.sin(t * 2)
    swirl.rotation.y = t * 1.14 + turn * 2 * smooth(1 - p)
    stars.forEach((star, i) => {
      star.rotation.y = -swirl.rotation.y
      star.scale.setScalar(p * (0.089 + 0.043 * Math.cos(t * 19 + i * 2)))
      star.visible = p > 0
    })
  }
}

function frostedGlass(m: Models, color: string, opacity: number, vertexColors = false) {
  return shinyMaterial({
    color,
    vertexColors,
    transparent: true,
    opacity,
    depthWrite: false,
    roughness: 0.18,
    metalness: 0.08,
    emissive: color,
    emissiveIntensity: 0.24,
  }, m.mobile)
}

// Trace both semicircles in the plane so the rim can follow the exact same path.
function capsuleShape(a: Vector2, b: Vector2, radius: number) {
  const normal = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2
  const shape = new Shape()
  shape.absarc(a.x, a.y, radius, normal, normal + Math.PI, false)
  shape.absarc(b.x, b.y, radius, normal + Math.PI, normal + turn, false)
  shape.closePath()
  return shape
}

export function buildYunTodoGlassIcon(m: Models, parent: Group, size = 0.18) {
  const node = group(parent)
  node.name = 'YunTodoGlassIcon'
  node.scale.setScalar(size / 64)
  const segments = m.mobile ? 4 : 8
  const bevelSegments = m.mobile ? 1 : 3

  // Sample the face as well as its boundary. An extruded cap alone only has
  // perimeter vertices, which would lose the mid-blue stop and radial light.
  const face = new PlaneGeometry(2, 2, segments * 2, segments * 2)
  const pos = face.attributes.position
  const edge: Vector2[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const r = Math.max(Math.abs(x), Math.abs(y))
    const scale = r ? 30 * r / (x ** 4 + y ** 4) ** 0.25 : 0
    pos.setXY(i, x * scale, y * scale)
    if (r === 1)
      edge.push(new Vector2(x * scale, y * scale))
  }
  edge.sort((a, b) => a.angle() - b.angle())
  const outline = new Shape(edge)
  const sky = new Color('#33c9ff')
  const blue = new Color('#1c84ff')
  const royal = new Color('#1653ec')
  const glow = new Color('#8aeaff')
  function skyGradient(x: number, y: number, out: Color) {
    const t = (32 - y) / 64
    if (t < 0.48)
      out.copy(sky).lerp(blue, t / 0.48)
    else
      out.copy(blue).lerp(royal, (t - 0.48) / 0.52)
    out.lerp(glow, 0.34 * Math.max(0, 1 - Math.hypot(x, y - 32) / 44))
  }
  const tile = new ExtrudeGeometry(outline, { depth: 5, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments })
  colorGeometryGradient(tile, skyGradient)
  colorGeometryGradient(face, skyGradient)
  const enamel = new MeshBasicMaterial({ vertexColors: true })
  m.mesh(node, tile, enamel, [0, 0, -2.5])
  m.mesh(node, face, enamel, [0, 0, 4.1]).name = 'YunTodoFace'
  // Flip around Y so the shared gradient stays sky-up from either side.
  const backplate = m.mesh(node, face, enamel, [0, 0, -4.1])
  backplate.name = 'YunTodoBackplate'
  backplate.rotation.y = Math.PI
  const shell = new ExtrudeGeometry(outline, { depth: 5, bevelSize: 2, bevelThickness: 2, bevelSegments })
  // Leave the face clear, with most of the sheen along the upper bevel.
  const sheen = frostedGlass(m, '#d6f8ff', 0.36, true)
  colorGeometryGradient(shell, (_x, _y, out) => out.setScalar(1), (x, y) => {
    const bevel = smooth(((x ** 4 + y ** 4) ** 0.25 - 30) / 1.5)
    return 0.09 + (0.5 + y / 64) * (0.08 + 0.82 * bevel)
  })
  m.mesh(node, shell, sheen, [0, 0, -2.5]).renderOrder = 4

  // Keep the check in the SVG's unscaled coordinates, with +Y pointing up.
  const mark = group(node)
  mark.scale.set(0.84, 0.84, 1)
  const start = new Vector2(-18, -0.5)
  const knee = new Vector2(-6, -13.5)
  const end = new Vector2(18, 13.5)
  const radius = 12.5 / 2
  const projection = (x: number, y: number, a: Vector2, b: Vector2) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    return Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
  }
  function distance(x: number, y: number, a: Vector2, b: Vector2) {
    const t = projection(x, y, a, b)
    return Math.hypot(x - a.x - t * (b.x - a.x), y - a.y - t * (b.y - a.y))
  }

  // Sample the union once to avoid doubling the shadow at the joint. The
  // second shadow is clipped to the short stroke and sits above its rim.
  function shadow(joint: boolean) {
    const n = m.mobile ? 12 : 24
    const plane = joint
      ? new PlaneGeometry(23, 21, n, n).translate(-7, -10, 0)
      : new PlaneGeometry(60, 52, n, n).translate(0, -2.2, 0)
    colorGeometryGradient(plane, (_x, _y, out) => out.setScalar(1), (x, y) => {
      if (joint) {
        const mask = smooth(radius + 0.5 - distance(x, y, start, knee))
        return mask * smooth(0.5 + (6.4 - distance(x + 1.3, y + 1.4, knee, end)) / 6.4)
      }
      const d = Math.min(distance(x, y + 2.2, start, knee), distance(x, y + 2.2, knee, end))
      return smooth(0.5 + (radius - d) / 9.6)
    })
    const mat = glass(joint ? '#0a2e94' : '#0a2985', 0.24)
    mat.vertexColors = true
    const mesh = m.mesh(mark, plane, mat, [0, 0, joint ? 7.5 : 4.7])
    mesh.name = joint ? 'YunTodoKneeShadow' : 'YunTodoFloatShadow'
    mesh.renderOrder = joint ? 8 : 5
  }
  shadow(false)
  shadow(true)

  const white = new Color('#ffffff')
  const ice = new Color('#b8e2ff')
  const pearl = new Color('#eaf7ff')
  const frost = new Color('#bfe3ff')
  const crystal = frostedGlass(m, '#ffffff', 1, true)
  crystal.emissive.set('#dbf4ff')
  crystal.emissiveIntensity = 0.56
  const highlight = glass('#ffffff', 1)
  highlight.vertexColors = true
  function stroke(a: Vector2, b: Vector2, front: boolean) {
    const from = front ? new Vector2(20, 16) : new Vector2(-20, 4)
    const to = front ? new Vector2(-8, -16) : new Vector2(-2, -16)
    const rimFrom = front ? new Vector2(16, 18) : new Vector2(-18, 4)
    const rimTo = front ? new Vector2(-8, -17) : new Vector2(-4, -17)
    const z = front ? 8.25 : 5.35
    const body = new ExtrudeGeometry(capsuleShape(a, b, radius - 0.45), {
      depth: 1.35,
      bevelSize: 0.45,
      bevelThickness: 0.45,
      bevelSegments,
      curveSegments: segments,
    })
    colorGeometryGradient(body, (x, y, out) => {
      const t = projection(x, y, from, to)
      if (!front)
        out.copy(white).lerp(ice, t)
      else if (t < 0.55)
        out.copy(white).lerp(pearl, t / 0.55)
      else
        out.copy(pearl).lerp(frost, (t - 0.55) / 0.45)
    }, (x, y) => {
      const t = projection(x, y, from, to)
      if (!front)
        return 0.72 - 0.26 * t
      return t < 0.55 ? 0.92 - 0.14 * t / 0.55 : 0.78 - 0.1 * (t - 0.55) / 0.45
    })
    const capsule = m.mesh(mark, body, crystal, [0, 0, z])
    capsule.name = front ? 'YunTodoFrontCapsule' : 'YunTodoBackCapsule'
    capsule.renderOrder = front ? 9 : 6

    const band = capsuleShape(a, b, radius)
    band.holes.push(capsuleShape(a, b, 10.6 / 2))
    const rim = new ShapeGeometry(band, segments)
    colorGeometryGradient(rim, (_x, _y, out) => out.setScalar(1), (x, y) => {
      const t = projection(x, y, rimFrom, rimTo)
      if (!front)
        return 0.62 - 0.46 * t
      return t < 0.55 ? 0.88 - 0.46 * t / 0.55 : 0.42 - 0.18 * (t - 0.55) / 0.45
    })
    m.mesh(mark, rim, highlight, [0, 0, z + 1.87]).renderOrder = capsule.renderOrder + 1
  }
  stroke(start, knee, false)
  stroke(knee, end, true)
  trim(node, true)
  return {
    node,
    update(pulse: number, t: number, reduced = false, shine = 0) {
      const lift = reduced ? 0 : pulse
      node.rotation.x = -0.09 * lift
      node.rotation.y = 0.13 * lift * Math.sin(t * 3)
      sheen.opacity = 0.36 + lift * 0.32 + shine * 0.46
      enamel.color.setScalar(1 + shine * 0.85)
    },
  }
}

export function buildYunTodoStand(m: Models, root: Group): (p: number, t: number, game?: Journey) => void {
  const sky = '#1c84ff'
  const cyan = '#33c9ff'
  const doneGreen = '#12a451'
  const ringIdle = '#65839f'
  const strikeColor = new MeshBasicMaterial({ color: '#5b82a3' })
  const curveSegments = m.mobile ? 3 : 5
  function pill(width: number, height: number) {
    const half = (width - height) / 2
    return capsuleShape(new Vector2(-half, 0), new Vector2(half, 0), height / 2)
  }

  // Warm Dot. wooden dock, terracotta-wood shell, cream bezel, amber antenna bead.
  m.box(root, wood, [0, 0.06, 0], [0.61, 0.12, 0.38], 0.052)
  m.box(root, '#da9f6e', [0, 0.391, 0], [0.84, 0.64, 0.205], 0.098)
  m.box(root, cream, [0, 0.391, 0.08], [0.796, 0.6, 0.108], 0.053)
  m.beam(root, ink, [0.25, 0.68, 0], [0.273, 0.758, 0], 0.016)
  m.mesh(root, bead, amber, [0.273, 0.758, 0], [0.043, 0.043, 0.043])

  // A raised wood surround leaves the rear panel and its dark seam recessed.
  function rearOutline(radius: number) {
    const shape = new Shape()
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2
      shape.absarc(i === 0 || i === 3 ? 0.271 : -0.271, i < 2 ? 0.166 : -0.166, radius, angle, angle + Math.PI / 2, false)
    }
    shape.closePath()
    return shape
  }
  const surround = rearOutline(0.052)
  surround.holes.push(rearOutline(0.034))
  const frame = new ExtrudeGeometry(surround, {
    depth: 0.009,
    bevelSize: 0.004,
    bevelThickness: 0.005,
    bevelSegments: m.mobile ? 1 : 2,
    curveSegments,
  })
  m.mesh(root, frame, wood, [0, 0.391, -0.115]).userData.ownedGeo = true
  function rearInset(shape: Shape, color: string, x: number, y: number, z: number) {
    const part = m.mesh(root, new ShapeGeometry(shape, curveSegments), color, [x, y, z])
    part.rotation.y = Math.PI
    part.userData.ownedGeo = true
  }
  rearInset(rearOutline(0.036), '#74432e', 0, 0.391, -0.104)
  rearInset(rearOutline(0.024), '#c88b60', 0, 0.391, -0.106)
  for (let i = 0; i < 3; i++)
    rearInset(pill(0.116, 0.012), '#653924', 0, 0.365 + i * 0.026, -0.108)
  m.ball(root, '#985b28', [-0.24, 0.252, -0.106], [0.024, 0.024, 0.009])
  m.ball(root, '#ffbc49', [-0.24, 0.252, -0.112], [0.016, 0.016, 0.009])

  // Bridge the rounded shell corner and bed the tile slightly into the cream step.
  const mount = group(root, -0.36, 0.675)
  m.box(mount, wood, [0, 0, 0.06], [0.192, 0.192, 0.15], 0.046)
  m.box(mount, cream, [0, 0, 0.124], [0.182, 0.182, 0.056], 0.028)
  m.batch(mount)
  mount.name = 'YunTodoCollar'
  const emblem = buildYunTodoGlassIcon(m, root, 0.164)
  emblem.node.position.set(mount.position.x, mount.position.y, 0.159)

  // Keep all of the display glass and moving parts below the batch boundary.
  const display = group(root, 0, 0.391, 0.133)
  // The paper, lens and glint follow the same rounded cutout around the mount.
  function coverEdge(radius: number) {
    const edge = new Shape()
    const quarter = Math.PI / 2
    edge.absarc(0.328, 0.23, radius, 0, quarter, false)
    edge.absarc(-0.22, 0.23, radius, quarter, Math.PI, false)
    edge.absarc(-0.288, 0.216, 0.068 - radius, 0, -quarter, true)
    edge.absarc(-0.328, 0.148, radius, quarter, Math.PI, false)
    edge.absarc(-0.328, -0.23, radius, Math.PI, 3 * quarter, false)
    edge.absarc(0.328, -0.23, radius, 3 * quarter, turn, false)
    edge.closePath()
    return edge
  }
  const paper = new MeshLambertMaterial({ color: '#fff9e9', emissive: '#fff1d6', emissiveIntensity: 0.24 })
  const sheet = new ExtrudeGeometry(coverEdge(0.026), {
    depth: 0.018,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 1,
    curveSegments,
  })
  m.mesh(display, sheet, paper, [0, 0, -0.003])
  const lensBody = new ExtrudeGeometry(coverEdge(0.012), {
    depth: 0.01,
    bevelSize: 0.022,
    bevelThickness: 0.018,
    bevelSegments: m.mobile ? 2 : 4,
    curveSegments,
  })
  // Concentrate reflections in the rolled edge, leaving the flat reading area clear.
  colorGeometryGradient(lensBody, (_x, _y, out) => out.setScalar(1), (_x, y, z) =>
    0.018 + (0.36 + 0.4 * y) * smooth((0.028 - z) / 0.014))
  const cover = m.mesh(display, lensBody, frostedGlass(m, '#d4f2ff', 1, true), [0, 0, 0.033])
  cover.name = 'YunTodoLens'
  cover.renderOrder = 3
  function lens(shape: Shape) {
    return new ExtrudeGeometry(shape, {
      depth: 0.005,
      bevelSize: 0.002,
      bevelThickness: 0.002,
      bevelSegments: m.mobile ? 1 : 2,
      curveSegments,
    })
  }
  const rim = glass('#ffffff', 0.72)
  const lip = coverEdge(0.012)
  lip.holes.push(coverEdge(0.008))
  m.mesh(display, new ShapeGeometry(lip, curveSegments), rim, [0, 0, 0.062]).renderOrder = 4
  const header = lens(pill(0.104, 0.036))
  m.mesh(display, header, frostedGlass(m, sky, 0.95), [-0.165, 0.194, 0.026])
  m.mesh(display, new ShapeGeometry(pill(0.073, 0.005), curveSegments), rim, [-0.165, 0.203, 0.035]).renderOrder = 1
  m.mesh(display, lens(pill(0.39, 0.03)), '#c6d7e3', [0.105, 0.194, 0.023])
  const mint = shinyMaterial({ color: doneGreen, roughness: 0.45, emissive: doneGreen, emissiveIntensity: 0.38 }, m.mobile)
  const progressFill = m.mesh(display, lens(pill(0.376, 0.019)), mint, [0.105, 0.194, 0.033])

  const badge = lens(pill(0.088, 0.059))
  const border = pill(0.088, 0.059)
  border.holes.push(pill(0.082, 0.053))
  const badgeRim = new ShapeGeometry(border, curveSegments)
  const tick = new ShapeGeometry([
    capsuleShape(new Vector2(-0.019, 0.001), new Vector2(-0.005, -0.013), 0.005),
    capsuleShape(new Vector2(-0.005, -0.013), new Vector2(0.019, 0.013), 0.005),
  ], curveSegments)
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  const taskInk = new MeshBasicMaterial({ color: '#14253e' })
  const rowWidths = [0.36, 0.27, 0.33, 0.29]
  const rowYs = [0.105, 0.015, -0.075, -0.165]
  const rows = rowWidths.map((w, i) => {
    const row = group(display, 0, rowYs[i], 0.026)
    const textX = w / 2 - 0.14
    m.mesh(row, lens(pill(w, 0.024)), taskInk, [textX, 0, 0])

    // Animated left-to-right strikethrough bar.
    const strike = m.mesh(row, new ShapeGeometry(pill(w + 0.02, 0.01), curveSegments), strikeColor, [textX, 0, 0.012])
    const ring = m.mesh(row, badgeRim, ringIdle, [-0.228, 0, 0])
    const check = group(row, -0.228, 0, 0.004)
    m.mesh(check, badge, mint, [0, 0, 0])
    m.mesh(check, badgeRim, rim, [0, 0, 0.008]).renderOrder = 1
    m.mesh(check, tick, white, [0, 0, 0.009])

    return { row, ring, check, strike, w, textX, baseY: rowYs[i] }
  })
  trim(display, true)

  // 4 mini sparkle confetti beads popping above the frame on check cascade / poke.
  const sparkleSpecs = [
    { color: cyan, x: -0.24, dx: -0.14, dy: 0.22 },
    { color: doneGreen, x: -0.08, dx: -0.05, dy: 0.28 },
    { color: '#ff9500', x: 0.08, dx: 0.06, dy: 0.25 },
    { color: '#ffe38f', x: 0.24, dx: 0.14, dy: 0.21 },
  ] as const
  const sparkleGroup = group(root)
  sparkleGroup.name = 'YunTodoSparkles'
  const sparkles = sparkleSpecs.map((spec) => {
    const mesh = m.mesh(
      sparkleGroup,
      bead,
      new MeshBasicMaterial({ color: spec.color }),
      [spec.x, 0.68, 0.13],
      [0.001, 0.001, 0.001],
    )
    mesh.visible = false
    return { mesh, spec }
  })
  trim(sparkleGroup, true)

  const cycleSeconds = 4.2
  return (p: number, t: number, game?: Journey) => {
    const elapsed = game && game.wishTimer > 0 ? game.wishDuration - game.wishTimer : 0
    const wish = game ? smooth(elapsed / 0.24) * smooth(game.wishTimer / 1.2) : 0
    const lift = wish * (0.72 + 0.28 * Math.sin(elapsed * 4))
    // Lift the seat with the glass so the backplate never leaves its collar.
    mount.position.y = emblem.node.position.y = 0.675 + 0.064 * lift
    emblem.update(p * 0.08, t, false, lift)
    const phase = (t % cycleSeconds) / cycleSeconds
    const ambientReset = smooth((phase - 0.86) / 0.14)
    let doneTotal = 0

    rows.forEach(({ row, ring, check, strike, w, textX, baseY }, i) => {
      const checkStart = i * 0.17 + 0.04
      const ambientCheck = smooth((phase - checkStart) / 0.11) * (1 - ambientReset)
      const pokeCheck = p > 0 ? smooth((1 - p - i * 0.13) * 3.8) : 0
      const f = Math.max(p > 0 ? pokeCheck : ambientCheck, p > 0 ? 0.08 : 0)
      const wave = Math.sin(Math.PI * Math.min(1, f))
      doneTotal += f

      row.position.y = baseY + wave * 0.02
      check.visible = f > 0.04
      check.scale.setScalar(f + wave * 0.42)
      ring.visible = f < 0.72
      ring.scale.setScalar(1 - f * 0.35)

      const s = Math.max(0.001, f)
      strike.visible = f > 0.04
      strike.scale.x = s
      strike.position.x = (textX - w / 2 - 0.01) + ((w + 0.02) * s) / 2
    })

    const progress = Math.max(0.02, doneTotal / rows.length)
    progressFill.scale.x = progress
    progressFill.position.x = 0.105 - 0.188 * (1 - progress)

    const pulseBeat = phase < 0.75 ? Math.max(0, Math.sin(((phase * 4) % 1) * Math.PI)) * 0.45 : 0
    const burst = p > 0 ? Math.sin(Math.PI * (1 - p)) : pulseBeat * 0.35
    sparkles.forEach(({ mesh, spec }, i) => {
      const life = p > 0 ? smooth((1 - p - i * 0.05) * 2.2) : ((phase * 4 + i * 0.12) % 1)
      const spread = p > 0 ? Math.sin(Math.PI * Math.min(1, life)) : burst
      const wave = wish * (0.5 - 0.5 * Math.cos(elapsed * 4 - i * 0.94))
      const radius = spread * (p > 0 ? 0.036 : 0.022) + wave * 0.036
      mesh.visible = spread > 0.06 || wave > 0.06
      mesh.position.set(
        spec.x + spec.dx * MathUtils.lerp(life, 0.5 + 0.5 * wave, wish),
        0.69 + spec.dy * MathUtils.lerp(Math.sin(Math.PI * life * 0.85), 0.64 + 0.66 * wave, wish),
        0.14 + (i % 2 === 0 ? 0.03 : -0.02),
      )
      mesh.scale.setScalar(Math.max(0.001, radius))
    })
  }
}

export function buildYunPadDiorama(m: Models, root: Group): (p: number, t: number, game: Journey) => void {
  const bed = group(root)
  for (const x of [-0.353, 0.353]) {
    for (const z of [-0.202, 0.202])
      m.box(bed, '#955639', [x, 0.05, z], [0.077, 0.1, 0.077])
  }
  m.box(bed, wood, [0, 0.111, 0], [0.866, 0.103, 0.547], 0.047)
  m.box(bed, '#dfaa78', [-0.407, 0.245, 0], [0.083, 0.338, 0.557], 0.041)
  m.box(bed, cream, [0, 0.194, 0], [0.803, 0.122, 0.519], 0.059)
  m.box(bed, '#84c7ff', [0.134, 0.249, 0], [0.602, 0.193, 0.568], 0.094)
  m.box(bed, '#bce7ff', [-0.11, 0.265, 0], [0.129, 0.187, 0.574], 0.061)
  m.box(bed, '#fff6e3', [-0.266, 0.307, 0], [0.218, 0.153, 0.421], 0.074).rotation.z = -0.25
  const laptop = group(bed, 0.286, 0.349, -0.095)
  laptop.rotation.y = -0.37
  m.box(laptop, '#586981', [0, 0, 0], [0.241, 0.021, 0.163])
  m.box(laptop, '#a4b5cd', [0, 0.012, -0.012], [0.198, 0.006, 0.08])
  const lid = group(laptop, 0, 0, -0.074)
  lid.rotation.x = -0.29
  m.box(lid, ink, [0, 0.083, 0], [0.24, 0.165, 0.024], 0.011)
  trim(m.box(lid, new MeshBasicMaterial({ color: '#ffcb91' }), [0, 0.083, 0.013], [0.213, 0.138, 0.004]), true)
  m.batch(laptop)
  const phone = group(bed, 0.055, 0.357, 0.073)
  phone.rotation.y = -0.41
  m.box(phone, ink, [0, 0, 0], [0.105, 0.024, 0.191], 0.011)
  trim(m.box(group(phone), new MeshBasicMaterial({ color: '#78f5e4' }), [0, 0.013, 0], [0.089, 0.005, 0.171]), true)
  m.box(phone, ink, [0, 0.016, -0.067], [0.032, 0.003, 0.009])
  m.batch(phone)
  m.batch(bed)

  const tv = group(root, 0, 0.684, -0.245)
  tv.rotation.x = -0.123
  const projection = glass('#244971', 0.83)
  m.box(tv, projection, [0, 0, 0], [0.743, 0.407, 0.043], 0.021)
  const code = group(tv, 0, 0, 0.025)
  const syntax = ['#ff90bc', '#8defff', '#ffda7c', '#adffb3']
  for (const [i, w] of [0.235, 0.301, 0.178, 0.225].entries()) {
    const x = -0.306 + (i % 3) * 0.055
    const y = 0.137 - 0.065 * i
    m.box(code, syntax[i], [x + 0.06, y, 0], [0.12, 0.024, 0.005])
    m.box(code, syntax[(i + 1) % 4], [x + 0.149 + w / 2, y, 0], [w, 0.024, 0.005])
  }
  const lines = m.batch(code)!
  lines.material = new MeshBasicMaterial({ vertexColors: true })
  const emerald = new MeshBasicMaterial({ color: '#46ffb1' })
  const typed = m.box(tv, emerald, [0, -0.125, 0.025], [1, 0.024, 0.005])
  const cursor = m.box(tv, emerald, [0, -0.125, 0.025], [0.018, 0.046, 0.005])
  trim(tv, true)
  return (p, t) => {
    const phase = t * 0.48 + 3 * smooth(1 - p)
    const width = Math.floor((phase % 1) * 12) * 0.036
    typed.scale.x = width
    typed.position.x = -0.305 + width / 2
    cursor.position.x = -0.28 + width
    cursor.visible = phase * 3 % 1 < 0.69
    tv.position.y = 0.684 + 0.016 * Math.sin(t * 2)
    projection.opacity = 0.81 + p * 0.13 * Math.cos(phase * turn)
  }
}

function bbq(m: Models, root: Group) {
  const iron = '#394256'
  for (const x of [-1, 1]) {
    for (const z of [-1, 1])
      m.beam(root, iron, [x * 0.221, 0.007, z * 0.197], [x * 0.153, 0.31, z * 0.12], 0.024)
  }
  m.box(root, iron, [0, 0.322, 0], [0.526, 0.17, 0.411], 0.077)
  m.box(root, '#a55444', [0, 0.379, 0], [0.547, 0.057, 0.43], 0.026)
  const fire = group(root)
  const coal = new IcosahedronGeometry(1)
  for (let i = 0; i < 12; i++)
    m.mesh(fire, coal, i % 3 ? '#ff6127' : '#ffac39', [(i % 4 - 1.5) * 0.114, 0.413, (Math.floor(i / 4) - 1) * 0.123], [0.067, 0.043, 0.067])
  const embers = new MeshBasicMaterial({ vertexColors: true })
  const coals = m.batch(fire)!
  coals.material = embers
  trim(coals, true)
  for (let i = -3; i <= 3; i++)
    m.beam(root, '#99a5b6', [-0.257, 0.459, i * 0.063], [0.257, 0.459, i * 0.063], 0.009)
  const corn = new CylinderGeometry(0.046, 0.046, 0.034, 8)
  const skewers = Array.from({ length: 4 }, (_, i) => {
    const stick = group(root, (i - 1.5) * 0.126, 0.512)
    m.beam(stick, '#edb877', [0, 0, -0.224], [0, 0, 0.294], 0.011)
    for (let j = 0; j < 4; j++) {
      const z = (j - 1.5) * 0.1
      switch ((i + j) % 4) {
        case 0:
          m.mesh(stick, coal, '#e87a57', [0, 0, z], [0.062, 0.058, 0.059])
          m.box(stick, '#a54732', [0, 0.05, z], [0.054, 0.009, 0.013])
          break
        case 1:
          m.mesh(stick, coal, i % 2 ? '#8cce52' : '#ff4945', [0, 0, z], [0.061, 0.054, 0.042])
          break
        case 2:
          m.beam(stick, cream, [0, -0.039, z], [0, 0.02, z], 0.021)
          m.mesh(stick, bead, '#eeb985', [0, 0.023, z], [0.055, 0.035, 0.046])
          break
        case 3:
          for (const k of [-1, 1])
            m.mesh(stick, corn, '#ffcd44', [0, 0, z + k * 0.019]).rotation.x = Math.PI / 2
      }
    }
    m.batch(stick)
    return stick
  })
  const smoke = group(root)
  const puffs = [-1, 0, 1].map((k) => {
    const vapor = glass('#fff6eb', 0.4)
    const puff = m.mesh(smoke, bead, vapor, [k * 0.116, 0, -0.037])
    return { puff, vapor }
  })
  trim(smoke)
  const tree = group(root, -0.376, 0, -0.114)
  m.beam(tree, wood, [0, 0, 0], [0, 0.26, 0], 0.044)
  const ornaments = group(tree)
  for (const [i, green] of ['#257464', '#359879', '#63bd88'].entries()) {
    const r = 0.134 - i * 0.019
    const y = 0.25 + i * 0.153
    m.mesh(tree, new CylinderGeometry(0.009, r, 0.274, 10), green, [0, y, 0])
    for (const k of [-1, 1])
      m.mesh(ornaments, coal, ['#ff5267', '#ffca47', '#91eaff'][(i + k + 3) % 3], [k * r * 0.48, y - 0.074, r * 0.614], [0.027, 0.027, 0.027])
  }
  m.mesh(ornaments, starGeometry(5), '#ffd455', [0, 0.696, 0], [0.081, 0.081, 0.081])
  m.batch(tree)
  m.batch(ornaments)
  trim(ornaments)
  const cups = ['#ee555a', '#38b997', '#ff9b45'].map((color, i) => {
    const cup = group(root, i === 1 ? 0.434 : 0.337, 0, (i - 1) * 0.132 + 0.04)
    m.mesh(cup, new CylinderGeometry(0.059, 0.043, 0.167, 10), color, [0, 0.084, 0])
    m.mesh(cup, new CylinderGeometry(0.064, 0.064, 0.019, 10), ivory, [0, 0.17, 0])
    m.beam(cup, ivory, [0, 0.17, 0], [(i - 1) * 0.032, 0.263, 0], 0.009)
    m.mesh(cup, starGeometry(5), cream, [0, 0.091, 0.052], [0.031, 0.031, 0.031])
    m.batch(cup)
    return cup
  })
  return (p: number, t: number, game: Journey) => {
    embers.color.setScalar((game.nightMode ? 1.85 : 0.93) + 0.109 * Math.sin(t * 9))
    skewers.forEach((stick, i) => {
      stick.position.y = 0.512 + p * 0.087 * Math.abs(Math.sin(t * 14 + i))
    })
    puffs.forEach(({ puff, vapor }, i) => {
      const u = (t * 0.63 + i / 3) % 1
      puff.position.y = 0.598 + u * 0.238
      puff.position.x = (i - 1) * 0.116 + 0.04 * Math.sin(t * 3 + i)
      puff.scale.setScalar(0.024 + u * 0.061)
      vapor.opacity = 0.49 * Math.sin(Math.PI * u)
    })
    cups.forEach((cup, i) => {
      const hop = p * Math.abs(Math.sin(t * 9 + i * 0.55))
      cup.position.y = 0.053 * hop
      cup.rotation.x = (1 - i) * hop * 0.21
    })
  }
}

function csPc(m: Models, root: Group) {
  const bezel = '#2a3b52'
  m.box(root, bezel, [-0.09, 0.03, 0], [0.29, 0.06, 0.2], 0.025)
  m.box(root, '#8796aa', [-0.09, 0.14, 0], [0.084, 0.2, 0.07])
  m.box(root, bezel, [-0.09, 0.36, 0], [0.52, 0.37, 0.106], 0.038)
  m.box(root, '#091726', [-0.09, 0.367, 0.054], [0.46, 0.29, 0.012])
  m.box(root, '#455978', [0.273, 0.218, 0], [0.17, 0.436, 0.28], 0.024)
  for (let i = 0; i < 4; i++)
    m.box(root, bezel, [0.273, 0.09 + i * 0.035, 0.142], [0.106, 0.013, 0.008])
  const terminal = group(root)
  for (const k of [-1, 1])
    m.box(terminal, '#57ff9e', [-0.241, 0.389 + k * 0.025, 0.065], [0.085, 0.023, 0.01]).rotation.z = -k * 0.65
  m.box(terminal, '#78faff', [-0.137, 0.34, 0.065], [0.081, 0.021, 0.01])
  for (const [i, w] of [0.16, 0.095, 0.13].entries())
    m.box(terminal, i === 1 ? '#78faff' : '#57ff9e', [-0.074 + w / 2, 0.43 - i * 0.041, 0.065], [w, 0.014, 0.01])
  m.mesh(terminal, bead, '#78faff', [0.273, 0.356, 0.144], [0.024, 0.024, 0.01])
  const light = new MeshBasicMaterial({ vertexColors: true })
  trim(m.batch(terminal)!, true).material = light
  const keys = group(root, -0.09, 0, 0.215)
  m.box(keys, bezel, [0, 0.026, 0], [0.454, 0.05, 0.16], 0.016)
  for (let i = 0; i < 18; i++)
    m.box(keys, i === 17 ? amber : ivory, [(i % 9 - 4) * 0.046, 0.058, i < 9 ? -0.032 : 0.023], [0.038, 0.024, 0.044])
  m.batch(keys)
  return (p: number) => {
    const press = Math.sin(turn * (1 - p)) ** 2 * p
    light.color.setScalar(0.86 + 2 * press)
    keys.position.y = press * 0.106
    keys.rotation.x = press * 0.23
  }
}

function fantasyStar(m: Models, root: Group, art?: Art) {
  const gold = '#f8be53'
  const x = -0.104
  m.beam(root, gold, [x, 0, 0], [x, 0.047, 0], 0.144)
  m.beam(root, '#be8139', [x, 0.04, 0], [x, 0.22, 0], 0.042)
  const medal = group(root, x, 0.367)
  m.mesh(medal, new CylinderGeometry(0.214, 0.214, 0.072, 32), '#24234f', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(medal, new TorusGeometry(0.196, 0.01, 5, 32), gold, [0, 0, 0.038])
  if (art?.fantasyStar) {
    const logo = new MeshBasicMaterial({ map: art.fantasyStar, transparent: true })
    trim(m.mesh(medal, new CircleGeometry(0.184, 32), logo, [0, 0, 0.04]), true)
  }
  else {
    m.mesh(medal, starGeometry(6), gold, [0, 0, 0.04]).scale.setScalar(0.166)
  }
  m.batch(medal)
  const orbit = group(root, x, 0.367, 0.085)
  const pip = starGeometry(4)
  for (let i = 0; i < 3; i++) {
    const a = i * turn / 3
    m.mesh(orbit, pip, gold, [0.234 * Math.cos(a), 0.234 * Math.sin(a), 0]).scale.setScalar(0.028)
  }
  trim(m.batch(orbit)!, true)
  const kindle = group(root, 0.222, 0.19, 0.11)
  kindle.rotation.set(-0.19, -0.12, -0.124)
  m.box(kindle, '#303037', [0, 0, 0], [0.218, 0.354, 0.044], 0.02)
  for (let i = 0; i < 7; i++) {
    const width = i % 3 ? 0.135 : 0.09
    m.box(kindle, '#594f49', [width / 2 - 0.068, 0.109 - i * 0.031, 0.032], [width, i ? 0.007 : 0.014, 0.004])
  }
  m.batch(kindle)
  const page = new MeshBasicMaterial({ color: '#fff2d9' })
  trim(m.box(kindle, page, [0, 0.011, 0.025], [0.178, 0.28, 0.008]), true)
  return (p: number, t: number) => {
    medal.rotation.y = turn * smooth(1 - p)
    orbit.rotation.z = t * 0.8 - turn * smooth(p)
    page.color.setRGB(1, 0.86 + p * 0.14, 0.69 + p * 0.31 * Math.sin(p * turn * 2))
  }
}

function erhu(m: Models, root: Group) {
  const dark = '#3a2520'
  const rose = '#7a3a28'
  m.box(root, dark, [0, 0.035, 0], [0.38, 0.07, 0.32], 0.025)
  m.box(root, dark, [0, 0.26, -0.12], [0.05, 0.44, 0.045], 0.012)
  m.box(root, dark, [0, 0.46, -0.06], [0.08, 0.028, 0.15])
  m.beam(root, rose, [0, 0.2, 0], [0, 0.92, 0], 0.022)
  const scroll = new CatmullRomCurve3([
    new Vector3(0, 0.89, 0),
    new Vector3(0.012, 0.96, 0),
    new Vector3(0.068, 0.972, 0),
    new Vector3(0.078, 0.94, 0),
  ])
  m.mesh(root, new TubeGeometry(scroll, 10, 0.024, 8), '#a35638', [0, 0, 0])
  m.ball(root, rose, [0.091, 0.943, 0], [0.042, 0.024, 0.03])
  m.ball(root, cream, [0.075, 0.959, 0.025], [0.009, 0.009, 0.008])
  for (const [r, depth, z, color] of [[0.147, 0.22, 0, rose], [0.15, 0.026, 0.105, '#a35638'], [0.131, 0.012, 0.12, '#e8d9bd']] as const)
    m.mesh(root, new CylinderGeometry(r, r, depth, 6), color, [0, 0.21, z]).rotation.x = Math.PI / 2
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      if (i * i + j * j <= 10)
        m.box(root, '#cfba99', [i * 0.033, 0.21 + j * 0.031, 0.127], [0.012, 0.012, 0.003]).rotation.z = Math.PI / 4
    }
  }
  m.box(root, rose, [0, 0.21, 0.14], [0.067, 0.018, 0.032])
  for (const k of [-1, 1]) {
    const y = 0.81 + k * 0.049
    m.beam(root, dark, [-0.043, y, 0], [0.111, y, 0], 0.012)
    m.ball(root, dark, [0.11, y, 0], [0.042, 0.021, 0.02])
    m.beam(root, '#e2ebf2', [k * 0.012, 0.21, 0.156], [k * 0.012, y, 0.021], 0.003)
    m.beam(root, '#e2ebf2', [k * 0.012, 0.21, 0.156], [0, 0.085, 0.12], 0.003)
  }
  const bow = group(root, 0, 0.37, 0.12)
  m.beam(bow, '#d8a468', [-0.41, 0.04, 0], [0.4, 0.04, 0], 0.01)
  m.box(bow, cream, [0, 0, 0], [0.76, 0.009, 0.007])
  for (const k of [-1, 1])
    m.beam(bow, rose, [k * 0.38, 0, 0], [k * 0.39, 0.04, 0], 0.011)
  m.batch(bow)
  trim(bow)
  const gold = new MeshBasicMaterial({ color: '#ffd24a' })
  const notes = [-1, 1, -1].map((side, i) => {
    const note = group(root, side * (0.19 + i * 0.055), 0, 0.1)
    m.mesh(note, bead, gold, [0, 0, 0], [0.031, 0.022, 0.014])
    m.box(note, gold, [0.024, 0.045, 0], [0.011, 0.094, 0.01])
    m.beam(note, gold, [0.024, 0.09, 0], [0.064, 0.066, 0], 0.01)
    return trim(note, true)
  })
  return (p: number) => {
    const elapsed = (1 - p) * erhuDuration
    const playing = smooth(Math.min(p, 1 - p) * 14)
    bow.position.x = playing * 0.17 * Math.sin(elapsed * 5)
    notes.forEach((note, i) => {
      const u = (elapsed * 0.56 + i / 3) % 1
      note.visible = p > 0
      note.position.y = 0.44 + u * 0.68
      note.position.x = (i === 1 ? 1 : -1) * (0.19 + i * 0.055) + 0.05 * Math.sin(turn * u)
      note.rotation.z = 0.26 * Math.cos(turn * u)
      note.scale.setScalar(playing * Math.sin(Math.PI * u))
    })
  }
}

// Doraemon waving beside the Anywhere Door on the birth island.
function doraemon(m: Models, root: Group) {
  const blue = '#009be5'
  const white = '#ffffff'
  const red = '#e53935'
  const tonguePink = '#ff8a80'
  const gold = '#ffd23f'
  const charcoal = '#1b2230'
  const dora = group(root, -0.38)
  dora.rotation.y = 0.18
  for (const side of [-1, 1]) {
    m.ball(dora, white, [side * 0.088, 0.042, 0.03], [0.088, 0.042, 0.118])
    m.mesh(dora, new CylinderGeometry(0.064, 0.068, 0.09, 16), blue, [side * 0.084, 0.105, 0.005])
  }
  m.batch(dora)

  const body = group(dora, 0, 0.12)
  m.ball(body, blue, [0, 0.165, 0], [0.195, 0.185, 0.178])
  m.ball(body, white, [0, 0.155, 0.072], [0.148, 0.142, 0.122])
  // Half-circle 4D pocket with crisp top lip and rim.
  const pocketShape = new Shape()
  pocketShape.absarc(0, 0, 0.102, 0, -Math.PI, true)
  pocketShape.closePath()
  m.mesh(
    body,
    new ExtrudeGeometry(pocketShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2, curveSegments: 20 }),
    '#f5f9ff',
    [0, 0.135, 0.18],
  )
  m.box(body, '#2b394a', [0, 0.137, 0.207], [0.2, 0.007, 0.007], 0.002)
  m.mesh(body, new TorusGeometry(0.103, 0.004, 5, 20, Math.PI), '#2b394a', [0, 0.135, 0.205]).rotation.z = Math.PI
  // Red collar and centered golden bell.
  m.mesh(body, new TorusGeometry(0.146, 0.024, 10, 28), red, [0, 0.312, 0.006]).rotation.x = Math.PI / 2
  m.ball(body, gold, [0, 0.292, 0.168], [0.044, 0.044, 0.044])
  m.mesh(body, new TorusGeometry(0.043, 0.0065, 6, 20), '#f2b71d', [0, 0.292, 0.168]).rotation.x = Math.PI / 2
  m.ball(body, charcoal, [0, 0.278, 0.208], [0.009, 0.009, 0.008])
  m.box(body, charcoal, [0, 0.262, 0.204], [0.005, 0.024, 0.008])
  // Red spherical tail behind the lower back.
  m.beam(body, charcoal, [0, 0.095, -0.155], [0, 0.085, -0.195], 0.009)
  m.ball(body, red, [0, 0.082, -0.212], [0.036, 0.036, 0.036])
  // Left resting arm with round white paw.
  m.beam(body, blue, [-0.155, 0.255, 0.01], [-0.236, 0.155, 0.045], 0.046)
  m.ball(body, white, [-0.254, 0.132, 0.056], [0.06, 0.06, 0.06])
  m.batch(body)

  // Waving right arm with round white paw.
  const arm = group(body, 0.152, 0.255, 0.02)
  m.beam(arm, blue, [0, 0, 0], [0.08, 0.09, 0.042], 0.046)
  m.ball(arm, white, [0.098, 0.112, 0.054], [0.06, 0.06, 0.06])
  m.batch(arm)

  const head = group(body, 0, 0.515, 0.005)
  m.ball(head, blue, [0, 0, 0], [0.246, 0.232, 0.226])
  m.ball(head, white, [0, -0.026, 0.048], [0.212, 0.192, 0.19])
  for (const side of [-1, 1]) {
    // Touching tall vertical oval eyes.
    m.ball(head, '#243142', [side * 0.047, 0.072, 0.201], [0.05, 0.065, 0.025])
    m.ball(head, white, [side * 0.047, 0.072, 0.207], [0.046, 0.06, 0.027])
    m.ball(head, charcoal, [side * 0.032, 0.068, 0.232], [0.015, 0.022, 0.01])
    m.ball(head, white, [side * 0.028, 0.076, 0.241], [0.006, 0.008, 0.004])
    // 3 crisp whiskers fanning across each cheek.
    m.beam(head, charcoal, [side * 0.072, -0.002, 0.234], [side * 0.196, 0.024, 0.193], 0.0042)
    m.beam(head, charcoal, [side * 0.078, -0.022, 0.234], [side * 0.208, -0.022, 0.188], 0.0042)
    m.beam(head, charcoal, [side * 0.072, -0.044, 0.23], [side * 0.194, -0.068, 0.186], 0.0042)
  }
  // Glossy red spherical nose, highlight dot, and philtrum line.
  m.ball(head, red, [0, 0.016, 0.24], [0.036, 0.034, 0.035])
  m.ball(head, white, [-0.011, 0.028, 0.271], [0.01, 0.009, 0.006])
  m.beam(head, charcoal, [0, -0.014, 0.246], [0, -0.06, 0.244], 0.0045)
  // Wide cheerful open U-smile with warm pink tongue.
  const smileShape = new Shape()
  smileShape.moveTo(-0.112, -0.056)
  smileShape.quadraticCurveTo(0, -0.228, 0.112, -0.056)
  smileShape.closePath()
  m.mesh(head, new ExtrudeGeometry(smileShape, { depth: 0.024, bevelEnabled: false, curveSegments: 20 }), '#c62828', [0, 0, 0.219])
  m.ball(head, tonguePink, [0, -0.114, 0.242], [0.052, 0.025, 0.012])
  m.beam(head, charcoal, [-0.112, -0.056, 0.245], [0.112, -0.056, 0.245], 0.004)
  m.batch(head)

  // The hinge sits at the front right edge so the leaf swings clear of the jamb.
  const pink = '#ff6fa5'
  const rose = '#ff86b6'
  const recess = '#e3548c'
  const frame = group(root, 0.28)
  m.box(frame, pink, [0, 0.022, 0], [0.61, 0.044, 0.16], 0.009)
  m.box(frame, pink, [0, 0.998, 0], [0.61, 0.064, 0.138], 0.012)
  for (const side of [-1, 1]) {
    m.box(frame, pink, [side * 0.269, 0.505, 0], [0.058, 0.93, 0.128], 0.009)
    m.box(frame, '#ff9cc6', [side * 0.263, 0.505, 0.063], [0.012, 0.923, 0.008], 0.004)
    m.box(frame, recess, [side * 0.24, 0.505, -0.016], [0.014, 0.924, 0.024], 0.003)
  }
  for (const y of [0.2, 0.81])
    m.mesh(frame, new CylinderGeometry(0.011, 0.011, 0.086, 12), recess, [0.24, y, 0.067])
  m.batch(frame)

  const leaf = group(frame, 0.236, 0.505, 0.067)
  const face = group(leaf, -0.236)
  m.box(face, rose, [0, 0, -0.032], [0.472, 0.914, 0.036], 0.006)
  for (const side of [-1, 1])
    m.box(face, rose, [side * 0.205, 0, -0.01], [0.062, 0.912, 0.02], 0.004)
  for (const y of [-0.424, -0.052, 0.424])
    m.box(face, rose, [0, y, -0.01], [0.348, 0.064, 0.02], 0.004)
  // The panel fields sit below the stiles, with a shaded bevel and a fine pink lip.
  for (const [y, height] of [[0.186, 0.412], [-0.238, 0.308]]) {
    m.box(face, recess, [0, y, -0.014], [0.348, height, 0.012], 0.006)
    m.box(face, '#ffa4c9', [0, y, -0.011], [0.32, height - 0.028, 0.012], 0.006)
    m.box(face, rose, [0, y, -0.008], [0.302, height - 0.046, 0.01], 0.005)
  }
  m.mesh(face, new CylinderGeometry(0.042, 0.042, 0.012, 24), '#c88632', [-0.186, -0.052, 0.005]).rotation.x = Math.PI / 2
  m.mesh(face, new TorusGeometry(0.035, 0.004, 6, 24), gold, [-0.186, -0.052, 0.012])
  m.beam(face, '#dd9232', [-0.186, -0.052, 0.01], [-0.186, -0.052, 0.048], 0.016)
  m.ball(face, gold, [-0.186, -0.052, 0.057], [0.034, 0.034, 0.034])
  m.ball(face, '#fff6cc', [-0.196, -0.04, 0.086], [0.008, 0.008, 0.004])
  m.batch(face)

  // Keep the sky and twinkles out of both the solid batch and the scenery palette.
  const portal = group(frame, 0, 0.505, -0.034)
  const sky = new MeshBasicMaterial({ vertexColors: true })
  const horizon = new PlaneGeometry(0.49, 0.934)
  const top = new Color('#51baff')
  const bottom = new Color('#f3ffff')
  horizon.setAttribute('color', new Float32BufferAttribute([...top, ...top, ...bottom, ...bottom], 3))
  m.mesh(portal, horizon, sky, [0, 0, 0])
  const cloud = new MeshBasicMaterial({ color: '#f6ffff' })
  for (const [x, y, r] of [[-0.17, -0.21, 0.073], [-0.09, -0.234, 0.047], [0.103, -0.32, 0.068], [0.178, -0.293, 0.063]])
    m.ball(portal, cloud, [x, y, 0.008], [r, r * 0.68, 0.007])
  const glow = halo(m, portal, 0, -0.02, 0.238, '#dcffff')
  glow.position.z = 0.017
  glow.scale.y = 1.72
  const glint = starGeometry(4)
  const light = new MeshBasicMaterial({ color: '#fffef0' })
  const sparkles = [[-0.14, 0.21], [0.055, 0.31], [0.14, 0.055], [-0.055, -0.06], [0.074, -0.19]].map(([x, y]) =>
    m.mesh(portal, glint, light, [x, y, 0.024]))
  trim(portal, true)

  return (p: number, t: number) => {
    const open = smooth(Math.min(p, 1 - p) * 3.5)
    leaf.rotation.y = open * 1.51
    portal.visible = open > 0
    sky.color.setScalar(0.75 + 0.25 * open)
    glow.material.opacity = open * (0.57 + 0.09 * Math.sin(4 * t))
    sparkles.forEach((sparkle, i) => {
      const size = (0.018 + 0.009 * Math.sin(5 * t + i * 2.4)) * open
      sparkle.scale.set(size, size * 1.55, 0.012)
    })

    const breath = Math.sin(2.6 * t)
    dora.position.y = 0.12 * Math.sin(Math.PI * smooth((1 - p) / 0.72)) ** 2
    body.scale.y = 1 + 0.013 * breath
    head.rotation.z = 0.045 * breath - 0.09 * open
    arm.rotation.z = 0.12 * Math.sin(3.6 * t) + open * (0.34 * Math.sin(3 * turn * p) + 0.22)
  }
}

function grassPlinth(m: Models, root: Group, height: number) {
  m.mesh(root, new CylinderGeometry(0.26, 0.32, height, 8), '#536682', [0, height / 2, 0])
  m.mesh(root, new CylinderGeometry(0.316, 0.327, 0.058, 8), '#8996a6', [0, 0.033, 0])
  m.mesh(root, new CylinderGeometry(0.29, 0.28, 0.062, 8), '#92c76f', [0, height, 0])
}

function clash(m: Models, root: Group) {
  grassPlinth(m, root, 0.2)
  const keep = group(root, 0, 0.22)
  keep.rotation.y = -0.23
  m.box(keep, '#ffcd86', [0, 0.22, 0], [0.56, 0.44, 0.44], 0.046)
  m.box(keep, '#84462c', [0, 0.13, 0.22], [0.17, 0.26, 0.055], 0.027)
  m.box(keep, '#ffb12e', [0, 0.26, 0.25], [0.094, 0.094, 0.04], 0.01).rotation.z = Math.PI / 4
  for (const side of [-1, 1]) {
    const x = side * 0.245
    m.beam(keep, cream, [x, 0, 0.16], [x, 0.55, 0.16], 0.112)
    m.box(keep, ink, [x, 0.35, 0.27], [0.05, 0.112, 0.028], 0.014)
    m.mesh(keep, new CylinderGeometry(0.02, 0.16, 0.23, 8), '#ed4834', [x, 0.65, 0.16])
    m.ball(keep, '#ffc532', [x, 0.775, 0.16], [0.035, 0.035, 0.035])
  }
  m.box(keep, '#c44622', [0, 0.45, 0], [0.62, 0.08, 0.5], 0.025)
  m.mesh(keep, new CylinderGeometry(0.16, 0.41, 0.27, 4), '#ff922d', [0, 0.62, 0], [1, 1, 0.8]).rotation.y = Math.PI / 4
  m.beam(keep, wood, [0, 0.75, 0], [0, 1.09, 0], 0.022)
  m.mesh(keep, panel([[0, 1.08], [0.29, 1.01], [0, 0.9]], 0.035), '#ff3644', [0, 0, 0])
  m.batch(keep)
  const glint = trim(m.mesh(keep, starGeometry(4), new MeshBasicMaterial({ color: '#fffccb' }), [0.24, 0.86, 0.19]), true)
  return (p: number) => {
    const jump = Math.sin(Math.PI * p)
    keep.position.y = 0.22 + jump * 0.14
    keep.rotation.z = 0.06 * jump * Math.sin(turn * p)
    glint.scale.setScalar(jump ** 4 * 0.095)
  }
}

function overwatch(m: Models, root: Group, art?: Art) {
  grassPlinth(m, root, 0.16)
  const wheel = group(root, 0, 0.5)
  const orange = '#fa9c1e'
  m.mesh(wheel, new CylinderGeometry(0.305, 0.305, 0.082, 40), '#2f3540', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(wheel, new TorusGeometry(0.296, 0.016, 8, 40), '#e8eef6', [0, 0, 0.036])
  m.batch(wheel)
  trim(m.mesh(wheel, new CircleGeometry(0.278, 40), new MeshBasicMaterial({ color: '#ffffff' }), [0, 0, 0.044]))
  if (art?.overwatchLogo) {
    const logo = new MeshBasicMaterial({ map: art.overwatchLogo, transparent: true, alphaTest: 0.15 })
    trim(m.mesh(wheel, new PlaneGeometry(0.46, 0.46), logo, [0, 0, 0.05]))
  }
  else {
    m.mesh(wheel, new TorusGeometry(0.2, 0.03, 8, 32, 4.4), '#4a4c4e', [0, 0, 0.05]).rotation.z = Math.PI / 2 + 0.93
    m.mesh(wheel, new TorusGeometry(0.2, 0.03, 8, 18, 1.58), orange, [0, 0, 0.05]).rotation.z = Math.PI / 2 - 0.79
  }
  const light = glass(orange, 0.16)
  const glow = trim(m.mesh(wheel, new TorusGeometry(0.315, 0.055, 8, 48), light, [0, 0, -0.02]), true)
  return (p: number) => {
    const pulse = Math.sin(Math.PI * p) ** 2
    wheel.rotation.z = -turn * smooth(1 - p)
    light.opacity = 0.16 + pulse * 0.43
    glow.scale.setScalar(1 + pulse * 0.17)
  }
}

function tatami(m: Models, root: Group) {
  const navy = '#243554'
  m.mesh(root, new CylinderGeometry(0.129, 0.19, 0.34, 10), wood, [0, 0.17, 0])
  const tilt = group(root, 0, 0.34)
  tilt.rotation.x = 0.34
  const room = group(tilt)
  m.box(room, navy, [0, 0, 0], [0.767, 0.05, 0.767], 0.014)
  for (let i = 0; i < 5; i++) {
    const center = i === 4
    const mat = group(room)
    mat.rotation.y = i * Math.PI / 2
    const x = center ? 0 : -0.125
    const z = center ? 0 : -0.25
    const width = center ? 0.235 : 0.485
    m.box(mat, center ? '#d6df94' : i % 2 ? '#b9c774' : '#c8d684', [x, 0.036, z], [width, 0.024, 0.235], 0.006)
    for (let j = 0.02; j < width; j += 0.025)
      m.box(mat, '#acb768', [x - width / 2 + j, 0.048, z], [0.004, 0.002, 0.218])
    m.batch(mat)
    trim(mat)
  }
  m.box(room, wood, [-0.35, 0.319, -0.35], [0.036, 0.58, 0.036], 0.008)
  m.box(room, wood, [-0.237, 0.59, -0.35], [0.271, 0.035, 0.036], 0.007)
  m.batch(room)
  const charm = group(room, -0.137, 0.59, -0.35)
  m.beam(charm, navy, [0, 0, 0], [0, -0.154, 0], 0.004)
  m.ball(charm, '#ffe193', [0, -0.188, 0], [0.068, 0.061, 0.057])
  for (const k of [-1, 1]) {
    m.ball(charm, '#ffcd78', [k * 0.046, -0.145, 0], [0.024, 0.024, 0.019])
    m.mesh(charm, bead, navy, [k * 0.024, -0.182, 0.053], [0.006, 0.007, 0.006])
  }
  m.ball(charm, cream, [0, -0.204, 0.052], [0.026, 0.018, 0.012])
  m.batch(charm)
  trim(charm)
  let lastPoke: number | undefined
  let target = 0
  let start = 0
  return (p: number, t: number, game: Journey) => {
    const at = game.pokes.get('tatami')
    if (at !== undefined && at !== lastPoke) {
      lastPoke = at
      start = room.rotation.y
      target += Math.PI / 2
    }
    room.rotation.y = start + (target - start) * smooth(1 - p)
    charm.rotation.z = 0.14 * Math.sin(t * 2.6) + p * 0.32 * Math.sin(turn * p)
  }
}

function rhinoBird(m: Models, root: Group) {
  const gold = '#efbb56'
  const navy = '#10254d'
  const cyan = new MeshBasicMaterial({ color: '#68eeff' })
  for (const [r, y, h, color] of [[0.32, 0.045, 0.09, navy], [0.296, 0.1, 0.026, gold], [0.244, 0.164, 0.106, navy], [0.205, 0.23, 0.036, gold]] as const)
    m.mesh(root, new CylinderGeometry(r * 0.94, r, h, 24), color, [0, y, 0])
  const glow = group(root)
  trim(m.mesh(glow, new TorusGeometry(0.313, 0.009, 6, 32), cyan, [0, 0.05, 0]), true).rotation.x = Math.PI / 2
  const badge = group(root, 0, 0.573)
  m.mesh(badge, new CylinderGeometry(0.335, 0.335, 0.101, 36), '#0052D9', [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(badge, new TorusGeometry(0.332, 0.024, 8, 36), gold, [0, 0, 0.035])
  m.mesh(badge, new TorusGeometry(0.287, 0.012, 6, 36), '#1677FF', [0, 0, 0.056])
  m.batch(badge)
  m.mesh(badge, new CylinderGeometry(0.277, 0.277, 0.014, 36), shinyMaterial({ color: '#1e80ff', roughness: 0.24 }, m.mobile), [0, 0, 0.054]).rotation.x = Math.PI / 2
  const rhino = group(badge, 0, 0, 0.076)
  const white = '#ffffff'
  m.ball(rhino, white, [-0.057, -0.036, 0], [0.155, 0.098, 0.035])
  m.ball(rhino, white, [0.123, -0.042, 0], [0.091, 0.074, 0.041])
  m.ball(rhino, white, [0.091, 0.02, 0], [0.022, 0.041, 0.019]).rotation.z = 0.41
  m.mesh(rhino, panel([[0.14, -0.009], [0.194, 0.024], [0.23, 0.091], [0.226, 0.011], [0.204, -0.046]], 0.029), white, [0, 0, 0])
  m.mesh(rhino, bead, navy, [0.129, -0.022, 0.04], [0.01, 0.01, 0.007])
  for (const x of [-0.132, 0.036])
    m.box(rhino, white, [x, -0.125, 0], [0.063, 0.103, 0.046], 0.014)
  m.ball(rhino, white, [-0.056, 0.096, 0], [0.057, 0.041, 0.025])
  m.ball(rhino, white, [-0.019, 0.136, 0], [0.036, 0.036, 0.027])
  m.mesh(rhino, bead, navy, [-0.009, 0.144, 0.026], [0.006, 0.006, 0.006])
  m.mesh(rhino, panel([[0.011, 0.146], [0.053, 0.131], [0.011, 0.122]], 0.018), gold, [0, 0, 0])
  m.beam(rhino, white, [-0.091, 0.095, 0], [-0.148, 0.128, 0], 0.015)
  m.batch(rhino)
  trim(rhino)
  const brackets = [-1, 1].map((k) => {
    const code = group(root, k * 0.47, 0.55)
    for (const side of [-1, 1]) {
      for (const dy of [-1, 1])
        m.beam(code, cyan, [side * 0.081, 0, 0], [side * 0.044, dy * 0.039, 0], 0.009)
    }
    m.beam(code, cyan, [-0.015, -0.051, 0], [0.015, 0.051, 0], 0.008)
    return trim(code, true)
  })
  const shine = new MeshBasicMaterial({ color: '#ffcf4e' })
  const star = starGeometry(4)
  const makeCoinBurst = (count: number) => Array.from({ length: count }, () => {
    const coin = group(root)
    m.mesh(coin, new CylinderGeometry(0.051, 0.051, 0.019, 12), shine, [0, 0, 0]).rotation.x = Math.PI / 2
    m.mesh(coin, star, new MeshBasicMaterial({ color: '#fff9bc' }), [0, 0, 0.011], [0.034, 0.043, 0.02])
    return trim(coin, true)
  })
  const coins = makeCoinBurst(3)

  // Stepped pair on the left between the yellow car and Rhino-Bird: OSPP (8000) -> GLCC (10000) -> Rhino-Bird (7000).
  const osppPed = group(root, -1.12, 0, 0.04)
  m.mesh(osppPed, new CylinderGeometry(0.16, 0.19, 0.055, 16), '#7c4314', [0, 0.0275, 0])
  m.mesh(osppPed, new TorusGeometry(0.162, 0.009, 6, 20), gold, [0, 0.052, 0]).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++)
    m.mesh(osppPed, new CylinderGeometry(0.056, 0.056, 0.022, 14), i % 2 ? '#ffd256' : '#f4b434', [0, 0.068 + i * 0.023, 0.01])
  m.batch(osppPed)
  // OSPP: clay pinwheel sun (red top -> orange bottom) with a smiling core, wrapped by its blue orbit ring.
  const osppEmblem = group(root, -1.12, 0.43, 0.04)
  const petals = group(osppEmblem)
  const petalTop = new Color('#ff4b52')
  const petalBottom = new Color('#ffa51f')
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * turn
    const tint = `#${petalTop.clone().lerp(petalBottom, (1 - Math.sin(a)) / 2).getHexString()}`
    m.ball(petals, tint, [Math.cos(a) * 0.104, Math.sin(a) * 0.104, 0], [0.078, 0.04, 0.026]).rotation.z = a + 0.48
  }
  m.batch(petals)
  const face = group(osppEmblem)
  m.ball(face, '#ffcf5c', [0, 0, 0.02], [0.078, 0.078, 0.05])
  for (const k of [-1, 1]) {
    m.mesh(face, bead, navy, [k * 0.028, 0.012, 0.064], [0.0105, 0.013, 0.008])
    m.ball(face, '#ff8f86', [k * 0.048, -0.014, 0.057], [0.014, 0.009, 0.005])
  }
  m.mesh(face, new TorusGeometry(0.012, 0.0035, 6, 12, Math.PI), navy, [0, -0.006, 0.068]).rotation.z = Math.PI
  m.batch(face)
  const orbit = group(osppEmblem, 0, -0.01, 0)
  orbit.rotation.set(-1.2, 0, -0.14)
  m.mesh(orbit, new TorusGeometry(0.171, 0.014, 8, 44), '#2f7dff', [0, 0, 0])
  m.batch(orbit)
  const moonSpin = group(orbit)
  trim(m.ball(moonSpin, new MeshBasicMaterial({ color: '#7ef3ff' }), [0.171, 0, 0], [0.024, 0.024, 0.024]), true)
  const osppCoins = makeCoinBurst(3)

  const glccPed = group(root, -0.6, 0, 0.06)
  m.mesh(glccPed, new CylinderGeometry(0.17, 0.2, 0.055, 16), '#174852', [0, 0.0275, 0])
  m.mesh(glccPed, new TorusGeometry(0.172, 0.009, 6, 20), '#22c7a9', [0, 0.052, 0]).rotation.x = Math.PI / 2
  for (let i = 0; i < 4; i++)
    m.mesh(glccPed, new CylinderGeometry(0.056, 0.056, 0.022, 14), i % 2 ? '#ffd256' : '#f4b434', [0, 0.068 + i * 0.023, 0.01])
  m.batch(glccPed)
  // GLCC (GitLink): two chubby interlocked chain links in GitLink's teal -> blue, with glossy toy highlights.
  const glccEmblem = group(root, -0.6, 0.5, 0.06)
  const linkRing = new TorusGeometry(0.07, 0.025, 10, 28)
  const gloss = new MeshBasicMaterial({ color: '#ffffff' })
  const links = [[-1, '#22cdb6', 0.5], [1, '#2b7bff', -0.5]] as const
  const linkGroups = links.map(([k, color, tilt]) => {
    const link = group(glccEmblem, k * 0.056, k * 0.047, 0)
    link.rotation.z = -0.87
    const body = group(link)
    body.rotation.y = tilt
    m.mesh(body, linkRing, color, [0, 0, 0], [1, 1.4, 1])
    m.batch(body)
    trim(m.ball(body, gloss, [-0.064, 0.05, 0.016], [0.008, 0.024, 0.006]), true).rotation.z = -0.2
    return link
  })
  const glccCoins = makeCoinBurst(4)

  const updateBurst = (list: Group[], baseX: number, baseY: number, u: number, spread: number) => {
    const active = u > 0 && u < 1
    const mid = (list.length - 1) / 2
    list.forEach((coin, i) => {
      coin.visible = active
      if (!active)
        return
      const lane = i - mid
      coin.position.set(
        baseX + lane * u * spread,
        baseY + u * (1.58 - Math.abs(lane) * 0.22 - u * 0.98),
        0.16,
      )
      coin.rotation.y = turn * u * 1.4
      coin.scale.setScalar(Math.sin(Math.PI * u))
    })
  }

  return (p: number, t: number, game?: Journey) => {
    brackets.forEach((code, i) => {
      code.position.y = 0.55 + 0.048 * Math.sin(t * 2 + i * Math.PI)
    })
    const prizeElapsed = game && game.prizeAmount === 7000 && game.prizeTimer > 0
      ? 3.2 - game.prizeTimer
      : p > 0
        ? (1 - p) * 1.15
        : -1
    const centerU = prizeElapsed >= 0 ? prizeElapsed / 1.15 : 0
    const osppU = prizeElapsed >= 0 ? (prizeElapsed - 0.22) / 1.15 : 0
    const glccU = prizeElapsed >= 0 ? (prizeElapsed - 0.44) / 1.15 : 0

    updateBurst(coins, 0, 0.73, centerU, 0.57)
    updateBurst(osppCoins, -1.12, 0.54, osppU, 0.42)
    updateBurst(glccCoins, -0.6, 0.62, glccU, 0.38)

    const osppHop = osppU > 0 && osppU < 1 ? Math.sin(Math.PI * osppU) : 0
    const glccHop = glccU > 0 && glccU < 1 ? Math.sin(Math.PI * glccU) : 0
    osppEmblem.position.y = 0.43 + 0.042 * Math.sin(t * 2.4 + 0.6) + 0.06 * osppHop
    osppEmblem.rotation.y = 0.16 * Math.sin(t * 1.5) + (osppU > 0 && osppU < 1 ? turn * osppU : 0)
    petals.rotation.z = -0.35 * t - turn * osppHop * 0.5
    moonSpin.rotation.z = 1.7 * t
    glccEmblem.position.y = 0.5 + 0.042 * Math.sin(t * 2.2 + 1.8) + 0.06 * glccHop
    glccEmblem.rotation.y = 0.16 * Math.sin(t * 1.6 + 1) + (glccU > 0 && glccU < 1 ? turn * glccU : 0)
    linkGroups.forEach((link, i) => {
      const k = i ? 1 : -1
      const tug = 0.012 + 0.02 * glccHop
      link.position.set(k * (0.056 + tug * Math.sin(t * 2.6)), k * (0.047 + tug * 0.8 * Math.sin(t * 2.6)), 0)
      link.rotation.z = -0.87 + k * 0.08 * Math.sin(t * 1.8)
    })
  }
}

function adobeDuo(m: Models, root: Group, art?: Art) {
  // Compact two-tier illustration easel: SAI banner above Ps / Ae / CSP tiles.
  for (const k of [-1, 1])
    m.box(root, wood, [k * 0.27, 0.31, -0.056], [0.044, 0.64, 0.048]).rotation.z = k * 0.16
  m.box(root, '#e6ae69', [0, 0.128, 0], [0.88, 0.056, 0.246], 0.02)

  const saiBoard = group(root, 0, 0.56, -0.01)
  m.box(saiBoard, '#d89b5c', [0, 0, 0], [0.84, 0.215, 0.044], 0.018)
  m.batch(saiBoard)
  trim(m.box(saiBoard, new MeshBasicMaterial({ color: '#ffffff' }), [0, 0, 0.02], [0.79, 0.17, 0.012], 0.008))
  if (art?.saiLogo) {
    const saiW = 0.75
    const saiH = saiW * 103 / 512
    const saiMat = new MeshBasicMaterial({ map: art.saiLogo, transparent: true, alphaTest: 0.08 })
    trim(m.mesh(saiBoard, new PlaneGeometry(saiW, saiH), saiMat, [0, 0, 0.03]))
  }
  else {
    m.box(saiBoard, '#38b6ff', [-0.14, -0.04, 0.03], [0.42, 0.026, 0.008], 0.006)
    m.box(saiBoard, '#5ce18c', [0.14, -0.04, 0.03], [0.22, 0.026, 0.008], 0.006)
  }

  const tiles = ['#31A8FF', '#9999FF', '#dbe4ee'].map((color, i) => {
    const tile = group(root, (i - 1) * 0.265, 0.272)
    tile.scale.setScalar(0.74)
    m.box(tile, color, [0, 0, 0], [0.334, 0.334, 0.076], 0.038)
    m.box(tile, ['#001E36', '#00005B', '#ffffff'][i], [0, 0, 0.038], [0.298, 0.298, 0.028], 0.014)
    if (i === 2) {
      if (art?.cspLogo) {
        const cspMat = new MeshBasicMaterial({ map: art.cspLogo, transparent: true, alphaTest: 0.08 })
        trim(m.mesh(tile, new PlaneGeometry(0.305, 0.305), cspMat, [0, 0, 0.056]))
      }
      else {
        m.mesh(tile, new TorusGeometry(0.09, 0.018, 6, 20, 4.9), '#31A8FF', [0, 0, 0.058]).rotation.z = 1.4
      }
      m.batch(tile)
      return tile
    }
    // Raised letterforms, laid out on a 24-unit square.
    const type = group(tile, 0, 0, 0.052)
    type.scale.setScalar(0.01)
    function stroke(points: [number, number][], paint = color, counter?: [number, number][]) {
      const shape = new Shape()
      shape.moveTo(...points[0])
      for (const [x, y] of points.slice(1))
        shape.lineTo(x, y)
      if (counter) {
        const hole = new Path()
        hole.moveTo(...counter[0])
        for (const [x, y] of counter.slice(1))
          hole.lineTo(x, y)
        shape.holes.push(hole)
      }
      m.mesh(type, new ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false }), paint, [0, 0, 0])
    }
    if (i) {
      stroke([[-12, -8], [-7, 9], [-3, 9], [2, -8], [-1, -8], [-2, -4], [-8, -4], [-9, -8]], color, [[-7, -1], [-3, -1], [-5, 5]])
      stroke([[12, -3], [5, -3], [6, -5], [11, -5], [11, -8], [5, -8], [2, -5], [2, 1], [5, 4], [10, 4], [12, 1]], ivory, [[5, -1], [9, -1], [9, 1], [5, 1]])
    }
    else {
      stroke([[-11, -8], [-11, 9], [-3, 9], [1, 6], [1, 1], [-3, -2], [-8, -2], [-8, -8]], color, [[-8, 1], [-4, 1], [-2, 3], [-2, 5], [-4, 6], [-8, 6]])
      stroke([[11, 4], [5, 4], [2, 2], [2, -1], [9, -4], [9, -5], [2, -5], [2, -8], [10, -8], [12, -6], [12, -3], [5, 0], [5, 1], [11, 1]], ivory)
    }
    m.batch(type)
    m.batch(tile)
    return tile
  })
  m.box(root, ink, [0, 0.13, 0.124], [0.80, 0.012, 0.006])
  m.beam(root, ink, [-0.38, 0.169, 0.086], [0.065, 0.203, 0.086], 0.014)
  m.beam(root, '#d2dfed', [0.065, 0.203, 0.086], [0.104, 0.206, 0.086], 0.009)
  const card = group(root, 0.445, 0.155, 0.118)
  card.rotation.z = -0.16
  card.scale.setScalar(0.84)
  m.box(card, cream, [0, 0, 0], [0.167, 0.129, 0.014], 0.007)
  m.mesh(card, panel([[-0.073, -0.016], [-0.029, 0.028], [0.004, 0], [0.028, 0.017], [0.067, -0.016]], 0.002), '#97b8b8', [0, 0, 0.008])
  m.mesh(card, bead, '#efb26e', [0.009, 0.03, 0.009], [0.012, 0.012, 0.003])
  for (const [i, color] of ['#dd9077', '#85b7a5', '#e4bd75'].entries())
    m.mesh(card, bead, color, [-0.064 + 0.019 * i, -0.041, 0.009], [0.007, 0.007, 0.003])
  const rose = '#b88478'
  m.box(card, rose, [0.033, -0.044, 0.009], [0.003, 0.016, 0.003])
  for (const x of [0.047, 0.063])
    m.mesh(card, new TorusGeometry(0.006, 0.0015, 5, 10), rose, [x, -0.044, 0.009], [0.84, 1.26, 1])
  m.batch(card)
  trim(card)
  const key = trim(m.box(group(root), new MeshBasicMaterial({ color: '#ffde64' }), [0, 0.13, 0.133], [0.042, 0.042, 0.012]), true)
  key.rotation.z = Math.PI / 4
  return (p: number) => {
    tiles.forEach((tile, i) => {
      const u = smooth((1 - p - i * 0.14) / 0.62)
      tile.position.y = 0.272 + 0.104 * Math.sin(Math.PI * u)
    })
    saiBoard.position.y = 0.56 + 0.042 * Math.sin(Math.PI * p)
    card.position.y = 0.155 + 0.056 * Math.sin(Math.PI * p)
    key.position.x = -0.245 * Math.cos(turn * p)
  }
}

function phpVue(m: Models, root: Group) {
  m.box(root, wood, [0, 0.057, 0], [0.722, 0.114, 0.246], 0.036)
  m.box(root, '#f1be7b', [0, 0.109, 0], [0.728, 0.041, 0.254])
  const php = group(root, -0.171, 0.244)
  m.mesh(php, new CylinderGeometry(1, 1, 1, 24), '#303654', [0, 0, 0], [0.191, 0.06, 0.122]).rotation.x = Math.PI / 2
  m.mesh(php, new CylinderGeometry(1, 1, 1, 24), '#777BB4', [0, 0, 0.033], [0.176, 0.036, 0.106]).rotation.x = Math.PI / 2
  for (const x of [-0.091, 0, 0.091]) {
    const letter = group(php, x, 0, 0.057)
    letter.rotation.z = -0.17
    m.box(letter, ivory, [-0.026, x ? -0.016 : 0.018, 0], [0.019, 0.11, 0.012])
    m.box(letter, ivory, [0, 0.031, 0], [0.062, 0.018, 0.012])
    m.box(letter, ivory, [0.026, 0, 0], [0.019, 0.068, 0.012])
    if (x)
      m.box(letter, ivory, [0, -0.028, 0], [0.062, 0.018, 0.012])
    letter.updateMatrix()
    for (const part of [...letter.children]) {
      part.applyMatrix4(letter.matrix)
      php.add(part)
    }
    php.remove(letter)
  }
  m.batch(php)
  const vue = group(root, 0.2, 0.126)
  m.mesh(vue, panel([[-0.163, 0.282], [0, 0], [0.163, 0.282], [0.1, 0.282], [0, 0.109], [-0.1, 0.282]], 0.07), '#42B883', [0, 0, -0.035])
  m.mesh(vue, panel([[-0.102, 0.282], [0, 0.106], [0.102, 0.282], [0.044, 0.282], [0, 0.206], [-0.044, 0.282]], 0.078), '#35495E', [0, 0, -0.038])
  m.batch(vue)
  return (p: number) => {
    php.rotation.z = 0.32 * p * Math.sin(turn * 2 * p)
    vue.position.y = 0.126 + 0.28 * p * Math.abs(Math.sin(turn * p))
  }
}

function emeraldTrophy(yaw: number) {
  return (m: Models, root: Group) => {
    const trophy = group(root)
    trophy.rotation.y = yaw

    // Celadon jade optical inner core matching the storybook palette without IBL.
    const coreMat = shinyMaterial({
      color: '#1f7a54',
      emissive: '#0c3b28',
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.05,
    }, m.mobile)
    m.box(trophy, coreMat, [0, 0.118, 0], [0.215, 0.185, 0.215], 0.008)

    // Subtle embedded frosted-silver/mint circular magnets inside the acrylic block.
    const magnetMat = shinyMaterial({
      color: '#d4eadf',
      emissive: '#1e4a38',
      emissiveIntensity: 0.08,
      roughness: 0.36,
      metalness: 0.14,
      transparent: true,
      opacity: 0.72,
    }, m.mobile)
    for (const my of [0.075, 0.16]) {
      const sideMag = m.mesh(trophy, new CylinderGeometry(0.032, 0.032, 0.014, 16), magnetMat, [-0.105, my, 0.01])
      sideMag.rotation.z = Math.PI / 2
      sideMag.castShadow = false
    }
    const bottomMag = m.mesh(trophy, new CylinderGeometry(0.044, 0.044, 0.012, 18), magnetMat, [0, 0.025, 0])
    bottomMag.castShadow = false
    const socket = m.mesh(trophy, new CylinderGeometry(0.066, 0.066, 0.012, 20), shinyMaterial({
      color: '#6ec49c',
      emissive: '#1c543b',
      emissiveIntensity: 0.08,
      roughness: 0.26,
      metalness: 0.1,
    }, m.mobile), [0, 0.236, 0])
    socket.castShadow = false

    // Outer translucent celadon acrylic shell.
    const shellMat = shinyMaterial({
      color: '#3fae7a',
      emissive: '#12402c',
      emissiveIntensity: 0.07,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }, m.mobile)
    const shell = trim(m.box(trophy, shellMat, [0, 0.118, 0], [0.265, 0.235, 0.265], 0.01))
    shell.renderOrder = 2

    // Soft jade top-rim highlight frame bars so crystal edges catch the sky without neon glare.
    const rimMat = new MeshBasicMaterial({ color: '#cfeedd', transparent: true, opacity: 0.45 })
    const half = 0.132
    const rimBars = [
      [[0, 0.232, half], [0.268, 0.008, 0.008]],
      [[0, 0.232, -half], [0.268, 0.008, 0.008]],
      [[half, 0.232, 0], [0.008, 0.008, 0.268]],
      [[-half, 0.232, 0], [0.008, 0.008, 0.268]],
    ] as const
    for (const [pos, size] of rimBars)
      trim(m.box(trophy, rimMat, [...pos], [...size]))

    // Warm matte-gold pedestal disc & minimalist standing figurine (low metalness since scene has no IBL).
    const goldMat = shinyMaterial({
      color: '#f2c95a',
      emissive: '#785610',
      emissiveIntensity: 0.18,
      metalness: 0.14,
      roughness: 0.38,
    }, m.mobile)
    m.mesh(trophy, new CylinderGeometry(0.056, 0.058, 0.018, 20), goldMat, [0, 0.244, 0])
    for (const k of [-1, 1]) {
      m.box(trophy, goldMat, [k * 0.014, 0.305, 0], [0.016, 0.105, 0.018], 0.006)
      const arm = m.box(trophy, goldMat, [k * 0.036, 0.394, 0], [0.014, 0.084, 0.016], 0.005)
      arm.rotation.z = k * 0.04
    }
    m.box(trophy, goldMat, [0, 0.398, 0], [0.058, 0.088, 0.026], 0.01)
    m.mesh(trophy, new CylinderGeometry(0.008, 0.009, 0.014, 10), goldMat, [0, 0.448, 0])
    m.ball(trophy, goldMat, [0, 0.474, 0], [0.021, 0.027, 0.021])

    // One tiny quiet sunlight glint star near the top-right shoulder/head.
    const glint = trim(m.mesh(trophy, starGeometry(4), new MeshBasicMaterial({ color: '#fff7be' }), [0.055, 0.465, 0.045]), true)
    return (_p: number, t: number) => {
      const pulse = Math.max(0, Math.sin(t * 2.1 + yaw * 5)) ** 4
      glint.scale.setScalar(0.015 + 0.022 * pulse)
      glint.rotation.z = t * 0.55 + yaw
    }
  }
}

function diyPc(m: Models, root: Group) {
  // Warm peach-wood mini desk stand + lower shelf bar.
  m.box(root, '#c98863', [0, 0.21, 0], [0.88, 0.044, 0.44], 0.014)
  for (const x of [-0.38, 0.38]) {
    for (const z of [-0.16, 0.16])
      m.box(root, '#8f5939', [x, 0.1, z], [0.045, 0.2, 0.045], 0.012)
  }
  m.box(root, '#8f5939', [0, 0.06, -0.14], [0.76, 0.028, 0.032], 0.008)

  // Tiny amber-handled Phillips screwdriver resting on the front edge.
  const driver = group(root, 0.02, 0.244, 0.16)
  driver.rotation.y = 0.28
  m.mesh(driver, new CylinderGeometry(0.018, 0.016, 0.088, 10), '#f59e0b', [-0.04, 0, 0]).rotation.z = Math.PI / 2
  m.mesh(driver, new CylinderGeometry(0.019, 0.019, 0.012, 10), '#223146', [0.002, 0, 0]).rotation.z = Math.PI / 2
  m.mesh(driver, new CylinderGeometry(0.005, 0.005, 0.095, 8), '#cfd9e6', [0.052, 0, 0]).rotation.z = Math.PI / 2
  m.batch(driver)

  // Modern slim widescreen monitor + 65% white mechanical keyboard & mouse.
  m.box(root, '#3a4b61', [-0.17, 0.246, -0.05], [0.16, 0.024, 0.12], 0.008)
  m.box(root, '#3a4b61', [-0.17, 0.34, -0.075], [0.04, 0.18, 0.035], 0.008)
  m.box(root, '#223146', [-0.17, 0.47, -0.05], [0.44, 0.27, 0.038], 0.016)

  const kb = group(root, -0.18, 0.242, 0.065)
  kb.rotation.y = 0.08
  m.box(kb, '#f4f7fb', [0, 0, 0], [0.29, 0.024, 0.105], 0.008)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 9; col++) {
      const isEsc = row === 0 && col === 0
      m.box(kb, isEsc ? '#ff9f5a' : '#d9e4f0', [-0.112 + col * 0.028, 0.016, -0.028 + row * 0.028], [0.022, 0.014, 0.022], 0.003)
    }
  }
  m.batch(kb)
  m.ball(root, '#f4f7fb', [0.02, 0.242, 0.05], [0.028, 0.018, 0.044])

  // White tempered-glass DIY PC tower angled so the cutaway faces the viewer.
  const tower = group(root, 0.24, 0.232, -0.02)
  tower.rotation.y = -0.24
  const chassis = group(tower)
  // Feet, outer top/bottom/rear frame, front bezel pillars & PSU shroud.
  for (const x of [-0.085, 0.085]) {
    for (const z of [-0.13, 0.13])
      m.box(chassis, '#2a3953', [x, 0.012, z], [0.034, 0.024, 0.034], 0.006)
  }
  m.box(chassis, '#f4f7fb', [0, 0.032, 0], [0.22, 0.028, 0.34], 0.009)
  m.box(chassis, '#f4f7fb', [0, 0.415, 0], [0.22, 0.032, 0.34], 0.009)
  m.box(chassis, '#f4f7fb', [0, 0.225, -0.155], [0.22, 0.41, 0.03], 0.008)
  m.box(chassis, '#f4f7fb', [0, 0.225, 0.155], [0.22, 0.41, 0.03], 0.008)
  m.box(chassis, '#1e2a3b', [0.08, 0.225, 0], [0.03, 0.36, 0.29], 0.004)
  m.box(chassis, '#dce4ee', [0, 0.085, 0], [0.18, 0.095, 0.29], 0.008)
  // Chunky horizontal GPU shroud + 4 corner thumbscrews on the glass side.
  m.box(chassis, '#2b3a4f', [0.01, 0.165, 0.03], [0.16, 0.042, 0.13], 0.008)
  for (const y of [0.06, 0.39]) {
    for (const z of [-0.135, 0.135])
      m.ball(chassis, '#cfd9e6', [-0.115, y, z], [0.011, 0.011, 0.008])
  }
  m.batch(chassis)

  // Two spinning RGB cooling fans (front-upper intake & rear exhaust).
  const makeFan = (x: number, y: number, z: number, radius: number, orient: 'x' | 'z') => {
    const fan = group(tower, x, y, z)
    if (orient === 'x')
      fan.rotation.y = Math.PI / 2
    m.mesh(fan, new CylinderGeometry(radius * 0.28, radius * 0.28, 0.02, 12), '#2b3a4f', [0, 0, 0]).rotation.x = Math.PI / 2
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2
      const blade = m.box(fan, '#eef4fa', [Math.cos(a) * radius * 0.52, Math.sin(a) * radius * 0.52, 0], [radius * 0.65, radius * 0.24, 0.012], 0.003)
      blade.rotation.z = a + 0.35
    }
    m.batch(fan)
    return fan
  }
  const fans = [
    makeFan(-0.015, 0.31, -0.118, 0.058, 'z'),
    makeFan(-0.015, 0.29, 0.118, 0.062, 'z'),
  ]

  // Unbatched glowing monitor screen & desktop window glyphs.
  const screenGlow = group(root)
  const screenMat = new MeshBasicMaterial({ color: '#66d1ff' })
  m.box(screenGlow, screenMat, [-0.17, 0.47, -0.029], [0.39, 0.22, 0.008], 0.004)
  m.box(screenGlow, '#fffdf8', [-0.23, 0.485, -0.022], [0.18, 0.12, 0.006], 0.003)
  m.box(screenGlow, '#3f51b5', [-0.23, 0.528, -0.018], [0.18, 0.026, 0.004])
  m.box(screenGlow, '#fffdf8', [-0.075, 0.445, -0.022], [0.095, 0.095, 0.006], 0.003)
  m.ball(screenGlow, '#fffdf8', [-0.085, 0.525, -0.018], [0.032, 0.018, 0.005])
  m.ball(screenGlow, '#fffdf8', [-0.065, 0.532, -0.018], [0.024, 0.022, 0.005])
  trim(screenGlow, true)

  // Unbatched tower RGB accents & translucent tempered-glass cutaway panel.
  const glow = group(tower)
  const rgbA = new MeshBasicMaterial({ color: '#45e5ff' })
  const rgbB = new MeshBasicMaterial({ color: '#c084fc' })
  // CPU cooler glowing ring + 2 vertical RAM light bars + GPU RGB side strip.
  m.mesh(glow, new TorusGeometry(0.044, 0.009, 6, 20), rgbA, [0.042, 0.29, 0.02]).rotation.y = Math.PI / 2
  m.box(glow, rgbB, [0.045, 0.29, -0.052], [0.016, 0.082, 0.011], 0.003)
  m.box(glow, rgbA, [0.045, 0.29, -0.032], [0.016, 0.082, 0.011], 0.003)
  m.box(glow, rgbB, [-0.072, 0.165, 0.03], [0.01, 0.014, 0.118], 0.003)
  // Fan halo rings & top power LED.
  m.mesh(glow, new TorusGeometry(0.06, 0.007, 6, 20), rgbA, [-0.015, 0.31, -0.115])
  m.mesh(glow, new TorusGeometry(0.064, 0.007, 6, 20), rgbB, [-0.015, 0.29, 0.115])
  m.ball(glow, new MeshBasicMaterial({ color: '#52ffa8' }), [0.04, 0.434, 0.125], [0.01, 0.008, 0.01])
  // Translucent tempered-glass side panel enclosing the cutaway.
  m.box(glow, glass('#cceeff', 0.24), [-0.112, 0.225, 0], [0.008, 0.36, 0.29])
  trim(glow, true)

  const paletteA = [new Color('#45e5ff'), new Color('#60a5fa'), new Color('#c084fc'), new Color('#4ade80')]
  const paletteB = [new Color('#c084fc'), new Color('#4ade80'), new Color('#45e5ff'), new Color('#60a5fa')]
  const screenBase = new Color('#66d1ff')
  const screenBright = new Color('#b4ecff')

  return (p: number, t: number, game: Journey) => {
    const spin = t * 2.8 + turn * 3 * smooth(1 - p)
    fans[0].rotation.z = spin
    fans[1].rotation.z = -spin * 1.15
    const cycle = (t * 0.35 + smooth(1 - p)) % 1
    const idx = Math.floor(cycle * paletteA.length) % paletteA.length
    const next = (idx + 1) % paletteA.length
    const blend = cycle * paletteA.length - Math.floor(cycle * paletteA.length)
    const boost = 1 + 0.38 * p + (game.nightMode ? 0.32 : 0)
    rgbA.color.copy(paletteA[idx]).lerp(paletteA[next], blend).multiplyScalar(boost)
    rgbB.color.copy(paletteB[idx]).lerp(paletteB[next], blend).multiplyScalar(boost)
    screenMat.color.copy(screenBase).lerp(screenBright, Math.min(1, p * 0.9 + (game.nightMode ? 0.25 : 0)))
  }
}

function firstFlight(m: Models, root: Group) {
  // Pedestal rim, sky-blue plinth, and brass accent ring.
  m.mesh(root, new CylinderGeometry(0.32, 0.34, 0.045, 24), '#8f5939', [0, 0.0225, 0])
  m.mesh(root, new CylinderGeometry(0.27, 0.30, 0.085, 24), '#2c6fb3', [0, 0.075, 0])
  m.mesh(root, new TorusGeometry(0.272, 0.011, 6, 28), '#f5c15d', [0, 0.115, 0]).rotation.x = Math.PI / 2
  // Layered cream-white cloud puffs resting on top of the plinth.
  m.ball(root, '#fffaf0', [-0.11, 0.155, -0.02], [0.135, 0.072, 0.115])
  m.ball(root, '#f4f9ff', [0.06, 0.148, 0.02], [0.145, 0.065, 0.11])
  m.ball(root, '#fffdf8', [-0.01, 0.192, -0.01], [0.118, 0.068, 0.105])
  m.ball(root, '#edf5ff', [-0.17, 0.142, 0.05], [0.088, 0.048, 0.082])

  // Miniature folded paper plane echoing the 2018 launch and aviation dream.
  const miniPaper = group(root, 0.22, 0.145, 0.13)
  miniPaper.rotation.set(0.12, 0.24, 0.26)
  m.mesh(miniPaper, panel([[0.07, 0], [-0.07, 0.048], [-0.042, 0.004]], 0.006), '#fffdf8', [0, 0.002, 0]).rotation.x = Math.PI / 2
  m.mesh(miniPaper, panel([[0.07, 0], [-0.042, -0.004], [-0.07, -0.048]], 0.006), '#f0f5fc', [0, 0.002, 0]).rotation.x = Math.PI / 2
  m.mesh(miniPaper, panel([[0.07, 0], [-0.042, 0.004], [-0.056, -0.022]], 0.006), '#d9e6f6', [0, -0.004, 0])
  m.mesh(miniPaper, panel([[0.07, 0], [-0.07, 0.048], [-0.064, 0.036]], 0.006), '#1a5fd0', [0, 0.005, 0]).rotation.x = Math.PI / 2
  m.mesh(miniPaper, panel([[0.07, 0], [-0.064, -0.036], [-0.07, -0.048]], 0.006), '#1a5fd0', [0, 0.005, 0]).rotation.x = Math.PI / 2
  m.batch(miniPaper)

  // Translucent contrail, drifting cloud puffs, and golden sparkles kept unbatched.
  const sky = group(root)
  const contrailCurve = new CatmullRomCurve3([
    new Vector3(-0.22, 0.21, -0.03),
    new Vector3(-0.31, 0.40, -0.02),
    new Vector3(-0.24, 0.62, 0),
  ])
  m.mesh(sky, new TubeGeometry(contrailCurve, 24, 0.016, 6, false), glass('#edf7ff', 0.68), [0, 0, 0])
  const puffMat = glass('#ffffff', 0.56)
  const puffs = [0, 1, 2].map(() => m.mesh(sky, bead, puffMat, [0, 0, 0]))
  const sparkMat = new MeshBasicMaterial({ color: '#ffdf73' })
  const sparkGeo = starGeometry(4)
  const sparkles = [
    m.mesh(sky, sparkGeo, sparkMat, [0.34, 0.96, 0.08]),
    m.mesh(sky, sparkGeo, sparkMat, [-0.14, 0.92, 0.14]),
  ]
  trim(sky, true)

  // Miniature 3D civil airliner taking off toward +X.
  const plane = group(root, 0.05, 0.78, 0.02)
  const fuselageProfile = [
    new Vector2(0.0, -0.37),
    new Vector2(0.022, -0.34),
    new Vector2(0.048, -0.25),
    new Vector2(0.066, -0.14),
    new Vector2(0.068, 0.12),
    new Vector2(0.062, 0.22),
    new Vector2(0.044, 0.30),
    new Vector2(0.02, 0.35),
    new Vector2(0.0, 0.37),
  ]
  const fuselage = m.mesh(plane, new LatheGeometry(fuselageProfile, 24), '#fffdf8', [0, 0, 0])
  fuselage.rotation.z = -Math.PI / 2
  // Sky-blue belly fairing and subtle coral-red cheatline stripes.
  m.box(plane, '#2b86e0', [-0.01, -0.048, 0], [0.36, 0.036, 0.095], 0.014)
  for (const k of [-1, 1])
    m.box(plane, '#ef5b5b', [0.01, -0.008, k * 0.061], [0.46, 0.012, 0.008], 0.003)
  // Wraparound cockpit windshield and sky glint.
  m.box(plane, '#1c334f', [0.245, 0.028, 0], [0.072, 0.028, 0.088], 0.012)
  m.box(plane, '#9ee6ff', [0.255, 0.036, 0.041], [0.036, 0.01, 0.006], 0.002)
  // 6 tiny dark-navy passenger cabin windows per side.
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      m.box(plane, '#1c334f', [-0.14 + i * 0.058, 0.014, k * 0.065], [0.022, 0.024, 0.006], 0.003)
  }
  // Swept main wings with slight dihedral, winglets, and twin underwing turbofan nacelles.
  const wingGeo = panel([[0.09, 0], [-0.09, 0], [-0.21, 0.31], [-0.13, 0.31]], 0.018)
  for (const k of [-1, 1]) {
    const wing = group(plane, 0.03, -0.016, k * 0.04)
    const blade = m.mesh(wing, wingGeo, '#eef4fa', [0, 0, 0])
    blade.rotation.x = k > 0 ? Math.PI / 2 - 0.11 : -Math.PI / 2 + 0.11
    // Upward sky-blue winglet at wingtip.
    const winglet = m.mesh(wing, panel([[0, 0], [-0.065, 0], [-0.085, 0.062], [-0.038, 0.062]], 0.01), '#2b86e0', [-0.13, 0.034, k * 0.305])
    winglet.rotation.x = k * -0.18
    // Underwing turbofan nacelle.
    const eng = group(wing, 0.03, -0.034, k * 0.135)
    m.mesh(eng, new CylinderGeometry(0.034, 0.031, 0.125, 14), '#f3f7fc', [0, 0, 0]).rotation.z = -Math.PI / 2
    m.mesh(eng, new TorusGeometry(0.033, 0.007, 6, 16), '#2b86e0', [0.056, 0, 0]).rotation.y = Math.PI / 2
    m.mesh(eng, new CylinderGeometry(0.025, 0.025, 0.014, 12), '#1f2e40', [0.061, 0, 0]).rotation.z = -Math.PI / 2
    m.batch(wing)
  }
  // Swept sky-blue vertical tailfin with coral-red accent on both flanks.
  m.mesh(plane, panel([[-0.18, 0], [-0.33, 0], [-0.38, 0.18], [-0.29, 0.18]], 0.016), '#2b86e0', [0, 0.028, -0.008])
  for (const k of [-1, 1])
    m.mesh(plane, panel([[-0.255, 0.04], [-0.32, 0.04], [-0.345, 0.125], [-0.295, 0.125]], 0.006), '#ff6262', [0, 0.028, k * 0.011])
  // Paired horizontal tailplanes.
  const hTailGeo = panel([[0.04, 0], [-0.04, 0], [-0.095, 0.135], [-0.05, 0.135]], 0.012)
  for (const k of [-1, 1]) {
    const hTail = m.mesh(plane, hTailGeo, '#eef4fa', [-0.295, 0.012, k * 0.024])
    hTail.rotation.x = k > 0 ? Math.PI / 2 - 0.08 : -Math.PI / 2 + 0.08
  }
  m.batch(plane)

  return (p: number, t: number) => {
    const u = smooth(1 - p)
    const lift = p > 0 ? Math.sin(Math.PI * u) : 0
    const bank = p > 0 ? Math.sin(turn * u) * Math.sin(Math.PI * p) : 0
    plane.position.y = 0.78 + 0.034 * Math.sin(t * 2.2) + 0.22 * lift
    plane.position.x = 0.05 + 0.045 * Math.sin(t * 1.1) + 0.06 * lift
    plane.rotation.z = 0.24 + 0.04 * Math.sin(t * 1.9) + 0.18 * lift
    plane.rotation.x = 0.09 * Math.sin(t * 1.5 + 0.6) + 0.34 * bank
    plane.rotation.y = -0.14 + 0.08 * Math.sin(t * 0.9)
    puffs.forEach((puff, i) => {
      const f = (t * 0.55 + i / puffs.length) % 1
      const pos = contrailCurve.getPointAt(1 - f)
      puff.position.copy(pos)
      puff.scale.setScalar((0.022 + 0.034 * f) * (0.55 + 0.45 * Math.sin(Math.PI * f)))
    })
    sparkles.forEach((star, i) => {
      const flare = p > 0 ? Math.sin(Math.PI * p) : 0
      const idle = 0.02 + 0.016 * Math.max(0, Math.sin(t * 2.6 + i * 2.4)) ** 3
      star.scale.setScalar(idle + flare * (0.062 + i * 0.012))
      star.rotation.z = t * 1.4 + i + turn * u
    })
  }
}

function openArtFork(m: Models, root: Group) {
  // Branching stepping-stone side path leading obliquely backward-left toward the fence gap.
  const stones: readonly [number, number, number, string, number][] = [
    [0.14, 0.015, 0.28, '#e6d8be', 0.12],
    [0.03, 0.014, 0.05, '#ddd0b6', 0.11],
    [-0.10, 0.013, -0.18, '#d6c8ad', 0.105],
    [-0.24, 0.012, -0.40, '#e2d4b9', 0.098],
  ]
  for (const [x, y, z, color, r] of stones)
    m.ball(root, color, [x, y, z], [r * 1.18, 0.026, r * 0.9], true)
  // Two tiny mossy/stone verge accents anchoring the fork.
  m.ball(root, '#82b65a', [-0.21, 0.022, 0.14], [0.062, 0.034, 0.054], true)
  m.ball(root, '#c8c0b2', [0.16, 0.018, -0.14], [0.055, 0.024, 0.048], true)

  // Low angled mini wooden fork post with plain directional arrow (zero text).
  m.beam(root, '#8b5636', [0, 0.01, 0], [-0.035, 0.44, -0.02], 0.033)
  m.ball(root, '#f5c15d', [-0.035, 0.455, -0.02], [0.042, 0.034, 0.042])
  const arrow = group(root, -0.024, 0.32, 0.01)
  arrow.rotation.set(0, -0.55, -0.18)
  m.mesh(
    arrow,
    panel([[-0.19, 0], [-0.08, 0.074], [-0.08, 0.046], [0.16, 0.046], [0.16, -0.046], [-0.08, -0.046], [-0.08, -0.074]], 0.032),
    '#c48554',
    [0, 0, -0.016],
  )
  m.ball(arrow, '#f5c15d', [0.02, 0, 0.02], [0.018, 0.018, 0.01])
  m.batch(arrow)

  // Silent 3D OpenArt ▷∞ ribbon emblem kept unbatched for day/night brand tone shift.
  const emblem = group(root, -0.02, 0.72, 0.02)
  const dayColor = new Color('#222630')
  const nightColor = new Color('#f2f5fa')
  const dayEmissive = new Color('#141720')
  const nightEmissive = new Color('#c4d3eb')
  const ribbonMat = shinyMaterial({
    color: dayColor.clone(),
    emissive: dayEmissive.clone(),
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.12,
  }, m.mobile)
  const tubeRadius = 0.021
  const mainPts: [number, number, number][] = [
    [-0.188, 0.095, 0],
    [-0.205, 0.072, 0],
    [-0.205, -0.072, 0],
    [-0.188, -0.096, 0],
    [-0.158, -0.098, 0.004],
    [-0.088, -0.044, 0.014],
    [-0.02, 0.014, 0.016],
    [0.052, 0.078, 0.008],
    [0.118, 0.116, 0],
    [0.194, 0.086, 0],
    [0.226, 0, 0],
    [0.194, -0.086, 0],
    [0.118, -0.116, 0],
    [0.048, -0.082, -0.008],
    [0.012, -0.05, -0.013],
  ]
  const upperLegPts: [number, number, number][] = [
    [-0.188, 0.095, 0],
    [-0.158, 0.098, -0.003],
    [-0.122, 0.07, -0.008],
    [-0.088, 0.042, -0.013],
  ]
  const mainCurve = new CatmullRomCurve3(mainPts.map(pt => new Vector3(...pt)), false, 'centripetal')
  const legCurve = new CatmullRomCurve3(upperLegPts.map(pt => new Vector3(...pt)), false, 'centripetal')
  m.mesh(emblem, new TubeGeometry(mainCurve, 48, tubeRadius, 12, false), ribbonMat, [0, 0, 0])
  m.mesh(emblem, new TubeGeometry(legCurve, 16, tubeRadius, 12, false), ribbonMat, [0, 0, 0])
  const capGeo = new SphereGeometry(tubeRadius, 10, 8)
  for (const pt of [mainPts[0], mainPts[mainPts.length - 1], upperLegPts[upperLegPts.length - 1]])
    m.mesh(emblem, capGeo, ribbonMat, pt)
  trim(emblem, true)

  return (_p: number, t: number, game: Journey) => {
    emblem.position.y = 0.72 + 0.026 * Math.sin(t * 2.1 + 0.8)
    emblem.rotation.y = -0.18 + 0.12 * Math.sin(t * 1.15)
    const night = game.nightMode ? 1 : 0
    ribbonMat.color.copy(dayColor).lerp(nightColor, night)
    ribbonMat.emissive.copy(dayEmissive).lerp(nightEmissive, night)
    ribbonMat.emissiveIntensity = 0.14 + 0.32 * night
  }
}

type AiLogoKind = 'codex' | 'claude' | 'gemini'

function buildGrassNest(m: Models, parent: Group, radius: number) {
  const nest = group(parent)
  const shades = ['#5ca646', '#79c452', '#92d864']
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * turn + (i % 2 ? 0.14 : -0.1)
    const dist = radius * (0.72 + (i % 2) * 0.22)
    const h = 0.14 + (i % 3) * 0.045
    const blade = m.mesh(
      nest,
      panel([[-0.032, 0], [0, h], [0.032, 0]], 0.014),
      shades[i % shades.length],
      [Math.cos(a) * dist, 0.01, Math.sin(a) * dist * 0.65],
    )
    blade.rotation.set(Math.sin(a) > 0 ? 0.28 : -0.2, -a + Math.PI / 2, (i % 2 ? 1 : -1) * 0.24)
  }
  m.ball(nest, '#d9d3c5', [-radius * 0.58, 0.02, radius * 0.42], [0.048, 0.022, 0.04], true)
  // Tiny cream wildflower beside the blades.
  m.beam(nest, '#5ca646', [radius * 0.62, 0, radius * 0.34], [radius * 0.68, 0.11, radius * 0.34], 0.008)
  m.ball(nest, '#fffdf4', [radius * 0.68, 0.115, radius * 0.34], [0.026, 0.018, 0.022], true)
  m.ball(nest, '#ffd85e', [radius * 0.68, 0.128, radius * 0.35], [0.011, 0.009, 0.01], true)
  m.batch(nest)
}

function colorGeometryGradient(geo: BufferGeometry, colorAt: (x: number, y: number, out: Color) => void, alphaAt?: (x: number, y: number, z: number) => number) {
  const pos = geo.attributes.position
  const stride = alphaAt ? 4 : 3
  const colors = new Float32Array(pos.count * stride)
  const tmp = new Color()
  for (let i = 0; i < pos.count; i++) {
    colorAt(pos.getX(i), pos.getY(i), tmp)
    tmp.toArray(colors, i * stride)
    if (alphaAt)
      colors[i * stride + 3] = alphaAt(pos.getX(i), pos.getY(i), pos.getZ(i))
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, stride))
}

function buildCodexEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // 6-lobed scalloped rosette matching assets/codex.svg vertical lavender -> indigo -> sky gradient.
  const shape = new Shape()
  const samples = 72
  const baseR = 0.165
  const lobeAmp = 0.042
  for (let i = 0; i <= samples; i++) {
    const a = (i / samples) * turn
    const r = baseR + lobeAmp * Math.abs(Math.sin(3 * a))
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0)
      shape.moveTo(x, y)
    else
      shape.lineTo(x, y)
  }
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, { depth: 0.056, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 })
  geo.translate(0, 0, -0.028)
  const top = new Color('#c4b5fd')
  const mid = new Color('#818cf8')
  const bot = new Color('#38bdf8')
  colorGeometryGradient(geo, (_x, y, out) => {
    const t = Math.max(0, Math.min(1, (y + 0.21) / 0.42))
    if (t > 0.5)
      out.copy(mid).lerp(top, (t - 0.5) * 2)
    else
      out.copy(bot).lerp(mid, t * 2)
  })
  const shellMat = shinyMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.08,
    emissive: '#2e3660',
    emissiveIntensity: 0.16,
  }, m.mobile)
  m.mesh(mark, geo, shellMat, [0, 0, 0])

  // Dark navy circular inset center.
  m.mesh(mark, new CylinderGeometry(0.118, 0.118, 0.018, 24), '#242938', [0, 0, 0.036]).rotation.x = Math.PI / 2

  // Glowing `>_` terminal prompt on the front face.
  const promptMat = new MeshBasicMaterial({ color: '#e8f5ff' })
  m.beam(mark, promptMat, [-0.068, 0.046, 0.05], [-0.016, 0.004, 0.05], 0.011)
  m.beam(mark, promptMat, [-0.068, -0.038, 0.05], [-0.016, 0.004, 0.05], 0.011)
  m.box(mark, promptMat, [0.038, -0.038, 0.05], [0.072, 0.02, 0.01], 0.004)
  trim(mark, true)
  return {
    node: mark,
    updateGlow: (boost: number) => {
      shellMat.emissiveIntensity = 0.16 + 0.28 * boost
    },
  }
}

function buildClaudeEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // Terracotta starburst matching Claude's official #D97757 mark.
  const burstMat = shinyMaterial({
    color: '#d97757',
    emissive: '#6e2e1a',
    emissiveIntensity: 0.15,
    roughness: 0.38,
    metalness: 0.06,
  }, m.mobile)
  m.mesh(mark, new CylinderGeometry(0.068, 0.068, 0.052, 20), burstMat, [0, 0, 0]).rotation.x = Math.PI / 2
  m.ball(mark, '#f0a384', [0, 0, 0.024], [0.036, 0.036, 0.016])
  const rayOffsets = [0.02, -0.05, 0.06, -0.03, 0.04, -0.06, 0.01, -0.04, 0.05, -0.02, 0.04, -0.05]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * turn + rayOffsets[i]
    const len = i % 2 === 0 ? 0.195 : 0.145
    const w = i % 2 === 0 ? 0.032 : 0.026
    const ray = m.mesh(
      mark,
      panel([[0, -w * 0.55], [len, -w * 0.32], [len + 0.016, 0], [len, w * 0.32], [0, w * 0.55]], 0.044),
      burstMat,
      [0, 0, -0.022],
    )
    ray.rotation.z = a
  }
  trim(mark, true)
  return {
    node: mark,
    updateGlow: (boost: number) => {
      burstMat.emissiveIntensity = 0.15 + 0.32 * boost
    },
  }
}

function buildGeminiEmblem(m: Models, parent: Group) {
  const mark = group(parent)
  // 2025-2026 Google 4-color concave-waist sparkle.
  const shape = new Shape()
  const outer = 0.23
  const waist = 0.042
  shape.moveTo(0, outer)
  shape.quadraticCurveTo(waist, waist, outer, 0)
  shape.quadraticCurveTo(waist, -waist, 0, -outer)
  shape.quadraticCurveTo(-waist, -waist, -outer, 0)
  shape.quadraticCurveTo(-waist, waist, 0, outer)
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, { depth: 0.052, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 })
  geo.translate(0, 0, -0.026)
  const red = new Color('#ea4335')
  const yellow = new Color('#fbbc05')
  const green = new Color('#34a853')
  const blue = new Color('#4285f4')
  colorGeometryGradient(geo, (x, y, out) => {
    const nx = Math.max(-1, Math.min(1, x / outer))
    const ny = Math.max(-1, Math.min(1, y / outer))
    const rightWeight = Math.max(0, Math.min(1, (nx + 0.15) * 1.15))
    const leftBlend = ny >= 0
      ? new Color().copy(yellow).lerp(red, Math.min(1, ny * 1.35 + 0.15))
      : new Color().copy(yellow).lerp(green, Math.min(1, -ny * 1.35 + 0.15))
    out.copy(leftBlend).lerp(blue, rightWeight)
  })
  const starMat = shinyMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.08,
    emissive: '#1e3a6e',
    emissiveIntensity: 0.16,
  }, m.mobile)
  m.mesh(mark, geo, starMat, [0, 0, 0])

  // Tiny companion pale-blue mini sparkle orbiting gently.
  const miniGeo = new ExtrudeGeometry(shape, { depth: 0.02, curveSegments: 8, bevelEnabled: false })
  miniGeo.translate(0, 0, -0.01)
  const miniMat = new MeshBasicMaterial({ color: '#7cc2ff' })
  const mini = m.mesh(mark, miniGeo, miniMat, [0.18, 0.16, 0.02], [0.24, 0.24, 0.45])
  trim(mark, true)
  return {
    node: mark,
    mini,
    updateGlow: (boost: number, t: number) => {
      starMat.emissiveIntensity = 0.16 + 0.34 * boost
      const a = t * 1.35 + 0.7
      mini.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.2 + 0.06, 0.03)
      mini.rotation.z = t * 1.2
    },
  }
}

export function buildAiGrassCharm(m: Models, parent: Group, kind: AiLogoKind, scale = 1): (p: number, t: number, game: Journey) => void {
  const holder = group(parent)
  holder.scale.setScalar(scale)
  buildGrassNest(m, holder, 0.22)
  const badge = group(holder, 0, 0.32, 0.02)
  const built = kind === 'codex'
    ? buildCodexEmblem(m, badge)
    : kind === 'claude'
      ? buildClaudeEmblem(m, badge)
      : buildGeminiEmblem(m, badge)
  const phase = kind === 'codex' ? 0 : kind === 'claude' ? 2.1 : 4.2
  return (p: number, t: number, game: Journey) => {
    const hop = p > 0 ? Math.sin(Math.PI * p) : 0
    badge.position.y = 0.32 + 0.028 * Math.sin(t * 2.1 + phase) + 0.12 * hop
    badge.rotation.y = 0.18 * Math.sin(t * 1.15 + phase) + (p > 0 ? turn * smooth(1 - p) : 0)
    if (kind === 'claude')
      badge.rotation.z = t * 0.28 + 0.16 * hop
    else
      badge.rotation.z = 0.05 * Math.sin(t * 1.6 + phase)
    const boost = Math.min(1, p * 0.9 + (game.nightMode ? 0.55 : 0))
    built.updateGlow(boost, t)
  }
}

function aiCodexClaude(m: Models, root: Group) {
  const nest = group(root)
  // Lush double grass bed holding Codex (left) and Claude (right).
  buildGrassNest(m, nest, 0.38)
  const codexRoot = group(root, -0.22, 0.02, 0.02)
  const claudeRoot = group(root, 0.22, 0.04, -0.02)
  const updateCodex = buildAiGrassCharm(m, codexRoot, 'codex', 0.92)
  const updateClaude = buildAiGrassCharm(m, claudeRoot, 'claude', 0.92)

  // Three tiny cyan/gold sparkle motes rising when poked.
  const motes = group(root)
  const moteGeo = starGeometry(4)
  const sparkles = ['#7ce8ff', '#ffd966', '#c4b5fd'].map((color, i) =>
    m.mesh(motes, moteGeo, new MeshBasicMaterial({ color }), [(i - 1) * 0.22, 0.58, 0.08]),
  )
  trim(motes, true)
  return (p: number, t: number, game: Journey) => {
    updateCodex(p, t, game)
    updateClaude(p, t + 0.4, game)
    sparkles.forEach((star, i) => {
      const burst = p > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.08) / 0.72)) : 0
      star.visible = burst > 0.02
      star.position.y = 0.52 + burst * (0.28 + i * 0.06)
      star.scale.setScalar(burst * 0.056)
      star.rotation.z = t * 2 + i
    })
  }
}

function aiGemini(m: Models, root: Group) {
  buildGrassNest(m, root, 0.3)
  const starRoot = group(root, 0, 0.04, 0)
  const updateGemini = buildAiGrassCharm(m, starRoot, 'gemini', 1.05)

  const motes = group(root)
  const moteGeo = starGeometry(4)
  const sparkles = ['#ea4335', '#fbbc05', '#4285f4'].map((color, i) =>
    m.mesh(motes, moteGeo, new MeshBasicMaterial({ color }), [(i - 1) * 0.2, 0.6, 0.08]),
  )
  trim(motes, true)
  return (p: number, t: number, game: Journey) => {
    updateGemini(p, t, game)
    sparkles.forEach((star, i) => {
      const burst = p > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.08) / 0.72)) : 0
      star.visible = burst > 0.02
      star.position.y = 0.56 + burst * (0.28 + i * 0.05)
      star.scale.setScalar(burst * 0.058)
      star.rotation.z = t * 2.2 + i
    })
  }
}

// Authoritative upstream geometry: YunLeFun/www.yunle.fun/public/ylf-logo.svg (100x70)
// and YunLeFun/icon.svg brand palette (#2563eb + #ffffff).
export function buildYunLeFunLogo(m: Models, root: Group): (p: number, t: number, game: Journey) => void {
  const brandBlue = '#2563eb'
  const deepBlue = '#1d4ed8'
  const white = '#ffffff'

  // Grounded plinth directly under root (merged by makeWorkEggs's m.batch(root)).
  m.box(root, '#8f5939', [0, 0.04, 0], [0.68, 0.08, 0.36], 0.032)
  m.box(root, brandBlue, [0, 0.105, 0], [0.56, 0.055, 0.28], 0.022)
  m.box(root, '#f6d57a', [0, 0.142, 0], [0.46, 0.018, 0.21], 0.008)

  // Soft sky-blue hover ring kept in its own group so batching preserves transparency/glow.
  const ring = group(root, 0, 0.185, 0)
  const ringMat = new MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.62 })
  m.mesh(ring, new TorusGeometry(0.18, 0.01, 6, 28), ringMat, [0, 0, 0]).rotation.x = Math.PI / 2
  trim(ring, true)

  const emblem = group(root, 0, 0.56, 0)
  emblem.name = 'YunLeFunEmblem'
  const s = 0.0068

  // Stepped notched pixel outer housing (100x70 viewBox minus 15x15 corner cutouts).
  const frame = group(emblem)
  m.box(frame, brandBlue, [0, 27.5 * s, 0], [70 * s, 15 * s, 0.11], 0.018)
  m.box(frame, brandBlue, [0, -27.5 * s, 0], [70 * s, 15 * s, 0.11], 0.018)
  m.box(frame, brandBlue, [-42.5 * s, 0, 0], [15 * s, 40 * s, 0.11], 0.018)
  m.box(frame, brandBlue, [42.5 * s, 0, 0], [15 * s, 40 * s, 0.11], 0.018)
  // Crisp white inlaid front notched bezel matching ylf-logo.svg.
  m.box(frame, white, [0, 27.5 * s, 0.052], [68 * s, 11 * s, 0.024], 0.006)
  m.box(frame, white, [0, -27.5 * s, 0.052], [68 * s, 11 * s, 0.024], 0.006)
  m.box(frame, white, [-42.5 * s, 0, 0.052], [11 * s, 38 * s, 0.024], 0.006)
  m.box(frame, white, [42.5 * s, 0, 0.052], [11 * s, 38 * s, 0.024], 0.006)
  // Solid backing plate behind the recessed display so the rear silhouette stays clean.
  m.box(frame, deepBlue, [0, 0, -0.04], [72 * s, 44 * s, 0.032], 0.01)
  m.batch(frame)

  // Recessed glossy brand-blue screen.
  const screenGroup = group(emblem)
  const screenMat = shinyMaterial({
    color: deepBlue,
    emissive: '#1e40af',
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.08,
  }, m.mobile)
  m.box(screenGroup, screenMat, [0, 0, -0.004], [70 * s, 40 * s, 0.088], 0.012)
  trim(screenGroup, true)

  // Left 3D Play Triangle matching ylf-logo.svg: (27.5,25.4737), (44,35), (27.5,44.5263).
  const glyphMat = shinyMaterial({
    color: white,
    emissive: '#60a5fa',
    emissiveIntensity: 0.14,
    roughness: 0.22,
    metalness: 0.04,
  }, m.mobile)
  const play = group(emblem, -14.25 * s, 0, 0.046)
  play.name = 'YunLeFunPlay'
  const tri = new Shape()
  tri.moveTo(-8.25 * s, 9.5263 * s)
  tri.lineTo(8.25 * s, 0)
  tri.lineTo(-8.25 * s, -9.5263 * s)
  tri.closePath()
  const playGeo = new ExtrudeGeometry(tri, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 2,
  })
  m.mesh(play, playGeo, glyphMat, [0, 0, 0])
  trim(play, true)

  // Right 3D Circle Button matching ylf-logo.svg: center (65,35), radius 9.
  const dot = group(emblem, 15 * s, 0, 0.056)
  dot.name = 'YunLeFunDot'
  m.mesh(dot, new CylinderGeometry(9 * s, 9 * s, 0.036, 28), glyphMat, [0, 0, 0]).rotation.x = Math.PI / 2
  m.mesh(dot, new TorusGeometry(9 * s, 0.006, 6, 28), '#93c5fd', [0, 0, 0.014])
  trim(dot, true)

  // Compact unbatched sparkle motes bursting on poke.
  const sparkles = group(root)
  sparkles.name = 'YunLeFunSparkles'
  const moteGeo = starGeometry(4)
  const motes = ['#60a5fa', '#ffe066', '#ffffff', '#38bdf8'].map((color, i) => {
    const mote = m.mesh(sparkles, moteGeo, new MeshBasicMaterial({ color }), [(i - 1.5) * 0.2, 0.65, 0.09])
    mote.scale.setScalar(0.001)
    mote.visible = false
    return mote
  })
  trim(sparkles, true)

  return (p: number, t: number, game: Journey) => {
    const hop = p > 0 ? Math.sin(Math.PI * p) : 0
    const press = p > 0 ? Math.sin(Math.PI * Math.min(1, p * 2.2)) : 0
    emblem.position.y = 0.56 + 0.024 * Math.sin(t * 2.2) + 0.14 * hop
    emblem.rotation.y = 0.14 * Math.sin(t * 1.1) + (p > 0 ? turn * smooth(1 - p) : 0)
    emblem.rotation.z = 0.035 * Math.sin(t * 1.7)

    const breath = 1 + 0.03 * Math.sin(t * 2.8)
    play.position.z = 0.046 + 0.016 * press
    play.scale.setScalar(breath + 0.12 * press)
    dot.position.z = 0.056 + 0.016 * press
    dot.scale.setScalar(1 + 0.03 * Math.sin(t * 2.8 + 1.1) + 0.12 * press)

    const boost = Math.min(1, p * 0.9 + (game.nightMode ? 0.55 : 0))
    screenMat.emissiveIntensity = 0.22 + 0.52 * boost
    glyphMat.emissiveIntensity = 0.14 + 0.34 * boost
    ringMat.opacity = 0.42 + 0.2 * Math.sin(t * 2.4) + 0.36 * hop
    ring.scale.setScalar(1 + 0.18 * hop)

    motes.forEach((mote, i) => {
      const burst = p > 0 ? Math.sin(Math.PI * smooth((1 - p - i * 0.06) / 0.72)) : 0
      mote.visible = burst > 0.02
      if (mote.visible) {
        const dir = i - 1.5
        mote.position.set(dir * (0.19 + 0.06 * burst), 0.74 + burst * (0.2 + (i % 2) * 0.07), 0.09)
        mote.scale.setScalar(burst * 0.05)
        mote.rotation.z = t * 2.4 + i
      }
      else {
        mote.scale.setScalar(0.001)
      }
    })
  }
}

export function makeWorkEggs(m: Models, scene: Group, art?: Art): (game: Journey, t: number) => void {
  const props = [
    ['csPc', -0.74, csPc],
    ['fantasyStar', -0.76, fantasyStar],
    ['doraemon', -0.68, doraemon],
    ['erhu', -0.66, erhu],
    ['clash', -0.62, clash],
    ['adobeDuo', -0.74, adobeDuo],
    ['overwatch', -0.60, overwatch],
    ['phpVue', -0.74, phpVue],
    ['tatami', -0.68, tatami],
    ['yunlefun', -0.72, buildYunLeFunLogo],
    ['rhinoBird', -0.62, rhinoBird],
    ['offerChoice', -0.76, offerChoice],
    ['elementPr', -0.82, element],
    ['sponsors', -0.68, sponsors],
    ['augma', -0.74, augma],
    ['nnrm', -0.74, nnrm],
    ['webResume', -0.72, webResume],
    ['newspaper', -0.66, newspaper],
    ['diyPc', -0.72, diyPc],
    ['pixi', -0.6, pixi],
    ['spine', -0.76, spine],
    ['firstFlight', -0.76, firstFlight],
    ['galacean', -0.76, galacean],
    ['saier', -0.66, saier],
    ['openArtFork', -0.84, openArtFork],
    ['wechatLogo', -0.72, wechat],
    ['wxCheckout', -0.76, checkout],
    ['wxAward1', -0.68, emeraldTrophy(0.32)],
    ['wxAward2', -0.64, emeraldTrophy(-0.26)],
    ['wxIcons', -0.74, icons],
    ['wxMockery', -0.76, mockery],
    ['wxXiaowei', -0.76, kiosk],
    ['aiCodexClaude', -0.72, aiCodexClaude],
    ['aiGemini', -0.72, aiGemini],
    ['yunTodo', -0.60, buildYunTodoStand],
    ['yunPad', -0.64, buildYunPadDiorama],
    ['bbq', -0.66, bbq],
    ['wxAward3', -0.68, emeraldTrophy(0.36)],
  ] as const
  const updates = props.map(([key, z, build]) => {
    const x = propsX[key]
    const ground = floorAt(x, 1)
    const root = group(scene, x, ground, z)
    const animate = build(m, root, art)
    m.batch(root)
    return (game: Journey, t: number) => {
      const visible = inTrailRange(game.x, x)
      root.visible = visible
      if (!visible && game.time > 0)
        return
      const p = key === 'wxAward1' || key === 'wxAward2' || key === 'wxAward3' || key === 'openArtFork'
        ? 0
        : game.pulse(key === 'wechatLogo' ? 'mailbox' : key, key === 'erhu' ? erhuDuration : 1)
      const bounce = p * Math.sin((1 - p) * turn * 2)
      root.scale.set(1 - bounce * 0.065, 1 + bounce * 0.135, 1 - bounce * 0.065)
      if (key === 'wxXiaowei')
        root.position.y = ground + 0.174 * Math.abs(bounce)
      animate(p, t, game)
    }
  })
  // Silent AI logo charms nestled along the front grass verge (late 2025 -> 2026.12).
  const scattered = (
    [
      [31.22, 0.84, 'codex', 0.56, 0.2],
      [32.58, 0.86, 'claude', 0.56, -0.22],
      [36.45, 0.84, 'codex', 0.50, 0.16],
      [36.82, 0.88, 'claude', 0.50, -0.18],
      [39.62, 0.85, 'gemini', 0.58, -0.15],
      [44.18, 0.82, 'codex', 0.46, 0.22],
      [44.44, 0.86, 'claude', 0.46, -0.1],
      [44.70, 0.82, 'gemini', 0.48, -0.2],
    ] as const
  ).map(([x, z, kind, scale, yaw]) => {
    const holder = group(scene, x, floorAt(x, 1), z)
    holder.rotation.y = yaw
    const animate = buildAiGrassCharm(m, holder, kind, scale)
    return { x, holder, animate }
  })
  return (game, t) => {
    for (const update of updates)
      update(game, t)
    for (const charm of scattered) {
      const visible = inTrailRange(game.x, charm.x)
      charm.holder.visible = visible
      if (!visible && game.time > 0)
        continue
      charm.animate(0, t, game)
    }
  }
}
