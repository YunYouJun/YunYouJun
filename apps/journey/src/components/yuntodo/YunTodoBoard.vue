<script setup lang="ts">
import type { VisitorWish } from '../../game/yuntodo'
import { nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import {
  loadTrialChecks,
  loadVisitorWishes,
  saveTrialChecks,
  saveVisitorWish,
  wishPresets,
  YUN_TODO_URL,
  yunTodoOverviews,
} from '../../game/yuntodo'

const props = withDefaults(defineProps<{
  active?: boolean
  reduced?: boolean
}>(), {
  active: true,
  reduced: false,
})

const emit = defineEmits<{
  check: [checked: boolean]
  launchWish: [text: string]
  openTicket: []
  sound: [kind: 'tick' | 'page']
  close: []
}>()

const panelRef = useTemplateRef<HTMLElement>('panel')
const sparkAngles = [0, 60, 120, 180, 240, 300] as const

function getStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  }
  catch {
    return undefined
  }
}

const storage = getStorage()
const trialChecks = ref(loadTrialChecks(storage))
const wishes = ref<VisitorWish[]>(loadVisitorWishes(storage))
const wishDraft = ref('')
const wishHint = ref('')
const cloudChecked = ref(false)
const bursting = ref(false)
let burstTimer: ReturnType<typeof setTimeout> | undefined

function toggleCloudNote() {
  cloudChecked.value = !cloudChecked.value
  emit('sound', 'tick')
}

function onTrialCheck() {
  trialChecks.value = Math.min(999, trialChecks.value + 1)
  saveTrialChecks(trialChecks.value, storage)
  if (!props.reduced) {
    bursting.value = false
    if (burstTimer !== undefined)
      clearTimeout(burstTimer)
    void nextTick(() => {
      bursting.value = true
      burstTimer = setTimeout(() => {
        bursting.value = false
        burstTimer = undefined
      }, 680)
    })
  }
  emit('check', true)
}

function applyPreset(preset: string) {
  wishDraft.value = preset
  wishHint.value = ''
  emit('sound', 'tick')
}

function onSubmitWish() {
  const saved = saveVisitorWish(wishDraft.value, storage)
  if (!saved) {
    wishHint.value = '写一句话再放飞吧'
    return
  }
  wishes.value = saved.wishes
  wishDraft.value = ''
  wishHint.value = ''
  emit('launchWish', saved.wish.text)
  emit('close')
}

function onKeydown(event: KeyboardEvent) {
  if (!props.active || event.ctrlKey || event.metaKey || event.altKey)
    return
  if (event.code === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('close')
  }
}

function handleClose() {
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown, true)
  void nextTick(() => {
    panelRef.value?.focus({ preventScroll: true })
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown, true)
  if (burstTimer !== undefined)
    clearTimeout(burstTimer)
})
</script>

