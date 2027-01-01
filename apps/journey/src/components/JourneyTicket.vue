<script setup lang="ts">
import type { JourneyTicketData } from '../game/ticket'
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { buildPaperPlaneUrl, MAX_PLANE_FROM, MAX_PLANE_TEXT, PAPER_PLANE_PRESETS } from '../game/paperPlane'
import { formatTicketSummary, renderTicketCanvas } from '../game/ticket'
import TicketPrint from './TicketPrint.vue'

const props = withDefaults(defineProps<{
  ticket: JourneyTicketData
  fromPlace?: string
  wishText?: string
  includeWish?: boolean
  active?: boolean
  reduced?: boolean
}>(), {
  fromPlace: '',
  wishText: '',
  includeWish: false,
  active: true,
  reduced: false,
})

const emit = defineEmits<{
  close: []
  openTodo: []
  cyclePersona: []
  updateFrom: [value: string]
  updateWish: [value: string]
  updateIncludeWish: [value: boolean]
  sound: [kind: 'tick' | 'pin']
}>()

const panelRef = useTemplateRef<HTMLElement>('panel')
const mobile = matchMedia('(max-width: 699px)')
const compact = ref(mobile.matches)
function syncLayout() {
  compact.value = mobile.matches
}

const fromPresets = ['此刻', '家里', '路上'] as const
const mode = ref<'ticket' | 'plane'>('ticket')
const planeText = ref<string>(PAPER_PLANE_PRESETS[0])
const planeFrom = ref('')
const fallbackUrl = ref('')
const canNativeShare = computed(() => typeof navigator !== 'undefined' && typeof navigator.share === 'function')

watch([planeText, planeFrom], () => {
  fallbackUrl.value = ''
})

const notice = ref('')
let noticeTimer: ReturnType<typeof setTimeout> | undefined

function flash(text: string) {
  notice.value = text
  if (noticeTimer !== undefined)
    clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = ''
    noticeTimer = undefined
  }, 2400)
}

function openPlaneComposer() {
  mode.value = 'plane'
  emit('sound', 'tick')
}

function backToTicket() {
  mode.value = 'ticket'
  emit('sound', 'tick')
}

function applyPlanePreset(preset: string) {
  planeText.value = preset
  emit('sound', 'tick')
}

function makeShareUrl(): string {
  return buildPaperPlaneUrl(window.location.href, {
    text: planeText.value,
    from: planeFrom.value,
  })
}

async function copyPlaneLink() {
  const url = makeShareUrl()
  if (!url) {
    flash('先写一句话再折纸飞机吧')
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    fallbackUrl.value = ''
    emit('sound', 'pin')
    flash('已复制纸飞机链接，发给那个想起来的人吧')
  }
  catch {
    fallbackUrl.value = url
    flash('自动复制受限，可直接全选下方链接复制')
  }
}

async function sharePlaneLink() {
  const url = makeShareUrl()
  if (!url || !canNativeShare.value)
    return
  try {
    await navigator.share({
      title: '有人给你折了一架纸飞机',
      text: planeText.value.trim(),
      url,
    })
    emit('sound', 'pin')
  }
  catch {}
}

function onFromInput(event: Event) {
  const val = (event.target as HTMLInputElement).value
  emit('updateFrom', val)
}

function onWishInput(event: Event) {
  const val = (event.target as HTMLInputElement).value
  emit('updateWish', val)
}

function onIncludeWishChange(event: Event) {
  emit('updateIncludeWish', (event.target as HTMLInputElement).checked)
  emit('sound', 'tick')
}

async function downloadPng() {
  try {
    const pass = panelRef.value?.querySelector<SVGSVGElement>('.boarding-pass > svg')
    if (!pass)
      return
    const canvas = await renderTicketCanvas(pass)
    const url = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = url
    link.download = 'yunyoujun-boarding-pass.png'
    link.click()
    emit('sound', 'pin')
    flash('已生成纪念登机牌 PNG')
  }
  catch {
    flash('保存失败，试试截图保存吧')
  }
}

async function copySummary() {
  try {
    await navigator.clipboard.writeText(formatTicketSummary(props.ticket))
    emit('sound', 'tick')
    flash('已复制旅途总结文案')
  }
  catch {
    flash('复制失败，可手动截图分享')
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!props.active || event.ctrlKey || event.metaKey || event.altKey)
    return
  if (event.code === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    if (mode.value === 'plane')
      mode.value = 'ticket'
    else
      emit('close')
  }
}

onMounted(() => {
  mobile.addEventListener('change', syncLayout)
  window.addEventListener('keydown', onKeydown, true)
  void nextTick(() => {
    panelRef.value?.focus({ preventScroll: true })
  })
})

onUnmounted(() => {
  mobile.removeEventListener('change', syncLayout)
  window.removeEventListener('keydown', onKeydown, true)
  if (noticeTimer !== undefined)
    clearTimeout(noticeTimer)
})
</script>

