<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

export interface PrizeExtra {
  amount: number
  tag: string
}

const props = withDefaults(defineProps<{
  seq: number
  reduced: boolean
  amount?: number
  label?: string
  extras?: readonly PrizeExtra[]
}>(), {
  amount: 3000,
  label: '稿费到账 · 《仓生》第一笔小说奖金',
  extras: () => [],
})

const shown = ref(props.reduced ? props.amount : 0)
let raf = 0
let startedAt = 0
const chip = computed(() => (props.amount >= 5000 ? '+1000' : '+500'))
const sparkles = computed(() => [
  { label: chip.value, x: '-44%', y: '-28px', delay: '0.04s', color: '#ffe57f' },
  { label: '★', x: '-26%', y: '-42px', delay: '0.09s', color: '#fff3a8' },
  { label: '✦', x: '18%', y: '-48px', delay: '0.02s', color: '#ffe066' },
  { label: chip.value, x: '42%', y: '-32px', delay: '0.11s', color: '#ffd052' },
  { label: '✦', x: '0%', y: '-54px', delay: '0.14s', color: '#fff9d1' },
  { label: '★', x: '-36%', y: '-12px', delay: '0.18s', color: '#ffd866' },
] as const)

function tick(now: number) {
  if (!startedAt)
    startedAt = now
  const elapsed = now - startedAt
  const progress = Math.min(1, elapsed / 650)
  const eased = 1 - (1 - progress) ** 3
  shown.value = Math.round(props.amount * eased)
  if (progress < 1)
    raf = requestAnimationFrame(tick)
}

