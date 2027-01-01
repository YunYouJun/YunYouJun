<script setup lang="ts">
import type { JourneyTicketData } from '../game/ticket'
import { computed, onUnmounted, ref } from 'vue'
import adv from '../art/adv.svg'
import cloud from '../art/cloud.svg'
import cook from '../art/cook.svg'
import element from '../art/element.svg'
import together from '../art/together.webp'
import valaxy from '../art/valaxy.png'
import { cities, cityMemories, essay, essayUrl, storyTitle, storyUrl, yearbook, yearbookMoments } from '../game/level'
import CoastIllustration from './CoastIllustration.vue'
import UnfinishedSeal from './UnfinishedSeal.vue'

defineProps<{ ticket: JourneyTicketData, reduced: boolean }>()
defineEmits<{ close: [], visit: [x: number], openTicket: [] }>()
const marks = { adv, element, valaxy, cook, cloud }
const offline = window.location.protocol === 'file:'

const narrow = matchMedia('(max-width: 800px)')
const compact = ref(narrow.matches)
const page = ref(0)
const stride = computed(() => compact.value ? 1 : 2)
const first = computed(() => page.value - page.value % stride.value)
function resize() {
  compact.value = narrow.matches
}
function handleKeys(event: KeyboardEvent) {
  if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.repeat)
    return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    turn(event.key === 'ArrowLeft' ? -1 : 1)
  }
}

narrow.addEventListener('change', resize)
window.addEventListener('keydown', handleKeys)
onUnmounted(() => {
  narrow.removeEventListener('change', resize)
  window.removeEventListener('keydown', handleKeys)
})

function turn(direction: number) {
  const next = first.value + direction * stride.value
  if (next >= 0 && next < 4)
    page.value = next
}

function visible(index: number) {
  return index >= first.value && index < first.value + stride.value
}

let start: { x: number, y: number } | undefined
function touchStart(event: TouchEvent) {
  const touch = event.touches[0]
  start = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : undefined
}
function touchEnd(event: TouchEvent) {
  if (!start)
    return
  const dx = event.changedTouches[0].clientX - start.x
  const dy = event.changedTouches[0].clientY - start.y
  start = undefined
  if (Math.abs(dx) > Math.max(52, 1.6 * Math.abs(dy)))
    turn(dx < 0 ? 1 : -1)
}
</script>

