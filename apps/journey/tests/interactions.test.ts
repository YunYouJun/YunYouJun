import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { AdditiveBlending, Box3, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, SphereGeometry, Sprite, Texture, Triangle, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import { meadowTodoSpot, propsX, stars, stations } from '../src/game/level'
import { buildAkui } from '../src/world/akui'
import { disposeWorld } from '../src/world/art'
import { FollowCamera } from '../src/world/camera'
import { makeHomeInterior } from '../src/world/homeInterior'
import { Models } from '../src/world/models'
import { makePrologue } from '../src/world/prologue'
import { desktopQuality, mobileQuality } from '../src/world/quality'
import { makeTrail } from '../src/world/trail'
import { buildGzCockroach, buildHotpot, buildWatermelonPlatter, buildYunLeFunLogo, buildYunTodoStand } from '../src/world/workEggs'

test('wish flight starts at either stand, leaves a bounded wake and restarts cleanly', async () => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.endsWith('.glb?url'))
        return { url: 'data:text/javascript,export default "stub://cloud.glb"', shortCircuit: true }
      return next(specifier, context)
    },
  })
  const { makeFlight } = await import('../src/world/flight').finally(() => hooks.deregister())
  for (const quality of [desktopQuality, mobileQuality]) {
    const game = new Journey()
    game.visit(propsX.yunTodo)
    const root = new Group()
    const rig = new FollowCamera()
    const camera = new PerspectiveCamera()
    const { update, wishPlane } = makeFlight(new Models(quality), root, quality)
    const plane = root.getObjectByName('WishPlane')
    const wake = root.getObjectByName('WishWake')
    assert.ok(plane instanceof Group && wake instanceof InstancedMesh)
    assert.equal(wake.count, quality.mobile ? 12 : 24)
    assert.ok(wake.userData.keepColor)
    const transform = new Matrix4()
    const scale = new Vector3()
    const anchor = wishPlane.position
    for (const reduced of [false, true]) {
      if (reduced) {
        game.toMeadow(false)
        game.x = meadowTodoSpot.x
        game.z = meadowTodoSpot.z
        rig.yaw = 2.3
      }
      game.launchWish('飞向明天')
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(wishPlane.active)
      assert.equal(wishPlane.position, anchor)
      assert.deepEqual(anchor.toArray(), [game.wishOrigin.x, game.wishOrigin.y, game.wishOrigin.z])
      for (let i = 0; i < wake.count; i++) {
        wake.getMatrixAt(i, transform)
        assert.equal(scale.setFromMatrixScale(transform).length(), 0)
      }
      game.wishTimer *= 0.6
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(anchor.y > game.wishOrigin.y)
      assert.ok(anchor.equals(plane.getWorldPosition(new Vector3())))
      wake.getMatrixAt(3, transform)
      assert.ok(scale.setFromMatrixScale(transform).length() > 0)
      const mid = anchor.clone()
      rig.yaw += 1
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(mid.equals(anchor), 'orbiting must not drag a paused plane')
      game.wishTimer = 0.01
      update(game, 0, 0, rig, camera, reduced)
      assert.ok(anchor.y > mid.y && plane.scale.x < 0.01)
    }
    game.wishTimer = 0
    update(game, 0, 0, rig, camera)
    assert.equal(wishPlane.active, false)
    assert.equal(wake.parent?.visible, false)
    disposeWorld(root, {} as Art)
  }
})

test('cassette, lamp and bottle respond after batching and return to rest', () => {
  const root = new Group()
  const update = makePrologue(new Models(mobileQuality), root)
  const game = new Journey()
  game.visit(stations.exam + 1.05)
  const sparks = root.getObjectByName('CassetteSparks')
  const tape = root.getObjectByName('CassetteTape')
  assert.ok(sparks instanceof Group && tape instanceof Mesh)
  assert.equal(sparks.children.length, 4)
  const rest = tape.geometry.attributes.position.array.slice()
  assert.equal(game.interact(), 'cassette')
  game.time += 0.32
  update(game, game.time)
  assert.ok(sparks.visible && sparks.children.every(dot => dot.scale.x > 0.01))
  assert.notDeepEqual(tape.geometry.attributes.position.array, rest)
  game.time += 1.3
  update(game, game.time)
  assert.ok(!sparks.visible)
  assert.deepEqual(tape.geometry.attributes.position.array, rest)

  game.visit(stations.decision + 1.45)
  const chain = root.getObjectByName('LampChain')
  const glow = root.getObjectByName('LampGlow')
  assert.ok(chain instanceof Group && glow instanceof Mesh)
  const bob = chain.children[1]
  const restY = bob.position.y
  for (const refuse of [true, false]) {
    if (refuse)
      game.recordRefusedDecision()
    else
      assert.equal(game.interact(), 'decision')
    game.time += 0.2
    update(game, game.time)
    assert.ok(bob.position.y < restY - 0.1 && chain.rotation.z > 0)
    assert.ok(glow.scale.x > 1.3 && glow.material.opacity > 0.8)
    game.time += 1.2
    update(game, game.time)
    assert.equal(bob.position.y, restY)
    assert.equal(glow.scale.x, 1)
  }

  game.visit(propsX.seaBottle)
  game.inSea = true
  const cork = root.getObjectByName('BottleCork')
  const glint = root.getObjectByName('BottleGlint')
  assert.ok(cork && glint)
  const seated = cork.position.y
  assert.equal(game.interact(), 'seaBottle')
  game.time += 0.2
  update(game, game.time)
  assert.ok(cork.position.y > seated + 0.1 && glint.visible)
  game.time += 1.2
  update(game, game.time)
  assert.ok(!glint.visible && cork.position.y === seated)
  disposeWorld(root, {} as Art)
})

