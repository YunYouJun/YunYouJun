<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type { ActiveEgg } from '../../game/journey'
import type { EggDisplayMeta, StoryCardDock } from '../../game/screenLayout'
import { computed, onMounted } from 'vue'
import { resolveEggLinks } from '../../game/level'
import { formatStoryCardTitle } from '../../game/screenLayout'
import HudCard from './HudCard.vue'
import HudCloseButton from './HudCloseButton.vue'
import HudLinkChip from './HudLinkChip.vue'

const props = defineProps<{
  egg: ActiveEgg
  display: EggDisplayMeta
  mode: 'compact' | 'expanded'
  dock: StoryCardDock
  paused: boolean
  canCollapse?: boolean
  initialProgress?: number
}>()

const emit = defineEmits<{
  dismiss: []
  expand: []
  collapse: []
  pointerEnter: [event: PointerEvent]
  pointerLeave: [event: PointerEvent]
  focusIn: []
  focusOut: [event: FocusEvent]
}>()

const eggRingCircumference = 2 * Math.PI * 15
let eggRingEl: SVGCircleElement | null = null
let lastProgress = -1

const displayTitle = computed(() => formatStoryCardTitle(props.egg.title, props.display.stamp))
const eggLinks = computed(() => resolveEggLinks(props.egg))
const accent = computed(() => {
  if (props.display.category === 'achievement')
    return 'gold' as const
  if (props.display.category === 'divergence')
    return 'amber' as const
  return 'none' as const
})
const coupletStyle = computed(() => props.egg.couplet
  ? {
      '--couplet-ink': props.egg.couplet.ink,
      '--couplet-accent': props.egg.couplet.accent,
      '--couplet-paper': props.egg.couplet.paper,
      '--couplet-paper-deep': props.egg.couplet.paperDeep,
    }
  : undefined)

function writeProgress(progress: number) {
  if (!eggRingEl)
    return
  const clamped = progress <= 0 ? 0 : progress >= 1 ? 1 : progress
  const q = Math.round(clamped * 60) / 60
  eggRingEl.style.strokeDashoffset = String(eggRingCircumference * (1 - q))
}

function bindEggRing(el: Element | ComponentPublicInstance | null) {
  eggRingEl = el instanceof SVGCircleElement ? el : null
  if (eggRingEl) {
    const seed = lastProgress >= 0 ? lastProgress : (props.initialProgress ?? 0)
    writeProgress(seed)
  }
}

function setProgress(progress: number) {
  const clamped = progress <= 0 ? 0 : progress >= 1 ? 1 : progress
  const q = Math.round(clamped * 60) / 60
  if (q === lastProgress)
    return
  lastProgress = q
  writeProgress(q)
}

onMounted(() => {
  if (lastProgress < 0 && props.initialProgress != null)
    lastProgress = Math.round(Math.min(1, Math.max(0, props.initialProgress)) * 60) / 60
  writeProgress(lastProgress >= 0 ? lastProgress : (props.initialProgress ?? 0))
})

defineExpose({ setProgress })
</script>

