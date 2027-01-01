import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { Color, ExtrudeGeometry, MathUtils, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three'
import { smooth } from '../game/level'
import { eggBead as bead, colorGeometryGradient, eggCream as cream, frostedGlass, glass, eggInk as ink, shinyMaterial, trim, eggTurn as turn, eggWood as wood } from './eggMaterial'
import { group } from './models'

const amber = '#ff9d3b'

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
