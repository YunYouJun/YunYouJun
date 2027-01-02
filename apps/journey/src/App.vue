<script setup lang="ts">
import type { Texture } from 'three'
import type { Component, ComponentPublicInstance } from 'vue'
import type { HairpinChoice } from './game/hairpins'
import type { IntroPhase } from './game/intro'
import type { Form, Phase } from './game/journey'
import type { VitalMoment, WorldlineEdgeId } from './game/level'
import type { ActiveLyric, LyricTrackId } from './game/lyrics'
import type { PaperPlaneMessage } from './game/paperPlane'
import type { FrameAnchors, StoryCardUserMode } from './game/screenLayout'
import type { PersonaId } from './game/ticket'
import type { JourneyScriptProgress } from './story/journeyScript'
import type { TheatreContext, TheatreCue, TheatreStageState } from './story/theatre'
import type { Art, StagedArt } from './world/textures'
import type { Xiaoyun } from './world/xiaoyun'
import { computed, nextTick, onErrorCaptured, onMounted, onUnmounted, ref, shallowRef, watch as vueWatch, watchEffect } from 'vue'
import lettering from './art/essay.svg'
import ghArctic from './art/gh-arctic.webp'
import ghPullShark from './art/gh-pull-shark.webp'
import ghStarstruck from './art/gh-starstruck.webp'
import Backpack from './components/Backpack.vue'
import HairpinPicker from './components/HairpinPicker.vue'
import HudLinkChip from './components/hud/HudLinkChip.vue'
import MemoryCard from './components/hud/MemoryCard.vue'
import StoryCard from './components/hud/StoryCard.vue'
import IntroLoading from './components/IntroLoading.vue'
import JourneyTicket from './components/JourneyTicket.vue'
import LyricBar from './components/LyricBar.vue'
import PauseMenu from './components/PauseMenu.vue'
import PrizePop from './components/PrizePop.vue'
import SpatialHud from './components/SpatialHud.vue'
import TitleCalligraphy from './components/TitleCalligraphy.vue'
import UnfinishedSeal from './components/UnfinishedSeal.vue'
import VitalsToast from './components/VitalsToast.vue'
import Yearbook from './components/Yearbook.vue'
import { Autoplay } from './game/autoplay'
import { titleProgressAt, titleVisibilityAt } from './game/calligraphy'
import { disposeFanVoice, finishMicRecording, playSynthAh, setFanVoiceSpeed, startMicRecording } from './game/fanVoice'
import { choices } from './game/hairpins'
import { useInput } from './game/input'
import { compute3dOrigamiFold, computeFoldProgress, computeIntroHoldDelayMs, INTRO_3D_MAX_TOTAL_HOLD_MS, introLeaveDurationMs, resolveIntroMode, shouldPauseForIntroChoice } from './game/intro'
import { Journey } from './game/journey'
import { cities, cityIndexAt, decisionWhisperAt, essay, fieldStart, gradHollow, ground, homeInteractSpots, homeVideoUrl, landmarks, meadowTodoSpot, memories, narrativeCopy, propsX, resolveMemory, resolveXiaoyunNote, stars, stations, storyStops, vitalDuration, worldlineCopy } from './game/level'
import { lyricTracks, resolveLyricAt } from './game/lyrics'
import { parsePaperPlaneHash } from './game/paperPlane'
import { resolveEggDisplay, resolveHudReadingState } from './game/screenLayout'
import { Sounds } from './game/sound'
import { buildJourneyTicket, nextPersonaId } from './game/ticket'
import { CRITICAL_ART_KEYS, DEFERRED_ART_KEYS, TOTAL_ART_KEYS } from './world/artKeys'
import { IdlePreloader, shouldDeferHeavyPrefetch } from './world/preloader'
import { detectQuality } from './world/quality'