test('wish celebration keeps the emblem seated and all four beads compact after the poke ends', () => {
  const game = new Journey()
  game.visit(propsX.yunTodo)
  game.launchWish('出发')
  const root = new Group()
  const models = new Models()
  const update = buildYunTodoStand(models, root)
  models.batch(root)
  const icon = root.getObjectByName('YunTodoGlassIcon')
  const collar = root.getObjectByName('YunTodoCollar')
  const beads = root.getObjectByName('YunTodoSparkles')
  assert.ok(icon && collar && beads)
  const rest = icon.position.y
  const heights = new Set<number>()
  for (let i = 1; i <= 60; i++) {
    game.wishTimer = game.wishDuration - i * 0.1
    update(0, 0, game)
    assert.equal(icon.position.y, collar.position.y)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    assert.ok(size.x < 1.2 && size.y < 1.2 && size.z < 0.8)
    if (i > 15) {
      assert.ok(icon.position.y > rest)
      beads.children.forEach((dot, index) => {
        if (dot.visible && dot.position.y > 0.9)
          heights.add(index)
      })
    }
  }
  assert.equal(heights.size, 4)
  game.wishTimer = 0
  update(0, 0, game)
  assert.equal(icon.position.y, rest)
  disposeWorld(root, {} as Art)
})

test('buildYunLeFunLogo preserves animated parts after batching, stays compact, and resets cleanly', () => {
  const game = new Journey()
  game.visit(propsX.yunlefun)
  const root = new Group()
  const models = new Models()
  const update = buildYunLeFunLogo(models, root)
  models.batch(root)

  const emblem = root.getObjectByName('YunLeFunEmblem')
  const play = root.getObjectByName('YunLeFunPlay')
  const dot = root.getObjectByName('YunLeFunDot')
  const sparkles = root.getObjectByName('YunLeFunSparkles')
  assert.ok(emblem && play && dot && sparkles)

  update(0, 0, game)
  const restSize = new Box3().setFromObject(root).getSize(new Vector3())
  assert.ok(restSize.x < 1.1 && restSize.y < 1.3 && restSize.z < 0.7)
  assert.equal(sparkles.children.every(child => !child.visible), true)

  // Sweep the full pulse + quarter-turn rotation with production squash/stretch bounce applied.
  let sawSparkle = false
  let maxZ = 0
  for (let i = 1; i <= 25; i++) {
    const p = i / 25
    const bounce = p * Math.sin((1 - p) * Math.PI * 4)
    root.scale.set(1 - bounce * 0.065, 1 + bounce * 0.135, 1 - bounce * 0.065)
    update(p, 4.65, game)
    const size = new Box3().setFromObject(root).getSize(new Vector3())
    maxZ = Math.max(maxZ, size.z)
    assert.ok(size.x < 1.1 && size.y < 1.3 && size.z < 0.7, `bounds exceeded at p=${p}: ${size.toArray().join(',')}`)
    if (sparkles.children.some(child => child.visible))
      sawSparkle = true
  }
  assert.ok(sawSparkle, 'sparkles must become visible during poke')
  assert.ok(maxZ < 0.7, `expected maxZ < 0.7, got ${maxZ}`)
  root.scale.set(1, 1, 1)

  update(0, 0, game)
  assert.equal(sparkles.children.every(child => !child.visible), true)
  disposeWorld(root, {} as Art)
})

