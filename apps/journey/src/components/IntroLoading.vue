<script setup lang="ts">
import type { Component } from 'vue'
import type { IntroMode, IntroPhase } from '../game/intro'
import type { PaperPlaneMessage } from '../game/paperPlane'
import { computed, onBeforeUnmount, onErrorCaptured, ref, watch } from 'vue'
import {
  INTRO_PROLOGUE,
  introCaption,
  introLeaveDurationMs,
  introMilestones,
  introSecretAt,
  introSecrets,
  introStageAt,
  shouldShowBoopHint,
} from '../game/intro'
import CoastIllustration from './CoastIllustration.vue'

const props = defineProps<{
  phase: IntroPhase
  mode: IntroMode
  fold: number
  origamiFold?: number
  loaded: number
  total: number
  elapsedMs: number
  failed: boolean
  offline: boolean
  reduced?: boolean
  awaitingChoice?: boolean
  incomingPlane?: PaperPlaneMessage | null
  isMobile?: boolean
  plane3dComponent?: Component
  targetRect: { left: number, top: number, width: number, height: number } | null
}>()

const emit = defineEmits<{
  retry: []
  boop: []
  choose: [mode: 'watch' | 'play']
  plane3dReady: []
  plane3dFallback: []
}>()

const planeUnwrapped = ref(false)
watch(() => props.incomingPlane, () => {
  planeUnwrapped.value = false
})
function unwrapPlane() {
  planeUnwrapped.value = true
  emit('boop')
}
const showChoiceGate = computed(() =>
  Boolean(props.awaitingChoice) && props.phase === 'ready' && !props.failed,
)
const showIncomingEnvelope = computed(() =>
  showChoiceGate.value && Boolean(props.incomingPlane) && !planeUnwrapped.value,
)

const planeEl = ref<HTMLDivElement>()
const flightStyle = ref<Record<string, string>>({})
const planeTaps = ref(0)
const boopTick = ref(0)
const showEpigraphNote = ref(false)
const plane3dMountedReady = ref(false)
const plane3dFailed = ref(false)
const isReduced = computed(() => Boolean(props.reduced) || props.mode === 'reduced')
let boopTimer: number | undefined

function onPlane3dReady() {
  if (plane3dFailed.value || props.failed || isReduced.value)
    return
  plane3dMountedReady.value = true
  emit('plane3dReady')
}

function onPlane3dFallback() {
  plane3dFailed.value = true
  plane3dMountedReady.value = false
  emit('plane3dFallback')
}

onErrorCaptured(() => {
  onPlane3dFallback()
  return false
})

const activeSecret = computed(() => introSecretAt(planeTaps.value))
const seenSecrets = computed(() => Math.min(planeTaps.value, introSecrets.length))
const allSecretsFound = computed(() => seenSecrets.value >= introSecrets.length)

function boopPlane() {
  if (props.failed || props.phase === 'leaving')
    return
  planeTaps.value++
  boopTick.value++
  window.clearTimeout(boopTimer)
  boopTimer = window.setTimeout(() => {
    boopTimer = undefined
  }, 560)
  emit('boop')
}

onBeforeUnmount(() => {
  window.clearTimeout(boopTimer)
})

type Pt = [number, number]
type Poly = [Pt, Pt, Pt]

