<script setup lang="ts">
import type { BrushTip, TitleCharId, TitleProgress } from '../game/calligraphy'
import type { Phase } from '../game/journey'
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'
import { titleGlyphs } from '../art/titleGlyphs'
import { buildBrushRibbonPath, charProgressFromOverall, evaluateCharacterPlayback, titleProgressAt } from '../game/calligraphy'
import UnfinishedSeal from './UnfinishedSeal.vue'

type CharStatus = 'empty' | 'writing' | 'done'

interface CharView {
  id: TitleCharId
  char: string
  d: string
  status: CharStatus
  ribbons: string[]
  tip: BrushTip | null
}

const props = withDefaults(defineProps<{
  progress: TitleProgress
  reduced: boolean
  replaySeq?: number
  resetSeq?: number
  snap?: boolean
  visibility?: number
}>(), {
  replaySeq: 0,
  resetSeq: 0,
  snap: false,
  visibility: 1,
})

const liveProgress = shallowRef(props.progress)
const liveVisibility = ref(props.visibility)
const faded = computed(() => liveVisibility.value <= 0.02)
const interactive = computed(() => liveProgress.value.started && !faded.value)

const contrailEl = ref<SVGSVGElement>()
const displayProgress = ref(props.progress.overall)
const isReplaying = ref(false)
const isDrawing = ref(false)

const coarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
let raf = 0
let lastTick = 0
let lastEmit = 0
let replayTarget = 0
let replayStartAt = 0
let replayDurationMs = 0
let unmounted = false

function stopLoop() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
  lastTick = 0
  lastEmit = 0
}

function snapTo(value: number) {
  stopLoop()
  isReplaying.value = false
  isDrawing.value = false
  displayProgress.value = value
}

function ensureLoop() {
  if (unmounted || raf)
    return
  lastTick = 0
  lastEmit = 0
  raf = requestAnimationFrame(tick)
}

function tick(now: number) {
  raf = 0
  if (unmounted)
    return

  if (isReplaying.value) {
    const target = Math.max(replayTarget, liveProgress.value.overall)
    const f = replayDurationMs > 0 ? Math.min(1, Math.max(0, (now - replayStartAt) / replayDurationMs)) : 1
    if (f >= 1) {
      displayProgress.value = liveProgress.value.overall
      isReplaying.value = false
      isDrawing.value = false
      lastTick = 0
      lastEmit = 0
      return
    }
    isDrawing.value = true
    if (!coarsePointer || !lastEmit || now - lastEmit >= 66) {
      displayProgress.value = target * f
      lastEmit = now
    }
    raf = requestAnimationFrame(tick)
    return
  }

  if (faded.value) {
    isDrawing.value = false
    lastTick = 0
    lastEmit = 0
    return
  }

  const target = liveProgress.value.overall
  const dt = lastTick ? Math.min(0.1, Math.max(0, (now - lastTick) / 1000)) : 1 / 60
  lastTick = now
  const diff = target - displayProgress.value
  if (Math.abs(diff) < 0.00035) {
    displayProgress.value = target
    isDrawing.value = false
    lastTick = 0
    lastEmit = 0
    return
  }
  const alpha = 1 - Math.exp(-8 * dt)
  const nextValue = displayProgress.value + diff * alpha
  if (!coarsePointer || !lastEmit || now - lastEmit >= 66 || Math.abs(target - nextValue) < 0.00035) {
    displayProgress.value = nextValue
    lastEmit = now
  }
  isDrawing.value = true
  raf = requestAnimationFrame(tick)
}

function replayWritten() {
  if (!interactive.value)
    return
  if (props.reduced) {
    snapTo(liveProgress.value.overall)
    return
  }
  stopLoop()
  replayTarget = liveProgress.value.overall
  replayDurationMs = Math.max(950, replayTarget * 4200)
  replayStartAt = performance.now()
  displayProgress.value = 0
  isReplaying.value = true
  isDrawing.value = true
  ensureLoop()
}

function applyTarget(next: number) {
  if (props.snap || props.reduced) {
    snapTo(next)
    return
  }
  if (isReplaying.value)
    return
  if (next < displayProgress.value) {
    snapTo(next)
    return
  }
  if (next - displayProgress.value >= 0.00035 && !faded.value) {
    isDrawing.value = true
    ensureLoop()
  }
}