test('buildGzCockroach peeks antennae before reveal, flies on poke, perches after, and resets', () => {
  for (const quality of [desktopQuality, mobileQuality]) {
    const game = new Journey()
    game.visit(propsX.gzCockroach)
    const root = new Group()
    const models = new Models(quality)
    const update = buildGzCockroach(models, root)
    models.batch(root)

    const shelter = root.getObjectByName('GzCockroachShelter')
    const antennae = root.getObjectByName('GzCockroachAntennae')
    const body = root.getObjectByName('GzCockroachBody')
    const wings = root.getObjectByName('GzCockroachWings')
    const alert = root.getObjectByName('GzCockroachAlert')
    assert.ok(shelter && antennae && body && wings && alert)

    // Before poking: only shelter + peeking antennae are visible.
    update(0, 0.5, game)
    assert.equal(shelter.visible, true)
    assert.equal(antennae.visible, true)
    assert.equal(body.visible, false)
    assert.equal(wings.visible, false)
    assert.equal(alert.visible, false)
    const restSize = new Box3().setFromObject(root).getSize(new Vector3())
    assert.ok(Number.isFinite(restSize.x) && Number.isFinite(restSize.y) && Number.isFinite(restSize.z))
    assert.ok(restSize.x < 1.3 && restSize.y < 1.4 && restSize.z < 0.9, `rest bounds too large: ${restSize.toArray().join(',')}`)

    // Poke & sample mid-flight (p = 0.5): body, translucent wings, and alert "!" show and lift.
    assert.equal(game.interact(), 'gzCockroach')
    update(0.5, 1.2, game)
    assert.equal(body.visible, true)
    assert.equal(wings.visible, true)
    assert.equal(alert.visible, true)
    root.updateMatrixWorld(true)
    const midY = body.getWorldPosition(new Vector3()).y
    assert.ok(midY > 0.65, `expected airborne body y > 0.65, got ${midY}`)
    const flySize = new Box3().setFromObject(root).getSize(new Vector3())
    assert.ok(Number.isFinite(flySize.x) && Number.isFinite(flySize.y) && Number.isFinite(flySize.z))
    assert.ok(flySize.x < 1.5 && flySize.y < 1.75 && flySize.z < 1.1, `flight bounds too large: ${flySize.toArray().join(',')}`)

    // After pulse finishes: roach stays perched on the stone; wings and alert hide.
    update(0, 3.0, game)
    assert.equal(body.visible, true)
    assert.equal(wings.visible, false)
    assert.equal(alert.visible, false)

    // Restart returns cleanly to hidden peeking state.
    game.restart()
    game.visit(propsX.gzCockroach)
    update(0, 0, game)
    assert.equal(body.visible, false)
    assert.equal(wings.visible, false)
    assert.equal(alert.visible, false)
    disposeWorld(root, {} as Art)
  }
})

