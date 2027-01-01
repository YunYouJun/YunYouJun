<script setup lang="ts">
import type { OrigamiPlaneController } from '../world/origamiPlane'
import {
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createOrigamiPlane } from '../world/origamiPlane'

const props = defineProps<{
  fold: number
  boopTick: number
  leaving: boolean
  reduced: boolean
}>()

const emit = defineEmits<{ ready: [], fallback: [] }>()

const hostEl = ref<HTMLDivElement>()
const canvasEl = ref<HTMLCanvasElement>()

let renderer: WebGLRenderer | undefined
let scene: Scene | undefined
let camera: PerspectiveCamera | undefined
let origami: OrigamiPlaneController | undefined
let resizeObserver: ResizeObserver | undefined
let raf = 0
let startTime = 0
let boopAt = -Infinity
let disposed = false
let failed = false
let emittedReady = false

const BOOP_DURATION_MS = 680

function stopRaf() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function cleanup() {
  if (disposed)
    return
  disposed = true
  stopRaf()
  resizeObserver?.disconnect()
  resizeObserver = undefined
  document.removeEventListener('visibilitychange', onVisibility)
  canvasEl.value?.removeEventListener('webglcontextlost', onContextLost)
  origami?.dispose()
  origami = undefined
  renderer?.dispose()
  renderer = undefined
  scene = undefined
  camera = undefined
}

function triggerFallback() {
  if (failed)
    return
  failed = true
  cleanup()
  emit('fallback')
}

function onContextLost(event: Event) {
  event.preventDefault()
  triggerFallback()
}

function resize() {
  if (!renderer || !camera || !hostEl.value)
    return
  const rect = hostEl.value.getBoundingClientRect()
  const width = Math.max(1, Math.round(rect.width))
  const height = Math.max(1, Math.round(rect.height))
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
}

function renderFrame(now: number) {
  if (disposed || failed || !renderer || !scene || !camera || !origami)
    return
  const timeSec = (now - startTime) * 0.001
  const boopElapsed = now - boopAt
  const boopProgress = boopElapsed >= 0 && boopElapsed < BOOP_DURATION_MS
    ? 1 - boopElapsed / BOOP_DURATION_MS
    : 0
  origami.update(props.fold, timeSec, boopProgress, props.leaving, props.reduced)
  renderer.render(scene, camera)
}

function tick(now: number) {
  raf = 0
  if (disposed || failed || document.hidden)
    return
  try {
    renderFrame(now)
    if (!emittedReady) {
      emittedReady = true
      emit('ready')
    }
  }
  catch {
    triggerFallback()
    return
  }
  raf = requestAnimationFrame(tick)
}

function onVisibility() {
  if (disposed || failed)
    return
  if (document.hidden) {
    stopRaf()
  }
  else if (!raf) {
    raf = requestAnimationFrame(tick)
  }
}

watch(() => props.boopTick, (next, prev) => {
  if (next > prev && next > 0)
    boopAt = performance.now()
})

onMounted(() => {
  const canvas = canvasEl.value
  const host = hostEl.value
  if (!canvas || !host) {
    triggerFallback()
    return
  }
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.outputColorSpace = SRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)

    scene = new Scene()
    camera = new PerspectiveCamera(34, 1.6, 0.1, 20)
    camera.position.set(0, 0.22, 3.55)
    camera.lookAt(0, 0.02, 0)

    const hemi = new HemisphereLight('#f5faff', '#c4daf0', 1.62)
    const key = new DirectionalLight('#fffaf0', 1.55)
    key.position.set(3.2, 4.6, 4.0)
    const rim = new DirectionalLight('#a8d8ff', 0.85)
    rim.position.set(-3.0, -1.6, -2.5)
    scene.add(hemi, key, rim)

    origami = createOrigamiPlane()
    scene.add(origami.group)

    canvas.addEventListener('webglcontextlost', onContextLost)
    document.addEventListener('visibilitychange', onVisibility)

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => {
        try {
          resize()
        }
        catch {
          triggerFallback()
        }
      })
      resizeObserver.observe(host)
    }

    resize()
    startTime = performance.now()
    if (!document.hidden) {
      renderFrame(startTime)
      emittedReady = true
      emit('ready')
      raf = requestAnimationFrame(tick)
    }
  }
  catch {
    triggerFallback()
  }
})

onBeforeUnmount(() => {
  cleanup()
})
</script>

<template>
  <div ref="hostEl" class="intro-plane-3d" aria-hidden="true">
    <canvas ref="canvasEl" class="intro-plane-canvas" />
  </div>
</template>

<style scoped>
.intro-plane-3d,
.intro-plane-canvas {
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}
</style>