onMounted(() => {
  if (!props.reduced)
    raf = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  if (raf)
    cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="prize-pop" :class="{ reduced, 'has-extras': extras.length > 0 }" role="status" :aria-label="`获得奖金 ${amount} 元`">
    <div class="burst" aria-hidden="true">
      <svg class="rays" viewBox="0 0 120 120">
        <g fill="#ffe878" opacity="0.72">
          <polygon points="60,4 66,34 54,34" />
          <polygon points="60,116 66,86 54,86" />
          <polygon points="4,60 34,54 34,66" />
          <polygon points="116,60 86,54 86,66" />
          <polygon points="20,20 45,38 38,45" />
          <polygon points="100,20 82,45 75,38" />
          <polygon points="20,100 38,75 45,82" />
          <polygon points="100,100 75,82 82,75" />
        </g>
      </svg>
    </div>

    <span
      v-for="(s, i) in sparkles"
      :key="i"
      class="loot-spark"
      aria-hidden="true"
      :style="{
        '--sx': s.x,
        '--sy': s.y,
        '--sd': s.delay,
        'color': s.color,
      }"
    >
      {{ s.label }}
    </span>

    <div class="loot-head">
      <svg class="coin" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.5" fill="#ffb824" stroke="#7d3b04" stroke-width="2.6" />
        <circle cx="18" cy="18" r="11.4" fill="#ffe166" stroke="#c7770c" stroke-width="1.6" />
        <path d="M13 13l5 5 5-5M18 18v7M13.5 19.5h9M13.5 22.8h9" stroke="#9e5005" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      </svg>
      <strong class="loot-num">+{{ shown }}</strong>
    </div>
    <span class="loot-ribbon">{{ label }}</span>

    <div
      v-for="(extra, i) in extras"
      :key="extra.tag"
      class="extra-pop"
      :class="i === 0 ? 'is-left' : 'is-right'"
      :style="{ '--ed': `${0.28 + i * 0.24}s` }"
    >
      <div class="extra-head">
        <svg class="extra-coin" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15.5" fill="#ffb824" stroke="#7d3b04" stroke-width="2.8" />
          <circle cx="18" cy="18" r="11" fill="#ffe166" stroke="#c7770c" stroke-width="1.6" />
          <path d="M13 13l5 5 5-5M18 18v7M13.5 19.5h9M13.5 22.8h9" stroke="#9e5005" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        </svg>
        <strong class="extra-num">+{{ extra.amount }}</strong>
      </div>
      <span class="extra-tag">{{ extra.tag }}</span>
    </div>
  </div>
</template>

<style scoped>
.prize-pop {
  position: absolute;
  bottom: calc(var(--bottom) + clamp(210px, 31vh, 290px));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  pointer-events: none;
  z-index: 5;
  animation: loot-bounce 3.2s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.burst {
  position: absolute;
  top: -32px;
  left: 50%;
  width: 148px;
  height: 148px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: -1;
}

.rays {
  width: 100%;
  height: 100%;
  stroke: none;
  animation: rays-spin 2.8s linear infinite;
}

.loot-head {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  filter: drop-shadow(0 5px 12px #7c380070);
}

.coin {
  width: clamp(34px, 3.3 * var(--u), 48px);
  height: clamp(34px, 3.3 * var(--u), 48px);
  flex: none;
  animation: coin-flip 0.55s ease-out 2;
}

.loot-num {
  font-size: clamp(34px, 4.1 * var(--u), 56px);
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  color: #fff28a;
  -webkit-text-stroke: 2.5px #6e3104;
  paint-order: stroke fill;
  text-shadow:
    0 3px 0 #8a3f06,
    0 6px 14px #5e240088;
}

.loot-ribbon {
  padding: 0.32em 1.05em;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe26b, #ff9929);
  color: #4a2003;
  font-size: clamp(12px, 0.98 * var(--u), 15.5px);
  font-weight: 760;
  letter-spacing: 0.04em;
  border: 1.5px solid #fff7cc;
  box-shadow: 0 6px 18px #7a360055;
  white-space: nowrap;
}

.loot-spark {
  position: absolute;
  top: 0;
  left: 50%;
  font-size: clamp(13px, 1.2 * var(--u), 18px);
  font-weight: 900;
  text-shadow:
    0 1px 0 #6e3104,
    0 2px 6px #4a1e0080;
  opacity: 0;
  animation: spark-pop 1.15s cubic-bezier(0.18, 0.9, 0.32, 1) var(--sd) both;
}

.prize-pop.reduced {
  animation: none;
}

.prize-pop.reduced .rays,
.prize-pop.reduced .coin,
.prize-pop.reduced .loot-spark {
  animation: none;
  display: none;
}

.extra-pop {
  position: absolute;
  top: 8px;
  left: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  pointer-events: none;
  opacity: 0;
  animation: extra-bounce 2.5s cubic-bezier(0.22, 1, 0.36, 1) var(--ed) both;
}

.prize-pop.has-extras {
  top: clamp(118px, 18vh, 172px);
  bottom: auto;
}

@media (min-width: 701px) {
  .prize-pop.has-extras {
    left: clamp(60%, 66vw, 68%);
  }
}

.extra-pop.is-left {
  --ex: calc(-50% - clamp(120px, 17vw, 192px));
  --er: -6deg;
}

.extra-pop.is-right {
  --ex: calc(-50% + clamp(120px, 17vw, 192px));
  --er: 6deg;
}

@media (max-width: 700px) {
  .prize-pop.has-extras {
    top: clamp(205px, 27vh, 255px);
  }

  .extra-pop.is-left {
    --ex: calc(-50% - clamp(92px, 26vw, 140px));
  }

  .extra-pop.is-right {
    --ex: calc(-50% + clamp(92px, 26vw, 140px));
  }
}

.extra-head {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  filter: drop-shadow(0 3px 8px #7c380066);
}

.extra-coin {
  width: clamp(18px, 1.8 * var(--u), 24px);
  height: clamp(18px, 1.8 * var(--u), 24px);
  flex: none;
  animation: coin-flip 0.52s ease-out var(--ed) 2;
}

.extra-num {
  font-size: clamp(18px, 2 * var(--u), 26px);
  font-weight: 880;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #fff28a;
  -webkit-text-stroke: 1.6px #6e3104;
  paint-order: stroke fill;
  text-shadow:
    0 2px 0 #8a3f06,
    0 4px 10px #5e240077;
  white-space: nowrap;
}

.extra-tag {
  padding: 0.18em 0.68em;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe785eb, #ffac3deb);
  color: #4a2003;
  font-size: clamp(10.5px, 0.78 * var(--u), 12px);
  font-weight: 740;
  letter-spacing: 0.03em;
  border: 1px solid #fff7cc;
  box-shadow: 0 3px 10px #7a360044;
  white-space: nowrap;
}

.prize-pop.reduced .extra-pop {
  opacity: 1;
  transform: translate(var(--ex), 0) rotate(var(--er));
  animation: none;
}

.prize-pop.reduced .extra-coin {
  animation: none;
}

@keyframes extra-bounce {
  0% {
    opacity: 0;
    transform: translate(var(--ex), 22px) rotate(var(--er)) scale(0.45);
  }
  12% {
    opacity: 1;
    transform: translate(var(--ex), -10px) rotate(var(--er)) scale(1.18);
  }
  22% {
    transform: translate(var(--ex), 2px) rotate(var(--er)) scale(0.96);
  }
  30% {
    transform: translate(var(--ex), -3px) rotate(var(--er)) scale(1);
  }
  78% {
    opacity: 1;
    transform: translate(var(--ex), -14px) rotate(var(--er)) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(var(--ex), -34px) rotate(var(--er)) scale(0.92);
  }
}

@keyframes loot-bounce {
  0% {
    opacity: 0;
    transform: translate(-50%, 24px) scale(0.35);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -12px) scale(1.26);
  }
  18% {
    transform: translate(-50%, 2px) scale(0.96);
  }
  25% {
    transform: translate(-50%, -4px) scale(1.02);
  }
  78% {
    opacity: 1;
    transform: translate(-50%, -18px) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -42px) scale(0.92);
  }
}

@keyframes rays-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes coin-flip {
  0% {
    transform: scaleX(1) rotate(0deg);
  }
  35% {
    transform: scaleX(0.28) rotate(-14deg);
  }
  70% {
    transform: scaleX(1.08) rotate(8deg);
  }
  100% {
    transform: scaleX(1) rotate(0deg);
  }
}

@keyframes spark-pop {
  0% {
    opacity: 0;
    transform: translate(-50%, 6px) scale(0.4);
  }
  20% {
    opacity: 1;
  }
  75% {
    opacity: 0.95;
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--sx)), var(--sy)) scale(1.1);
  }
}
</style>
