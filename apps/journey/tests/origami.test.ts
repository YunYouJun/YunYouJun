import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { LineSegments, Mesh, Vector3 } from 'three'
import {
  computeOrigamiAngles,
  createOrigamiPlane,
  ORIGAMI_STAGE_1_AT,
  ORIGAMI_STAGE_2_AT,
  ORIGAMI_STAGE_3_AT,
} from '../src/world/origamiPlane'

test('computeOrigamiAngles follows strict sequential rigid-origami stages', () => {
  // Stage 0: flat sheet with subtle center crease breath, zero at stage 1 boundary.
  const start = computeOrigamiAngles(0)
  const breath = computeOrigamiAngles(ORIGAMI_STAGE_1_AT * 0.5)
  const s1Start = computeOrigamiAngles(ORIGAMI_STAGE_1_AT)
  assert.equal(start.centerPreview, 0)
  assert.ok(breath.centerPreview > 0)
  assert.equal(s1Start.centerPreview, 0)
  assert.equal(s1Start.cornerFold, 0)
  assert.equal(s1Start.centerFold, 0)
  assert.equal(s1Start.wingFold, 0)

  // Stage 1: corners fold 0 -> PI monotonically while keel & wing remain flat.
  let prevCorner = 0
  for (const f of [0.28, 0.34, 0.41, 0.48, 0.54, ORIGAMI_STAGE_2_AT]) {
    const a = computeOrigamiAngles(f)
    assert.ok(a.cornerFold >= prevCorner, `cornerFold should increase at fold=${f}`)
    assert.equal(a.centerFold, 0, `centerFold must stay 0 in Stage 1 (fold=${f})`)
    assert.equal(a.wingFold, 0, `wingFold must stay 0 in Stage 1 (fold=${f})`)
    assert.equal(a.hemFold, 0, `hemFold must stay 0 in Stage 1 (fold=${f})`)
    prevCorner = a.cornerFold
  }
  assert.ok(Math.abs(prevCorner - Math.PI) < 1e-12)

  // Stage 2: corners locked at PI while V-keel, wings, and outer hem fold monotonically.
  let prevCenter = 0
  let prevWing = 0
  let prevHem = 0
  for (const f of [0.6, 0.66, 0.72, 0.78, 0.82, ORIGAMI_STAGE_3_AT]) {
    const a = computeOrigamiAngles(f)
    assert.ok(Math.abs(a.cornerFold - Math.PI) < 1e-12, `cornerFold must stay PI in Stage 2 (fold=${f})`)
    assert.ok(a.centerFold >= prevCenter)
    assert.ok(a.wingFold >= prevWing)
    assert.ok(a.hemFold >= prevHem)
    prevCenter = a.centerFold
    prevWing = a.wingFold
    prevHem = a.hemFold
  }
  assert.ok(prevCenter > 1.2 && prevWing > 1.0 && prevHem > 1.2)

  // Out-of-bounds clamping.
  assert.deepEqual(computeOrigamiAngles(-1), computeOrigamiAngles(0))
  assert.deepEqual(computeOrigamiAngles(2), computeOrigamiAngles(1))
})

