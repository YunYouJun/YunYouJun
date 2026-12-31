<script setup lang="ts">
import { computed } from 'vue'
import UnfinishedSeal from './UnfinishedSeal.vue'

export interface PauseCity {
  readonly id: string
  readonly name: string
  readonly short: string
  readonly x: number
  readonly years: string
}

const props = defineProps<{
  meadow: boolean
  turning: boolean
  hasCompleted: boolean
  count: number
  starsTotal: number
  found: number
  landmarksTotal: number
  cities: readonly PauseCity[]
  activeCity: number
  reachedCity: number
  reduced: boolean
  musicMuted: boolean
  lyricsEnabled: boolean
  nowPlaying?: { title: string, artist: string } | null
  colorReveal: boolean
  nightMode: boolean
}>()

const emit = defineEmits<{
  'resume': []
  'openBag': []
  'openBook': []
  'openTicket': []
  'watchFromStart': []
  'skipToMeadow': []
  'replay': [preview: boolean]
  'jumpCity': [index: number]
  'update:reduced': [value: boolean]
  'update:musicMuted': [value: boolean]
  'update:lyricsEnabled': [value: boolean]
  'update:colorReveal': [value: boolean]
  'toggleNight': []
}>()

const subDigits = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

const currentStopLabel = computed(() => {
  const stop = props.cities[props.activeCity]
  if (!stop)
    return ''
  if (props.activeCity === props.cities.length - 1)
    return `◇ · ${stop.name} ${stop.years}`
  const q = `q${subDigits[props.activeCity] ?? props.activeCity}`
  return props.activeCity === 0
    ? `${q} · ${stop.name}`
    : `${q} · ${stop.name} ${stop.years}`
})

const showSkipToMeadow = computed(() => props.hasCompleted && !props.meadow && !props.turning)

function onToggle(event: Event, emitKey: 'update:reduced' | 'update:musicMuted' | 'update:lyricsEnabled' | 'update:colorReveal') {
  const checked = (event.target as HTMLInputElement).checked
  if (emitKey === 'update:reduced')
    emit('update:reduced', checked)
  else if (emitKey === 'update:musicMuted')
    emit('update:musicMuted', checked)
  else if (emitKey === 'update:lyricsEnabled')
    emit('update:lyricsEnabled', checked)
  else
    emit('update:colorReveal', checked)
}
</script>

