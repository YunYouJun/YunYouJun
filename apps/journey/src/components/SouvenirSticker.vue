<script setup lang="ts">
import type { souvenirs } from '../game/backpack'

type Icon = typeof souvenirs[number]['icon']
defineProps<{ icon: Icon, locked?: boolean }>()

// The same silhouette cuts the white vinyl edge and marks an empty spot on the fabric.
const shapes: Record<Icon, [string, string]> = {
  windmill: ['#61cec1', 'M23 21 18 5 33 9 24 21 41 16 37 31 25 22 30 38 17 34 13 43 10 41 17 29 22 23 6 27 10 12Z'],
  cassette: ['#436080', 'M8 9H40Q44 9 44 13V36Q44 39 40 39H8Q4 39 4 36V13Q4 9 8 9Z'],
  memo: ['#ffdd75', 'M8 8H19Q24 1 29 8H40V31L29 42H8Z'],
  hamster: ['#e9a565', 'M10 17C1 9 13 2 18 11Q24 9 30 11C36 2 47 10 38 17Q49 36 33 39Q24 43 15 39Q-1 36 10 17Z'],
  plane: ['#b5e3ff', 'M4 22 44 6 32 42 21 31 14 37 13 27Z'],
  joystick: ['#ef7860', 'M16 27V17A7 7 0 1 1 21 17V27H30V23H38V27H40L44 34V41H4V34L8 27Z'],
  offer: ['#ffd0aa', 'M5 17 24 5 43 17V40H5Z'],
  remote: ['#9adacc', 'M16 5H32Q36 5 36 9V39Q36 43 32 43H16Q12 43 12 39V9Q12 5 16 5Z'],
  script: ['#364663', 'M5 12 39 4 41 11 12 18H43V40H5Z'],
  thesis: ['#619ddb', 'M8 6H34V21L44 25V35L40 37V40Q32 45 24 41H8Z'],
  eggs: ['#fffbeb', 'M5 29C3 21 9 20 11 14S23 3 30 9Q41 9 40 19C49 25 42 40 33 38Q28 44 18 39Q6 41 5 29Z'],
  gift: ['#ef796b', 'M6 14H14C5 5 19 1 24 13C30 1 43 5 34 14H42V23H39V41H9V23H6Z'],
}
</script>

<template>
  <svg viewBox="0 0 48 48" aria-hidden="true" class="sticker">
    <path v-if="locked" :d="shapes[icon][1]" fill="currentColor" fill-opacity=".12" stroke-dasharray="2 3" />
    <template v-else>
      <path :d="shapes[icon][1]" stroke="white" stroke-width="7" fill="white" />
      <path :d="shapes[icon][1]" :fill="shapes[icon][0]" />
      <g v-if="icon === 'windmill'">
        <path d="M23 21 18 5 33 9Z" fill="#fa8e75" />
        <path d="M24 22 30 38 16 34Z" fill="#ffcd61" />
        <path d="M23 21 6 27 10 12Z" fill="#78b8f1" />
        <circle cx="23" cy="21" r="3.5" fill="#fff8db" />
      </g>
      <g v-else-if="icon === 'cassette'">
        <rect x="7" y="12" width="34" height="19" rx="2" fill="#fff2d9" />
        <path d="M8 22H40" stroke="#f18d62" stroke-width="7" stroke-linecap="butt" />
        <rect x="13" y="20" width="22" height="7" rx="3.5" fill="#53657c" />
        <path d="M17 23.5h.1m13.8 0h.1" stroke="white" stroke-width="4" />
        <path d="M12 16H32M12 39 15 34H33L36 39" fill="#899dad" />
      </g>
      <g v-else-if="icon === 'memo'">
        <path d="M29 42V31H40Z" fill="#ef9f55" />
        <path d="M19 10V8a5 5 0 0 1 10 0v5a3 3 0 0 1-6 0V9M14 20h19M14 26h14M14 32h7" />
      </g>
      <g v-else-if="icon === 'hamster'">
        <path d="M7 28Q12 21 17 26Q24 29 31 26Q36 21 41 28Q41 40 24 40Q7 40 7 28Z" fill="#fff6df" stroke="none" />
        <path d="M16 21v1m16-1v1" stroke-width="3.5" />
        <path d="M12 12l1 1m22 0 1-1M12 27h1m22 0h1" stroke="#f08380" stroke-width="4" />
        <path d="M22 25h4l-2 2ZM20 29q2 2 4-1 2 3 4 1M5 28l4 1m30 0 4-1" />
      </g>
      <g v-else-if="icon === 'plane'">
        <path d="M4 22 44 6 13 27Z" fill="#f3fbff" />
        <path d="M13 27 44 6 21 31 14 37Z" fill="#558ccd" />
        <path d="M14 37 17 28 44 6 21 31Z" fill="#255886" />
        <path d="M27 34 36 24" stroke="white" stroke-width="2" />
      </g>
      <g v-else-if="icon === 'joystick'">
        <path d="M8 27H40L44 34H4Z" fill="#ffdc8b" />
        <path d="M16 17Q18 18 21 17V27H16Z" fill="#e6eef3" />
        <path d="M9 37h6m21 0h1" />
        <path d="M15 10q0-2 3-3" stroke="white" />
      </g>
      <g v-else-if="icon === 'offer'">
        <path d="M9 20V12H39V20L24 31Z" fill="#fff9e8" />
        <path d="M5 17 24 30 43 17V40H5Z" fill="#fcaa80" />
        <path d="M5 40 21 28M43 40 27 28M16 17h15" />
        <circle cx="24" cy="29" r="5" fill="#db5348" />
        <path d="m22 29 1.5 1 2.5-3" stroke="white" />
      </g>
      <g v-else-if="icon === 'remote'">
        <rect x="15" y="9" width="18" height="13" rx="2" fill="#f4fffb" />
        <path d="M19 13h2v6m7-6h-3v6h4v-3h-4M18 35h3m6-1v3m-1.5-1.5h3" />
        <circle cx="19" cy="28" r="2" fill="#ff866e" />
        <path d="M26 28h4" />
      </g>
      <g v-else-if="icon === 'script'">
        <path d="M11 11l6 5m5-8 6 5m4-7 6 5M12 19l-4 4m14-4-4 4m14-4-4 4m13-4-4 4" stroke="white" stroke-width="3" stroke-linecap="butt" />
        <path d="M5 25H43V40H5Z" fill="#ae9eed" />
        <path d="M20 28v9l9-4.5Z" fill="white" />
      </g>
      <g v-else-if="icon === 'thesis'">
        <path d="M13 6v35M17 12h12m-12 5h8" stroke="white" />
        <path d="M21 28v11q9 6 19 0V28Z" fill="#465775" />
        <path d="M16 26 30 20 44 26 30 32Z" fill="#354461" />
        <path d="M30 26 42 28V36" stroke="#ffcb54" />
      </g>
      <g v-else-if="icon === 'eggs'">
        <circle cx="24" cy="24" r="11" fill="#ffbf36" />
        <path d="M18 21q2-4 6-4" stroke="white" stroke-width="3" />
        <path d="M21 25q3 3 6 0" />
      </g>
      <g v-else>
        <path d="M6 14H42V23H6Z" fill="#ff958a" />
        <path d="M20 14h8v27h-8ZM24 14C10-4 4 14 16 14ZM24 14C38-4 44 14 32 14Z" fill="#ffdb73" />
      </g>
    </template>
  </svg>
</template>

<style scoped>
.sticker {
  overflow: visible;
  stroke-width: 1.75;
}
</style>
