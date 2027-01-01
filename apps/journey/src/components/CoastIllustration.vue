<script setup lang="ts">
withDefaults(defineProps<{ sunrise?: number }>(), { sunrise: 1 })
</script>

<template>
  <!-- Shared print artwork, anchored at the bottom right of its SVG. -->
  <g stroke="none">
    <circle cx="-90" :cy="-24 - 39 * sunrise" r="26" fill="#ffc276" />
    <path d="M-217 -23L-165 -40 -146 -34 -117 -50 -77 -33 0 -68V0H-217Z" fill="#c6e0ec" />
    <path d="M-536 -16Q-421 -9 -284 -18T0 -34V0H-536Z" fill="#86c3df" />
    <path d="M-536 -7L-335 -3 -112 -22 -162 -10 0 -25V0H-536Z" fill="#4696c4" />
    <path class="glints" d="M-166 -29h53m-32 7h27m-197 13h79" stroke="#fffcf3" stroke-width="2" />
    <path d="M-117 -9L-80 -21 -65 -43 -40 -49 -27 -65 0 -73V0H-151Z" fill="#205584" />
    <path d="M-57 -45L-52 -91H-43L-37 -48Z" fill="#fff" stroke="#205584" stroke-width="2" />
    <path d="M-55 -63l15 -7 -1 -10 -13 6Z" fill="#dd5542" />
    <path d="M-57 -90h19v-4h-19ZM-57 -105h19l-9 -7Z" fill="#12345b" />
    <path d="M-53 -104h11v10h-11Z" fill="#ffcd70" stroke="#12345b" stroke-width="2" />
    <path class="gulls" d="M-127 -92l7 2 6 -5M-103 -104l5 2 5 -4" fill="none" stroke="#12345b" stroke-width="1.6" />
  </g>
</template>
