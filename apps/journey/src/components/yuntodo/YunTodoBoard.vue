<script setup lang="ts">
import type { YunTodoEntry } from '../../game/yuntodo'
import { computed, nextTick, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { useYunTodo } from '../../composables/useYunTodo'
import { isRealDoneId, YUN_TODO_URL } from '../../game/yuntodo'
import YunTodoItem from './YunTodoItem.vue'
import YunTodoToolbar from './YunTodoToolbar.vue'

const props = withDefaults(defineProps<{
  active?: boolean
  reduced?: boolean
}>(), {
  active: true,
  reduced: false,
})

const emit = defineEmits<{
  check: [checked: boolean]
  sound: [kind: 'tick' | 'page']
  close: []
}>()

const panelRef = useTemplateRef<HTMLElement>('panel')
const listRef = useTemplateRef<HTMLUListElement>('list')

function scrollToTodo(id: string) {
  void nextTick(() => {
    const container = listRef.value
    if (!container)
      return
    const row = container.querySelector<HTMLElement>(`[data-todo-id="${id}"]`)
    row?.scrollIntoView({
      behavior: props.reduced ? 'auto' : 'smooth',
      block: 'nearest',
    })
  })
}

const todo = useYunTodo({
  reduced: () => props.reduced,
  onCheck: (checked: boolean, _item: YunTodoEntry) => {
    emit('check', checked)
  },
  onScrollTo: scrollToTodo,
})

const showBucketGap = computed(() =>
  todo.activeListId.value === 'bucket100'
  && todo.filter.value !== 'done'
  && !todo.query.value.trim(),
)

const beforeGapItems = computed(() => {
  if (!showBucketGap.value)
    return todo.visibleItems.value
  return todo.visibleItems.value.filter(item => item.num < 100)
})

const trailingItem = computed(() => {
  if (!showBucketGap.value)
    return undefined
  return todo.visibleItems.value.find(item => item.num === 100)
})

const progressStyle = computed(() => ({
  width: `${todo.progressPercent.value}%`,
}))

function onKeydown(event: KeyboardEvent) {
  if (!props.active || event.ctrlKey || event.metaKey || event.altKey)
    return
  if (event.code === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    todo.stopDemo()
    emit('close')
  }
}

function onBackdropClick() {
  todo.stopDemo()
  emit('close')
}

function handleSelectList(id: 'bucket100' | 'ideas108') {
  emit('sound', 'tick')
  todo.selectList(id)
}

function handleClose() {
  todo.stopDemo()
  emit('close')
}

watch(
  () => props.active,
  (isActive) => {
    if (!isActive)
      todo.stopDemo()
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown, true)
  void nextTick(() => {
    panelRef.value?.focus({ preventScroll: true })
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown, true)
})
</script>

<template>
  <div class="yuntodo-backdrop" @pointerdown.stop @click.self="onBackdropClick">
    <section
      ref="panel"
      class="yuntodo-board"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yuntodo-title"
      tabindex="-1"
      @pointerdown.stop
    >
      <header class="yuntodo-header">
        <div class="yuntodo-brand">
          <svg class="yuntodo-icon" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="yt-egg-bg" x1="32" y1="0" x2="32" y2="64" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#33c9ff" />
                <stop offset="48%" stop-color="#1c84ff" />
                <stop offset="100%" stop-color="#1653ec" />
              </linearGradient>
              <radialGradient id="yt-egg-hi" cx="32" cy="0" r="44" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#8aeaff" stop-opacity="0.34" />
                <stop offset="100%" stop-color="#8aeaff" stop-opacity="0" />
              </radialGradient>
              <linearGradient id="yt-egg-back" x1="12" y1="28" x2="30" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
                <stop offset="100%" stop-color="#b8e2ff" stop-opacity="0.46" />
              </linearGradient>
              <linearGradient id="yt-egg-front" x1="52" y1="16" x2="24" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
                <stop offset="55%" stop-color="#eaf7ff" stop-opacity="0.82" />
                <stop offset="100%" stop-color="#bfe3ff" stop-opacity="0.72" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#yt-egg-bg)" />
            <rect width="64" height="64" rx="16" fill="url(#yt-egg-hi)" />
            <g transform="translate(32 32) scale(0.84) translate(-32 -32)">
              <path d="M14 32.5L26 45.5" fill="none" stroke="url(#yt-egg-back)" stroke-width="12.5" stroke-linecap="round" />
              <path d="M26 45.5L50 18.5" fill="none" stroke="url(#yt-egg-front)" stroke-width="12.5" stroke-linecap="round" />
            </g>
          </svg>
          <div class="yuntodo-title-group">
            <h2 id="yuntodo-title" class="yuntodo-title">
              云待办 · 未来清单
            </h2>
            <p class="yuntodo-subtitle">
              不上班后想做的一百件事 &amp; 108 个项目点子 · 准备未来一个个推进实现
            </p>
          </div>
        </div>

        <button
          type="button"
          class="yuntodo-close"
          aria-label="关闭云待办清单"
          @click="handleClose"
        >
          ×
        </button>
      </header>

      <div class="yuntodo-progress">
        <div class="yuntodo-progress-meta">
          <span class="yuntodo-progress-label">{{ todo.activeList.value.subtitle }}</span>
          <span class="yuntodo-progress-count">
            {{ todo.completedCount.value }} / {{ todo.targetCount.value }}（{{ todo.progressPercent.value }}%）
          </span>
        </div>
        <div class="yuntodo-progress-track" aria-hidden="true">
          <div class="yuntodo-progress-fill" :style="progressStyle" />
        </div>
      </div>

      <YunTodoToolbar
        :active-list-id="todo.activeListId.value"
        :summaries="todo.listSummaries.value"
        :filter="todo.filter.value"
        :query="todo.query.value"
        :demo-running="todo.demoRunning.value"
        :has-more-unchecked="todo.hasMoreUnchecked.value"
        @select-list="handleSelectList"
        @update-filter="todo.setFilter"
        @update-query="todo.setQuery"
        @check-next="todo.checkNext"
        @toggle-demo="todo.toggleDemo"
      />

      <ul ref="list" class="yuntodo-list" role="list">
        <YunTodoItem
          v-for="item in beforeGapItems"
          :key="item.id"
          :item="item"
          :checked="todo.checkedIds.value.has(item.id)"
          :is-real-done="isRealDoneId(item.id)"
          :animating="todo.animatingIds.value.has(item.id) || todo.introIds.value.has(item.id)"
          :highlighted="todo.highlightedId.value === item.id"
          :reduced="props.reduced"
          @toggle="todo.toggleItem"
        />

        <li v-if="showBucketGap && trailingItem" class="yuntodo-gap-card" aria-hidden="true">
          #32 – #99 · 还有 68 个留白，留给未来的旷野慢慢写满…
        </li>

        <YunTodoItem
          v-if="trailingItem"
          :key="trailingItem.id"
          :item="trailingItem"
          :checked="todo.checkedIds.value.has(trailingItem.id)"
          :is-real-done="isRealDoneId(trailingItem.id)"
          :animating="todo.animatingIds.value.has(trailingItem.id) || todo.introIds.value.has(trailingItem.id)"
          :highlighted="todo.highlightedId.value === trailingItem.id"
          :reduced="props.reduced"
          @toggle="todo.toggleItem"
        />

        <li v-if="todo.visibleItems.value.length === 0" class="yuntodo-empty">
          没有匹配到条目，试试换个关键词或切回「全部」。
        </li>
      </ul>

      <footer class="yuntodo-footer">
        <p class="yuntodo-note" aria-live="polite">
          {{ todo.bannerNote.value || '点任意条目都能体验勾掉动画（仅缓存在本机，不会改动真实清单）' }}
        </p>
        <div class="yuntodo-footer-links">
          <button
            v-if="todo.isCustom.value"
            type="button"
            class="yuntodo-reset-btn"
            @click="todo.resetToReal"
          >
            还原真实进度
          </button>
          <a
            :href="YUN_TODO_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="yuntodo-open-link"
          >
            打开云待办 todo.yunle.fun ↗
          </a>
        </div>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.yuntodo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 8;
  display: grid;
  place-items: center;
  padding: max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right))
    max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  background: #0d213666;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  pointer-events: auto;
  animation: yuntodo-fade 0.2s ease both;
}

