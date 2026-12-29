<script setup lang="ts">
import type { HairpinChoice } from './game/hairpins'
import type { Form, Phase } from './game/journey'
import type { Art } from './world/textures'
import type { Xiaoyun } from './world/xiaoyun'
import { TresCanvas } from '@tresjs/core'
import { NoToneMapping, PCFShadowMap, PerspectiveCamera } from 'three'
import { computed, nextTick, onErrorCaptured, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import lettering from './art/essay.svg'
import keepsakes from './art/keepsakes.webp'
import logo from './art/logo.webp'
import HairpinPicker from './components/HairpinPicker.vue'
import World from './components/World.vue'
import Yearbook from './components/Yearbook.vue'
import { Autoplay } from './game/autoplay'
import { choices } from './game/hairpins'
import { useInput } from './game/input'
import { Journey } from './game/journey'
import { essay, fieldStart, landmarks, memories, stars, stations } from './game/level'
import { Sounds } from './game/sound'
import { loadArt } from './world/textures'

const sounds = new Sounds()
const game = new Journey(event => sounds.play(event))
const query = new URLSearchParams(window.location.search)
const preview = query.get('preview')
let playTurn = preview === 'turn'
const previewStops = new Map([
  ['element', stations.element + 1.43],
  ['forest', stations.forest + 0.55],
  ['manor', stations.kitchen - 0.98],
  ['xiaoyun', stations.yun + 1],
  ['year', stations.yearbook + 0.47],
  ['turn', stations.threshold],
])
const previewX = previewStops.get(preview ?? '')
if (previewX !== undefined)
  game.visit(previewX)
const playback = shallowRef(!preview && query.get('autoplay') === '1' ? new Autoplay(game) : undefined)
const action = ref(game.prompt?.action)
const posted = ref(game.posted)
const camera = new PerspectiveCamera(44, 1, 0.05, 175)
const art = shallowRef<Art>()
const xiaoyun = shallowRef<Xiaoyun>()
const unavailable = ref(false)
const bookOpen = ref(false)
const ready = ref(false)
const failed = ref(false)
// Hands-free links open silently. Audio can be enabled at any time.
sounds.muted = Boolean(playback.value)
const muted = ref(sounds.muted)
const paused = ref(false)
const hidden = ref(document.hidden)
const dialog = ref<HTMLDialogElement>()
const reduced = ref(matchMedia('(prefers-reduced-motion: reduce)').matches)
const phase = ref<Phase>('trail')
const atEdge = ref(game.atEdge)
const nearTrail = ref(false)
const chapter = ref(game.chapter)
const form = ref<Form>(game.form)
const pin = ref(game.pin)
const pinChoice = ref(game.pinChoice)
const unlocked = ref(game.unlocked)
const choice = ref(game.choice)
const cooked = ref(false)
const count = ref(0)
const location = shallowRef(game.landmark)
const recovering = ref(false)
const found = ref(0)
const showTitle = ref(false)
const meadow = computed(() => phase.value === 'meadow')
const turning = computed(() => phase.value === 'turn')
const isYun = computed(() => form.value === 'xiaoyun')
const memory = computed(() => {
  if (atEdge.value)
    return { title: '小云', text: isYun.value ? '接下来，我想自己选方向。' : '一路都在向右走。要不要试试往前？' }
  const entry = memories[chapter.value]
  if (entry.x === stations.yun && isYun.value)
    return { ...entry, text: '轮到我啦！接下来这段路，换我来跑。' }
  if (entry.x === stations.advStart && choice.value)
    return { ...entry, text: choice.value === 'sky' ? '我跳了起来，想看看山那边的风。' : '我沿着小路走。原来不跳，也能写出另一条故事线。' }
  if (entry.x === stations.cookStart && cooked.value)
    return { ...entry, text: '用现有食材搜一搜，今晚就做番茄炒蛋！' }
  if (entry.x === stations.wechat && posted.value)
    return { ...entry, text: '我把做过的红包封面，折成了最初的那架纸飞机。' }
  return entry
})
const directions = [
  { label: 'W', action: 'up', name: '向前' },
  { label: 'A', action: 'left', name: '向左' },
  { label: 'S', action: 'down', name: '向后' },
  { label: 'D', action: 'right', name: '向右' },
] as const
const { read, reset, down, move, up, stick } = useInput(game, {
  active: () => ready.value && !paused.value && !hidden.value,
  pause: togglePause,
  unlock,
  transform,
  takeOver,
  cyclePin,
})

function takeOver() {
  playback.value = undefined
  playTurn = false
}

function watch(fromStart: boolean) {
  reset()
  takeOver()
  if (fromStart) {
    sounds.stop()
    game.restart()
    step(0)
  }
  playback.value = new Autoplay(game)
  if (paused.value)
    togglePause()
  unlock()
}

function error(e: unknown) {
  console.error(e)
  failed.value = true
}
onErrorCaptured((e) => {
  error(e)
  return false
})
loadArt().then((value) => {
  art.value = value
}).catch(error)

async function inviteYun(transformOnLoad = false) {
  unavailable.value = false
  try {
    const { loadXiaoyun } = await import('./world/xiaoyun')
    xiaoyun.value = await loadXiaoyun(art.value!)
    if (transformOnLoad && game.unlocked && !isYun.value) {
      game.transform()
      form.value = game.form
    }
  }
  catch {
    // Keep the trail playable even if the optional model failed to arrive.
    unavailable.value = true
  }
}

function onReady() {
  ready.value = true
  void inviteYun(preview === 'xiaoyun')
  if (preview === 'year')
    openBook()
}

function transform() {
  if (!game.unlocked || game.phase === 'turn')
    return
  takeOver()
  if (unavailable.value && game.unlocked) {
    void inviteYun(true)
    return
  }
  if (!xiaoyun.value)
    return
  unlock()
  game.transform()
  form.value = game.form
}

function selectPin(choice: HairpinChoice) {
  if (game.form !== 'xiaoyun' || game.phase === 'turn')
    return
  takeOver()
  game.pinChoice = pinChoice.value = choice
  pin.value = game.pin
}

function cyclePin() {
  selectPin(choices[(choices.indexOf(game.pinChoice) + 1) % choices.length])
}

// A second finger doesn't dispatch a click when the first is still steering.
function transformWhileWalking(event: PointerEvent) {
  if (event.pointerType === 'touch' && !event.isPrimary) {
    event.preventDefault()
    transform()
  }
}

function step(dt: number) {
  if (playTurn && game.time > 1.2) {
    playTurn = false
    game.depart()
  }
  const guide = playback.value
  game.advance(dt, guide ? guide.read(game, Boolean(xiaoyun.value)) : read(), reduced.value)
  if (guide?.finished)
    takeOver()
  if (phase.value !== game.phase)
    reset()
  phase.value = game.phase
  atEdge.value = game.atEdge
  nearTrail.value = game.nearTrail
  chapter.value = game.chapter
  form.value = game.form
  pin.value = game.pin
  pinChoice.value = game.pinChoice
  unlocked.value = game.unlocked
  choice.value = game.choice
  posted.value = game.posted && game.x >= stations.envelope
  action.value = game.prompt?.action
  cooked.value = game.x >= stations.cook - 2.55
  count.value = game.collected.filter(Boolean).length
  location.value = game.landmark
  recovering.value = game.recovering > 0
  found.value = game.found.size
  showTitle.value = meadow.value && !location.value && (game.meadowTime < 3.3 || Math.hypot(game.x - fieldStart, game.z) < 3)
}

function unlock() {
  if (!paused.value && !hidden.value)
    sounds.unlock()
}

function toggleSound() {
  sounds.muted = muted.value = !muted.value
  if (muted.value)
    sounds.stop()
  else
    unlock()
}

function togglePause() {
  if (!ready.value)
    return
  reset()
  paused.value = !paused.value
  if (paused.value) {
    sounds.pause()
    nextTick(() => dialog.value?.showModal())
  }
  else {
    dialog.value?.close()
    bookOpen.value = false
    if (document.activeElement instanceof HTMLButtonElement)
      document.activeElement.blur()
    unlock()
  }
}

function openBook() {
  bookOpen.value = true
  if (!paused.value)
    togglePause()
  else
    nextTick(() => dialog.value?.querySelector('button')?.focus())
}

function visit(x: number) {
  takeOver()
  sounds.stop()
  game.visit(x)
  step(0)
  togglePause()
}

function replay(preview: boolean) {
  takeOver()
  sounds.stop()
  if (preview)
    game.toEdge()
  else
    game.restart()
  step(0)
  togglePause()
}

function depart() {
  takeOver()
  reset()
  game.depart()
  step(0)
}

function returnToTrail() {
  takeOver()
  reset()
  game.returnToTrail()
  step(0)
}

function reload() {
  window.location.reload()
}

// A viewer returning to the tab should not have to dismiss a pause dialog.
function visibility() {
  hidden.value = document.hidden
  if (hidden.value) {
    reset()
    if (!paused.value && !playback.value)
      togglePause()
    else
      sounds.pause()
  }
  else if (playback.value) {
    unlock()
  }
}

onMounted(() => document.addEventListener('visibilitychange', visibility))
onUnmounted(() => {
  document.removeEventListener('visibilitychange', visibility)
  sounds.dispose()
})
</script>

<template>
  <main
    class="journey" :class="{ ready, turning, meadow, paused }" :data-phase="phase" :data-form="form" :data-mode="playback ? 'watch' : 'play'"
    :data-pin="isYun ? pin : undefined" aria-label="云游记" @contextmenu.prevent @pointerdown.capture="unlock"
    @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up"
  >
    <div v-if="art && !failed" class="scene">
      <TresCanvas
        :camera="camera" :dpr="[1, 1.65]" :tone-mapping="NoToneMapping" :shadow-map-type="PCFShadowMap"
        clear-color="#408dde" antialias shadows render-mode="on-demand" @error="error"
      >
        <World :art="art" :game="game" :xiaoyun="xiaoyun" :paused="paused || hidden" :watching="!!playback" :reduced="reduced" @step="step" @ready="onReady" />
      </TresCanvas>
    </div>

    <div v-if="failed || !ready" class="loading" role="status">
      <img :src="logo" alt="云游记">
      <template v-if="failed">
        <p>画面加载失败，请检查网络和浏览器的 WebGL 2 支持。</p>
        <button type="button" @click="reload">
          重新加载
        </button>
      </template>
      <p v-else>
        正在折一架纸飞机…
      </p>
    </div>

    <template v-else>
      <div class="landscape" @pointerdown="down($event, 'look')" />
      <header class="narrative" :class="{ ending: meadow, hidden: turning || (meadow && !showTitle) }">
        <h1>
          <img :src="meadow ? lettering : logo" :alt="meadow ? essay : '云游记'">
          <svg class="contrail" viewBox="0 0 216 91" aria-hidden="true">
            <path stroke-width="2.6" stroke-dasharray="8 7" d="M3 82c60 11 97-16 95-32s-32-12-26 4c7 21 57 9 90-16" />
            <path stroke-width="3.2" stroke-linejoin="round" d="M154 21 209 6 188 39 154 21Zm55-15-39 24v11l9-7" />
          </svg>
        </h1>
        <div v-if="!meadow" class="memory" aria-live="polite">
          <div :key="memory.text" class="lines">
            <h2>{{ memory.title }}</h2>
            <p>{{ memory.text }}</p>
            <button v-if="memories[chapter].x === stations.yearbook && !atEdge" class="read-year" type="button" @click="openBook">
              翻开年终手记 →
            </button>
          </div>
        </div>
      </header>

      <nav class="tools" aria-label="游戏选项">
        <div v-if="!meadow && !turning" :key="count" class="score" :aria-label="`已收集 ${count} 颗星星，共 ${stars.length} 颗`">
          <span class="star"><img :src="keepsakes" alt=""></span>
          {{ count }} / {{ stars.length }}
        </div>
        <button type="button" class="round journal-link" aria-label="2026 年终手记" title="2026 年终手记" @click="openBook">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path d="M14 8q-4-4-11-2v16q7-2 11 1 4-3 11-1V6Q18 4 14 8v15" />
            <path d="M19 6v7l2-2 2 1V6" fill="currentColor" stroke="none" />
          </svg>
          <span>2026 手记</span>
        </button>
        <button class="round" type="button" :aria-label="muted ? '打开音效' : '关闭音效'" @mousedown.prevent @click="toggleSound">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path fill="currentColor" stroke="none" d="M2 11q0-1.5 1.5-1.5H8l6-5q1.8-1 1.8 1v17q0 2-1.8 1l-6-5H3.5Q2 18.5 2 17Z" />
            <path v-if="muted" d="m20 11 6 6m0-6-6 6" />
            <path v-else d="M19.5 9.5a6 6 0 0 1 0 9M22 5.8a10.3 10.3 0 0 1 0 16.4" />
          </svg>
        </button>
        <button class="round" type="button" aria-label="暂停" title="暂停 · Esc" @mousedown.prevent @click="togglePause">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path stroke-width="4.7" d="M9 7v14M19 7v14" />
          </svg>
        </button>
        <button
          v-if="unlocked && !turning && !playback" class="transform" type="button" aria-keyshortcuts="F"
          :disabled="!xiaoyun && !unavailable" @pointerdown="transformWhileWalking" @mousedown.prevent @click="transform"
        >
          <span aria-hidden="true" class="key">F</span>
          {{ unavailable ? '重试加载小云' : !xiaoyun ? '小云赶来中…' : isYun ? '变回云游君' : '变身小云' }}
        </button>
        <HairpinPicker v-if="isYun && !turning && !playback" :choice="pinChoice" :pin="pin" @change="selectPin" />
      </nav>

      <div v-if="location || recovering" class="postcard" role="status">
        <template v-if="location">
          <h2>{{ location.title }}</h2>
          <p>{{ location.text }}</p>
        </template>
        <p v-else>
          回到岸边啦，再来一次吧。
        </p>
      </div>
      <footer v-if="!turning" class="controls">
        <div v-if="playback" class="watching">
          <span v-if="!meadow" class="track" aria-hidden="true"><i :style="{ width: `${(chapter + 1) / memories.length * 100}%` }" /></span>
          <button class="watch" type="button" @mousedown.prevent @click="takeOver">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8q4 0 5 6l1 4c.6 3-2.2 4-4 2l-3-3H9l-3 3c-2 2-4.6 1-4-2l1-4q1-6 5-6ZM6 11.5h4M8 9.5v4m7.5-2h0m2-2h0" /></svg>
            自己玩
          </button>
        </div>
        <button v-else-if="atEdge" class="depart" type="button" aria-label="向前走" aria-keyshortcuts="ArrowUp W" @click="depart">
          <span class="key">↑</span> 向前走
        </button>
        <template v-else-if="!meadow">
          <div class="cluster arrows">
            <button type="button" tabindex="-1" class="key" aria-label="向左" @pointerdown.prevent="down($event, 'left')">
              ←
            </button>
            <button type="button" tabindex="-1" class="key" aria-label="向右" @pointerdown.prevent="down($event, 'right')">
              →
            </button>
            <span>移动</span>
          </div>
          <button class="watch" type="button" @mousedown.prevent @click="watch(false)">
            <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 3q0-2 2-1l10 6q2 1 0 2L6 16q-2 1-2-1Z" fill="currentColor" stroke="none" /></svg>
            自动播放
          </button>
          <button type="button" tabindex="-1" class="cluster jump" @pointerdown.prevent="down($event, 'jump')">
            <span class="key space">Space</span>
            <span class="jump-label">跳跃</span>
            <span v-if="action" class="action">{{ action }}</span>
          </button>
        </template>
        <template v-else>
          <div class="cluster keys">
            <button
              v-for="key in directions" :key="key.label" type="button" tabindex="-1" class="key"
              :aria-label="key.name" @pointerdown.prevent="down($event, key.action)"
            >
              {{ key.label }}
            </button>
            <span>自由行走</span>
          </div>
          <div class="cluster look-hint">
            <svg viewBox="0 0 26 34" aria-hidden="true">
              <rect x="2" y="1.5" width="22" height="31" rx="11" /><path d="M2 14h22M13 2v12" />
            </svg>
            拖动环顾四周
          </div>
          <div class="joystick" role="group" aria-label="摇杆" @pointerdown.prevent="down($event, 'stick')">
            <span :style="{ transform: `translate(${stick.x * 80}%,${stick.y * 80}%)` }" />
          </div>
          <button v-if="nearTrail" type="button" class="watch backtrack" title="走回山路，切回横版" @mousedown.prevent @click="returnToTrail">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12" /></svg>
            回看山路
          </button>
          <span v-else class="touch-hint">拖动环顾</span>
          <button type="button" class="touch-jump" @pointerdown.prevent="down($event, 'jump')">
            跳跃
          </button>
        </template>
      </footer>
    </template>

    <dialog ref="dialog" :class="{ 'journal-dialog': bookOpen }" :aria-labelledby="bookOpen ? 'journal-title' : 'pause-title'" @cancel.prevent="togglePause">
      <Yearbook v-if="bookOpen" @close="togglePause" @visit="visit" />
      <template v-else>
        <h2 id="pause-title">
          途中小憩
        </h2>
        <p v-if="meadow">
          已探访 {{ found }} / {{ landmarks.length }} 处风景
        </p>
        <p v-else>
          已收集 {{ count }} / {{ stars.length }} 颗星星
        </p>
        <button type="button" class="primary" autofocus @click="togglePause">
          继续旅程
        </button>
        <button type="button" @click="watch(true)">
          从头观看
        </button>
        <button type="button" @click="replay(true)">
          {{ meadow || turning ? '重看转场' : '直达路尽头' }}
        </button>
        <button type="button" @click="replay(false)">
          从头出发
        </button>
        <button type="button" @click="openBook">
          2026 年终手记
        </button>
        <label><input v-model="reduced" type="checkbox"> 减少镜头动效</label>
      </template>
    </dialog>
  </main>
</template>
