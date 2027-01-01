<script setup lang="ts">
defineProps<{ titleId: string, title: string, subtitle: string, closeLabel: string }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <header>
    <svg class="plane" viewBox="0 0 32 27" aria-hidden="true">
      <path fill="currentColor" stroke="none" d="M0 13L32 0 22 27 13 18 27 4 9 16Z M10 19L14 22 10 26Z" />
    </svg>
    <h2 :id="titleId">
      {{ title }}
    </h2>
    <span aria-hidden="true">{{ subtitle }}</span>
    <button type="button" autofocus :aria-label="closeLabel" @click="$emit('close')">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6" /></svg>
    </button>
  </header>
</template>

<style scoped>
header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px clamp(14px, 2.4vw, 28px);
  background:
    linear-gradient(
      120deg,
      transparent 57%,
      #ffffff21 57% 61%,
      transparent 61% 62%,
      #ffffff21 62% 64%,
      transparent 64%
    ),
    var(--flight-blue);
  color: white;
}

.plane {
  width: 30px;
}

h2 {
  font-size: clamp(17px, 2.2vw, 21px);
  letter-spacing: 0.06em;
}

span {
  margin-left: auto;
  font:
    700 12px Arial,
    sans-serif;
  letter-spacing: 0.16em;
}

button {
  width: 40px;
  padding: 9px;
  margin-right: -9px;
  border-radius: 8px;
}

button:hover,
button:focus-visible {
  background: #ffffff24;
}

button:focus-visible {
  outline-offset: -2px;
}

@media (max-width: 590px) {
  span {
    display: none;
  }

  button {
    margin-left: auto;
  }
}

@media (max-height: 500px) {
  header {
    padding-block: 2px;
  }
}
</style>
