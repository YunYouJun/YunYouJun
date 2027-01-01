<script setup lang="ts">
import type { Journey } from '../game/journey'
import { computed, shallowRef } from 'vue'
import ghArctic from '../art/gh-arctic.webp'
import ghPullShark from '../art/gh-pull-shark.webp'
import ghStarstruck from '../art/gh-starstruck.webp'
import { bagSummary } from '../game/backpack'
import TravelHeader from './TravelHeader.vue'

const props = defineProps<{ game: Journey }>()
defineEmits<{ close: [], visit: [x: number], toggleGradCap: [], togglePuppy: [], toggleCloudForm: [] }>()

const badgeIcons = {
  arctic: ghArctic,
  pullShark: ghPullShark,
  starstruck: ghStarstruck,
} as const

// Each opening mounts a fresh snapshot of the paused journey.
const bag = bagSummary(props.game)
const selected = shallowRef<typeof bag.items[number]>(bag.items.findLast(item => item.unlocked)!)
const selectedBadge = shallowRef<typeof bag.achievements[number] | null>(null)
const activeCard = computed(() => {
  if (selectedBadge.value) {
    return {
      eyebrow: selectedBadge.value.tier,
      title: selectedBadge.value.title,
      note: selectedBadge.value.text,
      x: selectedBadge.value.x,
      href: selectedBadge.value.href,
      hrefLabel: selectedBadge.value.hrefLabel,
    }
  }
  return {
    eyebrow: selected.value.year,
    title: selected.value.title,
    note: selected.value.note,
    x: selected.value.x,
    href: undefined,
    hrefLabel: undefined,
  }
})
const drawings = {
  windmill: ['#5ebcad', 'M16 16 12 3l12 4-8 9 13-4-4 12-9-8 4 13-12-4 8-9-13 4L7 8Z', 'M16 17 7 31M16 14a2 2 0 1 0 .1 0'],
  cassette: ['#ed9f75', 'M3 6h26v20H3Z', 'M9 11h14a3 3 0 0 1 0 6H9a3 3 0 0 1 0-6ZM10 14h.2M22 14h.2M7 26l2-5h14l2 5'],
  memo: ['#f4cb63', 'M6 5h21v16l-7 7H6Z', 'M20 28v-7h7M10 12h13m-13 5h7M13 7V4a2 2 0 0 1 4 0v5'],
  hamster: ['#edaf76', 'M6 13C0 6 9 2 12 8q4-2 8 0c3-6 12-2 6 5 10 19-30 19-20 0Z', 'M10 15v1m12-1v1M14 18h4l-2 2ZM5 19H2m25 0h3m-14 1q-2 4-4 1m4-1q2 4 4 1'],
  plane: ['#72bbee', 'M2 15 30 3 21 29 14 20 9 25v-7Z', 'M9 18 30 3 14 20'],
  joystick: ['#ed8c78', 'M3 20h26v8H3ZM15 3a5 5 0 1 0 .1 0Z', 'M15 13v7M7 24h4m11-7h3'],
  offer: ['#e99580', 'M3 8h26v18H3Z', 'M3 8l13 11L29 8M3 26l9-10m8 0 9 10M16 15a3 3 0 1 0 .1 0'],
  remote: ['#86c9de', 'M8 3h16v26H8Z', 'M11 7h10v7H11ZM12 19h2m5-1v2m-1-1h2m-8 5h8'],
  script: ['#a59adf', 'M3 10h26v17H3ZM3 10l-1-5 25-3 1 5Z', 'M13 14v9l8-4.5ZM8 5l3 4m6-5 3 4'],
  thesis: ['#80b9da', 'M6 3h14l6 6v20H6Z', 'M20 3v7h6M10 14h12m-12 4h8m-8 4h6m3 3 2 1 7-8'],
  eggs: ['#ffbb4f', 'M4 16C6 4 22 2 25 11c12 13-9 20-15 14q-9-2-6-9Z', 'M16 13c-4-6-12 0 0 8 12-8 4-14 0-8Z'],
  gift: ['#ee8272', 'M5 11h22v17H5ZM3 7h26v6H3Z', 'M16 7c-13 0-6-11 0 0 6-11 13 0 0 0ZM16 13v15'],
} as const
</script>

