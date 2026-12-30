<script setup lang="ts">
import type { IntroMode, IntroPhase } from '../game/intro'
import { computed, ref, watch } from 'vue'
import { introCaption, introLeaveDurationMs } from '../game/intro'

const props = defineProps<{
  phase: IntroPhase
  mode: IntroMode
  fold: number
  loaded: number
  total: number
  elapsedMs: number
  failed: boolean
  offline: boolean
  targetRect: { left: number, top: number, width: number, height: number } | null
}>()

defineEmits<{ retry: [] }>()

const planeEl = ref<HTMLDivElement>()
const flightStyle = ref<Record<string, string>>({})

type Pt = [number, number]
type Poly = [Pt, Pt, Pt]

// Keyframe origami shapes centered around (0, 0) in a 160x100 local viewBox
// representing (320, 156) on the horizon crease of the main 640x280 stage.
const planeKeys: Record<'leftWing' | 'leftFold' | 'rightFold' | 'rightWing', [Poly, Poly, Poly]> = {
  // Flat horizontal paper ribbon resting on the horizon
  leftWing: [
    [[-56, 0], [0, -1], [56, 0]],
    [[-40, -14], [0, -28], [40, -14]],
    [[-44, -22], [44, -14], [-22, -6]],
  ],
  leftFold: [
    [[-56, 0], [0, 1], [56, 0]],
    [[-40, -14], [0, -2], [0, -28]],
    [[-22, -6], [44, -14], [-18, 4]],
  ],
  rightFold: [
    [[-56, 0], [0, 1], [56, 0]],
    [[0, -28], [0, -2], [40, -14]],
    [[-18, 4], [44, -14], [-10, 14]],
  ],
  rightWing: [
    [[-56, 0], [0, 2], [56, 0]],
    [[-28, 2], [0, -2], [28, 2]],
    [[-10, 14], [44, -14], [-28, 18]],
  ],
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function lerpPoly(keys: [Poly, Poly, Poly], progress: number): string {
  const p = clamp01(progress)
  const local = p <= 0.45 ? p / 0.45 : (p - 0.45) / 0.55
  const eased = local * local * (3 - 2 * local)
  const from = p <= 0.45 ? keys[0] : keys[1]
  const to = p <= 0.45 ? keys[1] : keys[2]
  return from
    .map((pt, i) => `${lerp(pt[0], to[i][0], eased).toFixed(1)},${lerp(pt[1], to[i][1], eased).toFixed(1)}`)
    .join(' ')
}

const safeFold = computed(() => clamp01(props.fold))
const leaving = computed(() => props.phase === 'leaving')
const leaveDuration = computed(() => introLeaveDurationMs(props.mode))
const caption = computed(() => introCaption(props.elapsedMs, props.failed, props.offline))

const leftWingPts = computed(() => lerpPoly(planeKeys.leftWing, safeFold.value))
const leftFoldPts = computed(() => lerpPoly(planeKeys.leftFold, safeFold.value))
const rightFoldPts = computed(() => lerpPoly(planeKeys.rightFold, safeFold.value))
const rightWingPts = computed(() => lerpPoly(planeKeys.rightWing, safeFold.value))

const planeHoverY = computed(() => {
  if (props.failed)
    return 0
  const lift = Math.max(0, (safeFold.value - 0.25) / 0.75)
  return -lift * 16
})

const planeTilt = computed(() => {
  if (props.failed)
    return 0
  const tilt = Math.max(0, (safeFold.value - 0.4) / 0.6)
  return -tilt * 10
})

const ridgeOpacity = computed(() => clamp01((safeFold.value - 0.18) / 0.55))
const ridgePts = computed(() => {
  const p = safeFold.value
  const tailX = lerp(-48, -22, p)
  const tailY = lerp(0, -6, p)
  const noseX = lerp(52, 44, p)
  const noseY = lerp(0, -14, p)
  return `M${tailX.toFixed(1)} ${tailY.toFixed(1)} L${noseX.toFixed(1)} ${noseY.toFixed(1)}`
})

// State-transition path stroke progression driven monotonically by fold
const mainPathDashOffset = computed(() => 1 - clamp01(safeFold.value * 1.15))
const branchOpacity = computed(() => clamp01((safeFold.value - 0.12) / 0.55))
const stateLabelOpacity = computed(() => clamp01((safeFold.value - 0.3) / 0.5))
const shadowScale = computed(() => lerp(0.1, 1, safeFold.value))
const shadowOpacity = computed(() => clamp01((safeFold.value - 0.35) / 0.65) * 0.22)

const progressDots = computed(() => `${props.loaded} / ${props.total}`)

watch(() => props.phase, (next) => {
  if (next !== 'leaving' || props.failed)
    return
  const duration = introLeaveDurationMs(props.mode)
  if (duration <= 0)
    return

  if (props.mode === 'full' && props.targetRect && planeEl.value) {
    const src = planeEl.value.getBoundingClientRect()
    const srcCx = src.left + src.width / 2
    const srcCy = src.top + src.height / 2
    const dstCx = props.targetRect.left + props.targetRect.width * 0.84
    const dstCy = props.targetRect.top + props.targetRect.height * 0.24
    const dx = dstCx - srcCx
    const dy = dstCy - srcCy
    const targetScale = Math.max(0.26, Math.min(0.46, (props.targetRect.width * 0.24) / Math.max(src.width, 1)))
    flightStyle.value = {
      transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${targetScale.toFixed(3)}) rotate(-4deg)`,
      opacity: '0',
      transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(duration * 0.42)}ms ease ${Math.round(duration * 0.58)}ms`,
    }
    return
  }

  flightStyle.value = {
    transform: 'translate3d(42px, -28px, 0) scale(0.72) rotate(-8deg)',
    opacity: '0',
    transition: `transform ${duration}ms ease-out, opacity ${duration}ms ease-out`,
  }
}, { immediate: true })
</script>

