<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  title?: string
  size?: 'sm' | 'md'
  tone?: 'surface' | 'glass' | 'ring'
}>(), {
  size: 'sm',
  tone: 'glass',
})

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <button
    type="button"
    class="hud-close-btn"
    :class="[`is-${size}`, `tone-${tone}`]"
    :aria-label="label"
    :title="title ?? label"
    @pointerdown.stop
    @mousedown.prevent
    @click="emit('close')"
  >
    <slot>
      <span class="hud-close-btn__glyph" aria-hidden="true">×</span>
    </slot>
  </button>
</template>

<style scoped>
.hud-close-btn {
  position: relative;
  flex: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  line-height: 1;
  color: var(--hud-close-color, rgba(255, 255, 255, 0.86));
  background: var(--hud-close-bg, rgba(8, 34, 62, 0.52));
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease,
    opacity 0.18s ease;
}

.hud-close-btn:hover {
  color: var(--hud-close-hover-color, #fff);
  background: var(--hud-close-hover-bg, rgba(8, 34, 62, 0.78));
}

.hud-close-btn::before {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 50%;
}

.hud-close-btn.is-sm {
  width: 20px;
  height: 20px;
  font-size: 14px;
}

.hud-close-btn.is-md {
  width: clamp(26px, 2.1 * var(--u), 32px);
  height: clamp(26px, 2.1 * var(--u), 32px);
  font-size: 16px;
}

.hud-close-btn.tone-surface {
  --hud-close-color: #466580;
  --hud-close-bg: #243a4c14;
  --hud-close-hover-color: #16324a;
  --hud-close-hover-bg: #243a4c28;
}

.hud-close-btn.tone-glass {
  --hud-close-color: rgba(255, 255, 255, 0.86);
  --hud-close-bg: rgba(8, 34, 62, 0.52);
  --hud-close-hover-color: #fff;
  --hud-close-hover-bg: rgba(8, 34, 62, 0.78);
}

.hud-close-btn.tone-ring {
  --hud-close-color: #f4faffd9;
  --hud-close-bg: transparent;
  --hud-close-hover-color: #fff;
  --hud-close-hover-bg: #ffe38f24;
}

.hud-close-btn.tone-ring:focus-visible {
  color: var(--hud-close-hover-color);
  background: var(--hud-close-hover-bg);
}

.hud-close-btn:focus-visible {
  outline: 2px solid #ffe38f;
  outline-offset: 2px;
}

.hud-close-btn__glyph {
  display: block;
  transform: translateY(-0.5px);
}
</style>
