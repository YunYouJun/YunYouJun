<script setup lang="ts">
withDefaults(defineProps<{
  href: string
  variant?: 'subtle' | 'accent'
}>(), {
  variant: 'subtle',
})
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    class="hud-link-chip"
    :class="`is-${variant}`"
    @pointerdown.stop
  >
    <slot />
  </a>
</template>

<style scoped>
.hud-link-chip {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.24em 0.72em;
  border-radius: 999px;
  font-size: clamp(12px, 0.94 * var(--u), 15px);
  line-height: 1.25;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease,
    transform 0.16s ease;
}

.hud-link-chip.is-subtle {
  font-weight: 600;
  color: #ffe99e;
  background: #ffffff18;
  border: 1px solid #ffe99e48;
}

.hud-link-chip.is-subtle:hover {
  background: #ffffff2b;
  border-color: #ffe99e99;
  color: #fff6d1;
  transform: translateY(-1px);
}

.hud-link-chip.is-accent {
  font-weight: 620;
  color: #163a60;
  background: #ffe38f;
  border: 1px solid transparent;
  box-shadow: 0 3px 10px #06254a36;
}

.hud-link-chip.is-accent:hover {
  background: #ffecb2;
  transform: translateY(-1px);
}

.hud-link-chip:focus-visible {
  outline: 2px solid #ffe38f;
  outline-offset: 2px;
}
</style>