<template>
  <div
    class="notebook" :class="{ reduced }"
  >
    <header>
      <h2 id="journal-title">
        2026 年终手记
      </h2>
      <span>TRAVEL JOURNAL</span>
      <button type="button" autofocus aria-label="合上手记" @click="$emit('close')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6" /></svg>
      </button>
    </header>
    <article class="journal" :class="{ flipped: first >= 2 }" @touchstart.passive="touchStart" @touchend.passive="touchEnd" @touchcancel="start = undefined">
      <section class="cover" :inert="!visible(0)" :class="{ past: first > 0 }">
        <figure>
          <img :src="together" alt="云游君、小云和普通小狗站在开满野花的山坡上，一起挥手">
          <figcaption>
            云游君、小云和普通小狗。还有一位同行的，正在看这张照片。
          </figcaption>
        </figure>
        <p class="note">
          八年前，我想做个游戏，让纸飞机飞进宇宙。<br>
          绕了一大圈，今年我把自己写进了游戏里。<br>
          <span class="reading">
            <a :href="storyUrl" target="_blank" rel="noopener noreferrer">《{{ storyTitle }}》</a>
            <a :href="essayUrl" target="_blank" rel="noopener noreferrer">《{{ essay }}》</a>
          </span>
          感谢此间登场的变量与关键人物，你们。
        </p>
        <a class="save" :href="together" download="云游记-2026.webp">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16v4h14v-4M12 3v12m-5-5 5 5 5-5" /></svg>
          保存合影
        </a>
      </section>
      <section class="entries" :inert="!visible(1)" :class="{ past: first > 1 }">
        <h3>这一年，记得的几件事</h3>
        <ol>
          <li v-for="moment in yearbookMoments" :key="moment.title">
            <div class="row">
              <span class="month">{{ moment.month }} 月</span>
              <strong class="moment-title">{{ moment.title }}</strong>
              <button type="button" :aria-label="`走到 ${moment.title} 这一站`" @click="$emit('visit', moment.x)">
                去这一站 <span>→</span>
              </button>
            </div>
            <p>{{ moment.text }}</p>
          </li>
        </ol>
        <details class="project-archive">
          <summary>今年还折腾了些什么（项目记录）</summary>
          <ol>
            <li v-for="entry in yearbook" :key="entry.name">
              <div class="row">
                <span class="month">{{ entry.month }} 月</span>
                <a :href="entry.href" target="_blank" rel="noopener noreferrer">
                  <img :src="marks[entry.mark]" alt="">
                  {{ entry.name }}
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 12 8-8M5 4h7v7" /></svg>
                </a>
                <button type="button" :aria-label="`走到 ${entry.name} 这一站`" @click="$emit('visit', entry.x)">
                  去这一站 <span>→</span>
                </button>
              </div>
              <p>{{ entry.text }}</p>
            </li>
          </ol>
        </details>
        <p class="page-end">
          云游记  /  2026.12
        </p>
      </section>
      <section class="route" :inert="!visible(2)" :class="{ past: first > 2 }">
        <h3>一路住过的地方</h3>
        <ol>
          <li v-for="city in cities" :key="city.id">
            <button type="button" :aria-label="`前往${city.name}`" @click="$emit('visit', city.x)">
              <div class="city-line">
                <strong>{{ city.name }}</strong>
                <span>{{ city.years }}</span> →
              </div>
              <p class="city-note">
                {{ cityMemories[city.id] }}
              </p>
            </button>
          </li>
        </ol>
        <p class="page-end">
          {{ ticket.routeFrom }} ✈ {{ ticket.routeTo }}
        </p>
      </section>
      <section class="postscript" :inert="!visible(3)">
        <h3>留给同行的你</h3>
        <p class="address">
          致「{{ ticket.personaTitle }}」
        </p>
        <p>{{ ticket.personaNote }}</p>
        <p class="gratitude">
          {{ ticket.timeGratitude }}
        </p>
        <button type="button" class="open-ticket-btn" @click="$emit('openTicket')">
          查看我的纪念登机牌 →
        </button>
        <svg class="coast" viewBox="0 0 536 116" aria-hidden="true">
          <CoastIllustration transform="translate(536 116)" />
        </svg>
        <div class="colophon">
          <div class="colophon-main">
            <p class="colophon-signature">
              以前我在签名里写过：「希望能创作出可以成为他人回忆的事物。」<br>
              也不知道算不算实现了。先把今天记下来吧——今天，有个人来过。
            </p>
            <p class="colophon-motto">
              向右，然后向前
            </p>
            <p v-if="offline" class="colophon-offline">
              这一年，已另存为。
            </p>
            <small>小云设计 云游君 · Q5 3D 改编 · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a></small>
          </div>
          <UnfinishedSeal variant="paper" size="sm" />
        </div>
      </section>
      <div v-if="!compact" class="rings" aria-hidden="true">
        <i v-for="i in 8" :key="i" />
      </div>
    </article>
    <footer>
      <button type="button" :aria-disabled="first === 0" @click="turn(-1)">
        ← 上一页
      </button>
      <span aria-live="polite">{{ first + 1 }}<template v-if="!compact">–{{ first + 2 }}</template> / 4</span>
      <button type="button" :aria-disabled="first + stride === 4" @click="turn(1)">
        下一页 →
      </button>
    </footer>
  </div>
</template>

