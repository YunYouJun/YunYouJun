import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { Models } from './models'
import { Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, MeshBasicMaterial, Shape, SphereGeometry, TorusGeometry } from 'three'
import { smooth, stations } from '../game/level'
import { inTrailRange } from './cull'
import { group } from './models'
import { halo, panel } from './parts'

function cottage(m: Models, scene: Group) {
  const barn = group(scene, stations.kitchen + 1.19, 0.24, -1.48)
  const oak = '#8d5734'
  const pine = '#c28450'
  const cream = '#ffeec9'
  m.box(barn, oak, [0, 0.074, -0.37], [2.66, 0.148, 1.42], 0.07)
  for (let i = 0; i < 5; i++)
    m.box(barn, i % 2 ? '#ebaf70' : '#e5a163', [0, 0.144, 0.21 - i * 0.28], [2.67, 0.063, 0.28], 0.026)
  m.box(barn, cream, [0, 1.13, -0.964], [2.37, 2, 0.12], 0.035)
  m.box(barn, pine, [-0.13, 1.154, -0.42], [2.72, 0.115, 1.26], 0.04)
  m.mesh(barn, panel([[-1.25, 0], [1.25, 0], [0, 0.54]], 1.23), '#edb071', [0, 2.07, -1.04])
  for (const k of [-1, 1]) {
    m.box(barn, '#efbb7e', [k * 1.147, 1.126, -0.537], [0.087, 1.92, 0.85], 0.038)
    m.box(barn, oak, [k * 1.144, 1.13, 0], [0.126, 1.97, 0.15], 0.041)
    for (let i = 0; i < 4; i++) {
      const x = 0.21 + 0.345 * i
      m.box(barn, i % 2 ? '#d99d45' : '#e8b35a', [k * x, 2.66 - x * 0.427, -0.41], [0.536, 0.201, 1.61], 0.096).rotation.z = -k * 0.404
      for (let j = 0; j < 5; j++)
        m.ball(barn, j % 2 ? '#f2be64' : '#ffce79', [k * (x + j * 0.07 - 0.14), 2.672 - (x + j * 0.07 - 0.14) * 0.427, 0.367], [0.048, 0.081, 0.051])
    }
    m.ball(barn, '#f25447', [k * 0.053, 2.236, 0.215], [0.074, 0.125, 0.04]).rotation.z = -k * 0.64
  }
  m.box(barn, '#ffcf73', [0, 2.665, -0.41], [0.32, 0.221, 1.71], 0.11)
  for (let i = 0; i < 3; i++)
    m.box(barn, '#b96342', [-0.78, 2.41 + i * 0.155, -0.58], [0.305, 0.157, 0.324], 0.035)
  m.box(barn, cream, [-0.78, 2.837, -0.58], [0.39, 0.112, 0.404], 0.045)

  // Loft and ladder landing
  m.box(barn, oak, [-0.39, 1.28, -0.37], [1.17, 0.14, 0.69], 0.054)
  m.box(barn, '#fff9ee', [-0.39, 1.375, -0.37], [1.14, 0.12, 0.67], 0.06)
  m.box(barn, '#f14e46', [-0.26, 1.42, -0.367], [0.88, 0.144, 0.686], 0.07)
  m.ball(barn, '#fff8df', [-0.795, 1.465, -0.35], [0.174, 0.089, 0.287])
  m.box(barn, oak, [0.044, 1.769, -0.873], [0.54, 0.391, 0.08], 0.033)
  m.box(barn, '#83cfff', [0.044, 1.769, -0.828], [0.453, 0.304, 0.03])
  m.ball(barn, '#ffdc69', [0.158, 1.823, -0.802], [0.063, 0.063, 0.02])
  m.ball(barn, '#ffffff', [-0.03, 1.72, -0.802], [0.123, 0.041, 0.023])
  m.box(barn, pine, [0.729, 1.519, -0.534], [0.543, 0.62, 0.48], 0.04)
  for (const k of [-1, 1]) {
    m.box(barn, '#efb777', [0.729 + k * 0.121, 1.519, -0.283], [0.229, 0.538, 0.04], 0.019)
    m.ball(barn, oak, [0.729 + k * 0.061, 1.52, -0.246], [0.029, 0.029, 0.023])
    const x = -1.332 + k * 0.145
    m.beam(barn, oak, [x - 0.32, 0, 0.305], [x, 1.24, 0.18], 0.036)
    m.beam(barn, pine, [x, 1.18, -0.1], [x, 1.474, -0.1], 0.034)
  }
  m.box(barn, pine, [-1.33, 1.47, -0.1], [0.42, 0.065, 0.09], 0.03)
  for (let i = 1; i <= 6; i++)
    m.box(barn, '#e9a863', [-1.652 + 0.048 * i, i * 0.186, 0.305 - i * 0.019], [0.321, 0.051, 0.088], 0.02)

  // Arched window and miniature collection
  for (const [r, z, color] of [[0.31, -0.874, oak], [0.26, -0.837, '#89dcff']] as const) {
    m.ball(barn, color, [-0.581, 0.745, z], [r, r, 0.034])
    m.box(barn, color, [-0.581, 0.591, z], [2 * r, 0.31, 0.067])
  }
  m.box(barn, '#ffffff', [-0.581, 0.722, -0.793], [0.036, 0.572, 0.035])
  m.box(barn, '#ffffff', [-0.581, 0.726, -0.793], [0.534, 0.034, 0.035])
  m.box(barn, pine, [-0.581, 0.423, -0.78], [0.71, 0.07, 0.21], 0.031)
  m.box(barn, '#955331', [0.61, 0.607, -0.832], [0.97, 0.858, 0.117], 0.027)
  const pastels = ['#ff95ac', '#83d7ff', '#ffd04e', '#7ce1ad']
  for (let row = 0; row < 3; row++) {
    const y = 0.23 + row * 0.273
    m.box(barn, pine, [0.61, y, -0.633], [0.99, 0.055, 0.42], 0.022)
    for (let i = 0; i < 4; i++) {
      const x = 0.26 + i * 0.231
      m.ball(barn, pastels[(i + row) % 4], [x, y + 0.123, -0.544], [0.084, 0.104, 0.078])
      m.ball(barn, cream, [x - 0.023, y + 0.154, -0.475], [0.021, 0.021, 0.013])
    }
  }
  m.beam(barn, oak, [-0.135, 0.16, -0.13], [-0.135, 0.429, -0.13], 0.091)
  m.beam(barn, pine, [-0.135, 0.404, -0.13], [-0.135, 0.485, -0.13], 0.31)
  m.ball(barn, cream, [-0.135, 0.523, -0.13], [0.116, 0.065, 0.116])
  m.ball(barn, '#ffae37', [-0.135, 0.574, -0.13], [0.096, 0.024, 0.096])

  m.beam(barn, '#7d4e31', [1.6, 0, -0.39], [1.633, 1.37, -0.39], 0.116)
  for (const [x, y, r] of [[1.64, 1.515, 0.416], [1.42, 1.23, 0.277], [1.934, 1.226, 0.316]]) {
    m.ball(barn, '#6ab838', [x, y, -0.39], [r, r, r])
    m.ball(barn, '#8fd447', [x - 0.042, y + 0.104, -0.34], [r * 0.853, r * 0.795, r * 0.867])
    m.ball(barn, '#ee4442', [x + 0.078, y, r - 0.414], [0.074, 0.083, 0.075])
  }
  for (const y of [0.736, 1.041])
    m.box(barn, oak, [-0.883, y, -0.109], [0.211, 0.078, 0.213], 0.038)
  m.batch(barn)
  const lamp = new MeshBasicMaterial({ color: '#ffd97a' })
  m.box(barn, lamp, [-0.883, 0.89, -0.109], [0.176, 0.269, 0.17], 0.064).userData.keepColor = true
  const glow = halo(m, barn, -0.883, 0.89, 0.58, '#ffb542')
  glow.position.z = 0.042
  glow.userData.keepColor = true
  return { barn, glow }
}