<template>
  <section class="pause-sheet">
    <!-- Subtle top-right folded corner crease -->
    <svg class="dog-ear" viewBox="0 0 22 22" aria-hidden="true">
      <polygon points="0,0 22,22 0,22" fill="#e9e5d8" stroke="none" />
      <polyline points="0,0 0,22 22,22" fill="none" stroke="#243a4c24" stroke-width="1" />
    </svg>

    <header class="pause-head">
      <div>
        <h2 id="pause-title">
          途中小憩
        </h2>
        <p class="pause-progress">
          <template v-if="meadow">
            已探访 <em>{{ found }}</em> / {{ landmarksTotal }} 处风景
          </template>
          <template v-else>
            已收集 <em>{{ count }}</em> / {{ starsTotal }} 枚 GitHub 成就
          </template>
        </p>
      </div>
      <button
        type="button" class="pause-close" aria-label="继续旅程"
        title="继续旅程 · Esc" @click="emit('resume')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11m0-11-11 11" /></svg>
      </button>
    </header>

    <section class="route-section" role="group" aria-label="城市传送">
      <div class="route-meta">
        <span class="section-label">行迹传送</span>
        <span class="route-current">{{ currentStopLabel }}</span>
      </div>
      <div class="route-rail">
        <button
          v-for="(city, i) in cities"
          :key="city.id"
          type="button"
          class="rail-stop"
          :class="{
            'active': i === activeCity,
            'visited': i <= reachedCity,
            'is-home': i === cities.length - 1,
            'line-left-solid': i > 0 && i <= reachedCity,
            'line-right-solid': i < cities.length - 1 && i < reachedCity,
          }"
          :aria-current="i === activeCity ? 'step' : undefined"
          :title="`${city.name} · ${city.years}`"
          @click="emit('jumpCity', i)"
        >
          <span class="rail-track" aria-hidden="true">
            <i class="rail-node" />
          </span>
          <span class="rail-label">{{ city.short }}</span>
        </button>
      </div>
    </section>

    <div class="actions-section">
      <button type="button" class="action-primary" autofocus @click="emit('resume')">
        <span class="primary-title">继续旅程</span>
        <span class="primary-right" aria-hidden="true">
          <svg class="plane-glyph" viewBox="0 0 24 24"><path d="m3 12 18-7-6 16-4-6-4 3v-5Z" /><path d="m11 15 10-10" /></svg>
          <kbd>Esc</kbd>
        </span>
      </button>

      <div class="featured-actions">
        <button type="button" class="action-card" @click="emit('openBag')">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6V5a3 3 0 0 1 6 0v1M5 20V11a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z" />
            <path d="M7.5 13.5h9" />
          </svg>
          <span>打开背包</span>
          <kbd aria-hidden="true">B</kbd>
        </button>
        <button type="button" class="action-card" @click="emit('openBook')">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 7q-3.4-3.2-9-1.8v13.6Q8.6 17.4 12 20q3.4-2.6 9-1.2V5.2Q15.4 3.8 12 7v13" />
          </svg>
          <span>2026 年终手记</span>
        </button>
        <button type="button" class="action-card ticket-card" @click="emit('openTicket')">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
            <path d="M14 6v12" stroke-dasharray="2.5 2.5" />
          </svg>
          <span>旅途纪念票 · 登机牌</span>
        </button>
      </div>

      <div class="secondary-actions" :class="{ 'is-odd': !showSkipToMeadow }">
        <button type="button" class="action-sub" @click="emit('watchFromStart')">
          从头观看
        </button>
        <button type="button" class="action-sub" @click="emit('replay', false)">
          从头出发
        </button>
        <button
          type="button" class="action-sub"
          :class="{ 'span-full': !showSkipToMeadow }"
          @click="emit('replay', true)"
        >
          {{ meadow || turning ? '重看转场' : '直达路尽头' }}
        </button>
        <button
          v-if="showSkipToMeadow"
          type="button"
          class="action-sub is-accent"
          @click="emit('skipToMeadow')"
        >
          直达 3D 旷野
        </button>
      </div>
    </div>

    <section class="prefs-section" aria-label="偏好设置">
      <label class="pref-item">
        <input
          type="checkbox" class="sr-only" :checked="reduced"
          @change="onToggle($event, 'update:reduced')"
        >
        <span class="switch-track" aria-hidden="true"><i /></span>
        <span class="pref-text">减少镜头动效</span>
      </label>

      <label class="pref-item">
        <input
          type="checkbox" class="sr-only" :checked="musicMuted"
          @change="onToggle($event, 'update:musicMuted')"
        >
        <span class="switch-track" aria-hidden="true"><i /></span>
        <span class="pref-text">关闭背景音乐</span>
      </label>

      <label class="pref-item">
        <input
          type="checkbox" class="sr-only" :checked="colorReveal"
          @change="onToggle($event, 'update:colorReveal')"
        >
        <span class="switch-track" aria-hidden="true"><i /></span>
        <span class="pref-text">
          走过上色
          <small>水墨→彩色</small>
        </span>
      </label>

      <label class="pref-item">
        <input
          type="checkbox" class="sr-only" :checked="nightMode"
          @change="emit('toggleNight')"
        >
        <span class="switch-track" aria-hidden="true"><i /></span>
        <span class="pref-text">
          夜晚模式
          <small>星空月夜</small>
        </span>
      </label>

      <label class="pref-item pref-lyrics" :class="{ 'is-dimmed': musicMuted }">
        <input
          type="checkbox" class="sr-only" :checked="lyricsEnabled" :disabled="musicMuted"
          @change="onToggle($event, 'update:lyricsEnabled')"
        >
        <span class="switch-track" aria-hidden="true"><i /></span>
        <span class="pref-text">
          显示歌词
          <small>{{ musicMuted ? '已关闭背景音乐' : nowPlaying ? `${nowPlaying.title} · ${nowPlaying.artist}` : '背景音乐字幕' }}</small>
        </span>
      </label>
    </section>

    <footer class="pause-foot">
      <span>向右，然后向前 · 非确定无限状态机</span>
      <UnfinishedSeal variant="paper" size="sm" class="pause-seal" />
    </footer>
  </section>
</template>

