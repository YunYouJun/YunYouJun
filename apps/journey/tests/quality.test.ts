import type { Art } from '../src/world/textures'
import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
// eslint-disable-next-line test/no-import-node-test -- Match the journey test runner.
import { test } from 'node:test'
import { Group, InstancedMesh, LessEqualDepth, Matrix4, Mesh, MeshBasicMaterial, ShaderMaterial, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Journey } from '../src/game/journey'
import { stations } from '../src/game/level'
import { backdrop } from '../src/world/art'
import { setTrailCullMargin, TRAIL_CULL_MARGIN } from '../src/world/cull'
import { makeMeadow } from '../src/world/meadow'
import { Models } from '../src/world/models'
import { makePalette } from '../src/world/palette'
import { makePlayer } from '../src/world/player'
import { AdaptivePixelRatio, desktopQuality, detectQuality, mobileQuality } from '../src/world/quality'
import { createScooter } from '../src/world/scooter'
import { makeStreetlights } from '../src/world/streetlights'
import { makeTrail } from '../src/world/trail'
import { buildTraveller } from '../src/world/traveller'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.glb?url'))
      return { url: 'journey-stub:cloud.glb', shortCircuit: true }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url === 'journey-stub:cloud.glb')
      return { format: 'module', source: 'export default "stub://cloud.glb"', shortCircuit: true }
    return nextLoad(url, context)
  },
})

test('detectQuality selects desktop, mid-width desktop, and mobile profiles', () => {
  const desktop = detectQuality({ innerWidth: 1440, innerHeight: 900, coarsePointer: false, maxTouchPoints: 0 })
  assert.equal(desktop, desktopQuality)
  assert.equal(desktop.shadowSize, 1536)

  const mid = detectQuality({ innerWidth: 820, innerHeight: 720, coarsePointer: false, maxTouchPoints: 0 })
  assert.equal(mid.mobile, false)
  assert.equal(mid.shadowSize, 1024)
  assert.equal(mid.maxPixelRatio, desktopQuality.maxPixelRatio)

  const coarse = detectQuality({ innerWidth: 1024, innerHeight: 768, coarsePointer: true, maxTouchPoints: 5 })
  assert.equal(coarse, mobileQuality)
  assert.equal(coarse.mobile, true)
  assert.equal(coarse.shadowSize, 512)

  const narrowTouch = detectQuality({ innerWidth: 390, innerHeight: 844, coarsePointer: false, maxTouchPoints: 5 })
  assert.equal(narrowTouch, mobileQuality)
})

test('AdaptivePixelRatio steps down only after sustained slow frames and respects cooldown and floor', () => {
  const dpr = new AdaptivePixelRatio(1.25, 0.9, true)
  assert.equal(dpr.current, 1.25)

  // Stable 60fps window does not step down.
  for (let i = 0; i < 60; i++)
    assert.equal(dpr.sample(0.016, i * 16), null)
  assert.equal(dpr.current, 1.25)

  // Large pause/tab-return spikes are ignored.
  for (let i = 0; i < 60; i++)
    assert.equal(dpr.sample(0.15, 1000 + i * 150), null)
  assert.equal(dpr.current, 1.25)

  // Sustained slow frames (<33fps) step down from 1.25 -> 1.1.
  let stepped: number | null = null
  for (let i = 0; i < 45; i++) {
    const next = dpr.sample(0.04, 2000 + i * 40)
    if (next !== null)
      stepped = next
  }
  assert.equal(stepped, 1.1)
  assert.equal(dpr.current, 1.1)

  // Cooldown prevents stepping down immediately again within 3000ms.
  for (let i = 0; i < 45; i++)
    assert.equal(dpr.sample(0.04, 4000 + i * 40), null)
  assert.equal(dpr.current, 1.1)

  // After cooldown, steps down toward floor (1.1 -> 0.95 -> 0.9).
  stepped = null
  for (let i = 0; i < 45; i++) {
    const next = dpr.sample(0.04, 7500 + i * 40)
    if (next !== null)
      stepped = next
  }
  assert.equal(stepped, 0.95)
  stepped = null
  for (let i = 0; i < 45; i++) {
    const next = dpr.sample(0.04, 11000 + i * 40)
    if (next !== null)
      stepped = next
  }
  assert.equal(stepped, 0.9)
  assert.equal(dpr.current, 0.9)

  // Floor holds steady.
  for (let i = 0; i < 45; i++)
    assert.equal(dpr.sample(0.05, 15000 + i * 50), null)
  assert.equal(dpr.current, 0.9)

  // Disabled adaptive DPR never changes.
  const fixed = new AdaptivePixelRatio(1.65, 1.25, false)
  for (let i = 0; i < 90; i++)
    assert.equal(fixed.sample(0.05, i * 50), null)
  assert.equal(fixed.current, 1.65)
})

