import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
// eslint-disable-next-line test/no-import-node-test -- Shared built-in runner for journey tests.
import { test } from 'node:test'
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, ShaderMaterial, Texture, Vector3 } from 'three'
import { Journey } from '../src/game/journey'
import {
  divergenceMeterSpot,
  divergenceReadings,
  fieldStart,
  landmarks,
  meadowBounds,
  meadowWestWall,
  meadowWestWallSlope,
  stations,
  viewDirection,
  worldlineBranches,
  worldlineCopy,
  worldlineNodes,
} from '../src/game/level'
import { disposeWorld } from '../src/world/art'
import { GEAR_SPECS } from '../src/world/clockwork'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'

const idle = { right: 0, forward: 0, orbit: 0 }
const west = { ...idle, forward: -1 }
const east = { ...idle, forward: 1 }
const north = { ...idle, right: -1 }
const south = { ...idle, right: 1 }

function enterMeadow(game: Journey, x = fieldStart, z = 0) {
  game.visit(stations.threshold)
  game.depart()
  for (let i = 0; i < 12; i++)
    game.advance(0.1, idle, true)
  game.yaw = viewDirection
  game.x = x
  game.z = z
  game.y = game.floor
  game.vx = 0
  game.vz = 0
}

test('meadowWestWall stays open across the return corridor, symmetric, monotonic, and matches slope derivative', () => {
  for (const z of [-2.25, -1.5, 0, 1.2, 2.25]) {
    assert.equal(meadowWestWall(z), meadowBounds.west)
    assert.equal(meadowWestWallSlope(z), 0)
  }

  let prev: number = meadowBounds.west
  for (let z = 2.5; z <= meadowBounds.south; z += 0.5) {
    const x = meadowWestWall(z)
    assert.equal(x, meadowWestWall(-z))
    assert.ok(x > prev, `expected monotonic increase at z=${z}: ${x} <= ${prev}`)
    prev = x

    const h = 1e-4
    const approx = (meadowWestWall(z + h) - meadowWestWall(z - h)) / (2 * h)
    const exact = meadowWestWallSlope(z)
    assert.ok(Math.abs(exact - approx) < 1e-6, `slope mismatch at z=${z}: ${exact} vs ${approx}`)
    assert.equal(exact, -meadowWestWallSlope(-z))
  }
})

test('return corridor has zero damping and triggers returnToTrail cleanly', () => {
  const game = new Journey()
  enterMeadow(game, fieldStart, 0)
  game.advance(1 / 60, idle)
  assert.equal(game.boundaryEdge, null)
  assert.equal(game.boundaryIntensity, 0)

  for (const z of [0, 1.5, -1.5]) {
    const g = new Journey()
    enterMeadow(g, fieldStart, z)
    g.mount(true)
    for (let i = 0; i < 60 && g.phase === 'meadow'; i++)
      g.advance(1 / 60, west)
    assert.equal(g.phase, 'turn', `expected return transition at z=${z}`)
    assert.equal(g.boundaryNotice, null)
  }
})

test('riding west on both flanks smoothly funnels toward z=0 and triggers worldline notices', () => {
  for (const [startZ, expectedEdge] of [[25, 'choice'], [-25, 'pilot'], [10, 'choice'], [-10, 'pilot']] as const) {
    const game = new Journey()
    enterMeadow(game, meadowWestWall(startZ) + 6, startZ)
    game.mount(true)
    let sawNotice = false
    for (let i = 0; i < 240 && game.phase === 'meadow'; i++) {
      game.advance(1 / 60, west)
      const minX = Math.abs(game.z) > meadowBounds.corridorHalfZ ? meadowWestWall(game.z) : meadowBounds.west
      assert.ok(game.x >= minX - 1e-9, `escaped west wall at z=${game.z}: x=${game.x} < ${minX}`)
      assert.ok(Math.abs(game.z) <= meadowBounds.south + 1e-9)
      if (game.boundaryNotice === expectedEdge)
        sawNotice = true
    }
    assert.ok(Math.abs(game.z) < Math.abs(startZ) - 2, `failed to funnel from z=${startZ}, ended at z=${game.z}`)
    assert.ok(sawNotice, `expected ${expectedEdge} notice when riding west from z=${startZ}`)
  }

  // Dismounting near a flank keeps the parked scooter inside the curved west boundary.
  const dismountGame = new Journey()
  enterMeadow(dismountGame, meadowWestWall(20) + 0.1, 20)
  dismountGame.facing = 0
  dismountGame.mount(true)
  dismountGame.dismount(true)
  assert.ok(dismountGame.parked.x >= meadowWestWall(dismountGame.parked.z) + 0.4 - 1e-9)
})

