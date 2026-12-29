import type { Group } from 'three'
import type { Models } from '../models'
import { Color, Float32BufferAttribute, MathUtils, MeshBasicMaterial } from 'three'

interface Paint {
  line?: number
  ink?: string
  light?: number
}

// Bake sky light and an inverted hull into each rigid joint. The strokes
// follow the silhouette from the side and behind, even in a plain GLB viewer.
export function paint(m: Models, part: Group, { line = 0.005, ink = '#192039', light = 1 }: Paint = {}) {
  const mesh = m.batch(part)
  if (!mesh)
    return
  const geo = mesh.geometry
  const { position, normal, color } = geo.attributes
  const n = position.count
  const pigment = new Color()
  if (light) {
    for (let i = 0; i < n; i++) {
      const sky = normal.getY(i) - 0.31 * normal.getX(i) + 0.16 * normal.getZ(i)
      const shade = 0.69 + 0.29 * MathUtils.smoothstep(sky, -0.27, -0.08) + 0.36 * MathUtils.smoothstep(sky, 0.46, 0.62)
      pigment.fromBufferAttribute(color, i).multiplyScalar(1 + (shade - 1) * light)
      color.setXYZ(i, Math.min(1, pigment.r), Math.min(1, pigment.g), Math.min(1, pigment.b))
    }
  }

  // Models.batch emits triangles without an index. Reverse the second set
  // of triangles instead of requiring a separate backface render pass.
  if (line) {
    const outline = new Color(ink)
    const points = new Float32Array(n * 6)
    const normals = new Float32Array(n * 6)
    const colours = new Float32Array(n * 6)
    points.set(position.array)
    normals.set(normal.array)
    colours.set(color.array)
    for (let i = 0; i < n; i++) {
      const src = 3 * i
      const dst = 3 * (2 * n - 1 - i)
      for (let j = 0; j < 3; j++) {
        points[dst + j] = points[src + j] + normals[src + j] * line
        normals[dst + j] = -normals[src + j]
      }
      outline.toArray(colours, dst)
    }
    geo.setAttribute('position', new Float32BufferAttribute(points, 3))
    geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
    geo.setAttribute('color', new Float32BufferAttribute(colours, 3))
  }
  mesh.material = new MeshBasicMaterial({ vertexColors: true })
  mesh.receiveShadow = false
  return mesh
}
