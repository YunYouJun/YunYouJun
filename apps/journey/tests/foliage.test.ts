import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Group, InstancedMesh, Matrix4, Texture, Vector3 } from 'three'
import { ground } from '../src/game/level'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makeTrail } from '../src/world/trail'

test('overlapping grass cards on the cliff never fight for the same depth', () => {
  const trail = new Group()
  const plants = new Texture()
  const art = new Proxy({ plants } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  makeTrail(new Models(), trail, art)
  const layers = new Map<number, [number, number][]>()
  const matrix = new Matrix4()
  let count = 0
  trail.traverse((mesh) => {
    if (!(mesh instanceof InstancedMesh) || mesh.material.map !== plants)
      return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const x = matrix.elements[12]
      const z = matrix.elements[14]
      if (z < 1.14)
        continue
      const radius = matrix.elements[0] / 2
      const row = layers.get(z) ?? []
      row.push([x - radius, x + radius])
      layers.set(z, row)
      count++
    }
  })
  assert.ok(count > 1000)
  for (const [depth, row] of layers) {
    row.sort(([a], [b]) => a - b)
    for (let i = 1; i < row.length; i++)
      assert.ok(row[i][0] >= row[i - 1][1], `overlapping grass at z=${depth}, x=${row[i][0]}`)
  }
})

test('grass beside a rock is anchored to its own patch of sloping ground', () => {
  const meadow = new Group()
  const plants = new Texture()
  const art = new Proxy({ plants } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  makeMeadow(new Models(), meadow, art)
  const matrix = new Matrix4()
  const position = new Vector3()
  let checked = 0
  meadow.traverse((mesh) => {
    if (!(mesh instanceof InstancedMesh) || mesh.material.map !== plants)
      return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { x, y, z } = position.setFromMatrixPosition(matrix)
      if (x < 46)
        continue
      assert.ok(y < ground(x, z), `floating plant at ${x}, ${z}`)
      checked++
    }
  })
  assert.ok(checked > 1000)
})

test('meadow keeps lush grass while clustering wildflowers below 12%', () => {
  const meadow = new Group()
  const plants = new Texture()
  const art = new Proxy({ plants } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  makeMeadow(new Models(), meadow, art)
  const matrix = new Matrix4()
  const position = new Vector3()
  let total = 0
  let flowers = 0
  meadow.traverse((mesh) => {
    if (!(mesh instanceof InstancedMesh) || mesh.material.map !== plants)
      return
    const uv = mesh.geometry.attributes.uv
    const avgU = Array.from({ length: uv.count }, (_, i) => uv.getX(i)).reduce((a, b) => a + b, 0) / uv.count
    const tileIndex = Math.floor(avgU * 4)
    const isFlower = tileIndex === 1 || tileIndex === 2
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      if (position.setFromMatrixPosition(matrix).x < 46)
        continue
      total++
      if (isFlower)
        flowers++
    }
  })
  assert.ok(total > 4000, `expected lush meadow (> 4000 plants), got ${total}`)
  assert.ok(flowers / total < 0.12, `expected wildflowers < 12%, got ${(flowers / total * 100).toFixed(1)}% (${flowers}/${total})`)
})
