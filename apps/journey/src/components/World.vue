<script setup lang="ts">
import type { Journey } from '../game/journey'
import type { QualityProfile } from '../world/quality'
import type { Art } from '../world/textures'
import type { Xiaoyun } from '../world/xiaoyun'
import {
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Raycaster,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { backdrop, disposeWorld } from '../world/art'
import { FollowCamera } from '../world/camera'
import { setTrailCullMargin, TRAIL_CULL_MARGIN } from '../world/cull'
import { cloudUrl, makeFlight } from '../world/flight'
import { makeHomeInterior } from '../world/homeInterior'
import { makeMeadow } from '../world/meadow'
import { group, Models } from '../world/models'
import { makePalette } from '../world/palette'
import { makePlayer } from '../world/player'
import { makePuppy } from '../world/puppy'
import { AdaptivePixelRatio } from '../world/quality'
import { makeStreetlights } from '../world/streetlights'
import { makeTrail } from '../world/trail'

const props = defineProps<{
  game: Journey
  xiaoyun?: Xiaoyun
  art: Art
  quality: QualityProfile
  paused: boolean
  bagOpen: boolean
  colorReveal: boolean
  watching: boolean
  reduced: boolean
}>()
const emit = defineEmits<{ step: [seconds: number], ready: [], openBag: [], bagReady: [], error: [err: unknown] }>()
const { game, art, quality } = props
setTrailCullMargin(quality.trailCullMargin)
const canvas = ref<HTMLCanvasElement>()
const scene = new Scene()
const cam = new PerspectiveCamera(44, 1, 0.05, 175)
const root = new Group()
scene.add(root)
const rig = new FollowCamera()
const models = new Models(quality)
const trail = group(root)
const meadow = group(root)
const homeInterior = group(root)
homeInterior.visible = false
const { walk, hero, passengerMount } = makePlayer(models, root, art.soft, cloudUrl)
const bag = hero.getObjectByName('Backpack')!
const focus = new Vector3()
const zoom = new Matrix4()
const nearVec = new Vector3()
const dirVec = new Vector3()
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
  const hit = raycaster.intersectObject(hero)[0]
  if (hit && bag.getObjectById(hit.object.id))
    emit('openBag')
}
defineExpose({ pickBag })

const travel = makeTrail(models, trail, art, quality)
const { update: updateStreetlights, nearestLampPositions, mountMeadowLamps } = makeStreetlights(models, trail, art, quality)
const flightGroup = group(root)
const { update: fly, plane } = makeFlight(models, flightGroup, quality)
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

function ensurePuppy() {
  if (!updatePuppy)
    updatePuppy = makePuppy(models, root, art.soft, passengerMount).update
}

function ensureMeadow() {
  if (!explore) {
    explore = makeMeadow(models, meadow, art, quality)
    mountMeadowLamps(meadow)
    palette.patch(meadow)
  }
}

function ensureHomeInterior() {
  if (!exploreHome)
    exploreHome = makeHomeInterior(models, homeInterior)
}

if (game.phase !== 'trail' || game.x > 16 || game.puppyAdopted)
  ensurePuppy()
if (game.phase === 'home')
  ensureHomeInterior()
else if (game.phase !== 'trail' || game.x > 18)
  ensureMeadow()

let resizeObserver: ResizeObserver | undefined
let raf = 0
let last = 0
let aspect = 1
let ready = false
let opening = false
let contextLost = false

let warmId = 0
let warmIsIdle = false
function cancelWarmup() {
  if (!warmId)
    return
  if (warmIsIdle && typeof cancelIdleCallback === 'function')
    cancelIdleCallback(warmId)
  else
    clearTimeout(warmId)
  warmId = 0
}
function scheduleWarmup() {
  if (contextLost || !renderer || !quality.eagerWarmup)
    return
  const runNext = (fn: () => void, idleTimeout: number, fallbackMs: number) => {
    if (typeof requestIdleCallback === 'function') {
      warmIsIdle = true
      warmId = requestIdleCallback(() => {
        warmId = 0
        fn()
      }, { timeout: idleTimeout })
    }
    else {
      warmIsIdle = false
      warmId = window.setTimeout(() => {
        warmId = 0
        fn()
      }, fallbackMs)
    }
  }
  if (!updatePuppy) {
    runNext(() => {
      if (contextLost || !renderer)
        return
      ensurePuppy()
      if (!explore) {
        runNext(() => {
          if (contextLost || !renderer)
            return
          ensureMeadow()
        }, 3600, 800)
      }
    }, 2200, 350)
  }
  else if (!explore) {
    runNext(() => {
      if (contextLost || !renderer)
        return
      ensureMeadow()
    }, 3600, 800)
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
  if (!updatePuppy && (game.x > 10 || game.puppyAdopted || game.phase !== 'trail'))
    ensurePuppy()
  if (inHome)
    ensureHomeInterior()
  else if (!explore && (game.x > 16 || game.phase !== 'trail'))
    ensureMeadow()
  rig.update(cam, game, aspect, dt, props.reduced, props.watching)
  if (!inHome)
    fly(game, t, dt, rig, cam)
  flightGroup.visible = !inHome
  palette.update(game, dt, props.colorReveal, props.reduced, plane)
  sky(game, rig, aspect, cam, t, nightBlend)
  const progress = walk(game, dt, props.reduced, props.xiaoyun, props.bagOpen, frame)
  updatePuppy?.(game, t, dt, props.reduced)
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
  renderer.render(scene, cam)
  if (!ready) {
    ready = true
    scheduleWarmup()
    emit('ready')
  }
  const animating = game.form === 'traveller' && progress !== Number(props.bagOpen)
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
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
  last = 0
}

function onContextRestored() {
  contextLost = false
  lastNightBlend = -1
  lastInHome = undefined
  last = 0
  invalidate()
}

watch(() => props.paused, (value) => {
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
    renderer = new WebGLRenderer({ canvas: el, antialias: true, stencil: false, powerPreference: 'high-performance' })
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
  cancelWarmup()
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
  setTrailCullMargin(TRAIL_CULL_MARGIN)
  renderer?.dispose()
  renderer = undefined
})
</script>

<template>
  <canvas ref="canvas" class="webgl" />
</template>