function chick(m: Models, parent: Group) {
  const bird = group(parent)
  const body = group(bird, 0, 0.47)
  const eyes = group(body, 0, 0.124, 0.298)
  const smile = group(body, 0, 0.124, 0.298)
  const ink = '#332227'
  const orange = '#ff9c1e'

  // Taper a single sphere towards the crown. Bake the blush into the down
  // so it follows the curved cheeks even in the shallow diary relief.
  const down = new SphereGeometry(1, m.mobile ? 28 : 64, m.mobile ? 18 : 40)
  const pos = down.attributes.position
  const white = new Color('#ffffff')
  const cream = new Color('#fff4ef')
  const pink = new Color('#ff9ca7')
  const tint = new Color()
  const colours = []
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const width = 1 - 0.14 * y
    const x = pos.getX(i) * width
    const z = pos.getZ(i) * width
    pos.setXYZ(i, x, y, z)
    tint.copy(white).lerp(cream, smooth(0.42 - y))
    if (z > 0) {
      const cheek = ((Math.abs(x) - 0.51) / 0.21) ** 2 + ((y - 0.135) / 0.105) ** 2
      tint.lerp(pink, Math.exp(-cheek * 1.5))
    }
    colours.push(tint.r, tint.g, tint.b)
  }
  down.computeVertexNormals()
  down.setAttribute('color', new Float32BufferAttribute(colours, 3))
  m.mesh(body, down, '#ffffff', [0, 0, 0], [0.377, 0.41, 0.349])

  m.ball(body, '#ec3939', [-0.089, 0.414, -0.008], [0.058, 0.076, 0.059]).rotation.z = 0.55
  m.ball(body, '#ec3939', [0.057, 0.413, -0.014], [0.061, 0.069, 0.058]).rotation.z = -0.48
  m.ball(body, '#f54d47', [-0.019, 0.447, 0.023], [0.071, 0.099, 0.074]).rotation.z = 0.24
  const bill = new Shape()
  bill.moveTo(-0.05, 0)
  bill.lineTo(0, 0.034)
  bill.lineTo(0.05, 0)
  bill.lineTo(0, -0.039)
  bill.closePath()
  m.mesh(body, new ExtrudeGeometry(bill, { depth: 0.024, bevelSize: 0.012, bevelThickness: 0.027, bevelSegments: 3 }), '#ffb52b', [0, 0.063, 0.349])

  const arc = new TorusGeometry(0.041, 0.011, 6, 16, Math.PI)
  const wings = [-1, 1].map((k) => {
    m.ball(eyes, ink, [k * 0.132, 0, 0], [0.036, 0.046, 0.028])
    m.ball(eyes, '#ffffff', [k * 0.132 - 0.009, 0.015, 0.024], [0.011, 0.013, 0.007])
    const lid = m.mesh(smile, arc, ink, [k * 0.132, -0.009, 0.012], [1, 0.71, 1])
    lid.rotation.y = k * 0.36

    const x = k * 0.133
    m.ball(bird, orange, [x, 0.077, 0], [0.042, 0.068, 0.047])
    m.ball(bird, orange, [x, 0.034, 0.041], [0.077, 0.034, 0.091])
    for (const toe of [-1, 0, 1])
      m.ball(bird, orange, [x + toe * 0.044, 0.026, 0.102], [0.036, 0.026, toe ? 0.047 : 0.062]).rotation.y = toe * 0.31

    const wing = group(body, k * 0.319, 0.012, 0.058)
    m.ball(wing, '#fffdf8', [k * 0.022, -0.088, 0], [0.09, 0.154, 0.107])
    m.batch(wing)
    return wing
  })
  m.batch(eyes)
  m.batch(smile)
  m.batch(body)
  m.batch(bird)

  function blink(t: number, happy = false) {
    smile.visible = happy
    eyes.visible = !happy
    eyes.scale.y = 1 - 0.93 * smooth(1 - Math.abs(t % 3.33 - 3.18) / 0.105)
  }
  return { bird, body, blink, wings }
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
  portrait.bird.position.set(0.536, -0.51, -0.245)
  portrait.bird.rotation.y = Math.PI
  portrait.bird.scale.set(1, 1, 0.21)
  m.batch(book)
  m.batch(cover)
  return (game: Journey, t: number) => {
    const visible = inTrailRange(game.x, stations.diary + 2.5)
    book.visible = visible
    if (!visible && game.time > 0)
      return
    const f = smooth((game.x - stations.diary) / 1.12)
    // The hinge swings the front cover from the right page to the left.
    cover.position.z = 0.21
    cover.rotation.y = -0.11 - f * (Math.PI - 0.36)
    portrait.bird.visible = f > 0.45
    book.rotation.z = 0.058 * Math.sin(t * 2.3)
    book.position.y = 2.13 + 0.079 * Math.cos(t * 2.3)
    book.position.x = stations.diary + 2.08 + f * 1.106
    portrait.blink(t)
    portrait.body.rotation.z = 0.18 * Math.cos(t * 3.5)
  }
}