<template>
  <HudCard
    as="aside"
    class="story-card"
    :variant="mode === 'compact' ? 'compact' : 'glass'"
    :accent="accent"
    :class="[
      `kind-${display.category}`,
      `mode-${mode}`,
      `dock-${dock}`,
      { 'is-paused': paused, 'couplet-toast': Boolean(egg.couplet) },
    ]"
    :style="coupletStyle"
    role="status"
    @pointerenter="emit('pointerEnter', $event)"
    @pointerleave="emit('pointerLeave', $event)"
    @focusin="emit('focusIn')"
    @focusout="emit('focusOut', $event)"
  >
    <div v-if="mode === 'compact'" class="story-card__compact-row">
      <button
        type="button"
        class="story-card__expand"
        :aria-label="`展开详情：${displayTitle}`"
        title="点击展开详情"
        @pointerdown.stop
        @mousedown.prevent
        @click="emit('expand')"
      >
        <span class="story-card__stamp">{{ display.stamp }}</span>
        <span class="story-card__compact-title">{{ displayTitle }}</span>
        <span class="story-card__chevron" aria-hidden="true">展开</span>
      </button>
      <HudCloseButton
        class="egg-close"
        size="md"
        tone="ring"
        label="收起提示"
        :title="paused ? '放飞收起（已暂停倒计时）' : '放飞收起'"
        @close="emit('dismiss')"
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
            :stroke-dashoffset="eggRingCircumference * (1 - (initialProgress ?? 0))"
          />
          <path class="egg-close-cross" d="M13.5 13.5 22.5 22.5M22.5 13.5 13.5 22.5" />
          <path class="egg-close-plane" d="M11 16.75 25 12.75 19.5 23.25 16.5 20.25 14.5 22.25v-3.5Zm3.5 2 10.5-6-8.5 7.5" />
        </svg>
      </HudCloseButton>
    </div>

    <template v-else>
      <div class="story-card__head">
        <div class="story-card__heading">
          <span class="story-card__stamp">{{ display.stamp }}</span>
          <h3 class="story-card__title">
            {{ displayTitle }}
          </h3>
        </div>
        <div class="story-card__controls">
          <button
            v-if="canCollapse"
            type="button"
            class="story-card__collapse"
            aria-label="收起为单行提示"
            title="收起为单行提示"
            @pointerdown.stop
            @mousedown.prevent
            @click="emit('collapse')"
          >
            收起
          </button>
          <HudCloseButton
            class="egg-close"
            size="md"
            tone="ring"
            label="收起提示"
            :title="paused ? '放飞收起（已暂停倒计时）' : '放飞收起'"
            @close="emit('dismiss')"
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
                :stroke-dashoffset="eggRingCircumference * (1 - (initialProgress ?? 0))"
              />
              <path class="egg-close-cross" d="M13.5 13.5 22.5 22.5M22.5 13.5 13.5 22.5" />
              <path class="egg-close-plane" d="M11 16.75 25 12.75 19.5 23.25 16.5 20.25 14.5 22.25v-3.5Zm3.5 2 10.5-6-8.5 7.5" />
            </svg>
          </HudCloseButton>
        </div>
      </div>

      <div :key="egg.text" class="story-card__scroll">
        <p class="story-card__text">
          {{ egg.text }}
        </p>
        <div v-if="eggLinks.length" class="story-card__links">
          <HudLinkChip
            v-for="link in eggLinks"
            :key="link.href"
            :href="link.href"
            variant="accent"
          >
            {{ link.label }}
          </HudLinkChip>
        </div>
      </div>
    </template>
  </HudCard>
</template>

