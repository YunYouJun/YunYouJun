<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { ActiveLyric } from '../game/lyrics'
import { watch } from 'vue'
import { computeWordProgress } from '../game/lyrics'

const props = defineProps<{
  lyric: ActiveLyric | null
  visible: boolean
  turning: boolean
  nightMode: boolean
  reduced: boolean
  hasAction: boolean
}>()

const emit = defineEmits<{
  disable: []
}>()

const coarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
const stepQuant = coarsePointer ? 30 : 200
let lastTime = -1
const wordEls: (HTMLElement | null)[] = []
const lastProgress: number[] = []
const lastState: string[] = []

function bindWordEl(el: Element | ComponentPublicInstance | null, index: number) {
  wordEls[index] = el instanceof HTMLElement ? el : null
}

function applyTime(time: number) {
  const words = props.lyric?.words
  if (props.reduced || !words?.length || !Number.isFinite(time) || time < 0)
    return
  for (let i = 0; i < words.length; i++) {
    const el = wordEls[i]
    if (!el)
      continue
    const word = words[i]
    const raw = computeWordProgress(word.start, word.duration, time)
    const q = raw <= 0 ? 0 : raw >= 1 ? 1 : Math.round(raw * stepQuant) / stepQuant
    if (lastProgress[i] !== q) {
      lastProgress[i] = q
      el.style.setProperty('--p', String(q))
    }
    const state = q <= 0 ? 'idle' : q >= 1 ? 'done' : 'active'
    if (lastState[i] !== state) {
      lastState[i] = state
      el.dataset.state = state
    }
  }
}

function syncTime(time: number) {
  lastTime = time
  applyTime(time)
}

watch(
  () => props.lyric?.key,
  () => {
    const count = props.lyric?.words?.length ?? 0
    wordEls.length = count
    lastProgress.length = 0
    lastState.length = 0
    applyTime(lastTime)
  },
  { flush: 'post' },
)

defineExpose({ syncTime })
</script>

<template>
  <div
    class="lyric-bar"
    :class="{
      'visible': visible && Boolean(lyric),
      turning,
      'night': nightMode,
      reduced,
      'has-action': hasAction && !turning,
    }"
    :aria-hidden="!(visible && lyric) ? 'true' : undefined"
  >
    <div
      class="lyric-bar__inner"
      :title="lyric ? `${lyric.title} · ${lyric.artist}` : undefined"
    >
      <Transition :name="reduced ? '' : 'lyric-line'" mode="out-in">
        <p
          v-if="lyric"
          :key="lyric.key"
          class="lyric-text"
          :class="{ 'is-title': lyric.kind === 'title' }"
        >
          <template v-if="lyric.kind === 'line' && lyric.words?.length">
            <span
              v-for="(word, i) in lyric.words"
              :key="i"
              :ref="el => bindWordEl(el, i)"
              class="lyric-word"
            >
              <span class="lyric-word__base">{{ word.text }}</span>
              <span class="lyric-word__fill" aria-hidden="true">{{ word.text }}</span>
            </span>
          </template>
          <template v-else>
            <span v-if="lyric.kind === 'title'" class="lyric-note" aria-hidden="true">♪</span>{{ lyric.text }}
          </template>
        </p>
      </Transition>
      <button
        v-if="lyric"
        type="button"
        class="lyric-close"
        aria-label="关闭歌词显示"
        title="关闭歌词（可在暂停菜单重新开启）"
        @pointerdown.stop
        @mousedown.prevent
        @click="emit('disable')"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.lyric-bar {
  --lyric-dim: rgba(255, 253, 248, 0.46);
  --lyric-lit: rgba(255, 254, 250, 0.98);
  --lyric-glow: rgba(255, 243, 205, 0.42);

  position: fixed;
  left: 50%;
  bottom: calc(var(--bottom) + clamp(58px, 5.4 * var(--u), 80px));
  transform: translateX(-50%);
  z-index: 3;
  max-width: min(68vw, 34em);
  opacity: 0;
  pointer-events: none;
  contain: layout style;
  transition:
    opacity 0.32s ease,
    transform 0.25s ease;
}

.lyric-bar.visible {
  opacity: 1;
}

.lyric-bar.has-action {
  transform: translate(-50%, -1.9em);
}

.lyric-bar.turning {
  --lyric-dim: rgba(255, 252, 244, 0.5);
  --lyric-lit: #ffffff;
  --lyric-glow: rgba(255, 241, 194, 0.56);

  bottom: calc(var(--bottom) + clamp(18px, 2.2 * var(--u), 34px));
}