test('GitHub achievement medallions keep a coplanar glow strictly behind all medallion parts', () => {
  const root = new Group()
  const soft = new Texture()
  const art = new Proxy({ soft } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  makeTrail(new Models(desktopQuality), root, art)
  for (const star of stars) {
    const item = root.children.find(
      child => child instanceof Group
        && Math.abs(child.position.x - star.x) < 1e-4
        && Math.abs(child.position.y - star.y) < 1e-4
        && Math.abs(child.position.z - 0.17) < 1e-4,
    )
    assert.ok(item, `expected medallion group for ${star.id}`)
    const glows = item.children.filter(
      child => child instanceof Mesh
        && child.material instanceof MeshBasicMaterial
        && child.material.map === soft,
    ) as Mesh[]
    assert.equal(glows.length, 1, `expected single coplanar glow mesh on ${star.id}`)
    const [glow] = glows
    assert.equal(glow instanceof Sprite, false)
    assert.ok(glow.position.z < -0.025, `expected glow behind backRing on ${star.id}, got z=${glow.position.z}`)
    assert.equal(glow.userData.keepColor, true)
    assert.equal((glow.material as MeshBasicMaterial).depthWrite, false)
  }
  disposeWorld(root, {} as Art)
})

test('buildAkui keeps Arknights tactical HUD parts, rear halo clearance, and compact bounds across poke', () => {
  for (const quality of [desktopQuality, mobileQuality]) {
    const game = new Journey()
    game.visit(propsX.akui)
    const root = new Group()
    const animate = buildAkui(new Models(quality), root)

    const base = root.getObjectByName('AkuiBase')
    const bars = root.getObjectByName('AkuiBars')
    const hudFrame = root.getObjectByName('AkuiHudFrame')
    const core = root.getObjectByName('AkuiCore')
    const scanline = root.getObjectByName('AkuiScanline')
    const glow = root.getObjectByName('AkuiGlow')
    assert.ok(base && bars && hudFrame && core && scanline && glow)
    assert.ok(glow.position.z <= -0.34, `expected AkuiGlow strictly behind core, got z=${glow.position.z}`)
    assert.equal(glow.userData.keepColor, true)

    animate(0, 0, game)
    const solidBounds = new Box3()
    for (const child of root.children) {
      if (child !== glow)
        solidBounds.expandByObject(child)
    }
    const restSize = solidBounds.getSize(new Vector3())
    assert.ok(Number.isFinite(restSize.x) && Number.isFinite(restSize.y) && Number.isFinite(restSize.z))
    assert.ok(restSize.x < 1.0 && restSize.y < 1.75 && restSize.z < 0.65, `rest solid bounds too large: ${restSize.toArray().join(',')}`)
    const restCoreY = core.position.y
    const restCornerX = Math.abs(hudFrame.children[0].position.x)

    animate(0.5, 0.8, game)
    assert.ok(core.position.y > restCoreY + 0.18, 'core must hover higher on poke')
    assert.ok(Math.abs(hudFrame.children[0].position.x) > restCornerX + 0.04, 'HUD brackets must expand outward on poke')
    const pokeBounds = new Box3()
    for (const child of root.children) {
      if (child !== glow)
        pokeBounds.expandByObject(child)
    }
    const pokeSize = pokeBounds.getSize(new Vector3())
    assert.ok(pokeSize.y < 2.05, `poke solid bounds too tall: ${pokeSize.y}`)

    animate(0, 0, game)
    assert.ok(Math.abs(core.position.y - restCoreY) < 1e-4)
    assert.ok(Math.abs(Math.abs(hudFrame.children[0].position.x) - restCornerX) < 1e-4)
    disposeWorld(root, {} as Art)
  }
})

test('prologue LampGlow sits behind lampshade and homeInterior uses volumetric lamp light spheres', () => {
  const prologueRoot = new Group()
  makePrologue(new Models(desktopQuality), prologueRoot)
  const lampGlow = prologueRoot.getObjectByName('LampGlow')
  assert.ok(lampGlow && lampGlow.position.z <= -0.3, `expected LampGlow z <= -0.3, got ${lampGlow?.position.z}`)
  disposeWorld(prologueRoot, {} as Art)

  const homeRoot = new Group()
  makeHomeInterior(new Models(desktopQuality), homeRoot)
  const lampSpheres: Mesh[] = []
  homeRoot.traverse((child) => {
    if (
      child instanceof Mesh
      && child.geometry instanceof SphereGeometry
      && child.material instanceof MeshBasicMaterial
      && child.material.blending === AdditiveBlending
    ) {
      lampSpheres.push(child)
    }
  })
  assert.equal(lampSpheres.length, 2, 'expected two volumetric lamp glow spheres in homeInterior')
  for (const sphere of lampSpheres) {
    assert.equal(sphere.userData.keepColor, true)
    assert.equal((sphere.material as MeshBasicMaterial).depthWrite, false)
  }
  disposeWorld(homeRoot, {} as Art)
})

test('buildWatermelonPlatter builds disjoint outward-wound layers with no coplanar overlapping faces', () => {
  const models = new Models(desktopQuality)
  const root = new Group()
  buildWatermelonPlatter(models, root)
  root.updateMatrixWorld(true)

  const layerColors = new Set(['39956a', 'e4f6b7', 'ff666e'])
  const foundColors = new Set<string>()
  const tris: {
    meshIdx: number
    color: string
    tri: Triangle
    centroid: Vector3
    normal: Vector3
    d: number
    min: Vector3
    max: Vector3
  }[] = []
  const topIntervals: { color: string, minX: number, maxX: number }[] = []

  let meshIdx = 0
  root.traverse((obj) => {
    if (!(obj instanceof Mesh))
      return
    const mat = obj.material as { color?: { getHexString?: () => string } }
    const color = mat.color?.getHexString?.() ?? ''
    const isLayer = layerColors.has(color)
    if (isLayer)
      foundColors.add(color)
    const geo = obj.geometry
    const pos = geo.attributes.position
    const norm = geo.attributes.normal
    const index = geo.index
    const count = index ? index.count / 3 : pos.count / 3
    for (let i = 0; i < count; i++) {
      const i0 = index ? index.getX(i * 3) : i * 3
      const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1
      const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2
      const a = new Vector3().fromBufferAttribute(pos, i0).applyMatrix4(obj.matrixWorld)
      const b = new Vector3().fromBufferAttribute(pos, i1).applyMatrix4(obj.matrixWorld)
      const c = new Vector3().fromBufferAttribute(pos, i2).applyMatrix4(obj.matrixWorld)
      for (const v of [a, b, c])
        assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `non-finite vertex on ${color}`)
      const tri = new Triangle(a, b, c)
      const normal = new Vector3()
      tri.getNormal(normal)
      if (normal.lengthSq() < 1e-10)
        continue
      if (isLayer && norm) {
        const vn = new Vector3().fromBufferAttribute(norm, i0).transformDirection(obj.matrixWorld)
        assert.ok(normal.dot(vn) > 0.9, `inverted winding on watermelon layer #${color}`)
      }
      const centroid = a.clone().add(b).add(c).multiplyScalar(1 / 3)
      const min = a.clone().min(b).min(c)
      const max = a.clone().max(b).max(c)
      tris.push({ meshIdx, color, tri, centroid, normal, d: normal.dot(a), min, max })
      if (isLayer && normal.y > 0.99 && Math.abs(a.y - 0.496) < 1e-4)
        topIntervals.push({ color, minX: min.x, maxX: max.x })
    }
    meshIdx++
  })

  assert.equal(foundColors.size, 3, 'expected all three watermelon layer colors')

  // Check zero coplanar/near-coplanar overlapping triangle pairs across different meshes.
  const eps = 1e-4
  for (let i = 0; i < tris.length; i++) {
    const t1 = tris[i]
    for (let j = i + 1; j < tris.length; j++) {
      const t2 = tris[j]
      if (t1.meshIdx === t2.meshIdx)
        continue
      if (t1.normal.dot(t2.normal) < 0.995)
        continue
      if (Math.abs(t1.d - t2.d) > 0.01)
        continue
      const ox = Math.abs(t1.normal.x) > 0.99 || (t1.max.x > t2.min.x + eps && t2.max.x > t1.min.x + eps)
      const oy = Math.abs(t1.normal.y) > 0.99 || (t1.max.y > t2.min.y + eps && t2.max.y > t1.min.y + eps)
      const oz = Math.abs(t1.normal.z) > 0.99 || (t1.max.z > t2.min.z + eps && t2.max.z > t1.min.z + eps)
      if (!ox || !oy || !oz)
        continue
      assert.ok(
        !t2.tri.containsPoint(t1.centroid) && !t1.tri.containsPoint(t2.centroid),
        `coplanar overlapping faces between #${t1.color} and #${t2.color}`,
      )
    }
  }

  // Merge contiguous top-cut X intervals per color and verify disjoint coverage of [-0.44, 0.44].
  const topColors = new Set(topIntervals.map(seg => seg.color))
  assert.deepEqual(topColors, layerColors, 'expected all three layer colors on top cut face')
  const sorted = topIntervals.slice().sort((a, b) => a.minX - b.minX)
  let coveredEnd = sorted[0].minX
  assert.ok(Math.abs(coveredEnd - (-0.44)) < 1e-3, `top cut should start at -0.44, got ${coveredEnd}`)
  for (let i = 0; i < sorted.length; i++) {
    const seg = sorted[i]
    if (i > 0) {
      const prev = sorted[i - 1]
      if (seg.color !== prev.color)
        assert.ok(seg.minX >= prev.maxX - 1e-4, `top cut intervals overlap between #${prev.color} and #${seg.color}`)
    }
    coveredEnd = Math.max(coveredEnd, seg.maxX)
  }
  assert.ok(Math.abs(coveredEnd - 0.44) < 1e-3, `top cut should end at 0.44, got ${coveredEnd}`)

  const batched = models.batch(root)
  assert.ok(batched, 'expected batched watermelon mesh')
  const batchedPos = batched.geometry.attributes.position
  assert.ok(batchedPos.count > 0)
  for (let i = 0; i < batchedPos.count; i++) {
    assert.ok(
      Number.isFinite(batchedPos.getX(i))
      && Number.isFinite(batchedPos.getY(i))
      && Number.isFinite(batchedPos.getZ(i)),
      'non-finite vertex in batched watermelon geometry',
    )
  }
  disposeWorld(root, {} as Art)
})

