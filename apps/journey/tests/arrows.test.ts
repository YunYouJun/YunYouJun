import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared runner for the Three.js scene tests.
import { test } from 'node:test'
import { Box3 } from 'three'
import { insetArrowOptions, roundedArrow } from '../src/world/parts'

for (const [label, opts] of [
  ['5-vertex plank', { left: -0.43, neck: 0.2, tip: 0.44, shaft: 0.21, head: 0.21, depth: 0.11, radius: 0.032, bevel: 0.014 }],
  ['7-vertex classic arrow', { left: -0.365, neck: 0.245, tip: 0.51, shaft: 0.126, head: 0.207, depth: 0.068, radius: 0.024, bevel: 0.012 }],
  ['theatre choice arrow', { left: -0.32, neck: 0.05, tip: 0.34, shaft: 0.062, head: 0.175, depth: 0.09, radius: 0.024, bevel: 0.016 }],
] as const) {
  test(`roundedArrow builds symmetric, finite, exact-depth geometry for ${label}`, () => {
    const geo = roundedArrow(opts)
    const pos = geo.getAttribute('position')
    const norm = geo.getAttribute('normal')
    assert.ok(pos.count > 40)
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)))
      assert.ok(Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)))
    }
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    assert.ok(Math.abs(box.min.z) < 0.002, `min.z=${box.min.z}`)
    assert.ok(Math.abs(box.max.z - opts.depth) < 0.002, `max.z=${box.max.z}, expected ${opts.depth}`)
    assert.ok(Math.abs(box.min.y + box.max.y) < 0.002, `asymmetric y: ${box.min.y} .. ${box.max.y}`)
    assert.ok(Math.abs(box.min.x - opts.left) < 0.004, `min.x=${box.min.x}`)
    assert.ok(box.max.x <= opts.tip + 0.002, `max.x=${box.max.x}`)

    const insetOpts = insetArrowOptions(opts, 0.03, 0.018, 0.005)
    const insetGeo = roundedArrow(insetOpts)
    insetGeo.computeBoundingBox()
    const inner = insetGeo.boundingBox!
    assert.ok(inner.min.x > box.min.x + 0.02, `inner min.x=${inner.min.x} vs ${box.min.x}`)
    assert.ok(inner.max.x < box.max.x - 0.02, `inner max.x=${inner.max.x} vs ${box.max.x}`)
    assert.ok(inner.max.y < box.max.y - 0.02, `inner max.y=${inner.max.y} vs ${box.max.y}`)
    assert.ok(Math.abs(inner.min.y + inner.max.y) < 0.002)
    assert.ok(new Box3().setFromBufferAttribute(pos as never).containsPoint(inner.getCenter(box.getCenter(inner.min.clone()))))

    geo.dispose()
    insetGeo.dispose()
  })
}