<style scoped>
.pause-sheet {
  --ink: #243a4c;
  --ink-soft: #526675;
  --ink-mute: #7a8c99;
  --blue: #2c6fb3;
  --blue-bright: #3686d3;
  --paper-top: #fcfbf7;
  --paper-bot: #f5f3eb;
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px 22px 15px;
  color: var(--ink);
  text-align: left;
  background: linear-gradient(180deg, var(--paper-top), var(--paper-bot));
  box-shadow:
    inset 0 0 0 4px var(--paper-top),
    inset 0 0 0 5px #243a4c12;
  border-radius: inherit;
  overflow: hidden;
  font-size: 14px;
}

.dog-ear {
  position: absolute;
  top: 0;
  right: 0;
  width: 18px;
  height: 18px;
  pointer-events: none;
  opacity: 0.9;
}

.pause-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px dashed #c7d0d3;
}

h2 {
  margin: 0;
  font: 700 24px/1.18 var(--hand);
  letter-spacing: 0.08em;
  color: var(--ink);
}

.pause-progress {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--ink-soft);
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
}

.pause-progress em {
  font:
    italic 700 1.08em Georgia,
    serif;
  color: var(--blue);
  margin-inline: 1px;
}

.pause-close {
  flex: none;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  border: 1px solid #243a4c26;
  background: #fffdf8;
  color: var(--ink-soft);
  transition:
    background-color 150ms ease,
    color 150ms ease,
    border-color 150ms ease;
}

.pause-close svg {
  width: 15px;
  height: 15px;
  stroke-width: 1.85;
}

.pause-close:hover {
  background: #f1efe7;
  border-color: #243a4c44;
  color: var(--ink);
}

.route-section {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.route-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.section-label {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--ink-mute);
}

.route-current {
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', sans-serif;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--blue);
  white-space: nowrap;
}

.route-rail {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  align-items: start;
}

.rail-stop {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 2px 0 4px;
  color: var(--ink-mute);
  background: transparent;
  border: 0;
  transition: color 150ms ease;
}

.rail-stop:focus-visible {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
  border-radius: 6px;
}

.rail-track {
  position: relative;
  width: 100%;
  height: 18px;
  display: grid;
  place-items: center;
}

.rail-track::before,
.rail-track::after {
  content: '';
  position: absolute;
  top: 50%;
  height: 0;
  border-top: 1.5px dashed #b4c1c9;
  transform: translateY(-50%);
}

.rail-stop:first-child .rail-track::before,
.rail-stop:last-child .rail-track::after {
  display: none;
}

.rail-track::before {
  left: 0;
  right: 50%;
}

.rail-track::after {
  left: 50%;
  right: 0;
}

.rail-stop.line-left-solid .rail-track::before {
  border-top: 1.5px solid #3c5568;
}

.rail-stop.line-right-solid .rail-track::after {
  border-top: 1.5px solid #3c5568;
}

.rail-node {
  position: relative;
  z-index: 1;
  display: block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--paper-top);
  border: 1.5px solid #96a7b3;
  transition:
    transform 160ms ease,
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.rail-stop.is-home .rail-node {
  width: 9px;
  height: 9px;
  border-radius: 1.5px;
  transform: rotate(45deg);
}

.rail-stop.visited {
  color: var(--ink-soft);
}

.rail-stop.visited .rail-node {
  border-color: #3c5568;
}

.rail-stop.active {
  color: var(--ink);
  font-weight: 650;
}

.rail-stop.active .rail-node {
  background: var(--blue-bright);
  border-color: var(--blue-bright);
  box-shadow: 0 0 0 3px #3686d32b;
  transform: scale(1.12);
}

.rail-stop.active.is-home .rail-node {
  transform: rotate(45deg) scale(1.12);
}

.rail-stop:hover {
  color: var(--ink);
}

.rail-stop:hover .rail-node {
  border-color: var(--blue);
}

