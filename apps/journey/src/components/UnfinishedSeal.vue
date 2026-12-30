<script setup lang="ts">
withDefaults(defineProps<{
  variant?: 'sky' | 'paper'
  size?: 'sm' | 'md' | 'lg'
  stamped?: boolean
}>(), {
  variant: 'paper',
  size: 'md',
  stamped: true,
})
</script>

<template>
  <span
    class="unfinished-seal"
    :class="[`is-${variant}`, `is-${size}`, { 'is-stamped': stamped }]"
    role="img"
    aria-label="未完"
  >
    <svg viewBox="0 0 40 76" aria-hidden="true">
      <rect class="seal-body" x="3" y="3" width="34" height="70" rx="7" />
      <rect class="seal-rim" x="5.6" y="5.6" width="28.8" height="64.8" rx="4.8" fill="none" />
      <g class="seal-glyphs" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <!-- 未 -->
        <path d="M12.2 16 H27.8" />
        <path d="M9.4 22.5 H30.6" />
        <path d="M20 11 V34" />
        <path d="M20 22.5 Q15.6 28.4 9.8 32.6" />
        <path d="M20 22.5 Q24.4 28.4 30.2 32.6" />
        <!-- 完 -->
        <path d="M20 40.5 V43.6" />
        <path d="M10.8 47.6 V43.8 H29.2 V47.6" />
        <path d="M14 50 H26" />
        <path d="M10.2 55.2 H29.8" />
        <path d="M17.2 55.2 Q16.6 61.8 10.6 65.8" />
        <path d="M22.8 55.2 V62.6 Q22.8 65.4 25.8 65.4 H28.8 V62.6" />
      </g>
    </svg>
  </span>
</template>

<style scoped>
.unfinished-seal {
  display: inline-block;
  flex: none;
  line-height: 0;
  opacity: 0;
  transform: scale(1.12);
  transform-origin: center;
}

.unfinished-seal.is-stamped {
  animation: seal-settle 420ms ease-out forwards;
}

.unfinished-seal.is-sm {
  width: var(--seal-width, 24px);
}

.unfinished-seal.is-md {
  width: var(--seal-width, 34px);
}

.unfinished-seal.is-lg {
  width: var(--seal-width, 44px);
}

.unfinished-seal svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.seal-rim {
  stroke-width: 1.05;
  opacity: 0.42;
}

.seal-glyphs {
  stroke-width: 2.35;
}

.unfinished-seal.is-paper {
  mix-blend-mode: multiply;
}

.unfinished-seal.is-paper .seal-body {
  fill: #bc4035;
  opacity: 0.92;
}

.unfinished-seal.is-paper .seal-rim,
.unfinished-seal.is-paper .seal-glyphs {
  stroke: #fffcf4;
}

.unfinished-seal.is-sky {
  filter: drop-shadow(0 2px 6px #0727484d) drop-shadow(0 0 1px #ffffff80);
}

.unfinished-seal.is-sky .seal-body {
  fill: #c43a31;
}

.unfinished-seal.is-sky .seal-rim,
.unfinished-seal.is-sky .seal-glyphs {
  stroke: #fffaf0;
}

@keyframes seal-settle {
  from {
    opacity: 0;
    transform: scale(1.12);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .unfinished-seal.is-stamped {
    opacity: 1;
    transform: scale(1);
    animation: none;
  }
}
</style>