function owned(mesh: ReturnType<Models['mesh']>) {
  mesh.userData.ownedGeo = true
  return mesh
}

function dishPlate(m: Models, parent: Group, x: number, y: number, z: number, radius: number, color = '#fffdf8', rim = '#f2be52') {
  owned(m.mesh(parent, new CylinderGeometry(radius, radius * 0.82, 0.018, 16), color, [x, y + 0.009, z]))
  owned(m.mesh(parent, new TorusGeometry(radius * 0.96, 0.005, 5, 16), rim, [x, y + 0.018, z])).rotation.x = Math.PI / 2
}

function bowl(m: Models, parent: Group, x: number, y: number, z: number, chopstickAngle: number) {
  owned(m.mesh(parent, new CylinderGeometry(0.044, 0.025, 0.036, 12), '#d9383a', [x, y + 0.018, z]))
  owned(m.mesh(parent, new TorusGeometry(0.043, 0.005, 5, 12), '#f6c453', [x, y + 0.036, z])).rotation.x = Math.PI / 2
  m.ball(parent, '#fffaf0', [x, y + 0.036, z], [0.038, 0.019, 0.038])
  const sticks = group(parent, x, y + 0.044, z)
  sticks.rotation.y = chopstickAngle
  for (const dz of [-0.011, 0.011])
    m.beam(sticks, '#eec27a', [-0.056, 0, dz + 0.046], [0.056, 0.004, dz + 0.046], 0.004)
  m.batch(sticks)
}

