<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { Form, Journey } from '../game/journey'
import type { FrameAnchors, resolveEggDisplay } from '../game/screenLayout'
import { computed, ref } from 'vue'
import { resolveEggLinks } from '../game/level'
import { layoutScreenPrompts, layoutWishRibbon } from '../game/screenLayout'

const props = defineProps<{
  form: Form
  showWorldInteract: boolean
  interactable?: { id: string, label: string }
  interactSubdued: boolean
  fanActive: boolean
  fanTalking: boolean
  showSpeechCloud: boolean
  speechContent: { kind: 'egg' | 'worldline', title: string, text: string } | null
  showStoryCard: boolean
  egg?: Journey['egg']
  eggDisplay: ReturnType<typeof resolveEggDisplay>
  eggPaused: boolean
  eggProgress?: number
  showWish: boolean
  wishSeq: number
  wishText: string
  wishProgress?: number
}>()

const emit = defineEmits<{
  interact: []
  startFanTalk: []
  stopFanTalk: []
  dismissEgg: []
  eggPointerEnter: [event: PointerEvent]
  eggPointerLeave: [event: PointerEvent]
  eggFocusIn: []
  eggFocusOut: [event: FocusEvent]
}>()

const eggRingCircumference = 2 * Math.PI * 15
const interactBtn = ref<HTMLButtonElement>()
const eggLinks = computed(() => resolveEggLinks(props.egg))

let interactAnchorEl: HTMLElement | null = null
let speechAnchorEl: HTMLElement | null = null
let wishAnchorEl: HTMLElement | null = null
let eggRingEl: SVGCircleElement | null = null
let lastEggProgress = -1
const lastAnchors = {
  ix: -999,
  iy: -999,
  iReady: false,
  hx: -999,
  hy: -999,
  hReady: false,
  wx: -999,
  wy: -999,
  wReady: false,
}

function writeTransform(el: HTMLElement, x: number, y: number) {
  el.style.transform = `translate3d(${Math.round(x * 10) / 10}px,${Math.round(y * 10) / 10}px,0) translate(-50%,-100%)`
}

function applyAnchorEl(el: HTMLElement | null, x: number, y: number, ready: boolean, prevX: number, prevY: number, prevReady: boolean) {
  if (!el)
    return false
  let wrote = false
  if (!prevReady || Math.abs(x - prevX) >= 0.3 || Math.abs(y - prevY) >= 0.3) {
    writeTransform(el, x, y)
    wrote = true
  }
  if (ready !== prevReady) {
    if (ready)
      el.dataset.ready = '1'
    else
      delete el.dataset.ready
  }
  return wrote
}

function bindEggRing(el: Element | ComponentPublicInstance | null) {
  eggRingEl = el instanceof SVGCircleElement ? el : null
  if (eggRingEl) {
    const q = lastEggProgress >= 0 ? lastEggProgress : Math.round((props.eggProgress ?? 0) * 60) / 60
    eggRingEl.style.strokeDashoffset = String(eggRingCircumference * (1 - q))
  }
}

function setEggProgress(progress: number) {
  const clamped = progress <= 0 ? 0 : progress >= 1 ? 1 : progress
  const q = Math.round(clamped * 60) / 60
  if (q === lastEggProgress)
    return
  lastEggProgress = q
  if (eggRingEl)
    eggRingEl.style.strokeDashoffset = String(eggRingCircumference * (1 - q))
}

function bindInteractAnchor(el: Element | ComponentPublicInstance | null) {
  interactAnchorEl = el instanceof HTMLElement ? el : null
  if (interactAnchorEl && lastAnchors.iReady) {
    writeTransform(interactAnchorEl, lastAnchors.ix, lastAnchors.iy)
    interactAnchorEl.dataset.ready = '1'
  }
}

function bindSpeechAnchor(el: Element | ComponentPublicInstance | null) {
  speechAnchorEl = el instanceof HTMLElement ? el : null
  if (speechAnchorEl && lastAnchors.hReady) {
    writeTransform(speechAnchorEl, lastAnchors.hx, lastAnchors.hy)
    speechAnchorEl.dataset.ready = '1'
  }
}