<template>
  <section class="canvas">
    <TravelHeader title-id="bag-title" title="云游君的背包" subtitle="CARRY-ON" close-label="关闭背包" @close="$emit('close')" />
    <div class="zipper" aria-hidden="true" />
    <div class="contents">
      <div class="counts">
        <span>物品 {{ bag.unlockedCount }} / {{ bag.totalCount }}</span>
        <span>成就 {{ bag.starsCount }} / {{ bag.starsTotal }}</span>
        <span>旷野 {{ bag.landmarksCount }} / {{ bag.landmarksTotal }}</span>
        <span v-if="bag.seaFound" class="sea">跳海彩蛋</span>
      </div>
      <div class="grid">
        <button
          v-for="item in bag.items" :key="item.id" type="button" class="tag"
          :disabled="!item.unlocked" :aria-pressed="!selectedBadge && item === selected"
          :title="item.unlocked ? item.title : '继续向右走解锁'"
          :aria-label="item.unlocked ? item.title : `${item.year}，继续向右走解锁`"
          @click="selectedBadge = null; selected = item"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path :d="drawings[item.icon][1]" :fill="item.unlocked ? drawings[item.icon][0] : 'none'" />
            <path v-if="item.unlocked" :d="drawings[item.icon][2]" />
          </svg>
          <span v-if="item.unlocked">{{ item.title }}</span>
          <span v-else class="locked">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 7h10v7H3ZM5 7V5a3 3 0 0 1 6 0v2" /></svg>
            {{ item.year }}
          </span>
        </button>
      </div>
      <div class="gh-strip" role="group" aria-label="GitHub 成就">
        <span class="gh-label">GitHub 成就</span>
        <button
          v-for="badge in bag.achievements" :key="badge.id" type="button" class="gh-chip"
          :class="{ unlocked: badge.unlocked }"
          :disabled="!badge.unlocked"
          :aria-pressed="selectedBadge?.id === badge.id"
          :title="badge.unlocked ? `${badge.title}：${badge.text}` : `${badge.short} · 继续探索解锁`"
          @click="selectedBadge = badge"
        >
          <img :src="badgeIcons[badge.id]" :alt="badge.short">
          <span>{{ badge.short }}</span>
        </button>
      </div>
      <small v-if="bag.unlockedCount < bag.totalCount">继续向右走解锁</small>
    </div>
    <article aria-live="polite">
      <div class="preview" aria-hidden="true">
        <img v-if="selectedBadge" :src="badgeIcons[selectedBadge.id]" alt="">
        <svg v-else viewBox="0 0 32 32">
          <path :d="drawings[selected.icon][1]" :fill="drawings[selected.icon][0]" />
          <path :d="drawings[selected.icon][2]" />
        </svg>
      </div>
      <div class="description">
        <em>{{ activeCard.eyebrow }}</em>
        <h3>{{ activeCard.title }}</h3>
        <p>{{ activeCard.note }}</p>
        <a
          v-if="activeCard.href" :href="activeCard.href" target="_blank" rel="noopener noreferrer"
          class="gh-link"
        >
          {{ activeCard.hrefLabel }}
        </a>
      </div>
      <div class="bag-actions">
        <button
          v-if="props.game.gradCapUnlocked"
          type="button"
          class="cap-toggle"
          :aria-pressed="props.game.wearingGradCap"
          @click="$emit('toggleGradCap')"
        >
          {{ props.game.wearingGradCap ? '摘下硕士帽' : '戴上硕士帽' }}
        </button>
        <button
          v-if="props.game.puppyAdopted"
          type="button"
          class="cap-toggle"
          :aria-pressed="props.game.puppyFollowing"
          @click="$emit('togglePuppy')"
        >
          {{ props.game.puppyFollowing ? '普通小狗：跟随中' : '唤出普通小狗' }}
        </button>
        <button
          v-if="props.game.cloudObtained"
          type="button"
          class="cap-toggle"
          :aria-pressed="props.game.form === 'cloud'"
          @click="$emit('toggleCloudForm')"
        >
          {{ props.game.form === 'cloud' ? '云朵吉祥物：变身中' : '变身云朵吉祥物' }}
        </button>
        <button type="button" @click="$emit('visit', activeCard.x)">
          去这一站 →
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.canvas {
  --gap: clamp(14px, 2.6vmin, 24px);
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(268px, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr);
  max-height: min(92dvh, 100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  color: var(--flight-ink);
  --weave:
    repeating-linear-gradient(10deg, #ffffff38 0 1px, transparent 1px 3px),
    repeating-linear-gradient(100deg, #4a68791c 0 1px, transparent 1px 3px);
  background: var(--weave), #d2e1e5;
  font-size: clamp(14px, 1.65vmin, 16px);
}

.canvas > header {
  grid-column: 1 / -1;
  box-shadow: inset 0 -4px 8px #062d4959;
}

.canvas > header::after {
  content: '';
  position: absolute;
  inset: auto 0 5px;
  border-bottom: 1px dashed #ffffff85;
}

.zipper {
  position: relative;
  grid-column: 1 / -1;
  z-index: 1;
  height: 10px;
  background:
    repeating-linear-gradient(90deg, #d9e5eb 0 3px, transparent 3px 6px) 0 1px / 100% 3px no-repeat,
    repeating-linear-gradient(90deg, #9cb7c5 0 3px, transparent 3px 6px) 3px 4px / 100% 3px no-repeat,
    #17384b;
  border-block: 1px solid #183849;
  box-shadow: 0 3px 5px #122f4538;
  pointer-events: none;
}

.zipper::before,
.zipper::after {
  content: '';
  position: absolute;
  right: 9%;
  top: -4px;
  width: 24px;
  height: 14px;
  border-radius: 5px;
  background: linear-gradient(#f1f7f7, #7d99a8 52%, #436579);
  border: 1px solid #163850;
  box-shadow: 1px 2px 3px #15324366;
}

.zipper::after {
  right: calc(9% + 6px);
  top: 3px;
  width: 10px;
  height: 23px;
  transform: rotate(25deg);
  transform-origin: top;
  border-color: #95501f;
  background: linear-gradient(#5e7788 0 20%, #ffc277 20% 80%, #d68342 80%);
}

.contents {
  box-shadow: inset 0 0 12px #274d6324;
}

.contents,
article {
  padding: var(--gap);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.counts,
.locked,
.gh-strip,
.gh-chip,
.bag-actions {
  display: flex;
  align-items: center;
  gap: 0.5em;
  flex-wrap: wrap;
}

.counts {
  margin-bottom: 1em;
  gap: 0.5em 1.2em;
  font-size: 0.96em;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.counts span + span {
  padding-left: 1.2em;
  border-left: 1px solid #8da8b5;
}

.sea {
  color: #ab422e;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.65em;
}

.tag {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.45em;
  min-height: clamp(82px, 12.6dvh, 118px);
  padding: 0.48em 0.35em;
  border-radius: 10px;
  border: 1px solid #b5c7cd;
  background: var(--flight-paper);
  box-shadow:
    0 2px 0 #a2b9c2,
    0 4px 6px #17384b1c;
  font-size: 0.94em;
  font-weight: 600;
  text-wrap: balance;
}

.tag > svg {
  width: clamp(30px, 5dvh, 46px);
  stroke-width: 1.5;
}

.tag:disabled,
.gh-chip:disabled {
  cursor: default;
  color: #586e82;
  background: #f1f7fa5c;
  border: 1px dashed #809baa;
  box-shadow: inset 0 2px 5px #2641581a;
}

.tag:disabled > svg {
  color: #96abbd;
  stroke-width: 1.35;
}

.locked {
  font:
    500 0.9em ui-monospace,
    Menlo,
    monospace;
  gap: 0.3em;
}

.locked svg {
  width: 1em;
}

.tag:enabled:hover,
.gh-chip:enabled:hover {
  border-color: var(--flight-blue);
}

.tag[aria-pressed='true'],
.gh-chip[aria-pressed='true'] {
  color: var(--flight-blue);
  border-color: currentColor;
  background: #eafaff;
  box-shadow:
    inset 0 0 0 1px currentColor,
    0 2px 0 #0b5373;
}

.tag[aria-pressed='true']::after {
  content: '';
  position: absolute;
  top: 9px;
  right: 9px;
  width: 7px;
  height: 7px;
  background: currentColor;
  border-radius: 50%;
}

.gh-strip {
  margin-top: 1em;
  padding-top: 1em;
  border-top: 1px dashed #7898a7;
  font-size: 0.87em;
  font-weight: 650;
}

.gh-chip {
  flex-wrap: nowrap;
  padding: 0.3em 0.65em 0.3em 0.35em;
  background: white;
  border: 1px solid #cddbe5;
  border-radius: 24px;
}

.gh-chip img {
  width: 26px;
  height: 26px;
}

.gh-chip:disabled img {
  filter: grayscale(1);
  opacity: 0.6;
}

small {
  display: block;
  color: #526d88;
  margin-top: 0.8em;
}

article {
  display: flex;
  flex-direction: column;
  gap: 1em;
  position: relative;
  background: repeating-linear-gradient(transparent 0 26px, #56799512 26px 27px), var(--flight-paper);
  border-left: 1px dashed #91aabc;
  box-shadow: -3px 0 8px #17384b15;
}

.preview {
  display: grid;
  place-items: center;
  flex: none;
  width: clamp(78px, 15vh, 148px);
  aspect-ratio: 1;
  padding: 6%;
  margin: auto;
  border-radius: 50%;
  border: 2px dashed #fffaf0;
  background: #a8d7e2;
  box-shadow:
    0 0 0 4px #7ebacb,
    1px 4px 8px #243c5252,
    inset 0 0 12px #09698f38;
}

.preview svg {
  stroke-width: 1.15;
  transform: rotate(-9deg);
}

em {
  font:
    700 0.89em ui-monospace,
    Menlo,
    monospace;
  letter-spacing: 0.08em;
  color: var(--flight-blue);
}

h3 {
  margin: 0.28em 0;
  font-size: 1.35em;
}

p {
  color: #39546e;
  line-height: 1.7;
}

.gh-link {
  display: inline-block;
  margin-top: 0.5em;
  font-size: 0.92em;
  color: var(--flight-blue);
}

.bag-actions {
  margin-top: auto;
}

article button {
  flex: auto;
  padding: 0.64em;
  border-radius: 8px;
  background: var(--flight-blue);
  color: white;
  font-weight: 600;
}

article button:hover {
  background: var(--flight-ink);
}

article .cap-toggle {
  background: white;
  color: var(--flight-ink);
  border: 1px solid #b4c9dc;
  font-size: 0.9em;
}

article .cap-toggle:hover,
article .cap-toggle[aria-pressed='true'] {
  background: #d3e7fb;
  border-color: var(--flight-blue);
}

.contents button:focus-visible,
article :focus-visible {
  outline: 2px solid var(--flight-blue);
  outline-offset: 2px;
}

@media (max-width: 760px) {
  .canvas {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }

  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .counts {
    font-size: 12px;
    gap: 0.6em;
  }

  .counts span + span {
    padding-left: 0.6em;
  }

  .tag {
    font-size: 12px;
    min-height: 74px;
  }

  .gh-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    font-size: clamp(11px, 3vw, 13px);
    text-align: left;
  }

  .gh-label {
    grid-column: 1 / -1;
  }

  .gh-chip {
    flex-direction: column;
    border-radius: 9px;
    padding: 0.45em 0;
    gap: 0.25em;
  }

  article {
    border: 0;
    border-top: 1px dashed #91aabc;
    max-height: 38dvh;
    gap: 0.62em;
  }

  .preview {
    display: none;
  }

  h3 {
    display: inline;
    margin-left: 0.4em;
    font-size: 1.15em;
  }

  p {
    margin-top: 0.22em;
    line-height: 1.5;
  }
}

@media (max-height: 500px) {
  .canvas {
    --gap: 10px;
    font-size: 12px;
  }

  .preview {
    display: none;
  }

  .tag {
    min-height: 60px;
    font-size: 12px;
  }
}

@media (min-width: 600px) and (max-width: 760px) and (max-height: 500px) {
  .canvas {
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr);
  }

  article {
    max-height: none;
    border: 0;
    border-left: 1px dashed #91aabc;
  }
}
</style>
