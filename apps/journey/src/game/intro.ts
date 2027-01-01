export type IntroPhase = 'paper' | 'folding' | 'ready' | 'leaving' | 'entered' | 'failed'
export type IntroMode = 'full' | 'autoplay' | 'preview' | 'reduced'

export interface IntroCaption {
  primary: string
  secondary?: string
  slowNote?: string
}

export interface IntroMilestone {
  id: 'origin' | 'pilot' | 'choice' | 'cloud' | 'infinity'
  x: number
  at: number
  label: string
}

export interface IntroStage {
  index: 0 | 1 | 2 | 3
  label: string
  milestone: string
  percent: number
}

export const INTRO_PROLOGUE = '一台吹不出风的空调，一锅乱炖的食材，一架折了十年的纸飞机。'
export const INTRO_MIN_HOLD_MS = 760
export const INTRO_FOLD_PACE_MS = 620
export const INTRO_3D_FOLD_DURATION_MS = 1320
export const INTRO_3D_MIN_HOLD_MS = 1480
export const INTRO_3D_MAX_TOTAL_HOLD_MS = 2400

export const introMilestones: readonly IntroMilestone[] = [
  { id: 'origin', x: 86, at: 0, label: 'q₀ 海边小镇' },
  { id: 'pilot', x: 172, at: 0.19, label: '2014 ✈' },
  { id: 'choice', x: 238, at: 0.34, label: '2015 ?' },
  { id: 'cloud', x: 430, at: 0.75, label: '2023 ☁' },
  { id: 'infinity', x: 552, at: 0.96, label: '∞' },
] as const

function clamp01(value: number) {
  if (!Number.isFinite(value))
    return 0
  return Math.min(1, Math.max(0, value))
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

export function resolveIntroMode(opts: { preview: boolean, autoplay: boolean, reduced: boolean }): IntroMode {
  if (opts.preview)
    return 'preview'
  if (opts.reduced)
    return 'reduced'
  if (opts.autoplay)
    return 'autoplay'
  return 'full'
}

export function introLeaveDurationMs(mode: IntroMode): number {
  if (mode === 'preview' || mode === 'reduced')
    return 0
  if (mode === 'autoplay')
    return 320
  return 640
}

export function computeRevealDelayMs(elapsedMs: number, mode: IntroMode): number {
  if (mode !== 'full')
    return 0
  return Math.max(0, INTRO_MIN_HOLD_MS - Math.max(0, elapsedMs))
}

export function computeIntroHoldDelayMs(opts: {
  elapsedMs: number
  plane3dReadyElapsedMs: number | null
  mode: IntroMode
}): number {
  if (opts.mode !== 'full')
    return 0
  if (opts.plane3dReadyElapsedMs === null)
    return computeRevealDelayMs(opts.elapsedMs, opts.mode)
  const remaining3d = Math.max(0, INTRO_3D_MIN_HOLD_MS - Math.max(0, opts.plane3dReadyElapsedMs))
  const remainingCap = Math.max(0, INTRO_3D_MAX_TOTAL_HOLD_MS - Math.max(0, opts.elapsedMs))
  return Math.min(remaining3d, remainingCap)
}

export function compute3dOrigamiFold(
  elapsedSince3dReadyMs: number,
  loadFold: number,
  worldReady: boolean,
  mode: IntroMode,
): number {
  const safeLoad = clamp01(loadFold)
  if (mode === 'reduced' || mode === 'preview')
    return safeLoad
  const t = clamp01(Math.max(0, elapsedSince3dReadyMs) / INTRO_3D_FOLD_DURATION_MS)
  const smoothT = t * t * (3 - 2 * t)
  const eased = 0.14 + 0.86 * (0.15 * t + 0.85 * smoothT)
  if (worldReady)
    return clamp01(eased)
  return clamp01(Math.min(0.97, eased))
}

export function computeFoldProgress(
  textureRatio: number,
  elapsedMs: number,
  worldReady: boolean,
  mode: IntroMode,
): number {
  const ratio = clamp01(textureRatio)
  if (mode === 'reduced' || mode === 'preview')
    return worldReady ? 1 : clamp01(0.2 + 0.7 * ratio)

  const target = worldReady ? 1 : 0.14 + 0.74 * ratio
  const safeElapsed = Math.max(0, elapsedMs)
  const paced = easeOutCubic(clamp01(safeElapsed / INTRO_FOLD_PACE_MS))
  if (worldReady)
    return clamp01(Math.min(target, paced))

  const base = Math.min(target, Math.max(0.14, paced))
  if (ratio >= 1 && safeElapsed > INTRO_FOLD_PACE_MS) {
    const creep = 0.09 * (1 - Math.exp(-(safeElapsed - INTRO_FOLD_PACE_MS) / 1400))
    return Math.min(0.97, clamp01(base + creep))
  }
  return clamp01(base)
}

export function introStageAt(progress: number, worldReady: boolean): IntroStage {
  const p = clamp01(progress)
  const rawPct = Math.round(p * 100)
  const percent = worldReady && p >= 0.995 ? 100 : Math.min(99, rawPct)
  if (p < 0.26)
    return { index: 0, label: '铺开一张宣纸', milestone: 'q₀ 海边小镇', percent }
  if (p < 0.56)
    return { index: 1, label: '把海风折进机翼', milestone: '2014 ✈ 上海', percent }
  if (p < 0.86)
    return { index: 2, label: '校准世界线坐标', milestone: '2015 ? · 2023 ☁', percent }
  return {
    index: 3,
    label: worldReady ? '风来了，准备起飞' : '唤醒 3D 海岸',
    milestone: '∞ 前方',
    percent,
  }
}

export function shouldShowBoopHint(
  elapsedMs: number,
  taps: number,
  failed: boolean,
  leaving: boolean,
): boolean {
  return !failed && !leaving && taps <= 0 && elapsedMs >= 850
}

export function shouldPauseForIntroChoice(opts: {
  preview: boolean
  autoplay: boolean
  introPreview: boolean
  cleanCapture: boolean
  hasIncomingPlane: boolean
}): boolean {
  if (opts.preview || opts.autoplay || opts.introPreview || opts.cleanCapture)
    return false
  return true
}

export function introCaption(elapsedMs: number, failed: boolean, offline: boolean): IntroCaption {
  if (failed) {
    return {
      primary: '风好像还没来。',
      secondary: offline
        ? '这段离线记忆暂时没能展开，请确认文件完整及浏览器支持 WebGL 2。'
        : '部分画面未能载入，请检查网络和浏览器的 WebGL 2 支持。',
    }
  }
  if (elapsedMs >= 2800) {
    return {
      primary: '这架纸飞机，一折就是十年。',
      secondary: INTRO_PROLOGUE,
      slowNote: '再等一小会儿，海风快到了',
    }
  }
  return {
    primary: '正在折一架纸飞机。',
    secondary: INTRO_PROLOGUE,
  }
}

export const introSecrets: readonly string[] = [
  '1997 · 海边小镇的风，吹了快三十年。',
  '小提示：起点一直往左走，可以跳进海里。',
  '2015 年的另一个选项，存档位真的没有。',
  '听说在路边拉一段二胡，风会安静下来。',
  '走到路的尽头时，记得按下 ↑ 或 W。',
]

export function introSecretAt(tapCount: number): string | undefined {
  if (!Number.isFinite(tapCount) || tapCount <= 0)
    return undefined
  return introSecrets[(Math.floor(tapCount) - 1) % introSecrets.length]
}