function bindWishAnchor(el: Element | ComponentPublicInstance | null) {
  wishAnchorEl = el instanceof HTMLElement ? el : null
  if (wishAnchorEl && lastAnchors.wReady) {
    writeTransform(wishAnchorEl, lastAnchors.wx, lastAnchors.wy)
    wishAnchorEl.dataset.ready = '1'
  }
}

function updateAnchors(anchors: FrameAnchors, wishProgress = props.wishProgress ?? 0) {
  const hasInteract = props.showWorldInteract
  const hasBubble = props.showSpeechCloud
  const hasWish = props.showWish
  if (hasWish) {
    const pos = layoutWishRibbon(anchors.wish, anchors.width, anchors.height, wishProgress)
    applyAnchorEl(wishAnchorEl, pos.x, pos.y, true, lastAnchors.wx, lastAnchors.wy, lastAnchors.wReady)
    lastAnchors.wx = pos.x
    lastAnchors.wy = pos.y
    lastAnchors.wReady = true
  }
  else {
    lastAnchors.wReady = false
    if (wishAnchorEl)
      delete wishAnchorEl.dataset.ready
  }
  if (!hasInteract && !hasBubble) {
    if (lastAnchors.iReady) {
      lastAnchors.iReady = false
      if (interactAnchorEl)
        delete interactAnchorEl.dataset.ready
    }
    if (lastAnchors.hReady) {
      lastAnchors.hReady = false
      if (speechAnchorEl)
        delete speechAnchorEl.dataset.ready
    }
    return
  }
  const laid = layoutScreenPrompts(anchors, {
    hasInteract,
    hasBubble,
    compact: anchors.width <= 720,
  })
  if (hasInteract) {
    applyAnchorEl(interactAnchorEl, laid.interactX, laid.interactY, true, lastAnchors.ix, lastAnchors.iy, lastAnchors.iReady)
    lastAnchors.ix = laid.interactX
    lastAnchors.iy = laid.interactY
    lastAnchors.iReady = true
  }
  else {
    lastAnchors.iReady = false
    if (interactAnchorEl)
      delete interactAnchorEl.dataset.ready
  }
  if (hasBubble) {
    applyAnchorEl(speechAnchorEl, laid.heroX, laid.heroY, true, lastAnchors.hx, lastAnchors.hy, lastAnchors.hReady)
    lastAnchors.hx = laid.heroX
    lastAnchors.hy = laid.heroY
    lastAnchors.hReady = true
  }
  else {
    lastAnchors.hReady = false
    if (speechAnchorEl)
      delete speechAnchorEl.dataset.ready
  }
}

function focusInteract() {
  interactBtn.value?.focus({ preventScroll: true })
}

defineExpose({ updateAnchors, setEggProgress, focusInteract })
</script>

