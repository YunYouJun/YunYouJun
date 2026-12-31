<script setup lang="ts">
import type { Component } from 'vue'
import type { HairpinChoice } from './game/hairpins'
import type { IntroPhase } from './game/intro'
import type { Form, Phase } from './game/journey'
import type { VitalMoment, WorldlineEdgeId } from './game/level'
import type { TheatreContext, TheatreCue, TheatreStageState } from './story/theatre'
import type { Art, StagedArt } from './world/textures'
import type { Xiaoyun } from './world/xiaoyun'
import { computed, nextTick, onErrorCaptured, onMounted, onUnmounted, ref, shallowRef, watchEffect } from 'vue'
import lettering from './art/essay.svg'
import ghArctic from './art/gh-arctic.webp'
import ghPullShark from './art/gh-pull-shark.webp'
import ghStarstruck from './art/gh-starstruck.webp'
import Backpack from './components/Backpack.vue'
import HairpinPicker from './components/HairpinPicker.vue'
import IntroLoading from './components/IntroLoading.vue'
import PauseMenu from './components/PauseMenu.vue'
import PrizePop from './components/PrizePop.vue'
import TitleCalligraphy from './components/TitleCalligraphy.vue'
import UnfinishedSeal from './components/UnfinishedSeal.vue'
import VitalsToast from './components/VitalsToast.vue'
import World from './components/World.vue'
import Yearbook from './components/Yearbook.vue'
import { Autoplay } from './game/autoplay'
import { titleProgressAt, titleVisibilityAt } from './game/calligraphy'
import { disposeFanVoice, finishMicRecording, playSynthAh, setFanVoiceSpeed, startMicRecording } from './game/fanVoice'
import { choices } from './game/hairpins'
import { useInput } from './game/input'
import { computeFoldProgress, computeRevealDelayMs, introLeaveDurationMs, resolveIntroMode } from './game/intro'
import { Journey } from './game/journey'
import { cities, cityIndexAt, essay, fieldStart, gradHollow, ground, homeInteractSpots, homeVideoUrl, landmarks, meadowTodoSpot, memories, narrativeCopy, propsX, resolveMemory, stars, start, stations, storyStops, vitalDuration, worldlineCopy } from './game/level'
import { Sounds } from './game/sound'
import { IdlePreloader, shouldDeferHeavyPrefetch } from './world/preloader'
import { detectQuality } from './world/quality'
import { CRITICAL_ART_KEYS, DEFERRED_ART_KEYS, loadArtStaged } from './world/textures'

const quality = detectQuality()

const sounds = new Sounds()
const game = new Journey(event => sounds.play(event))
const query = new URLSearchParams(window.location.search)
const preview = query.get('preview')
const cleanParam = query.get('clean')
const cleanCapture = cleanParam === '1' || cleanParam === 'bare'
const bareCapture = cleanParam === 'bare'
let playTurn = preview === 'turn'
const previewStops = new Map([
  ['doraemon', propsX.doraemon + 0.65],
  ['birth1997', propsX.birth1997],
  ['erhu', propsX.erhu],
  ['univ', propsX.fantasyStar],
  ['clash', propsX.clash - 0.5],
  ['ow', propsX.overwatch],
  ['decision', stations.decision + 0.5],
  ['hamster', stations.hamster + 0.55],
  ['tatami', propsX.tatami - 0.65],
  ['elementpr', propsX.elementPr - 0.1],
  ['gap', gradHollow.left - 0.35],
  ['fan', storyStops.fan],
  ['lab', stations.landing + 0.5],
  ['river', stations.landing + 0.5],
  ['sponsors', propsX.sponsors],
  ['mirai', stations.mirai + 0.55],
  ['adv', stations.adv - 1.1],
  ['element', stations.element + 1.43],
  ['resume', propsX.webResume],
  ['rhino', propsX.rhinoBird - 0.65],
  ['offer', propsX.offerChoice],
  ['forest', stations.forest + 0.55],
  ['dark', stations.toggle + 1.0],
  ['night', stations.toggle + 1.0],
  ['newspaper', propsX.newspaper - 0.8],
  ['thesis', stations.thesis + 1.2],
  ['hangzhou', stations.manor - 0.45],
  ['manor', stations.kitchen - 0.98],
  ['xiaoyun', stations.yun + 1],
  ['diypc', propsX.diyPc],
  ['littlecloud', propsX.littleCloud - 0.3],
  ['pixi', propsX.pixi],
  ['antprops', propsX.spine - 0.2],
  ['firstflight', propsX.firstFlight],
  ['saier', propsX.saier],
  ['asianar', stations.torch + 1.1],
  ['couplets', storyStops.couplets],
  ['openart', propsX.openArtFork],
  ['wechatprops', propsX.wxIcons],
  ['eva', stations.maintain + 1.1],
  ['valley', propsX.hospital - 0.8],
  ['hospital', storyStops.hospital],
  ['scooter', storyStops.scooter],
  ['ride', storyStops.scooter],
  ['aicodex', propsX.aiCodexClaude],
  ['puppy', propsX.puppy - 0.5],
  ['aigemini', propsX.aiGemini],
  ['yuntodo', propsX.yunTodo],
  ['yunpad', propsX.yunPad],
  ['bbq', propsX.bbq],
  ['year', stations.yearbook + 0.47],
  ['turn', stations.threshold],
  ['home', stations.threshold],
])
const previewX = previewStops.get(preview ?? '')
if (preview === 'meadow') {
  game.toMeadow(true)
}
else if (preview === 'meadowtodo') {
  game.toMeadow(false)
  game.x = meadowTodoSpot.x - 1.9
  game.z = meadowTodoSpot.z - 1.9
  game.y = ground(game.x, game.z)
  game.yaw = Math.atan2(meadowTodoSpot.z - game.z, meadowTodoSpot.x - game.x)
  game.pitch = 0.16
  game.facing = game.yaw
  game.orbited = true
  game.meadowTime = 10
}
else if (preview === 'peach') {
  game.toMeadow(true)
  const peach = landmarks.find(landmark => landmark.id === 'peach')
  if (peach) {
    game.x = peach.x - 1.8
    game.z = peach.z + 2.2
    game.y = ground(game.x, game.z)
    game.yaw = 0.25
    game.pitch = 0.16
    game.facing = game.yaw
    game.orbited = true
    game.meadowTime = 10
    game.found.add('peach')
  }
}
else if (preview === 'inside') {
  game.toMeadow(false)
  game.enterHome(true)
}
else if (preview === 'signature') {
  game.toMeadow(false)
  game.enterHome(true)
  const artSpot = homeInteractSpots[2]
  game.x = artSpot.x
  game.z = -2.05
  game.y = 0
  game.yaw = 0
  game.pitch = 0.34
  game.facing = Math.PI
  game.orbited = true
}
else if (previewX !== undefined) {
  game.visit(previewX)
  if (preview === 'ride')
    game.mount(true)
}
if (query.get('night') === '1')
  game.toggleNight(true)
