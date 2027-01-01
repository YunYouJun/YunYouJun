<script setup lang="ts">
import type { VitalMoment } from '../game/level'
import { computed, ref, watch } from 'vue'
import { clamp, smooth, vitalDuration } from '../game/level'

const props = defineProps<{
  moment: VitalMoment
  elapsed: number
  reduced: boolean
  meadow?: boolean
}>()

const duration = computed(() => vitalDuration(props.moment))
const liveElapsed = ref(props.elapsed)
watch(() => [props.moment, props.elapsed] as const, ([, nextElapsed]) => {
  liveElapsed.value = nextElapsed
})

function setElapsed(elapsed: number) {
  if (Math.abs(elapsed - liveElapsed.value) >= 1 / 30 || elapsed === 0 || elapsed >= duration.value)
    liveElapsed.value = elapsed
}

defineExpose({ setElapsed })

const retired = computed(() => liveElapsed.value >= duration.value)

const opacity = computed(() => {
  if (retired.value)
    return 0
  const fadeIn = smooth(liveElapsed.value / 0.2)
  const fadeOut = smooth((duration.value - liveElapsed.value) / 0.45)
  return Math.min(fadeIn, fadeOut)
})

const driftY = computed(() => {
  if (props.reduced || props.moment.tone !== 'home' || retired.value)
    return 0
  return -12 * smooth((liveElapsed.value - (duration.value - 0.45)) / 0.45)
})

const valueProgress = computed(() => (props.reduced ? 1 : smooth((liveElapsed.value - 0.2) / 0.45)))
const ghostProgress = computed(() => (props.reduced ? 1 : smooth((liveElapsed.value - 0.38) / 0.62)))

const hpDropping = computed(() => props.moment.hp < props.moment.fromHp)
const mpDropping = computed(() => props.moment.mp < props.moment.fromMp)

const hpLive = computed(() => clamp(props.moment.fromHp + (props.moment.hp - props.moment.fromHp) * valueProgress.value, 0, 100))
const hpGhost = computed(() => clamp(props.moment.fromHp + (props.moment.hp - props.moment.fromHp) * ghostProgress.value, 0, 100))
const mpLive = computed(() => clamp(props.moment.fromMp + (props.moment.mp - props.moment.fromMp) * valueProgress.value, 0, 100))
const mpGhost = computed(() => clamp(props.moment.fromMp + (props.moment.mp - props.moment.fromMp) * ghostProgress.value, 0, 100))

const showHpGhost = computed(() => !props.reduced && hpDropping.value && hpGhost.value > hpLive.value + 0.2)
const showMpGhost = computed(() => !props.reduced && mpDropping.value && mpGhost.value > mpLive.value + 0.2)
</script>

<template>
  <aside
    class="vitals-hud"
    :class="{ meadow, home: moment.tone === 'home', retired }"
    :style="{ opacity, transform: driftY ? `translateY(${driftY}px)` : undefined }"
    :role="retired ? undefined : 'status'"
    :aria-hidden="retired ? 'true' : undefined"
    :aria-label="retired ? undefined : `健康 ${moment.hp}%，精神 ${moment.mp}%，${moment.note}`"
  >
    <div class="bar-row" aria-hidden="true">
      <svg viewBox="0 0 24 24" class="icon heart">
        <path d="M12 20.5c-.4 0-.8-.1-1.1-.4C6.5 16.4 3 13.1 3 8.9 3 6.1 5.2 4 7.9 4c1.6 0 3.1.8 4.1 2 1-1.2 2.5-2 4.1-2C18.8 4 21 6.1 21 8.9c0 4.2-3.5 7.5-7.9 11.2-.3.3-.7.4-1.1.4Z" />
      </svg>
      <span class="tag hp">HP</span>
      <span class="track">
        <span v-if="showHpGhost" class="ghost" :style="{ transform: `scaleX(${hpGhost / 100})` }" />
        <span class="fill hp" :style="{ transform: `scaleX(${hpLive / 100})` }" />
      </span>
      <span class="val">{{ moment.tone === 'home' ? '∞' : Math.round(hpLive) }}</span>
    </div>

    <div class="bar-row" aria-hidden="true">
      <svg viewBox="0 0 24 24" class="icon cloud">
        <path d="M7.5 18.5h9.8a4.2 4.2 0 0 0 .5-8.37A5.6 5.6 0 0 0 7.1 8.7 3.9 3.9 0 0 0 7.5 18.5Z" />
      </svg>
      <span class="tag mp">MP</span>
      <span class="track">
        <span v-if="showMpGhost" class="ghost" :style="{ transform: `scaleX(${mpGhost / 100})` }" />
        <span class="fill mp" :style="{ transform: `scaleX(${mpLive / 100})` }" />
      </span>
      <span class="val">{{ moment.tone === 'home' ? '∞' : Math.round(mpLive) }}</span>
    </div>

    <div v-if="moment.note" class="note-row">
      <span class="note">{{ moment.note }}</span>
    </div>
  </aside>