<style scoped>
.story-card {
  display: flex;
  flex-direction: column;
  text-align: left;
  pointer-events: auto;
  z-index: 4;
  --hud-card-bg: linear-gradient(145deg, #0b3662db, #134a7cc7);
  --hud-card-border: #ffdd7e8f;
  animation: story-card-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.story-card.is-paused {
  --hud-card-border: #ffe38fcc;
  --hud-card-shadow: 0 12px 30px #06284c66, 0 0 0 1px #ffe38f38 inset;
}

.story-card.kind-divergence {
  --hud-card-bg: linear-gradient(145deg, #1b223be0, #2b2944cc);
}

.story-card.couplet-toast {
  --hud-card-bg: linear-gradient(
    135deg,
    color-mix(in srgb, var(--couplet-paper, #b3141c) 92%, transparent),
    color-mix(in srgb, var(--couplet-paper-deep, #840c13) 92%, transparent)
  );
  --hud-card-border: color-mix(in srgb, var(--couplet-accent, #f4cf77) 80%, transparent);
  --hud-card-shadow: 0 12px 30px #4a0a0c52;
}

.story-card.couplet-toast.is-paused {
  --hud-card-border: var(--couplet-accent, #f4cf77);
  --hud-card-shadow:
    0 12px 32px #4a0a0c66, 0 0 0 1px color-mix(in srgb, var(--couplet-accent, #f4cf77) 34%, transparent) inset;
}

.story-card.mode-expanded {
  --hud-card-padding: 0.56em 0.8em 0.62em 0.88em;
  max-height: max(132px, min(42dvh, calc(100dvh - 180px)));
}

.story-card__compact-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
}

.story-card__expand {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 0;
  text-align: left;
  color: inherit;
  padding: 2px 0;
  border-radius: 8px;
}

.story-card__expand:focus-visible {
  outline: 2px solid #ffe38f;
  outline-offset: 2px;
}

.story-card__compact-title {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 680;
  color: #ffe38f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.story-card__chevron {
  flex: none;
  font-size: 11px;
  font-weight: 600;
  color: #f4faffcc;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid #ffffff38;
  background: #ffffff14;
  line-height: 1.25;
}

.story-card__head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.story-card__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  min-width: 0;
  flex: 1;
}

.story-card__controls {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.story-card__collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  min-height: 24px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  color: #f4faffd9;
  background: #ffffff18;
  border: 1px solid #ffffff36;
}

.story-card__collapse:hover {
  background: #ffffff2a;
  color: #fff;
}

.story-card__stamp {
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 680;
  line-height: 1.2;
  letter-spacing: 0.05em;
  color: #ffe8a3;
  background: #ffffff14;
  border: 1px solid #ffe38f52;
  white-space: nowrap;
}

.story-card.kind-divergence .story-card__stamp {
  color: #ffc58a;
  border-color: #ffab5e66;
}

.story-card.couplet-toast .story-card__stamp {
  color: var(--couplet-ink, #ffe38f);
  border-color: color-mix(in srgb, var(--couplet-accent, #f4cf77) 60%, transparent);
  background: color-mix(in srgb, var(--couplet-paper-deep, #840c13) 65%, transparent);
}

.story-card__title {
  margin: 0;
  color: #ffe38f;
  font-size: clamp(13.5px, 1.02 * var(--u), 16.5px);
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: 0.02em;
}

.story-card.kind-divergence .story-card__title {
  color: #ffcb94;
}

.story-card.couplet-toast .story-card__title {
  color: var(--couplet-ink, #ffe38f);
}

.story-card__scroll {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  margin-top: 5px;
}

.story-card__text {
  margin: 0;
  color: #f4faff;
  font-size: clamp(12.5px, 0.96 * var(--u), 15px);
  line-height: 1.48;
  text-wrap: pretty;
}

.story-card.couplet-toast .story-card__text {
  color: color-mix(in srgb, var(--couplet-ink, #fff4df) 84%, #fff8eb);
  letter-spacing: 0.04em;
}

.story-card__links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.egg-close {
  margin: -2px -2px 0 0;
}

.egg-close svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.egg-close-track {
  stroke: #ffe38f33;
  stroke-width: 2;
}

.egg-close-progress {
  stroke: #ffe38f;
  stroke-width: 2.2;
  stroke-linecap: round;
  transition:
    stroke 0.2s,
    filter 0.2s;
}

.story-card.is-paused .egg-close-progress {
  stroke: #fff1bd;
  filter: drop-shadow(0 0 4px #ffe38f99);
}

.egg-close-cross {
  stroke: currentColor;
  stroke-width: 2.1;
  transform-origin: 18px 18px;
  transition:
    opacity 0.22s ease,
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.egg-close-plane {
  stroke: #ffe38f;
  stroke-width: 1.65;
  transform-origin: 18px 18px;
  opacity: 0;
  transform: translate(-3px, 3px) scale(0.65);
  transition:
    opacity 0.22s ease,
    transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.egg-close:hover .egg-close-progress,
.egg-close:focus-visible .egg-close-progress {
  stroke: #fff2c2;
}

.egg-close:hover .egg-close-cross,
.egg-close:focus-visible .egg-close-cross {
  opacity: 0;
  transform: rotate(90deg) scale(0.5);
}

.egg-close:hover .egg-close-plane,
.egg-close:focus-visible .egg-close-plane {
  opacity: 1;
  transform: translate(0.5px, -0.5px) scale(1);
}

.egg-close:active .egg-close-plane {
  transform: translate(2.5px, -2.5px) scale(0.92);
}

@keyframes story-card-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 720px), (pointer: coarse) {
  .story-card.mode-expanded {
    max-height: max(124px, min(38dvh, calc(100dvh - var(--hud-tools-bottom, 76px) - 160px)));
  }

  .story-card {
    --hud-card-bg: linear-gradient(145deg, #092e54ea, #114372de);
  }

  .story-card.kind-divergence {
    --hud-card-bg: linear-gradient(145deg, #1b223bee, #2b2944e0);
  }

  .story-card.couplet-toast {
    --hud-card-bg: linear-gradient(
      135deg,
      color-mix(in srgb, var(--couplet-paper, #b3141c) 94%, transparent),
      color-mix(in srgb, var(--couplet-paper-deep, #840c13) 94%, transparent)
    );
  }
}

@media (max-height: 520px) and (orientation: landscape) {
  .story-card.mode-expanded {
    --hud-card-padding: 0.44em 0.68em 0.5em 0.74em;
    max-height: max(104px, calc(100dvh - var(--hud-tools-bottom, 52px) - 86px));
  }

  .story-card.mode-expanded.dock-top-right-beside-actions {
    max-height: max(104px, calc(100dvh - var(--hud-tools-row-bottom, 52px) - 86px));
  }

  .story-card.mode-expanded.dock-reading-slot {
    max-height: max(104px, calc(100dvh - var(--top, 9px) - 86px));
  }

  .story-card__title {
    font-size: 13px;
  }

  .story-card__text {
    font-size: 12px;
    line-height: 1.42;
  }
}
</style>