function feastTable(m: Models, scene: Group) {
  const table = group(scene, stations.kitchen - 0.44, 0.24, -0.68)
  table.name = 'manor-feast'
  const oak = '#86482c'
  const gold = '#f6c453'
  const crimson = '#c7282e'

  // Pedestal, 4 splayed legs with brass feet, crimson tablecloth and pleated folds.
  m.beam(table, oak, [0, 0.05, 0], [0, 0.27, 0], 0.052)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4
    const cx = Math.cos(a)
    const cz = Math.sin(a)
    m.beam(table, oak, [cx * 0.04, 0.14, cz * 0.04], [cx * 0.27, 0.014, cz * 0.27], 0.024)
    m.ball(table, gold, [cx * 0.27, 0.015, cz * 0.27], [0.029, 0.015, 0.029])
  }
  owned(m.mesh(table, new CylinderGeometry(0.415, 0.44, 0.14, 24), crimson, [0, 0.29, 0]))
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12
    const fold = m.box(table, '#b11f26', [Math.cos(a) * 0.422, 0.285, Math.sin(a) * 0.422], [0.036, 0.132, 0.026], 0.01)
    fold.rotation.y = -a + Math.PI / 2
  }
  owned(m.mesh(table, new TorusGeometry(0.415, 0.011, 6, 28), gold, [0, 0.362, 0])).rotation.x = Math.PI / 2
  owned(m.mesh(table, new TorusGeometry(0.436, 0.009, 6, 28), gold, [0, 0.222, 0])).rotation.x = Math.PI / 2
  owned(m.mesh(table, new CylinderGeometry(0.412, 0.415, 0.042, 28), '#d62f35', [0, 0.352, 0]))

  // Two rice bowls with chopsticks: left for the guest, right for the chick.
  bowl(m, table, -0.33, 0.373, 0.06, 0.42)
  bowl(m, table, 0.33, 0.373, -0.04, -0.58)

  // Miniature round guest stool tucked on the left edge.
  const stool = group(table, -0.47, 0, -0.04)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.35
    m.beam(stool, oak, [Math.cos(a) * 0.045, 0.19, Math.sin(a) * 0.045], [Math.cos(a) * 0.095, 0.008, Math.sin(a) * 0.095], 0.015)
  }
  owned(m.mesh(stool, new CylinderGeometry(0.105, 0.1, 0.032, 16), '#b87646', [0, 0.21, 0]))
  m.ball(stool, '#db3b3f', [0, 0.23, 0], [0.092, 0.022, 0.092])
  m.ball(stool, gold, [0, 0.248, 0], [0.015, 0.008, 0.015])
  m.batch(stool)

  // Slim wooden lantern stand rising behind the left edge.
  m.beam(table, oak, [-0.35, 0.008, -0.25], [-0.35, 1.06, -0.25], 0.019)
  m.ball(table, gold, [-0.35, 0.02, -0.25], [0.032, 0.018, 0.032])
  m.beam(table, oak, [-0.35, 1.04, -0.25], [-0.21, 1.09, -0.2], 0.015)
  m.ball(table, gold, [-0.21, 1.09, -0.2], [0.022, 0.022, 0.022])
  m.batch(table)

  // Hanging miniature red lantern.
  const lantern = group(table, -0.21, 1.08, -0.2)
  m.beam(lantern, gold, [0, 0, 0], [0, -0.1, 0], 0.005)
  owned(m.mesh(lantern, new CylinderGeometry(0.044, 0.052, 0.02, 12), gold, [0, -0.105, 0]))
  owned(m.mesh(lantern, new CylinderGeometry(0.048, 0.04, 0.02, 12), gold, [0, -0.255, 0]))
  m.beam(lantern, '#d62f35', [0, -0.265, 0], [0, -0.305, 0], 0.012)
  m.batch(lantern)
  const lanternBody = m.ball(lantern, new MeshBasicMaterial({ color: '#ff5a43' }), [0, -0.18, 0], [0.092, 0.082, 0.092])
  lanternBody.userData.keepColor = true
  const lanternGlow = halo(m, lantern, 0, -0.18, 0.44, '#ff9848', -0.11)
  lanternGlow.userData.keepColor = true

  // Rotating lazy-susan turntable carrying the centerpiece hotpot and 4 New Year dishes.
  const turntable = group(table, 0, 0.382, 0)
  turntable.name = 'manor-turntable'
  owned(m.mesh(turntable, new CylinderGeometry(0.28, 0.285, 0.022, 24), '#fff5df', [0, 0.011, 0]))
  owned(m.mesh(turntable, new TorusGeometry(0.282, 0.007, 5, 24), '#f4bd4d', [0, 0.022, 0])).rotation.x = Math.PI / 2

  // Centerpiece: copper-gold family hotpot.
  const potY = 0.022
  owned(m.mesh(turntable, new CylinderGeometry(0.084, 0.072, 0.068, 16), '#d98c2e', [0, potY + 0.034, 0]))
  owned(m.mesh(turntable, new TorusGeometry(0.084, 0.009, 5, 16), gold, [0, potY + 0.068, 0])).rotation.x = Math.PI / 2
  for (const s of [-1, 1])
    owned(m.mesh(turntable, new TorusGeometry(0.018, 0.006, 5, 10), gold, [s * 0.09, potY + 0.044, 0])).rotation.x = Math.PI / 2
  owned(m.mesh(turntable, new CylinderGeometry(0.075, 0.075, 0.012, 16), '#e04628', [0, potY + 0.058, 0]))
  for (const [bx, bz] of [[-0.028, 0.02], [0.026, -0.018]])
    m.ball(turntable, '#ad4b27', [bx, potY + 0.072, bz], [0.02, 0.018, 0.02])
  m.ball(turntable, '#68be42', [-0.03, potY + 0.069, -0.025], [0.024, 0.011, 0.018]).rotation.y = 0.5
  m.box(turntable, '#fff7df', [0.028, potY + 0.069, 0.026], [0.022, 0.016, 0.022], 0.004)
  m.beam(turntable, '#ff2f2f', [-0.01, potY + 0.076, 0.004], [0.022, potY + 0.08, -0.006], 0.006)

  const dishR = 0.192
  // 1. 年年有余 · 清蒸全鱼 (celadon oval platter + golden steamed fish).
  const fishAngle = 0.42
  const fish = group(turntable, Math.cos(fishAngle) * dishR, 0.022, Math.sin(fishAngle) * dishR)
  fish.rotation.y = -fishAngle + Math.PI / 2
  m.ball(fish, '#d9f0ec', [0, 0.009, 0], [0.088, 0.011, 0.052])
  m.ball(fish, '#e89a42', [-0.008, 0.024, 0], [0.058, 0.016, 0.027])
  m.ball(fish, '#f8cc74', [-0.004, 0.033, 0], [0.044, 0.01, 0.018])
  m.mesh(fish, panel([[0, 0], [0.032, 0.02], [0.024, 0], [0.032, -0.02]], 0.008), '#e89a42', [0.042, 0.022, -0.004]).rotation.x = Math.PI / 2
  m.ball(fish, '#332227', [-0.048, 0.031, 0.014], [0.005, 0.005, 0.005])
  m.beam(fish, '#5ca842', [-0.026, 0.043, 0.005], [0.016, 0.043, -0.008], 0.004)
  m.ball(fish, '#e93832', [0.006, 0.044, 0.008], [0.007, 0.004, 0.007])
  m.batch(fish)

  // 2. 招财元宝饺子 (5 plump crescent dumplings circling a dark soy-sauce dish).
  const dumplingAngle = 2.02
  const dx = Math.cos(dumplingAngle) * dishR
  const dz = Math.sin(dumplingAngle) * dishR
  dishPlate(m, turntable, dx, 0.022, dz, 0.068)
  owned(m.mesh(turntable, new CylinderGeometry(0.019, 0.016, 0.012, 10), '#3d241c', [dx, 0.042, dz]))
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5
    const gx = dx + Math.cos(a) * 0.041
    const gz = dz + Math.sin(a) * 0.041
    const body = m.ball(turntable, '#ffebb9', [gx, 0.046, gz], [0.019, 0.013, 0.012])
    body.rotation.y = -a + Math.PI / 2
    const crest = m.ball(turntable, '#f6ce7a', [gx, 0.056, gz], [0.015, 0.006, 0.005])
    crest.rotation.y = -a + Math.PI / 2
  }

  // 3. 四喜丸子 (4 glazed meatballs nestled on bok choy leaves).
  const meatballAngle = 3.6
  const mx = Math.cos(meatballAngle) * dishR
  const mz = Math.sin(meatballAngle) * dishR
  dishPlate(m, turntable, mx, 0.022, mz, 0.066)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4
    const lx = mx + Math.cos(a) * 0.038
    const lz = mz + Math.sin(a) * 0.038
    const leaf = m.ball(turntable, '#63b842', [lx, 0.043, lz], [0.022, 0.006, 0.014])
    leaf.rotation.y = -a
    const bx = mx + Math.cos(a) * 0.024
    const bz = mz + Math.sin(a) * 0.024
    m.ball(turntable, '#a53c20', [bx, 0.057, bz], [0.021, 0.019, 0.021])
    m.ball(turntable, '#d4673d', [bx - 0.006, 0.07, bz + 0.006], [0.007, 0.005, 0.007])
  }

  // 4. 大吉大利 · 金桔果盘 (crimson gold-rimmed tray with a 3+1 tangerine pyramid).
  const orangeAngle = 5.18
  const ox = Math.cos(orangeAngle) * dishR
  const oz = Math.sin(orangeAngle) * dishR
  dishPlate(m, turntable, ox, 0.022, oz, 0.064, '#d9383a', gold)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3
    m.ball(turntable, i % 2 ? '#ffa834' : '#ff8e22', [ox + Math.cos(a) * 0.022, 0.054, oz + Math.sin(a) * 0.022], [0.022, 0.019, 0.022])
  }
  m.ball(turntable, '#ff9824', [ox, 0.082, oz], [0.022, 0.019, 0.022])
  m.ball(turntable, '#4d9f3a', [ox + 0.009, 0.1, oz], [0.012, 0.004, 0.007]).rotation.z = 0.42
  m.batch(turntable)

  // Soft rising steam puffs above the hotpot.
  const steam = [0, 1, 2].map(() => m.ball(table, '#fff9ef', [0, 0.51, 0], [0.032, 0.048, 0.032]))

  // Cook tomato-and-egg plate resting on the front-right rim of the reunion table.
  const plate = group(table, 0.25, 0.39, 0.21)
  m.ball(plate, '#a6defb', [0, 0, 0], [0.43, 0.094, 0.29])
  const supper = group(plate)
  for (let i = 0; i < 8; i++)
    m.ball(supper, i % 2 ? '#ff4231' : '#fed049', [0.243 * Math.cos(i * 2.4), 0.112, 0.128 * Math.sin(i * 2.4)], [0.105, 0.109, 0.092])
  m.batch(supper)
  m.batch(plate)

  return { table, turntable, lantern, lanternGlow, steam, plate, supper }
}

