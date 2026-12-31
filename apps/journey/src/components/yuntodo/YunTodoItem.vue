<script setup lang="ts">
import type { YunTodoEntry } from '../../game/yuntodo'
import { computed } from 'vue'

const props = defineProps<{
  item: YunTodoEntry
  checked: boolean
  isRealDone: boolean
  animating: boolean
  highlighted: boolean
  reduced: boolean
}>()

const emit = defineEmits<{
  toggle: [id: string]
}>()

const indexLabel = computed(() => {
  const digits = props.item.id.startsWith('i-') ? 3 : 2
  return `#${String(props.item.num).padStart(digits, '0')}`
})

const rowClasses = computed(() => ({
  'todo-item': true,
  'is-checked': props.checked,
  'is-animating': props.animating && !props.reduced,
  'is-highlighted': props.highlighted,
  'is-reduced': props.reduced,
}))

const showSparks = computed(() => props.animating && !props.reduced)

const sparkAngles = [0, 60, 120, 180, 240, 300] as const

function onToggle() {
  emit('toggle', props.item.id)
}
</script>

<template>
  <li :class="rowClasses" :data-todo-id="props.item.id">
    <button
      type="button"
      class="todo-row-btn"
      :aria-pressed="props.checked"
      :aria-label="`${props.checked ? '取消勾选' : '勾选'} ${props.item.title}`"
      @click="onToggle"
    >
      <span class="todo-check-wrap" aria-hidden="true">
        <span class="todo-check-circle">
          <svg class="todo-check-svg" viewBox="0 0 24 24">
            <path class="todo-check-path" d="M6.2 12.6 10.3 16.7 18.2 7.8" />
          </svg>
        </span>
        <span v-if="showSparks" class="todo-sparks">
          <i
            v-for="deg in sparkAngles"
            :key="deg"
            class="todo-spark"
            :style="{ '--spark-angle': `${deg}deg` }"
          />
        </span>
      </span>

      <span class="todo-index">{{ indexLabel }}</span>

      <span class="todo-title-wrap">
        <span class="todo-title">{{ props.item.title }}</span>
      </span>

      <span v-if="props.checked && props.isRealDone" class="todo-badge is-real">
        已实现
      </span>
      <span v-else-if="props.checked" class="todo-badge is-trial">
        试勾
      </span>
    </button>

    <a
      v-if="props.item.href"
      :href="props.item.href"
      target="_blank"
      rel="noopener noreferrer"
      class="todo-ext-link"
      :aria-label="`打开 ${props.item.title}`"
      @click.stop
    >
      ↗
    </a>
  </li>
</template>

<style scoped>
.todo-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 10px;
  transition:
    background-color 0.2s ease,
    box-shadow 0.24s ease,
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.todo-item:hover {
  background: #1c84ff0f;
}

.todo-item.is-highlighted {
  background: #33c9ff1f;
  box-shadow: inset 0 0 0 1.5px #1c84ff66;
}