// Keyframe origami shapes centered around (0, 0) in a 160x100 local viewBox
// cruising along y = 156 of the main 640x280 stage.
const planeKeys: Record<'leftWing' | 'leftFold' | 'rightFold' | 'rightWing', [Poly, Poly, Poly]> = {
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
const safeOrigamiFold = computed(() => clamp01(props.origamiFold ?? props.fold))
const reduced = isReduced
const showPlane3d = computed(() =>
  Boolean(props.plane3dComponent) && !isReduced.value && !props.failed && !plane3dFailed.value,
)
const plane3dActive = computed(() => showPlane3d.value && plane3dMountedReady.value)
const leaving = computed(() => props.phase === 'leaving')
const leaveDuration = computed(() => introLeaveDurationMs(props.mode))
const caption = computed(() => introCaption(props.elapsedMs, props.failed, props.offline))
const stage = computed(() => introStageAt(safeFold.value, props.phase === 'ready' || props.phase === 'leaving' || props.phase === 'entered'))
const showBoopHint = computed(() => shouldShowBoopHint(props.elapsedMs, planeTaps.value, props.failed, leaving.value))

const leftWingPts = computed(() => lerpPoly(planeKeys.leftWing, safeFold.value))
const leftFoldPts = computed(() => lerpPoly(planeKeys.leftFold, safeFold.value))
const rightFoldPts = computed(() => lerpPoly(planeKeys.rightFold, safeFold.value))
const rightWingPts = computed(() => lerpPoly(planeKeys.rightWing, safeFold.value))

const planeX = computed(() => reduced.value ? 320 : lerp(112, 512, safeFold.value))
const planeLeftPct = computed(() => `${((planeX.value / 640) * 100).toFixed(3)}%`)

const planeHoverY = computed(() => {
  if (props.failed || reduced.value)
    return 0
  const lift = Math.max(0, (safeFold.value - 0.25) / 0.75)
  return -lift * 16
})

const planeTilt = computed(() => {
  if (props.failed || reduced.value)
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

// Walked horizon path & trailing ink dot track directly behind the cruising plane (or progress cleanly under a stationary plane in reduced mode)
const tailDotX = computed(() => reduced.value ? lerp(86, 544, safeFold.value) : Math.min(544, Math.max(86, planeX.value - 24)))
const pathProgress = computed(() => clamp01((tailDotX.value - 86) / (544 - 86)))
const mainPathDashOffset = computed(() => 1 - pathProgress.value)
const creaseOpacity = computed(() => clamp01(1 - safeFold.value * 1.4) * 0.44)
const shadowScale = computed(() => lerp(0.18, 1, safeFold.value))
const shadowOpacity = computed(() => clamp01((safeFold.value - 0.28) / 0.72) * 0.22)

// Watercolor contrail fades in across the back half of flight
const contrailOpacity = computed(() => clamp01((safeFold.value - 0.42) / 0.45) * 0.78)
const contrailPath = computed(() => {
  const endX = tailDotX.value
  const startX = Math.max(86, endX - 240)
  const midX = (startX + endX) / 2
  const rise = lerp(0, -9, clamp01((safeFold.value - 0.4) / 0.6))
  return `M${startX.toFixed(1)} 156 Q${midX.toFixed(1)} ${(156 - 10 + rise).toFixed(1)} ${endX.toFixed(1)} ${(156 + rise).toFixed(1)}`
})

function milestoneProgress(at: number): number {
  if (at <= 0)
    return 1
  return clamp01((safeFold.value - at + 0.06) / 0.14)
}

const pilotReach = computed(() => milestoneProgress(introMilestones[1].at))
const choiceReach = computed(() => milestoneProgress(introMilestones[2].at))
const cloudReach = computed(() => milestoneProgress(introMilestones[3].at))
const infinityReach = computed(() => milestoneProgress(introMilestones[4].at))

const statusPrimary = computed(() => {
  if (props.failed)
    return caption.value.secondary
  if (props.elapsedMs >= 2800)
    return caption.value.primary
  return stage.value.label
})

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
      transform: `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${targetScale.toFixed(3)}) rotate(-4deg)`,
      opacity: '0',
      transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(duration * 0.42)}ms ease ${Math.round(duration * 0.58)}ms`,
    }
    return
  }

  flightStyle.value = {
    transform: 'translate(-50%, -50%) translate3d(42px, -28px, 0) scale(0.72) rotate(-8deg)',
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
    <div class="curtain curtain-bottom" aria-hidden="true">
      <svg class="coast" viewBox="0 0 536 116" preserveAspectRatio="xMaxYMax meet">
        <CoastIllustration transform="translate(536 116)" :sunrise="reduced || failed ? 1 : safeFold" />
      </svg>
    </div>

    <div class="intro-content">
      <div class="intro-epigraph-wrap">
        <div class="intro-brand">
          <svg viewBox="0 0 32 27" aria-hidden="true">
            <path fill="currentColor" stroke="none" d="M0 13L32 0 22 27 13 18 27 4 9 16Z M10 19L14 22 10 26Z" />
          </svg>
          云游记
        </div>
        <button
          type="button"
          class="intro-epigraph"
          :aria-expanded="showEpigraphNote"
          @click="showEpigraphNote = !showEpigraphNote"
        >
          All at sea.
        </button>
        <p v-if="showEpigraphNote" class="intro-epigraph-note">
          「迷失在海上，也漂向远方。」
        </p>
      </div>

      <div class="intro-stage">
        <svg class="stage-svg" viewBox="0 0 640 280" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="intro-contrail-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#3686d3" stop-opacity="0" />
              <stop offset="28%" stop-color="#3686d3" stop-opacity="0.7" />
              <stop offset="56%" stop-color="#f2be54" stop-opacity="0.82" />
              <stop offset="80%" stop-color="#f07c6b" stop-opacity="0.82" />
              <stop offset="100%" stop-color="#53c798" stop-opacity="0.9" />
            </linearGradient>
          </defs>

          <!-- Faint ink cloud silhouette drifting softly above the horizon -->
          <g class="ink-cloud" fill="#d5e9f7" stroke="none" opacity="0.82">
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

          <!-- Expanding sea ripples emitted when the viewer taps the paper plane -->
          <g v-if="!failed && boopTick > 0" :key="`ripple-${boopTick}`" fill="none" stroke-linecap="round">
            <ellipse class="boop-ripple r1" :cx="planeX" cy="166" rx="18" ry="4" stroke="#3686d3" stroke-width="1.25" />
            <ellipse class="boop-ripple r2" :cx="planeX" cy="168" rx="22" ry="5" stroke="#53c798" stroke-width="1" />
          </g>

          <!-- Faint origami fold-crease guides tracking around the folding plane -->
          <g
            v-if="!failed"
            class="fold-creases"
            stroke="#6e97b8"
            stroke-width="0.9"
            stroke-dasharray="3 4"
            stroke-linecap="round"
            :style="{ opacity: creaseOpacity }"
          >
            <line :x1="planeX - 58" y1="156" :x2="planeX + 58" y2="156" />
            <line :x1="planeX" y1="118" :x2="planeX" y2="188" />
            <line :x1="planeX - 42" y1="128" :x2="planeX + 42" y2="182" />
            <line :x1="planeX - 42" y1="182" :x2="planeX + 42" y2="128" />
          </g>

          <!-- State-transition diagram lit progressively as the plane flies across -->
          <g class="state-diagram">
            <!-- Unchosen dashed worldline branches drawing out as each node wakes -->
            <g class="state-branches" stroke="#8ea2ae" stroke-width="1.1" stroke-linecap="round">
              <path
                d="M172 156 C192 118 214 90 252 74"
                pathLength="1"
                stroke-dasharray="1"
                :stroke-dashoffset="1 - pilotReach"
                :style="{ opacity: 0.2 + pilotReach * 0.72 }"
              />
              <circle
                cx="256"
                cy="72"
                r="4"
                fill="#faf9f5"
                :stroke="pilotReach > 0.65 ? '#3686d3' : '#8ea2ae'"
                :style="{ opacity: pilotReach }"
              />
              <text x="266" y="75" class="branch-note" :style="{ opacity: pilotReach }">
                2014 ✈
              </text>

              <path
                d="M238 156 C256 130 278 110 306 98"
                pathLength="1"
                stroke-dasharray="1"
                :stroke-dashoffset="1 - choiceReach"
                :style="{ opacity: 0.16 + choiceReach * 0.74 }"
              />
              <circle
                cx="310"
                cy="96"
                r="3.5"
                fill="#faf9f5"
                :stroke="choiceReach > 0.65 ? '#f2be54' : '#8ea2ae'"
                :style="{ opacity: choiceReach }"
              />
              <text x="320" y="99" class="branch-note" :style="{ opacity: choiceReach }">
                2015 ?
              </text>

              <path
                d="M430 156 C452 180 474 198 502 206"
                pathLength="1"
                stroke-dasharray="1"
                :stroke-dashoffset="1 - cloudReach"
                :style="{ opacity: 0.16 + cloudReach * 0.74 }"
              />
              <circle
                cx="506"
                cy="207"
                r="3.6"
                fill="#faf9f5"
                :stroke="cloudReach > 0.65 ? '#53c798' : '#8ea2ae'"
                :style="{ opacity: cloudReach }"
              />
              <text x="515" y="210" class="branch-note" :style="{ opacity: cloudReach }">
                2023 ☁
              </text>
            </g>

            <!-- Soft watercolor contrail fading in behind the cruising plane -->
            <path
              v-if="!failed"
              :d="contrailPath"
              stroke="url(#intro-contrail-grad)"
              stroke-width="2.1"
              stroke-dasharray="7 6"
              stroke-linecap="round"
              :style="{ opacity: contrailOpacity }"
            />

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

            <!-- Traveling ink dot following the plane's tail -->
            <circle
              :cx="tailDotX"
              cy="156"
              r="2.8"
              fill="#3686d3"
              stroke="#faf9f5"
              stroke-width="1"
              :style="{ opacity: failed ? 0 : 0.92 }"
            />

            <!-- Origin node q₀ -->
            <circle cx="86" cy="156" r="4.2" fill="#37434a" />
            <text x="86" y="177" text-anchor="middle" class="state-text">q₀ 海边小镇</text>

            <!-- Milestone nodes lighting up as the plane crosses -->
            <circle
              cx="172"
              cy="156"
              :r="3 + pilotReach * 0.9"
              :fill="pilotReach > 0.65 ? '#3686d3' : '#faf9f5'"
              :stroke="pilotReach > 0.65 ? '#3686d3' : '#536672'"
              stroke-width="1.25"
              :style="{ opacity: 0.35 + pilotReach * 0.65 }"
            />
            <circle
              cx="238"
              cy="156"
              :r="3 + choiceReach * 0.9"
              :fill="choiceReach > 0.65 ? '#f2be54' : '#faf9f5'"
              :stroke="choiceReach > 0.65 ? '#d99e26' : '#536672'"
              stroke-width="1.25"
              :style="{ opacity: 0.35 + choiceReach * 0.65 }"
            />
            <circle
              cx="430"
              cy="156"
              :r="3 + cloudReach * 0.9"
              :fill="cloudReach > 0.65 ? '#53c798' : '#faf9f5'"
              :stroke="cloudReach > 0.65 ? '#2da572' : '#536672'"
              stroke-width="1.25"
              :style="{ opacity: 0.35 + cloudReach * 0.65 }"
            />

            <!-- Open infinite diamond destination -->
            <g
              :transform="`translate(552 156) scale(${(0.88 + infinityReach * 0.24).toFixed(3)})`"
              :style="{ opacity: 0.32 + infinityReach * 0.68 }"
            >
              <polygon
                points="0,-6 6,0 0,6 -6,0"
                :fill="infinityReach > 0.65 ? '#eef7ff' : '#faf9f5'"
                :stroke="infinityReach > 0.65 ? '#3686d3' : '#465864'"
                stroke-width="1.25"
              />
              <text x="0" y="21" text-anchor="middle" class="state-text state-inf">∞</text>
            </g>

            <text
              x="546"
              y="228"
              text-anchor="end"
              class="state-text state-caption"
              :style="{ opacity: 0.26 + Math.max(pilotReach, choiceReach) * 0.46 }"
            >
              非确定无限状态机
            </text>

            <!-- Discreet miniature vermilion 未完 seal -->
            <g
              transform="translate(552 214)"
              :style="{ opacity: 0.26 + Math.max(pilotReach, choiceReach) * 0.46 }"
            >
              <rect x="0" y="0" width="18" height="18" rx="2.5" fill="none" stroke="#bc4035" stroke-width="1.2" />
              <text x="9" y="8.4" text-anchor="middle" class="seal-glyph">未</text>
              <text x="9" y="15.4" text-anchor="middle" class="seal-glyph">完</text>
            </g>
          </g>

          <!-- Horizon shadow tracks directly beneath the cruising plane -->
          <ellipse
            v-if="!failed"
            :cx="planeX"
            cy="160"
            rx="30"
            ry="3.6"
            fill="#566b78"
            :style="{
              opacity: shadowOpacity,
              transform: `scaleX(${shadowScale})`,
              transformOrigin: `${planeX.toFixed(1)}px 160px`,
            }"
          />
        </svg>

        <!-- HTML-positioned origami plane wrapper cruising along the horizon -->
        <div
          v-if="!failed"
          ref="planeEl"
          class="intro-plane-wrap"
          :class="{ 'is-interactive': !leaving }"
          :style="{ left: planeLeftPct, ...flightStyle }"
          role="button"
          tabindex="0"
          aria-label="轻点纸飞机借它一阵风"
          @click="boopPlane"
          @keydown.enter.prevent="boopPlane"
          @keydown.space.prevent="boopPlane"
        >
          <span v-if="showBoopHint" class="plane-beacon" aria-hidden="true" />
          <svg
            :key="boopTick"
            class="plane-svg"
            :class="{ 'plane-flutter': boopTick > 0, 'is-3d-active': plane3dActive }"
            viewBox="-80 -50 160 100"
            :style="{ transform: `translateY(${planeHoverY.toFixed(1)}px) rotate(${planeTilt.toFixed(1)}deg)` }"
            aria-hidden="true"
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
          <div
            v-if="showPlane3d"
            class="plane-3d-host"
            :class="{ 'is-ready': plane3dActive }"
            aria-hidden="true"
          >
            <component
              :is="plane3dComponent"
              :fold="safeOrigamiFold"
              :boop-tick="boopTick"
              :leaving="leaving"
              :reduced="isReduced"
              @ready="onPlane3dReady"
              @fallback="onPlane3dFallback"
            />
          </div>
          <span v-if="boopTick > 0" :key="`s-${boopTick}`" class="plane-sparkles" aria-hidden="true">
            <i class="spark s1" />
            <i class="spark s2" />
            <i class="spark s3" />
            <i class="spark s4" />
            <i class="spark s5" />
          </span>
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
        <template v-if="showIncomingEnvelope && incomingPlane">
          <div class="intro-letter">
            <p class="intro-letter-title">
              {{ incomingPlane.from ? `来自「${incomingPlane.from}」的纸飞机` : '有人给你折了一架纸飞机' }}
            </p>
            <p class="intro-letter-body">
              飞了这么远，纸倒没怎么皱。
            </p>
            <button type="button" class="intro-choice-btn is-primary" @click="unwrapPlane">
              拆开看看
            </button>
          </div>
        </template>
        <template v-else-if="showChoiceGate">
          <div v-if="incomingPlane" class="intro-letter is-opened">
            <p class="intro-letter-text">
              {{ incomingPlane.text }}
            </p>
            <p v-if="incomingPlane.from" class="intro-letter-from">
              —— {{ incomingPlane.from }}
            </p>
          </div>
          <p v-else class="intro-prologue">
            {{ INTRO_PROLOGUE }}
          </p>
          <div class="intro-choices" role="group" aria-label="选择打开方式">
            <button type="button" class="intro-choice-btn is-primary" @click="emit('choose', 'watch')">
              <strong>坐着看</strong>
              <span>约 2 分半</span>
            </button>
            <button type="button" class="intro-choice-btn" @click="emit('choose', 'play')">
              <strong>自己走</strong>
              <span>{{ isMobile ? '点按移动' : '按住 →' }}</span>
            </button>
          </div>
          <p class="intro-choice-note">
            走到一半，也可以换。
          </p>
        </template>
        <template v-else>
          <p class="intro-slogan" :class="{ 'is-prologue': !failed }">
            {{ failed ? caption.primary : caption.secondary }}
          </p>
          <div v-if="!failed" class="flight-progress" aria-hidden="true">
            <i :style="{ transform: `scaleX(${stage.percent / 100})` }" />
          </div>
          <p class="intro-status">
            {{ statusPrimary }}
            <span v-if="!failed" class="intro-percent" aria-hidden="true">{{ stage.percent }}%</span>
            <span v-if="!failed && total > 0 && loaded < total && caption.slowNote" class="intro-count" aria-hidden="true">{{ progressDots }}</span>
          </p>
          <p v-if="!failed && showBoopHint" class="intro-boop-hint">
            轻点纸飞机，借它一阵风
          </p>
          <p v-if="!failed && caption.slowNote" class="intro-slow">
            {{ caption.slowNote }}
          </p>
          <p v-if="!failed && activeSecret" :key="planeTaps" class="intro-secret" role="status">
            <span>{{ activeSecret }}</span>
            <span class="intro-secret-count" :class="{ 'is-complete': allSecretsFound }">
              {{ seenSecrets }}/{{ introSecrets.length }}
            </span>
          </p>
          <button v-if="failed" type="button" class="intro-retry" @click="$emit('retry')">
            再试一次
          </button>
        </template>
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
  background: linear-gradient(#c8e5fa, #f2f8fb 64%, var(--flight-paper));
}

.curtain-bottom {
  top: 54%;
  bottom: 0;
  background: linear-gradient(var(--flight-paper), #fff9ec 60%, #e2f2fb);
}

.coast {
  position: absolute;
  bottom: 0;
  right: 0;
  height: min(22dvh, 36vw);
  width: 166vw;
  overflow: visible;
}

.curtain-bottom::before {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: min(3dvh, 4.9vw);
  background: linear-gradient(#86c3df 57%, #4696c4 57%);
}

@media (prefers-reduced-motion: no-preference) {
  .coast :deep(.glints) {
    animation: shimmer 2.8s ease-in-out infinite alternate;
  }

  .coast :deep(.gulls) {
    animation: drift 7s ease-in-out infinite alternate;
  }
}

@keyframes shimmer {
  to {
    opacity: 0.4;
    transform: translateX(8px);
  }
}

@keyframes drift {
  to {
    transform: translate(-15px, -6px);
  }
}

.intro-brand {
  display: flex;
  align-items: center;
  gap: 0.3em;
  font-size: clamp(28px, 5.5vmin, 58px);
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--flight-blue);
}

.intro-brand svg {
  width: 1.3em;
}

.flight-progress {
  width: min(62vw, 272px);
  height: 4px;
  margin-block: 6px;
  border-radius: 4px;
  overflow: hidden;
  background: #d5e2ea;
}

.flight-progress i {
  display: block;
  height: 100%;
  transform-origin: left;
  background: var(--flight-blue);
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
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
  gap: 0;
}

.intro-epigraph-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.intro-epigraph-wrap,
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

.intro-overlay.is-leaving .intro-epigraph-wrap,
.intro-overlay.is-leaving .stage-svg,
.intro-overlay.is-leaving .intro-copy {
  opacity: 0;
}

.intro-overlay.is-leaving .intro-epigraph-wrap {
  transform: translateY(-10px);
}

.intro-overlay.is-leaving .intro-copy {
  transform: translateY(10px);
}

.intro-epigraph {
  margin: 0;
  padding: 2px 8px;
  border-radius: 999px;
  background: transparent;
  font-family: Georgia, 'Songti SC', 'STSong', serif;
  font-size: clamp(13px, 1.4vw, 16px);
  letter-spacing: 0.16em;
  color: #405e7d;
  transition:
    color 180ms ease,
    opacity 180ms ease;
}

.intro-epigraph:hover {
  color: #2d4455;
}

.intro-epigraph:focus-visible {
  outline: 1.5px solid #3686d3;
  outline-offset: 2px;
}

.intro-epigraph-note {
  margin: 0;
  font-family: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: #7b8c98;
  animation: secret-fade 0.28s ease-out both;
}

.intro-stage {
  position: relative;
  width: min(94vw, 820px, calc(45dvh * 640 / 280));
  aspect-ratio: 640 / 280;
}

.ink-cloud {
  animation: cloud-drift 11s ease-in-out infinite alternate;
}

.water-ripples path {
  animation: water-shimmer 4.8s ease-in-out infinite alternate;
}

.water-ripples path:nth-child(2n) {
  animation-delay: -2.1s;
}

.boop-ripple {
  transform-box: fill-box;
  transform-origin: center;
  opacity: 0;
}

.boop-ripple.r1 {
  animation: ripple-expand 0.62s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.boop-ripple.r2 {
  animation: ripple-expand 0.68s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
}

.state-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
  font-size: 11px;
  letter-spacing: 0.06em;
  fill: #345577;
  stroke: none;
}

.branch-note {
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', sans-serif;
  font-size: 11px;
  letter-spacing: 0.04em;
  fill: #406384;
  stroke: none;
}

.seal-glyph {
  font-family: 'Kaiti SC', 'STKaiti', 'KaiTi', serif;
  font-size: 7.4px;
  font-weight: 700;
  fill: #bc4035;
  stroke: none;
}

.state-inf {
  font-family: Georgia, serif;
  font-size: 13px;
}

.state-caption {
  font-size: 11px;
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

.intro-plane-wrap.is-interactive {
  pointer-events: auto;
  cursor: pointer;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.intro-plane-wrap.is-interactive:focus-visible {
  filter: drop-shadow(0 0 6px #3686d377);
}

.plane-beacon {
  position: absolute;
  left: 50%;
  top: 42%;
  width: 58%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px solid #3686d355;
  transform: translate(-50%, -50%);
  pointer-events: none;
  animation: beacon-pulse 1.9s ease-out infinite;
}

.plane-svg,
.boat-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
}

.plane-svg {
  transition: opacity 220ms ease;
}

.plane-svg.is-3d-active {
  opacity: 0;
}

.plane-3d-host {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 175%;
  height: 175%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0;
  transition: opacity 220ms ease;
}

.plane-3d-host.is-ready {
  opacity: 1;
}

.plane-flutter {
  animation: plane-flutter 0.48s cubic-bezier(0.22, 1, 0.36, 1);
}

.plane-sparkles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.spark {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #3686d3;
  opacity: 0;
}

.spark.s1 {
  top: 22%;
  left: 28%;
  animation: spark-pop-a 0.52s ease-out both;
}

.spark.s2 {
  top: 14%;
  right: 22%;
  background: #f2be54;
  animation: spark-pop-b 0.52s ease-out 0.04s both;
}

.spark.s3 {
  bottom: 24%;
  right: 34%;
  width: 4px;
  height: 4px;
  background: #f07c6b;
  animation: spark-pop-c 0.52s ease-out 0.06s both;
}

.spark.s4 {
  top: 34%;
  left: 16%;
  width: 4px;
  height: 4px;
  background: #53c798;
  animation: spark-pop-d 0.54s ease-out 0.05s both;
}

.spark.s5 {
  top: 10%;
  left: 52%;
  width: 4px;
  height: 4px;
  background: #a48ce6;
  animation: spark-pop-e 0.52s ease-out 0.07s both;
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
  gap: 6px;
  width: min(88vw, 460px);
  min-height: min(145px, 22dvh);
}

.intro-slogan {
  margin: 0;
  font-size: clamp(15px, 1.55vw, 18px);
  font-weight: 700;
  letter-spacing: 0.24em;
  text-indent: 0.24em;
  color: var(--flight-ink);
}

.intro-status {
  margin: 0;
  font-size: clamp(12.5px, 1.2vw, 14px);
  line-height: 1.55;
  letter-spacing: 0.05em;
  color: #405e7d;
}

.intro-percent {
  margin-left: 0.55em;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.9em;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--flight-blue);
}

.intro-count {
  margin-left: 0.45em;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85em;
  font-variant-numeric: tabular-nums;
  color: #8496a3;
}

.intro-boop-hint {
  margin: -2px 0 0;
  font-family: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: #486787;
  animation: secret-fade 0.35s ease-out both;
}

.intro-slow {
  margin: 2px 0 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', sans-serif;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: #526d88;
}

.intro-secret {
  margin: 2px 0 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: clamp(12px, 1.15vw, 13.5px);
  letter-spacing: 0.08em;
  color: #2c6fb3;
  animation: secret-fade 0.3s ease-out both;
}

.intro-secret-count {
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid #3686d344;
  background: #ffffffaa;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  color: var(--flight-blue);
}

.intro-secret-count.is-complete {
  border-color: #d99e2680;
  background: #fff6dc;
  color: #a97009;
}

.intro-slogan.is-prologue {
  letter-spacing: 0.08em;
  text-indent: 0;
  font-size: clamp(13.5px, 1.4vw, 16px);
  font-weight: 600;
  line-height: 1.6;
  text-wrap: balance;
}

.intro-prologue {
  margin: 0 0 6px;
  font-size: clamp(14px, 1.45vw, 16.5px);
  font-weight: 600;
  line-height: 1.6;
  color: var(--flight-ink);
  text-wrap: balance;
}

.intro-letter {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 18px;
  max-width: 420px;
  border-radius: 14px;
  background: #ffffffd9;
  border: 1px solid #3686d338;
  box-shadow: 0 8px 22px #12345b18;
  animation: secret-fade 0.28s ease-out both;
}

.intro-letter.is-opened {
  margin-bottom: 6px;
  padding: 10px 16px;
}

.intro-letter-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--flight-blue);
}

.intro-letter-body,
.intro-letter-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--flight-ink);
  text-wrap: pretty;
}

.intro-letter-from {
  margin: 0;
  align-self: flex-end;
  font-size: 12.5px;
  color: #526d88;
}

.intro-choices {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.intro-choice-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  padding: 8px 20px;
  border-radius: 999px;
  border: 1px solid #3686d366;
  background: #ffffffd8;
  color: var(--flight-ink);
  font-size: 14.5px;
  line-height: 1.2;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.intro-choice-btn span {
  font-size: 12px;
  opacity: 0.78;
}

.intro-choice-btn.is-primary {
  background: var(--flight-blue);
  border-color: var(--flight-blue);
  color: #ffffff;
}

.intro-choice-btn:hover {
  transform: translateY(-1px);
  border-color: var(--flight-blue);
}

.intro-choice-note {
  margin: 2px 0 0;
  font-size: 12px;
  letter-spacing: 0.06em;
  color: #526d88;
}

.intro-retry {
  margin-top: 8px;
  padding: 7px 22px;
  border-radius: 999px;
  border: 1px solid #53667285;
  color: var(--flight-ink);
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

@keyframes water-shimmer {
  from {
    opacity: 0.24;
    transform: translateX(-2px);
  }
  to {
    opacity: 0.46;
    transform: translateX(3px);
  }
}

@keyframes beacon-pulse {
  0% {
    opacity: 0.65;
    transform: translate(-50%, -50%) scale(0.72);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.42);
  }
}

@keyframes ripple-expand {
  0% {
    opacity: 0.72;
    transform: scale(0.45);
  }
  100% {
    opacity: 0;
    transform: scale(2.55);
  }
}

@keyframes plane-flutter {
  0% {
    scale: 1;
  }
  30% {
    scale: 1.09 0.94;
  }
  60% {
    scale: 0.97 1.05;
  }
  100% {
    scale: 1;
  }
}

@keyframes spark-pop-a {
  0% {
    opacity: 0.95;
    transform: translate(0, 0) scale(0.7);
  }
  100% {
    opacity: 0;
    transform: translate(-18px, -14px) scale(0.2);
  }
}

@keyframes spark-pop-b {
  0% {
    opacity: 0.95;
    transform: translate(0, 0) scale(0.8);
  }
  100% {
    opacity: 0;
    transform: translate(16px, -18px) scale(0.2);
  }
}

@keyframes spark-pop-c {
  0% {
    opacity: 0.9;
    transform: translate(0, 0) scale(0.7);
  }
  100% {
    opacity: 0;
    transform: translate(12px, 12px) scale(0.2);
  }
}

@keyframes spark-pop-d {
  0% {
    opacity: 0.9;
    transform: translate(0, 0) scale(0.75);
  }
  100% {
    opacity: 0;
    transform: translate(-22px, 6px) scale(0.2);
  }
}

@keyframes spark-pop-e {
  0% {
    opacity: 0.9;
    transform: translate(0, 0) scale(0.75);
  }
  100% {
    opacity: 0;
    transform: translate(4px, -22px) scale(0.2);
  }
}

@keyframes secret-fade {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-height: 460px) {
  .intro-count,
  .intro-slow {
    display: none;
  }

  .intro-brand {
    font-size: 20px;
  }

  .intro-epigraph-wrap {
    flex-direction: row;
  }

  .intro-content {
    padding-block: 6px;
    gap: 0;
  }

  .intro-copy {
    gap: 3px;
    min-height: 102px;
  }

  .intro-stage {
    width: min(88vw, 520px, calc(40dvh * 640 / 280));
  }
}

@media (max-width: 600px) and (orientation: portrait) {
  .intro-content {
    gap: 2dvh;
  }

  .branch-note,
  .state-text {
    font-size: 15px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ink-cloud,
  .intro-boat-wrap,
  .water-ripples path,
  .boop-ripple,
  .plane-beacon,
  .plane-flutter,
  .spark,
  .intro-boop-hint,
  .intro-secret,
  .intro-epigraph-note {
    animation: none;
  }

  .curtain,
  .intro-epigraph,
  .intro-epigraph-wrap,
  .stage-svg,
  .plane-svg,
  .plane-3d-host,
  .intro-copy {
    transition: none;
  }
}
</style>