if (query.get('freeze') === '1') {
  game.riverFrozen = true
  game.acTemp = 16
  game.iceProgress = 1
}
if (query.get('cloud') === '1') {
  game.cloudObtained = true
  game.furthest = Math.max(game.furthest, stations.yun)
  game.form = 'cloud'
}
if (query.get('puppy') === '1') {
  game.puppyAdopted = true
  game.puppyFollowing = true
}
const playback = shallowRef(!preview && query.get('autoplay') === '1' ? new Autoplay(game) : undefined)
const action = ref(game.prompt?.action)
const interactable = shallowRef(game.interactable)
const posted = ref(game.posted)
const art = shallowRef<Art>()
const xiaoyun = shallowRef<Xiaoyun>()
const unavailable = ref(false)
const world = shallowRef<InstanceType<typeof World>>()
const bookOpen = ref(false)
const bagOpen = ref(false)
const bagReady = ref(false)
const theatreOpen = ref(false)
const theatreStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const theatreComponent = shallowRef<Component>()
const todoOpen = ref(false)
const todoStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const todoComponent = shallowRef<Component>()
const todoSource = shallowRef<'yunTodo' | 'meadowTodo'>('yunTodo')
const interactBtn = ref<HTMLButtonElement>()
const titleRef = ref<InstanceType<typeof TitleCalligraphy>>()
const worldReady = ref(false)
const ready = worldReady
const failed = ref(false)
const offline = window.location.protocol === 'file:'
const reduced = ref(matchMedia('(prefers-reduced-motion: reduce)').matches)
const introMode = resolveIntroMode({
  preview: Boolean(preview),
  autoplay: Boolean(playback.value),
  reduced: reduced.value,
})
const introPhase = ref<IntroPhase>('paper')
const entered = computed(() => introPhase.value === 'entered')
const textureLoaded = ref(0)
const textureTotal = ref(preview ? 21 : CRITICAL_ART_KEYS.length)
const elapsedMs = ref(0)
const fold = ref(0)
const targetRect = shallowRef<{ left: number, top: number, width: number, height: number } | null>(null)
const introStartAt = performance.now()
const artAbort = new AbortController()
let loadDeferredArt: StagedArt['loadDeferred'] | undefined
let introRaf = 0
let holdTimer = 0
let leaveTimer = 0
let unmounted = false
// Hands-free links open silently. Audio can be enabled at any time.
sounds.muted = Boolean(playback.value)
const muted = ref(sounds.muted)
const musicMuted = shallowRef(sounds.musicMuted)
watchEffect(() => sounds.setMusicMuted(musicMuted.value))
const paused = ref(false)
const hidden = ref(document.hidden)
const dialog = ref<HTMLDialogElement>()
const completedKey = 'yunyoujun:journey:completed:v1'
function readCompleted() {
  try {
    return window.localStorage.getItem(completedKey) === '1'
  }
  catch {
    return false
  }
}
function markCompleted() {
  try {
    window.localStorage.setItem(completedKey, '1')
  }
  catch {}
}
const hasCompleted = ref(readCompleted())
let usedShortcut = Boolean(preview)
const colorReveal = ref(true)
const phase = ref<Phase>(game.phase)
const airborne = ref(false)
let takeoffFloor = game.floor
const atEdge = ref(game.atEdge)
const nearTrail = ref(false)
const chapter = ref(game.chapter)
const form = ref<Form>(game.form)
const pin = ref(game.pin)
const pinChoice = ref(game.pinChoice)
const unlocked = ref(game.unlocked)
const cloudObtained = ref(game.cloudObtained)
const scooterUnlocked = ref(game.scooterUnlocked)
const riding = ref(game.riding)
const choice = ref(game.choice)
const stayed = ref(game.stayed)
const refused = ref(false)
const refusedTick = ref(0)
const inSea = ref(game.inSea)
const onBirthIsland = ref(game.onBirthIsland)
const seaNotice = ref(game.seaNotice > 0)
const activeCity = ref(cityIndexAt(game.phase, game.x))
const reachedCity = ref(cityIndexAt(game.phase, game.furthest))
const furthest = ref(game.furthest)
const titleSnap = ref(Boolean(preview))
const titleReplaySeq = ref(0)
const titleResetSeq = ref(0)
const titleProgress = computed(() => titleProgressAt(furthest.value, phase.value))
const titleVisibility = ref(titleVisibilityAt(game.x, game.phase))
const cityBanner = shallowRef<{ name: string, years: string } | null>(null)
let cityBannerTimer = 0
let lastCityIndex = activeCity.value
const nightMode = ref(game.nightMode)
const nightUnlocked = ref(game.furthest >= stations.toggle)
const openSourceBonusPrizes = [
  { amount: 8000, tag: '开源之夏' },
  { amount: 10000, tag: 'GLCC' },
] as const
const prizeAmount = ref(game.prizeAmount)
const prizeLabel = ref(game.prizeLabel)
const prizeActive = ref(game.prizeTimer > 0)
const prizeSeq = ref(game.prizeSeq)
let lastFanVoiceRatio = -1
let yunInvited = false
let turnAudioProximityWarmed = false
let theatrePromise: Promise<Component> | undefined
let todoPromise: Promise<Component> | undefined
const deferHeavy = shouldDeferHeavyPrefetch()
const fanActive = ref(game.fanActive)
const fanHint = ref(game.fanHint > 0)
const fanTalking = ref(false)
const fanAhVisible = ref(false)
let fanRecordStartedAt = 0
let fanUsingMic = false
const cooked = ref(false)
const count = ref(0)
const badgeAssets = [
  { id: 'arctic', src: ghArctic, label: 'Arctic Code Vault Contributor' },
  { id: 'pullShark', src: ghPullShark, label: 'Pull Shark ×4' },
  { id: 'starstruck', src: ghStarstruck, label: 'Starstruck ×4' },
] as const
const earnedBadges = ref<boolean[]>(stars.map(() => false))
const location = shallowRef(game.landmark)
const eggRingCircumference = 2 * Math.PI * 15
const egg = shallowRef(game.egg)
const eggProgress = shallowRef(game.eggProgress)
const eggPaused = shallowRef(false)
let eggHovered = false
let eggFocused = false

function syncEggPause() {
  const pausedNow = Boolean(game.eggId) && (eggHovered || eggFocused)
  game.eggPaused = pausedNow
  eggPaused.value = pausedNow
}

function clearEggPause() {
  eggHovered = false
  eggFocused = false
  syncEggPause()
}

function dismissEgg() {
  eggHovered = false
  eggFocused = false
  game.dismissEgg()
  egg.value = undefined
  eggProgress.value = 0
  eggPaused.value = false
}

function onEggPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'touch')
    return
  eggHovered = true
  syncEggPause()
}

function onEggPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'touch')
    return
  eggHovered = false
  syncEggPause()
}

function onEggFocusIn() {
  eggFocused = true
  syncEggPause()
}

function onEggFocusOut(event: FocusEvent) {
  const container = event.currentTarget as HTMLElement | null
  if (container?.contains(event.relatedTarget as Node | null))
    return
  eggFocused = false
  syncEggPause()
}
const boundaryNotice = ref<WorldlineEdgeId | null>(game.boundaryNotice)
const vital = shallowRef(game.vital)
const vitalTimer = ref(game.vitalTimer)
const trailVital = shallowRef<VitalMoment | null>(game.vital && game.vital.id !== 'home' ? game.vital : null)
const trailVitalTimer = ref(game.vitalTimer)
const recovering = ref(false)
const found = ref(0)
const showTitle = ref(false)
const theatreContext = computed<TheatreContext>(() => ({
  routeChoice: choice.value ?? '',
  form: form.value === 'xiaoyun' ? 'xiaoyun' : 'traveller',
  pinChoice: pinChoice.value,
  hasXiaoyun: unlocked.value && Boolean(xiaoyun.value),
  stars: count.value,
}))
const meadow = computed(() => phase.value === 'meadow')
const inHome = computed(() => phase.value === 'home')
const openWorld = computed(() => meadow.value || inHome.value)
const turning = computed(() => phase.value === 'turn')
const theatreVisible = computed(() => theatreOpen.value && !paused.value && !hidden.value && !turning.value)
const todoVisible = computed(() => todoOpen.value && !paused.value && !hidden.value && !turning.value)
const isYun = computed(() => form.value === 'xiaoyun')
const isCloud = computed(() => form.value === 'cloud')
const boundaryNote = computed(() =>
  boundaryNotice.value ? worldlineCopy[boundaryNotice.value][form.value] : undefined,
)
const showBottomDock = computed(() => Boolean(
  egg.value
  || (meadow.value && !location.value && boundaryNote.value)
  || (!playback.value && !atEdge.value && interactable.value),
))
const showDecision = computed(() =>
  !meadow.value
  && !turning.value
  && !atEdge.value
  && !isYun.value
  && memories[chapter.value].x === stations.decision
  && !stayed.value,
)
const activeVital = computed(() =>
  meadow.value
    ? (vital.value?.id === 'home' ? vital.value : null)
    : (!atEdge.value ? trailVital.value : null),
)
const activeVitalTimer = computed(() =>
  meadow.value ? vitalTimer.value : trailVitalTimer.value,
)
const memory = computed(() => resolveMemory({
  chapter: chapter.value,
  isYun: isYun.value,
  atEdge: atEdge.value,
  meadow: meadow.value,
  onBirthIsland: onBirthIsland.value,
  inSea: inSea.value,
  seaNotice: seaNotice.value,
  stayed: stayed.value,
  choice: choice.value,
  cooked: cooked.value,
  posted: posted.value,
}))
const directions = [
  { label: 'W', action: 'up', name: '向前' },
  { label: 'A', action: 'left', name: '向左' },
  { label: 'S', action: 'down', name: '向后' },
  { label: 'D', action: 'right', name: '向右' },
] as const
const { read, reset, down, move, up, stick } = useInput(game, {
  active: () => entered.value && !paused.value && !hidden.value && !theatreOpen.value && !todoOpen.value,
  pause: togglePause,
  toggleBag,
  pickBag: (x, y) => world.value?.pickBag(x, y),
  unlock,
  transform,
  toggleCloudForm,
  takeOver,
  cyclePin,
  interact,
  toggleRide,
})

