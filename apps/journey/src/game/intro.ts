export type IntroPhase = 'paper' | 'folding' | 'ready' | 'leaving' | 'entered' | 'failed'
export type IntroMode = 'full' | 'autoplay' | 'preview' | 'reduced'

export interface IntroCaption {
  primary: string
  secondary?: string
  slowNote?: string
}

export const INTRO_MIN_HOLD_MS = 760
export const INTRO_FOLD_PACE_MS = 620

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
  const paced = easeOutCubic(clamp01(Math.max(0, elapsedMs) / INTRO_FOLD_PACE_MS))
  if (worldReady)
    return clamp01(Math.min(target, paced))
  return clamp01(Math.min(target, Math.max(0.14, paced)))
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
      primary: '这架飞机，2018 年就开始折了。',
      secondary: '向右，然后向前',
      slowNote: '非确定无限状态机 · 存档位：无',
    }
  }
  return {
    primary: '正在折一架纸飞机。',
    secondary: '向右，然后向前',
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
