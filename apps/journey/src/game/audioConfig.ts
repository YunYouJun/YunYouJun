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

function safeAudioUrl(value: string | undefined, allowRelative = false): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed)
    return undefined
  const http = safeHttpUrl(trimmed)
  if (http)
    return http
  if (!allowRelative)
    return undefined
  if ((trimmed.startsWith('./') || trimmed.startsWith('/')) && !trimmed.startsWith('//') && !trimmed.includes('..'))
    return trimmed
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

export const defaultTrailBgmUrl = 'https://assets.yunyoujun.cn/journey/audio/trail-bgm.mp3'
export const defaultTurnClimaxUrl = 'https://assets.yunyoujun.cn/journey/audio/vicky-haishishenlou.mp3'

export function isDefaultTrailBgmUrl(url: string | undefined): boolean {
  return url === defaultTrailBgmUrl
}

export function isDefaultTurnClimaxUrl(url: string | undefined): boolean {
  return url === defaultTurnClimaxUrl
}

export const trailBgmConfig = {
  volume: 0.48,
  fadeInSec: 1.4,
  turnFadeOutSec: 0.9,
  turnBackFadeInSec: 1.6,
  edgeProximityGain: 0.72,
  edgeProximityCutoffHz: 3200,
  normalCutoffHz: 14000,
  turnCutoffHz: 340,
  readingDuckGain: 0.45,
  readingCutoffHz: 4200,
  voiceDuckGain: 0.18,
} as const

export const turnClimaxConfig = {
  url: localTurnClimaxUrl,
  // Synced so the 69.0 s chorus drop hits at the 2.6 s camera crane peak
  // after a 0.45 s ear-wash sweep (0.45 + (69.0 - 66.9) = 2.55 s).
  // Override via VITE_TURN_CLIMAX_START or ?climaxStart=<seconds>.
  startSec: 66.9,
  delaySec: 0.45,
  durationSec: 28.5,
  fadeInSec: 1.1,
  fadeOutSec: 4.2,
  volume: 0.48,
} as const

export function resolveTrailBgmUrl(
  search: string | undefined = typeof window !== 'undefined' ? window.location.search : undefined,
  protocol: string | undefined = typeof window !== 'undefined' ? window.location.protocol : undefined,
  envUrl: string | undefined = env?.VITE_TRAIL_BGM_URL ?? defaultTrailBgmUrl,
): string | undefined {
  if (protocol === 'file:')
    return undefined
  const queryUrl = search ? new URLSearchParams(search).get('bgmUrl') ?? undefined : undefined
  if (queryUrl !== undefined)
    return safeHttpUrl(queryUrl)
  return safeAudioUrl(envUrl, true)
}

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