test('mobile quality profile trims sky, meadow, worldlines, flight, and streetlight workloads and keeps Early-Z sky', async () => {
  const plants = new Texture()
  const turf = new Texture()
  const art = new Proxy({ turf, plants } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })

  // Sky + cloud puffs (Early-Z enabled).
  const root = new Group()
  const trail = new Group()
  const meadow = new Group()
  root.add(trail, meadow)
  const palette = makePalette(root, trail, meadow)
  backdrop(root, art, palette.uniforms, mobileQuality)
  const puffs = root.children.find(c => c instanceof InstancedMesh)
  assert.ok(puffs instanceof InstancedMesh)
  assert.equal(puffs.count, mobileQuality.cloudPuffCount)
  const sky = root.children.find(c => c instanceof Mesh && c.material instanceof ShaderMaterial && !(c instanceof InstancedMesh))
  assert.ok(sky instanceof Mesh && sky.material instanceof ShaderMaterial)
  assert.equal(sky.renderOrder, 1000)
  assert.equal(sky.material.depthTest, true)
  assert.equal(sky.material.depthWrite, false)
  assert.equal(sky.material.depthFunc, LessEqualDepth)
  assert.match(sky.material.fragmentShader, /for \(int i = 0; i < 3; i\+\+\)/)
  assert.equal(sky.material.fragmentShader.includes('fineDust'), false)
  assert.equal(sky.material.fragmentShader.includes('trailsFine'), false)
  palette.dispose()

  // Meadow terrain segments, grass counts, alphaToCoverage, and worldline motes.
  const mobileMeadow = new Group()
  makeMeadow(new Models(), mobileMeadow, art, mobileQuality)
  const terrainMesh = mobileMeadow.children.find(c => c instanceof Mesh && c.material.map === art.turf)
  assert.ok(terrainMesh instanceof Mesh)
  const posAttr = terrainMesh.geometry.attributes.position
  assert.equal(posAttr.count, (mobileQuality.terrainSegments[0] + 1) * (mobileQuality.terrainSegments[1] + 1))

  const worldlines = mobileMeadow.getObjectByName('Worldlines')
  assert.ok(worldlines)
  let moteCount = 0
  worldlines.traverse((c) => {
    if (c instanceof InstancedMesh)
      moteCount += c.count
  })
  assert.equal(moteCount, mobileQuality.worldlineMotes)

  // Desktop vs mobile WorldlineClockwork budget comparison.
  const desktopMeadow = new Group()
  makeMeadow(new Models(), desktopMeadow, art, desktopQuality)
  const desktopClockwork = desktopMeadow.getObjectByName('WorldlineClockwork')
  const mobileClockwork = mobileMeadow.getObjectByName('WorldlineClockwork')
  assert.ok(desktopClockwork instanceof Group && mobileClockwork instanceof Group)
  const clockworkStats = (rootGroup: Group) => {
    let instances = 0
    let north = 0
    let south = 0
    let tris = 0
    const m = new Matrix4()
    rootGroup.traverse((c) => {
      if (c instanceof InstancedMesh)
        assert.equal(c.frustumCulled, false, `expected frustumCulled=false on ${c.name}`)
      if (c instanceof InstancedMesh && c.name.startsWith('ClockworkGears_')) {
        instances += c.count
        const g = c.geometry
        const base = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3
        tris += Math.round(base * c.count)
        for (let i = 0; i < c.count; i++) {
          c.getMatrixAt(i, m)
          if (m.elements[14] < -3)
            north++
          if (m.elements[14] > 3)
            south++
        }
      }
    })
    return { instances, north, south, tris }
  }
  const dStats = clockworkStats(desktopClockwork)
  const mStats = clockworkStats(mobileClockwork)
  assert.ok(mStats.north > 0 && mStats.south > 0)
  assert.ok(mStats.instances < dStats.instances, `expected fewer mobile gear instances: ${mStats.instances} vs ${dStats.instances}`)
  assert.ok(mStats.tris < dStats.tris * 0.5, `expected mobile gear tris (${mStats.tris}) < 50% of desktop (${dStats.tris})`)

  const plantsMeshes = mobileMeadow.children.filter((c): c is InstancedMesh => c instanceof InstancedMesh && c.material instanceof MeshBasicMaterial && c.material.map === art.plants)
  assert.ok(plantsMeshes.length > 0)
  for (const mesh of plantsMeshes) {
    assert.ok(mesh.material instanceof MeshBasicMaterial)
    assert.equal(mesh.material.alphaToCoverage, false)
  }

  // Flight petals count.
  const { makeFlight } = await import('../src/world/flight')
  const flightGroup = new Group()
  const originalLoad = GLTFLoader.prototype.load
  GLTFLoader.prototype.load = () => {}
  try {
    makeFlight(new Models(), flightGroup, mobileQuality)
  }
  finally {
    GLTFLoader.prototype.load = originalLoad
  }
  const instMeshes = flightGroup.children.filter(c => c instanceof InstancedMesh)
  assert.ok(instMeshes.some(m => m.count === mobileQuality.flightPetals))

  // Streetlight fireflies count.
  const lampTrail = new Group()
  makeStreetlights(new Models(), lampTrail, art, mobileQuality)
  const fireflies = lampTrail.children.find(c => c instanceof InstancedMesh)
  assert.ok(fireflies instanceof InstancedMesh)
  assert.equal(fireflies.count, mobileQuality.fireflyCount)
})