</template>

<style scoped>
.vitals-hud {
  position: absolute;
  left: var(--left);
  bottom: calc(var(--bottom) + 58px);
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 222px;
  padding: 9px 12px 8px;
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(8, 30, 58, 0.86), rgba(14, 46, 82, 0.76));
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    0 10px 26px rgba(4, 22, 46, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  font-size: 12px;
  line-height: 1.25;
  text-shadow: 0 1px 2px rgba(4, 22, 46, 0.85);
  pointer-events: none;
  animation: hud-in 0.26s ease-out both;
}

.vitals-hud.meadow {
  top: var(--top);
  bottom: auto;
}

@keyframes hud-in {
  from {
    transform: translateY(6px);
  }
  to {
    transform: translateY(0);
  }
}

.bar-row {
  display: grid;
  grid-template-columns: 15px 22px 128px 26px;
  align-items: center;
  gap: 6px;
}

.icon {
  width: 15px;
  height: 15px;
  stroke: none;
  filter: drop-shadow(0 1px 2px rgba(4, 20, 42, 0.7));
}

.icon.heart path {
  fill: #ff8fa3;
}

.icon.cloud path {
  fill: #80e1ff;
}

.tag {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.tag.hp {
  color: #ffc2ce;
}

.tag.mp {
  color: #b8eeff;
}

.track {
  position: relative;
  display: block;
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: rgba(4, 20, 40, 0.82);
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.14);
  overflow: hidden;
}

.ghost,
.fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: 100%;
  height: 100%;
  border-radius: 999px;
  transform-origin: left center;
}

.ghost {
  background: rgba(255, 255, 255, 0.62);
}

.fill.hp {
  background: linear-gradient(180deg, #ffb4c2 0%, #ff7f97 55%, #ec5d7b 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.fill.mp {
  background: linear-gradient(180deg, #b5efff 0%, #6ed7ff 55%, #3bb6eb 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.val {
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: #eef7ff;
}

.note-row {
  margin-top: 2px;
  padding-top: 5px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.note {
  color: #fff2d6;
  font-size: 11.5px;
  font-weight: 560;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

@media (max-width: 720px), (pointer: coarse) {
  .vitals-hud {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + clamp(70px, 16vmin, 94px));
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: linear-gradient(145deg, rgba(8, 30, 58, 0.92), rgba(14, 46, 82, 0.88));
  }
}

@media (max-width: 700px) and (orientation: portrait) {
  .vitals-hud {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + clamp(114px, 26vmin, 140px));
    min-width: 186px;
    padding: 7px 10px 6px;
    border-radius: 12px;
  }

  .vitals-hud.meadow {
    top: calc(var(--top) + 48px);
    bottom: auto;
  }

  .bar-row {
    grid-template-columns: 13px 20px 96px 24px;
    gap: 5px;
  }

  .icon {
    width: 13px;
    height: 13px;
  }

  .track {
    height: 7px;
  }

  .note {
    font-size: 11px;
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  .vitals-hud {
    bottom: calc(max(5dvh, env(safe-area-inset-bottom)) + 66px);
    min-width: 176px;
    padding: 6px 9px;
  }
}
</style>
