<script setup lang="ts">
import type { Journey } from '../game/journey'
import { computed, shallowRef } from 'vue'
import ghArctic from '../art/gh-arctic.webp'
import ghPullShark from '../art/gh-pull-shark.webp'
import ghStarstruck from '../art/gh-starstruck.webp'
import { bagSummary } from '../game/backpack'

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
    <header>
      <h2 id="bag-title">
        云游君的背包
      </h2>
      <div class="counts">
        <span>物品 {{ bag.unlockedCount }} / {{ bag.totalCount }}</span>
        <span>成就 {{ bag.starsCount }} / {{ bag.starsTotal }}</span>
        <span>旷野 {{ bag.landmarksCount }} / {{ bag.landmarksTotal }}</span>
        <span v-if="bag.seaFound" class="sea">跳海彩蛋</span>
      </div>
      <button class="close" type="button" autofocus aria-label="关闭背包" @click="$emit('close')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>
      </button>
    </header>
    <div class="zipper" aria-hidden="true" />
    <div class="contents">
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
      <div>
        <h3><em>{{ activeCard.eyebrow }}</em> {{ activeCard.title }}</h3>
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
  --gap: clamp(12px, 2.6vmin, 24px);
  --paper: #fffcf1;
  --blue: #246799;
  display: flex;
  flex-direction: column;
  max-height: min(92dvh, 100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  color: #263c51;
  background:
    repeating-linear-gradient(84deg, #fff2 0 1px, transparent 1px 3px),
    repeating-linear-gradient(-4deg, #26364c13 0 1px, transparent 1px 3px), linear-gradient(120deg, #e3e3e0, #b4b8bf);
  box-shadow:
    inset 0 1px 3px white,
    inset 0 -5px 12px #33405240;
  border-radius: inherit;
  padding-bottom: var(--gap);
  font-size: clamp(14px, 1.8vmin, 17px);
}

header,
.counts,
.locked,
article {
  display: flex;
  align-items: center;
  gap: 0.6em;
}

header {
  padding: var(--gap);
  gap: 1.3em;
}

h2 {
  font:
    700 1.65em/1.3 'Kaiti SC',
    'STKaiti',
    'KaiTi',
    serif;
  letter-spacing: 0.04em;
  text-shadow: 0 1px 1px white;
}

.counts {
  font-size: 0.86em;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.counts span {
  background: #faf8f2d8;
  border: 1px solid #263c5124;
  padding: 0.24em 0.64em;
  border-radius: 6px;
  white-space: nowrap;
}

.counts .sea {
  background: #e7f3fa;
  border-color: #235e8a36;
  color: #235e8a;
}

button {
  margin: 0;
  width: auto;
}

.close {
  margin-left: auto;
  width: 36px;
  border-radius: 50%;
  padding: 7px;
  background: #384454;
  color: white;
}

.zipper {
  flex: none;
  position: relative;
  height: 10px;
  background:
    repeating-linear-gradient(90deg, #a6a8ac 0 2px, transparent 2px 5px) 0 1px / 100% 2px no-repeat,
    repeating-linear-gradient(90deg, #80828a 0 2px, transparent 2px 5px) 2px 3px / 100% 2px no-repeat,
    #2e3138;
  border-block: 2px solid #545963;
  box-shadow:
    0 2px 1px #fff8,
    0 -2px 3px #1b243261;
}

.zipper::before,
.zipper::after {
  content: '';
  position: absolute;
  right: 8%;
  top: -5px;
  width: 24px;
  height: 14px;
  background: linear-gradient(#272a30, #515660, #232631);
  border: 1px solid #20232b;
  border-radius: 5px;
  box-shadow: 1px 2px 3px #0004;
}

.zipper::after {
  top: 1px;
  right: calc(8% + 7px);
  width: 9px;
  height: 24px;
  transform: rotate(24deg);
  transform-origin: top;
  background: linear-gradient(#a8aaab 12%, #353842 14%, #22242a);
}

.contents {
  overflow-y: auto;
  padding: calc(var(--gap) + 6px) var(--gap) 12px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.72em;
}

.tag {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.38em;
  font-size: 0.94em;
  min-height: clamp(76px, 11.5dvh, 112px);
  padding: 0.48em 0.2em;
  border-radius: 10px;
  border: 1.5px solid #ffffffbd;
  background: var(--paper);
  box-shadow: 0 3px 4px #34384224;
  text-wrap: balance;
}

.tag > svg {
  width: clamp(31px, 5dvh, 47px);
  stroke-width: 1.55;
}

.tag:disabled {
  cursor: default;
  border: 1.5px dashed #4a536656;
  background: #fffdf544;
  color: #505c6b;
  box-shadow: inset 0 2px 4px #3838480f;
}

.tag:disabled > svg {
  stroke-dasharray: 3 3;
  color: #687583;
}

.tag[aria-pressed='true'] {
  color: var(--blue);
  border-color: var(--blue);
  box-shadow:
    0 0 0 2px #e3f3ff,
    0 3px 7px #23345544;
}

.locked {
  font-size: 0.89em;
  gap: 0.28em;
}

.locked svg {
  width: 1em;
}

small {
  display: block;
  color: #344758;
  margin-top: 0.7em;
  letter-spacing: 0.12em;
}

.gh-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55em;
  margin-top: 0.85em;
  padding-top: 0.7em;
  border-top: 1px dashed #263c5124;
}

.gh-label {
  font-size: 0.84em;
  font-weight: 700;
  color: #344758;
  letter-spacing: 0.04em;
}

.gh-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  padding: 0.26em 0.68em 0.26em 0.34em;
  border-radius: 999px;
  border: 1.5px solid #263c5126;
  background: #fffcf4;
  font-size: 0.84em;
  font-weight: 600;
  color: #243c52;
  box-shadow:
    inset 0 0 0 2px #fffcf4,
    inset 0 0 0 3px #263c511a,
    0 3px 6px #23345526;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease,
    border-color 160ms ease;
}

.gh-chip.unlocked:nth-of-type(1) {
  transform: rotate(-2deg);
}

.gh-chip.unlocked:nth-of-type(2) {
  transform: rotate(1.6deg);
}

.gh-chip.unlocked:nth-of-type(3) {
  transform: rotate(-1.2deg);
}

.gh-chip.unlocked:hover {
  transform: translateY(-1.5px) rotate(0deg);
  border-color: #263c5144;
  box-shadow:
    inset 0 0 0 2px #fffcf4,
    inset 0 0 0 3px #263c5124,
    0 5px 10px #23345530;
}

.gh-chip img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.gh-chip:disabled {
  cursor: default;
  border-style: dashed;
  background: #fffdf555;
  color: #6b7685;
  box-shadow: none;
  transform: none;
}

.gh-chip:disabled img {
  filter: grayscale(1);
  opacity: 0.42;
}

.gh-chip[aria-pressed='true'] {
  color: var(--blue);
  border-color: var(--blue);
  transform: rotate(0deg);
  box-shadow:
    inset 0 0 0 2px #fffcf4,
    0 0 0 2px #e3f3ff,
    0 3px 8px #23345533;
}

.gh-link {
  display: inline-block;
  margin-top: 0.32em;
  font-size: 0.9em;
  font-weight: 600;
  color: var(--blue);
  text-decoration: none;
}

.gh-link:hover {
  text-decoration: underline;
}

article {
  position: relative;
  background: repeating-linear-gradient(transparent 0 25px, #acc3cb40 25px 26px), var(--paper);
  margin: 4px var(--gap) 0;
  border-radius: 6px;
  padding: 1.1em 1.3em;
  text-align: left;
  box-shadow: 0 3px 7px #3935292b;
  gap: 1em;
}

article::before {
  content: '';
  position: absolute;
  top: -0.44em;
  left: 6%;
  width: 4em;
  height: 0.95em;
  transform: rotate(-5deg);
  background: #efd797b5;
}

h3 {
  font-size: 1.07em;
  margin: 0;
}

em {
  color: var(--blue);
  font-family: Georgia, serif;
  margin-right: 0.35em;
}

p {
  font:
    1.08em/1.55 'Kaiti SC',
    'STKaiti',
    'KaiTi',
    serif;
  color: #394b59;
  margin: 0.25em 0 0;
}

.bag-actions {
  margin-left: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5em;
  align-items: center;
}

article button {
  display: inline-flex;
  align-items: center;
  gap: 0.42em;
  background: #243a4c;
  color: #faf9f5;
  white-space: nowrap;
  border-radius: 6px;
  padding: 0.56em 1.05em;
  font-weight: 560;
  letter-spacing: 0.03em;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

article button:hover {
  background: #2c6fb3;
}

article button:focus-visible {
  outline: 2px solid #3686d3;
  outline-offset: 2px;
}

article button.cap-toggle {
  background: #f5f2e8;
  border: 1px solid #243a4c38;
  color: #263c51;
}

article button.cap-toggle:hover {
  background: #ece8dc;
  border-color: #243a4c56;
}

article button.cap-toggle[aria-pressed='true'] {
  background: #2c6fb314;
  border-color: #2c6fb3;
  color: #20578f;
}

article button.cap-toggle[aria-pressed='true']::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #bc4035;
  flex: none;
}

@media (max-width: 710px) and (min-height: 501px) {
  header {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px;
    text-align: left;
  }

  .close {
    grid-area: 1 / 2;
  }

  .counts {
    grid-column: span 2;
    gap: 0.32em;
    font-size: clamp(10px, 3.1vw, 13px);
  }

  .counts span {
    padding-inline: 0.54em;
  }

  .grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 0.54em;
  }

  .tag {
    font-size: clamp(12px, 3.3vw, 14px);
    min-height: clamp(68px, 10dvh, 94px);
  }

  article {
    display: grid;
    padding: 1em;
    gap: 0.4em;
  }

  .gh-strip {
    gap: 0.42em;
  }

  .gh-chip {
    font-size: 0.8em;
    padding: 0.22em 0.56em 0.22em 0.28em;
  }
}

@media (max-height: 500px) {
  .canvas {
    --gap: 10px;
    font-size: 12px;
  }

  header {
    gap: 0.65em;
    padding-block: 6px;
  }

  h2 {
    font-size: 1.4em;
  }

  .counts {
    flex-wrap: wrap;
    gap: 0.3em;
  }

  .close {
    flex: none;
    width: 30px;
    padding: 5px;
  }

  .grid {
    grid-template-columns: repeat(6, 1fr);
    gap: 6px;
  }

  .tag {
    min-height: 56px;
    gap: 2px;
    padding: 3px;
    font-size: 12px;
  }

  .tag > svg {
    width: 26px;
  }

  .zipper::after {
    height: 16px;
  }

  .contents {
    padding-bottom: 6px;
  }

  article {
    padding: 0.68em 1em;
  }

  .gh-chip {
    padding: 0.22em;
  }

  .gh-chip span {
    display: none;
  }
}
</style>