test('createOrigamiPlane builds finite geometry and keeps every shared crease coincident across all folds', () => {
  const plane = createOrigamiPlane()
  let meshCount = 0
  plane.group.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    meshCount++
    const pos = obj.geometry.attributes.position
    assert.ok(pos && pos.count >= 3, 'mesh must have at least one triangle')
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)))
      assert.ok(Number.isFinite(pos.getY(i)))
      assert.ok(Number.isFinite(pos.getZ(i)))
    }
  })
  assert.ok(meshCount >= 20, `expected >= 20 dual-sided origami meshes, got ${meshCount}`)

  const samples = [
    0,
    0.06,
    0.13,
    0.2,
    0.259,
    0.26,
    0.261,
    0.33,
    0.41,
    0.49,
    0.559,
    0.56,
    0.561,
    0.62,
    0.68,
    0.74,
    0.8,
    0.859,
    0.86,
    0.861,
    0.9,
    0.94,
    0.97,
    1.0,
    0.42,
    0.72,
  ]

  for (const f of samples) {
    plane.update(f, f * 1.5, 0, false, true)
    const { left, right } = plane.getCreaseAnchors()
    for (const [label, side] of [['left', left], ['right', right]] as const) {
      assert.ok(
        side.innerCornerNQ.a.distanceTo(side.outerCornerNQ.a) < 1e-5,
        `${label} corner N separated at fold=${f}`,
      )
      assert.ok(
        side.innerCornerNQ.b.distanceTo(side.outerCornerNQ.b) < 1e-5,
        `${label} corner Q separated at fold=${f}: ${side.innerCornerNQ.b.distanceTo(side.outerCornerNQ.b)}`,
      )
      assert.ok(
        side.keelNK.a.distanceTo(side.wingNK.a) < 1e-5,
        `${label} wing hinge N separated at fold=${f}`,
      )
      assert.ok(
        side.keelNK.b.distanceTo(side.wingNK.b) < 1e-5,
        `${label} wing hinge K separated at fold=${f}`,
      )
    }
    assert.ok(
      left.spineNT0.a.distanceTo(right.spineNT0.a) < 1e-5,
      `spine nose N separated at fold=${f}`,
    )
    assert.ok(
      left.spineNT0.b.distanceTo(right.spineNT0.b) < 1e-5,
      `spine tail T0 separated at fold=${f}`,
    )
  }

  // Final flight silhouette check (with neutral rig rotation for local-space upright check).
  plane.update(1, 0, 0, false, true)
  const rig = plane.group.getObjectByName('OrigamiPlaneRig')!
  rig.rotation.set(0, 0, 0)
  rig.position.set(0, 0, 0)
  plane.group.updateMatrixWorld(true)
  const { left, right } = plane.getCreaseAnchors()
  assert.ok(left.nose.x > left.keelTail.x, 'nose points toward +X')
  assert.ok(left.keelTail.y < left.keelNK.b.y, 'keel spine sits below wing crease')
  assert.ok(right.wingtip.y >= right.keelNK.b.y, 'right wing maintains positive dihedral')
  assert.ok(left.wingtip.y >= left.keelNK.b.y, 'left wing maintains positive dihedral')

  // Verify folded flaps hide enclosed white front faces and separate blue back faces from base keel/wing.
  for (const f of [0.56, 0.72, 0.86, 1.0]) {
    plane.update(f, 0, 0, false, true)
    const rig = plane.group.getObjectByName('OrigamiPlaneRig')!
    rig.rotation.set(0, 0, 0)
    rig.position.set(0, 0, 0)
    plane.group.updateMatrixWorld(true)
    for (const side of ['L', 'R'] as const) {
      const innerFront = plane.group.getObjectByName(`innerCorner_${side}_front`) as Mesh
      const innerBack = plane.group.getObjectByName(`innerCorner_${side}_back`) as Mesh
      const outerFront = plane.group.getObjectByName(`outerCorner_${side}_front`) as Mesh
      const outerBack = plane.group.getObjectByName(`outerCorner_${side}_back`) as Mesh
      const keelTop = plane.group.getObjectByName(`keel_${side}_front`) as Mesh
      const wingTop = plane.group.getObjectByName(`wing_${side}_front`) as Mesh
      assert.equal(innerFront.visible, false, `innerCorner_${side}_front must hide when folded flat (fold=${f})`)
      assert.equal(outerFront.visible, false, `outerCorner_${side}_front must hide when folded flat (fold=${f})`)
      const assertSeparated = (flap: Mesh, base: Mesh, label: string) => {
        const bPos = base.geometry.attributes.position
        const ba = new Vector3(bPos.getX(0), bPos.getY(0), bPos.getZ(0)).applyMatrix4(base.matrixWorld)
        const bb = new Vector3(bPos.getX(1), bPos.getY(1), bPos.getZ(1)).applyMatrix4(base.matrixWorld)
        const bc = new Vector3(bPos.getX(2), bPos.getY(2), bPos.getZ(2)).applyMatrix4(base.matrixWorld)
        const bn = bb.clone().sub(ba).cross(bc.clone().sub(ba)).normalize()
        const fPos = flap.geometry.attributes.position
        for (let i = 0; i < fPos.count; i++) {
          const v = new Vector3(fPos.getX(i), fPos.getY(i), fPos.getZ(i)).applyMatrix4(flap.matrixWorld)
          const dist = v.clone().sub(ba).dot(bn)
          assert.ok(dist >= 0.002, `${label} signed separation too small at fold=${f}: ${dist}`)
        }
      }
      assertSeparated(innerBack, keelTop, `innerCorner_${side}_back vs keelTop`)
      assertSeparated(outerBack, wingTop, `outerCorner_${side}_back vs wingTop`)
    }
  }

  // Unfolding back before Stage 2 restores enclosed white front faces cleanly.
  plane.update(0.4, 0, 0, false, true)
  for (const side of ['L', 'R'] as const) {
    assert.equal((plane.group.getObjectByName(`innerCorner_${side}_front`) as Mesh).visible, true)
    assert.equal((plane.group.getObjectByName(`outerCorner_${side}_front`) as Mesh).visible, true)
  }

  // Verify crease guide lines remain present and finite at mid-fold (0.72).
  plane.update(0.72, 0, 0, false, true)
  plane.group.updateMatrixWorld(true)
  let creaseLines = 0
  plane.group.traverse((obj) => {
    if (obj instanceof LineSegments) {
      creaseLines++
      const pos = obj.geometry.attributes.position
      assert.ok(pos.count >= 2)
      for (let i = 0; i < pos.count; i++) {
        const v = new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(obj.matrixWorld)
        assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z))
      }
    }
  })
  assert.equal(creaseLines, 4)

  // Verify boop, leaving, and actual GPU resource dispose events.
  plane.update(0.95, 1.2, 0.5, false, false)
  plane.update(1, 1.5, 0, true, false)
  const disposedResources = new Set<object>()
  plane.group.traverse((obj) => {
    if (obj instanceof Mesh || obj instanceof LineSegments) {
      obj.geometry.addEventListener('dispose', () => disposedResources.add(obj.geometry))
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const mat of mats)
        mat.addEventListener('dispose', () => disposedResources.add(mat))
    }
  })
  plane.dispose()
  assert.ok(disposedResources.size >= 30, `expected >= 30 disposed resources, got ${disposedResources.size}`)
})