test('walking west from z=6 stays in meadow with nearTrail true for 2 seconds', () => {
  const game = new Journey()
  enterMeadow(game, fieldStart, 6)
  for (let i = 0; i < 20; i++)
    game.advance(0.1, west)
  assert.equal(game.phase, 'meadow')
  assert.equal(game.nearTrail, true)
  assert.ok(game.z < 6 && game.z > 2.25)
})

test('western corners prioritize pilot/choice, avoid stationary spam, preserve seen across visit, and reset on restart', () => {
  const events: string[] = []
  const game = new Journey(e => events.push(e))
  enterMeadow(game, meadowWestWall(38) + 0.5, 38)
  game.mount(true)
  for (let i = 0; i < 30; i++)
    game.advance(1 / 60, { right: 1, forward: -1, orbit: 0 })
  assert.equal(game.boundaryEdge, 'choice')
  assert.equal(game.boundaryNotice, 'choice')
  assert.ok(game.worldlinesSeen.has('choice'))
  assert.equal(events.filter(e => e === 'discover').length, 1)

  // Staying latched against the boundary past timer + cooldown should not spam notices.
  for (let i = 0; i < 10 * 60; i++)
    game.advance(1 / 60, { right: 1, forward: -1, orbit: 0 })
  assert.equal(game.boundaryNotice, null)

  // Reaching a landmark clears an active boundary notice immediately.
  if (game.phase !== 'meadow')
    enterMeadow(game)
  game.boundaryNotice = 'choice'
  game.boundaryTimer = 4
  const home = landmarks[0]
  game.x = home.x - home.radius - 0.5
  game.z = home.z
  game.y = game.floor
  game.vx = 0
  game.vz = 0
  game.advance(1 / 60, idle)
  assert.equal(game.landmark?.id, 'house')
  assert.equal(game.boundaryNotice, null)

  // Shortcuts preserve worldlinesSeen (no duplicate discover effect), restart clears it.
  game.visit(stations.threshold)
  assert.ok(game.worldlinesSeen.has('choice'))
  assert.equal(game.boundaryNotice, null)
  assert.equal(game.boundaryEdge, null)
  game.depart()
  for (let i = 0; i < 12; i++)
    game.advance(0.1, idle, true)
  const beforeDiscover = events.filter(e => e === 'discover').length
  game.x = meadowWestWall(14) + 0.3
  game.z = 14
  game.y = game.floor
  for (let i = 0; i < 30; i++)
    game.advance(1 / 60, west)
  assert.equal(game.boundaryNotice, 'choice')
  assert.equal(events.filter(e => e === 'discover').length, beforeDiscover)

  game.restart()
  assert.equal(game.worldlinesSeen.size, 0)
  assert.equal(game.boundaryNotice, null)
  assert.equal(game.boundaryEdge, null)
  assert.equal(game.boundaryIntensity, 0)
})

test('east, north, and south horizon edges trigger future notice and stay in bounds', () => {
  for (const [x, z, move] of [
    [meadowBounds.east - 1, 0, east],
    [72, meadowBounds.north + 1, north],
    [72, meadowBounds.south - 1, south],
  ] as const) {
    const game = new Journey()
    enterMeadow(game, x, z)
    game.mount(true)
    for (let i = 0; i < 120; i++)
      game.advance(1 / 60, move)
    assert.ok(game.x <= meadowBounds.east + 1e-9)
    assert.ok(game.z >= meadowBounds.north - 1e-9 && game.z <= meadowBounds.south + 1e-9)
    assert.equal(game.boundaryEdge, 'future')
    assert.equal(game.boundaryNotice, 'future')
    assert.ok(Math.hypot(game.vx, game.vz) > 1.5, `expected smooth horizon banking instead of dead stop: vx=${game.vx}, vz=${game.vz}`)
  }

  for (const edge of ['pilot', 'choice', 'future'] as const) {
    for (const form of ['traveller', 'xiaoyun'] as const) {
      assert.ok(worldlineCopy[edge][form].title.length > 0)
      assert.ok(worldlineCopy[edge][form].text.length > 0)
    }
  }
})

