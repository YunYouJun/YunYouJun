import type { Group } from 'three'
import type { Models } from '../models'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshBasicMaterial } from 'three'
import { group } from '../models'
import { paint } from './ink'
import { surface } from './shape'

function planePin(m: Models, body: Group) {
  const pin = group(body, -0.138, 1.122, 0.25)
  pin.rotation.y = -0.43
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
  m.ball(body, '#858d99', [0, 1.174, 0], [0.275, 0.134, 0.246])
  // Overlapping, tilted wool folds, darker at the lower seam.
  for (let i = 0; i < 3; i++) {
    const wrap = surface(10, 44, (j, a, p, tint) => {
      const b = j / 10 * Math.PI - Math.PI / 2
      const r = 0.249 - i * 0.009 + 0.051 * Math.cos(b)
      const y = 1.105 + 0.057 * i + 0.061 * Math.sin(b)
      p.set(Math.sin(a) * r, y + Math.sin(a + i * 2.66) * 0.043 - 0.033 * Math.cos(a), Math.cos(a) * r * 0.92)
      tint.set(['#838995', '#a1a7b1', '#bcc2cb'][i]).multiplyScalar(0.84 + 0.16 * Math.sin(b))
    })
    m.mesh(body, wrap, '#fff', [0, 0, 0])
  }
  m.ball(body, '#aaaeb6', [0.144, 1.153, -0.204], [0.115, 0.105, 0.106])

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
    for (let j = 0; j <= columns; j++) {
      const v = 2 * j / columns - 1
      const hem = i === rows && j % 2 ? 0.064 : 0
      const x = 0.024 * Math.sin(v * 4 + u * 2) - 0.09 * u + v * 0.11 * u
      const y = v * (0.081 + u * 0.044) + 0.12 * u - 0.086 * Math.sin(u * 4)
      const z = -1.46 * u - v * 0.08 * u ** 3 + hem
      positions.push(x, y, z)
      for (let k = 0; k < 4; k++) {
        const a = phase + k * Math.PI / 2
        waves[k].push(0.068 * u * (Math.cos(a) * v + Math.sin(a)), 0.136 * u * Math.sin(a), 0)
      }
      waves[4].push(0, u * 0.171, -u * 0.23)
      waves[5].push(u * 1.035, -0.043 * u, 0.53 * u)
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
  const tail = m.mesh(body, geometry, wool, [0.152, 1.169, -0.208])
  tail.name = 'Scarf'
  return (phase: number, wind: number, turn: number) => {
    const weights = tail.morphTargetInfluences!
    for (let i = 0; i < 4; i++)
      weights[i] = Math.max(0, Math.cos(phase + i * Math.PI / 2))
    weights[4] = wind
    weights[5] = turn
  }
}