<template>
  <div
    class="intro-overlay"
    :class="{ 'is-leaving': leaving, 'is-failed': failed }"
    :style="{ '--intro-leave': `${leaveDuration}ms` }"
    role="status"
    aria-live="polite"
  >
    <div class="curtain curtain-top" aria-hidden="true" />
    <div class="curtain curtain-bottom" aria-hidden="true" />

    <div class="intro-content">
      <p class="intro-epigraph" aria-hidden="true">
        All at sea.
      </p>

      <div class="intro-stage">
        <svg class="stage-svg" viewBox="0 0 640 280" fill="none" aria-hidden="true">
          <!-- Faint ink cloud silhouette drifting softly above the horizon -->
          <g class="ink-cloud" fill="#dfe6ea" opacity="0.62">
            <path d="M402 82c12-14 36-16 49-4 8-12 29-14 40-3 14-2 26 8 27 20H392c1-7 4-11 10-13Z" />
            <path d="M120 108c8-9 24-10 33-2 7-7 20-7 27 0 9-1 16 4 17 11h-84c0-5 3-8 7-9Z" opacity="0.68" />
          </g>

          <!-- Delicate horizon line spanning full stage -->
          <line x1="0" y1="156" x2="640" y2="156" stroke="#8a9ba6" stroke-width="1.15" stroke-opacity="0.58" />

          <!-- Subtle ink water-ripple strokes below the horizon -->
          <g class="water-ripples" stroke="#9cafba" stroke-linecap="round" fill="none">
            <path d="M48 184 Q108 180 166 184 T286 184" stroke-width="1.05" opacity="0.42" />
            <path d="M352 192 Q420 187 488 192 T604 191" stroke-width="1" opacity="0.38" />
            <path d="M138 214 Q212 210 286 214 T438 213" stroke-width="0.95" opacity="0.3" />
            <path d="M262 238 Q326 234 392 238" stroke-width="0.9" opacity="0.24" />
          </g>

          <!-- Plan C motif: restrained architectural state-transition diagram -->
          <g class="state-diagram">
            <!-- Unchosen dashed worldline branches -->
            <g
              class="state-branches"
              stroke="#8ea2ae"
              stroke-width="1.1"
              stroke-dasharray="4 5"
              stroke-linecap="round"
              :style="{ opacity: branchOpacity }"
            >
              <!-- 2014 pilot flight path -->
              <path d="M172 156 C192 118 214 90 252 74" />
              <circle cx="256" cy="72" r="4" fill="#faf9f5" stroke-dasharray="none" />
              <!-- 2015 choice -->
              <path d="M238 156 C256 130 278 110 306 98" />
              <circle cx="310" cy="96" r="3.5" fill="#faf9f5" stroke-dasharray="none" />
              <!-- Other unrealized branches -->
              <path d="M430 156 C452 180 474 198 502 206" />
              <circle cx="506" cy="207" r="3.6" fill="#faf9f5" stroke-dasharray="none" />
            </g>

            <!-- Walked main path along the horizon -->
            <path
              d="M86 156 H544"
              stroke="#465864"
              stroke-width="1.35"
              stroke-linecap="round"
              pathLength="1"
              stroke-dasharray="1"
              :stroke-dashoffset="mainPathDashOffset"
            />

            <!-- Origin node q₀ -->
            <circle cx="86" cy="156" r="4.2" fill="#37434a" />
            <text x="86" y="177" text-anchor="middle" class="state-text">q₀ 海边小镇</text>

            <!-- Milestone nodes -->
            <circle cx="172" cy="156" r="3" fill="#faf9f5" stroke="#536672" stroke-width="1.25" :style="{ opacity: branchOpacity }" />
            <circle cx="238" cy="156" r="3" fill="#faf9f5" stroke="#536672" stroke-width="1.25" :style="{ opacity: branchOpacity }" />
            <circle cx="430" cy="156" r="3" fill="#faf9f5" stroke="#536672" stroke-width="1.25" :style="{ opacity: branchOpacity }" />

            <!-- Open infinite diamond destination -->
            <g transform="translate(552 156)" :style="{ opacity: stateLabelOpacity }">
              <polygon points="0,-6 6,0 0,6 -6,0" fill="#faf9f5" stroke="#465864" stroke-width="1.25" />
              <text x="0" y="21" text-anchor="middle" class="state-text state-inf">∞</text>
            </g>

            <text
              x="558"
              y="228"
              text-anchor="end"
              class="state-text state-caption"
              :style="{ opacity: stateLabelOpacity * 0.72 }"
            >
              非确定无限状态机
            </text>
          </g>

          <!-- Faint horizon shadow under the hovering plane -->
          <ellipse
            v-if="!failed"
            cx="320"
            cy="160"
            rx="30"
            ry="3.6"
            fill="#566b78"
            :style="{
              opacity: shadowOpacity,
              transform: `scaleX(${shadowScale})`,
              transformOrigin: '320px 160px',
            }"
          />
        </svg>

        <!-- HTML-positioned origami plane wrapper so FLIP translate3d uses exact screen pixels -->
        <div
          v-if="!failed"
          ref="planeEl"
          class="intro-plane-wrap"
          :style="flightStyle"
          aria-hidden="true"
        >
          <svg
            class="plane-svg"
            viewBox="-80 -50 160 100"
            :style="{ transform: `translateY(${planeHoverY.toFixed(1)}px) rotate(${planeTilt.toFixed(1)}deg)` }"
          >
            <polygon :points="leftWingPts" fill="#ffffff" stroke="#8aa0ae" stroke-width="1.05" stroke-linejoin="round" />
            <polygon :points="rightWingPts" fill="#eef4f8" stroke="#8aa0ae" stroke-width="1.05" stroke-linejoin="round" />
            <polygon :points="leftFoldPts" fill="#dce6ee" stroke="#7c94a3" stroke-width="0.95" stroke-linejoin="round" />
            <polygon :points="rightFoldPts" fill="#b9cad8" stroke="#6f8999" stroke-width="0.95" stroke-linejoin="round" />
            <path
              :d="ridgePts"
              stroke="#3686d3"
              stroke-width="1.45"
              stroke-linecap="round"
              :style="{ opacity: ridgeOpacity }"
            />
          </svg>
        </div>

        <!-- Failed state: calm folded paper boat resting on the water ripples -->
        <div v-else class="intro-boat-wrap" aria-hidden="true">
          <svg class="boat-svg" viewBox="-70 -44 140 76">
            <polygon points="-46,-2 46,-2 28,16 -28,16" fill="#eef4f8" stroke="#6e828f" stroke-width="1.35" stroke-linejoin="round" />
            <polygon points="-46,-2 0,-2 -28,16" fill="#dce6ee" stroke="#6e828f" stroke-width="1" stroke-linejoin="round" />
            <polygon points="-14,-2 2,-34 18,-2" fill="#ffffff" stroke="#6e828f" stroke-width="1.3" stroke-linejoin="round" />
            <line x1="2" y1="-34" x2="2" y2="-2" stroke="#3686d3" stroke-width="1.3" stroke-opacity="0.7" />
            <path d="M-38 22 Q-18 19 0 22 T38 22" fill="none" stroke="#8a9ba6" stroke-width="1.1" stroke-opacity="0.5" stroke-linecap="round" />
          </svg>
        </div>
      </div>

      <div class="intro-copy">
        <p class="intro-slogan">
          {{ failed ? caption.primary : caption.secondary }}
        </p>
        <p class="intro-status">
          <template v-if="failed">
            {{ caption.secondary }}
          </template>
          <template v-else>
            {{ caption.primary }}
            <span v-if="total > 0" class="intro-count" aria-hidden="true">{{ progressDots }}</span>
          </template>
        </p>
        <p v-if="!failed && caption.slowNote" class="intro-slow">
          {{ caption.slowNote }}
        </p>
        <button v-if="failed" type="button" class="intro-retry" @click="$emit('retry')">
          再试一次
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.intro-overlay {
  --intro-leave: 640ms;
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  overflow: hidden;
  pointer-events: auto;
}