function takeOver() {
  playback.value = undefined
  playTurn = false
}

function syncTrailVital() {
  if (game.vital && game.vital.id !== 'home') {
    const changed = trailVital.value !== game.vital
    if (changed)
      trailVital.value = game.vital
    const duration = vitalDuration(game.vital)
    const quantized = Math.round(game.vitalTimer * 30) / 30
    if (changed || (trailVitalTimer.value !== quantized && (trailVitalTimer.value <= duration + 0.05 || quantized < trailVitalTimer.value)))
      trailVitalTimer.value = quantized
  }
  else if (trailVital.value) {
    if (game.phase !== 'trail' || memories[game.chapter].x !== trailVital.value.x || game.time === 0)
      trailVital.value = null
    else
      trailVitalTimer.value = vitalDuration(trailVital.value)
  }
}

function syncInteractable() {
  const next = game.interactable
  const prev = interactable.value
  if (next?.id !== prev?.id || next?.label !== prev?.label || next?.x !== prev?.x)
    interactable.value = next
}

function syncEgg() {
  const next = game.egg
  const prev = egg.value
  if (
    next?.title !== prev?.title
    || next?.text !== prev?.text
    || next?.href !== prev?.href
    || next?.hrefLabel !== prev?.hrefLabel
    || next?.couplet?.ink !== prev?.couplet?.ink
  ) {
    egg.value = next
  }
  const quantized = Math.round(game.eggProgress * 60) / 60
  if (eggProgress.value !== quantized)
    eggProgress.value = quantized
}

function watch(fromStart: boolean) {
  reset()
  takeOver()
  if (fromStart) {
    sounds.stop()
    trailVital.value = null
    game.restart()
    furthest.value = game.furthest
    step(0)
    titleSnap.value = false
    titleResetSeq.value++
  }
  playback.value = new Autoplay(game)
  if (paused.value)
    togglePause()
  unlock()
}

function stopIntroTimers() {
  if (introRaf) {
    cancelAnimationFrame(introRaf)
    introRaf = 0
  }
  if (holdTimer) {
    window.clearTimeout(holdTimer)
    holdTimer = 0
  }
  if (leaveTimer) {
    window.clearTimeout(leaveTimer)
    leaveTimer = 0
  }
}

function tickIntro(now: number) {
  introRaf = 0
  if (unmounted || entered.value || failed.value)
    return
  const elapsed = Math.max(0, now - introStartAt)
  elapsedMs.value = elapsed
  const ratio = textureTotal.value > 0 ? textureLoaded.value / textureTotal.value : 0
  fold.value = computeFoldProgress(ratio, elapsed, worldReady.value, introMode)
  if (!worldReady.value && textureLoaded.value > 0 && introPhase.value === 'paper')
    introPhase.value = 'folding'
  if (introPhase.value !== 'leaving')
    introRaf = requestAnimationFrame(tickIntro)
}

function setThemeColor(color: string) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta)
    meta.setAttribute('content', color)
}

async function inviteYun(transformOnLoad = false) {
  if (yunInvited && !unavailable.value)
    return
  yunInvited = true
  unavailable.value = false
  try {
    const { loadXiaoyun } = await import('./world/xiaoyun')
    xiaoyun.value = await loadXiaoyun()
    if (transformOnLoad && game.unlocked && !isYun.value) {
      game.transform()
      form.value = game.form
    }
  }
  catch {
    // Keep the trail playable even if the optional model failed to arrive.
    yunInvited = false
    unavailable.value = true
  }
}

function preloadTheatre(): Promise<Component> {
  if (theatreComponent.value)
    return Promise.resolve(theatreComponent.value)
  if (!theatrePromise) {
    theatrePromise = import('./components/AdvTheatre.vue')
      .then((mod) => {
        theatreComponent.value = mod.default
        return mod.default
      })
      .catch((err) => {
        theatrePromise = undefined
        throw err
      })
  }
  return theatrePromise
}

function preloadTodo(): Promise<Component> {
  if (todoComponent.value)
    return Promise.resolve(todoComponent.value)
  if (!todoPromise) {
    todoPromise = import('./components/yuntodo/YunTodoBoard.vue')
      .then((mod) => {
        todoComponent.value = mod.default
        return mod.default
      })
      .catch((err) => {
        todoPromise = undefined
        throw err
      })
  }
  return todoPromise
}

let deferredArtRetrying = false

