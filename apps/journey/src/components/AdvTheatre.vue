<script setup lang="ts">
import type { JourneyScriptProgress } from '../story/journeyScript'
import type { TheatreContext, TheatreController, TheatreCue, TheatreFrame, TheatreStageState } from '../story/theatre'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { buildJourneyScript } from '../story/journeyScript'
import { createTheatreController } from '../story/theatre'
import theatreProgram from '../story/theatre.adv.md'
import rawSource from '../story/theatre.adv.md?raw'

const props = withDefaults(defineProps<{
  context: TheatreContext
  active?: boolean
  scriptProgress?: JourneyScriptProgress
}>(), {
  active: true,
  scriptProgress: () => ({
    furthestX: Number.NEGATIVE_INFINITY,
    completed: false,
    seaFound: false,
    birthSeen: false,
  }),
})
const emit = defineEmits<{
  cue: [cue: TheatreCue]
  reconcile: [stage: TheatreStageState]
  sound: [kind: 'tick' | 'pin']
  close: []
}>()

const controller = shallowRef<TheatreController>()
const frame = shallowRef<TheatreFrame>()
const canBack = ref(false)
const canRestore = ref(false)
const hasManualSave = ref(false)
const showSource = ref(false)
const sourceTab = ref<'journey' | 'theatre'>('journey')
const showSpoilers = ref(false)
const notice = ref('')
const error = ref('')
const dialogRef = ref<HTMLElement>()
const bodyRef = ref<HTMLElement>()
let noticeTimer: number | undefined
let cueFired = false

const journeyScript = computed(() => buildJourneyScript({
  ...props.scriptProgress,
  includeSpoilers: showSpoilers.value,
}))
const activeSource = computed(() =>
  sourceTab.value === 'journey' ? journeyScript.value.source : rawSource,
)
const activeSourceLabel = computed(() =>
  sourceTab.value === 'journey' ? 'journey.adv.md 源码' : 'theatre.adv.md 源码',
)

async function copySource() {
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(activeSource.value)
    flash('已复制剧本')
  }
  catch {
    flash('复制失败，请手动选中复制')
  }
}

function flash(text: string) {
  notice.value = text
  window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => {
    notice.value = ''
  }, 1800)
}

async function focusCurrentControl() {
  await nextTick()
  const activeEl = document.activeElement
  const insideDialog = activeEl instanceof Node && dialogRef.value?.contains(activeEl)
  if (!insideDialog || !document.body.contains(activeEl)) {
    const primary = bodyRef.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    ;(primary ?? dialogRef.value)?.focus({ preventScroll: true })
  }
}

async function applyState(
  state: ReturnType<TheatreController['state']>,
  moveFocus = false,
) {
  frame.value = state.frame
  canBack.value = state.canBack
  canRestore.value = state.canRestore
  hasManualSave.value = state.hasManualSave
  if (state.frame.kind === 'end') {
    emit('close')
    return
  }
  if (!moveFocus)
    return
  await focusCurrentControl()
}

async function advance() {
  const active = controller.value
  if (!active || !props.active || frame.value?.kind === 'choice')
    return
  emit('sound', 'tick')
  await applyState(await active.next(), true)
}

async function pick(id: string) {
  const active = controller.value
  if (!active || !props.active)
    return
  cueFired = false
  const next = await active.choose(id)
  if (!cueFired)
    emit('sound', 'pin')
  await applyState(next, true)
}

function goBack() {
  const active = controller.value
  if (!active || !active.state().canBack)
    return
  emit('sound', 'tick')
  void applyState(active.back(), true)
  flash('已回退一步')
}

function saveSlot() {
  const active = controller.value
  if (!active)
    return
  emit('sound', 'pin')
  void applyState(active.saveManual(), false)
  flash('已存档')
}

function loadSlot() {
  const active = controller.value
  if (!active)
    return
  const result = active.restoreSave()
  if (!result)
    return
  emit('sound', 'pin')
  void applyState(result, true)
  flash(result.usedManual ? '已读取存档' : '已回到分岔口')
}

function onKeydown(event: KeyboardEvent) {
  if (!props.active || event.ctrlKey || event.metaKey || event.altKey)
    return
  if (event.code === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    if (showSource.value)
      showSource.value = false
    else
      emit('close')
    return
  }
  if (event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible'))
    return
  if (event.code === 'Space' || event.code === 'Enter') {
    if (frame.value && (frame.value.kind === 'dialog' || frame.value.kind === 'narration')) {
      event.preventDefault()
      event.stopPropagation()
      void advance()
    }
  }
}

watch(
  () => [
    props.context.hasXiaoyun,
    props.context.stars,
    props.context.routeChoice,
    props.context.form,
    props.context.pinChoice,
  ] as const,
  ([hasXiaoyun, stars, routeChoice, form, pinChoice]) => {
    const active = controller.value
    if (!active)
      return
    void applyState(active.syncContext({ hasXiaoyun, stars, routeChoice, form, pinChoice }), false)
  },
)

watch(
  () => props.active,
  (active, prev) => {
    if (active && !prev && controller.value && frame.value && frame.value.kind !== 'end')
      void focusCurrentControl()
  },
)

onMounted(async () => {
  window.addEventListener('keydown', onKeydown, true)
  try {
    const created = await createTheatreController(theatreProgram, props.context, {
      onCue: (cue) => {
        cueFired = true
        emit('cue', cue)
      },
      onReconcile: stage => emit('reconcile', stage),
    })
    controller.value = created
    await applyState(created.state(), props.active)
  }
  catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown, true)
  window.clearTimeout(noticeTimer)
})
</script>

