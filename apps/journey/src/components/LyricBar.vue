<script setup lang="ts">
import type { ActiveLyric } from '../game/lyrics'

defineProps<{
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
          <span v-if="lyric.kind === 'title'" class="lyric-note" aria-hidden="true">♪</span>{{ lyric.text }}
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
  position: fixed;
  left: 50%;
  bottom: calc(var(--bottom) + clamp(58px, 5.4 * var(--u), 80px));
  transform: translateX(-50%);
  z-index: 3;
  max-width: min(68vw, 34em);
  opacity: 0;
  pointer-events: none;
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
  bottom: calc(var(--bottom) + clamp(18px, 2.2 * var(--u), 34px));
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
  color: rgba(255, 253, 248, 0.82);
  text-align: center;
  text-shadow:
    0 1px 3px rgba(4, 24, 46, 0.85),
    0 2px 10px rgba(4, 24, 46, 0.55);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lyric-bar.turning .lyric-text {
  font-size: clamp(14.5px, 1.3 * var(--u), 21px);
  letter-spacing: 0.08em;
  color: rgba(255, 252, 244, 0.94);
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

.lyric-line-enter-active,
.lyric-line-leave-active {
  transition:
    opacity 0.26s ease,
    transform 0.26s ease;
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
.lyric-bar.reduced .lyric-line-enter-active,
.lyric-bar.reduced .lyric-line-leave-active {
  transition: none;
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
