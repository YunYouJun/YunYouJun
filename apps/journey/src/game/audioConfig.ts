const turnAudioModules = typeof import.meta.glob === 'function'
  ? import.meta.glob('../art/turn-climax.{mp3,m4a,ogg,wav,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
  : {}

export const turnClimaxConfig = {
  url: Object.values(turnAudioModules)[0] as string | undefined,
  // Pre-tuned to the 01:07.9 chorus mark from Vicky宣宣《海市蜃楼》.lrc;
  // override at runtime via ?climaxStart=<seconds>.
  startSec: 67.5,
  durationSec: 28,
  fadeInSec: 2.6,
  fadeOutSec: 4.2,
  volume: 0.52,
} as const