function countMeshStats(root: Group, visibleOnly = false) {
  let drawCalls = 0
  let tris = 0
  const walk = (obj: Group | Mesh) => {
    if (visibleOnly && !obj.visible)
      return
    if (obj instanceof Mesh) {
      drawCalls++
      const g = obj.geometry
      const base = g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3
      tris += Math.round(base * (obj instanceof InstancedMesh ? obj.count : 1))
    }
    for (const child of obj.children) {
      if (child instanceof Group || child instanceof Mesh)
        walk(child)
    }
  }
  walk(root)
  return { drawCalls, tris }
}

test('mobile LOD cuts hero, scooter, and trail visible triangles and draw calls dramatically while keeping rig nodes', () => {
  const mobileModels = new Models(mobileQuality)
  assert.equal(mobileModels.quality.roundedSegments, 1)
  assert.deepEqual(mobileModels.quality.sphereSegments, [12, 8])
  assert.equal(mobileModels.quality.cylinderSegments, 7)

  const heroGroup = new Group()
  buildTraveller(mobileModels, heroGroup)
  const heroStats = countMeshStats(heroGroup)
  assert.ok(heroStats.tris < 65_000, `mobile hero tris=${heroStats.tris} should be < 65000`)
  for (const name of ['Backpack', 'Head', 'Scarf', 'RightHand', 'LeftHand'])
    assert.ok(heroGroup.getObjectByName(name), `missing ${name}`)

  const scooter = createScooter(true)
  const scooterStats = countMeshStats(scooter.root)
  assert.ok(scooterStats.drawCalls <= 16, `mobile scooter drawCalls=${scooterStats.drawCalls} should be <= 16`)
  for (const name of ['FrontWheel', 'RearWheel', 'Steering', 'Kickstand', 'Saddle', 'GripL', 'GripR', 'Windscreen', 'PhoneMount', 'Backrest', 'Dashboard', 'TailLamp', 'YunbotEmblem'])
    assert.ok(scooter.root.getObjectByName(name), `missing ${name}`)

  const playerGroup = new Group()
  const { walk, parked } = makePlayer(new Models(mobileQuality), playerGroup)
  const game = new Journey()
  setTrailCullMargin(mobileQuality.trailCullMargin)
  try {
    game.visit(-80)
    walk(game, 0, true, undefined, false, 0)
    assert.equal(parked.visible, false)
    game.visit(stations.scooter)
    walk(game, 0, true, undefined, false, 0)
    assert.equal(parked.visible, true)

    const art = new Proxy({ turf: new Texture(), plants: new Texture() } as Art, { get: (obj, k: keyof Art) => obj[k] ?? new Texture() })
    const trail = new Group()
    const updateTrail = makeTrail(new Models(mobileQuality), trail, art, mobileQuality)
    const total = countMeshStats(trail, false)
    game.visit(-80)
    game.time = 1
    updateTrail(game, 1, 0.016)
    const visible = countMeshStats(trail, true)
    assert.ok(visible.tris < total.tris * 0.4, `visible tris=${visible.tris} should be < 40% of total=${total.tris}`)
    assert.ok(visible.drawCalls < total.drawCalls * 0.4, `visible drawCalls=${visible.drawCalls} should be < 40% of total=${total.drawCalls}`)
  }
  finally {
    setTrailCullMargin(TRAIL_CULL_MARGIN)
  }
})