.intro-overlay.is-leaving {
  pointer-events: none;
}

.curtain {
  position: absolute;
  left: 0;
  right: 0;
  will-change: transform, opacity;
  transition:
    transform var(--intro-leave) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--intro-leave) ease;
}

.curtain-top {
  top: 0;
  height: 54.1%;
  background: radial-gradient(ellipse 75% 80% at 50% 100%, #fdfdf9, #f7f6f2 72%, #f1efe7);
}

.curtain-bottom {
  top: 54%;
  bottom: 0;
  background: linear-gradient(to bottom, #f4f2eb, #eeece4 60%, #e9e6dc);
}

.intro-overlay.is-leaving .curtain-top {
  transform: translateY(-12%);
  opacity: 0;
}

.intro-overlay.is-leaving .curtain-bottom {
  transform: translateY(12%);
  opacity: 0;
}

.intro-content {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  gap: clamp(8px, 1.8vh, 18px);
}

.intro-epigraph,
.intro-copy {
  transition:
    opacity calc(var(--intro-leave) * 0.55) ease,
    transform calc(var(--intro-leave) * 0.65) ease;
}

.stage-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
  transition: opacity calc(var(--intro-leave) * 0.52) ease;
}

.intro-overlay.is-leaving .intro-epigraph,
.intro-overlay.is-leaving .stage-svg,
.intro-overlay.is-leaving .intro-copy {
  opacity: 0;
}

.intro-overlay.is-leaving .intro-epigraph {
  transform: translateY(-10px);
}

.intro-overlay.is-leaving .intro-copy {
  transform: translateY(10px);
}

.intro-epigraph {
  margin: 0;
  font-family: Georgia, 'Songti SC', 'STSong', serif;
  font-size: clamp(13px, 1.4vw, 16px);
  letter-spacing: 0.16em;
  color: #5c6d78;
}

.intro-stage {
  position: relative;
  width: min(92vw, 680px);
  aspect-ratio: 640 / 280;
}

.ink-cloud {
  animation: cloud-drift 11s ease-in-out infinite alternate;
}

.state-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
  font-size: 10.5px;
  letter-spacing: 0.06em;
  fill: #6c7f8c;
  stroke: none;
}