<template>
  <div class="yuntodo-backdrop" @pointerdown.stop @click.self="handleClose">
    <section
      ref="panel"
      class="yuntodo-board"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yuntodo-title"
      tabindex="-1"
      @pointerdown.stop
    >
      <header class="yuntodo-header">
        <div class="yuntodo-brand">
          <svg class="yuntodo-icon" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="yt-egg-bg" x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#33c9ff" />
                <stop offset="48%" stop-color="#1c84ff" />
                <stop offset="100%" stop-color="#1653ec" />
              </linearGradient>
              <radialGradient id="yt-egg-hi" cx="32" cy="0" r="44" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#8aeaff" stop-opacity="0.34" />
                <stop offset="100%" stop-color="#8aeaff" stop-opacity="0" />
              </radialGradient>
              <linearGradient id="yt-egg-back" x1="12" y1="28" x2="30" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
                <stop offset="100%" stop-color="#b8e2ff" stop-opacity="0.46" />
              </linearGradient>
              <linearGradient id="yt-egg-front" x1="52" y1="16" x2="24" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
                <stop offset="55%" stop-color="#eaf7ff" stop-opacity="0.82" />
                <stop offset="100%" stop-color="#bfe3ff" stop-opacity="0.72" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#yt-egg-bg)" />
            <rect width="64" height="64" rx="16" fill="url(#yt-egg-hi)" />
            <g transform="translate(32 32) scale(0.84) translate(-32 -32)">
              <path d="M14 32.5L26 45.5" fill="none" stroke="url(#yt-egg-back)" stroke-width="12.5" stroke-linecap="round" />
              <path d="M26 45.5L50 18.5" fill="none" stroke="url(#yt-egg-front)" stroke-width="12.5" stroke-linecap="round" />
            </g>
          </svg>
          <div class="yuntodo-title-group">
            <h2 id="yuntodo-title" class="yuntodo-title">
              云待办 · 未来清单
            </h2>
            <p class="yuntodo-subtitle">
              具体条目留给自己，以后慢慢勾掉。
            </p>
          </div>
        </div>

        <button
          type="button"
          class="yuntodo-close"
          aria-label="关闭云待办概览"
          @click="handleClose"
        >
          ×
        </button>
      </header>

      <div class="yuntodo-grid">
        <article
          v-for="list in yunTodoOverviews"
          :key="list.id"
          class="yuntodo-card"
        >
          <h3 class="yuntodo-card-title">
            {{ list.title }}
          </h3>

          <div class="yuntodo-card-figure">
            <strong>{{ list.countText }}</strong>
            <span>{{ list.unitText }}</span>
          </div>

          <div class="yuntodo-progress-track" aria-hidden="true">
            <div
              class="yuntodo-progress-fill"
              :style="{ width: `${Math.round(list.progressRatio * 100)}%` }"
            />
          </div>

          <ul class="yuntodo-redacted" aria-hidden="true">
            <li
              v-for="(barWidth, idx) in list.redactedBars"
              :key="idx"
              class="yuntodo-redacted-row"
            >
              <span class="yuntodo-redacted-dot" :class="{ 'is-done': idx === 0 }" />
              <span class="yuntodo-redacted-bar" :style="{ width: `${barWidth}%` }" />
            </li>
          </ul>

          <p class="yuntodo-card-status">
            {{ list.statusText }}
          </p>
        </article>
      </div>

      <section class="yuntodo-wish" aria-label="折一架愿望纸飞机放飞">
        <div class="yuntodo-wish-head">
          <h3>折一架你的愿望纸飞机</h3>
          <span>仅保存在你的浏览器</span>
        </div>
        <form class="yuntodo-wish-form" @submit.prevent="onSubmitWish">
          <input
            v-model="wishDraft"
            type="text"
            maxlength="36"
            class="yuntodo-wish-input"
            placeholder="写一件你未来想做的事，折成纸飞机放飞…"
            aria-label="写下你的愿望"
            @input="wishHint = ''"
          >
          <button type="submit" class="yuntodo-wish-submit">
            折成纸飞机 ✈
          </button>
        </form>
        <p v-if="wishHint" class="yuntodo-wish-hint" role="status">
          {{ wishHint }}
        </p>
        <div v-if="!wishDraft.trim()" class="yuntodo-wish-presets" role="group" aria-label="灵感愿望">
          <button
            v-for="preset in wishPresets"
            :key="preset"
            type="button"
            class="yuntodo-wish-chip"
            @click="applyPreset(preset)"
          >
            + {{ preset }}
          </button>
        </div>
        <div v-if="wishes.length > 0" class="yuntodo-wish-history" aria-label="你放飞过的愿望">
          <span v-for="item in wishes.slice(0, 3)" :key="item.id" class="yuntodo-wish-pill">
            ✈ {{ item.text }}
          </span>
        </div>
      </section>

      <div class="yuntodo-cloud-note">
        <button
          type="button"
          class="yuntodo-cloud-btn"
          :aria-pressed="cloudChecked"
          @click="toggleCloudNote"
        >
          <span aria-hidden="true">{{ cloudChecked ? '☑' : '□' }}</span>
          <span>今天的待办：看一会儿云</span>
        </button>
        <span v-if="cloudChecked" class="yuntodo-cloud-reply" role="status">
          明天还可以再看。
        </span>
      </div>

      <div class="yuntodo-toy">
        <button
          type="button"
          class="yuntodo-trial-btn"
          :class="{ 'is-bursting': bursting && !props.reduced }"
          @click="onTrialCheck"
        >
          <span class="yuntodo-trial-check" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M6.2 12.6 10.3 16.7 18.2 7.8" />
            </svg>
            <span v-if="bursting && !props.reduced" class="yuntodo-sparks">
              <i
                v-for="deg in sparkAngles"
                :key="deg"
                class="yuntodo-spark"
                :style="{ '--spark-angle': `${deg}deg` }"
              />
            </span>
          </span>
          <span>试勾一下云待办手感</span>
        </button>
        <span v-if="trialChecks > 0" class="yuntodo-trial-count" role="status">
          已试勾 {{ trialChecks }} 次
        </span>
      </div>

      <footer class="yuntodo-footer">
        <button type="button" class="yuntodo-ticket-btn" @click="emit('openTicket')">
          查看旅途纪念票 ✈
        </button>
        <a
          :href="YUN_TODO_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="yuntodo-open-link"
        >
          打开云待办 todo.yunle.fun ↗
        </a>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.yuntodo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 8;
  display: grid;
  place-items: center;
  padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right))
    max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  background: #0d213666;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  pointer-events: auto;
  animation: yuntodo-fade 0.2s ease both;
}