<template>
  <section
    ref="dialogRef" class="adv-theatre" :class="{ 'has-source': showSource }" role="dialog" aria-modal="false"
    aria-label="ADV.JS 剧场" tabindex="-1" @pointerdown.stop
  >
    <header class="adv-theatre__bar">
      <span class="adv-theatre__badge">
        <strong>ADV.JS</strong>
        <small>@advjs/runtime</small>
      </span>
      <span v-if="notice" class="adv-theatre__notice" role="status">{{ notice }}</span>
      <div class="adv-theatre__tools">
        <button type="button" :disabled="!canBack" @click="goBack">
          回退
        </button>
        <button type="button" :disabled="!controller" @click="saveSlot">
          存档
        </button>
        <button
          type="button" :disabled="!controller || !canRestore"
          :title="hasManualSave ? '读取手动存档' : '回到分岔口自动书签'" @click="loadSlot"
        >
          {{ hasManualSave ? '读档' : '回到分岔口' }}
        </button>
        <button type="button" :aria-pressed="showSource" @click="showSource = !showSource">
          {{ showSource ? '隐藏剧本' : '查看 .adv.md' }}
        </button>
        <button type="button" class="close" aria-label="关闭剧场" @click="emit('close')">
          关闭
        </button>
      </div>
    </header>

    <div v-if="showSource" class="adv-theatre__source-panel">
      <div class="adv-theatre__source-bar">
        <div class="adv-theatre__source-tabs" role="tablist" aria-label="剧本文件">
          <button
            type="button" role="tab" :aria-selected="sourceTab === 'journey'"
            @click="sourceTab = 'journey'"
          >
            整部云游记 (journey.adv.md)
          </button>
          <button
            type="button" role="tab" :aria-selected="sourceTab === 'theatre'"
            @click="sourceTab = 'theatre'"
          >
            本幕剧场 (theatre.adv.md)
          </button>
        </div>
        <div class="adv-theatre__source-actions">
          <template v-if="sourceTab === 'journey'">
            <button
              v-if="!scriptProgress.completed" type="button" :aria-pressed="showSpoilers"
              @click="showSpoilers = !showSpoilers"
            >
              {{ showSpoilers
                ? '已展开全篇 · 仅看已走过'
                : `已抵达 ${journeyScript.stats.reachedChapters}/${journeyScript.stats.totalChapters} 章 · 展开全剧透` }}
            </button>
            <span v-else class="adv-theatre__source-meta">
              全篇 {{ journeyScript.stats.totalChapters }} 章
            </span>
          </template>
          <button type="button" @click="copySource">
            复制
          </button>
        </div>
      </div>
      <pre class="adv-theatre__source" :aria-label="activeSourceLabel"><code>{{ activeSource }}</code></pre>
    </div>

    <div v-if="error" class="adv-theatre__body" role="alert">
      <p class="adv-theatre__text">
        剧本加载失败：{{ error }}
      </p>
    </div>

    <div v-else-if="frame" ref="bodyRef" class="adv-theatre__body" aria-live="polite">
      <template v-if="frame.kind === 'choice'">
        <div class="adv-theatre__choices" role="group" aria-label="剧本选项">
          <button
            v-for="option in frame.options" :key="option.id" type="button"
            class="adv-theatre__choice" @click="pick(option.id)"
          >
            {{ option.label }}
          </button>
        </div>
      </template>
      <template v-else-if="frame.kind === 'dialog' || frame.kind === 'narration'">
        <h3 v-if="frame.kind === 'dialog' && frame.speaker" class="adv-theatre__speaker">
          {{ frame.speaker }}
        </h3>
        <p class="adv-theatre__text" :class="{ narration: frame.kind === 'narration' }">
          {{ frame.text }}
        </p>
        <button type="button" class="adv-theatre__next" @click="advance">
          继续 ↵
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.adv-theatre {
  --ink: #243a4c;
  --ink-soft: #566c7b;
  --ink-mute: #6b7f8d;
  --blue: #2c6fb3;
  --blue-bright: #3686d3;
  --paper: #faf9f5f5;
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;

  position: fixed;
  left: 50%;
  bottom: max(16px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(92vw, 720px);
  max-height: min(62dvh, 480px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 18px 16px;
  border-radius: 12px;
  background: var(--paper);
  border: 1px solid #243a4c30;
  box-shadow:
    inset 0 0 0 4px #fcfbf799,
    inset 0 0 0 5px #243a4c12,
    0 18px 46px #0f223338;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: var(--ink);
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  z-index: 6;
  outline: none;
  pointer-events: auto;
  animation: theatre-rise 0.24s ease-out both;
}

@keyframes theatre-rise {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.adv-theatre__bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 9px;
  border-bottom: 1px dashed #c7d0d3;
  font-size: 12px;
}

.adv-theatre__badge {
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  letter-spacing: 0.04em;
}

.adv-theatre__badge strong {
  color: var(--ink);
  font-family: var(--hand);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.adv-theatre__badge small {
  color: var(--ink-mute);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
}

.adv-theatre__notice {
  color: #bc4035;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.adv-theatre__tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-left: auto;
}

.adv-theatre__tools button {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  background: #fffdf8;
  border: 1px solid #243a4c28;
  color: #2d4252;
  transition:
    background-color 0.16s,
    border-color 0.16s,
    color 0.16s;
}

.adv-theatre__tools button:hover:not(:disabled) {
  background: #f1efe7;
  border-color: #243a4c44;
  color: var(--ink);
}

.adv-theatre__tools button:disabled {
  opacity: 0.4;
  cursor: default;
}

.adv-theatre__tools button[aria-pressed='true'] {
  background: #2c6fb314;
  border-color: var(--blue);
  color: var(--blue);
}

.adv-theatre__tools .close {
  background: #f1efe7;
  border-color: #243a4c30;
  color: var(--ink);
}

.adv-theatre.has-source {
  max-height: min(76dvh, 600px);
}

.adv-theatre__source-panel {
  flex: 0 1 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
}

.adv-theatre__source-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}

.adv-theatre__source-tabs,
.adv-theatre__source-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.adv-theatre__source-bar button {
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11.5px;
  background: #fffdf8;
  border: 1px solid #243a4c28;
  color: #2d4252;
  transition:
    background-color 0.16s,
    border-color 0.16s,
    color 0.16s;
}

.adv-theatre__source-bar button:hover {
  background: #f1efe7;
  border-color: #243a4c44;
  color: var(--ink);
}

.adv-theatre__source-bar button[aria-selected='true'],
.adv-theatre__source-bar button[aria-pressed='true'] {
  background: #2c6fb314;
  border-color: var(--blue);
  color: var(--blue);
}

.adv-theatre__source-meta {
  color: var(--ink-mute);
  font-size: 11.5px;
  padding: 0 4px;
}

.adv-theatre__source {
  flex: 0 1 auto;
  margin: 0;
  min-height: 56px;
  max-height: min(26dvh, 210px);
  overflow: auto;
  padding: 10px 12px;
  border-radius: 7px;
  background: #f1efe7;
  border: 1px solid #243a4c22;
  font:
    12px/1.52 ui-monospace,
    SFMono-Regular,
    Menlo,
    monospace;
  color: #263c4d;
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
  -webkit-user-select: text;
  touch-action: pan-y;
}

.adv-theatre.has-source .adv-theatre__source {
  max-height: min(44dvh, 340px);
}

.adv-theatre__body {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: clamp(64px, 20dvh, 96px);
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.adv-theatre__speaker {
  margin: 0;
  color: var(--blue);
  font-family: var(--hand);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.adv-theatre__text {
  margin: 0;
  font-size: clamp(15px, 2.2vmin, 18px);
  line-height: 1.66;
  color: var(--ink);
  text-wrap: pretty;
}

.adv-theatre__text.narration {
  color: var(--ink-soft);
  font-family: var(--hand);
  font-style: italic;
}

.adv-theatre__next {
  align-self: flex-end;
  padding: 6px 15px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #faf9f5;
  background: var(--ink);
  transition: background-color 0.16s;
}

.adv-theatre__next:hover {
  background: var(--blue);
}

.adv-theatre__choices {
  display: grid;
  gap: 7px;
}

.adv-theatre__choice {
  text-align: left;
  padding: 9px 14px;
  border-radius: 7px;
  background: #fffdf8;
  border: 1px solid #243a4c24;
  border-left: 3px solid #96a7b3;
  color: var(--ink);
  font-size: 14px;
  line-height: 1.45;
  transition:
    background-color 0.16s,
    border-color 0.16s,
    transform 0.14s;
}

.adv-theatre__choice:hover {
  background: #f2f6fa;
  border-color: #243a4c36;
  border-left-color: var(--blue-bright);
  transform: translateX(2px);
}

.adv-theatre button:focus-visible {
  outline: 2px solid var(--blue-bright);
  outline-offset: 2px;
}

@media (max-width: 560px) {
  .adv-theatre {
    width: calc(100vw - 20px);
    padding: 12px 13px 14px;
    border-radius: 10px;
  }

  .adv-theatre__tools {
    margin-left: 0;
  }
}
</style>