export function makeManor(m: Models, scene: Group) {
  const yard = group(scene)
  const { barn, glow } = cottage(m, yard)
  const { bird, body, blink, wings } = chick(m, yard)
  const turnPage = diary(m, scene)
  const { table, turntable, lantern, lanternGlow, steam, plate, supper } = feastTable(m, yard)
  const egg = group(yard, stations.kitchen + 1.36, 0.56, -0.62)
  m.ball(egg, '#fffbe6', [0, 0, 0], [0.214, 0.278, 0.19])
  for (const k of [-1, 1])
    m.ball(egg, '#ff4750', [k * 0.039, 0, 0.19], [0.053, 0.091, 0.029]).rotation.z = -k * 0.62
  m.batch(egg)
  let lastPoke: number | undefined
  let spinBase = 0
  return (game: Journey, t: number) => {
    turnPage(game, t)
    const visible = inTrailRange(game.x, stations.kitchen + 0.8)
    yard.visible = visible
    if (!visible && game.time > 0)
      return
    if (game.time === 0) {
      lastPoke = undefined
      spinBase = 0
    }
    const pokedAt = game.pokes.get('chick')
    if (pokedAt !== undefined && pokedAt !== lastPoke) {
      lastPoke = pokedAt
      spinBase += Math.PI * 1.25
    }
    const built = smooth((game.x - stations.manor + 1.86) / 2.93)
    const serving = smooth((game.x - stations.manor - 0.04) / 1.35)
    const bite = smooth((game.x - stations.kitchen + 2.68) / 1.28)
    const peck = Math.sin(Math.PI * bite)
    const fed = smooth((game.x - stations.kitchen + 1.78) / 0.94)
    supper.scale.setScalar(1 - 0.78 * bite)
    supper.position.set(0.48 * peck, 0.42 * peck, -0.22 * peck)
    const pulse = game.pulse('chick', 1.1)
    const beat = (1 - pulse) * Math.PI
    const joy = smooth(pulse * 3) * smooth((1 - pulse) * 10)
    const jump = Math.abs(Math.sin(beat * 2)) * pulse
    egg.scale.setScalar(Math.max(fed, joy))
    egg.position.y = 0.57 + 0.54 * Math.sin(fed * Math.PI) + fed * (0.15 + Math.cos(t * 3.2) * 0.059) + 0.29 * jump
    blink(t, joy > 0.25 || peck > 0.72)
    const read = smooth((game.x - stations.kitchen + 0.81) / 1.8)
    barn.scale.setScalar(1.06 * built)
    table.scale.setScalar(built)
    turntable.rotation.y = t * 0.22 + spinBase * smooth(1 - pulse)
    lantern.rotation.z = 0.08 * Math.sin(t * 2.4) + 0.26 * pulse * Math.sin((1 - pulse) * Math.PI * 4)
    lanternGlow.material.opacity = (game.nightMode ? 0.85 : 0.28) + 0.25 * pulse + 0.05 * Math.sin(t * 4.5)
    steam.forEach((puff, i) => {
      const f = (t * 0.65 + i / 3) % 1
      puff.position.set(0.055 * Math.sin(i * 2.1 + f * 3.2), 0.51 + f * 0.24, 0.03 * Math.cos(i * 1.7 + f * 2.4))
      puff.scale.setScalar(Math.sin(Math.PI * f) * (0.032 + 0.018 * pulse))
    })
    glow.material.opacity = (game.nightMode ? 0.82 : 0.24) + 0.04 * Math.sin(t * 5)
    plate.scale.setScalar(0.68 * serving)
    plate.position.y = 0.39 + 0.55 * Math.sin(serving * Math.PI)
    bird.position.set(stations.kitchen + 0.53, 0.24 + 0.52 * jump, -0.74)
    bird.rotation.y = (-0.34 - 0.48 * peck + 0.69 * read) * (1 - joy)
    body.rotation.x = 0.46 * peck - 0.13 * jump
    body.rotation.z = 0.085 * Math.cos(t * 2.27) + 0.28 * joy * Math.sin(beat * 3)
    for (const [i, wing] of wings.entries())
      wing.rotation.z = (i * 2 - 1) * (0.19 + 0.09 * Math.sin(t * 4.8) + joy * (0.83 + 0.59 * Math.sin(beat * 12)))
  }
}
