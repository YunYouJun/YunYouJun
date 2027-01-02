<script setup lang="ts">
import type { resolveMemory, resolveXiaoyunNote } from '../../game/level'
import HudCard from './HudCard.vue'
import HudLinkChip from './HudLinkChip.vue'

defineProps<{
  memory: ReturnType<typeof resolveMemory>
  yunNote: ReturnType<typeof resolveXiaoyunNote>
  reduced: boolean
  showDecision: boolean
  refused: boolean
  refusedTick: number
  refusedWhisper: string
  tryGoLabel: string
  stayLabel: string
  showYearbook: boolean
}>()

const emit = defineEmits<{
  tryGo: []
  chooseStay: []
  openBook: []
}>()
</script>

<template>
  <HudCard class="memory" accent="warm" aria-live="polite">
    <div :key="memory.text" class="lines">
      <h2>
        <a
          v-if="memory.href"
          :href="memory.href"
          target="_blank"
          rel="noopener noreferrer"
          class="memory-link"
          @pointerdown.stop
        >
          {{ memory.title }}<span class="memory-link-arrow" aria-hidden="true">↗</span>
        </a>
        <template v-else>
          {{ memory.title }}
        </template>
      </h2>
      <p>{{ memory.text }}</p>
      <div v-if="memory.links?.length" class="memory-links">
        <HudLinkChip
          v-for="link in memory.links"
          :key="link.href"
          :href="link.href"
          variant="subtle"
        >
          {{ link.label }}
        </HudLinkChip>
      </div>
      <div v-if="showDecision" class="decision-choices" role="group" aria-label="2015 年的选择">
        <button
          type="button"
          class="decision-btn locked"
          :class="{ shake: refusedTick > 0 }"
          :data-shake="refusedTick % 2"
          aria-disabled="true"
          @pointerdown.stop
          @click="emit('tryGo')"
        >
          {{ tryGoLabel }}
        </button>
        <button type="button" class="decision-btn stay" @pointerdown.stop @click="emit('chooseStay')">
          {{ stayLabel }}
        </button>
      </div>
      <p v-if="showDecision && refused" class="decision-whisper" role="status">
        {{ refusedWhisper }}
      </p>
      <button v-if="showYearbook" class="read-year" type="button" @click="emit('openBook')">
        翻开年终手记 →
      </button>
    </div>
    <aside
      v-if="yunNote"
      :key="yunNote.text"
      class="yun-slip"
      :data-era="yunNote.era"
      :data-still="reduced || undefined"
    >
      <span class="yun-byline">
        <svg viewBox="0 0 38 22" aria-hidden="true">
          <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 14 32 7c5-1 6 5 1 6L6 19" />
            <path fill="var(--cloud-fill, #fff)" d="M7 16a5 5 0 0 1-.4-10 7 7 0 0 1 13 1 4.6 4.6 0 1 1 .4 9Z" />
          </g>
          <circle cx="32" cy="10" r="1.6" fill="#c43a31" stroke="none" />
        </svg>
        {{ yunNote.era === 'retro' ? '小云 · 翻旧页' : '小云 · 并肩回音' }}
      </span>
      {{ yunNote.text }}
    </aside>
  </HudCard>
</template>
