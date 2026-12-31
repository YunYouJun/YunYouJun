<script setup lang="ts">
import type { JourneyTicketData } from '../game/ticket'
import { nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { formatTicketSummary, renderTicketCanvas } from '../game/ticket'
import UnfinishedSeal from './UnfinishedSeal.vue'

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

function downloadPng() {
  try {
    const canvas = renderTicketCanvas(props.ticket)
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
  window.addEventListener('keydown', onKeydown, true)
  void nextTick(() => {
    panelRef.value?.focus({ preventScroll: true })
  })
})

onUnmounted(() => {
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
      aria-labelledby="journey-ticket-title"
      tabindex="-1"
      @pointerdown.stop
    >
      <div class="boarding-pass">
        <header class="pass-header">
          <div class="pass-brand">
            <h2 id="journey-ticket-title">
              云游记 · 旅途纪念登机牌
            </h2>
            <span class="pass-flight">FLIGHT {{ props.ticket.flightNo }} · {{ props.ticket.issuedDate }}</span>
          </div>
          <button
            type="button"
            class="pass-close"
            aria-label="关闭旅途纪念票"
            @click="emit('close')"
          >
            ×
          </button>
        </header>

        <div class="pass-body">
          <div class="pass-main">
            <div class="pass-route">
              <strong>{{ props.ticket.routeFrom }}</strong>
              <span class="pass-arc" aria-hidden="true">
                <i />
                <b>✈</b>
                <i />
              </span>
              <strong>{{ props.ticket.routeTo }}</strong>
            </div>

            <div class="pass-persona">
              <span class="pass-kicker">旅人称号 · TRAVELLER STAMP</span>
              <h3>{{ props.ticket.personaTitle }}</h3>
              <p>{{ props.ticket.personaNote }}</p>
            </div>

            <ul class="pass-highlights">
              <li v-for="item in props.ticket.highlights" :key="item">
                {{ item }}
              </li>
            </ul>

            <div v-if="props.ticket.latestWish" class="pass-wish">
              <span>✈ 放飞愿望：</span>
              <strong>「{{ props.ticket.latestWish }}」</strong>
            </div>
            <button v-else type="button" class="pass-wish-cta" @click="emit('openTodo')">
              去云待办放飞一架你的愿望纸飞机 →
            </button>

            <p class="pass-motto">
              {{ props.ticket.motto }}
            </p>
          </div>

          <aside class="pass-stub" aria-label="航程存根">
            <div class="stub-worldline">
              <span>WORLDLINE 世界线</span>
              <strong>{{ props.ticket.worldline }}%</strong>
            </div>
            <dl class="stub-stats">
              <div>
                <dt>漫游时长</dt>
                <dd>{{ props.ticket.durationText }}</dd>
              </div>
              <div>
                <dt>GitHub 成就</dt>
                <dd>{{ props.ticket.stats.stars }}</dd>
              </div>
              <div>
                <dt>路边彩蛋</dt>
                <dd>{{ props.ticket.stats.eggs }} 个</dd>
              </div>
              <div>
                <dt>旷野风景</dt>
                <dd>{{ props.ticket.stats.landmarks }}</dd>
              </div>
              <div>
                <dt>愿望纸飞机</dt>
                <dd>{{ props.ticket.stats.wishes }} 架</dd>
              </div>
            </dl>
            <UnfinishedSeal variant="paper" size="md" class="stub-seal" />
          </aside>
        </div>
      </div>

      <footer class="ticket-actions">
        <button type="button" class="ticket-btn is-primary" @click="downloadPng">
          保存纪念登机牌 PNG
        </button>
        <button type="button" class="ticket-btn" @click="copySummary">
          复制旅途总结
        </button>
        <span v-if="notice" class="ticket-notice" role="status">{{ notice }}</span>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.ticket-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9;
  display: grid;
  place-items: center;
  padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right))
    max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  background: #0a1b2e7a;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  pointer-events: auto;
  animation: ticket-fade 0.22s ease both;
}

