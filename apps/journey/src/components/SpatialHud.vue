<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { Form } from '../game/journey'
import type { AvoidRect, FrameAnchors } from '../game/screenLayout'
import { ref } from 'vue'
import { layoutScreenPrompts, layoutWishRibbon } from '../game/screenLayout'
import HudCloseButton from './hud/HudCloseButton.vue'

const props = defineProps<{
  form: Form
  showWorldInteract: boolean
  interactable?: { id: string, label: string }
  interactSubdued: boolean
  fanActive: boolean
  fanTalking: boolean
  showSpeechCloud: boolean
  speechContent: { kind: 'egg' | 'worldline', title: string, text: string } | null
  eggPaused: boolean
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

const interactBtn = ref<HTMLButtonElement>()

let interactAnchorEl: HTMLElement | null = null
let speechAnchorEl: HTMLElement | null = null
let wishAnchorEl: HTMLElement | null = null
const lastAnchors = {
  ix: -999,
  iy: -999,
  iReady: false,
  hx: -999,
  hy: -999,
  hReady: false,
  hDetached: false,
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
    if (lastAnchors.hDetached)
      speechAnchorEl.dataset.detached = '1'
    else
      delete speechAnchorEl.dataset.detached
  }
}

function bindWishAnchor(el: Element | ComponentPublicInstance | null) {
  wishAnchorEl = el instanceof HTMLElement ? el : null
  if (wishAnchorEl && lastAnchors.wReady) {
    writeTransform(wishAnchorEl, lastAnchors.wx, lastAnchors.wy)
    wishAnchorEl.dataset.ready = '1'
  }
}

function updateAnchors(anchors: FrameAnchors, wishProgress = props.wishProgress ?? 0, avoidRect?: AvoidRect | null) {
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
      lastAnchors.hDetached = false
      if (speechAnchorEl) {
        delete speechAnchorEl.dataset.ready
        delete speechAnchorEl.dataset.detached
      }
    }
    return
  }
  const bubbleSize = hasBubble && speechAnchorEl && speechAnchorEl.offsetWidth > 0 && speechAnchorEl.offsetHeight > 0
    ? { width: speechAnchorEl.offsetWidth, height: speechAnchorEl.offsetHeight }
    : null
  const laid = layoutScreenPrompts(anchors, {
    hasInteract,
    hasBubble,
    compact: anchors.width <= 720,
    avoidRect,
    bubbleSize,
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
    if (speechAnchorEl) {
      if (laid.bubbleDetached)
        speechAnchorEl.dataset.detached = '1'
      else
        delete speechAnchorEl.dataset.detached
    }
    lastAnchors.hx = laid.heroX
    lastAnchors.hy = laid.heroY
    lastAnchors.hReady = true
    lastAnchors.hDetached = laid.bubbleDetached
  }
  else {
    lastAnchors.hReady = false
    lastAnchors.hDetached = false
    if (speechAnchorEl) {
      delete speechAnchorEl.dataset.ready
      delete speechAnchorEl.dataset.detached
    }
  }
}

function focusInteract() {
  interactBtn.value?.focus({ preventScroll: true })
}

defineExpose({ updateAnchors, focusInteract })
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
        <HudCloseButton
          v-if="speechContent.kind === 'egg'"
          class="speech-cloud__close"
          size="sm"
          tone="surface"
          label="收起气泡"
          title="收起气泡"
          @close="emit('dismissEgg')"
        />
      </div>
      <p>{{ speechContent.text }}</p>
    </div>
  </div>
</template>
