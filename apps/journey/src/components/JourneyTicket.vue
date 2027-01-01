<script setup lang="ts">
import type { JourneyTicketData } from '../game/ticket'
import { nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { formatTicketSummary, renderTicketCanvas } from '../game/ticket'
import TicketPrint from './TicketPrint.vue'

const props = withDefaults(defineProps<{
  ticket: JourneyTicketData
  active?: boolean
  reduced?: boolean
}>(), {
  active: true,
  reduced: false,
})

const emit = defineEmits<{
  close: []
  openTodo: []
  sound: [kind: 'tick' | 'pin']
}>()

const panelRef = useTemplateRef<HTMLElement>('panel')
const mobile = matchMedia('(max-width: 699px)')
const compact = ref(mobile.matches)
function syncLayout() {
  compact.value = mobile.matches
}

const notice = ref('')
let noticeTimer: ReturnType<typeof setTimeout> | undefined

function flash(text: string) {
  notice.value = text
  if (noticeTimer !== undefined)
    clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice.value = ''
    noticeTimer = undefined
  }, 2200)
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
      aria-label="云游记 · 旅途纪念登机牌"
      tabindex="-1"
      @pointerdown.stop
    >
      <div class="boarding-pass">
        <TicketPrint :ticket="ticket" :compact="compact" />
        <button class="pass-close" type="button" aria-label="关闭旅途纪念票" @click="emit('close')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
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
        <button v-if="!ticket.latestWish" type="button" class="pass-wish-cta" @click="emit('openTodo')">
          去云待办放飞愿望纸飞机 →
        </button>
      </footer>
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

.ticket-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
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

.ticket-btn:hover {
  box-shadow: 0 0 0 2px #ffffff80;
}

.pass-wish-cta {
  margin-left: 8px;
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

  .ticket-actions {
    gap: 4px 8px;
    margin-top: 14px;
  }

  .ticket-btn {
    padding: 0 10px;
    font-size: 13px;
  }

  .pass-wish-cta {
    width: 100%;
    margin: 0;
  }
}
</style>