@keyframes ticket-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.ticket-modal {
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  width: min(94vw, 760px);
  max-height: 90dvh;
  display: flex;
  flex-direction: column;
  gap: 12px;
  outline: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  animation: ticket-rise 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes ticket-rise {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.boarding-pass {
  border-radius: 18px;
  background: #fcfaf2;
  color: #183650;
  overflow: hidden;
  border: 1px solid #d5ccb8;
  box-shadow: 0 24px 60px #06182c5c;
}

.pass-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 18px;
  background: linear-gradient(90deg, #164d8c 0%, #1f6ec2 65%, #33a3ee 100%);
  color: #fff;
}

.pass-brand {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 14px;
}

.pass-brand h2 {
  margin: 0;
  font-size: clamp(16px, 2vmin, 19px);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.pass-flight {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #ffe597;
  letter-spacing: 0.05em;
}

.pass-close {
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #ffffff24;
  color: #fff;
  font-size: 20px;
  line-height: 1;
  transition: background-color 0.16s ease;
}

.pass-close:hover {
  background: #ffffff40;
}

.pass-body {
  display: grid;
  grid-template-columns: minmax(0, 1.85fr) minmax(200px, 1fr);
}

.pass-main {
  padding: 18px 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pass-route {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pass-route strong {
  font-family: var(--hand);
  font-size: clamp(22px, 2.8vmin, 29px);
  font-weight: 700;
  color: #183754;
  white-space: nowrap;
}

.pass-arc {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #1c84ff;
}

.pass-arc i {
  flex: 1;
  border-top: 2px dashed #7aa6d2;
}

.pass-arc b {
  font-size: 16px;
  line-height: 1;
}

.pass-kicker {
  display: block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #0e63bf;
}

.pass-persona h3 {
  margin: 2px 0 0;
  font-family: var(--hand);
  font-size: clamp(20px, 2.5vmin, 24px);
  font-weight: 700;
  color: #16344f;
}

.pass-persona p {
  margin: 3px 0 0;
  font-size: 13px;
  color: #51687c;
  line-height: 1.45;
}

.pass-highlights {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.pass-highlights li {
  position: relative;
  padding-left: 15px;
  font-size: 13px;
  color: #26435e;
  line-height: 1.4;
}

.pass-highlights li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.56em;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #33a3ee;
}

.pass-wish {
  padding: 8px 12px;
  border-radius: 10px;
  background: #eef6ff;
  border: 1px solid #9cc8f2;
  font-size: 12.5px;
  color: #16528c;
}

.pass-wish-cta {
  align-self: flex-start;
  padding: 5px 11px;
  border-radius: 999px;
  background: #eef6ff;
  border: 1px dashed #69ace8;
  color: #165694;
  font-size: 12px;
  font-weight: 600;
}

.pass-wish-cta:hover {
  background: #dfeeff;
}

.pass-motto {
  margin: 2px 0 0;
  font-size: 12px;
  color: #617689;
}

.pass-stub {
  position: relative;
  padding: 18px 18px 16px;
  background: #f3f0e4;
  border-left: 2px dashed #b2bec9;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stub-worldline span {
  display: block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10.5px;
  font-weight: 700;
  color: #5b7083;
  letter-spacing: 0.06em;
}

.stub-worldline strong {
  display: block;
  margin-top: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 24px;
  color: #d96926;
}

.stub-stats {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.stub-stats > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
}

.stub-stats dt {
  color: #617487;
}

.stub-stats dd {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 700;
  color: #183754;
}

.stub-seal {
  align-self: flex-end;
  margin-top: auto;
}

.ticket-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.ticket-btn {
  padding: 8px 16px;
  border-radius: 999px;
  background: #faf9f5;
  border: 1px solid #d5ccb8;
  color: #203b52;
  font-size: 13px;
  font-weight: 660;
  box-shadow: 0 6px 16px #071e3830;
  transition:
    transform 0.14s ease,
    background-color 0.16s ease;
}

.ticket-btn:hover {
  background: #fff;
  transform: translateY(-1px);
}

.ticket-btn.is-primary {
  background: linear-gradient(135deg, #2794ff, #1662e8);
  border-color: #7cc4ff;
  color: #fff;
}

.ticket-btn.is-primary:hover {
  filter: brightness(1.06);
}

.ticket-notice {
  padding: 4px 10px;
  border-radius: 999px;
  background: #103252cc;
  color: #ffe8a3;
  font-size: 12px;
  font-weight: 600;
}

[data-night='1'] .boarding-pass {
  background: #13253b;
  border-color: #7ab8f538;
  color: #e9f3ff;
}

[data-night='1'] .pass-route strong,
[data-night='1'] .pass-persona h3,
[data-night='1'] .stub-stats dd {
  color: #f4f9ff;
}

[data-night='1'] .pass-persona p,
[data-night='1'] .pass-highlights li,
[data-night='1'] .pass-motto,
[data-night='1'] .stub-stats dt,
[data-night='1'] .stub-worldline span {
  color: #a8c3dd;
}

[data-night='1'] .pass-kicker {
  color: #75c6ff;
}

[data-night='1'] .pass-stub {
  background: #0f1f33;
  border-left-color: #547594;
}

[data-night='1'] .pass-wish,
[data-night='1'] .pass-wish-cta {
  background: #18324e;
  border-color: #5ba4e8;
  color: #cde8ff;
}

@media (max-width: 640px) {
  .pass-body {
    grid-template-columns: 1fr;
  }

  .pass-stub {
    border-left: 0;
    border-top: 2px dashed #b2bec9;
  }

  .stub-seal {
    position: absolute;
    right: 16px;
    top: 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ticket-backdrop,
  .ticket-modal {
    animation: none;
  }
}
</style>
