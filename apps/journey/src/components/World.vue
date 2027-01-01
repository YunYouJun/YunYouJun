<script setup lang="ts">
import type { Material, Object3D } from 'three'
import type { Journey } from '../game/journey'
import type { FrameAnchors } from '../world/anchors'
import type { QualityProfile } from '../world/quality'
import type { Art } from '../world/textures'
import type { Xiaoyun } from '../world/xiaoyun'
import {
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Line,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  Raycaster,
  Scene,
  Sprite,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { heroHeadWorldAnchor, interactableWorldAnchor, projectWorldToScreen } from '../world/anchors'
import { backdrop, disposeWorld } from '../world/art'
import { FollowCamera } from '../world/camera'
import { clearCloudModelCache, whenCloudModelLoaded } from '../world/cloudModel'
import { setTrailCullMargin, TRAIL_CULL_MARGIN } from '../world/cull'
import { cloudUrl, makeFlight } from '../world/flight'
import { makeHomeInterior } from '../world/homeInterior'
import { updateVisibleWorldMatrices } from '../world/matrixUpdate'
import { makeMeadow } from '../world/meadow'
import { group, Models } from '../world/models'
import { makePalette } from '../world/palette'
import { makePlayer } from '../world/player'
import { IdlePreloader } from '../world/preloader'
import { makePuppy } from '../world/puppy'
import { AdaptivePixelRatio } from '../world/quality'
import { makeStreetlights } from '../world/streetlights'
import { makeTrail } from '../world/trail'

const props = defineProps<{
  game: Journey
  xiaoyun?: Xiaoyun
  art: Art
  quality: QualityProfile
  entered: boolean
  paused: boolean
  bagOpen: boolean
  colorReveal: boolean
  watching: boolean
  reduced: boolean
  onAnchors?: (anchors: FrameAnchors) => void
}>()
const emit = defineEmits<{ step: [seconds: number], ready: [], openBag: [], bagReady: [], error: [err: unknown] }>()
const { game, art, quality } = props
setTrailCullMargin(quality.trailCullMargin)
const canvas = ref<HTMLCanvasElement>()
const scene = new Scene()
scene.matrixWorldAutoUpdate = false
scene.matrixAutoUpdate = false
const cam = new PerspectiveCamera(44, 1, 0.05, 175)
const root = new Group()
root.matrixAutoUpdate = false
scene.add(root)
scene.updateMatrixWorld(true)
const rig = new FollowCamera()
const models = new Models(quality)
const trail = group(root)
const meadow = group(root)
const puppyGroup = group(root)
const homeInterior = group(root)
homeInterior.visible = false
const { walk, hero, patPuppy, scooter, passengerMount } = makePlayer(models, root, art.soft, cloudUrl)
const bag = hero.getObjectByName('Backpack')!
const focus = new Vector3()
const zoom = new Matrix4()
const nearVec = new Vector3()
const dirVec = new Vector3()
const anchorWorld = new Vector3()
const heroWorld = new Vector3()
const frameAnchors: FrameAnchors = {
  interact: { x: 0, y: 0, visible: false },
  hero: { x: 0, y: 0, visible: false },
  wish: { x: 0, y: 0, visible: false },
  width: 1,
  height: 1,
}
const raycaster = new Raycaster()
let renderer: WebGLRenderer | undefined

function pickBag(x: number, y: number) {
  if (!renderer || props.paused || game.form !== 'traveller')
    return
  // The trail uses a parallel projection on the same camera as the meadow.
  // Unproject both ends instead of assuming all rays begin at the camera.
  nearVec.set(x, y, -1).unproject(cam)
  dirVec.set(x, y, 1).unproject(cam).sub(nearVec).normalize()
  raycaster.set(nearVec, dirVec)
  const hit = game.riding ? raycaster.intersectObjects([hero, scooter.root])[0] : raycaster.intersectObject(hero)[0]
  if (hit && bag.getObjectById(hit.object.id))
    emit('openBag')
}
defineExpose({ pickBag, uploadTexture })

const travel = makeTrail(models, trail, art, quality)
const { update: updateStreetlights, nearestLampPositions, mountMeadowLamps } = makeStreetlights(models, trail, art, quality)
const flightGroup = group(root)
const { update: fly, plane, wishPlane } = makeFlight(models, flightGroup, quality)
let explore: ReturnType<typeof makeMeadow> | undefined
let exploreHome: ReturnType<typeof makeHomeInterior> | undefined
let updatePuppy: ReturnType<typeof makePuppy>['update'] | undefined
const sun = new DirectionalLight('#fff0d0', 2.24)
sun.castShadow = true
sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize)
sun.shadow.radius = quality.shadowRadius
const frustum = quality.shadowFrustum
Object.assign(sun.shadow.camera, { left: -frustum, right: frustum, bottom: -frustum, top: frustum, near: 0.3, far: 47 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -0.00024
sun.shadow.normalBias = 0.021
const sunOffset = new Vector3(6, 12, 5)
const lightDir = sunOffset.clone().normalize()
const lightRight = new Vector3(0, 1, 0).cross(lightDir).normalize()
const lightUp = lightDir.clone().cross(lightRight)
const snappedTarget = new Vector3()
const texelSize = (2 * frustum) / quality.shadowSize
const hemi = new HemisphereLight('#d8f0ff', '#f0d8c4', 1.48)
const lampLightA = new PointLight('#ffc978', 0, 22, 1.15)
const lampLightB = new PointLight('#ffc978', 0, 22, 1.15)
const lampPosA = new Vector3()
const lampPosB = new Vector3()
root.add(sun, sun.target, hemi, lampLightA, lampLightB)
const fog = new Fog('#cbe7f6', 38, 104)
scene.fog = fog
const daySun = new Color('#fff0d0')
const nightSun = new Color('#9ec4ff')
const daySkyHemi = new Color('#d8f0ff')
const nightSkyHemi = new Color('#305698')
const dayGroundHemi = new Color('#f0d8c4')
const nightGroundHemi = new Color('#131d36')
const dayFog = new Color('#cbe7f6')
const nightFog = new Color('#0e2148')
const dayClear = new Color('#408dde')
const nightClear = new Color('#07122c')
const scratchClear = new Color()
let nightBlend = 0
let lastNightBlend = -1
let lastInHome: boolean | undefined
const adaptiveDpr = new AdaptivePixelRatio(
  quality.maxPixelRatio,
  quality.minAdaptivePixelRatio,
  quality.mobile,
)
let lastWidth = 1
let lastHeight = 1
const shade = new Mesh(new PlaneGeometry(1.29, 0.81), new MeshBasicMaterial({
  map: art.soft,
  color: '#241920',
  depthWrite: false,
  transparent: true,
}))
shade.rotation.x = -Math.PI / 2
root.add(shade)
const palette = makePalette(root, trail, meadow)
const sky = backdrop(root, art, palette.uniforms, quality)

let resizeObserver: ResizeObserver | undefined
let raf = 0
let last = 0
let aspect = 1
let ready = false
let opening = false
let contextLost = false
let initializedTextures = new WeakSet<Texture>()
let compiledSubtrees = new WeakMap<Object3D, Promise<void>>()
let compileGeneration = 0
let unmounted = false
let textureBatchHandle = 0
let textureBatchIsIdle = false
let textureBatchStep: (() => void) | undefined
let textureBatchResume: (() => void) | undefined
let textureBatchAbort: (() => void) | undefined
let pendingCloudWarmup = false
const pendingTextureUploads: Texture[] = []
const queuedTextureUploads = new Set<Texture>()
let uploadBatchHandle = 0
let uploadBatchIsIdle = false
const textureMapKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'] as const

function clearTextureBatchTimer() {
  if (!textureBatchHandle)
    return
  if (textureBatchIsIdle && typeof cancelIdleCallback === 'function')
    cancelIdleCallback(textureBatchHandle)
  else
    clearTimeout(textureBatchHandle)
  textureBatchHandle = 0
}

function pauseTextureBatch() {
  clearTextureBatchTimer()
  if (textureBatchStep)
    textureBatchResume = textureBatchStep
}

function resumeTextureBatch() {
  if (unmounted || !renderer || contextLost || props.paused || textureBatchHandle || !textureBatchResume)
    return
  const resume = textureBatchResume
  textureBatchResume = undefined
  resume()
}

function abortTextureBatch() {
  clearTextureBatchTimer()
  textureBatchStep = undefined
  textureBatchResume = undefined
  const abort = textureBatchAbort
  textureBatchAbort = undefined
  abort?.()
}

function initTextureOnce(tex: Texture | null | undefined) {
  if (!renderer || contextLost || !tex || initializedTextures.has(tex))
    return
  if (!tex.image || tex.userData?.deferredPending)
    return
  initializedTextures.add(tex)
  renderer.initTexture(tex)
}

function clearUploadBatch() {
  if (!uploadBatchHandle)
    return
  if (uploadBatchIsIdle && typeof cancelIdleCallback === 'function')
    cancelIdleCallback(uploadBatchHandle)
  else
    clearTimeout(uploadBatchHandle)
  uploadBatchHandle = 0
}

function scheduleUploadBatch() {
  if (uploadBatchHandle || unmounted || !renderer || contextLost || props.paused || pendingTextureUploads.length === 0)
    return
  const limit = quality.mobile ? 1 : 4
  const flush = () => {
    uploadBatchHandle = 0
    if (unmounted || !renderer || contextLost || props.paused)
      return
    let uploaded = 0
    while (uploaded < limit && pendingTextureUploads.length > 0) {
      const tex = pendingTextureUploads.shift()!
      queuedTextureUploads.delete(tex)
      if (!tex.image || tex.userData?.deferredPending || initializedTextures.has(tex))
        continue
      initTextureOnce(tex)
      uploaded++
    }
    if (uploaded > 0)
      invalidate()
    if (pendingTextureUploads.length > 0)
      scheduleUploadBatch()
  }
  if (typeof requestIdleCallback === 'function') {
    uploadBatchIsIdle = true
    uploadBatchHandle = requestIdleCallback(flush, { timeout: 250 })
  }
  else {
    uploadBatchIsIdle = false
    uploadBatchHandle = window.setTimeout(flush, 16)
  }
}

function uploadTexture(tex: Texture) {
  if (unmounted || !tex.image || tex.userData?.deferredPending || initializedTextures.has(tex) || queuedTextureUploads.has(tex))
    return
  queuedTextureUploads.add(tex)
  pendingTextureUploads.push(tex)
  scheduleUploadBatch()
}

function initObjectTextures(obj: Object3D) {
  const matField = (obj as { material?: Material | Material[] }).material
  if (!matField)
    return
  const materials: Material[] = Array.isArray(matField) ? matField : [matField]
  for (const mat of materials) {
    const record = mat as unknown as Record<string, unknown>
    for (const key of textureMapKeys) {
      const tex = record[key]
      if (tex instanceof Texture)
        initTextureOnce(tex)
    }
  }
}

function shaderVariantKey(obj: Object3D, mat: Material): string {
  const rec = mat as unknown as Record<string, unknown>
  const geo = (obj as { geometry?: { attributes?: Record<string, unknown>, morphAttributes?: { position?: unknown[] } } }).geometry
  const attrs = geo?.attributes
  return [
    mat.type,
    typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '',
    obj.type,
    Number(Boolean(geo?.morphAttributes?.position?.length)),
    Number(Boolean(attrs?.color)),
    Number(Boolean(attrs?.uv)),
    Number(Boolean(attrs?.normal)),
    Number(Boolean(rec.map)),
    Number(Boolean(rec.alphaMap)),
    Number(Boolean(rec.emissiveMap)),
    Number(Boolean(rec.vertexColors)),
    Number(Boolean(rec.transparent)),
    Number(Boolean(rec.alphaHash)),
    Number((rec.alphaTest as number | undefined) ? (rec.alphaTest as number) > 0 : false),
    Number(Boolean(rec.fog)),
    String(rec.side ?? ''),
    Number(Boolean(obj.receiveShadow)),
    Number(Boolean(rec.flatShading)),
    Number(Boolean(rec.alphaToCoverage)),
  ].join('|')
}

function collectCompileTargets(target: Object3D): Object3D[] {
  const seen = new Set<string>()
  const targets: Object3D[] = []
  target.traverse((obj) => {
    const isRenderable = obj instanceof Mesh || obj instanceof Sprite || obj instanceof Points || obj instanceof Line
    if (!isRenderable)
      return
    const matField = (obj as { material?: Material | Material[] }).material
    if (!matField)
      return
    const mats = Array.isArray(matField) ? matField : [matField]
    let added = false
    for (const mat of mats) {
      const key = shaderVariantKey(obj, mat)
      if (!seen.has(key)) {
        seen.add(key)
        if (!added) {
          targets.push(obj)
          added = true
        }
      }
    }
    const extras = obj.userData.extraMaterials as Material[] | undefined
    if (extras && obj instanceof Mesh) {
      for (const extra of extras) {
        const probe = new Mesh(obj.geometry, extra)
        probe.receiveShadow = obj.receiveShadow
        probe.castShadow = obj.castShadow
        const key = shaderVariantKey(probe, extra)
        if (!seen.has(key)) {
          seen.add(key)
          targets.push(probe)
        }
      }
    }
  })
  return targets
}

function scheduleIdleSlice(fn: () => void) {
  if (typeof requestIdleCallback === 'function')
    requestIdleCallback(fn, { timeout: 250 })
  else
    window.setTimeout(fn, 16)
}

function precompileSubtree(target: Object3D): Promise<void> {
  if (!renderer || contextLost || unmounted)
    return Promise.resolve()
  const existing = compiledSubtrees.get(target)
  if (existing)
    return existing
  const activeGen = compileGeneration
  const activeRenderer = renderer
  const targets = collectCompileTargets(target)
  let index = 0
  const pending = new Promise<void>((resolve) => {
    const stepCompile = () => {
      if (unmounted || contextLost || activeGen !== compileGeneration || activeRenderer !== renderer) {
        resolve()
        return
      }
      if (props.paused) {
        window.setTimeout(stepCompile, 500)
        return
      }
      const end = Math.min(targets.length, index + 2)
      const batch: Promise<unknown>[] = []
      for (; index < end; index++) {
        const obj = targets[index]
        initObjectTextures(obj)
        batch.push(activeRenderer.compileAsync(obj, cam, scene).then(() => undefined, () => undefined))
      }
      void Promise.all(batch).then(() => {
        if (unmounted || contextLost || activeGen !== compileGeneration || activeRenderer !== renderer || index >= targets.length) {
          resolve()
          return
        }
        scheduleIdleSlice(stepCompile)
      })
    }
    scheduleIdleSlice(stepCompile)
  })
  compiledSubtrees.set(target, pending)
  return pending
}

function flushCloudWarmup() {
  if (!pendingCloudWarmup || unmounted || !renderer || contextLost || props.paused)
    return
  pendingCloudWarmup = false
  void precompileSubtree(flightGroup)
  if (hero.parent)
    void precompileSubtree(hero.parent)
}

function warmArtTextures(): Promise<void> {
  const textures = Object.values(art)
  let index = 0
  return new Promise<void>((resolve) => {
    let settled = false
    const settle = () => {
      if (settled)
        return
      settled = true
      textureBatchStep = undefined
      textureBatchResume = undefined
      textureBatchAbort = undefined
      resolve()
    }
    textureBatchAbort = () => {
      clearTextureBatchTimer()
      settle()
    }
    const finish = () => {
      settle()
      if (unmounted || !renderer || contextLost)
        return
      const cloudPending = whenCloudModelLoaded(cloudUrl)
      if (!cloudPending)
        return
      void cloudPending
        .then(loaded => loaded ? Promise.resolve().then(() => true) : false)
        .then((loaded) => {
          if (!loaded || unmounted || !renderer || contextLost)
            return
          pendingCloudWarmup = true
          flushCloudWarmup()
        })
    }
    const stepBatch = () => {
      textureBatchHandle = 0
      if (unmounted || !renderer || contextLost) {
        settle()
        return
      }
      if (props.paused) {
        textureBatchResume = stepBatch
        return
      }
      const batchLimit = quality.mobile ? 1 : 4
      const end = Math.min(textures.length, index + batchLimit)
      for (; index < end; index++)
        initTextureOnce(textures[index])
      if (index >= textures.length) {
        finish()
        return
      }
      if (typeof requestIdleCallback === 'function') {
        textureBatchIsIdle = true
        textureBatchHandle = requestIdleCallback(stepBatch, { timeout: 250 })
      }
      else {
        textureBatchIsIdle = false
        textureBatchHandle = window.setTimeout(stepBatch, 16)
      }
    }
    textureBatchStep = stepBatch
    stepBatch()
  })
}

function ensurePuppy() {
  if (!updatePuppy) {
    updatePuppy = makePuppy(models, puppyGroup, art.soft, passengerMount, hero).update
    void precompileSubtree(puppyGroup)
  }
}

function ensureMeadow() {
  if (!explore) {
    explore = makeMeadow(models, meadow, art, quality)
    mountMeadowLamps(meadow)
    palette.patch(meadow)
    void precompileSubtree(meadow)
  }
}

function ensureHomeInterior() {
  if (!exploreHome) {
    exploreHome = makeHomeInterior(models, homeInterior)
    void precompileSubtree(homeInterior)
  }
}

if (game.phase !== 'trail' || game.x > 16 || game.puppyAdopted)
  ensurePuppy()
if (game.phase === 'home')
  ensureHomeInterior()
else if (game.phase !== 'trail' || game.x > 18)
  ensureMeadow()

const worldPreloader = new IdlePreloader([
  {
    id: 'gpu-textures',
    eager: true,
    delayMs: quality.mobile ? 700 : 450,
    run: () => warmArtTextures(),
  },
  {
    id: 'trail-shaders',
    eager: true,
    delayMs: quality.mobile ? 350 : 250,
    run: () => precompileSubtree(trail),
  },
  {
    id: 'puppy',
    eager: quality.eagerWarmup,
    delayMs: 1400,
    run: () => {
      ensurePuppy()
      return precompileSubtree(puppyGroup)
    },
  },
  {
    id: 'meadow',
    eager: quality.eagerWarmup,
    delayMs: 1600,
    run: () => {
      ensureMeadow()
      return precompileSubtree(meadow)
    },
  },
  {
    id: 'home',
    eager: quality.eagerWarmup,
    delayMs: 1800,
    run: () => {
      ensureHomeInterior()
      return precompileSubtree(homeInterior)
    },
  },
], {
  isBusy: () => props.paused || contextLost || game.phase === 'turn',
})

function syncPreloader() {
  if (contextLost || props.paused || !ready || !props.entered) {
    worldPreloader.pause()
    pauseTextureBatch()
    clearUploadBatch()
  }
  else {
    worldPreloader.start()
    worldPreloader.resume()
    resumeTextureBatch()
    flushCloudWarmup()
    scheduleUploadBatch()
  }
}

function invalidate() {
  if (!raf && renderer && !contextLost)
    raf = requestAnimationFrame(render)
}

function resize() {
  if (!renderer || !canvas.value)
    return
  const parent = canvas.value.parentElement
  const width = Math.max(1, parent?.clientWidth || window.innerWidth)
  const height = Math.max(1, parent?.clientHeight || window.innerHeight)
  lastWidth = width
  lastHeight = height
  aspect = width / height
  const baseDpr = Math.min(window.devicePixelRatio || 1, quality.maxPixelRatio)
  adaptiveDpr.reset(baseDpr)
  renderer.setPixelRatio(adaptiveDpr.current)
  renderer.setSize(width, height, false)
  invalidate()
}

function render(now: number) {
  raf = 0
  if (!renderer || contextLost)
    return
  if (!Number.isFinite(aspect) || aspect <= 0)
    return
  const delta = last ? Math.min(0.15, (now - last) / 1000) : 0
  last = now
  const frame = ready ? Math.min(0.1, delta) : 0
  const dt = ready && !props.paused ? Math.min(0.15, delta) : 0
  if (ready && !props.paused) {
    const nextRatio = adaptiveDpr.sample(delta, now)
    if (nextRatio !== null) {
      renderer.setPixelRatio(nextRatio)
      renderer.setSize(lastWidth, lastHeight, false)
    }
  }
  if (dt)
    emit('step', dt)
  const t = props.reduced ? 0 : game.time
  const nightTarget = Number(game.nightMode)
  nightBlend = props.reduced || game.time === 0
    ? nightTarget
    : MathUtils.damp(nightBlend, nightTarget, 2.8, frame || dt)
  const inHome = game.phase === 'home'
  if (inHome !== lastInHome || Math.abs(nightBlend - lastNightBlend) > 1e-4) {
    lastInHome = inHome
    lastNightBlend = nightBlend
    sun.color.copy(daySun).lerp(nightSun, nightBlend)
    sun.intensity = inHome ? MathUtils.lerp(1.92, 0.95, nightBlend) : MathUtils.lerp(2.24, 1.22, nightBlend)
    hemi.color.copy(daySkyHemi).lerp(nightSkyHemi, nightBlend)
    hemi.groundColor.copy(dayGroundHemi).lerp(nightGroundHemi, nightBlend)
    hemi.intensity = inHome ? MathUtils.lerp(1.75, 0.92, nightBlend) : MathUtils.lerp(1.48, 0.72, nightBlend)
    fog.color.copy(dayFog).lerp(nightFog, nightBlend)
    fog.near = inHome ? 60 : 38
    fog.far = inHome ? 150 : 104
    renderer.setClearColor(scratchClear.copy(dayClear).lerp(nightClear, nightBlend), 1)
  }
  updateStreetlights(game, t, inHome ? 0 : nightBlend)
  const lampPower = inHome ? 0 : 3.6 * nightBlend
  lampLightA.intensity = lampPower
  lampLightB.intensity = lampPower
  if (!inHome && nightBlend > 0.01) {
    nearestLampPositions(game.x, game.z, game.phase, lampPosA, lampPosB)
    lampLightA.position.set(lampPosA.x, lampPosA.y - 0.15, lampPosA.z + 0.85)
    lampLightB.position.set(lampPosB.x, lampPosB.y - 0.15, lampPosB.z + 0.85)
  }
  if (ready && props.entered && !props.paused && game.phase !== 'turn') {
    if (!updatePuppy && game.x > -20)
      worldPreloader.triggerIdle('puppy')
    if (!explore && game.x > 0)
      worldPreloader.triggerIdle('meadow')
    if (!exploreHome && (game.phase === 'meadow' || (quality.eagerWarmup && game.x > 30)))
      worldPreloader.triggerIdle('home')
  }
  if (!updatePuppy && (game.x > 10 || game.puppyAdopted || game.phase !== 'trail'))
    ensurePuppy()
  if (inHome)
    ensureHomeInterior()
  else if (!explore && (game.x > 16 || game.phase !== 'trail'))
    ensureMeadow()
  rig.update(cam, game, aspect, dt, props.reduced, props.watching)
  if (!inHome)
    fly(game, t, dt, rig, cam, props.reduced)
  flightGroup.visible = !inHome
  palette.update(game, dt, props.colorReveal, props.reduced, plane)
  sky(game, rig, aspect, cam, t, nightBlend)
  const progress = walk(game, dt, props.reduced, props.xiaoyun, props.bagOpen, frame)
  const cuddle = updatePuppy?.(game, t, dt, props.reduced)
  patPuppy(cuddle, props.reduced || game.form !== 'traveller' || !game.time ? 0 : dt)
  if (progress && !props.reduced && game.form === 'traveller' && game.grounded && game.phase !== 'turn' && !game.riding) {
    // Reframe the existing projection around the pocket without moving the rig.
    cam.updateMatrixWorld()
    bag.getWorldPosition(focus).project(cam)
    const amount = Math.min(1, progress / 0.73)
    const magnification = 4.5
    const scale = 1 + (magnification - 1) * amount
    zoom.makeScale(scale, scale, 1).setPosition(-focus.x * magnification * amount, -focus.y * magnification * amount, 0)
    cam.projectionMatrix.premultiply(zoom)
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  homeInterior.visible = inHome
  meadow.visible = !inHome && game.x > 30
  trail.visible = !inHome && game.x < 87
  if (inHome)
    exploreHome?.(t, game)
  if (trail.visible)
    travel(game, t, dt)
  if (meadow.visible)
    explore?.(t, game, cam.position, rig.reveal, props.reduced)
  snappedTarget.set(game.x, 0, game.z)
  const u = Math.round(snappedTarget.dot(lightRight) / texelSize) * texelSize
  const v = Math.round(snappedTarget.dot(lightUp) / texelSize) * texelSize
  const w = snappedTarget.dot(lightDir)
  sun.target.position
    .copy(lightRight)
    .multiplyScalar(u)
    .addScaledVector(lightUp, v)
    .addScaledVector(lightDir, w)
  sun.position.copy(sun.target.position).add(sunOffset)
  const floor = game.floor
  shade.visible = Number.isFinite(floor)
  if (shade.visible) {
    shade.position.set(game.x, floor + 0.038, game.z)
    if (game.riding) {
      shade.rotation.set(-Math.PI / 2, 0, -game.facing)
      shade.scale.set(1.05, 1.85, 1)
    }
    else {
      shade.rotation.set(-Math.PI / 2, 0, 0)
      shade.scale.set(1, 1, 1)
    }
    shade.material.opacity = 0.76 / Math.max(1, game.y - floor + 1)
  }
  updateVisibleWorldMatrices(scene)
  renderer.render(scene, cam)
  if (props.onAnchors) {
    frameAnchors.width = lastWidth
    frameAnchors.height = lastHeight
    const activeInteract = game.interactable
    if (activeInteract) {
      interactableWorldAnchor(game, activeInteract.id, anchorWorld)
      projectWorldToScreen(anchorWorld, cam, lastWidth, lastHeight, frameAnchors.interact)
    }
    else {
      frameAnchors.interact.visible = false
    }
    if (activeInteract || game.eggId || game.boundaryNotice) {
      heroHeadWorldAnchor(game, heroWorld)
      projectWorldToScreen(heroWorld, cam, lastWidth, lastHeight, frameAnchors.hero)
    }
    else {
      frameAnchors.hero.visible = false
    }
    if (!inHome && wishPlane.active)
      projectWorldToScreen(wishPlane.position, cam, lastWidth, lastHeight, frameAnchors.wish)
    else
      frameAnchors.wish.visible = false
    props.onAnchors(frameAnchors)
  }
  if (!ready) {
    ready = true
    if (props.xiaoyun)
      void precompileSubtree(props.xiaoyun.root)
    syncPreloader()
    emit('ready')
  }
  const animating = game.form === 'traveller' && !game.riding && progress !== Number(props.bagOpen)
  if (opening && !animating) {
    opening = false
    emit('bagReady')
  }
  if (!props.paused || animating)
    invalidate()
  else
    last = 0
}

function onContextLost(event: Event) {
  event.preventDefault()
  contextLost = true
  compileGeneration++
  pendingCloudWarmup = false
  clearUploadBatch()
  abortTextureBatch()
  syncPreloader()
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
  last = 0
}

function onContextRestored() {
  contextLost = false
  initializedTextures = new WeakSet<Texture>()
  compiledSubtrees = new WeakMap<Object3D, Promise<void>>()
  worldPreloader.reset()
  lastNightBlend = -1
  lastInHome = undefined
  last = 0
  if (props.xiaoyun)
    void precompileSubtree(props.xiaoyun.root)
  void precompileSubtree(trail)
  if (updatePuppy)
    void precompileSubtree(puppyGroup)
  if (explore)
    void precompileSubtree(meadow)
  if (exploreHome)
    void precompileSubtree(homeInterior)
  syncPreloader()
  invalidate()
}

watch(() => props.entered, syncPreloader)
watch(() => props.xiaoyun, (yun) => {
  if (yun)
    void precompileSubtree(yun.root)
}, { immediate: true })
watch(() => props.paused, (value) => {
  syncPreloader()
  if (!value)
    last = 0
  invalidate()
})
watch(() => props.colorReveal, invalidate)
watch(() => props.reduced, invalidate)
watch(() => props.bagOpen, (value) => {
  opening = value
  last = 0
  invalidate()
})

onMounted(() => {
  const el = canvas.value
  if (!el)
    return
  try {
    renderer = new WebGLRenderer({ canvas: el, antialias: !quality.mobile, stencil: false, powerPreference: 'high-performance' })
    renderer.debug.checkShaderErrors = import.meta.env.DEV
    renderer.toneMapping = NoToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    renderer.setClearColor('#408dde', 1)
  }
  catch (err) {
    emit('error', err)
    return
  }
  el.addEventListener('webglcontextlost', onContextLost)
  el.addEventListener('webglcontextrestored', onContextRestored)
  resizeObserver = new ResizeObserver(resize)
  if (el.parentElement)
    resizeObserver.observe(el.parentElement)
  resize()
})

onBeforeUnmount(() => {
  unmounted = true
  compileGeneration++
  pendingCloudWarmup = false
  clearUploadBatch()
  pendingTextureUploads.length = 0
  queuedTextureUploads.clear()
  abortTextureBatch()
  worldPreloader.dispose()
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
  resizeObserver?.disconnect()
  if (canvas.value) {
    canvas.value.removeEventListener('webglcontextlost', onContextLost)
    canvas.value.removeEventListener('webglcontextrestored', onContextRestored)
  }
  palette.dispose()
  sun.shadow.dispose()
  disposeWorld(root, art)
  clearCloudModelCache()
  setTrailCullMargin(TRAIL_CULL_MARGIN)
  renderer?.dispose()
  renderer = undefined
})
</script>

<template>
  <canvas ref="canvas" class="webgl" />
</template>