.lyric-bar.night {
  --lyric-dim: rgba(226, 240, 255, 0.44);
  --lyric-lit: rgba(244, 250, 255, 0.98);
  --lyric-glow: rgba(168, 220, 255, 0.48);
}

.lyric-bar__inner {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4em;
  padding: 0.22em 0.85em;
  border-radius: 999px;
  background: transparent;
  pointer-events: none;
  transition: background-color 0.2s ease;
}

.lyric-text {
  margin: 0;
  font-size: clamp(13px, 1.08 * var(--u), 17.5px);
  font-weight: 520;
  line-height: 1.45;
  letter-spacing: 0.06em;
  color: rgba(255, 253, 248, 0.86);
  text-align: center;
  text-shadow:
    0 1px 3px rgba(4, 24, 46, 0.85),
    0 2px 10px rgba(4, 24, 46, 0.55);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lyric-word {
  position: relative;
  display: inline-block;
  white-space: pre;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.lyric-word[data-state='active'] {
  transform: translateY(-1.5px);
}

.lyric-word__base {
  color: var(--lyric-dim);
  text-shadow:
    0 1px 3px rgba(4, 24, 46, 0.85),
    0 2px 10px rgba(4, 24, 46, 0.55);
}

.lyric-word__fill {
  position: absolute;
  inset: 0;
  pointer-events: none;
  color: var(--lyric-lit);
  text-shadow:
    0 1px 3px rgba(4, 24, 46, 0.72),
    0 0 12px var(--lyric-glow);
  -webkit-mask-image: linear-gradient(90deg, #000 calc(var(--p, 0) * 116% - 16%), transparent calc(var(--p, 0) * 116%));
  mask-image: linear-gradient(90deg, #000 calc(var(--p, 0) * 116% - 16%), transparent calc(var(--p, 0) * 116%));
}

.lyric-bar.turning .lyric-text {
  font-size: clamp(14.5px, 1.3 * var(--u), 21px);
  letter-spacing: 0.08em;
}

.lyric-bar.night .lyric-text {
  color: rgba(238, 247, 255, 0.88);
}

.lyric-text.is-title {
  font-size: clamp(12px, 0.96 * var(--u), 15.5px);
  font-style: italic;
  letter-spacing: 0.05em;
  opacity: 0.82;
}

.lyric-note {
  margin-right: 0.36em;
  font-style: normal;
  color: #ffe38fd9;
}

.lyric-close {
  position: absolute;
  right: -0.35em;
  top: 50%;
  transform: translate(100%, -50%);
  width: 20px;
  height: 20px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(8, 34, 62, 0.52);
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  line-height: 1;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 0.18s ease,
    background-color 0.18s ease;
}

.lyric-close:hover {
  background: rgba(8, 34, 62, 0.78);
  color: #fff;
}

.lyric-line-enter-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.lyric-line-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.lyric-line-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.lyric-line-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.lyric-bar.reduced,
.lyric-bar.reduced .lyric-word,
.lyric-bar.reduced .lyric-line-enter-active,
.lyric-bar.reduced .lyric-line-leave-active {
  transition: none;
}

.lyric-bar.reduced .lyric-word {
  transform: none;
}

.lyric-bar.reduced .lyric-word__base {
  color: rgba(255, 253, 248, 0.88);
}

.lyric-bar.reduced .lyric-word__fill {
  display: none;
}

@media (hover: hover) and (pointer: fine) {
  .lyric-bar.visible .lyric-bar__inner {
    pointer-events: auto;
  }

  .lyric-bar.visible .lyric-bar__inner:hover,
  .lyric-bar.visible .lyric-bar__inner:focus-within {
    background: rgba(8, 34, 62, 0.36);
  }

  .lyric-bar.visible .lyric-bar__inner:hover .lyric-close,
  .lyric-bar.visible .lyric-bar__inner:focus-within .lyric-close {
    opacity: 1;
    pointer-events: auto;
  }
}

@media (max-width: 720px), (pointer: coarse) {
  .lyric-bar {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + clamp(78px, 17vmin, 98px));
    max-width: min(88vw, 24em);
  }

  .lyric-bar.turning {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + 16px);
  }

  .lyric-close {
    display: none;
  }

  .lyric-word__fill {
    -webkit-mask-image: none;
    mask-image: none;
    clip-path: inset(0 calc((1 - var(--p, 0)) * 100%) 0 0);
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  .lyric-bar {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + 64px);
  }

  .lyric-text {
    font-size: 12.5px;
  }
}
</style>