@keyframes yuntodo-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.yuntodo-board {
  --hand: 'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif;
  width: min(94vw, 760px);
  max-height: min(86dvh, 720px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, #ffffffea 0%, #faf9f5f5 100%);
  border: 1px solid #243a4c28;
  box-shadow:
    inset 0 0 0 3px #fcfbf799,
    0 24px 64px #091d3352;
  color: #203b52;
  outline: none;
  overflow: hidden;
  animation: yuntodo-rise 0.26s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes yuntodo-rise {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.yuntodo-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.yuntodo-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.yuntodo-icon {
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  border-radius: 11px;
  box-shadow: 0 4px 12px #1c84ff3b;
}

.yuntodo-title-group {
  min-width: 0;
}

.yuntodo-title {
  margin: 0;
  font-family: var(--hand);
  font-size: clamp(19px, 2.2vmin, 23px);
  font-weight: 700;
  line-height: 1.2;
  color: #183650;
}

.yuntodo-subtitle {
  margin: 3px 0 0;
  font-size: 12.5px;
  line-height: 1.4;
  color: #546d82;
}

.yuntodo-close {
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #243a4c12;
  color: #365269;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.yuntodo-close:hover {
  background: #243a4c24;
  color: #183650;
}

.yuntodo-progress {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.yuntodo-progress-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
}

.yuntodo-progress-label {
  color: #566f84;
}

.yuntodo-progress-count {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-weight: 650;
  color: #0e63bf;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.yuntodo-progress-track {
  height: 7px;
  border-radius: 999px;
  background: #1c84ff1a;
  overflow: hidden;
}

.yuntodo-progress-fill {
  height: 100%;
  min-width: 6px;
  border-radius: 999px;
  background: linear-gradient(90deg, #33c9ff 0%, #1c84ff 55%, #34c759 100%);
  transition: width 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}

.yuntodo-list {
  flex: 1 1 auto;
  min-height: 180px;
  margin: 0;
  padding: 6px 4px 6px 2px;
  list-style: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-top: 1px dashed #c7d4dd;
  border-bottom: 1px dashed #c7d4dd;
}

.yuntodo-gap-card {
  margin: 6px 8px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px dashed #6fa8dc80;
  background: #1c84ff0a;
  color: #4b7091;
  font-family: var(--hand);
  font-size: 13.5px;
  text-align: center;
  letter-spacing: 0.03em;
}

.yuntodo-empty {
  padding: 36px 16px;
  text-align: center;
  color: #6b8194;
  font-size: 13.5px;
}

.yuntodo-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  font-size: 12px;
}

.yuntodo-note {
  margin: 0;
  color: #4f6a80;
  min-height: 1.4em;
}

.yuntodo-footer-links {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.yuntodo-reset-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #243a4c29;
  background: transparent;
  color: #4f677b;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.yuntodo-reset-btn:hover {
  background: #243a4c12;
  color: #183650;
}

.yuntodo-open-link {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  background: #1c84ff17;
  color: #0e63bf;
  text-decoration: none;
  font-weight: 620;
  white-space: nowrap;
  transition: background-color 0.16s ease;
}

.yuntodo-open-link:hover {
  background: #1c84ff29;
}

:global([data-night='1']) .yuntodo-backdrop {
  background: #040d1a99;
}

:global([data-night='1']) .yuntodo-board {
  background: linear-gradient(180deg, #13253bf5 0%, #0d1c2efa 100%);
  border-color: #7ab8f538;
  box-shadow:
    inset 0 0 0 2px #7ab8f514,
    0 24px 64px #02081499;
  color: #e9f3ff;
}

:global([data-night='1']) .yuntodo-title {
  color: #f4f9ff;
}

:global([data-night='1']) .yuntodo-subtitle,
:global([data-night='1']) .yuntodo-progress-label,
:global([data-night='1']) .yuntodo-note {
  color: #9bb8d4;
}

:global([data-night='1']) .yuntodo-progress-count {
  color: #6bc6ff;
}

:global([data-night='1']) .yuntodo-close {
  background: #ffffff14;
  color: #d0e5fa;
}

:global([data-night='1']) .yuntodo-close:hover {
  background: #ffffff26;
  color: #fff;
}

:global([data-night='1']) .yuntodo-list {
  border-color: #7ab8f52e;
}

:global([data-night='1']) .yuntodo-gap-card {
  border-color: #5cb3ff52;
  background: #1c84ff14;
  color: #9fd0ff;
}

:global([data-night='1']) .yuntodo-reset-btn {
  border-color: #7ab8f538;
  color: #b5d1eb;
}

:global([data-night='1']) .yuntodo-open-link {
  background: #1c84ff33;
  color: #8ad0ff;
}

@media (max-width: 640px) {
  .yuntodo-board {
    width: 100%;
    max-height: 88dvh;
    padding: 14px 14px 12px;
    gap: 10px;
  }

  .yuntodo-progress-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  .yuntodo-footer-links {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .yuntodo-backdrop,
  .yuntodo-board,
  .yuntodo-progress-fill {
    animation: none;
    transition: none;
  }
}
</style>