.state-inf {
  font-family: Georgia, serif;
  font-size: 13px;
}

.state-caption {
  font-size: 9.5px;
  letter-spacing: 0.16em;
}

.intro-plane-wrap,
.intro-boat-wrap {
  position: absolute;
  left: 50%;
  top: 55.714%;
  width: 25%;
  aspect-ratio: 160 / 100;
  transform: translate(-50%, -50%);
  pointer-events: none;
  will-change: transform, opacity;
}

.plane-svg,
.boat-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}

.intro-boat-wrap {
  width: 22%;
  animation: boat-bob 3.6s ease-in-out infinite;
}

.intro-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  max-width: min(88vw, 460px);
}

.intro-slogan {
  margin: 0;
  font-size: clamp(15px, 1.55vw, 18px);
  font-weight: 560;
  letter-spacing: 0.24em;
  text-indent: 0.24em;
  color: #2d3f4c;
}

.intro-status {
  margin: 0;
  font-size: clamp(12.5px, 1.2vw, 14px);
  line-height: 1.55;
  letter-spacing: 0.05em;
  color: #5c6d78;
}

.intro-count {
  margin-left: 0.55em;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.88em;
  font-variant-numeric: tabular-nums;
  color: #8496a3;
}

.intro-slow {
  margin: 2px 0 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', sans-serif;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: #7a8b96;
}

.intro-retry {
  margin-top: 8px;
  padding: 7px 22px;
  border-radius: 999px;
  border: 1px solid #53667285;
  color: #2d3f4c;
  background: #ffffff99;
  font-size: 13.5px;
  letter-spacing: 0.08em;
  transition:
    background-color 180ms ease,
    border-color 180ms ease;
}

.intro-retry:hover {
  background: #ffffff;
  border-color: #2d3f4c;
}

@keyframes cloud-drift {
  from {
    transform: translateX(-6px);
  }
  to {
    transform: translateX(8px);
  }
}

@keyframes boat-bob {
  0%,
  100% {
    transform: translate(-50%, -50%) rotate(-1.5deg);
  }
  50% {
    transform: translate(-50%, calc(-50% - 3px)) rotate(1.5deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ink-cloud,
  .intro-boat-wrap {
    animation: none;
  }

  .curtain,
  .intro-epigraph,
  .stage-svg,
  .intro-copy {
    transition: none;
  }
}
</style>
