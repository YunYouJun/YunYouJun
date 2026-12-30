import type { Group } from 'three'
import type { Models } from '../models'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, MeshBasicMaterial } from 'three'
import { group } from '../models'
import { paint } from './ink'
import { surface } from './shape'

function planePin(m: Models, body: Group) {
  const pin = group(body, -0.129, 1.112, 0.272)
  pin.rotation.set(-0.135, -0.41, 0, 'YXZ')
  // Short clasp on the tangent plane of the middle fold.
  m.beam(pin, '#267cca', [-0.01, -0.012, -0.014], [-0.01, -0.012, 0.011], 0.005)
  const tip = [0.079, 0.055, 0.008]
  const edge = [[-0.068, -0.005, 0], [-0.022, -0.017, 0.012], [-0.014, -0.055, 0.004], [0.005, -0.028, 0.012], [0.027, -0.044, 0]]
  const colours = ['#f6fcff', '#267cca', '#58beff', '#d3f3ff']
  for (let i = 0; i < 4; i++) {
    const triangle = new BufferGeometry()
    triangle.setAttribute('position', new Float32BufferAttribute([...tip, ...edge[i], ...edge[i + 1]], 3))
    triangle.computeVertexNormals()
    m.mesh(pin, triangle, colours[i], [0, 0, 0])
  }
  paint(m, pin, { line: 0, light: 0 })
}

export function scarf(m: Models, body: Group) {
  planePin(m, body)
  m.ball(body, '#858d99', [0, 1.14, 0.012], [0.276, 0.056, 0.249])
  m.ball(body, '#777f8c', [0, 1.179, 0.022], [0.188, 0.066, 0.176])
  // Bunch up over the shoulder tape and drape lower across the chest.
  const folds = [
    { drop: 0.087, depth: 0.032, color: '#838995' },
    { drop: 0.046, depth: 0.032, color: '#a1a7b1' },
    { drop: 0.019, depth: 0.015, color: '#bcc2cb' },
  ]
  for (const [i, fold] of folds.entries()) {
    const wrap = surface(14, 56, (j, a, p, tint) => {
      const b = (j - 2) / 10 * Math.PI - Math.PI / 2
      const front = MathUtils.smoothstep(Math.cos(a), 0.24, 0.93)
      const r = 0.269 - i * 0.009 + 0.044 * Math.cos(b)
      const y = 1.134 + 0.021 * i + 0.021 * Math.sin(b)
      const drop = fold.drop - fold.depth * Math.sin(b) + 0.012 * Math.sin(a + i * 2.66)
      p.set(Math.sin(a) * r, y - front * drop, Math.cos(a) * r * (0.86 + 0.09 * front))
      tint.set(fold.color).multiplyScalar(0.84 + 0.16 * Math.sin(b))
    })
    m.mesh(body, wrap, '#fff', [0, 0, 0])
  }
  m.ball(body, '#aaaeb6', [0.27, 1.151, -0.161], [0.069, 0.052, 0.079])

  // Two sine basis shapes make the wave continuous in the game and in GLB
  // clips. Two more shapes stretch it in a gust and sweep it clear of the pack.
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const waves: number[][] = [[], [], [], [], [], []]
  const cut = new Color()
  const rows = 52
  const columns = 12
  for (let i = 0; i <= rows; i++) {
    const u = i / rows
    const phase = u * 9.1
    // Until u = 0.25, x >= 0.29 - 0.009, even as the turn starts.
    // By then z <= -0.553, behind both the grip and the open pocket.
    const free = MathUtils.smoothstep(u, 0.25, 0.65)
    const flutter = u * free
    for (let j = 0; j <= columns; j++) {
      const v = 2 * j / columns - 1
      const hem = i === rows && j % 2 ? 0.064 : 0
      const x = (0.009 + 0.015 * free) * Math.sin(v * 4 + u * 2) + flutter * (v * 0.11 - 0.21)
      const y = v * (0.033 + 0.092 * MathUtils.smoothstep(u, 0.1, 0.66)) + free * (0.12 * u - 0.086 * Math.sin(u * 4))
      const z = -1.46 * u - v * 0.08 * u ** 3 + hem
      positions.push(x, y, z)
      for (let k = 0; k < 4; k++) {
        const a = phase + k * Math.PI / 2
        waves[k].push(0.068 * flutter * (Math.cos(a) * v + Math.sin(a)), 0.136 * flutter * Math.sin(a), 0)
      }
      waves[4].push(0, flutter * 0.171, -flutter * 0.23)
      waves[5].push(u * 0.94, -0.043 * flutter, 0.53 * flutter)
      const stripe = [44, 45, 48, 49].includes(i) || j === 0 || j === columns
      cut.set(stripe ? '#e6e9ed' : '#a7abb0').multiplyScalar((j === 0 || j === columns ? 0.28 : 1) * (0.85 + v * 0.15 + 0.059 * Math.cos(v * 8) + 0.097 * Math.sin(phase - 0.5)))
      colors.push(cut.r, cut.g, cut.b)
      if (i < rows && j < columns) {
        const a = i * (columns + 1) + j
        const b = a + columns + 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = waves.map(data => new Float32BufferAttribute(data, 3))
  const wool = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
  const tail = m.mesh(body, geometry, wool, [0.29, 1.152, -0.19])
  tail.name = 'Scarf'
  return (phase: number, wind: number, turn: number) => {
    const weights = tail.morphTargetInfluences!
    for (let i = 0; i < 4; i++)
      weights[i] = Math.max(0, Math.cos(phase + i * Math.PI / 2))
    weights[4] = wind
    weights[5] = turn
  }
}
