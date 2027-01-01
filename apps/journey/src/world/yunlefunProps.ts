import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { CylinderGeometry, ExtrudeGeometry, MeshBasicMaterial, Shape, TorusGeometry } from 'three'
import { smooth } from '../game/level'
import { eggCream as cream, glass, eggInk as ink, shinyMaterial, trim, eggTurn as turn, eggWood as wood } from './eggMaterial'
import { group } from './models'
import { starGeometry } from './parts'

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
  const s = 0.0058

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