interface WorldHandle {
  pickBag: (x: number, y: number) => void
  uploadTexture: (texture: Texture) => void
}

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
  ['hotpot', propsX.hotpot - 0.4],
  ['yunlefun', propsX.yunlefun - 0.78],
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
  ['cockroach', propsX.gzCockroach - 0.32],
  ['wechatprops', propsX.wxIcons],
  ['eva', stations.maintain + 1.1],
  ['valley', propsX.hospital - 0.8],
  ['hospital', storyStops.hospital],
  ['scooter', storyStops.scooter],
  ['ride', storyStops.scooter],
  ['aicodex', propsX.aiCodexClaude],
  ['puppy', propsX.puppy - 0.5],
  ['aigemini', propsX.aiGemini],
  ['akui', propsX.akui - 0.55],
  ['yuntodo', propsX.yunTodo - 0.48],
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
  game.x = meadowTodoSpot.x - 0.35
  game.z = meadowTodoSpot.z - 1.95
  game.y = ground(game.x, game.z)
  game.yaw = Math.atan2(meadowTodoSpot.x - game.x, -(meadowTodoSpot.z - game.z)) - 0.58
  game.pitch = 0.16
  game.facing = Math.atan2(meadowTodoSpot.x - game.x, meadowTodoSpot.z - game.z)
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
const world = shallowRef<WorldHandle>()
const worldComponent = shallowRef<Component>()
const introPlane3dComponent = shallowRef<Component>()
const introPlane3dFailed = ref(false)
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
const ticketOpen = ref(false)
const ticketFromPlace = ref('')
const ticketWishDraft = ref('')
const ticketWishTouched = ref(false)
const ticketIncludeWish = ref(false)
const ticketPersonaOverride = ref<PersonaId | undefined>()
const incomingPlane = shallowRef<PaperPlaneMessage | null>(
  preview || cleanCapture ? null : parsePaperPlaneHash(window.location.hash),
)
const incomingModalOpen = ref(false)
const incomingModalUnwrapped = ref(false)
const wishActive = ref(false)
const wishText = ref('')
const wishProgress = ref(0)
const wishSeq = ref(0)
const latestWishText = ref('')
const wishesLaunched = ref(0)
const refusedDecisionCount = ref(0)
const everFrozeRiver = ref(false)
const everTransformedYun = ref(false)
const seaFound = ref(false)
const birthSeen = ref(false)
const pokedCount = ref(0)
const worldline = ref(game.divergenceValue)
const journeySeconds = ref(0)
const spatialHud = ref<InstanceType<typeof SpatialHud>>()
const storyCardRef = shallowRef<InstanceType<typeof StoryCard> | null>(null)
const toolsRef = ref<HTMLElement>()
const toolsRowRef = ref<HTMLElement>()
const quickActionsRef = ref<HTMLElement>()
const narrativeRef = ref<HTMLElement>()
const titleRef = ref<InstanceType<typeof TitleCalligraphy>>()
const vitalsRef = ref<InstanceType<typeof VitalsToast>>()
const coarseQuery = matchMedia('(pointer: coarse)')
const viewportWidth = shallowRef(window.innerWidth)
const viewportHeight = shallowRef(window.innerHeight)
const coarsePointer = shallowRef(coarseQuery.matches)
const toolsBottomPx = shallowRef<number | undefined>(undefined)
const toolsRowBottomPx = shallowRef<number | undefined>(undefined)
const quickActionsWidthPx = shallowRef<number | undefined>(undefined)
const narrativeRightPx = shallowRef<number | undefined>(undefined)
const narrativeBottomPx = shallowRef<number | undefined>(undefined)
const heroHeadBucketY = shallowRef<number | null>(null)
let hudResizeObserver: ResizeObserver | null = null
let stopHudObserveWatch: (() => void) | null = null
let stickThumbEl: HTMLElement | null = null
const worldReady = ref(false)
const ready = worldReady
const failed = ref(false)
const offline = window.location.protocol === 'file:'
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = ref(motionQuery.matches)
const introPreview = preview === 'intro'
const rawFoldParam = introPreview && query.has('fold') ? Number(query.get('fold')) : Number.NaN
const fixedIntroFold = Number.isFinite(rawFoldParam) ? Math.min(1, Math.max(0, rawFoldParam)) : null
const introMode = resolveIntroMode({
  preview: Boolean(preview) && !introPreview,
  autoplay: Boolean(playback.value),
  reduced: reduced.value,
})
const effectiveIntroMode = computed(() => reduced.value ? 'reduced' : introMode)
const awaitingChoice = computed(() => shouldPauseForIntroChoice({
  preview: Boolean(preview),
  autoplay: query.get('autoplay') === '1',
  introPreview,
  cleanCapture,
  hasIncomingPlane: Boolean(incomingPlane.value),
}))
const introPhase = ref<IntroPhase>(fixedIntroFold !== null ? (fixedIntroFold >= 1 ? 'ready' : 'folding') : 'paper')
const entered = computed(() => introPhase.value === 'entered')
const textureLoaded = ref(0)
const textureTotal = ref(preview && !introPreview ? TOTAL_ART_KEYS : CRITICAL_ART_KEYS.length)
const elapsedMs = ref(0)
const fold = ref(fixedIntroFold ?? 0)
const origamiFold = ref(fixedIntroFold ?? 0.14)
const plane3dReadyAt = ref<number | null>(null)
let plane3dSeedFold = fixedIntroFold ?? 0.14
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
const lyricsKey = 'yunyoujun:journey:lyrics:v1'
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
function readLyricsEnabled() {
  try {
    return window.localStorage.getItem(lyricsKey) !== '0'
  }
  catch {
    return true
  }
}
function saveLyricsEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(lyricsKey, enabled ? '1' : '0')
  }
  catch {}
}
const lyricsEnabled = ref(readLyricsEnabled())
watchEffect(() => saveLyricsEnabled(lyricsEnabled.value))
const lyricBarRef = ref<InstanceType<typeof LyricBar> | null>(null)
const activeLyric = shallowRef<ActiveLyric | null>(null)
const lyricDucked = ref(false)
const nowPlayingTrackId = ref<LyricTrackId | null>(null)
const nowPlaying = computed(() =>
  nowPlayingTrackId.value
    ? { title: lyricTracks[nowPlayingTrackId.value].title, artist: lyricTracks[nowPlayingTrackId.value].artist }
    : null,
)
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
let pendingTitleReplay = false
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
const egg = shallowRef(game.egg)
const eggId = ref<Journey['eggId']>(game.eggId)
const eggProgress = shallowRef(game.eggProgress)
let latestEggProgress = game.eggProgress
const eggPaused = shallowRef(false)
const storyUserMode = shallowRef<StoryCardUserMode>('auto')
let eggHovered = false
let eggFocused = false

function bindStoryCardRef(el: Element | ComponentPublicInstance | null) {
  const inst = el && typeof el === 'object' && 'setProgress' in el
    ? (el as InstanceType<typeof StoryCard>)
    : null
  storyCardRef.value = inst
  if (inst)
    inst.setProgress(latestEggProgress)
}

function syncEggPause() {
  const pausedNow = Boolean(game.eggId) && (eggHovered || eggFocused || storyUserMode.value === 'expanded')
  game.eggPaused = pausedNow
  eggPaused.value = pausedNow
}

function clearEggPause() {
  eggHovered = false
  eggFocused = false
  storyUserMode.value = 'auto'
  syncEggPause()
}

function expandStoryCard() {
  storyUserMode.value = 'expanded'
  syncEggPause()
}

function collapseStoryCard() {
  storyUserMode.value = 'compact'
  eggFocused = false
  syncEggPause()
}

