import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { AdditiveBlending, Box3, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, SphereGeometry, Sprite, Texture, Triangle, Vector3 } from 'three'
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
import { buildGzCockroach, buildWatermelonPlatter, buildYunLeFunLogo, buildYunTodoStand } from '../src/world/workEggs'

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
