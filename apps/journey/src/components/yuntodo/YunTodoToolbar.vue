<script setup lang="ts">
import type { YunTodoFilter, YunTodoListId } from '../../game/yuntodo'

interface ListSummary {
  id: YunTodoListId
  title: string
  shortTitle: string
  done: number
  target: number
}

const props = defineProps<{
  activeListId: YunTodoListId
  summaries: readonly ListSummary[]
  filter: YunTodoFilter
  query: string
  demoRunning: boolean
  hasMoreUnchecked: boolean
}>()

const emit = defineEmits<{
  selectList: [id: YunTodoListId]
  updateFilter: [filter: YunTodoFilter]
  updateQuery: [value: string]
  checkNext: []
  toggleDemo: []
}>()

const filterOptions: readonly { id: YunTodoFilter, label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'todo', label: '待实现' },
  { id: 'done', label: '已勾掉' },
]

function onSearchInput(event: Event) {
  emit('updateQuery', (event.target as HTMLInputElement).value)
}

function clearSearch() {
  emit('updateQuery', '')
}
</script>

<template>
  <div class="todo-toolbar">
    <div class="todo-tabs" role="tablist" aria-label="云待办清单切换">
      <button
        v-for="tab in props.summaries"
        :key="tab.id"
        type="button"
        role="tab"
        class="todo-tab"
        :class="{ 'is-active': props.activeListId === tab.id }"
        :aria-selected="props.activeListId === tab.id"
        @click="emit('selectList', tab.id)"
      >
        <span class="todo-tab-full">{{ tab.title }}</span>
        <span class="todo-tab-short">{{ tab.shortTitle }}</span>
        <span class="todo-tab-count">{{ tab.done }}/{{ tab.target }}</span>
      </button>
    </div>

    <div class="todo-controls-row">
      <div class="todo-filters" role="group" aria-label="筛选状态">
        <button
          v-for="opt in filterOptions"
          :key="opt.id"
          type="button"
          class="todo-filter-btn"
          :class="{ 'is-active': props.filter === opt.id }"
          :aria-pressed="props.filter === opt.id"
          @click="emit('updateFilter', opt.id)"
        >
          {{ opt.label }}
        </button>
      </div>

      <label class="todo-search">
        <svg class="todo-search-icon" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m14.5 14.5 3.5 3.5M16 9a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
        </svg>
        <input
          type="search"
          class="todo-search-input"
          :value="props.query"
          placeholder="搜一个点子或愿望…"
          aria-label="搜索待办清单"
          @input="onSearchInput"
        >
        <button
          v-if="props.query"
          type="button"
          class="todo-search-clear"
          aria-label="清空搜索"
          @click="clearSearch"
        >
          ×
        </button>
      </label>

      <div class="todo-actions">
        <button
          type="button"
          class="todo-action-btn is-primary"
          :disabled="!props.hasMoreUnchecked && !props.demoRunning"
          @click="emit('checkNext')"
        >
          勾掉下一条 ✓
        </button>
        <button
          type="button"
          class="todo-action-btn"
          :class="{ 'is-running': props.demoRunning }"
          :disabled="!props.hasMoreUnchecked && !props.demoRunning"
          @click="emit('toggleDemo')"
        >
          {{ props.demoRunning ? '停止演示' : '逐条推进演示 ▶' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.todo-toolbar {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  border-radius: 12px;
  background: #223b5212;
}

.todo-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 0;
  padding: 8px 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #466077;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;
}

.todo-tab:hover {
  color: #1c3a54;
}

.todo-tab.is-active {
  color: #0e58ab;
  background: #fff;
  box-shadow: 0 2px 8px #1836541f;
}

.todo-tab-short {
  display: none;
}

.todo-tab-count {
  padding: 1px 7px;
  border-radius: 999px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 650;
  color: #4e6980;
  background: #223b5214;
  font-variant-numeric: tabular-nums;
}

.todo-tab.is-active .todo-tab-count {
  color: #0e63bf;
  background: #1c84ff1a;
}

.todo-controls-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.todo-filters {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  background: #223b520f;
}

.todo-filter-btn {
  padding: 4px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #4f677b;
  font: inherit;
  font-size: 12px;
  font-weight: 560;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.todo-filter-btn.is-active {
  color: #1c3b57;
  background: #fff;
  box-shadow: 0 1px 4px #1836541a;
}

.todo-search {
  position: relative;
  flex: 1 1 160px;
  min-width: 140px;
  display: flex;
  align-items: center;
}

.todo-search-icon {
  position: absolute;
  left: 9px;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: #72889c;
  stroke-width: 1.8;
  stroke-linecap: round;
  pointer-events: none;
}

.todo-search-input {
  width: 100%;
  padding: 5px 26px 5px 28px;
  border-radius: 8px;
  border: 1px solid #243a4c26;
  background: #ffffffd9;
  color: #203b52;
  font: inherit;
  font-size: 12.5px;
  outline: none;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.todo-search-input:focus {
  border-color: #1c84ff;
  box-shadow: 0 0 0 3px #1c84ff1f;
}

.todo-search-input::-webkit-search-cancel-button {
  display: none;
}

.todo-search-clear {
  position: absolute;
  right: 5px;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #243a4c1a;
  color: #466077;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}

.todo-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.todo-action-btn {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid #1c84ff40;
  background: #fff;
  color: #0e63bf;
  font: inherit;
  font-size: 12px;
  font-weight: 620;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    transform 0.14s ease,
    opacity 0.16s ease;
}

.todo-action-btn:hover:not(:disabled) {
  background: #1c84ff12;
  border-color: #1c84ff73;
}

.todo-action-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.todo-action-btn.is-primary {
  border-color: transparent;
  background: linear-gradient(135deg, #2cb8ff, #1c84ff);
  color: #fff;
  box-shadow: 0 3px 10px #1c84ff38;
}

.todo-action-btn.is-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #1ea7f5, #1471e5);
}

.todo-action-btn.is-running {
  border-color: #ff950066;
  background: #ff95001c;
  color: #b45a00;
}

.todo-action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

:global([data-night='1']) .todo-tabs {
  background: #ffffff12;
}

:global([data-night='1']) .todo-tab {
  color: #a9c4dc;
}

:global([data-night='1']) .todo-tab.is-active {
  color: #fff;
  background: #1c84ff42;
  box-shadow: 0 2px 10px #06142840;
}

:global([data-night='1']) .todo-tab-count {
  color: #c2dcf2;
  background: #ffffff17;
}

:global([data-night='1']) .todo-filters {
  background: #ffffff10;
}

:global([data-night='1']) .todo-filter-btn {
  color: #a8c2da;
}

:global([data-night='1']) .todo-filter-btn.is-active {
  color: #fff;
  background: #284b70;
}

:global([data-night='1']) .todo-search-input {
  background: #0f1f33;
  border-color: #7ab8f538;
  color: #eef6ff;
}

:global([data-night='1']) .todo-action-btn {
  background: #142a44;
  border-color: #5cb3ff4d;
  color: #96d1ff;
}

:global([data-night='1']) .todo-action-btn.is-running {
  background: #ff9f0a2b;
  border-color: #ffb84d80;
  color: #ffd38c;
}

@media (max-width: 640px) {
  .todo-tab-full {
    display: none;
  }

  .todo-tab-short {
    display: inline;
  }

  .todo-actions {
    width: 100%;
  }

  .todo-action-btn {
    flex: 1 1 0;
    text-align: center;
  }
}
</style>
