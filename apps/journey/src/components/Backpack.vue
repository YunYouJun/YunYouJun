<script setup lang="ts">
import type { Journey } from '../game/journey'
import { computed, shallowRef } from 'vue'
import ghArctic from '../art/gh-arctic.webp'
import ghPullShark from '../art/gh-pull-shark.webp'
import ghStarstruck from '../art/gh-starstruck.webp'
import { bagSummary } from '../game/backpack'
import SouvenirSticker from './SouvenirSticker.vue'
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
          <SouvenirSticker :icon="item.icon" :locked="!item.unlocked" />
          <span v-if="item.unlocked" class="label">{{ item.title }}</span>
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
        <SouvenirSticker v-else :icon="selected.icon" />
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
  --bag-ink: #344659;
  --seam: #a5acb2;
  --gap: clamp(14px, 2.6vmin, 24px);
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(268px, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr);
  max-height: min(92dvh, 100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  --weave:
    repeating-linear-gradient(10deg, #ffffff38 0 1px, transparent 1px 3px),
    repeating-linear-gradient(100deg, #3e40451a 0 1px, transparent 1px 3px);
  background: var(--weave), linear-gradient(120deg, #e4e2df, #c2c4c6 76%);
  color: #2e3946;
  font-size: clamp(14px, 1.65vmin, 16px);
}

.canvas > header {
  grid-column: 1 / -1;
  background: var(--weave), linear-gradient(#dfdedb, #cccdd0);
  box-shadow: inset 0 -4px 8px #32363d35;
  color: #2a394a;
}

.canvas > header :deep(.plane) {
  color: #fff9ed;
  background: var(--bag-ink);
  width: 38px;
  padding: 6px 7px;
  border-radius: 5px;
  outline: 1px dashed #fffcf391;
  outline-offset: -3px;
  transform: rotate(-5deg);
}

.canvas > header :deep(button) {
  background: #414853;
  color: white;
  border-radius: 50%;
  width: 34px;
  padding: 7px;
  margin-right: 0;
}

.canvas > header :deep(button:hover) {
  background: var(--flight-blue);
}

.canvas > header::after {
  content: '';
  position: absolute;
  inset: auto 0 5px;
  pointer-events: none;
  border-bottom: 1px dashed #67696e88;
  box-shadow: 0 1px #ffffff96;
}

.zipper {
  position: relative;
  grid-column: 1 / -1;
  z-index: 1;
  height: 10px;
  background:
    repeating-linear-gradient(90deg, #dedbda 0 3px, transparent 3px 6px) 0 1px / 100% 3px no-repeat,
    repeating-linear-gradient(90deg, #9b9da1 0 3px, transparent 3px 6px) 3px 4px / 100% 3px no-repeat,
    #383c44;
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
  --tilt: -7deg;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: clamp(98px, 15dvh, 136px);
  padding: 5px 0;
  font-size: 0.94em;
  font-weight: 600;
  text-wrap: balance;
  border-radius: 9px;
}

.tag:nth-child(3n + 2) {
  --tilt: 6deg;
}
.tag:nth-child(3n) {
  --tilt: -3deg;
}
.tag:nth-child(4n) {
  --tilt: 9deg;
}

.tag > .sticker {
  flex: none;
  width: clamp(52px, 8.5dvh, 78px);
  transform: rotate(var(--tilt));
}

.tag:enabled > .sticker,
.preview > .sticker {
  color: #253950;
  filter: drop-shadow(0 1px 0 #6263699c) drop-shadow(1px 3px 2px #26232442);
}

.label {
  max-width: 100%;
  padding: 0.15em 0.5em;
  background: #fffbef;
  border-radius: 2px;
  line-height: 1.35;
  box-shadow: 0 1px 2px #3f363129;
  transform: rotate(-1deg);
}

.tag:nth-child(even) .label {
  transform: rotate(1.5deg);
}

.tag:enabled:hover > .sticker,
.tag[aria-pressed='true'] > .sticker {
  transform: translateY(-3px) rotate(0deg) scale(1.11);
  filter: drop-shadow(0 1px 0 #6263699c) drop-shadow(1px 5px 3px #2623244d);
}

.tag[aria-pressed='true'] .label {
  background: var(--flight-blue);
  color: white;
  transform: none;
}

@media (prefers-reduced-motion: no-preference) {
  .tag > .sticker {
    transition: transform 180ms ease-out;
  }
}

.tag:disabled,
.gh-chip:disabled {
  cursor: default;
  color: #525863;
}

.tag:disabled > .sticker {
  color: #787e85;
  filter: drop-shadow(0 1px #ffffff9c);
}

.gh-chip:disabled {
  background: #f8f6ef88;
  border: 1px dashed #8b9096;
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

.gh-chip:enabled:hover {
  border-color: var(--flight-blue);
}

.gh-chip[aria-pressed='true'] {
  color: var(--flight-blue);
  border-color: currentColor;
  background: #eafaff;
  box-shadow:
    inset 0 0 0 1px currentColor,
    0 2px 0 #0b5373;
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
  color: #424c59;
  margin-top: 0.8em;
}

article {
  display: flex;
  flex-direction: column;
  gap: 1em;
  position: relative;
  background: repeating-linear-gradient(transparent 0 26px, #3446590e 26px 27px), #f4f5f6;
  border-left: 1px dashed var(--seam);
  box-shadow: -3px 0 8px #282d3614;
}

.preview {
  flex: none;
  width: clamp(94px, 17vh, 158px);
  margin: auto;
  transform: rotate(-8deg);
}

em {
  font:
    700 0.89em ui-monospace,
    Menlo,
    monospace;
  letter-spacing: 0.08em;
  color: #536a80;
}

h3 {
  margin: 0.28em 0;
  font-size: 1.35em;
}

p {
  color: #495563;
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
  background: var(--bag-ink);
  color: white;
  font-weight: 600;
}

article button:hover {
  background: #223346;
}

article .cap-toggle {
  background: #e7eaee;
  color: var(--bag-ink);
  border: 1px solid #bcc4cd;
  font-size: 0.9em;
}

article .cap-toggle:hover {
  background: #d9dfe5;
  border-color: #8897a5;
}

article .cap-toggle[aria-pressed='true'] {
  background: #d0dce6;
  border-color: var(--bag-ink);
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
    gap: 5px 8px;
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
    min-height: 78px;
  }

  .tag > .sticker {
    width: clamp(42px, 13vw, 58px);
  }

  .label {
    padding: 0.2em 0.3em;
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
    border-top: 1px dashed var(--seam);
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
    gap: 3px;
    padding-block: 2px;
    font-size: 12px;
  }

  .tag > .sticker {
    width: 38px;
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
    border-left: 1px dashed var(--seam);
  }
}
</style>
