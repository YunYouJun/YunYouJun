import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

type Vertex = (row: number, angle: number, position: Vector3, tint: Color) => void

// Rings run counterclockwise around +Y. Share vertices across the seam so
// light travels smoothly across a cheek, the crown or a folded sleeve.
export function surface(rows: number, sides: number, sample: Vertex) {
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const point = new Vector3()
  const color = new Color()
  for (let row = 0; row <= rows; row++) {
    for (let i = 0; i < sides; i++) {
      sample(row, (i / sides - 0.5) * 2 * Math.PI, point, color)
      positions.push(point.x, point.y, point.z)
      colors.push(color.r, color.g, color.b)
      if (row === rows)
        continue
      const a = row * sides + i
      const b = row * sides + (i + 1) % sides
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

type Ring = [y: number, width: number, depth: number, x?: number, z?: number, light?: number]

export function tailor(paint: string, rings: Ring[], roundness = 0.8, sides = 20) {
  const curve = (value: number) => Math.sign(value) * Math.abs(value) ** roundness
  const base = new Color(paint)
  return surface(rings.length + 1, sides, (i, a, p, color) => {
    const [y, w, d, x = 0, z = 0, light = 1] = rings[Math.max(0, Math.min(rings.length - 1, i - 1))]
    const rim = i && i <= rings.length ? 1 : 0.001
    p.set(x + rim * w * curve(Math.sin(a)), y, z + rim * d * curve(Math.cos(a)))
    color.copy(base).multiplyScalar(light)
  })
}

// A curved, open sheet. Winding follows the increasing u and v directions.
export function sheet(cols: number, rows: number, sample: Vertex) {
  const shape = new BufferGeometry()
  const points: number[] = []
  const tints: number[] = []
  const indices: number[] = []
  const p = new Vector3()
  const c = new Color()
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      sample(i / cols, j / rows, p, c)
      points.push(p.x, p.y, p.z)
      tints.push(c.r, c.g, c.b)
      if (i === cols || j === rows)
        continue
      const a = j * (cols + 1) + i
      const b = a + cols + 1
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  shape.setIndex(indices)
  shape.setAttribute('position', new Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new Float32BufferAttribute(tints, 3))
  shape.computeVertexNormals()
  return shape
}
