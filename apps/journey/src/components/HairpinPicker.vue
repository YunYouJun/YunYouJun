<script setup lang="ts">
import type { Hairpin, HairpinChoice } from '../game/hairpins'
import adv from '../art/adv.svg'
import cook from '../art/cook-pin.svg'
import element from '../art/element.svg'
import plane from '../art/plane-pin.svg'
import valaxy from '../art/valaxy.png'
import { choices, hairpins } from '../game/hairpins'

defineProps<{ choice: HairpinChoice, pin: Hairpin }>()
const emit = defineEmits<{ change: [choice: HairpinChoice] }>()
const marks: Partial<Record<Hairpin, string>> = { element, adv, cook, valaxy, plane, original: element }
const glyphs: Partial<Record<Hairpin, string>> = { cloud: '☁', star: '★', home: '⌂', none: '∅', heart: '♥', letter: '✉' }

function change(event: Event) {
  const select = event.target as HTMLSelectElement
  emit('change', select.value as HairpinChoice)
  select.blur()
}
</script>

<template>
  <label class="pin-picker" :title="`更换发卡 · C · ${choice === 'auto' ? '跟随路线 · ' : ''}${hairpins[pin]}`">
    <span class="icon" :class="{ auto: choice === 'auto' }" aria-hidden="true">
      <img v-if="marks[pin]" :src="marks[pin]" alt="">
      <span v-else>{{ glyphs[pin] }}</span>
    </span>
    <span class="label">{{ choice === 'auto' ? '随行' : '发卡' }} · {{ hairpins[pin] }}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
    <select :value="choice" aria-label="小云的发卡" aria-keyshortcuts="C" @change="change" @keydown.stop>
      <option v-for="item in choices" :key="item" :value="item">
        {{ hairpins[item] }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.pin-picker {
  position: relative;
  display: flex;
  align-items: center;
  font-size: clamp(14px, 1.16 * var(--u), 24px);
  font-weight: 600;
  white-space: nowrap;
  border-radius: 2em;
  color: white;
  border: 1px solid #ffffff9e;
  background: #104574b8;
  padding: 0.36em 0.76em 0.36em 0.42em;
  gap: 0.46em;
  box-shadow: 0 3px 11px #1445762e;
}

.pin-picker:focus-within {
  outline: 3px solid #fff;
  outline-offset: 3px;
}

.icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 1.84em;
  height: 1.84em;
  padding: 0.2em;
  background: white;
  border-radius: 50%;
  color: #2070c5;
}

.icon > img {
  width: 100%;
}

.auto::after {
  content: '';
  position: absolute;
  bottom: -1px;
  right: -1px;
  width: 0.47em;
  height: 0.47em;
  border-radius: 50%;
  background: #68e9cb;
  border: 1px solid #236193;
}

svg {
  width: 0.87em;
}

select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  font-size: 16px;
  cursor: pointer;
}

@media (max-width: 700px) and (orientation: portrait) {
  .pin-picker {
    font-size: 12px;
    padding: 0.22em;
    gap: 0.14em;
  }
  .label {
    display: none;
  }
}
</style>