test('buildHotpot builds visible disjoint yin-yang broths, clean tableware, monotonic steam, and lifts chopsticks', () => {
  type Pt2 = [number, number]
  const cross2 = (o: Pt2, a: Pt2, b: Pt2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const clipPolyByEdge = (poly: Pt2[], a: Pt2, b: Pt2): Pt2[] => {
    const out: Pt2[] = []
    for (let i = 0; i < poly.length; i++) {
      const curr = poly[i]
      const prev = poly[(i + poly.length - 1) % poly.length]
      const dc = cross2(a, b, curr)
      const dp = cross2(a, b, prev)
      if (dc >= -1e-9) {
        if (dp < -1e-9) {
          const t = dp / (dp - dc)
          out.push([prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1])])
        }
        out.push(curr)
      }
      else if (dp >= -1e-9) {
        const t = dp / (dp - dc)
        out.push([prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1])])
      }
    }
    return out
  }
  const polyArea = (poly: Pt2[]) => {
    let sum = 0
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]
      const b = poly[(i + 1) % poly.length]
      sum += a[0] * b[1] - b[0] * a[1]
    }
    return Math.abs(sum) * 0.5
  }
  const ensureCCW = (tri: Pt2[]): Pt2[] => cross2(tri[0], tri[1], tri[2]) < 0 ? [tri[0], tri[2], tri[1]] : tri
  const triOverlapArea = (a: [Pt2, Pt2, Pt2], b: [Pt2, Pt2, Pt2]): number => {
    let poly: Pt2[] = ensureCCW(a)
    const clip = ensureCCW(b)
    for (let i = 0; i < 3; i++) {
      poly = clipPolyByEdge(poly, clip[i], clip[(i + 1) % 3])
      if (poly.length < 3)
        return 0
    }
    return polyArea(poly)
  }
  const projectTri2D = (tri: Triangle, normal: Vector3): [Pt2, Pt2, Pt2] => {
    const ax = Math.abs(normal.x)
    const ay = Math.abs(normal.y)
    const az = Math.abs(normal.z)
    const pick = (v: Vector3): Pt2 => (ax >= ay && ax >= az) ? [v.y, v.z] : (ay >= az ? [v.x, v.z] : [v.x, v.y])
    return [pick(tri.a), pick(tri.b), pick(tri.c)]
  }
  const countCoplanarOverlaps = (aTris: { tri: Triangle, normal: Vector3, d: number, min: Vector3, max: Vector3 }[], bTris: { tri: Triangle, normal: Vector3, d: number, min: Vector3, max: Vector3 }[]) => {
    let hits = 0
    const eps = 1e-4
    for (const t1 of aTris) {
      for (const t2 of bTris) {
        if (Math.abs(t1.normal.dot(t2.normal)) < 0.995)
          continue
        if (Math.abs(t1.d - (t1.normal.dot(t2.normal) > 0 ? t2.d : -t2.d)) > 1e-3)
          continue
        const ax = Math.abs(t1.normal.x)
        const ay = Math.abs(t1.normal.y)
        const az = Math.abs(t1.normal.z)
        const skipX = ax >= ay && ax >= az
        const skipY = !skipX && ay >= az
        const skipZ = !skipX && !skipY
        if (!skipX && (t1.max.x <= t2.min.x + eps || t2.max.x <= t1.min.x + eps))
          continue
        if (!skipY && (t1.max.y <= t2.min.y + eps || t2.max.y <= t1.min.y + eps))
          continue
        if (!skipZ && (t1.max.z <= t2.min.z + eps || t2.max.z <= t1.min.z + eps))
          continue
        if (triOverlapArea(projectTri2D(t1.tri, t1.normal), projectTri2D(t2.tri, t1.normal)) > 1e-7)
          hits++
      }
    }
    return hits
  }

  for (const quality of [desktopQuality, mobileQuality]) {
    const game = new Journey()
    game.visit(propsX.hotpot)
    const root = new Group()
    const models = new Models(quality)
    const update = buildHotpot(models, root)
    models.batch(root)

    const table = root.getObjectByName('HotpotTable')
    const deck = root.getObjectByName('HotpotDeck')
    const stove = root.getObjectByName('HotpotStove')
    const burner = root.getObjectByName('HotpotBurner')
    const pot = root.getObjectByName('HotpotPot')
    const redBroth = root.getObjectByName('HotpotRedBroth')
    const whiteBroth = root.getObjectByName('HotpotWhiteBroth')
    const divider = root.getObjectByName('HotpotDivider')
    const ingredients = root.getObjectByName('HotpotIngredients')
    const chopsticks = root.getObjectByName('HotpotChopsticks')
    const morsel = root.getObjectByName('HotpotMorsel')
    const sparkles = root.getObjectByName('HotpotSparkles')
    const steam = root.getObjectByName('HotpotSteam')
    const glow = root.getObjectByName('HotpotGlow')
    assert.ok(table && deck && stove && burner && pot && redBroth && whiteBroth && divider && ingredients && chopsticks && morsel && sparkles && steam && glow)
    assert.ok(glow.position.z <= -0.4, `expected HotpotGlow z <= -0.4, got ${glow.position.z}`)
    assert.equal(glow.userData.keepColor, true)
    assert.ok(redBroth instanceof Mesh && whiteBroth instanceof Mesh)

    // Verify finite vertices, upward deck-local top normals, and exact 2D disjointness of broths.
    root.updateMatrixWorld(true)
    const extractMeshTris = (mesh: Mesh, offsetX = 0, useLocalToDeck = false) => {
      const geo = mesh.geometry
      const pos = geo.attributes.position
      const index = geo.index
      const count = index ? index.count / 3 : pos.count / 3
      const shift = new Matrix4().makeTranslation(offsetX, 0, 0)
      const mat = useLocalToDeck ? new Matrix4().multiplyMatrices(shift, mesh.matrix) : new Matrix4().multiplyMatrices(shift, mesh.matrixWorld)
      const list: { tri: Triangle, normal: Vector3, d: number, min: Vector3, max: Vector3 }[] = []
      let topCount = 0
      for (let i = 0; i < count; i++) {
        const i0 = index ? index.getX(i * 3) : i * 3
        const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1
        const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2
        const a = new Vector3().fromBufferAttribute(pos, i0).applyMatrix4(mat)
        const b = new Vector3().fromBufferAttribute(pos, i1).applyMatrix4(mat)
        const c = new Vector3().fromBufferAttribute(pos, i2).applyMatrix4(mat)
        for (const v of [a, b, c])
          assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), 'non-finite vertex')
        const tri = new Triangle(a, b, c)
        const normal = new Vector3()
        tri.getNormal(normal)
        if (normal.lengthSq() < 1e-10)
          continue
        if (useLocalToDeck && Math.abs(a.y - 0.182) < 1e-3 && Math.abs(b.y - 0.182) < 1e-3 && Math.abs(c.y - 0.182) < 1e-3) {
          assert.ok(normal.y > 0.9, `expected upward local top normal on ${mesh.name}, got ${normal.y}`)
          topCount++
        }
        const min = a.clone().min(b).min(c)
        const max = a.clone().max(b).max(c)
        list.push({ tri, normal, d: normal.dot(a), min, max })
      }
      if (useLocalToDeck)
        assert.ok(topCount > 0, `expected top triangles on ${mesh.name}`)
      return list
    }

    const redLocal = extractMeshTris(redBroth, 0, true)
    const whiteLocal = extractMeshTris(whiteBroth, 0, true)
    assert.equal(countCoplanarOverlaps(redLocal, whiteLocal), 0, 'broths must not overlap at dx=0')

    // Self-check in the same deck-local horizontal coordinate system: +0.009 shift MUST trigger overlap detection.
    const redShiftedLocal = extractMeshTris(redBroth, 0.009, true)
    assert.ok(countCoplanarOverlaps(redShiftedLocal, whiteLocal) > 0, 'overlap detector must catch 0.009 deck-local shift')

    // Verify deck tabletop bowls have zero differently colored coplanar upward cap overlaps.
    const deckTableGroup = deck.children[0]
    const deckTableMesh = deckTableGroup?.children.find(child => child instanceof Mesh) as Mesh | undefined
    assert.ok(deckTableMesh, 'expected batched deck table mesh')
    const colAttr = deckTableMesh.geometry.attributes.color
    const posAttr = deckTableMesh.geometry.attributes.position
    const upCapTris: { tri: Triangle, normal: Vector3, d: number, min: Vector3, max: Vector3, colorKey: string }[] = []
    for (let i = 0; i < posAttr.count; i += 3) {
      const a = new Vector3().fromBufferAttribute(posAttr, i)
      const b = new Vector3().fromBufferAttribute(posAttr, i + 1)
      const c = new Vector3().fromBufferAttribute(posAttr, i + 2)
      const tri = new Triangle(a, b, c)
      const normal = new Vector3()
      tri.getNormal(normal)
      if (normal.y < 0.99)
        continue
      const colorKey = `${colAttr.getX(i).toFixed(3)},${colAttr.getY(i).toFixed(3)},${colAttr.getZ(i).toFixed(3)}`
      upCapTris.push({ tri, normal, d: normal.dot(a), min: a.clone().min(b).min(c), max: a.clone().max(b).max(c), colorKey })
    }
    for (let i = 0; i < upCapTris.length; i++) {
      for (let j = i + 1; j < upCapTris.length; j++) {
        if (upCapTris[i].colorKey === upCapTris[j].colorKey)
          continue
        assert.equal(countCoplanarOverlaps([upCapTris[i]], [upCapTris[j]]), 0, 'coplanar differently colored upward cap overlap in HotpotDeck')
      }
    }

    // Raycast along the production trail camera viewing pitch (0.081 rad downward from +Z):
    // BOTH red and white broths must be visibly hit at rest (t=0).
    update(0, 0, game)
    root.updateMatrixWorld(true)
    const dir = new Vector3(0, -Math.sin(0.081), -Math.cos(0.081)).normalize()
    const raycaster = new Raycaster()
    const solidTargets: Mesh[] = []
    root.traverse((obj) => {
      if (obj instanceof Mesh && obj !== glow && !steam.children.includes(obj) && obj.visible)
        solidTargets.push(obj)
    })
    let redHits = 0
    let whiteHits = 0
    for (let ix = -28; ix <= 28; ix++) {
      for (let iy = -18; iy <= 18; iy++) {
        const target = new Vector3(ix * 0.011, 0.56 + iy * 0.014, 0)
        const origin = target.clone().addScaledVector(dir, -4)
        raycaster.set(origin, dir)
        const hits = raycaster.intersectObjects(solidTargets, false)
        if (hits[0]?.object === redBroth)
          redHits++
        else if (hits[0]?.object === whiteBroth)
          whiteHits++
      }
    }
    assert.ok(redHits > 5, `expected trail camera rays to hit red broth, got ${redHits}`)
    assert.ok(whiteHits > 5, `expected trail camera rays to hit white broth, got ${whiteHits}`)

    // Compact finite bounds at rest and peak poke.
    const solidBounds = () => {
      const box = new Box3()
      for (const child of root.children) {
        if (child !== glow)
          box.expandByObject(child)
      }
      return box.getSize(new Vector3())
    }

    update(0, 0.5, game)
    assert.equal(morsel.visible, false)
    assert.equal(sparkles.visible, false)
    const restChopY = chopsticks.position.y
    const restSize = solidBounds()
    assert.ok(restSize.x < 1.15 && restSize.y < 1.55 && restSize.z < 1.05, `rest bounds too large: ${restSize.toArray().join(',')}`)

    update(0.5, 1.2, game)
    assert.equal(morsel.visible, true)
    assert.equal(sparkles.visible, true)
    assert.ok(chopsticks.position.y > restChopY + 0.35, `expected chopsticks lifted on poke, got ${chopsticks.position.y}`)
    const pokeSize = solidBounds()
    assert.ok(pokeSize.x < 1.15 && pokeSize.y < 1.55 && pokeSize.z < 1.05, `poke bounds too large: ${pokeSize.toArray().join(',')}`)

    // Monotonic ingredient-side & divider-clearance check in deck-local space.
    const downRay = new Raycaster()
    const downDir = new Vector3(0, -1, 0).applyQuaternion(deck.quaternion).normalize()
    const potTargets: Mesh[] = [redBroth, whiteBroth, divider as Mesh]
    for (const child of ingredients.children) {
      const expectRed = child.name.startsWith('HotpotRed_')
      const expectWhite = child.name.startsWith('HotpotWhite_')
      assert.ok(expectRed || expectWhite, `ingredient ${child.name} must indicate broth side`)
      const targetMesh = child instanceof Mesh ? child : (child.children[0] as Mesh)
      const gPos = targetMesh.geometry.attributes.position
      for (let i = 0; i < gPos.count; i++) {
        const wPt = new Vector3().fromBufferAttribute(gPos, i).applyMatrix4(targetMesh.matrixWorld)
        const origin = wPt.clone().addScaledVector(downDir, -0.35)
        downRay.set(origin, downDir)
        const downHits = downRay.intersectObjects(potTargets, false)
        const hitName = downHits[0]?.object.name
        assert.ok(hitName, `${child.name} vertex ${i} missed pot`)
        assert.notEqual(hitName, 'HotpotDivider', `${child.name} vertex ${i} overlaps HotpotDivider`)
        if (expectRed)
          assert.equal(hitName, 'HotpotRedBroth', `${child.name} vertex ${i} landed on ${hitName}`)
        else
          assert.equal(hitName, 'HotpotWhiteBroth', `${child.name} vertex ${i} landed on ${hitName}`)
      }
    }

    // Monotonic steam phase test across initial poke AND repeated poke mid-pulse with real game.time progression.
    game.time = 20.0
    update(0, 20.0, game)
    const ys0 = steam.children.map(puff => puff.position.y)
    game.time = 20.1
    update(0.93, 20.1, game)
    const ys1 = steam.children.map(puff => puff.position.y)
    game.time = 20.2
    update(0.86, 20.2, game)
    const ys2 = steam.children.map(puff => puff.position.y)
    game.time = 20.5
    update(0.5, 20.5, game)
    const ysMid = steam.children.map(puff => puff.position.y)
    game.time = 20.55
    update(0.99, 20.55, game)
    const ysRepeat = steam.children.map(puff => puff.position.y)
    game.time = 20.65
    update(0.92, 20.65, game)
    const ysAfter = steam.children.map(puff => puff.position.y)
    for (let i = 0; i < ys0.length; i++) {
      if (ys1[i] > ys0[i] - 0.3)
        assert.ok(ys1[i] > ys0[i], `steam puff ${i} moved backward at poke start: ${ys0[i]} -> ${ys1[i]}`)
      if (ys2[i] > ys1[i] - 0.3)
        assert.ok(ys2[i] > ys1[i], `steam puff ${i} moved backward during poke: ${ys1[i]} -> ${ys2[i]}`)
      if (ysRepeat[i] > ysMid[i] - 0.3)
        assert.ok(ysRepeat[i] > ysMid[i], `steam puff ${i} jumped downward on repeated poke: ${ysMid[i]} -> ${ysRepeat[i]}`)
      if (ysAfter[i] > ysRepeat[i] - 0.3)
        assert.ok(ysAfter[i] > ysRepeat[i], `steam puff ${i} moved backward after repeated poke: ${ysRepeat[i]} -> ${ysAfter[i]}`)
    }

    game.time = 22.0
    update(0, 22.0, game)
    assert.equal(morsel.visible, false)
    assert.equal(sparkles.visible, false)
    assert.equal(chopsticks.position.y, restChopY)
    disposeWorld(root, {} as Art)
  }
})

test('foxtails beside stations.launch clear the raised cliff wall across wind sway', () => {
  const root = new Group()
  const update = makePrologue(new Models(desktopQuality), root)
  const game = new Journey()
  game.visit(propsX.foxtail)
  const launchTufts = root.children.filter(child => child.position.x > propsX.hotpot && child.position.x < stations.launch)
  assert.equal(launchTufts.length, 2, 'expected two foxtail tufts between hotpot and launch')
  for (const t of [0, 0.5, 1.0, 1.5, 2.0, 2.5]) {
    game.time = t
    update(game, t)
    root.updateMatrixWorld(true)
    for (const tuft of launchTufts) {
      const box = new Box3()
      for (const child of tuft.children) {
        if ((child instanceof Mesh && !(child instanceof InstancedMesh)) || child instanceof Group)
          box.expandByObject(child)
      }
      assert.ok(box.max.x < stations.launch, `foxtail at x=${tuft.position.x} clipped launch cliff at t=${t}: max.x=${box.max.x}`)
    }
  }
  disposeWorld(root, {} as Art)
})