.todo-item.is-animating {
  animation: todo-row-pop 0.48s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes todo-row-pop {
  0% {
    background-color: #34c75924;
    transform: translateX(0);
  }
  35% {
    background-color: #33c9ff2b;
    transform: translateX(3px);
  }
  100% {
    background-color: transparent;
    transform: translateX(0);
  }
}

.todo-row-btn {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.todo-row-btn:focus-visible {
  outline: 2px solid #1c84ff;
  outline-offset: -2px;
}

.todo-check-wrap {
  position: relative;
  flex: 0 0 22px;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
}

.todo-check-circle {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 1.8px solid #96b0c8;
  background: #ffffffd6;
  transition:
    background-color 0.22s ease,
    border-color 0.22s ease,
    transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.22s ease;
}

.todo-item:hover .todo-check-circle {
  border-color: #1c84ff;
}

.todo-item.is-checked .todo-check-circle {
  border-color: #1c84ff;
  background: linear-gradient(145deg, #33c9ff, #1c84ff);
  box-shadow: 0 2px 8px #1c84ff42;
}

.todo-item.is-animating .todo-check-circle {
  transform: scale(1.16);
}

.todo-check-svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: #fff;
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.todo-check-path {
  stroke-dasharray: 24;
  stroke-dashoffset: 24;
  transition: stroke-dashoffset 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.todo-item.is-checked .todo-check-path {
  stroke-dashoffset: 0;
}

.todo-sparks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.todo-spark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 4.5px;
  height: 4.5px;
  border-radius: 50%;
  margin: -2.25px 0 0 -2.25px;
  background: #33c9ff;
  animation: todo-spark-burst 0.56s cubic-bezier(0.16, 0.84, 0.44, 1) forwards;
}

.todo-spark:nth-child(2n) {
  background: #34c759;
}

.todo-spark:nth-child(3n) {
  background: #ff9500;
}

@keyframes todo-spark-burst {
  0% {
    opacity: 0;
    transform: rotate(var(--spark-angle)) translateX(6px) scale(0.4);
  }
  25% {
    opacity: 1;
    transform: rotate(var(--spark-angle)) translateX(13px) scale(1.15);
  }
  100% {
    opacity: 0;
    transform: rotate(var(--spark-angle)) translateX(22px) scale(0.2);
  }
}

.todo-index {
  flex: 0 0 auto;
  min-width: 34px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 600;
  color: #6b8194;
  font-variant-numeric: tabular-nums;
}

.todo-title-wrap {
  flex: 1 1 auto;
  min-width: 0;
  line-height: 1.42;
}

.todo-title {
  position: relative;
  display: inline;
  font-size: 14px;
  color: #203b52;
  transition: color 0.25s ease;
  word-break: break-word;
}

.todo-title::after {
  content: '';
  position: absolute;
  left: -1px;
  right: -1px;
  top: 52%;
  height: 1.6px;
  border-radius: 2px;
  background: #1c84ff9e;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}

.todo-item.is-checked .todo-title {
  color: #6b8091;
}

.todo-item.is-checked .todo-title::after {
  transform: scaleX(1);
}

.todo-badge {
  flex: 0 0 auto;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 640;
  line-height: 1.4;
  white-space: nowrap;
}

.todo-badge.is-real {
  color: #16793a;
  background: #34c75924;
}

.todo-badge.is-trial {
  color: #0e63bf;
  background: #1c84ff1f;
}

.todo-ext-link {
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-right: 4px;
  border-radius: 8px;
  color: #1c84ff;
  text-decoration: none;
  font-size: 13px;
  font-weight: 700;
  transition:
    background-color 0.16s ease,
    transform 0.16s ease;
}

.todo-ext-link:hover {
  background: #1c84ff1a;
  transform: translate(1px, -1px);
}

.todo-item.is-reduced .todo-check-path,
.todo-item.is-reduced .todo-title::after,
.todo-item.is-reduced .todo-check-circle {
  transition-duration: 0.01ms;
}

:global([data-night='1']) .todo-item:hover {
  background: #409cff1c;
}

:global([data-night='1']) .todo-item.is-highlighted {
  background: #33c9ff24;
  box-shadow: inset 0 0 0 1.5px #57b5ff73;
}

:global([data-night='1']) .todo-check-circle {
  background: #152538;
  border-color: #6b8eb0;
}

:global([data-night='1']) .todo-index {
  color: #88a7c4;
}

:global([data-night='1']) .todo-title {
  color: #e9f3ff;
}

:global([data-night='1']) .todo-title::after {
  background: #5ec5ffb3;
}

:global([data-night='1']) .todo-item.is-checked .todo-title {
  color: #8ca5bc;
}

:global([data-night='1']) .todo-badge.is-real {
  color: #7ee89c;
  background: #30d1582b;
}

:global([data-night='1']) .todo-badge.is-trial {
  color: #7dc9ff;
  background: #0a84ff33;
}

:global([data-night='1']) .todo-ext-link {
  color: #74c2ff;
}

@media (prefers-reduced-motion: reduce) {
  .todo-item,
  .todo-check-circle,
  .todo-check-path,
  .todo-title::after {
    animation: none;
    transition: none;
  }
}
</style>