function isOnline() {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

function hasPendingDeferredArt() {
  return Boolean(art.value && DEFERRED_ART_KEYS.some(key => art.value![key].userData.deferredPending))
}

function warmDeferredArt(): Promise<void> {
  if (!loadDeferredArt || artAbort.signal.aborted || !isOnline())
    return Promise.resolve()
  return loadDeferredArt({
    signal: artAbort.signal,
    onTextureReady: tex => world.value?.uploadTexture(tex),
  })
}

const appPreloader = new IdlePreloader([
  {
    id: 'deferred-art',
    eager: true,
    delayMs: quality.mobile ? 220 : 100,
    run: () => warmDeferredArt(),
  },
  {
    id: 'theatre-chunk',
    delayMs: quality.mobile ? 1200 : 800,
    run: () => preloadTheatre().then(() => undefined),
  },
  {
    id: 'todo-chunk',
    delayMs: quality.mobile ? 1200 : 800,
    run: () => preloadTodo().then(() => undefined),
  },
  {
    id: 'xiaoyun-glb',
    eager: !deferHeavy,
    delayMs: quality.mobile ? 1400 : 900,
    run: () => inviteYun(),
  },
  {
    id: 'turn-audio',
    eager: !deferHeavy,
    delayMs: quality.mobile ? 2200 : 1200,
    run: () => sounds.warmTurnAudio(),
  },
], {
  isBusy: () => paused.value || hidden.value || game.phase === 'turn',
})
function ensureDeferredArt(allowWhilePaused = false) {
  if (!entered.value || hidden.value || !isOnline() || (!allowWhilePaused && paused.value))
    return
  if (!appPreloader.isDone('deferred-art')) {
    void appPreloader.triggerNow('deferred-art')
    return
  }
  if (!deferredArtRetrying && hasPendingDeferredArt()) {
    deferredArtRetrying = true
    void warmDeferredArt().finally(() => {
      deferredArtRetrying = false
    })
  }
}

watchEffect(() => {
  if (paused.value || hidden.value) {
    appPreloader.pause()
  }
  else {
    appPreloader.resume()
    if (entered.value && appPreloader.isDone('deferred-art') && hasPendingDeferredArt())
      ensureDeferredArt()
  }
})

function finishEnter() {
  if (unmounted || failed.value || entered.value)
    return
  stopIntroTimers()
  introPhase.value = 'entered'
  setThemeColor(nightMode.value ? '#07122c' : '#3688df')
  if (preview === 'year')
    openBook()
  if (game.x > stations.yun - 45 || game.unlocked || game.phase !== 'trail')
    void inviteYun()
  appPreloader.start()
}

async function beginLeave() {
  if (unmounted || failed.value || entered.value)
    return
  fold.value = 1
  const duration = introLeaveDurationMs(introMode)
  if (duration <= 0) {
    finishEnter()
    return
  }
  await nextTick()
  if (unmounted || failed.value)
    return
  targetRect.value = titleRef.value?.getPlaneTargetRect() ?? null
  if (introRaf) {
    cancelAnimationFrame(introRaf)
    introRaf = 0
  }
  introPhase.value = 'leaving'
  leaveTimer = window.setTimeout(finishEnter, duration)
}

function error(e: unknown) {
  console.error(e)
  stopIntroTimers()
  failed.value = true
  introPhase.value = 'failed'
}
onErrorCaptured((e) => {
  error(e)
  return false
})
introRaf = requestAnimationFrame(tickIntro)
loadArtStaged({
  onProgress: (loaded, total) => {
    textureLoaded.value = loaded
    textureTotal.value = total
    if (!failed.value && introPhase.value === 'paper')
      introPhase.value = 'folding'
  },
  anisotropy: quality.anisotropy,
  eagerAll: Boolean(preview),
}).then((staged) => {
  loadDeferredArt = staged.loadDeferred
  art.value = staged.art
}).catch(error)

function onReady() {
  if (worldReady.value || failed.value)
    return
  worldReady.value = true
  introPhase.value = 'ready'
  if (preview === 'turn') {
    turnAudioProximityWarmed = true
    void sounds.preloadTurnAudio()
  }
  if (preview === 'xiaoyun')
    void inviteYun(true)
  const delay = computeRevealDelayMs(performance.now() - introStartAt, introMode)
  if (delay <= 0)
    void beginLeave()
  else
    holdTimer = window.setTimeout(() => void beginLeave(), delay)
}

function transform() {
  if (!game.unlocked || game.phase === 'turn')
    return
  takeOver()
  if (!xiaoyun.value && (unavailable.value || !yunInvited) && game.unlocked) {
    void inviteYun(true)
    return
  }
  if (!xiaoyun.value)
    return
  unlock()
  game.transform()
  form.value = game.form
}

function toggleCloudForm() {
  if (!game.cloudObtained || game.phase === 'turn')
    return
  takeOver()
  unlock()
  game.toggleCloudForm()
  form.value = game.form
}

function selectPin(choice: HairpinChoice) {
  if (game.form !== 'xiaoyun' || game.phase === 'turn')
    return
  takeOver()
  unlock()
  const changed = choice !== game.pinChoice
  game.pinChoice = pinChoice.value = choice
  pin.value = game.pin
  if (changed)
    sounds.play('pin')
}

function cyclePin() {
  selectPin(choices[(choices.indexOf(game.pinChoice) + 1) % choices.length])
}

function tryGo() {
  unlock()
  sounds.play('blocked')
  refused.value = true
  refusedTick.value++
}

function chooseStay() {
  takeOver()
  unlock()
  game.stay()
  stayed.value = game.stayed
  refused.value = false
}

async function openTheatreOverlay() {
  reset()
  unlock()
  sounds.play('page')
  theatreOpen.value = true
  if (theatreComponent.value) {
    theatreStatus.value = 'ready'
    return
  }
  theatreStatus.value = 'loading'
  try {
    await preloadTheatre()
    if (theatreOpen.value)
      theatreStatus.value = 'ready'
  }
  catch {
    if (theatreOpen.value)
      theatreStatus.value = 'error'
  }
}

function closeTheatre(restoreFocus = true) {
  if (!theatreOpen.value)
    return
  if (!paused.value && !hidden.value)
    sounds.play('page')
  theatreOpen.value = false
  theatreStatus.value = 'idle'
  if (restoreFocus) {
    nextTick(() => {
      interactBtn.value?.focus({ preventScroll: true })
    })
  }
}

async function openTodoOverlay(source: 'yunTodo' | 'meadowTodo' = todoSource.value) {
  todoSource.value = source
  reset()
  unlock()
  sounds.play('page')
  todoOpen.value = true
  if (todoComponent.value) {
    todoStatus.value = 'ready'
    return
  }
  todoStatus.value = 'loading'
  try {
    await preloadTodo()
    if (todoOpen.value)
      todoStatus.value = 'ready'
  }
  catch {
    if (todoOpen.value)
      todoStatus.value = 'error'
  }
}

function closeTodo(restoreFocus = true) {
  if (!todoOpen.value)
    return
  if (!paused.value && !hidden.value)
    sounds.play('page')
  todoOpen.value = false
  todoStatus.value = 'idle'
  if (restoreFocus) {
    nextTick(() => {
      interactBtn.value?.focus({ preventScroll: true })
    })
  }
}

function handleTodoCheck(checked: boolean) {
  unlock()
  sounds.play(checked ? 'check' : 'tick')
  game.pokes.set(todoSource.value, game.time)
  game.colorPulse = Math.max(game.colorPulse, checked ? 0.72 : 0.4)
}

function handleTodoSound(kind: 'tick' | 'page') {
  unlock()
  sounds.play(kind)
}

function interact() {
  if (!game.interactable)
    return
  if (game.interactable.id === 'xiaoyun') {
    game.furthest = Math.max(game.furthest, stations.yun)
    unlocked.value = game.unlocked
    transform()
    game.pokes.set('xiaoyun', game.time)
    interactable.value = game.interactable
    return
  }
  takeOver()
  unlock()
  const hit = game.interact()
  if (hit) {
    phase.value = game.phase
    stayed.value = game.stayed
    if (game.stayed)
      refused.value = false
    form.value = game.form
    cloudObtained.value = game.cloudObtained
    riding.value = game.riding
    interactable.value = game.interactable
    syncEgg()
    syncEggPause()
    prizeAmount.value = game.prizeAmount
    prizeLabel.value = game.prizeLabel
    prizeActive.value = game.prizeTimer > 0
    prizeSeq.value = game.prizeSeq
    if (hit === 'galacean')
      titleReplaySeq.value++
    if (hit === 'theatre')
      void openTheatreOverlay()
    if (hit === 'yunTodo' || hit === 'meadowTodo')
      void openTodoOverlay(hit)
  }
}

function exitHome() {
  takeOver()
  reset()
  unlock()
  game.exitHome()
  step(0)
}

function handleTheatreSound(kind: 'tick' | 'pin') {
  unlock()
  sounds.play(kind)
}

function handleTheatreCue(cue: TheatreCue) {
  game.pokes.set('theatre', game.time)
  game.colorPulse = 1
  if (cue === 'spark') {
    sounds.play('discover')
  }
  else if (cue === 'sky' || cue === 'path') {
    game.choice = choice.value = cue
    sounds.play('poke')
  }
  else if (cue === 'adv-pin' && game.unlocked) {
    if (xiaoyun.value && game.form !== 'xiaoyun') {
      game.transform()
      form.value = game.form
    }
    game.pinChoice = pinChoice.value = 'adv'
    pin.value = game.pin
    sounds.play('change')
  }
}

function reconcileTheatre(stage: TheatreStageState) {
  game.choice = choice.value = stage.routeChoice || null
  if (game.unlocked) {
    if (stage.form === 'xiaoyun' && xiaoyun.value)
      game.form = form.value = 'xiaoyun'
    else if (stage.form === 'traveller')
      game.form = form.value = 'traveller'
  }
  game.pinChoice = pinChoice.value = stage.pinChoice
  pin.value = game.pin
}

function toggleRide() {
  if (!game.scooterUnlocked || game.phase === 'turn')
    return
  takeOver()
  unlock()
  if (game.toggleRide()) {
    riding.value = game.riding
    interactable.value = game.interactable
  }
}

function rideWhileWalking(event: PointerEvent) {
  if (event.pointerType === 'touch' && !event.isPrimary) {
    event.preventDefault()
    toggleRide()
  }
}

// A second finger doesn't dispatch a click when the first is still steering.
function transformWhileWalking(event: PointerEvent) {
  if (event.pointerType === 'touch' && !event.isPrimary) {
    event.preventDefault()
    transform()
  }
}

function needsForwardTurnAudio() {
  return (game.phase === 'trail' && game.x > stations.threshold - 35)
    || (game.phase === 'turn' && !game.returning)
}

function step(dt: number) {
  if (playTurn && game.time > 1.2) {
    playTurn = false
    game.depart()
  }
  const guide = playback.value
  game.advance(dt, guide ? guide.read(game, Boolean(xiaoyun.value)) : read(), reduced.value)
  sounds.sync(game)
  if (guide?.finished)
    takeOver()
  if (phase.value !== game.phase)
    reset()
  phase.value = game.phase
  const floor = game.floor
  if (game.grounded && Number.isFinite(floor))
    takeoffFloor = floor
  const baseline = game.windborne || !Number.isFinite(floor) ? takeoffFloor : floor
  airborne.value = game.phase === 'trail' && game.y - baseline > 0.65
  atEdge.value = game.atEdge
  nearTrail.value = game.nearTrail
  chapter.value = game.chapter
  form.value = game.form
  pin.value = game.pin
  pinChoice.value = game.pinChoice
  unlocked.value = game.unlocked
  cloudObtained.value = game.cloudObtained
  scooterUnlocked.value = game.scooterUnlocked
  riding.value = game.riding
  choice.value = game.choice
  stayed.value = game.stayed
  inSea.value = game.inSea
  onBirthIsland.value = game.onBirthIsland
  seaNotice.value = game.seaNotice > 0
  activeCity.value = cityIndexAt(game.phase, game.x)
  reachedCity.value = cityIndexAt(game.phase, game.furthest)
  if (
    Math.abs(game.furthest - furthest.value) >= 0.01
    || game.furthest === start
    || game.furthest === stations.yearbook
  ) {
    furthest.value = game.furthest
  }
  const nextTitleVis = titleVisibilityAt(game.x, game.phase)
  if (Math.abs(nextTitleVis - titleVisibility.value) >= 0.005 || nextTitleVis === 0 || nextTitleVis === 1)
    titleVisibility.value = nextTitleVis
  if (entered.value) {
    if (game.x > -95 || game.phase !== 'trail')
      ensureDeferredArt()
    if (!theatreComponent.value && game.x > stations.adv - 25)
      void appPreloader.triggerNow('theatre-chunk')
    if (!todoComponent.value && (game.x > propsX.yunTodo - 25 || game.phase === 'meadow'))
      void appPreloader.triggerNow('todo-chunk')
    if (!yunInvited && (game.x > stations.yun - 45 || game.unlocked || game.phase !== 'trail'))
      void inviteYun()
    if (!turnAudioProximityWarmed && !sounds.muted && needsForwardTurnAudio()) {
      turnAudioProximityWarmed = true
      void sounds.warmTurnAudio()
    }
  }
  const nextCity = activeCity.value
  if (cityBannerTimer > 0) {
    cityBannerTimer = Math.max(0, cityBannerTimer - dt)
    if (!cityBannerTimer)
      cityBanner.value = null
  }
  if (game.time > 0.25 && lastCityIndex !== nextCity) {
    lastCityIndex = nextCity
    const stop = cities[nextCity]
    cityBanner.value = { name: stop.name, years: stop.years }
    cityBannerTimer = 2.6
  }
  nightMode.value = game.nightMode
  nightUnlocked.value = game.furthest >= stations.toggle || game.unlocked
  prizeAmount.value = game.prizeAmount
  prizeLabel.value = game.prizeLabel
  prizeActive.value = game.prizeTimer > 0
  prizeSeq.value = game.prizeSeq
  fanActive.value = game.fanActive
  fanHint.value = game.fanHint > 0
  const fanRatio = game.fanActive ? Math.max(1, game.fanSpeed) / 3 : 0
  if (fanRatio !== lastFanVoiceRatio) {
    lastFanVoiceRatio = fanRatio
    setFanVoiceSpeed(fanRatio)
  }
  if (memories[game.chapter].x !== stations.decision || game.stayed)
    refused.value = false
  posted.value = game.posted && game.x >= stations.envelope
  action.value = game.prompt?.action
  syncInteractable()
  cooked.value = game.x >= stations.cook - 2.55
  let collectedCount = 0
  let badgesChanged = false
  for (let i = 0; i < game.collected.length; i++) {
    if (game.collected[i])
      collectedCount++
    if (game.collected[i] !== earnedBadges.value[i])
      badgesChanged = true
  }
  if (count.value !== collectedCount)
    count.value = collectedCount
  if (badgesChanged)
    earnedBadges.value = [...game.collected]
  location.value = game.landmark
  syncEgg()
  if (!game.eggId && (eggHovered || eggFocused || eggPaused.value))
    clearEggPause()
  boundaryNotice.value = game.boundaryNotice
  if (vital.value !== game.vital)
    vital.value = game.vital
  if (game.vital) {
    const quantizedVital = Math.round(game.vitalTimer * 30) / 30
    const duration = vitalDuration(game.vital)
    if (vitalTimer.value !== quantizedVital && (vitalTimer.value <= duration + 0.05 || quantizedVital < vitalTimer.value))
      vitalTimer.value = quantizedVital
  }
  else if (vitalTimer.value !== 0) {
    vitalTimer.value = 0
  }
  syncTrailVital()
  recovering.value = game.recovering > 0
  found.value = game.found.size
  if (!hasCompleted.value && !usedShortcut && game.phase === 'meadow') {
    hasCompleted.value = true
    markCompleted()
  }
  showTitle.value = meadow.value && !location.value && (game.meadowTime < 3.3 || Math.hypot(game.x - fieldStart, game.z) < 3)
}

function unlock() {
  if (!paused.value && !hidden.value) {
    sounds.unlock()
    sounds.sync(game)
  }
}

function toggleNight() {
  takeOver()
  unlock()
  game.toggleNight()
  nightMode.value = game.nightMode
}

function toggleGradCap() {
  unlock()
  game.toggleGradCap()
}

function togglePuppy() {
  unlock()
  game.togglePuppy()
}

async function startFanTalk() {
  if (fanTalking.value || !game.fanActive)
    return
  takeOver()
  unlock()
  fanTalking.value = true
  fanRecordStartedAt = performance.now()
  fanUsingMic = await startMicRecording(() => {
    void stopFanTalk()
  })
}

async function stopFanTalk() {
  if (!fanTalking.value)
    return
  fanTalking.value = false
  const heldMs = performance.now() - fanRecordStartedAt
  fanAhVisible.value = true
  if (fanUsingMic && heldMs >= 260) {
    const played = await finishMicRecording(game.fanSpeed)
    if (!played)
      await playSynthAh(game.fanSpeed)
  }
  else {
    if (fanUsingMic)
      void finishMicRecording(game.fanSpeed)
    await playSynthAh(game.fanSpeed)
  }
  fanUsingMic = false
  fanAhVisible.value = false
}

function toggleSound() {
  sounds.muted = muted.value = !muted.value
  if (!muted.value) {
    unlock()
    if (entered.value && !turnAudioProximityWarmed && needsForwardTurnAudio()) {
      turnAudioProximityWarmed = true
      void sounds.warmTurnAudio()
    }
    else if (entered.value && !deferHeavy && appPreloader.isDone('turn-audio')) {
      void sounds.warmTurnAudio()
    }
    if (!paused.value && !hidden.value)
      sounds.play('pin')
  }
}

function togglePause() {
  if (!entered.value)
    return
  if (theatreOpen.value) {
    closeTheatre()
    return
  }
  if (todoOpen.value) {
    closeTodo()
    return
  }
  reset()
  paused.value = !paused.value
  if (paused.value) {
    sounds.pause(bagOpen.value ? 'zip' : bookOpen.value ? 'page' : undefined)
    nextTick(() => dialog.value?.showModal())
  }
  else {
    const wasBag = bagOpen.value
    const wasBook = bookOpen.value
    dialog.value?.close()
    bookOpen.value = false
    bagOpen.value = false
    if (document.activeElement instanceof HTMLButtonElement)
      document.activeElement.blur()
    unlock()
    if (wasBag)
      sounds.play('zip')
    else if (wasBook)
      sounds.play('page')
  }
}

function toggleBag() {
  if (!entered.value || hidden.value || bookOpen.value || theatreOpen.value || todoOpen.value)
    return
  if (bagOpen.value) {
    togglePause()
    return
  }
  bagReady.value = false
  bagOpen.value = true
  if (paused.value) {
    sounds.pause('zip')
    nextTick(() => dialog.value?.querySelector('button')?.focus())
  }
  else {
    togglePause()
  }
}

function openBook() {
  if (theatreOpen.value)
    closeTheatre(false)
  if (todoOpen.value)
    closeTodo(false)
  bookOpen.value = true
  if (!paused.value) {
    togglePause()
  }
  else {
    sounds.pause('page')
    nextTick(() => dialog.value?.querySelector('button')?.focus())
  }
}

function travelTo(x: number) {
  ensureDeferredArt(true)
  closeTheatre(false)
  closeTodo(false)
  takeOver()
  sounds.stop()
  trailVital.value = null
  titleSnap.value = true
  game.visit(x)
  furthest.value = game.furthest
  lastCityIndex = cityIndexAt(game.phase, game.x)
  cityBanner.value = null
  cityBannerTimer = 0
  step(0)
  nextTick(() => {
    titleSnap.value = false
  })
}

function visit(x: number) {
  travelTo(x)
  togglePause()
  sounds.play('travel')
}

function jumpToCity(city: typeof cities[number]) {
  if (city.id === 'home' && game.phase === 'meadow')
    return
  travelTo(city.x)
}

function jumpFromPause(i: number) {
  const city = cities[i]
  const jumped = !(city.id === 'home' && game.phase === 'meadow')
  jumpToCity(city)
  togglePause()
  if (jumped)
    sounds.play('travel')
}

function replay(preview: boolean) {
  takeOver()
  sounds.stop()
  trailVital.value = null
  if (preview) {
    usedShortcut = true
    titleSnap.value = true
    game.toEdge()
  }
  else {
    usedShortcut = false
    titleSnap.value = false
    game.restart()
  }
  lastCityIndex = cityIndexAt(game.phase, game.x)
  furthest.value = game.furthest
  cityBanner.value = null
  cityBannerTimer = 0
  step(0)
  if (preview) {
    nextTick(() => {
      titleSnap.value = false
    })
  }
  else {
    titleResetSeq.value++
  }
  togglePause()
}

function skipToMeadow(closePause = false) {
  ensureDeferredArt(true)
  closeTheatre(false)
  closeTodo(false)
  takeOver()
  reset()
  sounds.stop()
  trailVital.value = null
  usedShortcut = true
  titleSnap.value = true
  game.toMeadow(true)
  furthest.value = game.furthest
  lastCityIndex = cityIndexAt(game.phase, game.x)
  cityBanner.value = null
  cityBannerTimer = 0
  step(0)
  nextTick(() => {
    titleSnap.value = false
  })
  if (closePause && paused.value)
    togglePause()
  else
    unlock()
  sounds.play('travel')
}

function depart() {
  takeOver()
  reset()
  unlock()
  game.depart()
  step(0)
}

function returnToTrail() {
  takeOver()
  reset()
  unlock()
  game.returnToTrail()
  step(0)
}

function onIntroBoop() {
  unlock()
  sounds.play('pin')
}

function reload() {
  window.location.reload()
}

// A viewer returning to the tab should not have to dismiss a pause dialog.
function visibility() {
  hidden.value = document.hidden
  if (hidden.value) {
    clearEggPause()
    reset()
    if (theatreOpen.value || todoOpen.value)
      sounds.pause()
    else if (!paused.value && !playback.value)
      togglePause()
    else
      sounds.pause()
  }
  else if (playback.value || theatreOpen.value || todoOpen.value) {
    unlock()
  }
}

function onOnline() {
  if (entered.value && !paused.value && !hidden.value && hasPendingDeferredArt())
    ensureDeferredArt()
}

onMounted(() => {
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('online', onOnline)
})
onUnmounted(() => {
  unmounted = true
  artAbort.abort()
  stopIntroTimers()
  appPreloader.dispose()
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('online', onOnline)
  disposeFanVoice()
  sounds.dispose()
})
</script>

<template>
  <main
    class="journey" :class="{ ready, entered, turning, airborne, meadow, 'in-home': inHome, paused, 'night': nightMode, 'packing': bagOpen, 'has-actions': (unlocked || cloudObtained || scooterUnlocked) && !turning && !playback }" :data-phase="phase" :data-form="form" :data-riding="riding ? '1' : undefined" :data-mode="playback ? 'watch' : 'play'"
    :data-night="nightMode ? '1' : undefined"
    :data-pin="isYun ? pin : undefined" aria-label="云游记" @contextmenu.prevent @pointerdown.capture="unlock"
    @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up"
  >
    <div v-if="art && !failed" class="scene">
      <World
        ref="world" :art="art" :game="game" :quality="quality" :xiaoyun="xiaoyun" :entered="entered" :paused="paused || hidden || !entered" :bag-open="bagOpen"
        :color-reveal="colorReveal" :watching="!!playback" :reduced="reduced" @step="step" @ready="onReady"
        @open-bag="toggleBag" @bag-ready="bagReady = true" @error="error"
      />
    </div>

    <IntroLoading
      v-if="introPhase !== 'entered'"
      :phase="introPhase"
      :mode="introMode"
      :fold="fold"
      :loaded="textureLoaded"
      :total="textureTotal"
      :elapsed-ms="elapsedMs"
      :failed="failed"
      :offline="offline"
      :target-rect="targetRect"
      @retry="reload"
      @boop="onIntroBoop"
    />

    <template v-if="worldReady && !failed">
      <div class="landscape" @pointerdown="down($event, 'look')" />
      <div v-if="inHome && !cleanCapture" class="home-pill" role="status">
        05 · 广州 · 自己的小家
      </div>
      <header v-else-if="!inHome && !bareCapture" class="narrative" :class="{ ending: meadow, hidden: turning || (meadow && !showTitle) }">
        <h1>
          <template v-if="meadow">
            <img :src="lettering" :alt="essay">
            <UnfinishedSeal class="ending-seal" variant="sky" size="md" />
            <svg class="contrail" viewBox="0 0 216 91" aria-hidden="true">
              <path stroke-width="2.6" stroke-dasharray="8 7" d="M3 82c60 11 97-16 95-32s-32-12-26 4c7 21 57 9 90-16" />
              <path stroke-width="3.2" stroke-linejoin="round" d="M154 21 209 6 188 39 154 21Zm55-15-39 24v11l9-7" />
            </svg>
          </template>
          <TitleCalligraphy
            v-else
            ref="titleRef"
            :progress="titleProgress"
            :visibility="titleVisibility"
            :reduced="reduced"
            :replay-seq="titleReplaySeq"
            :reset-seq="titleResetSeq"
            :snap="titleSnap"
          />
        </h1>
        <p v-if="meadow" class="ending-motto">
          向右，然后向前 · 非确定无限状态机
        </p>
        <div v-if="!meadow" class="memory" aria-live="polite">
          <div :key="memory.text" class="lines">
            <h2>
              <a
                v-if="memory.href" :href="memory.href" target="_blank" rel="noopener noreferrer"
                class="memory-link" @pointerdown.stop
              >
                {{ memory.title }}<span class="memory-link-arrow" aria-hidden="true">↗</span>
              </a>
              <template v-else>
                {{ memory.title }}
              </template>
            </h2>
            <p>{{ memory.text }}</p>
            <div v-if="showDecision" class="decision-choices" role="group" aria-label="2015 年的选择">
              <button
                type="button" class="decision-btn locked" :class="{ shake: refusedTick > 0 }"
                :data-shake="refusedTick % 2" aria-disabled="true" @pointerdown.stop @click="tryGo"
              >
                {{ narrativeCopy.decision.tryGo }}
              </button>
              <button type="button" class="decision-btn stay" @pointerdown.stop @click="chooseStay">
                {{ narrativeCopy.decision.stay }}
              </button>
            </div>
            <p v-if="showDecision && refused" class="decision-whisper" role="status">
              {{ narrativeCopy.decision.whisper }}
            </p>
            <button v-if="memories[chapter].x === stations.yearbook && !atEdge" class="read-year" type="button" @click="openBook">
              翻开年终手记 →
            </button>
          </div>
        </div>
      </header>
      <div v-if="cityBanner && !turning && !bareCapture" :key="cityBanner.name" class="city-banner" role="status">
        <strong>{{ cityBanner.name }}</strong>
        <span>{{ cityBanner.years }}</span>
      </div>
      <VitalsToast
        v-if="activeVital && !turning && !bagOpen && !bareCapture"
        :moment="activeVital" :elapsed="activeVitalTimer" :reduced="reduced" :meadow="meadow"
      />
      <PrizePop
        v-if="prizeActive && !turning && !openWorld && !bareCapture"
        :key="prizeSeq"
        :seq="prizeSeq"
        :amount="prizeAmount"
        :label="prizeLabel"
        :extras="prizeAmount === 7000 ? openSourceBonusPrizes : undefined"
        :reduced="reduced"
      />

      <nav v-if="!cleanCapture" class="tools" aria-label="游戏选项">
        <div v-if="!openWorld && !turning" class="score" :aria-label="`已收集 ${count} 枚 GitHub 成就，共 ${stars.length} 枚`">
          <span class="score-badges" aria-hidden="true">
            <img
              v-for="(badge, i) in badgeAssets"
              :key="badge.id"
              :data-badge="badge.id"
              :src="badge.src"
              :title="badge.label"
              :class="{ earned: earnedBadges[i] }"
              class="score-badge"
              alt=""
            >
          </span>
          <span class="score-count">{{ count }} / {{ stars.length }}</span>
        </div>
        <button class="round" type="button" aria-label="打开背包" aria-keyshortcuts="B" title="背包 · B" @click="toggleBag">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path d="M10 6V5a4 3 0 0 1 8 0v1M5 23V12q0-6 6-6h6q6 0 6 6v11q0 2-2 2H7q-2 0-2-2ZM8 15h12m-10 0-1 4" />
          </svg>
        </button>
        <button type="button" class="round journal-link" aria-label="2026 年终手记" title="2026 年终手记" @click="openBook">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path d="M14 8q-4-4-11-2v16q7-2 11 1 4-3 11-1V6Q18 4 14 8v15" />
            <path d="M19 6v7l2-2 2 1V6" fill="currentColor" stroke="none" />
          </svg>
          <span>2026 手记</span>
        </button>
        <button
          v-if="nightUnlocked" class="round night-toggle" type="button"
          :aria-label="nightMode ? '切换到白天' : '切换到夜晚'"
          :title="nightMode ? '切回白天' : '切到夜晚'"
          @mousedown.prevent @click="toggleNight"
        >
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path v-if="nightMode" d="M14 5v3m0 12v3M5 14h3m12 0h3m-15.4-6.4 2.1 2.1m9.6 9.6 2.1 2.1m0-13.8-2.1 2.1M9.7 18.3l-2.1 2.1M14 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" />
            <path v-else d="M21 17.5A8 8 0 1 1 10.5 7a6.5 6.5 0 0 0 10.5 10.5Z" />
          </svg>
        </button>
        <button class="round" type="button" :aria-label="muted ? '打开声音' : '关闭声音'" @mousedown.prevent @click="toggleSound">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path fill="currentColor" stroke="none" d="M2 11q0-1.5 1.5-1.5H8l6-5q1.8-1 1.8 1v17q0 2-1.8 1l-6-5H3.5Q2 18.5 2 17Z" />
            <path v-if="muted" d="m20 11 6 6m0-6-6 6" />
            <path v-else d="M19.5 9.5a6 6 0 0 1 0 9M22 5.8a10.3 10.3 0 0 1 0 16.4" />
          </svg>
        </button>
        <button class="round pause-control" type="button" aria-label="暂停" aria-keyshortcuts="Escape" title="暂停 · Esc" @mousedown.prevent @click="togglePause">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <path stroke-width="4.7" d="M9 7v14M19 7v14" />
          </svg>
        </button>
        <div v-if="(unlocked || cloudObtained || scooterUnlocked) && !turning && !playback" class="quick-actions">
          <button
            v-if="unlocked" class="transform" type="button" aria-keyshortcuts="F"
            :disabled="!xiaoyun && !unavailable" @pointerdown="transformWhileWalking" @mousedown.prevent @click="transform"
          >
            <span aria-hidden="true" class="key">F</span>
            {{ unavailable ? '重试加载小云' : !xiaoyun ? '小云赶来中…' : isYun ? '变回云游君' : '变身小云' }}
          </button>
          <button
            v-if="cloudObtained" class="transform cloud-form" :class="{ active: isCloud }" type="button" aria-keyshortcuts="V"
            @mousedown.prevent @click="toggleCloudForm"
          >
            <span aria-hidden="true" class="key">V</span>
            {{ isCloud ? '变回人物' : '变身云朵吉祥物' }}
          </button>
          <button
            v-if="scooterUnlocked && !inHome" class="ride" :class="{ active: riding }" type="button" aria-keyshortcuts="R"
            @pointerdown="rideWhileWalking" @mousedown.prevent @click="toggleRide"
          >
            <span aria-hidden="true" class="key">R</span>
            {{ riding ? '下车步行' : '骑电动车' }}
          </button>
          <HairpinPicker v-if="isYun" :choice="pinChoice" :pin="pin" @change="selectPin" />
        </div>
      </nav>

      <div v-if="(location || recovering || fanHint) && !bareCapture" class="postcard" role="status">
        <template v-if="location">
          <h2>{{ location.title }}</h2>
          <p>{{ location.text }}</p>
          <a
            v-if="location.id === 'house'" :href="homeVideoUrl" target="_blank" rel="noopener noreferrer"
            class="video-link" @pointerdown.stop
          >
            看五个家的 B 站视频 ↗
          </a>
        </template>
        <p v-else-if="fanHint">
          {{ narrativeCopy.fanHint }}
        </p>
        <p v-else-if="recovering">
          {{ narrativeCopy.recovering }}
        </p>
      </div>
      <div v-if="fanAhVisible && !turning && !meadow && !bareCapture" class="fan-ah-bubble" role="status">
        啊—啊—啊—啊——
      </div>
      <footer v-if="!turning && !theatreOpen && !todoOpen && !cleanCapture" class="controls">
        <div v-if="showBottomDock" class="bottom-dock" :class="{ 'with-action': Boolean(action) }">
          <div
            v-if="egg"
            class="egg-toast"
            :class="{ 'paused': eggPaused, 'couplet-toast': Boolean(egg.couplet) }"
            :style="egg.couplet ? {
              '--couplet-ink': egg.couplet.ink,
              '--couplet-accent': egg.couplet.accent,
              '--couplet-paper': egg.couplet.paper,
              '--couplet-paper-deep': egg.couplet.paperDeep,
            } : undefined"
            role="status"
            @pointerenter="onEggPointerEnter"
            @pointerleave="onEggPointerLeave"
            @focusin="onEggFocusIn"
            @focusout="onEggFocusOut"
          >
            <div class="egg-toast-head">
              <h3>{{ egg.title }}</h3>
              <button
                type="button"
                class="egg-close"
                aria-label="收起提示"
                :title="eggPaused ? '放飞收起（悬停已暂停倒计时）' : '放飞收起'"
                @pointerdown.stop
                @mousedown.prevent
                @click="dismissEgg"
              >
                <svg viewBox="0 0 36 36" aria-hidden="true">
                  <circle class="egg-close-track" cx="18" cy="18" r="15" />
                  <circle
                    class="egg-close-progress"
                    cx="18"
                    cy="18"
                    r="15"
                    transform="rotate(-90 18 18)"
                    :stroke-dasharray="eggRingCircumference"
                    :stroke-dashoffset="eggRingCircumference * (1 - eggProgress)"
                  />
                  <path class="egg-close-cross" d="M13.5 13.5 22.5 22.5M22.5 13.5 13.5 22.5" />
                  <path class="egg-close-plane" d="M11 16.75 25 12.75 19.5 23.25 16.5 20.25 14.5 22.25v-3.5Zm3.5 2 10.5-6-8.5 7.5" />
                </svg>
              </button>
            </div>
            <p>{{ egg.text }}</p>
            <a
              v-if="egg.href" :href="egg.href" target="_blank" rel="noopener noreferrer"
              class="video-link" @pointerdown.stop
            >
              {{ egg.hrefLabel ?? '查看详情 ↗' }}
            </a>
          </div>
          <div v-if="meadow && !egg && !location && boundaryNote" class="egg-toast worldline-toast" role="status">
            <h3>{{ boundaryNote.title }}</h3>
            <p>{{ boundaryNote.text }}</p>
          </div>
          <div v-if="!playback && !atEdge && interactable" class="interact-group" :class="{ subdued: Boolean(egg) && !egg?.couplet }">
            <button
              ref="interactBtn" type="button" class="interact" aria-keyshortcuts="E"
              @pointerdown.stop @mousedown.prevent @click="interact"
            >
              <span aria-hidden="true" class="key">E</span>
              <span>{{ interactable.label }}</span>
            </button>
            <button
              v-if="interactable.id === 'electricFan' && fanActive"
              type="button" class="interact fan-talk" :class="{ talking: fanTalking }"
              @pointerdown.stop.prevent="startFanTalk"
              @pointerup.stop="stopFanTalk"
              @pointercancel.stop="stopFanTalk"
              @pointerleave="fanTalking && stopFanTalk()"
            >
              <span>{{ fanTalking ? '松手听回放…' : '按住对风扇说「啊——」' }}</span>
            </button>
          </div>
        </div>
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
        <template v-else-if="!openWorld">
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
          <button
            v-if="hasCompleted" type="button" class="watch skip-to-end"
            title="已跑完过一次，一键直达 3D 旷野" @mousedown.prevent @click="skipToMeadow()"
          >
            <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 4.5 9.5 9 3 13.5ZM10 4.5 16.5 9 10 13.5Z" fill="currentColor" stroke="none" /></svg>
            直达旷野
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
          <button v-if="inHome" type="button" class="watch backtrack" title="走出小家，回到旷野" @mousedown.prevent @click="exitHome">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12" /></svg>
            走出小家
          </button>
          <button v-else-if="nearTrail" type="button" class="watch backtrack" title="走回山路，切回横版" @mousedown.prevent @click="returnToTrail">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12" /></svg>
            回看山路
          </button>
          <span v-else class="touch-hint">拖动环顾</span>
          <button type="button" class="touch-jump" @pointerdown.prevent="down($event, 'jump')">
            跳跃
          </button>
        </template>
      </footer>
      <component
        :is="theatreComponent"
        v-if="theatreOpen && theatreComponent && theatreStatus === 'ready'"
        v-show="theatreVisible"
        :context="theatreContext" :active="theatreVisible"
        @cue="handleTheatreCue" @reconcile="reconcileTheatre" @sound="handleTheatreSound" @close="closeTheatre()"
      />
      <section
        v-else-if="theatreVisible"
        class="theatre-fallback" role="status" @pointerdown.stop
      >
        <p>{{ theatreStatus === 'error' ? '剧场剧本加载失败，可以重试或先继续旅程。' : '正在布置 ADV.JS 剧场…' }}</p>
        <div class="theatre-fallback__actions">
          <button v-if="theatreStatus === 'error'" type="button" @click="openTheatreOverlay">
            重试
          </button>
          <button type="button" @click="closeTheatre()">
            关闭
          </button>
        </div>
      </section>
      <component
        :is="todoComponent"
        v-if="todoOpen && todoComponent && todoStatus === 'ready'"
        v-show="todoVisible"
        :active="todoVisible" :reduced="reduced"
        @check="handleTodoCheck" @sound="handleTodoSound" @close="closeTodo()"
      />
      <section
        v-else-if="todoVisible"
        class="theatre-fallback" role="status" @pointerdown.stop
      >
        <p>{{ todoStatus === 'error' ? '云待办清单加载失败，可以重试或先继续旅程。' : '正在打开云待办清单…' }}</p>
        <div class="theatre-fallback__actions">
          <button v-if="todoStatus === 'error'" type="button" @click="openTodoOverlay(todoSource)">
            重试
          </button>
          <button type="button" @click="closeTodo()">
            关闭
          </button>
        </div>
      </section>
    </template>

    <dialog
      ref="dialog" :class="{ 'journal-dialog': bookOpen, 'bag-dialog': bagOpen, 'pause-dialog': !bookOpen && !bagOpen, 'opening': bagOpen && !bagReady }"
      :aria-labelledby="bagOpen ? 'bag-title' : bookOpen ? 'journal-title' : 'pause-title'" @cancel.prevent="togglePause"
    >
      <Backpack v-if="bagOpen" :game="game" @close="togglePause" @visit="visit" @toggle-grad-cap="toggleGradCap" @toggle-puppy="togglePuppy" @toggle-cloud-form="toggleCloudForm" />
      <Yearbook v-else-if="bookOpen" @close="togglePause" @visit="visit" />
      <PauseMenu
        v-else
        v-model:reduced="reduced"
        v-model:music-muted="musicMuted"
        v-model:color-reveal="colorReveal"
        :meadow="meadow"
        :turning="turning"
        :has-completed="hasCompleted"
        :count="count"
        :stars-total="stars.length"
        :found="found"
        :landmarks-total="landmarks.length"
        :cities="cities"
        :active-city="activeCity"
        :reached-city="reachedCity"
        :night-mode="nightMode"
        @resume="togglePause"
        @open-bag="toggleBag"
        @open-book="openBook"
        @watch-from-start="watch(true)"
        @skip-to-meadow="skipToMeadow(true)"
        @replay="replay"
        @jump-city="jumpFromPause"
        @toggle-night="toggleNight"
      />
    </dialog>
  </main>
</template>