test('worldlines layer uses keepColor Mesh-only fog-aware shaders synced to reveal', () => {
  const meadow = new Group()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const explore = makeMeadow(new Models(), meadow, art)
  const layer = meadow.getObjectByName('Worldlines')
  assert.ok(layer instanceof Group)
  assert.equal(layer.userData.keepColor, true)
  assert.equal(layer.visible, false)

  let shaderCount = 0
  const materials = new Set<ShaderMaterial>()
  layer.traverse((child) => {
    assert.ok(child instanceof Group || child instanceof Mesh, `unexpected non-Mesh node: ${child.type}`)
    if (child instanceof Mesh && child.material instanceof ShaderMaterial) {
      shaderCount++
      materials.add(child.material)
      assert.equal(child.material.fog, true)
      assert.match(child.material.fragmentShader, /#include <colorspace_fragment>\s*#include <fog_fragment>/)
      assert.doesNotMatch(child.material.fragmentShader, /smoothstep\(1\.0,\s*0\.65/)
      assert.doesNotMatch(child.material.fragmentShader, /pow\(/)
    }
  })
  assert.ok(shaderCount > 0)
  // Verify every elevated ribbon/curtain sits cleanly above terrain and western branches stay visible above the sunken bank.
  const positionsChecked: { x: number, y: number, z: number }[] = []
  layer.traverse((child) => {
    if (child instanceof Mesh && child.geometry.attributes.position) {
      const pos = child.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i) + child.position.x + (child.parent?.position.x ?? 0)
        const vy = pos.getY(i) + child.position.y + (child.parent?.position.y ?? 0)
        const vz = pos.getZ(i) + child.position.z + (child.parent?.position.z ?? 0)
        positionsChecked.push({ x: vx, y: vy, z: vz })
      }
    }
  })
  assert.ok(positionsChecked.some(p => p.x < 15 && p.y > 0.1), 'expected elevated western worldline branches above sunken bank')

  const game = new Journey()
  game.visit(stations.threshold)
  game.depart()
  game.turn = 0.444
  // Camera reveal is 0 under reduced motion at turn = 0.444; worldlines must stay hidden.
  explore(1, game, new Vector3(40, 5, 10), 0, true)
  assert.equal(layer.visible, false)

  explore(1, game, new Vector3(55, 5, 10), 0.5, true)
  assert.equal(layer.visible, true)
  for (const mat of materials)
    assert.equal(mat.uniforms.uReduced.value, 1)

  const emblem = layer.children.find(child => child instanceof Group)
  assert.ok(emblem instanceof Group)
  const y0 = emblem.position.y
  explore(2.4, game, new Vector3(55, 5, 10), 1, true)
  assert.equal(emblem.position.y, y0)
  assert.equal(layer.visible, true)
  for (const mat of materials) {
    assert.equal(mat.uniforms.uReveal.value, 1)
    if ('uGrow' in mat.uniforms)
      assert.equal(mat.uniforms.uGrow.value, 1)
  }

  // Non-reduced mode animates branch extension over meadowTime.
  game.meadowTime = 0.25
  explore(0.25, game, new Vector3(55, 5, 10), 1, false)
  const growEarly = [...materials].filter(m => 'uGrow' in m.uniforms).map(m => Number(m.uniforms.uGrow.value))
  assert.ok(growEarly.some(v => v < 0.9), 'expected staggered branch extension early in meadowTime')
  game.meadowTime = 6
  explore(6, game, new Vector3(55, 5, 10), 1, false)
  const growLate = [...materials].filter(m => 'uGrow' in m.uniforms).map(m => Number(m.uniforms.uGrow.value))
  assert.ok(growLate.every(v => v >= 0.7), 'expected all branches unfolded after 6s')

  // Verify InstancedMesh motes and 3-tier topology.
  let moteCount = 0
  layer.traverse((child) => {
    if (child instanceof InstancedMesh)
      moteCount += child.count
  })
  assert.equal(moteCount, 96)
  assert.equal(worldlineBranches.length, 16)
  for (const id of ['pilot', 'choice'] as const) {
    for (const tier of [1, 2, 3] as const)
      assert.ok(worldlineBranches.some(b => b.id === id && b.tier === tier && b.liftEnd > 0))
  }
  for (const [, z] of worldlineNodes)
    assert.ok(Math.abs(z) > meadowBounds.corridorHalfZ + 0.5)

  // Verify disposeWorld disposes every geometry, material, and instanced mesh inside the layer.
  let disposedMats = 0
  let disposedGeos = 0
  let disposedInst = 0
  const geometries = new Set<Mesh['geometry']>()
  layer.traverse((child) => {
    if (child instanceof Mesh)
      geometries.add(child.geometry)
    if (child instanceof InstancedMesh) {
      const origDispose = child.dispose.bind(child)
      child.dispose = () => {
        disposedInst++
        origDispose()
      }
    }
  })
  materials.forEach(m => m.addEventListener('dispose', () => disposedMats++))
  geometries.forEach(g => g.addEventListener('dispose', () => disposedGeos++))
  disposeWorld(meadow, art)
  assert.equal(disposedMats, materials.size)
  assert.equal(disposedGeos, geometries.size)
  assert.equal(disposedInst, 1)
})

test('toMeadow jumps directly into the 3D meadow preserving earned progress', () => {
  const game = new Journey()
  game.collected[0] = true
  game.choice = 'sky'
  game.vitalHomeDone = true
  game.vitalSeen.add('home')
  game.found.add('mill')
  game.worldlinesSeen.add('pilot')
  game.boundaryNotice = 'choice'
  game.boundaryTimer = 3
  game.toMeadow(true)

  assert.equal(game.phase, 'meadow')
  assert.equal(game.turn, 1)
  assert.equal(game.x, fieldStart)
  assert.equal(game.z, 0)
  assert.equal(game.unlocked, true)
  assert.equal(game.scooterUnlocked, true)
  assert.equal(game.riding, true)
  assert.equal(game.collected[0], true)
  assert.equal(game.choice, 'sky')
  assert.equal(game.vitalHomeDone, true)
  assert.ok(game.vitalSeen.has('home'))
  assert.ok(game.found.has('mill'))
  assert.ok(game.worldlinesSeen.has('pilot'))
  assert.equal(game.boundaryNotice, null)
})

test('sustained westward movement funnels completely into return corridor and preserves strong inward steering', () => {
  for (const fps of [10, 60, 240]) {
    for (const startZ of [6, -6]) {
      for (const riding of [false, true]) {
        const game = new Journey()
        enterMeadow(game, fieldStart, startZ)
        if (riding)
          game.mount(true)
        for (let i = 0; i < fps * 20 && game.phase === 'meadow'; i++)
          game.advance(1 / fps, west)
        assert.equal(game.phase, 'turn', `stalled at fps=${fps}, startZ=${startZ}, riding=${riding}, z=${game.z}, x=${game.x}`)
      }
    }
  }

  // Tiny westward input must not override intentional fast inward steering.
  const game = new Journey()
  enterMeadow(game, 53.295, 20)
  game.mount(true)
  for (let i = 0; i < 60; i++)
    game.advance(1 / 60, { right: -1, forward: -0.02, orbit: 0 })
  assert.ok(game.z < 14, `inward steering stalled: z=${game.z}`)

  // Pure north/south push near a western corner should still fire the horizon notice.
  const corner = new Journey()
  enterMeadow(corner, 54, -38.5)
  corner.mount(true)
  for (let i = 0; i < 90; i++)
    corner.advance(1 / 60, north)
  assert.equal(corner.boundaryEdge, 'future')
  assert.equal(corner.boundaryNotice, 'future')

  // Exiting and re-entering within 8s respects cooldown; after 8s it re-triggers.
  for (let i = 0; i < 60 * 5; i++)
    corner.advance(1 / 60, south)
  assert.equal(corner.boundaryNotice, null)
  corner.x = 54
  corner.z = -38.5
  for (let i = 0; i < 40; i++)
    corner.advance(1 / 60, north)
  assert.equal(corner.boundaryNotice, null)
  for (let i = 0; i < 60 * 4; i++)
    corner.advance(1 / 60, south)
  corner.x = 54
  corner.z = -38.5
  for (let i = 0; i < 40; i++)
    corner.advance(1 / 60, north)
  assert.equal(corner.boundaryNotice, 'future')

  // Diagonal scooter ride into the west flank still smoothly funnels toward z=0.
  const diag = new Journey()
  enterMeadow(diag, meadowWestWall(22) + 1.5, 22)
  diag.mount(true)
  for (let i = 0; i < 180; i++)
    diag.advance(1 / 60, { right: 0.5, forward: -1, orbit: 0 })
  assert.ok(diag.z < 20, `diagonal scooter ride snagged on flank: z=${diag.z}`)

  // Deliberate outward steering with only tiny westward tilt must NOT be reversed inward.
  const outward = new Journey()
  enterMeadow(outward, 51.155, 22)
  outward.mount(true)
  for (let i = 0; i < 180; i++)
    outward.advance(1 / 60, { right: 0.7, forward: -0.02, orbit: 0 })
  assert.ok(outward.z > 22, `deliberate outward steering was reversed: z=${outward.z}`)

  // Opposing analog steering along the east horizon must override the default banking sign.
  const analog = new Journey()
  enterMeadow(analog, meadowBounds.east - 1, 0)
  analog.mount(true)
  for (let i = 0; i < 60; i++)
    analog.advance(1 / 60, { right: 0.3, forward: 1, orbit: 0 })
  assert.ok(analog.z > 0.5, `opposing analog steering overridden by horizon banking: z=${analog.z}`)

  // Sustained east/north/south banking must keep moving tangentially around corners instead of pinning.
  for (const [x, z, move] of [
    [meadowBounds.east - 1, 0, east],
    [72, meadowBounds.north + 1, north],
    [72, meadowBounds.south - 1, south],
  ] as const) {
    const g = new Journey()
    enterMeadow(g, x, z)
    g.mount(true)
    for (let i = 0; i < 12 * 60; i++)
      g.advance(1 / 60, move)
    const beforeX = g.x
    const beforeZ = g.z
    for (let i = 0; i < 60; i++)
      g.advance(1 / 60, move)
    assert.ok(Math.hypot(g.x - beforeX, g.z - beforeZ) > 0.5, `stuck at corner (${x}, ${z}) -> (${g.x}, ${g.z})`)
  }
})

test('divergence meter cycles readings with 云之彼端 copy, renders outside Worldlines, and disposes cleanly', () => {
  assert.match(worldlineCopy.future.traveller.title, /云之彼端/)
  assert.match(worldlineCopy.future.traveller.title, /1\.048596%/)

  const game = new Journey()
  enterMeadow(game, divergenceMeterSpot.x, divergenceMeterSpot.z)
  assert.equal(game.interactable?.id, 'divergenceMeter')
  assert.equal(game.divergenceValue, '1.048596')

  game.boundaryNotice = 'pilot'
  game.boundaryTimer = 3
  for (let i = 0; i < divergenceReadings.length; i++) {
    const hit = game.interact()
    assert.equal(hit, 'divergenceMeter')
    assert.equal(game.divergenceIndex, i)
    assert.equal(game.divergenceValue, divergenceReadings[i])
    assert.match(game.egg?.title ?? '', new RegExp(divergenceReadings[i].replace('.', '\\.')))
    if (i === 0) {
      assert.match(game.egg?.title ?? '', /云之彼端/)
      assert.equal(game.boundaryNotice, null)
    }
  }
  game.interact()
  assert.equal(game.divergenceIndex, 0)
  assert.equal(game.divergenceValue, '1.048596')

  const meadow = new Group()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const explore = makeMeadow(new Models(), meadow, art)
  const worldlines = meadow.getObjectByName('Worldlines')
  const meter = meadow.getObjectByName('DivergenceMeter')
  assert.ok(worldlines instanceof Group)
  assert.ok(meter instanceof Group)
  assert.equal(worldlines.getObjectByName('DivergenceMeter'), undefined)

  explore(0.5, game, new Vector3(55, 5, 10), 0, false)
  assert.equal(meter.visible, false)

  explore(0.5, game, new Vector3(55, 5, 10), 1, false)
  assert.equal(meter.visible, true)

  // Exercise active Reading Steiner scramble and reduced-motion updates cleanly.
  game.time += 0.2
  explore(0.7, game, new Vector3(55, 5, 10), 1, false)
  explore(0.9, game, new Vector3(55, 5, 10), 1, true)

  const disposed = new Set<object>()
  meter.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.addEventListener('dispose', () => disposed.add(child.geometry))
      for (const mat of [child.material].flat())
        mat.addEventListener('dispose', () => disposed.add(mat))
    }
  })
  assert.ok(disposed.size === 0)
  disposeWorld(meadow, art)
  assert.ok(disposed.size > 0)
})

