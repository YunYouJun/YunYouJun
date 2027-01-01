<script setup lang="ts">
import type { JourneyTicketData } from '../game/ticket'
import { computed } from 'vue'

const props = defineProps<{ ticket: JourneyTicketData, compact: boolean }>()

// Keep paint and typography inline so the standalone SVG prints like the dialog.
const main = computed(() => props.compact ? 360 : 536)
const width = computed(() => props.compact ? 360 : 800)
const pad = computed(() => props.compact ? 18 : 28)
const stats = computed(() => [
  ['漫游时长', props.ticket.durationText],
  ['GitHub 成就', props.ticket.stats.stars],
  ['路边彩蛋', `${props.ticket.stats.eggs} 个`],
  ['旷野风景', props.ticket.stats.landmarks],
  ['愿望纸飞机', `${props.ticket.stats.wishes} 架`],
])
const wish = computed(() => {
  if (!props.ticket.latestWish)
    return []
  const chars = [...`愿望「${props.ticket.latestWish}」`]
  const limit = props.compact ? 21 : 26
  return [chars.slice(0, limit).join(''), chars.slice(limit).join('')].filter(Boolean)
})
const rows = computed(() => props.ticket.highlights.length + wish.value.length)
const tear = computed(() => 300 + Math.max(props.compact ? 1 : 4, rows.value) * 22)
const height = computed(() => tear.value + (props.compact ? 208 : 0))
const mono = 'Menlo, Consolas, monospace'
const blue = '#1357aa'
const ink = '#12345b'
const muted = '#526d88'
// Alternating ink and paper widths for the decorative stub barcode.
const bars = '211231121411223111421112131241131321114211221132111321232112114113222111431212113'
let cursor = 0
const barcode = Array.from(bars, (digit, index) => {
  const start = cursor
  cursor += Number(digit)
  return index % 2 ? '' : `M${start} 0h${digit}v30h-${digit}Z`
}).join('')
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`"
    style="width:100%;height:auto;display:block;stroke:none;letter-spacing:normal;stroke-linecap:round;stroke-linejoin:round"
    :style="{ fill: ink, fontFamily: 'Arial, PingFang SC, Microsoft YaHei, sans-serif' }" font-size="14" font-weight="500"
  >
    <title>云游记 · 旅途纪念登机牌</title>
    <defs>
      <clipPath id="pass-cut">
        <path
          clip-rule="evenodd"
          :d="`M14 0H${width - 14}q14 0 14 14V${height - 14}q0 14 -14 14H14q-14 0 -14 -14V14Q0 0 14 0Z${
            compact
              ? `M0 ${tear - 10}a10 10 0 0 1 0 20Z M360 ${tear - 10}a10 10 0 0 0 0 20Z`
              : `M526 0a10 10 0 0 0 20 0Z M526 ${height}a10 10 0 0 1 20 0Z`}`"
        />
      </clipPath>
    </defs>
    <g clip-path="url(#pass-cut)">
      <rect width="100%" height="100%" fill="#fffcf3" />
      <rect width="100%" height="54" :fill="blue" />
      <g fill="white">
        <g :transform="`translate(${pad} 13)`">
          <path d="M0 13L32 0 22 27 13 18 27 4 9 16Z M10 19L14 22 10 26Z" />
          <text x="41" y="21" font-size="20" font-weight="800" letter-spacing="2">云游记</text>
          <text v-if="!compact" x="118" y="20" font-size="13" font-style="italic" font-weight="800" letter-spacing="2">YUN AIR</text>
        </g>
        <text :x="compact ? 307 : main - pad" y="32" text-anchor="end" font-size="13" font-weight="700" letter-spacing="1.6">BOARDING PASS</text>
        <path v-if="!compact" d="M253 54l31 -54h23l-31 54Z M282 54l31 -54h10l-31 54Z M298 54l31 -54h5l-31 54Z" opacity=".16" />
        <text v-if="!compact" x="562" y="33" font-size="16" letter-spacing="2" font-weight="700">纪念登机牌</text>
      </g>

      <g :transform="`translate(${pad} 0)`">
        <g :fill="muted" font-size="11" letter-spacing="1.3" font-weight="700">
          <text y="82">出发 FROM</text>
          <text :x="main - 2 * pad" y="82" text-anchor="end">抵达 TO</text>
        </g>
        <g :font-size="compact ? 24 : 32" font-weight="800" letter-spacing="1">
          <text y="119">{{ ticket.routeFrom }}</text>
          <text :x="main - 2 * pad" y="119" text-anchor="end">{{ ticket.routeTo }}</text>
        </g>
        <g :transform="`translate(${main / 2 - pad} 103)`">
          <g :transform="compact ? 'scale(.55 1)' : undefined">
            <path d="M-90 4Q-57 -13 -20 -13M20 -13Q57 -13 90 4" fill="none" stroke="#6595bf" stroke-width="1.5" stroke-dasharray="4 4" />
            <path d="M-90 4h.1M90 4h.1" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-width="6" :stroke="blue" />
          </g>
          <path d="M-15 -20l4 1 4 4h6l-7 -12h5L6 -15h7q8 3 0 6H6L-3 3h-5l7 -12h-6l-4 4h-4l2 -7Z" :fill="blue" />
          <text y="21" :fill="blue" text-anchor="middle" :font-family="mono" font-weight="700" font-size="12">{{ ticket.flightNo }}</text>
        </g>
        <path :d="`M0 140H${main - 2 * pad}`" stroke="#c6d4da" stroke-width="1" />
        <text y="166" :fill="blue" font-weight="700" font-size="11" letter-spacing="1.5">旅人称号 / TRAVELLER</text>
        <text y="195" font-size="22" font-weight="800">{{ ticket.personaTitle }}</text>
        <text y="218" :font-size="compact ? 12 : 14" :fill="muted">{{ ticket.personaNote }}</text>

        <g v-for="(line, i) in ticket.highlights" :key="line" :transform="`translate(0 ${246 + i * 22})`">
          <text :font-family="mono" font-size="11" :fill="blue" font-weight="700">0{{ i + 1 }}</text>
          <text x="25" :font-size="compact ? 13 : 14">{{ line }}</text>
        </g>
        <text v-for="(line, i) in wish" :key="i" :y="246 + (ticket.highlights.length + i) * 22" :fill="blue" font-size="13">{{ line }}</text>
        <text :y="tear - 36" :font-size="compact ? 11 : 12" :fill="muted">{{ ticket.motto }}</text>
      </g>

      <!-- Coastal headland, lighthouse and the traveller's postmark. -->
      <g v-if="!compact" :transform="`translate(536 ${tear})`">
        <circle cx="-90" cy="-63" r="26" fill="#ffc276" />
        <path d="M-217 -23L-165 -40 -146 -34 -117 -50 -77 -33 0 -68V0H-217Z" fill="#c6e0ec" />
        <path d="M-536 -16Q-421 -9 -284 -18T0 -34V0H-536Z" fill="#86c3df" />
        <path d="M-536 -7L-335 -3 -112 -22 -162 -10 0 -25V0H-536Z" fill="#4696c4" />
        <path d="M-166 -29h53m-32 7h27m-197 13h79" stroke="#fffcf3" stroke-width="2" />
        <path d="M-117 -9L-80 -21 -65 -43 -40 -49 -27 -65 0 -73V0H-151Z" fill="#205584" />
        <path d="M-57 -45L-52 -91H-43L-37 -48Z" fill="#fff" stroke="#205584" stroke-width="2" />
        <path d="M-55 -63l15 -7 -1 -10 -13 6Z" fill="#dd5542" />
        <path d="M-57 -90h19v-4h-19ZM-57 -105h19l-9 -7Z" :fill="ink" />
        <path d="M-53 -104h11v10h-11Z" fill="#ffcd70" :stroke="ink" stroke-width="2" />
        <path d="M-127 -92l7 2 6 -5M-103 -104l5 2 5 -4" fill="none" :stroke="ink" stroke-width="1.6" />
      </g>
      <g :transform="compact ? 'translate(310 177) rotate(-14) scale(.60)' : 'translate(450 224) rotate(-14)'" fill="#c54a36" font-weight="800" text-anchor="middle">
        <g fill="none" stroke="#c54a36">
          <circle r="43" stroke-width="2.5" />
          <circle r="39" stroke-width="1" />
          <path d="M-34 -13h68M-34 14h68" stroke-width="1.5" />
        </g>
        <text y="-20" font-size="10" letter-spacing="1">YUN AIR</text>
        <text y="8" font-size="22" letter-spacing="2">未完</text>
        <text y="28" font-size="10" :font-family="mono">{{ ticket.issuedDate }}</text>
      </g>

      <g :transform="compact ? `translate(0 ${tear})` : 'translate(536 54)'">
        <rect :width="compact ? 360 : 264" :height="compact ? 208 : tear - 54" fill="#edf4f6" />
        <path :d="compact ? 'M12 0H348' : `M0 0V${tear - 66}`" stroke="#91aabc" stroke-dasharray="5 5" stroke-width="1.5" />
        <path v-if="!compact" d="M0 -42V0" stroke="#91bfe0" stroke-dasharray="5 5" stroke-width="1.5" />
        <g :transform="compact ? 'translate(18 0)' : 'translate(26 0)'">
          <text y="29" font-size="11" letter-spacing="1.4" :fill="muted" font-weight="700">世界线 / WORLDLINE</text>
          <text y="63" font-weight="800" :font-size="compact ? 23 : 31" :font-family="mono" :fill="blue">{{ ticket.worldline }}%</text>
          <path v-if="!compact" d="M0 83H212" stroke="#c5d5de" stroke-width="1" />
          <g v-for="([label, value], i) in stats" :key="label" :transform="compact ? `translate(166 ${36 + 33 * i})` : `translate(0 ${112 + i * 31})`" :font-size="compact ? 12 : 14">
            <text :fill="muted">{{ label }}</text>
            <text :x="compact ? 158 : 212" text-anchor="end" font-weight="700" :font-family="mono">{{ value }}</text>
          </g>
          <g :transform="compact ? 'translate(0 106)' : `translate(0 ${tear - 135})`">
            <path :d="barcode" :transform="`scale(${(compact ? 140 : 212) / cursor} 1.25)`" />
            <text y="56" :font-family="mono" :font-size="compact ? 10 : 11" :letter-spacing="compact ? 1 : 3" :x="compact ? 70 : 106" text-anchor="middle">{{ ticket.flightNo }} · {{ ticket.issuedDate }}</text>
          </g>
        </g>
      </g>
    </g>
  </svg>
</template>