watch(() => props.progress, (next) => {
  liveProgress.value = next
  applyTarget(next.overall)
})

watch(() => props.visibility, (next) => {
  liveVisibility.value = next
  if (next <= 0.02)
    stopLoop()
  else if (!isReplaying.value && liveProgress.value.overall - displayProgress.value >= 0.00035)
    ensureLoop()
})

watch(() => props.reduced, (value) => {
  if (value)
    snapTo(liveProgress.value.overall)
})

watch(() => props.replaySeq, () => {
  if (props.replaySeq > 0)
    replayWritten()
})

watch(() => props.resetSeq, () => {
  snapTo(liveProgress.value.overall)
})

function syncLive(furthest: number, phase: Phase, visibility: number) {
  const prevVis = liveVisibility.value
  if (Math.abs(visibility - prevVis) >= 0.005 || visibility === 0 || visibility === 1)
    liveVisibility.value = visibility
  if (visibility <= 0.02) {
    stopLoop()
    return
  }
  const prev = liveProgress.value
  const next = titleProgressAt(furthest, phase)
  const changed = Math.abs(next.overall - prev.overall) >= 0.0005
    || next.started !== prev.started
    || next.complete !== prev.complete
    || next.plane !== prev.plane
    || next.seal !== prev.seal
    || next.writtenCount !== prev.writtenCount
  if (changed) {
    liveProgress.value = next
    applyTarget(next.overall)
  }
  else if (prevVis <= 0.02 && !isReplaying.value && next.overall - displayProgress.value >= 0.00035) {
    ensureLoop()
  }
}

const charViews = computed<CharView[]>(() => {
  const localChars = charProgressFromOverall(displayProgress.value)
  const gapShare = isReplaying.value ? 0.08 : 0.02
  return titleGlyphs.map((glyph) => {
    const p = localChars[glyph.id]
    if (p <= 0.001) {
      return { id: glyph.id, char: glyph.char, d: glyph.d, status: 'empty', ribbons: [], tip: null }
    }
    if (p >= 0.999) {
      return { id: glyph.id, char: glyph.char, d: glyph.d, status: 'done', ribbons: [], tip: null }
    }
    const frame = evaluateCharacterPlayback(glyph.strokes, p, 1, gapShare)
    const ribbons = frame.progresses.map((sp, i) => {
      const stroke = glyph.strokes[i]
      return buildBrushRibbonPath(stroke.pts, stroke.width * 0.96, sp)
    })
    return {
      id: glyph.id,
      char: glyph.char,
      d: glyph.d,
      status: 'writing',
      ribbons,
      tip: frame.tip,
    }
  })
})

const triggerLabel = computed(() => {
  if (!liveProgress.value.started)
    return '云游记题字（随脚步落墨）'
  const written = titleGlyphs.filter(glyph => liveProgress.value.chars[glyph.id] > 0.01).map(glyph => glyph.char).join('')
  return `${written || '云游记'} · 点击重看毛笔书写`
})

function getPlaneTargetRect() {
  if (faded.value || !contrailEl.value)
    return null
  const r = contrailEl.value.getBoundingClientRect()
  if (r.width <= 0 || r.height <= 0)
    return null
  return { left: r.left, top: r.top, width: r.width, height: r.height }
}

defineExpose({ getPlaneTargetRect, syncLive })

onUnmounted(() => {
  unmounted = true
  stopLoop()
})
</script>