.rail-label {
  font-size: 11.5px;
  line-height: 1.2;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.actions-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-primary {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 7px;
  background: var(--ink);
  color: #faf9f5;
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  transition: background-color 160ms ease;
}

.action-primary:hover {
  background: var(--blue);
}

.action-primary:focus-visible {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
}

.primary-right {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.plane-glyph {
  width: 15px;
  height: 15px;
  stroke-width: 1.65;
  opacity: 0.85;
}

.actions-section kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  letter-spacing: 0.02em;
  padding: 1px 5px;
  border-radius: 4px;
  line-height: 1.4;
}

.action-primary kbd {
  color: #e6eff7c4;
  border: 1px solid #ffffff38;
  background: #ffffff12;
}

.featured-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.action-card.ticket-card {
  grid-column: 1 / -1;
  justify-content: center;
  background: #fff8e6;
  border-color: #e4be6499;
  color: #6b460a;
}

.action-card.ticket-card:hover {
  background: #fff0c7;
}

.action-card {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px;
  border-radius: 7px;
  border: 1px solid #243a4c26;
  background: #fffdf8;
  color: var(--ink);
  font-size: 13px;
  font-weight: 560;
  letter-spacing: 0.03em;
  white-space: nowrap;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.action-card svg {
  flex: none;
  width: 15px;
  height: 15px;
  stroke-width: 1.65;
  color: var(--ink-soft);
}

.action-card kbd {
  margin-left: auto;
  color: var(--ink-mute);
  border: 1px solid #243a4c24;
  background: #f5f3eb;
}

.action-card:hover {
  background: #f1efe7;
  border-color: #243a4c42;
}

.action-card:focus-visible {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
}

.secondary-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}

.action-sub {
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid #243a4c20;
  background: #f8f6f0;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 520;
  letter-spacing: 0.04em;
  white-space: nowrap;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.action-sub:hover {
  background: #efede5;
  border-color: #243a4c3b;
  color: var(--ink);
}

.action-sub:focus-visible {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
}

.action-sub.span-full {
  grid-column: span 2;
}

.action-sub.is-accent {
  color: var(--blue);
  border-color: #2c6fb347;
  background: #2c6fb30d;
}

.action-sub.is-accent:hover {
  background: #2c6fb31a;
  border-color: #2c6fb380;
  color: #1f5996;
}

.prefs-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 12px;
  padding-top: 12px;
  border-top: 1px dashed #c7d0d3;
}

.pref-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--ink-soft);
  font-size: 12.5px;
  line-height: 1.25;
  user-select: none;
}

.pref-item:hover {
  color: var(--ink);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.switch-track {
  flex: none;
  position: relative;
  width: 30px;
  height: 17px;
  border-radius: 999px;
  border: 1px solid #243a4c38;
  background: #eceae2;
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.switch-track i {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #fffdf8;
  border: 1px solid #243a4c30;
  transition:
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 160ms ease;
}

.pref-item input:checked + .switch-track {
  background: var(--blue-bright);
  border-color: var(--blue);
}

.pref-item input:checked + .switch-track i {
  transform: translateX(13px);
  border-color: transparent;
}

.pref-item input:focus-visible + .switch-track {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
}

.pref-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.pref-text small {
  font-size: 10px;
  color: var(--ink-mute);
  letter-spacing: 0.04em;
}

.pref-lyrics {
  grid-column: 1 / -1;
}

.pref-item.is-dimmed {
  opacity: 0.56;
  cursor: not-allowed;
}

.pref-item input:disabled + .switch-track {
  opacity: 0.7;
}

.pause-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid #243a4c14;
  font-family: ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', sans-serif;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--ink-mute);
}

.pause-seal {
  --seal-width: 16px;
}

@media (max-width: 360px) {
  .pause-sheet {
    padding: 16px 15px 13px;
  }

  .featured-actions,
  .prefs-section {
    grid-template-columns: 1fr;
  }
}

@media (max-height: 520px) {
  .pause-sheet {
    gap: 8px;
    padding: 12px 16px 10px;
  }

  .pause-head {
    padding-bottom: 7px;
  }

  h2 {
    font-size: 19px;
  }

  .pause-progress {
    margin-top: 1px;
    font-size: 11.5px;
  }

  .route-section {
    gap: 4px;
  }

  .actions-section {
    gap: 5px;
  }

  .action-primary {
    padding: 7px 12px;
    font-size: 13px;
  }

  .action-card {
    padding: 6px 9px;
    font-size: 12px;
  }

  .action-sub {
    padding: 5px 8px;
    font-size: 11.5px;
  }

  .prefs-section {
    padding-top: 8px;
    gap: 6px 10px;
  }

  .pause-foot {
    padding-top: 7px;
    font-size: 10px;
  }
}
</style>
