<script setup lang="ts">
withDefaults(defineProps<{
  as?: 'div' | 'aside' | 'section'
  variant?: 'glass' | 'compact'
  accent?: 'warm' | 'gold' | 'amber' | 'none'
}>(), {
  as: 'div',
  variant: 'glass',
  accent: 'none',
})
</script>

<template>
  <component
    :is="as"
    class="hud-card"
    :class="[`is-${variant}`, accent !== 'none' && `accent-${accent}`]"
  >
    <div v-if="$slots.header" class="hud-card__header">
      <slot name="header" />
    </div>
    <slot />
    <div v-if="$slots.footer" class="hud-card__footer">
      <slot name="footer" />
    </div>
  </component>
</template>

<style scoped>
.hud-card {
  position: relative;
  border-radius: var(--hud-card-radius, 14px);
  background: var(--hud-card-bg, var(--hud-glass));
  border: 1px solid var(--hud-card-border, #ffffff30);
  color: var(--flight-paper);
  text-shadow: none;
  box-shadow: var(--hud-card-shadow, var(--hud-shadow));
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.hud-card.is-glass {
  padding: var(--hud-card-padding, 0.62em 0.94em 0.7em);
}

.hud-card.is-compact {
  --hud-card-radius: 12px;
  padding: var(--hud-card-padding, 5px 8px 5px 10px);
}

.hud-card.accent-warm {
  border-left: 4px solid #ffca7d;
  --hud-card-radius: 4px 13px 13px 4px;
}

.hud-card.accent-gold {
  --hud-card-border: #ffd86bc7;
  --hud-card-shadow: 0 10px 28px #06284c52, 0 0 0 1px #ffe6992e inset;
}

.hud-card.accent-amber {
  --hud-card-border: #ffab5ecc;
  --hud-card-shadow: 0 10px 28px #100c1e59, 0 0 0 1px #ffab5e30 inset;
}

.hud-card__header {
  flex: none;
}

.hud-card__footer {
  flex: none;
}

@media (max-width: 720px), (pointer: coarse) {
  .hud-card {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: var(--hud-card-bg, linear-gradient(145deg, #092e54ea, #114372de));
  }
}
</style>