test('WorldlineClockwork flanks both sides safely outside Worldlines, respects reduced motion and Reading Steiner surge, and disposes cleanly', () => {
  const meadow = new Group()
  const art = new Proxy({ turf: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
  const explore = makeMeadow(new Models(), meadow, art)
  const worldlines = meadow.getObjectByName('Worldlines')
  const clockwork = meadow.getObjectByName('WorldlineClockwork')
  assert.ok(worldlines instanceof Group)
  assert.ok(clockwork instanceof Group)
  assert.equal(worldlines.getObjectByName('WorldlineClockwork'), undefined)
  assert.equal(clockwork.visible, false)

  const game = new Journey()
  game.visit(stations.threshold)
  game.depart()
  game.turn = 0.444
  explore(1, game, new Vector3(40, 5, 10), 0, true)
  assert.equal(clockwork.visible, false)

  // Check gear instanced meshes, spatial bounds, and fog-aware keepColor glow shaders.
  const gearMeshes: InstancedMesh[] = []
  const uniqueShaders = new Set<ShaderMaterial>()
  let northCount = 0
  let southCount = 0
  const mat = new Matrix4()
  const pos = new Vector3()
  const quat = new Quaternion()
  const scale = new Vector3()
  const axle = new Vector3()

  clockwork.traverse((child) => {
    if (child instanceof InstancedMesh)
      assert.equal(child.frustumCulled, false, `expected frustumCulled=false on ${child.name}`)

    if (child instanceof InstancedMesh && child.name.startsWith('ClockworkGears_')) {
      gearMeshes.push(child)
      const type = child.name.replace('ClockworkGears_', '') as keyof typeof GEAR_SPECS
      const spec = GEAR_SPECS[type]
      assert.ok(spec, `unknown gear archetype: ${type}`)
      for (let i = 0; i < child.count; i++) {
        child.getMatrixAt(i, mat)
        mat.decompose(pos, quat, scale)
        assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z))
        const r = scale.x
        const halfT = (spec.thickness * r) / 2
        axle.set(0, 0, 1).applyQuaternion(quat)
        const wx = Math.abs(axle.x)
        const wz = Math.abs(axle.z)
        const xExtent = r * Math.sqrt(Math.max(0, 1 - wx * wx)) + halfT * wx
        const zExtent = r * Math.sqrt(Math.max(0, 1 - wz * wz)) + halfT * wz
        assert.ok(Math.abs(pos.z) - zExtent >= 2.5, `gear ${child.name}[${i}] intrudes corridor: |z|=${Math.abs(pos.z)}, zExtent=${zExtent}`)
        assert.ok(pos.x + xExtent <= meadowWestWall(pos.z) - 0.4, `gear ${child.name}[${i}] crosses west wall: x=${pos.x}, xExtent=${xExtent}, wall=${meadowWestWall(pos.z)}`)
        if (pos.z < -3)
          northCount++
        if (pos.z > 3)
          southCount++
      }
    }

    if (child instanceof Mesh && child.material instanceof ShaderMaterial) {
      uniqueShaders.add(child.material)
      assert.equal(child.material.fog, true)
      assert.match(child.material.fragmentShader, /#include <colorspace_fragment>\s*#include <fog_fragment>/)
      assert.doesNotMatch(child.material.fragmentShader, /pow\(/)
    }
  })

  assert.equal(gearMeshes.length, 4)
  assert.ok(northCount > 0 && southCount > 0, `expected gears on both flanks: north=${northCount}, south=${southCount}`)
  assert.equal(uniqueShaders.size, 6)
  assert.ok(clockwork.getObjectByName('ClockworkRipples') instanceof InstancedMesh)
  assert.ok(clockwork.getObjectByName('ClockworkCloudSea') instanceof Group)
  assert.ok(clockwork.getObjectByName('ClockworkPillars') instanceof Group)
  const sparkInst = clockwork.getObjectByName('ClockworkSparks')
  assert.ok(sparkInst instanceof InstancedMesh && sparkInst.frustumCulled === false)

  // Night mode toggle smoothly advances uNight on all clockwork shaders.
  game.nightMode = true
  explore(0.1, game, new Vector3(55, 5, 10), 1, true)
  for (const s of uniqueShaders)
    assert.equal(s.uniforms.uNight.value, 1)
  game.nightMode = false
  explore(0.1, game, new Vector3(55, 5, 10), 1, true)
  for (const s of uniqueShaders)
    assert.equal(s.uniforms.uNight.value, 0)

  // Reduced motion holds static pose identical across timestamps.
  explore(1, game, new Vector3(55, 5, 10), 1, true)
  assert.equal(clockwork.visible, true)
  assert.equal(clockwork.position.y, 0)
  const snapshotA = gearMeshes.map(mesh => Array.from(mesh.instanceMatrix.array))
  explore(2.4, game, new Vector3(55, 5, 10), 1, true)
  const snapshotB = gearMeshes.map(mesh => Array.from(mesh.instanceMatrix.array))
  assert.deepEqual(snapshotA, snapshotB)

  // Non-reduced staggered emergence: near gears rise ahead of far titan gears, and settle at reveal = 1.
  const finalYs = gearMeshes.map((mesh) => {
    const ys: number[] = []
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      mat.decompose(pos, quat, scale)
      ys.push(pos.y)
    }
    return ys
  })
  explore(0.5, game, new Vector3(55, 5, 10), 0.5, false)
  assert.equal(clockwork.position.y, 0)
  let nearOffset = 0
  let farOffset = 0
  for (let mIdx = 0; mIdx < gearMeshes.length; mIdx++) {
    const mesh = gearMeshes[mIdx]
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      mat.decompose(pos, quat, scale)
      const diff = pos.y - finalYs[mIdx][i]
      if (pos.x >= 32)
        nearOffset = diff
      if (pos.x < -10)
        farOffset = diff
    }
  }
  assert.ok(nearOffset > farOffset + 1.0, `expected near gears (${nearOffset.toFixed(2)}) ahead of far titans (${farOffset.toFixed(2)})`)

  // Full reveal + Reading Steiner surge + boundary acceleration keep every matrix finite and animating.
  const effectEvents: string[] = []
  const surgeGame = new Journey(e => effectEvents.push(e))
  enterMeadow(surgeGame, divergenceMeterSpot.x, divergenceMeterSpot.z)
  surgeGame.interact()
  assert.ok(effectEvents.includes('divergence'), 'expected divergence effect from divergenceMeter')
  surgeGame.boundaryIntensity = 0.8
  explore(0.6, surgeGame, new Vector3(55, 5, 10), 1, false)
  const animatedA = gearMeshes.map(mesh => Array.from(mesh.instanceMatrix.array))
  explore(0.9, surgeGame, new Vector3(55, 5, 10), 1, false)
  const animatedB = gearMeshes.map(mesh => Array.from(mesh.instanceMatrix.array))
  assert.notDeepEqual(animatedA, animatedB)
  for (let mIdx = 0; mIdx < gearMeshes.length; mIdx++) {
    const mesh = gearMeshes[mIdx]
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      mat.decompose(pos, quat, scale)
      assert.ok(Math.abs(pos.y - finalYs[mIdx][i]) < 1e-4, `expected settled gear y at reveal=1: ${pos.y} vs ${finalYs[mIdx][i]}`)
    }
    for (const v of mesh.instanceMatrix.array)
      assert.ok(Number.isFinite(v))
  }

  // Verify disposeWorld disposes clockwork geometries, materials, and instanced meshes.
  const disposedGeos = new Set<object>()
  const disposedMats = new Set<object>()
  let disposedInst = 0
  let expectedInst = 0
  clockwork.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.addEventListener('dispose', () => disposedGeos.add(child.geometry))
      for (const m of [child.material].flat())
        m.addEventListener('dispose', () => disposedMats.add(m))
    }
    if (child instanceof InstancedMesh) {
      expectedInst++
      const orig = child.dispose.bind(child)
      child.dispose = () => {
        disposedInst++
        orig()
      }
    }
  })
  assert.ok(expectedInst >= 8)
  disposeWorld(meadow, art)
  assert.ok(disposedGeos.size > 0)
  assert.ok(disposedMats.size > 0)
  assert.equal(disposedInst, expectedInst)
})