<template>
  <span
    class="title-calligraphy"
    :class="{ 'is-complete': liveProgress.complete, 'is-faded': faded }"
    :style="{ opacity: liveVisibility }"
    :aria-hidden="faded ? 'true' : undefined"
  >
    <button
      type="button"
      class="title-trigger"
      :class="{ 'is-interactive': interactive }"
      :disabled="!interactive"
      :tabindex="faded ? -1 : undefined"
      :aria-label="triggerLabel"
      :title="interactive ? '点击重看毛笔书写' : undefined"
      @pointerdown.stop
      @click="replayWritten"
    >
      <span
        v-for="view in charViews"
        :key="view.id"
        class="char-cell"
        :class="[
          `is-${view.status}`,
          { 'is-replaying': isReplaying && view.status !== 'empty' },
        ]"
        :data-char="view.char"
        :data-state="view.status"
      >
        <svg viewBox="0 0 1000 1000" aria-hidden="true">
          <!-- Mi-zi-ge tracing frame (fades cleanly once written) -->
          <g class="mizige" fill="none" stroke="currentColor" stroke-linecap="round">
            <rect x="44" y="44" width="912" height="912" rx="52" stroke-width="20" stroke-dasharray="48 36" />
            <line x1="500" y1="68" x2="500" y2="932" stroke-width="14" stroke-dasharray="26 28" />
            <line x1="68" y1="500" x2="932" y2="500" stroke-width="14" stroke-dasharray="26 28" />
            <line x1="92" y1="92" x2="908" y2="908" stroke-width="11" stroke-dasharray="20 34" opacity="0.65" />
            <line x1="908" y1="92" x2="92" y2="908" stroke-width="11" stroke-dasharray="20 34" opacity="0.65" />
          </g>

          <!-- Faint ghost tracing silhouette -->
          <path :d="view.d" class="ghost" fill="currentColor" stroke="none" />

          <!-- Written glyph: crisp unmasked path when done, variable-width brush mask while writing -->
          <template v-if="view.status === 'done'">
            <path :d="view.d" class="ink" fill="currentColor" stroke="none" />
          </template>
          <template v-else-if="view.status === 'writing'">
            <defs>
              <mask
                :id="`title-brush-${view.id}`"
                maskUnits="userSpaceOnUse"
                x="-120"
                y="-120"
                width="1240"
                height="1240"
              >
                <path
                  v-for="(ribbon, idx) in view.ribbons"
                  :key="idx"
                  :d="ribbon"
                  fill="#ffffff"
                  stroke="none"
                />
              </mask>
            </defs>
            <path
              :d="view.d"
              class="ink"
              fill="currentColor"
              stroke="none"
              :mask="`url(#title-brush-${view.id})`"
            />
            <g
              v-if="view.tip"
              class="brush-nib"
              :class="{ 'is-resting': !isDrawing }"
              :transform="`translate(${view.tip.x.toFixed(1)} ${view.tip.y.toFixed(1)}) rotate(${view.tip.angleDeg.toFixed(1)}) scale(${(0.85 + view.tip.pressure * 0.35).toFixed(2)})`"
            >
              <circle r="44" fill="#fff3c4" stroke="none" opacity="0.34" />
              <path d="M-26 0 Q-10 -18 28 0 Q-10 18 -26 0Z" fill="#fffdf2" stroke="none" opacity="0.92" />
            </g>
          </template>
        </svg>
      </span>
    </button>

    <span class="seal-slot" :class="{ 'is-stamped': liveProgress.seal }">
      <span v-if="!liveProgress.seal" class="seal-placeholder" aria-hidden="true" />
      <UnfinishedSeal
        v-else
        variant="sky"
        size="sm"
        :stamped="!snap && !reduced"
        class="title-seal"
      />
    </span>

    <svg
      ref="contrailEl"
      class="title-contrail"
      :class="{ 'is-drawn': liveProgress.plane, 'is-instant': snap || reduced }"
      viewBox="0 0 216 91"
      aria-hidden="true"
    >
      <defs>
        <mask id="title-contrail-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="216" height="91">
          <path
            class="contrail-reveal"
            pathLength="1"
            d="M3 82c60 11 97-16 95-32s-32-12-26 4c7 21 57 9 90-16"
            fill="none"
            stroke="#fff"
            stroke-width="10"
            stroke-linecap="round"
          />
        </mask>
      </defs>
      <path
        class="contrail-line"
        mask="url(#title-contrail-mask)"
        fill="none"
        stroke="currentColor"
        stroke-width="2.8"
        stroke-dasharray="8 7"
        stroke-linecap="round"
        d="M3 82c60 11 97-16 95-32s-32-12-26 4c7 21 57 9 90-16"
      />
      <path
        class="contrail-plane"
        fill="none"
        stroke="currentColor"
        stroke-width="3.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M154 21 209 6 188 39 154 21Zm55-15-39 24v11l9-7"
      />
    </svg>
  </span>