function dismissEgg() {
  eggHovered = false
  eggFocused = false
  storyUserMode.value = 'auto'
  game.dismissEgg()
  egg.value = undefined
  eggId.value = null
  latestEggProgress = 0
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
const theatreScriptProgress = computed<JourneyScriptProgress>(() => ({
  furthestX: furthest.value,
  completed: openWorld.value || hasCompleted.value,
  seaFound: seaFound.value,
  birthSeen: birthSeen.value,
}))
const turning = computed(() => phase.value === 'turn')
const theatreVisible = computed(() => theatreOpen.value && !paused.value && !hidden.value && !turning.value)
const todoVisible = computed(() => todoOpen.value && !paused.value && !hidden.value && !turning.value)
const ticketVisible = computed(() => ticketOpen.value && !paused.value && !hidden.value && !turning.value)
const ticketData = computed(() => buildJourneyTicket({
  activeSeconds: journeySeconds.value,
  refusedDecisionCount: refusedDecisionCount.value,
  choice: choice.value,
  manualChoice: game.manualChoice,
  manualHospitalOpened: game.manualHospitalOpened,
  manualPuppyAdopted: game.manualPuppyAdopted,
  everBacktracked: game.everBacktracked,
  fromPlace: ticketFromPlace.value,
  includeWish: ticketIncludeWish.value,
  personaOverrideId: ticketPersonaOverride.value,
  everFrozeRiver: everFrozeRiver.value,
  puppyAdopted: game.puppyAdopted,
  everTransformedYun: everTransformedYun.value,
  cloudObtained: cloudObtained.value,
  scooterUnlocked: scooterUnlocked.value,
  seaFound: seaFound.value,
  birthSeen: birthSeen.value,
  pokedCount: pokedCount.value,
  starsEarned: count.value,
  starsTotal: stars.length,
  landmarksFound: found.value,
  landmarksTotal: landmarks.length,
  worldline: worldline.value,
  wishesLaunched: wishesLaunched.value,
  latestWish: ticketWishTouched.value ? ticketWishDraft.value.trim() : (ticketWishDraft.value.trim() || latestWishText.value),
  reachedMeadow: openWorld.value || hasCompleted.value,
}))
const isHospitalQuiet = computed(() =>
  phase.value === 'trail' && memories[chapter.value]?.x === stations.hospital && !atEdge.value,
)
const isYun = computed(() => form.value === 'xiaoyun')
const isCloud = computed(() => form.value === 'cloud')
const boundaryNote = computed(() =>
  boundaryNotice.value ? worldlineCopy[boundaryNotice.value][form.value] : undefined,
)
const eggDisplay = computed(() => resolveEggDisplay(egg.value, eggId.value))
const showWorldInteract = computed(() =>
  !turning.value
  && !theatreOpen.value
  && !todoOpen.value
  && !ticketOpen.value
  && !cleanCapture
  && !bagOpen.value
  && !playback.value
  && !atEdge.value
  && Boolean(interactable.value),
)
const speechContent = computed(() => {
  if (egg.value && eggDisplay.value?.mode === 'bubble')
    return { kind: 'egg' as const, title: egg.value.title, text: egg.value.text }
  if (meadow.value && !egg.value && !location.value && boundaryNote.value)
    return { kind: 'worldline' as const, title: boundaryNote.value.title, text: boundaryNote.value.text }
  return null
})
const showSpeechCloud = computed(() =>
  !turning.value
  && !theatreOpen.value
  && !todoOpen.value
  && !ticketOpen.value
  && !bareCapture
  && !bagOpen.value
  && Boolean(speechContent.value),
)
const showStoryCard = computed(() =>
  !turning.value
  && !theatreOpen.value
  && !todoOpen.value
  && !ticketOpen.value
  && !bareCapture
  && !bagOpen.value
  && Boolean(egg.value && eggDisplay.value?.mode === 'card'),
)
const interactSubdued = computed(() =>
  Boolean(egg.value)
  && interactable.value?.id !== 'couplets'
  && interactable.value?.id !== 'electricFan',
)

const showWish = computed(() =>
  wishActive.value && Boolean(wishText.value) && !turning.value && !bareCapture && !bagOpen.value && !ticketOpen.value,
)
const showDecision = computed(() =>
  !meadow.value
  && !turning.value
  && !atEdge.value
  && !isYun.value
  && memories[chapter.value].x === stations.decision
  && !stayed.value,
)
const showYearbookCta = computed(() =>
  !meadow.value && memories[chapter.value].x === stations.yearbook && !atEdge.value,
)
const hasQuickActions = computed(() =>
  (unlocked.value || cloudObtained.value || scooterUnlocked.value) && !turning.value && !playback.value,
)
const hasMandatoryMemoryControls = computed(() => showDecision.value || showYearbookCta.value)
const hudReading = computed(() => resolveHudReadingState({
  viewportWidth: viewportWidth.value,
  viewportHeight: viewportHeight.value,
  coarsePointer: coarsePointer.value,
  meadow: meadow.value,
  inHome: inHome.value,
  playback: Boolean(playback.value),
  showStoryCard: showStoryCard.value,
  storyCategory: eggDisplay.value?.category ?? null,
  storyUserMode: storyUserMode.value,
  hasMandatoryMemoryControls: hasMandatoryMemoryControls.value,
  hasQuickActions: hasQuickActions.value,
  toolsBottom: toolsBottomPx.value,
  toolsRowBottom: toolsRowBottomPx.value,
  quickActionsWidth: quickActionsWidthPx.value,
  narrativeRight: narrativeRightPx.value,
  heroHeadY: heroHeadBucketY.value,
}))
function handleFrameAnchors(anchors: FrameAnchors) {
  const wishP = game.wishTimer > 0 && game.wishDuration > 0
    ? Math.min(1, Math.max(0, 1 - game.wishTimer / game.wishDuration))
    : 0
  const avoidRect = !meadow.value
    && !inHome.value
    && !turning.value
    && !hudReading.value.yieldMemory
    && narrativeRightPx.value != null
    && narrativeBottomPx.value != null
    ? { right: narrativeRightPx.value, bottom: narrativeBottomPx.value }
    : null
  spatialHud.value?.updateAnchors(anchors, wishP, avoidRect)
  if (anchors.hero.visible && Number.isFinite(anchors.hero.y)) {
    const bucket = Math.round(anchors.hero.y / 24) * 24
    if (heroHeadBucketY.value === null || Math.abs(bucket - heroHeadBucketY.value) >= 24)
      heroHeadBucketY.value = bucket
  }
  else if (heroHeadBucketY.value !== null) {
    heroHeadBucketY.value = null
  }
}
const canCollapseStoryCard = computed(() =>
  hudReading.value.storyMode === 'expanded'
  && (
    hasMandatoryMemoryControls.value
    || (Boolean(playback.value) && eggDisplay.value?.category === 'achievement')
    || (hudReading.value.compactViewport && !meadow.value && !inHome.value)
  ),
)
const journeyHudStyle = computed(() => {
  const vars: Record<string, string> = {}
  if (toolsBottomPx.value != null)
    vars['--hud-tools-bottom'] = `${Math.round(toolsBottomPx.value)}px`
  if (toolsRowBottomPx.value != null)
    vars['--hud-tools-row-bottom'] = `${Math.round(toolsRowBottomPx.value)}px`
  if (quickActionsWidthPx.value != null)
    vars['--hud-actions-offset'] = `${Math.round(quickActionsWidthPx.value + 14)}px`
  return vars
})
vueWatch([showStoryCard, showSpeechCloud, () => eggDisplay.value?.mode], ([card, bubble]) => {
  if (card)
    eggProgress.value = game.eggProgress
  if (!card && !bubble && (eggHovered || eggFocused || storyUserMode.value !== 'auto' || eggPaused.value))
    clearEggPause()
})
vueWatch(() => eggDisplay.value?.mode, (next, prev) => {
  if (prev && next !== prev && (eggHovered || eggFocused || storyUserMode.value !== 'auto'))
    clearEggPause()
})
const activeVital = computed(() =>
  meadow.value
    ? (vital.value?.id === 'home' ? vital.value : null)
    : (!atEdge.value ? trailVital.value : null),
)
const activeVitalTimer = computed(() =>
  meadow.value ? vitalTimer.value : trailVitalTimer.value,
)
const lyricVisible = computed(() =>
  lyricsEnabled.value
  && Boolean(activeLyric.value)
  && !lyricDucked.value
  && entered.value
  && !muted.value
  && !musicMuted.value
  && !paused.value
  && !hidden.value
  && !cleanCapture
  && !bareCapture
  && !bagOpen.value
  && !bookOpen.value
  && !theatreOpen.value
  && !todoOpen.value
  && !ticketOpen.value
  && !showStoryCard.value
  && !showSpeechCloud.value
  && !fanTalking.value
  && !fanAhVisible.value
  && !cityBanner.value
  && !location.value
  && !recovering.value
  && !fanHint.value
  && !activeVital.value,
)
const memoryState = computed(() => ({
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
const memory = computed(() => resolveMemory({ ...memoryState.value, isYun: false }))
const yunNote = computed(() => resolveXiaoyunNote(memoryState.value))
const directions = [
  { label: 'W', action: 'up', name: '向前' },
  { label: 'A', action: 'left', name: '向左' },
  { label: 'S', action: 'down', name: '向后' },
  { label: 'D', action: 'right', name: '向右' },
] as const
const { read, reset, down, move, up, stick, pressed } = useInput(game, {
  active: () => entered.value && !paused.value && !hidden.value && !theatreOpen.value && !todoOpen.value && !ticketOpen.value,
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
  onStick: (x, y) => {
    if (stickThumbEl)
      stickThumbEl.style.transform = `translate3d(${x * 80}%,${y * 80}%,0)`
  },
})

function bindStickThumb(el: Element | ComponentPublicInstance | null) {
  stickThumbEl = el instanceof HTMLElement ? el : null
  if (stickThumbEl)
    stickThumbEl.style.transform = `translate3d(${stick.x * 80}%,${stick.y * 80}%,0)`
}

function takeOver() {
  playback.value = undefined
  playTurn = false
}

function syncTrailVital() {
  if (game.vital && game.vital.id !== 'home') {
    const changed = trailVital.value !== game.vital
    const quantized = Math.round(game.vitalTimer * 30) / 30
    if (changed) {
      trailVital.value = game.vital
      trailVitalTimer.value = quantized
    }
    else if (!meadow.value) {
      vitalsRef.value?.setElapsed(quantized)
    }
  }
  else if (trailVital.value) {
    if (game.phase !== 'trail' || memories[game.chapter].x !== trailVital.value.x || game.time === 0)
      trailVital.value = null
    else
      vitalsRef.value?.setElapsed(vitalDuration(trailVital.value))
  }
}

function syncInteractable() {
  const next = game.interactable
  const prev = interactable.value
  if (next?.id !== prev?.id || next?.label !== prev?.label || next?.x !== prev?.x)
    interactable.value = next
}

function syncEgg() {
  if (eggId.value !== game.eggId) {
    eggId.value = game.eggId
    eggProgress.value = game.eggProgress
    storyUserMode.value = 'auto'
    syncEggPause()
  }
  const next = game.egg
  const prev = egg.value
  if (
    next?.title !== prev?.title
    || next?.text !== prev?.text
    || next?.href !== prev?.href
    || next?.hrefLabel !== prev?.hrefLabel
    || next?.links !== prev?.links
    || next?.couplet?.ink !== prev?.couplet?.ink
  ) {
    egg.value = next
  }
  latestEggProgress = game.eggProgress
  storyCardRef.value?.setProgress(latestEggProgress)
}

function resetTicketState() {
  ticketFromPlace.value = ''
  ticketWishDraft.value = ''
  ticketWishTouched.value = false
  ticketIncludeWish.value = false
  ticketPersonaOverride.value = undefined
}

function watch(fromStart: boolean) {
  reset()
  takeOver()
  if (fromStart) {
    sounds.stop()
    activeLyric.value = null
    trailVital.value = null
    resetTicketState()
    pendingTitleReplay = false
    game.restart()
    furthest.value = game.furthest
    titleVisibility.value = titleVisibilityAt(game.x, game.phase)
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
  if (fixedIntroFold !== null) {
    fold.value = fixedIntroFold
    origamiFold.value = fixedIntroFold
    introPhase.value = fixedIntroFold >= 1 ? 'ready' : 'folding'
    return
  }
  const activeMode = effectiveIntroMode.value
  const ratio = textureTotal.value > 0 ? textureLoaded.value / textureTotal.value : 0
  const loadFold = computeFoldProgress(ratio, elapsed, worldReady.value, activeMode)
  fold.value = loadFold
  if (plane3dReadyAt.value !== null && !reduced.value) {
    const next3d = compute3dOrigamiFold(now - plane3dReadyAt.value, loadFold, worldReady.value, activeMode)
    origamiFold.value = Math.max(plane3dSeedFold, origamiFold.value, next3d)
  }
  else {
    origamiFold.value = activeMode === 'reduced' ? Math.max(origamiFold.value, loadFold) : Math.max(0.14, origamiFold.value)
  }
  if (!worldReady.value && textureLoaded.value > 0 && introPhase.value === 'paper')
    introPhase.value = 'folding'
  if (introPhase.value !== 'leaving')
    introRaf = requestAnimationFrame(tickIntro)
}

function scheduleLeaveHold() {
  if (unmounted || failed.value || entered.value || introPreview || introPhase.value === 'leaving')
    return
  if (holdTimer) {
    window.clearTimeout(holdTimer)
    holdTimer = 0
  }
  const now = performance.now()
  const delay = computeIntroHoldDelayMs({
    elapsedMs: now - introStartAt,
    plane3dReadyElapsedMs: plane3dReadyAt.value !== null ? now - plane3dReadyAt.value : null,
    mode: effectiveIntroMode.value,
  })
  if (delay <= 0) {
    if (awaitingChoice.value) {
      fold.value = 1
      origamiFold.value = 1
      if (introRaf) {
        cancelAnimationFrame(introRaf)
        introRaf = 0
      }
      return
    }
    void beginLeave()
  }
  else {
    holdTimer = window.setTimeout(() => {
      if (awaitingChoice.value) {
        fold.value = 1
        origamiFold.value = 1
        if (introRaf) {
          cancelAnimationFrame(introRaf)
          introRaf = 0
        }
        return
      }
      void beginLeave()
    }, delay)
  }
}

function handleIntroChoice(choiceMode: 'watch' | 'play') {
  unlock()
  if (choiceMode === 'watch') {
    sounds.muted = muted.value = false
    playback.value = new Autoplay(game)
  }
  else {
    playback.value = undefined
  }
  void beginLeave()
}

function onPlane3dReady() {
  if (unmounted || failed.value || reduced.value || introPhase.value === 'leaving' || introPhase.value === 'entered')
    return
  const now = performance.now()
  if (fixedIntroFold === null && !introPreview && now - introStartAt >= INTRO_3D_MAX_TOTAL_HOLD_MS) {
    onPlane3dFallback()
    return
  }
  plane3dReadyAt.value = now
  if (fixedIntroFold === null) {
    plane3dSeedFold = Math.max(plane3dSeedFold, origamiFold.value)
    origamiFold.value = Math.max(
      plane3dSeedFold,
      compute3dOrigamiFold(0, fold.value, worldReady.value, effectiveIntroMode.value),
    )
  }
  if (worldReady.value && !introPreview && introPhase.value === 'ready')
    scheduleLeaveHold()
}

function onPlane3dFallback() {
  if (introPlane3dFailed.value)
    return
  introPlane3dFailed.value = true
  plane3dReadyAt.value = null
  if (worldReady.value && !introPreview && introPhase.value === 'ready')
    scheduleLeaveHold()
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
  sounds.setReadingMode(theatreOpen.value || todoOpen.value || showStoryCard.value)
  sounds.setVoiceDuck(fanTalking.value || fanAhVisible.value)
})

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
  origamiFold.value = 1
  const duration = introLeaveDurationMs(effectiveIntroMode.value)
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
if (!reduced.value && !failed.value && (introMode === 'full' || introMode === 'autoplay' || introPreview)) {
  void import('./components/IntroPlane3D.vue')
    .then((mod) => {
      if (unmounted || failed.value || reduced.value || introPlane3dFailed.value || introPhase.value === 'leaving' || introPhase.value === 'entered')
        return
      introPlane3dComponent.value = mod.default
    })
    .catch(() => {
      onPlane3dFallback()
    })
}
import('./components/World.vue')
  .then((mod) => {
    if (unmounted || failed.value)
      return
    worldComponent.value = mod.default
  })
  .catch(error)
import('./world/textures')
  .then(({ loadArtStaged }) => {
    if (unmounted || failed.value)
      return null
    return loadArtStaged({
      onProgress: (loaded, total) => {
        if (unmounted || failed.value)
          return
        textureLoaded.value = loaded
        textureTotal.value = total
        if (fixedIntroFold === null && introPhase.value === 'paper')
          introPhase.value = 'folding'
      },
      anisotropy: quality.anisotropy,
      eagerAll: Boolean(preview && !introPreview),
    })
  })
  .then((staged) => {
    if (!staged || unmounted || failed.value)
      return
    loadDeferredArt = staged.loadDeferred
    art.value = staged.art
  })
  .catch(error)

function onReady() {
  if (worldReady.value || failed.value)
    return
  worldReady.value = true
  if (fixedIntroFold === null)
    introPhase.value = 'ready'
  if (introPreview)
    return
  if (preview === 'turn') {
    turnAudioProximityWarmed = true
    void sounds.preloadTurnAudio()
  }
  if (preview === 'xiaoyun')
    void inviteYun(true)
  scheduleLeaveHold()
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
  game.recordRefusedDecision()
  refusedDecisionCount.value = game.refusedDecisionCount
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
      spatialHud.value?.focusInteract()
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
      spatialHud.value?.focusInteract()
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

function openTicket() {
  reset()
  unlock()
  sounds.play('page')
  journeySeconds.value = Math.floor(game.time)
  ticketOpen.value = true
}

function closeTicket(restoreFocus = true) {
  if (!ticketOpen.value)
    return
  if (!paused.value && !hidden.value)
    sounds.play('page')
  ticketOpen.value = false
  if (restoreFocus) {
    nextTick(() => {
      spatialHud.value?.focusInteract()
    })
  }
}

function openTicketFromTodo() {
  closeTodo(false)
  openTicket()
}

function openTicketFromPause() {
  if (paused.value)
    togglePause()
  openTicket()
}

function openTicketFromYearbook() {
  if (paused.value)
    togglePause()
  openTicket()
}

function cycleTicketPersona() {
  ticketPersonaOverride.value = nextPersonaId(ticketData.value.personaId)
}

function handleUpdateTicketWish(value: string) {
  ticketWishTouched.value = true
  ticketWishDraft.value = value
  ticketIncludeWish.value = Boolean(value.trim())
}

function openTodoFromTicket() {
  closeTicket(false)
  void openTodoOverlay(openWorld.value ? 'meadowTodo' : 'yunTodo')
}

function handleLaunchWish(text: string) {
  unlock()
  if (game.launchWish(text)) {
    wishText.value = game.wishText
    wishSeq.value = game.wishSeq
    wishActive.value = true
    wishProgress.value = 0
    latestWishText.value = game.wishText
    ticketWishDraft.value = game.wishText
    ticketWishTouched.value = false
    ticketIncludeWish.value = false
    wishesLaunched.value = game.wishesLaunched
  }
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
    if (hit === 'galacean') {
      if (hudReading.value.yieldMemory || hudReading.value.collapseTitle)
        pendingTitleReplay = true
      else
        titleReplaySeq.value++
    }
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
    game.choice = game.manualChoice = choice.value = cue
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
  if (stage.routeChoice === 'sky' || stage.routeChoice === 'path')
    game.manualChoice = stage.routeChoice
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

function syncLyrics() {
  const pb = sounds.getLyricPlayback()
  if (!pb) {
    if (activeLyric.value !== null)
      activeLyric.value = null
    if (lyricDucked.value)
      lyricDucked.value = false
    if (!paused.value && (muted.value || musicMuted.value || (game.phase !== 'trail' && game.phase !== 'turn')))
      nowPlayingTrackId.value = null
    return
  }
  if (nowPlayingTrackId.value !== pb.trackId)
    nowPlayingTrackId.value = pb.trackId
  if (lyricDucked.value !== pb.fadingOut)
    lyricDucked.value = pb.fadingOut
  const next = resolveLyricAt(pb.trackId, pb.currentTime)
  if (next?.key !== activeLyric.value?.key)
    activeLyric.value = next
  lyricBarRef.value?.syncTime(pb.currentTime)
}

function disableLyrics() {
  lyricsEnabled.value = false
  sounds.play('tick')
}

function step(dt: number) {
  if (playTurn && game.time > 1.2) {
    playTurn = false
    game.depart()
  }
  const guide = playback.value
  game.advance(dt, guide ? guide.read(game, Boolean(xiaoyun.value)) : read(), reduced.value, Boolean(guide))
  sounds.sync(game)
  syncLyrics()
  if (guide?.finished)
    takeOver()
  if (phase.value !== game.phase) {
    reset()
    furthest.value = game.furthest
    titleVisibility.value = titleVisibilityAt(game.x, game.phase)
  }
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
  const nextTitleVis = titleVisibilityAt(game.x, game.phase)
  titleRef.value?.syncLive(game.furthest, game.phase, nextTitleVis)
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
  if (vital.value !== game.vital) {
    vital.value = game.vital
    vitalTimer.value = game.vital ? Math.round(game.vitalTimer * 30) / 30 : 0
  }
  else if (game.vital && meadow.value) {
    const quantizedVital = Math.round(game.vitalTimer * 30) / 30
    vitalsRef.value?.setElapsed(quantizedVital)
  }
  else if (!game.vital && vitalTimer.value !== 0) {
    vitalTimer.value = 0
  }
  syncTrailVital()
  recovering.value = game.recovering > 0
  found.value = game.found.size
  if (refusedDecisionCount.value !== game.refusedDecisionCount)
    refusedDecisionCount.value = game.refusedDecisionCount
  if (everFrozeRiver.value !== game.everFrozeRiver)
    everFrozeRiver.value = game.everFrozeRiver
  if (everTransformedYun.value !== game.everTransformedYun)
    everTransformedYun.value = game.everTransformedYun
  if (seaFound.value !== game.seaFound)
    seaFound.value = game.seaFound
  if (birthSeen.value !== game.birthSeen)
    birthSeen.value = game.birthSeen
  if (pokedCount.value !== game.pokes.size)
    pokedCount.value = game.pokes.size
  if (wishesLaunched.value !== game.wishesLaunched)
    wishesLaunched.value = game.wishesLaunched
  if (game.wishText && latestWishText.value !== game.wishText)
    latestWishText.value = game.wishText
  const nextWorldline = game.divergenceValue
  if (worldline.value !== nextWorldline)
    worldline.value = nextWorldline
  if (ticketOpen.value) {
    const roundedSeconds = Math.floor(game.time)
    if (journeySeconds.value !== roundedSeconds)
      journeySeconds.value = roundedSeconds
  }
  const nextWishActive = game.wishTimer > 0 && Boolean(game.wishText)
  if (wishActive.value !== nextWishActive)
    wishActive.value = nextWishActive
  if (nextWishActive && wishText.value !== game.wishText)
    wishText.value = game.wishText
  if (!hasCompleted.value && !usedShortcut && game.phase === 'meadow') {
    hasCompleted.value = true
    markCompleted()
  }
  showTitle.value = meadow.value && !location.value && (game.meadowTime < 3.3 || Math.hypot(game.x - fieldStart, game.z) < 3)
}

function unlock() {
  if (!paused.value && !hidden.value)
    sounds.unlockGesture(game)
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
  if (ticketOpen.value) {
    closeTicket()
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
  if (!entered.value || hidden.value || bookOpen.value || theatreOpen.value || todoOpen.value || ticketOpen.value)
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
  if (ticketOpen.value)
    closeTicket(false)
  journeySeconds.value = Math.floor(game.time)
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
  activeLyric.value = null
  trailVital.value = null
  titleSnap.value = true
  game.visit(x)
  furthest.value = game.furthest
  titleVisibility.value = titleVisibilityAt(game.x, game.phase)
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
  activeLyric.value = null
  trailVital.value = null
  if (preview) {
    usedShortcut = true
    titleSnap.value = true
    game.toEdge()
  }
  else {
    usedShortcut = false
    titleSnap.value = false
    resetTicketState()
    pendingTitleReplay = false
    game.restart()
  }
  lastCityIndex = cityIndexAt(game.phase, game.x)
  furthest.value = game.furthest
  titleVisibility.value = titleVisibilityAt(game.x, game.phase)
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
  activeLyric.value = null
  trailVital.value = null
  usedShortcut = true
  titleSnap.value = true
  game.toMeadow(true)
  furthest.value = game.furthest
  titleVisibility.value = titleVisibilityAt(game.x, game.phase)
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
    if (theatreOpen.value || todoOpen.value || ticketOpen.value)
      sounds.pause()
    else if (!paused.value && !playback.value)
      togglePause()
    else
      sounds.pause()
  }
  else if (playback.value || theatreOpen.value || todoOpen.value || ticketOpen.value) {
    unlock()
  }
}

function onHashChange() {
  if (preview || cleanCapture)
    return
  const next = parsePaperPlaneHash(window.location.hash)
  if (!next)
    return
  incomingPlane.value = next
  if (entered.value) {
    incomingModalUnwrapped.value = false
    incomingModalOpen.value = true
    sounds.play('pin')
  }
}

function closeIncomingModal() {
  incomingModalOpen.value = false
}

function unwrapIncomingModal() {
  incomingModalUnwrapped.value = true
  unlock()
  sounds.play('pin')
}

function onOnline() {
  if (entered.value && !paused.value && !hidden.value && hasPendingDeferredArt())
    ensureDeferredArt()
}

function onMotionChange(event: MediaQueryListEvent) {
  reduced.value = event.matches
  if (event.matches) {
    plane3dReadyAt.value = null
    if (worldReady.value && !introPreview && introPhase.value === 'ready')
      scheduleLeaveHold()
  }
}

vueWatch(
  () => [hudReading.value.yieldMemory, hudReading.value.collapseTitle, meadow.value, inHome.value] as const,
  ([yielded, collapsed, isMeadow, isHome]) => {
    if (pendingTitleReplay && !yielded && !collapsed && !isMeadow && !isHome) {
      pendingTitleReplay = false
      void nextTick(() => {
        titleReplaySeq.value++
      })
    }
  },
)

function measureHudChrome() {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
  coarsePointer.value = coarseQuery.matches
  const toolsRect = toolsRef.value?.getBoundingClientRect()
  toolsBottomPx.value = toolsRect && toolsRect.height > 0 ? toolsRect.bottom + 8 : undefined
  const rowRect = toolsRowRef.value?.getBoundingClientRect()
  toolsRowBottomPx.value = rowRect && rowRect.height > 0 ? rowRect.bottom + 10 : undefined
  const actionsRect = quickActionsRef.value?.getBoundingClientRect()
  quickActionsWidthPx.value = actionsRect && actionsRect.width > 0 ? actionsRect.width : undefined
  if (meadow.value || inHome.value) {
    narrativeRightPx.value = undefined
    narrativeBottomPx.value = undefined
  }
  else {
    const el = narrativeRef.value
    if (el && !el.classList.contains('hidden') && !el.classList.contains('is-yielded')) {
      const narrativeRect = el.getBoundingClientRect()
      narrativeRightPx.value = narrativeRect.width > 0 ? narrativeRect.right : undefined
      narrativeBottomPx.value = narrativeRect.height > 0 ? narrativeRect.bottom : undefined
    }
    else {
      narrativeRightPx.value = undefined
      narrativeBottomPx.value = undefined
    }
  }
}

function onViewportResize() {
  measureHudChrome()
}

function onCoarseChange(event: MediaQueryListEvent) {
  coarsePointer.value = event.matches
  measureHudChrome()
}

vueWatch([toolsRef, toolsRowRef, quickActionsRef, narrativeRef, hasQuickActions, entered, meadow, inHome, chapter, isYun, showDecision, showYearbookCta, hudReading], () => {
  void nextTick(measureHudChrome)
})

onMounted(() => {
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('online', onOnline)
  window.addEventListener('hashchange', onHashChange)
  window.addEventListener('resize', onViewportResize)
  motionQuery.addEventListener('change', onMotionChange)
  coarseQuery.addEventListener('change', onCoarseChange)
  if (typeof ResizeObserver === 'function') {
    hudResizeObserver = new ResizeObserver(measureHudChrome)
    stopHudObserveWatch = vueWatch([toolsRef, toolsRowRef, quickActionsRef, narrativeRef], (els, _prev, onCleanup) => {
      for (const el of els) {
        if (el)
          hudResizeObserver?.observe(el)
      }
      onCleanup(() => {
        for (const el of els) {
          if (el)
            hudResizeObserver?.unobserve(el)
        }
      })
    }, { immediate: true })
  }
  measureHudChrome()
})
onUnmounted(() => {
  unmounted = true
  artAbort.abort()
  stopIntroTimers()
  appPreloader.dispose()
  stopHudObserveWatch?.()
  stopHudObserveWatch = null
  hudResizeObserver?.disconnect()
  hudResizeObserver = null
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('online', onOnline)
  window.removeEventListener('hashchange', onHashChange)
  window.removeEventListener('resize', onViewportResize)
  motionQuery.removeEventListener('change', onMotionChange)
  coarseQuery.removeEventListener('change', onCoarseChange)
  disposeFanVoice()
  sounds.dispose()
})
</script>

<template>
  <main
    class="journey"
    :class="{ ready, entered, turning, airborne, meadow, 'in-home': inHome, paused, 'night': nightMode, 'packing': bagOpen, 'has-actions': hasQuickActions }"
    :style="journeyHudStyle"
    :data-phase="phase" :data-form="form" :data-riding="riding ? '1' : undefined" :data-mode="playback ? 'watch' : 'play'"
    :data-night="nightMode ? '1' : undefined"
    :data-egg="showStoryCard ? eggId : undefined"
    :data-pin="isYun ? pin : undefined" aria-label="云游记" @contextmenu.prevent @pointerdown.capture="unlock"
    @pointerup.capture="($event.pointerType === 'touch' || $event.pointerType === 'pen') && unlock()"
    @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up"
  >
    <div v-if="worldComponent && art && !failed" class="scene">
      <component
        :is="worldComponent"
        ref="world" :art="art" :game="game" :quality="quality" :xiaoyun="xiaoyun" :entered="entered" :paused="paused || hidden || !entered" :bag-open="bagOpen"
        :color-reveal="colorReveal" :watching="!!playback" :reduced="reduced" :on-anchors="handleFrameAnchors" @step="step" @ready="onReady"
        @open-bag="toggleBag" @bag-ready="bagReady = true" @error="error"
      />
    </div>

    <IntroLoading
      v-if="introPhase !== 'entered'"
      :phase="introPhase"
      :mode="effectiveIntroMode"
      :fold="fold"
      :origami-fold="origamiFold"
      :loaded="textureLoaded"
      :total="textureTotal"
      :elapsed-ms="elapsedMs"
      :failed="failed"
      :offline="offline"
      :reduced="reduced"
      :awaiting-choice="awaitingChoice"
      :incoming-plane="incomingPlane"
      :is-mobile="quality.mobile"
      :plane3d-component="introPlane3dFailed ? undefined : introPlane3dComponent"
      :target-rect="targetRect"
      @retry="reload"
      @boop="onIntroBoop"
      @choose="handleIntroChoice"
      @plane3d-ready="onPlane3dReady"
      @plane3d-fallback="onPlane3dFallback"
    />

    <template v-if="worldReady && !failed">
      <div class="landscape" @pointerdown="down($event, 'look')" />
      <div v-if="inHome && !cleanCapture" class="home-pill" role="status">
        05 · 广州 · 自己的小家
      </div>
      <div
        v-if="!bareCapture"
        class="reading-hud"
        :data-compact-viewport="hudReading.compactViewport ? '1' : undefined"
        :data-story-dock="hudReading.storyDock"
        :data-story-mode="hudReading.storyMode"
      >
        <header
          v-if="!inHome"
          ref="narrativeRef"
          class="narrative"
          :class="{
            'ending': meadow,
            'hidden': turning || (meadow && (!showTitle || (hudReading.storyDock === 'reading-slot' && hudReading.storyMode === 'expanded'))),
            'is-title-collapsed': entered && !meadow && hudReading.collapseTitle,
            'is-yielded': hudReading.yieldMemory,
          }"
        >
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
            向右，然后向前
          </p>
          <MemoryCard
            v-if="!meadow && !hudReading.yieldMemory"
            :memory="memory"
            :yun-note="yunNote"
            :reduced="reduced"
            :show-decision="showDecision"
            :refused="refused"
            :refused-tick="refusedTick"
            :refused-whisper="decisionWhisperAt(refusedDecisionCount)"
            :try-go-label="narrativeCopy.decision.tryGo"
            :stay-label="narrativeCopy.decision.stay"
            :show-yearbook="showYearbookCta"
            @try-go="tryGo"
            @choose-stay="chooseStay"
            @open-book="openBook"
          />
        </header>
        <StoryCard
          v-if="showStoryCard && egg && eggDisplay && hudReading.storyMode !== 'hidden'"
          :ref="bindStoryCardRef"
          :egg="egg"
          :display="eggDisplay"
          :mode="hudReading.storyMode"
          :dock="hudReading.storyDock"
          :paused="eggPaused"
          :can-collapse="canCollapseStoryCard"
          :initial-progress="eggProgress"
          @dismiss="dismissEgg"
          @expand="expandStoryCard"
          @collapse="collapseStoryCard"
          @pointer-enter="onEggPointerEnter"
          @pointer-leave="onEggPointerLeave"
          @focus-in="onEggFocusIn"
          @focus-out="onEggFocusOut"
        />
      </div>
      <div v-if="cityBanner && !turning && !bareCapture" :key="cityBanner.name" class="city-banner" role="status">
        <strong>{{ cityBanner.name }}</strong>
        <span>{{ cityBanner.years }}</span>
      </div>
      <VitalsToast
        v-if="activeVital && !turning && !bagOpen && !bareCapture"
        ref="vitalsRef"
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

      <nav v-if="!cleanCapture" ref="toolsRef" class="tools" aria-label="游戏选项">
        <div ref="toolsRowRef" class="tools-row">
          <div v-if="!openWorld && !turning && !isHospitalQuiet" class="score" :aria-label="`已收集 ${count} 枚 GitHub 成就，共 ${stars.length} 枚`">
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
        </div>
        <div v-if="hasQuickActions" ref="quickActionsRef" class="quick-actions">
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
          <button
            v-if="openWorld || hasCompleted" class="transform ticket-pill" type="button"
            @mousedown.prevent @click="openTicket"
          >
            <svg viewBox="0 0 32 27" aria-hidden="true">
              <path fill="currentColor" stroke="none" d="M0 13L32 0 22 27 13 18 27 4 9 16Z M10 19L14 22 10 26Z" />
            </svg>
            旅途纪念票
          </button>
          <HairpinPicker v-if="isYun" :choice="pinChoice" :pin="pin" @change="selectPin" />
        </div>
      </nav>

      <div v-if="(location || recovering || fanHint) && !bareCapture && !hudReading.suppressPostcard" class="postcard" role="status">
        <template v-if="location">
          <h2>{{ location.title }}</h2>
          <p>{{ location.text }}</p>
          <HudLinkChip
            v-if="location.id === 'house'"
            :href="homeVideoUrl"
            variant="accent"
            class="postcard-link"
          >
            看五个家的 B 站视频 ↗
          </HudLinkChip>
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
      <SpatialHud
        ref="spatialHud"
        :form="form"
        :show-world-interact="showWorldInteract"
        :interactable="interactable"
        :interact-subdued="interactSubdued"
        :fan-active="fanActive"
        :fan-talking="fanTalking"
        :show-speech-cloud="showSpeechCloud"
        :speech-content="speechContent"
        :egg-paused="eggPaused"
        :show-wish="showWish"
        :wish-seq="wishSeq"
        :wish-text="wishText"
        :wish-progress="wishProgress"
        @interact="interact"
        @start-fan-talk="startFanTalk"
        @stop-fan-talk="stopFanTalk"
        @dismiss-egg="dismissEgg"
        @egg-pointer-enter="onEggPointerEnter"
        @egg-pointer-leave="onEggPointerLeave"
        @egg-focus-in="onEggFocusIn"
        @egg-focus-out="onEggFocusOut"
      />
      <LyricBar
        ref="lyricBarRef"
        :lyric="activeLyric"
        :visible="lyricVisible"
        :turning="turning"
        :night-mode="nightMode"
        :reduced="reduced"
        :has-action="Boolean(action) && !playback && !openWorld && !atEdge"
        @disable="disableLyrics"
      />
      <footer v-if="!turning && !theatreOpen && !todoOpen && !ticketOpen && !cleanCapture" class="controls">
        <div v-if="playback" class="watching">
          <span v-if="!meadow" class="track" aria-hidden="true"><i :style="{ width: `${(chapter + 1) / memories.length * 100}%` }" /></span>
          <button class="watch" type="button" @mousedown.prevent @click="takeOver">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8q4 0 5 6l1 4c.6 3-2.2 4-4 2l-3-3H9l-3 3c-2 2-4.6 1-4-2l1-4q1-6 5-6ZM6 11.5h4M8 9.5v4m7.5-2h0m2-2h0" /></svg>
            自己玩
          </button>
        </div>
        <button v-else-if="atEdge" class="depart" type="button" aria-label="往前看看" aria-keyshortcuts="ArrowUp W" @click="depart">
          <span class="key">↑</span> 往前看看
        </button>
        <template v-else-if="!openWorld">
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
          <div class="play-keys">
            <div class="cluster arrows">
              <button type="button" tabindex="-1" class="key" :class="{ pressed: pressed.has('left') }" aria-label="向左" @pointerdown.prevent="down($event, 'left')">
                ←
              </button>
              <button type="button" tabindex="-1" class="key" :class="{ pressed: pressed.has('right') }" aria-label="向右" @pointerdown.prevent="down($event, 'right')">
                →
              </button>
              <span>移动</span>
            </div>
            <button type="button" tabindex="-1" class="cluster jump" :class="{ pressed: pressed.has('jump') || pressed.has('up') }" @pointerdown.prevent="down($event, 'jump')">
              <span class="key space">Space</span>
              <span class="jump-label">跳跃</span>
              <span v-if="action" class="action">{{ action }}</span>
            </button>
          </div>
        </template>
        <template v-else>
          <div class="cluster keys">
            <button
              v-for="key in directions" :key="key.label" type="button" tabindex="-1" class="key"
              :class="{ pressed: pressed.has(key.action) }" :aria-label="key.name" @pointerdown.prevent="down($event, key.action)"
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
            <span :ref="bindStickThumb" />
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
          <button type="button" class="touch-jump" :class="{ pressed: pressed.has('jump') }" @pointerdown.prevent="down($event, 'jump')">
            跳跃
          </button>
        </template>
      </footer>
      <component
        :is="theatreComponent"
        v-if="theatreOpen && theatreComponent && theatreStatus === 'ready'"
        v-show="theatreVisible"
        :context="theatreContext" :script-progress="theatreScriptProgress" :active="theatreVisible"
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
        @check="handleTodoCheck" @launch-wish="handleLaunchWish" @open-ticket="openTicketFromTodo" @sound="handleTodoSound" @close="closeTodo()"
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
      <JourneyTicket
        v-if="ticketOpen"
        v-show="ticketVisible"
        :ticket="ticketData"
        :from-place="ticketFromPlace"
        :wish-text="ticketWishDraft"
        :include-wish="ticketIncludeWish"
        :active="ticketVisible"
        :reduced="reduced"
        @update-from="ticketFromPlace = $event"
        @update-wish="handleUpdateTicketWish"
        @update-include-wish="ticketIncludeWish = $event"
        @cycle-persona="cycleTicketPersona"
        @sound="handleTheatreSound"
        @open-todo="openTodoFromTicket"
        @close="closeTicket()"
      />
      <div
        v-if="incomingModalOpen && incomingPlane"
        class="incoming-plane-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="收到一架纸飞机"
        @pointerdown.stop
        @click.self="closeIncomingModal"
      >
        <section class="incoming-plane-card">
          <template v-if="!incomingModalUnwrapped">
            <h3>{{ incomingPlane.from ? `来自「${incomingPlane.from}」的纸飞机` : '有人给你折了一架纸飞机' }}</h3>
            <p>飞了这么远，纸倒没怎么皱。</p>
            <div class="incoming-plane-actions">
              <button type="button" class="incoming-btn is-primary" @click="unwrapIncomingModal">
                拆开看看
              </button>
              <button type="button" class="incoming-btn" @click="closeIncomingModal">
                稍后再看
              </button>
            </div>
          </template>
          <template v-else>
            <p class="incoming-plane-text">
              {{ incomingPlane.text }}
            </p>
            <p v-if="incomingPlane.from" class="incoming-plane-from">
              —— {{ incomingPlane.from }}
            </p>
            <div class="incoming-plane-actions">
              <button type="button" class="incoming-btn is-primary" @click="closeIncomingModal">
                收下这架纸飞机
              </button>
            </div>
          </template>
        </section>
      </div>
    </template>

    <dialog
      ref="dialog" :class="{ 'journal-dialog': bookOpen, 'bag-dialog': bagOpen, 'pause-dialog': !bookOpen && !bagOpen, 'opening': bagOpen && !bagReady }"
      :aria-labelledby="bagOpen ? 'bag-title' : bookOpen ? 'journal-title' : 'pause-title'" @cancel.prevent="togglePause"
    >
      <Backpack v-if="bagOpen" :game="game" @close="togglePause" @visit="visit" @toggle-grad-cap="toggleGradCap" @toggle-puppy="togglePuppy" @toggle-cloud-form="toggleCloudForm" />
      <Yearbook v-else-if="bookOpen" :ticket="ticketData" :reduced="reduced" @close="togglePause" @visit="visit" @open-ticket="openTicketFromYearbook" />
      <PauseMenu
        v-else
        v-model:reduced="reduced"
        v-model:music-muted="musicMuted"
        v-model:lyrics-enabled="lyricsEnabled"
        v-model:color-reveal="colorReveal"
        :now-playing="nowPlaying"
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
        @open-ticket="openTicketFromPause"
        @watch-from-start="watch(true)"
        @skip-to-meadow="skipToMeadow(true)"
        @replay="replay"
        @jump-city="jumpFromPause"
        @toggle-night="toggleNight"
      />
    </dialog>
  </main>
</template>