@keyframes yuntodo-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.yuntodo-board {
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  width: min(92vw, 580px);
  max-height: min(88dvh, 720px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px 15px;
  border-radius: 16px;
  background: linear-gradient(180deg, #fffcf2f5 0%, #f6f2e6fa 100%);
  border: 1px solid #8a6d4e38;
  box-shadow:
    inset 0 0 0 3px #fcfbf799,
    0 24px 64px #091d334d;
  color: #203b52;
  outline: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  animation: yuntodo-rise 0.26s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes yuntodo-rise {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.yuntodo-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.yuntodo-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.yuntodo-icon {
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  box-shadow: 0 4px 12px #1c84ff3b;
}

.yuntodo-title-group {
  min-width: 0;
}

.yuntodo-title {
  margin: 0;
  font-family: var(--hand);
  font-size: clamp(19px, 2.2vmin, 23px);
  font-weight: 700;
  line-height: 1.2;
  color: #183650;
}

.yuntodo-subtitle {
  margin: 3px 0 0;
  font-size: 12.5px;
  line-height: 1.4;
  color: #5b6d7c;
}

.yuntodo-close {
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #243a4c12;
  color: #365269;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.yuntodo-close:hover {
  background: #243a4c24;
  color: #183650;
}

.yuntodo-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.yuntodo-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 11px;
  border-radius: 12px;
  background: #fffdf7;
  border: 1px solid #d5ccb8;
  box-shadow: 0 4px 12px #36291a0d;
}

.yuntodo-card-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 680;
  color: #243e54;
  line-height: 1.35;
}

.yuntodo-card-figure {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.yuntodo-card-figure strong {
  font-size: 30px;
  font-weight: 800;
  line-height: 1;
  color: #0e63bf;
  font-variant-numeric: tabular-nums;
}

.yuntodo-card-figure span {
  font-size: 12.5px;
  font-weight: 600;
  color: #607384;
}

.yuntodo-progress-track {
  height: 7px;
  border-radius: 999px;
  background: #1c84ff1a;
  overflow: hidden;
}

.yuntodo-progress-fill {
  height: 100%;
  min-width: 8px;
  border-radius: 999px;
  background: linear-gradient(90deg, #33c9ff 0%, #1c84ff 55%, #34c759 100%);
}

.yuntodo-redacted {
  list-style: none;
  margin: 2px 0 0;
  padding: 7px 0 1px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-top: 1px dashed #d7d0bf;
}

.yuntodo-redacted-row {
  display: flex;
  align-items: center;
  gap: 7px;
}

.yuntodo-redacted-dot {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d2dbe3;
}

.yuntodo-redacted-dot.is-done {
  background: #34c759;
}

.yuntodo-redacted-bar {
  height: 6px;
  border-radius: 999px;
  background: linear-gradient(90deg, #dde4ea 0%, #e9edf0 100%);
}

.yuntodo-card-status {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: #627587;
  line-height: 1.4;
}

.yuntodo-wish {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 13px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f2f8ff 0%, #f9fcff 100%);
  border: 1px solid #1c84ff33;
}

.yuntodo-wish-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.yuntodo-wish-head h3 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: #164878;
}

.yuntodo-wish-head span {
  font-size: 11px;
  color: #627c94;
}

.yuntodo-wish-form {
  display: flex;
  gap: 8px;
}

.yuntodo-wish-input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 7px 11px;
  border-radius: 9px;
  border: 1px solid #9cc2e6;
  background: #fff;
  color: #183650;
  font: inherit;
  font-size: 13px;
  user-select: text;
  -webkit-user-select: text;
}

.yuntodo-wish-input:focus {
  outline: 2px solid #1c84ff55;
  border-color: #1c84ff;
}

.yuntodo-wish-submit {
  flex: none;
  padding: 7px 13px;
  border-radius: 9px;
  background: linear-gradient(135deg, #2794ff, #1662e8);
  color: #fff;
  font-size: 12.5px;
  font-weight: 660;
  white-space: nowrap;
  box-shadow: 0 4px 12px #1c84ff38;
  transition:
    transform 0.14s ease,
    filter 0.14s ease;
}

.yuntodo-wish-submit:hover {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.yuntodo-wish-submit:active {
  transform: scale(0.96);
}

.yuntodo-wish-hint {
  margin: 0;
  font-size: 11.5px;
  color: #c24b3a;
}

.yuntodo-wish-presets,
.yuntodo-wish-history {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.yuntodo-wish-chip {
  padding: 3px 9px;
  border-radius: 999px;
  background: #fff;
  border: 1px dashed #76aee3;
  color: #1e5e99;
  font-size: 11.5px;
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease;
}

.yuntodo-wish-chip:hover {
  background: #e6f2ff;
  border-style: solid;
}

.yuntodo-wish-pill {
  padding: 2px 9px;
  border-radius: 999px;
  background: #1c84ff14;
  color: #185185;
  font-size: 11.5px;
}

.yuntodo-toy {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px 12px;
  padding: 8px 12px;
  border-radius: 12px;
  background: #1c84ff0d;
  border: 1px dashed #1c84ff38;
}

.yuntodo-trial-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 15px 6px 9px;
  border-radius: 999px;
  border: 1px solid #1c84ff4d;
  background: #fff;
  color: #164b7c;
  font-size: 13px;
  font-weight: 650;
  box-shadow: 0 3px 10px #1c84ff1f;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    transform 0.14s ease;
}

.yuntodo-trial-btn:hover {
  background: #f0f7ff;
  border-color: #1c84ff80;
}

.yuntodo-trial-btn:active {
  transform: scale(0.96);
}

.yuntodo-trial-btn.is-bursting {
  animation: yuntodo-btn-pop 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes yuntodo-btn-pop {
  35% {
    transform: scale(1.05);
  }
}

.yuntodo-trial-check {
  position: relative;
  width: 21px;
  height: 21px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #34c759;
  color: #fff;
}

.yuntodo-trial-check svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.8px;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.yuntodo-sparks {
  position: absolute;
  inset: 50%;
  pointer-events: none;
}

.yuntodo-spark {
  position: absolute;
  width: 5px;
  height: 5px;
  margin: -2.5px;
  border-radius: 50%;
  background: #34c759;
  transform: rotate(var(--spark-angle)) translateX(0);
  animation: yuntodo-spark-fly 0.62s ease-out both;
}

.yuntodo-spark:nth-child(2n) {
  background: #1c84ff;
}

.yuntodo-spark:nth-child(3n) {
  background: #ff9f2e;
}

@keyframes yuntodo-spark-fly {
  0% {
    opacity: 1;
    transform: rotate(var(--spark-angle)) translateX(10px) scale(1);
  }
  100% {
    opacity: 0;
    transform: rotate(var(--spark-angle)) translateX(26px) scale(0.35);
  }
}

.yuntodo-cloud-note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 12px;
  background: #fff9ec;
  border: 1px dashed #d6be8f;
}

.yuntodo-cloud-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  color: #5b4927;
}

.yuntodo-cloud-reply {
  font-size: 12px;
  color: #826939;
}

[data-night='1'] .yuntodo-cloud-note {
  background: #232b38;
  border-color: #6b7f98;
}

[data-night='1'] .yuntodo-cloud-btn {
  color: #e6eef8;
}

[data-night='1'] .yuntodo-cloud-reply {
  color: #b4c6dc;
}

.yuntodo-trial-count {
  font-size: 12px;
  font-weight: 650;
  color: #0e63bf;
  font-variant-numeric: tabular-nums;
}

.yuntodo-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  font-size: 12px;
}

.yuntodo-ticket-btn {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 999px;
  background: #fff3cf;
  border: 1px solid #e6be62;
  color: #6b4506;
  font-weight: 650;
  transition: background-color 0.16s ease;
}

.yuntodo-ticket-btn:hover {
  background: #ffe8a8;
}

.yuntodo-open-link {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  background: #1c84ff17;
  color: #0e63bf;
  text-decoration: none;
  font-weight: 620;
  white-space: nowrap;
  transition: background-color 0.16s ease;
}

.yuntodo-open-link:hover {
  background: #1c84ff29;
}

[data-night='1'] .yuntodo-backdrop {
  background: #040d1a99;
}

[data-night='1'] .yuntodo-board {
  background: linear-gradient(180deg, #13253bf5 0%, #0d1c2efa 100%);
  border-color: #7ab8f538;
  box-shadow:
    inset 0 0 0 2px #7ab8f514,
    0 24px 64px #02081499;
  color: #e9f3ff;
}

[data-night='1'] .yuntodo-title {
  color: #f4f9ff;
}

[data-night='1'] .yuntodo-subtitle,
[data-night='1'] .yuntodo-card-status,
[data-night='1'] .yuntodo-card-figure span,
[data-night='1'] .yuntodo-wish-head span {
  color: #9bb8d4;
}

[data-night='1'] .yuntodo-close {
  background: #ffffff14;
  color: #d0e5fa;
}

[data-night='1'] .yuntodo-close:hover {
  background: #ffffff26;
  color: #fff;
}

[data-night='1'] .yuntodo-card {
  background: #162b44;
  border-color: #7ab8f52e;
  box-shadow: 0 4px 14px #02081440;
}

[data-night='1'] .yuntodo-card-title,
[data-night='1'] .yuntodo-wish-head h3 {
  color: #e8f3ff;
}

[data-night='1'] .yuntodo-card-figure strong,
[data-night='1'] .yuntodo-trial-count {
  color: #6bc6ff;
}

[data-night='1'] .yuntodo-redacted {
  border-color: #7ab8f526;
}

[data-night='1'] .yuntodo-redacted-dot {
  background: #3a5572;
}

[data-night='1'] .yuntodo-redacted-dot.is-done {
  background: #34c759;
}

[data-night='1'] .yuntodo-redacted-bar {
  background: linear-gradient(90deg, #27415f 0%, #314f70 100%);
}

[data-night='1'] .yuntodo-wish {
  background: #132840;
  border-color: #5cb3ff44;
}

[data-night='1'] .yuntodo-wish-input {
  background: #0d1d30;
  border-color: #4f87bd;
  color: #eff7ff;
}

[data-night='1'] .yuntodo-wish-chip {
  background: #18324e;
  border-color: #5ea5e8;
  color: #cce7ff;
}

[data-night='1'] .yuntodo-wish-pill {
  background: #1c84ff2b;
  color: #b8e0ff;
}

[data-night='1'] .yuntodo-toy {
  background: #1c84ff18;
  border-color: #5cb3ff44;
}

[data-night='1'] .yuntodo-trial-btn {
  background: #19324e;
  border-color: #7ab8f552;
  color: #e8f4ff;
}

[data-night='1'] .yuntodo-trial-btn:hover {
  background: #203e60;
}

[data-night='1'] .yuntodo-ticket-btn {
  background: #5a4317;
  border-color: #d6ab4d;
  color: #ffe8a3;
}

[data-night='1'] .yuntodo-open-link {
  background: #1c84ff33;
  color: #8ad0ff;
}

@media (max-width: 560px) {
  .yuntodo-board {
    width: calc(100vw - 24px);
    padding: 14px 14px 12px;
    gap: 10px;
  }

  .yuntodo-grid {
    grid-template-columns: 1fr;
  }

  .yuntodo-wish-form {
    flex-direction: column;
  }

  .yuntodo-footer {
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .yuntodo-backdrop,
  .yuntodo-board,
  .yuntodo-trial-btn.is-bursting,
  .yuntodo-spark {
    animation: none;
    transition: none;
  }
}
</style>
