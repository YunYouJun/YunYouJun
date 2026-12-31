export const CRITICAL_ART_KEYS = [
  'rock',
  'plants',
  'woods',
  'items',
  'fantasyStar',
  'overwatchLogo',
  'saiLogo',
  'cspLogo',
  'ghArctic',
] as const

export const DEFERRED_ART_KEYS = [
  'turf',
  'novel',
  'blog',
  'food',
  'photo',
  'paper',
  'pixiLogo',
  'ghPullShark',
  'ghStarstruck',
] as const

export const TOTAL_ART_KEYS = CRITICAL_ART_KEYS.length + DEFERRED_ART_KEYS.length