<template>
  <div
    v-if="showWish"
    :ref="bindWishAnchor"
    :key="wishSeq"
    class="wish-ribbon"
    role="status"
  >
    <span aria-hidden="true">✈</span>
    <span>{{ wishText }}</span>
  </div>
  <div
    v-if="showWorldInteract && interactable"
    :ref="bindInteractAnchor"
    class="world-interact"
    :class="{ subdued: interactSubdued }"
  >
    <div class="world-interact__bob">
      <button
        ref="interactBtn" type="button" class="interact world-interact__btn" aria-keyshortcuts="E"
        @pointerdown.stop @mousedown.prevent @click="emit('interact')"
      >
        <span aria-hidden="true" class="key">E</span>
        <span aria-hidden="true" class="touch-spark">✦</span>
        <span>{{ interactable.label }}</span>
      </button>
      <button
        v-if="interactable.id === 'electricFan' && fanActive"
        type="button" class="interact fan-talk" :class="{ talking: fanTalking }"
        @pointerdown.stop.prevent="emit('startFanTalk')"
        @pointerup.stop="emit('stopFanTalk')"
        @pointercancel.stop="emit('stopFanTalk')"
        @pointerleave="fanTalking && emit('stopFanTalk')"
      >
        <span>{{ fanTalking ? '松手听回放…' : '按住对风扇说「啊——」' }}</span>
      </button>
    </div>
  </div>
  <div
    v-if="showSpeechCloud && speechContent"
    :ref="bindSpeechAnchor"
    class="speech-cloud"
    :class="[`form-${form}`, { 'is-worldline': speechContent.kind === 'worldline', 'paused': speechContent.kind === 'egg' && eggPaused }]"
  >
    <div
      :key="speechContent.text"
      class="speech-cloud__body"
      role="status"
      @pointerenter="speechContent.kind === 'egg' && emit('eggPointerEnter', $event)"
      @pointerleave="speechContent.kind === 'egg' && emit('eggPointerLeave', $event)"
      @focusin="speechContent.kind === 'egg' && emit('eggFocusIn')"
      @focusout="speechContent.kind === 'egg' && emit('eggFocusOut', $event)"
    >
      <div class="speech-cloud__head">
        <h3>{{ speechContent.title }}</h3>
        <button
          v-if="speechContent.kind === 'egg'"
          type="button"
          class="speech-cloud__close"
          aria-label="收起气泡"
          title="收起气泡"
          @pointerdown.stop
          @mousedown.prevent
          @click="emit('dismissEgg')"
        >
          ×
        </button>
      </div>
      <p>{{ speechContent.text }}</p>
    </div>
  </div>
  <aside
    v-if="showStoryCard && egg && eggDisplay"
    class="story-card"
    :class="[`kind-${eggDisplay.category}`, { 'paused': eggPaused, 'couplet-toast': Boolean(egg.couplet) }]"
    :style="egg.couplet ? {
      '--couplet-ink': egg.couplet.ink,
      '--couplet-accent': egg.couplet.accent,
      '--couplet-paper': egg.couplet.paper,
      '--couplet-paper-deep': egg.couplet.paperDeep,
    } : undefined"
    role="status"
    @pointerenter="emit('eggPointerEnter', $event)"
    @pointerleave="emit('eggPointerLeave', $event)"
    @focusin="emit('eggFocusIn')"
    @focusout="emit('eggFocusOut', $event)"
  >
    <div :key="egg.text" class="story-card__inner">
      <div class="story-card__meta">
        <span class="story-card__stamp">{{ eggDisplay.stamp }}</span>
        <button
          type="button"
          class="egg-close"
          aria-label="收起提示"
          :title="eggPaused ? '放飞收起（悬停已暂停倒计时）' : '放飞收起'"
          @pointerdown.stop
          @mousedown.prevent
          @click="emit('dismissEgg')"
        >
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle class="egg-close-track" cx="18" cy="18" r="15" />
            <circle
              :ref="bindEggRing"
              class="egg-close-progress"
              cx="18"
              cy="18"
              r="15"
              transform="rotate(-90 18 18)"
              :stroke-dasharray="eggRingCircumference"
              :stroke-dashoffset="eggRingCircumference * (1 - (eggProgress ?? 0))"
            />
            <path class="egg-close-cross" d="M13.5 13.5 22.5 22.5M22.5 13.5 13.5 22.5" />
            <path class="egg-close-plane" d="M11 16.75 25 12.75 19.5 23.25 16.5 20.25 14.5 22.25v-3.5Zm3.5 2 10.5-6-8.5 7.5" />
          </svg>
        </button>
      </div>
      <h3>{{ egg.title }}</h3>
      <p>{{ egg.text }}</p>
      <div v-if="eggLinks.length" class="card-links">
        <a
          v-for="link in eggLinks" :key="link.href" :href="link.href" target="_blank" rel="noopener noreferrer"
          class="video-link" @pointerdown.stop
        >
          {{ link.label }}
        </a>
      </div>
    </div>
  </aside>
</template>
