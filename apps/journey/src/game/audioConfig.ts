const turnAudioModules = typeof import.meta.glob === 'function'
  ? import.meta.glob('../art/turn-climax.{mp3,m4a,ogg,wav,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
  : {}

const localTurnClimaxUrl = Object.values(turnAudioModules)[0] as string | undefined

function safeHttpUrl(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed)
    return undefined
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:')
      return parsed.href
  }
  catch {}
  return undefined
}

function parseNonNegativeSeconds(value: string | null | undefined): number | undefined {
  const trimmed = value?.trim()
  if (!trimmed)
    return undefined
  const num = Number(trimmed)
  return Number.isFinite(num) && num >= 0 ? num : undefined
}

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : undefined

export const defaultTurnClimaxUrl = 'https://assets.yunyoujun.cn/journey/audio/vicky-haishishenlou.mp3'

export const turnClimaxConfig = {
  url: localTurnClimaxUrl,
  // Pre-tuned to the 01:07.9 chorus mark from Vicky宣宣《海市蜃楼》.lrc;
  // override via VITE_TURN_CLIMAX_START or ?climaxStart=<seconds>.
  startSec: 67.5,
  durationSec: 28,
  fadeInSec: 2.6,
  fadeOutSec: 4.2,
  volume: 0.52,
} as const

export function resolveTurnClimaxUrl(
  search: string | undefined = typeof window !== 'undefined' ? window.location.search : undefined,
  protocol: string | undefined = typeof window !== 'undefined' ? window.location.protocol : undefined,
  envUrl: string | undefined = env?.VITE_TURN_CLIMAX_URL ?? defaultTurnClimaxUrl,
): string | undefined {
  if (localTurnClimaxUrl)
    return localTurnClimaxUrl
  if (protocol === 'file:')
    return undefined
  const queryUrl = search ? new URLSearchParams(search).get('climaxUrl') ?? undefined : undefined
  return safeHttpUrl(queryUrl) ?? safeHttpUrl(envUrl)
}

export function resolveTurnClimaxStart(
  search: string | undefined = typeof window !== 'undefined' ? window.location.search : undefined,
  envStart: string | undefined = env?.VITE_TURN_CLIMAX_START,
): number {
  const queryStart = search ? new URLSearchParams(search).get('climaxStart') : undefined
  return parseNonNegativeSeconds(queryStart)
    ?? parseNonNegativeSeconds(envStart)
    ?? turnClimaxConfig.startSec
}