</template>

<style scoped>
.title-calligraphy {
  --cell: clamp(44px, 5.2 * var(--u), 92px);
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: clamp(6px, 0.72 * var(--u), 13px);
  color: #ffffff;
  filter: drop-shadow(0 2px 6px #0f4f9448);
  pointer-events: none;
}

.title-trigger {
  display: inline-flex;
  align-items: center;
  gap: clamp(3px, 0.36 * var(--u), 8px);
  padding: 0;
  margin: 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: default;
  pointer-events: none;
}

.title-trigger.is-interactive {
  pointer-events: auto;
  cursor: pointer;
}

.title-trigger:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 5px;
  border-radius: 6px;
}

.char-cell {
  position: relative;
  display: block;
  width: var(--cell);
  height: var(--cell);
  flex: none;
  contain: layout style;
}

.char-cell svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.mizige,
.ghost {
  transition: opacity 520ms ease;
}

.char-cell.is-empty .mizige {
  opacity: 0.28;
}

.char-cell.is-empty .ghost {
  opacity: 0.14;
}

.char-cell.is-writing .mizige {
  opacity: 0.4;
}

.char-cell.is-writing .ghost {
  opacity: 0.18;
}

.char-cell.is-done .mizige,
.char-cell.is-done .ghost {
  opacity: 0;
}

.char-cell.is-replaying.is-done .mizige {
  opacity: 0.22;
}

.title-trigger.is-interactive:hover .char-cell.is-done .mizige {
  opacity: 0.24;
}

.ink {
  opacity: 0.98;
}

.brush-nib {
  transition: opacity 240ms ease;
}

.brush-nib.is-resting {
  opacity: 0;
}

.seal-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(var(--cell) * 0.31);
  height: calc(var(--cell) * 0.59);
  margin-left: 1px;
  flex: none;
}

.seal-placeholder {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 4px;
  border: 1.5px dashed #ffffff42;
  opacity: 0.6;
}

.title-seal {
  --seal-width: calc(var(--cell) * 0.31);
}

.title-contrail {
  position: relative;
  width: calc(var(--cell) * 1.48);
  height: auto;
  margin-left: clamp(-4px, -0.3 * var(--u), -2px);
  margin-top: calc(var(--cell) * -0.18);
  flex: none;
  opacity: 0;
  transition: opacity 260ms ease;
}

.title-contrail.is-drawn {
  opacity: 1;
}

.contrail-reveal {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 720ms cubic-bezier(0.22, 1, 0.36, 1);
}

.contrail-plane {
  opacity: 0;
  transform: translate(-10px, 8px);
  transform-box: fill-box;
  transform-origin: center;
  transition:
    opacity 360ms ease 420ms,
    transform 460ms cubic-bezier(0.22, 1, 0.36, 1) 420ms;
}

.title-contrail.is-drawn .contrail-reveal {
  stroke-dashoffset: 0;
}

.title-contrail.is-drawn .contrail-plane {
  opacity: 1;
  transform: translate(0, 0);
}

.title-contrail.is-instant,
.title-contrail.is-instant .contrail-reveal,
.title-contrail.is-instant .contrail-plane {
  transition: none;
}

@media (max-width: 720px), (pointer: coarse) {
  .title-calligraphy {
    filter: none;
  }
}

@media (max-width: 700px) and (orientation: portrait) {
  .title-calligraphy {
    --cell: min(12.2vw, 48px);
  }

  .journey.has-actions .title-calligraphy {
    --cell: min(9.8vw, 38px);
  }

  .journey.has-actions .title-contrail {
    display: none;
  }

  .title-contrail {
    width: calc(var(--cell) * 1.18);
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  .title-calligraphy {
    --cell: 34px;
  }

  .title-contrail {
    width: 48px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mizige,
  .ghost,
  .brush-nib,
  .title-contrail,
  .contrail-reveal,
  .contrail-plane {
    transition: none;
  }
}
</style>