<template>
  <div class="ticket-backdrop" @pointerdown.stop @click.self="emit('close')">
    <section
      ref="panel"
      class="ticket-modal"
      :class="{ 'is-reduced': props.reduced }"
      role="dialog"
      aria-modal="true"
      :aria-label="mode === 'plane' ? '折一架纸飞机寄给朋友' : '云游记 · 旅途纪念登机牌'"
      tabindex="-1"
      @pointerdown.stop
    >
      <template v-if="mode === 'ticket'">
        <div class="boarding-pass">
          <TicketPrint :ticket="ticket" :compact="compact" />
          <button class="pass-close" type="button" aria-label="关闭旅途纪念票" @click="emit('close')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div class="ticket-customizer">
          <div class="custom-row">
            <label class="custom-field">
              <span>从哪里出发</span>
              <input
                type="text"
                maxlength="10"
                :value="fromPlace"
                placeholder="此刻 / 城市 / 被窝…"
                @input="onFromInput"
              >
            </label>
            <div class="custom-chips">
              <button
                v-for="place in fromPresets"
                :key="place"
                type="button"
                class="chip-btn"
                @click="emit('updateFrom', place); emit('sound', 'tick')"
              >
                {{ place }}
              </button>
              <button type="button" class="chip-btn is-swap" @click="emit('cyclePersona'); emit('sound', 'tick')">
                换一句称号
              </button>
            </div>
          </div>

          <div class="custom-row">
            <label class="custom-field is-grow">
              <span>给以后留的一件事</span>
              <input
                type="text"
                maxlength="36"
                :value="wishText"
                placeholder="写一件等有空想去做的事（可选）…"
                @input="onWishInput"
              >
            </label>
            <label class="custom-toggle">
              <input
                type="checkbox"
                :checked="includeWish"
                @change="onIncludeWishChange"
              >
              <span>印在票上</span>
            </label>
          </div>
        </div>

        <footer class="ticket-actions">
          <button type="button" class="ticket-btn is-primary" @click="downloadPng">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>
            保存登机牌 PNG
          </button>
          <button type="button" class="ticket-btn" @click="copySummary">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M5 16H3V3h12v2" /></svg>
            复制旅途总结
          </button>
          <button type="button" class="ticket-btn is-plane" @click="openPlaneComposer">
            ✈ 折一架纸飞机寄给朋友
          </button>
          <button v-if="!ticket.latestWish" type="button" class="pass-wish-cta" @click="emit('openTodo')">
            去云待办放飞愿望纸飞机 →
          </button>
        </footer>
      </template>

      <div v-else class="plane-composer">
        <header class="plane-header">
          <div>
            <h3>折一架纸飞机寄给朋友</h3>
            <p>发给一个刚才忽然想起的人。不用账号，也不带任何奖励。</p>
          </div>
          <button type="button" class="plane-close" aria-label="返回登机牌" @click="backToTicket">
            ×
          </button>
        </header>

        <label class="plane-field">
          <span>写一句话</span>
          <textarea
            v-model="planeText"
            rows="3"
            :maxlength="MAX_PLANE_TEXT"
            placeholder="刚才走到一半，想起你了。给你也折了一架。"
          />
        </label>

        <div class="plane-presets">
          <button
            v-for="preset in PAPER_PLANE_PRESETS"
            :key="preset"
            type="button"
            class="plane-preset-btn"
            @click="applyPlanePreset(preset)"
          >
            {{ preset }}
          </button>
        </div>

        <label class="plane-field">
          <span>署名（可选）</span>
          <input
            v-model="planeFrom"
            type="text"
            :maxlength="MAX_PLANE_FROM"
            placeholder="留空就是一架匿名纸飞机"
          >
        </label>

        <p class="plane-privacy">
          这句话会直接放在链接里，拿到链接的人都能看到；不会附带你在本地写下的私密愿望。
        </p>

        <div v-if="fallbackUrl" class="plane-fallback">
          <span>自动复制受限，可直接全选下方链接复制：</span>
          <input
            type="text"
            readonly
            class="plane-fallback-url"
            :value="fallbackUrl"
            aria-label="可复制的纸飞机链接"
            @focus="($event.target as HTMLInputElement).select()"
          >
        </div>

        <footer class="ticket-actions">
          <button type="button" class="ticket-btn is-primary" @click="copyPlaneLink">
            复制纸飞机链接
          </button>
          <button v-if="canNativeShare" type="button" class="ticket-btn" @click="sharePlaneLink">
            直接分享
          </button>
          <button type="button" class="ticket-btn" @click="backToTicket">
            返回登机牌
          </button>
        </footer>
      </div>
    </section>
    <span v-if="notice" class="ticket-notice" role="status">{{ notice }}</span>
  </div>
</template>