<style scoped>
.notebook {
  padding: 0 11px;
  background:
    repeating-linear-gradient(42deg, #ffffff08 0 1px, transparent 1px 3px), linear-gradient(110deg, #116883, #0b405c);
  border-radius: inherit;
  outline: 1px dashed #c0e1e380;
  outline-offset: -5px;
  color: var(--flight-paper);
  user-select: text;
}

header,
footer {
  display: flex;
  align-items: center;
  padding: 0 10px;
  gap: 15px;
  height: 48px;
}

header span,
footer span,
.page-end {
  font:
    600 12px ui-monospace,
    Menlo,
    monospace;
  letter-spacing: 0.12em;
  color: #ffe3ac;
}

header button {
  margin-left: auto;
  padding: 7px;
  width: 36px;
}

h2 {
  font-size: 18px;
  letter-spacing: 0.08em;
}

footer {
  justify-content: space-between;
}

footer button {
  min-height: 40px;
  font-size: 14px;
  font-weight: 650;
}

footer button[aria-disabled='true'] {
  opacity: 0.56;
  cursor: default;
}

footer button[aria-disabled='false']:hover {
  color: #ffce82;
}

footer button:focus-visible,
header button:focus-visible {
  outline-offset: 0;
  outline-width: 1px;
  border-radius: 5px;
}

.journal {
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  height: min(93dvh - 96px, 63vw, 700px);
  position: relative;
  perspective: 5600px;
  isolation: isolate;
  background: #cbbda3;
  border-radius: 8px;
  box-shadow:
    0 2px #d5c8aa,
    0 4px #968670,
    0 6px 10px #062d47a6;
  font-size: clamp(14px, 1.7vmin, 17px);
  line-height: 1.6;
  color: var(--flight-ink);
  text-align: left;
}

section {
  grid-area: 1 / 1;
  min-height: 0;
  overflow: auto;
  padding: clamp(18px, 3vmin, 32px) clamp(26px, 3vw, 40px);
  background: linear-gradient(270deg, #a5825126, transparent 8%), var(--flight-paper);
  border-radius: 8px 2px 2px 8px;
  backface-visibility: hidden;
  transform-origin: right;
  transition: transform 650ms cubic-bezier(0.4, 0, 0.2, 1);
}

.entries,
.postscript {
  grid-column: 2;
  background: linear-gradient(90deg, #a5825126, transparent 8%), var(--flight-paper);
  border-radius: 2px 8px 8px 2px;
  transform-origin: left;
}

.entries,
.route {
  z-index: 1;
}
.route {
  transform: rotateY(180deg);
}
.flipped .route {
  transform: rotateY(0);
}
.flipped .entries {
  transform: rotateY(-180deg);
}

.rings {
  position: absolute;
  z-index: 5;
  inset: 7% auto 7% 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.rings i {
  width: 30px;
  height: 8px;
  border-radius: 6px;
  background: linear-gradient(#755637, #fff0b7 32%, #d6a363 62%, #644525);
  box-shadow: 0 2px 2px #5d46298c;
}

.rings i::before,
.rings i::after {
  content: '';
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: -1px;
  background: #694f36;
  z-index: -1;
}

.rings i::after {
  right: 0;
}

.route ol {
  border-left: 2px dashed #a2b8bc;
  margin: 1.4em 0 1em 9px;
  padding-left: 18px;
}

.route li {
  position: relative;
}

.route li::before {
  content: '';
  position: absolute;
  top: calc(50% - 6px);
  left: -25px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f3b36e;
  border: 2px solid var(--flight-blue);
}

.route button {
  width: 100%;
  min-height: 44px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.15em;
  color: var(--flight-blue);
  text-align: left;
}

.city-line {
  display: flex;
  align-items: center;
  gap: 1em;
}

.city-note {
  margin: 0;
  font-size: 0.9em;
  color: #4d677e;
}

.route strong {
  font-size: 1.15em;
}
.route span {
  margin-left: auto;
}
.route button:hover {
  text-decoration: underline;
}
.moment-title {
  font-size: 1.06em;
  font-weight: 700;
}
.project-archive {
  margin-top: 0.8em;
  padding-top: 0.55em;
  border-top: 1px dashed #a2b8bc;
}
.project-archive summary {
  cursor: pointer;
  font-size: 0.92em;
  font-weight: 600;
  color: var(--flight-blue);
  padding-block: 0.25em;
}
.gratitude {
  margin-top: 0.5em;
  color: #3f5b75;
}
.open-ticket-btn {
  margin-top: 0.9em;
  padding: 0.5em 1em;
  border-radius: 8px;
  background: var(--flight-blue);
  color: white;
  font-size: 0.94em;
  font-weight: 600;
}
.open-ticket-btn:hover {
  background: var(--flight-ink);
}
.page-end {
  text-align: right;
  color: #637a83;
}
.postscript > p {
  font: 1.2em/1.9 var(--hand);
}
.postscript .address {
  margin: 1.6em 0 0.5em;
  color: var(--flight-blue);
}
.coast {
  margin-block: 2em;
}

.cover {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: safe center;
  gap: 1.45em;
  background:
    linear-gradient(270deg, #12345b0c, transparent 6%),
    repeating-linear-gradient(transparent 0 27px, #1357aa10 27px 28px), #edf4f6;
  border-right: 1px solid #ac977557;
}

figure {
  position: relative;
  align-self: center;
  width: 96%;
  margin: 0.55em 0 0;
  padding: 0.6em;
  transform: rotate(-2deg);
  background: white;
  box-shadow: 0 4px 14px #12345b24;
}

figure::before {
  content: '';
  position: absolute;
  left: 36%;
  top: -0.6em;
  width: 28%;
  height: 1.45em;
  background: repeating-linear-gradient(65deg, #ffd282bf 0 7px, #ffe3a9bf 7px 11px);
  transform: rotate(4deg);
}

figcaption {
  text-align: center;
  margin-top: 0.55em;
  color: #345c7b;
  font: 1em/1.4 var(--hand);
  text-wrap: balance;
}

.note {
  font: 1.12em/1.78 var(--hand);
  text-wrap: pretty;
}

a {
  text-decoration: none;
  color: inherit;
}

.reading {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.5em;
}

.note a,
small a {
  color: var(--flight-blue);
}

a:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.save,
.row,
.row a,
.colophon {
  display: flex;
  align-items: center;
  gap: 0.5em;
}

.save {
  background: var(--flight-blue);
  color: white;
  font-weight: 600;
  padding: 0.55em 1.16em;
  border-radius: 8px;
}

.save:hover {
  background: var(--flight-ink);
  text-decoration: none;
}

.save svg {
  width: 1.2em;
}

h3 {
  margin: 0;
  font: 700 1.7em/1.35 var(--hand);
  letter-spacing: 0.04em;
}

ol {
  list-style: none;
  padding: 0;
  margin: 0.55em 0;
}

li {
  padding-block: 0.68em;
}

li + li {
  border-top: 1px dashed #bdccd6;
}

li p {
  margin-top: 0.22em;
  color: #3f5b75;
  text-wrap: pretty;
}

.month {
  flex: none;
  font:
    700 0.92em ui-monospace,
    Menlo,
    monospace;
  color: var(--flight-blue);
  margin-right: 0.38em;
}

.row img {
  width: 1.35em;
  aspect-ratio: 1;
  object-fit: contain;
}

.row a {
  font-size: 1.1em;
  font-weight: 700;
  line-height: 1.25;
}

.row svg {
  flex: none;
  width: 0.78em;
  color: #5181a9;
}

.row button {
  margin-left: auto;
  padding: 0.48em 0.76em;
  background: #e5eff0;
  color: var(--flight-blue);
  border-radius: 7px;
  font-size: 0.9em;
  font-weight: 600;
  min-height: 34px;
  white-space: nowrap;
}

.row button:hover {
  background: var(--flight-blue);
  color: white;
}

.journal :focus-visible {
  outline: 2px solid var(--flight-blue);
  outline-offset: 2px;
}

.colophon {
  justify-content: space-between;
  padding-top: 0.85em;
  border-top: 1px dashed #9db5c8;
  color: #526d88;
}

.colophon-signature {
  font: 1.08em/1.7 var(--hand);
  color: var(--flight-blue);
}

.colophon-motto,
.colophon-offline {
  font-size: 0.89em;
}

small {
  font-size: max(11px, 0.76em);
}

small a {
  white-space: nowrap;
}

@media (max-height: 710px) {
  section {
    padding: 16px 29px;
  }

  li {
    padding-block: 0.45em;
  }

  .cover {
    gap: 1em;
  }

  figure {
    width: min(96%, 54dvh);
  }
}

@media (max-width: 800px) {
  .notebook {
    padding: 0 8px;
  }
  header span {
    display: none;
  }
  .journal {
    display: grid;
    grid-template-columns: 1fr;
    height: min(93dvh - 96px, 680px);
    overflow: hidden;
  }

  .journal section {
    grid-area: 1 / 1;
    transform-origin: left;
    border-radius: 6px;
    transform: rotateY(0);
  }

  .cover {
    z-index: 4;
  }
  .entries {
    z-index: 3;
  }
  .route {
    z-index: 2;
  }
  .journal .past {
    transform: rotateY(-105deg);
  }

  section {
    padding: 20px 16px;
  }

  .cover {
    border: none;
    border-bottom: 1px dashed #9db5c8;
    gap: 1em;
  }

  figure {
    width: min(96%, 420px);
  }

  .note {
    font-size: 1.06em;
    text-wrap: balance;
  }

  .row,
  .row a {
    gap: 0.35em;
    font-size: 1em;
  }

  .row button {
    min-height: 38px;
  }
}

@media (max-width: 375px) {
  .row svg,
  .row button span {
    display: none;
  }

  .month {
    margin-right: 0;
  }
}
.reduced section {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  section {
    transition: none;
  }
}
</style>
