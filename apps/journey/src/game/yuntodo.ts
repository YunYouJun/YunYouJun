export type YunTodoListId = 'bucket100' | 'ideas'

export interface YunTodoListOverview {
  id: YunTodoListId
  title: string
  shortTitle: string
  countText: string
  unitText: string
  statusText: string
  tagline: string
  progressRatio: number
  redactedBars: readonly number[]
}

export const YUN_TODO_URL = 'https://todo.yunle.fun'
export const YUN_TODO_TRIAL_STORAGE_KEY = 'yunyoujun:journey:yuntodo:trial:v2'
export const YUN_TODO_WISHES_STORAGE_KEY = 'yunyoujun:journey:yuntodo:wishes:v1'

export interface VisitorWish {
  id: string
  text: string
  createdAt: number
}

export const wishPresets = [
  '去海边发一天呆',
  '做一个让自己笑出声的小项目',
  '和重要的人去看一次烟花',
] as const

const MAX_WISH_LEN = 36
const MAX_SAVED_WISHES = 8

export function sanitizeWishText(raw: string): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  return [...collapsed].slice(0, MAX_WISH_LEN).join('')
}

export function loadVisitorWishes(storage?: Pick<Storage, 'getItem'>): VisitorWish[] {
  if (!storage)
    return []
  try {
    const raw = storage.getItem(YUN_TODO_WISHES_STORAGE_KEY)
    if (!raw)
      return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed))
      return []
    const seen = new Set<string>()
    const list: VisitorWish[] = []
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object')
        continue
      const record = entry as Record<string, unknown>
      if (typeof record.text !== 'string')
        continue
      const text = sanitizeWishText(record.text)
      if (!text || seen.has(text))
        continue
      seen.add(text)
      list.push({
        id: typeof record.id === 'string' && record.id ? record.id : `w-${list.length + 1}`,
        text,
        createdAt: typeof record.createdAt === 'number' && Number.isFinite(record.createdAt) ? record.createdAt : 0,
      })
      if (list.length >= MAX_SAVED_WISHES)
        break
    }
    return list
  }
  catch {
    return []
  }
}

export function saveVisitorWish(
  rawText: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): { wish: VisitorWish, wishes: VisitorWish[] } | null {
  const text = sanitizeWishText(rawText)
  if (!text)
    return null
  const existing = loadVisitorWishes(storage).filter(item => item.text !== text)
  const createdAt = Date.now()
  const wish: VisitorWish = {
    id: `w-${createdAt}-${Math.random().toString(36).slice(2, 6)}`,
    text,
    createdAt,
  }
  const wishes = [wish, ...existing].slice(0, MAX_SAVED_WISHES)
  if (storage) {
    try {
      storage.setItem(YUN_TODO_WISHES_STORAGE_KEY, JSON.stringify(wishes))
    }
    catch {
      // Ignore storage quota or private-mode restrictions.
    }
  }
  return { wish, wishes }
}

export const yunTodoOverviews: readonly YunTodoListOverview[] = [
  {
    id: 'bucket100',
    title: '不上班后想做的一百件事',
    shortTitle: '一百件事',
    countText: '30+',
    unitText: '/ 100 项',
    statusText: '已实现数项 · 其余留白交给未来',
    tagline: '记下了几十件想做的事，具体条目留给自己慢慢勾掉',
    progressRatio: 0.32,
    redactedBars: [78, 56, 84, 62],
  },
  {
    id: 'ideas',
    title: '项目点子清单',
    shortTitle: '项目点子',
    countText: '100+',
    unitText: '个脑洞',
    statusText: '已落地数项 · 持续孵化中',
    tagline: '攒了一百多个奇思妙想，准备以后慢慢挑出来实现',
    progressRatio: 0.14,
    redactedBars: [84, 64, 72, 50],
  },
]

export function clampTrialChecks(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    return 0
  return Math.min(999, Math.max(0, Math.floor(value)))
}

export function loadTrialChecks(storage?: Pick<Storage, 'getItem'>): number {
  if (!storage)
    return 0
  try {
    const raw = storage.getItem(YUN_TODO_TRIAL_STORAGE_KEY)
    if (!raw)
      return 0
    return clampTrialChecks(Number(JSON.parse(raw)))
  }
  catch {
    return 0
  }
}

export function saveTrialChecks(count: number, storage?: Pick<Storage, 'setItem'>): void {
  if (!storage)
    return
  try {
    storage.setItem(YUN_TODO_TRIAL_STORAGE_KEY, JSON.stringify(clampTrialChecks(count)))
  }
  catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