<style scoped>
.ticket-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9;
  display: flex;
  padding: max(14px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
    max(14px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  background: #061c37a8;
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  pointer-events: auto;
  overflow: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.ticket-modal {
  width: min(100%, 800px);
  margin: auto;
  outline: none;
  flex: none;
}

@media (prefers-reduced-motion: no-preference) {
  .ticket-modal:not(.is-reduced) {
    animation: ticket-rise 0.28s ease-out both;
  }
}

@keyframes ticket-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

.boarding-pass {
  position: relative;
  filter: drop-shadow(0 14px 22px #04132855);
}

.pass-close {
  position: absolute;
  top: 0;
  right: 0;
  width: 6.75%;
  aspect-ratio: 1;
  padding: 2%;
  color: white;
}

.pass-close:hover {
  background: #ffffff20;
  border-top-right-radius: 14px;
}

.pass-close:focus-visible {
  outline-offset: -5px;
}

.ticket-customizer {
  margin-top: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-radius: 14px;
  background: #0c2849cc;
  border: 1px solid #ffffff38;
  color: #edf6ff;
}

.custom-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.custom-field {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #cde3f7;
  min-width: 0;
}

.custom-field.is-grow {
  flex: 1 1 260px;
}

.custom-field span {
  white-space: nowrap;
}

.custom-field input {
  min-width: 140px;
  flex: 1;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #ffffff45;
  background: #071b33cc;
  color: white;
  font-size: 13px;
  outline: none;
}

.custom-field input:focus {
  border-color: #9ed4ff;
}

.custom-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #ffffff40;
  background: #ffffff14;
  color: #eef7ff;
  font-size: 12px;
}

.chip-btn:hover {
  background: #ffffff2a;
}

.chip-btn.is-swap {
  border-color: #ffe3a980;
  color: #ffe8b8;
}

.custom-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #e6f2ff;
  cursor: pointer;
  white-space: nowrap;
}

.custom-toggle input {
  width: 15px;
  height: 15px;
  accent-color: #53c798;
}

.plane-composer {
  max-width: 560px;
  margin: 0 auto;
  padding: 20px 22px;
  border-radius: 18px;
  background: #fffcf3;
  color: #113953;
  box-shadow: 0 18px 38px #04132866;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.plane-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.plane-header h3 {
  margin: 0;
  font-size: 19px;
  color: #09698f;
}

.plane-header p {
  margin: 4px 0 0;
  font-size: 13px;
  color: #526d88;
}

.plane-close {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #e5eff0;
  color: #09698f;
  font-size: 20px;
  line-height: 1;
}

.plane-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #2f516c;
}

.plane-field textarea,
.plane-field input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid #b8cdd8;
  background: white;
  color: #113953;
  font-size: 14px;
  line-height: 1.5;
  resize: vertical;
  outline: none;
}

.plane-field textarea:focus,
.plane-field input:focus {
  border-color: #09698f;
}

.plane-presets {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plane-preset-btn {
  text-align: left;
  padding: 7px 11px;
  border-radius: 9px;
  border: 1px dashed #9eb9c9;
  background: #f2f7f9;
  color: #1d4c6e;
  font-size: 12.5px;
}

.plane-preset-btn:hover {
  background: #e4f0f5;
}

.plane-privacy {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #637a83;
}

.plane-fallback {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  color: #3e5e76;
}

.plane-fallback-url {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid #9eb9c9;
  background: #f2f7f9;
  color: #113953;
  font:
    12px ui-monospace,
    Menlo,
    monospace;
}

.ticket-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 10px 12px;
  margin-top: 16px;
}

.ticket-btn,
.pass-wish-cta {
  font-size: 14px;
  font-weight: 600;
  min-height: 42px;
  color: white;
}

.ticket-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 18px;
  border-radius: 24px;
  border: 1px solid #ffffff80;
  background: #0c2849aa;
}

.ticket-btn svg {
  width: 17px;
}

.ticket-btn.is-primary {
  color: #114984;
  background: #fffdf7;
}

.ticket-btn.is-plane {
  background: #176c8ecc;
  border-color: #a9dff5;
}

.plane-composer .ticket-btn {
  color: #09698f;
  background: #edf4f6;
  border-color: #b7ccd8;
}

.plane-composer .ticket-btn.is-primary {
  color: white;
  background: #09698f;
  border-color: #09698f;
}

.ticket-btn:hover {
  box-shadow: 0 0 0 2px #ffffff80;
}

.pass-wish-cta {
  margin-left: 6px;
  text-shadow: 0 1px 4px #001b39;
}

.pass-wish-cta:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.ticket-notice {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  padding: 12px 20px;
  white-space: nowrap;
  border-radius: 24px;
  background: #0c2849f5;
  color: white;
  font-size: 14px;
  pointer-events: none;
}

@media (max-width: 699px) {
  .ticket-modal {
    max-width: 400px;
  }

  .pass-close {
    width: 13%;
    padding: 4%;
    top: 0.5%;
  }

  .custom-field {
    width: 100%;
  }

  .ticket-actions {
    gap: 6px 8px;
    margin-top: 12px;
  }

  .ticket-btn {
    padding: 0 12px;
    font-size: 13px;
  }

  .pass-wish-cta {
    width: 100%;
    margin: 0;
  }
}
</style>
