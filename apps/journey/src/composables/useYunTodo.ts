import type { YunTodoEntry, YunTodoFilter, YunTodoListId } from '../game/yuntodo'
import { computed, onUnmounted, shallowRef } from 'vue'
import {
  countChecked,
  defaultCheckedIds,
  filterTodoItems,
  hasCustomToggles,
  isRealDoneId,
  loadCheckedIds,
  nextUncheckedItem,
  saveCheckedIds,
  yunTodoLists,
} from '../game/yuntodo'

export interface UseYunTodoOptions {
  reduced: () => boolean
  onCheck?: (checked: boolean, item: YunTodoEntry) => void
  onScrollTo?: (id: string) => void
}

function getStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  }
  catch {
    return undefined
  }
}

export function useYunTodo(options: UseYunTodoOptions) {
  const storage = getStorage()
  const activeListId = shallowRef<YunTodoListId>('bucket100')
  const filter = shallowRef<YunTodoFilter>('all')
  const query = shallowRef('')
  const checkedIds = shallowRef<ReadonlySet<string>>(loadCheckedIds(storage))
  const animatingIds = shallowRef<ReadonlySet<string>>(new Set())
  const introIds = shallowRef<ReadonlySet<string>>(new Set())
  const demoRunning = shallowRef(false)
  const highlightedId = shallowRef<string | null>(null)
  const bannerNote = shallowRef('')

  const animTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const introTimers: ReturnType<typeof setTimeout>[] = []
  let highlightTimer: ReturnType<typeof setTimeout> | undefined
  let demoTimer: ReturnType<typeof setInterval> | undefined
  let demoRemaining = 0

  const activeList = computed(() =>
    yunTodoLists.find(list => list.id === activeListId.value) ?? yunTodoLists[0],
  )

  const visibleItems = computed(() =>
    filterTodoItems(activeList.value.items, checkedIds.value, filter.value, query.value),
  )

  const completedCount = computed(() =>
    countChecked(activeList.value.items, checkedIds.value),
  )

  const targetCount = computed(() => activeList.value.targetCount)

  const progressPercent = computed(() => {
    const ratio = targetCount.value > 0 ? completedCount.value / targetCount.value : 0
    return Math.min(100, Math.round(ratio * 1000) / 10)
  })

  const isCustom = computed(() => hasCustomToggles(checkedIds.value))

  const listSummaries = computed(() =>
    yunTodoLists.map(list => ({
      id: list.id,
      title: list.title,
      shortTitle: list.shortTitle,
      done: countChecked(list.items, checkedIds.value),
      target: list.targetCount,
    })),
  )

  const hasMoreUnchecked = computed(() =>
    Boolean(nextUncheckedItem(activeList.value.items, checkedIds.value)),
  )

  function clearIntroTimers() {
    while (introTimers.length > 0) {
      const id = introTimers.pop()
      if (id !== undefined)
        clearTimeout(id)
    }
    if (introIds.value.size > 0)
      introIds.value = new Set()
  }

  function scheduleBurst(id: string) {
    const prev = animTimers.get(id)
    if (prev !== undefined)
      clearTimeout(prev)
    const next = new Set(animatingIds.value)
    next.add(id)
    animatingIds.value = next
    const timer = setTimeout(() => {
      animTimers.delete(id)
      const cleaned = new Set(animatingIds.value)
      cleaned.delete(id)
      animatingIds.value = cleaned
    }, 850)
    animTimers.set(id, timer)
  }

  function setHighlight(id: string) {
    highlightedId.value = id
    if (highlightTimer !== undefined)
      clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => {
      highlightTimer = undefined
      if (highlightedId.value === id)
        highlightedId.value = null
    }, 1050)
  }

  function playRealDoneIntro(listId: YunTodoListId) {
    clearIntroTimers()
    if (options.reduced())
      return
    const list = yunTodoLists.find(entry => entry.id === listId)
    if (!list)
      return
    const doneItems = list.items.filter(item => checkedIds.value.has(item.id) && isRealDoneId(item.id))
    doneItems.forEach((item, index) => {
      const startTimer = setTimeout(() => {
        const next = new Set(introIds.value)
        next.add(item.id)
        introIds.value = next
        const endTimer = setTimeout(() => {
          const cleaned = new Set(introIds.value)
          cleaned.delete(item.id)
          introIds.value = cleaned
        }, 720)
        introTimers.push(endTimer)
      }, 90 + index * 140)
      introTimers.push(startTimer)
    })
  }

  function stopDemo(message?: string) {
    if (demoTimer !== undefined) {
      clearInterval(demoTimer)
      demoTimer = undefined
    }
    demoRunning.value = false
    demoRemaining = 0
    if (message)
      bannerNote.value = message
  }

  function selectList(id: YunTodoListId) {
    if (activeListId.value === id)
      return
    stopDemo()
    activeListId.value = id
    query.value = ''
    playRealDoneIntro(id)
  }

  function setFilter(next: YunTodoFilter) {
    filter.value = next
  }

  function setQuery(value: string) {
    query.value = value
  }

  function applyToggle(item: YunTodoEntry, forceChecked?: boolean) {
    const next = new Set(checkedIds.value)
    const nowChecked = forceChecked ?? !next.has(item.id)
    if (nowChecked)
      next.add(item.id)
    else
      next.delete(item.id)
    checkedIds.value = next
    saveCheckedIds(next, storage)

    if (nowChecked) {
      if (!options.reduced())
        scheduleBurst(item.id)
      bannerNote.value = `已勾掉「${item.title}」· 未来清单 +1`
    }
    else {
      const prev = animTimers.get(item.id)
      if (prev !== undefined) {
        clearTimeout(prev)
        animTimers.delete(item.id)
      }
      const cleaned = new Set(animatingIds.value)
      cleaned.delete(item.id)
      animatingIds.value = cleaned
      bannerNote.value = `已放回待办「${item.title}」`
    }
    options.onCheck?.(nowChecked, item)
  }

  function toggleItem(id: string) {
    const item = activeList.value.items.find(entry => entry.id === id)
    if (!item)
      return
    applyToggle(item)
  }

  function checkNext(): boolean {
    if (filter.value === 'done')
      filter.value = 'all'
    if (query.value.trim()) {
      const visibleMatch = nextUncheckedItem(visibleItems.value, checkedIds.value)
      if (!visibleMatch)
        query.value = ''
    }
    const target = nextUncheckedItem(activeList.value.items, checkedIds.value)
    if (!target) {
      bannerNote.value = '这一份清单已经全部勾完啦！'
      return false
    }
    setHighlight(target.id)
    options.onScrollTo?.(target.id)
    applyToggle(target, true)
    return true
  }

  function toggleDemo() {
    if (demoRunning.value) {
      stopDemo('已暂停推进演示')
      return
    }
    if (!hasMoreUnchecked.value) {
      bannerNote.value = '这一份清单已经全部勾完啦！'
      return
    }
    demoRunning.value = true
    demoRemaining = 5
    const stepOnce = () => {
      if (demoRemaining <= 0) {
        stopDemo('准备未来一个个推进实现 ✨')
        return
      }
      const ok = checkNext()
      demoRemaining--
      if (!ok || demoRemaining <= 0 || !hasMoreUnchecked.value)
        stopDemo('准备未来一个个推进实现 ✨')
    }
    stepOnce()
    if (demoRunning.value)
      demoTimer = setInterval(stepOnce, options.reduced() ? 460 : 920)
  }

  function resetToReal() {
    stopDemo()
    const defaults = defaultCheckedIds()
    checkedIds.value = defaults
    saveCheckedIds(defaults, storage)
    animatingIds.value = new Set()
    highlightedId.value = null
    bannerNote.value = '已还原云待办真实进度'
    playRealDoneIntro(activeListId.value)
  }

  // Kick off staggered intro tick for pre-completed items on mount.
  playRealDoneIntro(activeListId.value)

  onUnmounted(() => {
    stopDemo()
    clearIntroTimers()
    for (const timer of animTimers.values())
      clearTimeout(timer)
    animTimers.clear()
    if (highlightTimer !== undefined)
      clearTimeout(highlightTimer)
  })

  return {
    activeListId,
    activeList,
    filter,
    query,
    checkedIds,
    animatingIds,
    introIds,
    demoRunning,
    highlightedId,
    bannerNote,
    visibleItems,
    completedCount,
    targetCount,
    progressPercent,
    isCustom,
    listSummaries,
    hasMoreUnchecked,
    selectList,
    setFilter,
    setQuery,
    toggleItem,
    checkNext,
    toggleDemo,
    stopDemo,
    resetToReal,
  }
}
