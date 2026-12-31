export interface QualityProfile {
  mobile: boolean
  maxPixelRatio: number
  minAdaptivePixelRatio: number
  shadowSize: number
  shadowFrustum: number
  shadowRadius: number
  alphaToCoverage: boolean
  anisotropy: number
  trailCullMargin: number
  roundedSegments: number
  sphereSegments: readonly [number, number]
  cylinderSegments: number
  cloudPuffCount: number
  skyCloudLayers: number
  skyNightDetail: 'full' | 'mobile'
  terrainSegments: readonly [number, number]
  meadowGrass: readonly [number, number, number]
  meadowGrassScale: number
  worldlineMotes: number
  worldlineClockworkDetail: 'full' | 'mobile'
  flightPetals: number
  fireflyCount: number
  eagerWarmup: boolean
}

export const desktopQuality: QualityProfile = {
  mobile: false,
  maxPixelRatio: 1.65,
  minAdaptivePixelRatio: 1.25,
  shadowSize: 1536,
  shadowFrustum: 10,
  shadowRadius: 2.2,
  alphaToCoverage: true,
  anisotropy: 4,
  trailCullMargin: 22,
  roundedSegments: 2,
  sphereSegments: [18, 12],
  cylinderSegments: 9,
  cloudPuffCount: 18,
  skyCloudLayers: 4,
  skyNightDetail: 'full',
  terrainSegments: [376, 272],
  meadowGrass: [4100, 22000, 2600],
  meadowGrassScale: 1,
  worldlineMotes: 96,
  worldlineClockworkDetail: 'full',
  flightPetals: 42,
  fireflyCount: 22,
  eagerWarmup: true,
}

export const mobileQuality: QualityProfile = {
  mobile: true,
  maxPixelRatio: 1.45,
  minAdaptivePixelRatio: 0.9,
  shadowSize: 512,
  shadowFrustum: 6.5,
  shadowRadius: 1.6,
  alphaToCoverage: false,
  anisotropy: 2,
  trailCullMargin: 14,
  roundedSegments: 1,
  sphereSegments: [12, 8],
  cylinderSegments: 7,
  cloudPuffCount: 10,
  skyCloudLayers: 3,
  skyNightDetail: 'mobile',
  terrainSegments: [160, 120],
  meadowGrass: [2200, 9000, 1100],
  meadowGrassScale: 1.12,
  worldlineMotes: 48,
  worldlineClockworkDetail: 'mobile',
  flightPetals: 20,
  fireflyCount: 12,
  eagerWarmup: false,
}

export interface QualityEnv {
  innerWidth?: number
  innerHeight?: number
  coarsePointer?: boolean
  maxTouchPoints?: number
}

export function detectQuality(env?: QualityEnv): QualityProfile {
  const hasWindow = typeof window !== 'undefined'
  const width = env?.innerWidth ?? (hasWindow ? window.innerWidth : 1280)
  const height = env?.innerHeight ?? (hasWindow ? window.innerHeight : 720)
  const coarsePointer = env?.coarsePointer
    ?? (hasWindow && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false)
  const maxTouchPoints = env?.maxTouchPoints
    ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0)

  if (coarsePointer || (Math.min(width, height) <= 720 && maxTouchPoints > 0))
    return mobileQuality
  if (width <= 900)
    return { ...desktopQuality, shadowSize: 1024 }
  return desktopQuality
}

const SAMPLE_WINDOW = 45
const SLOW_AVG_SEC = 0.030
const COOLDOWN_MS = 3000
const STEP_DOWN = 0.15

export class AdaptivePixelRatio {
  private ratio: number
  private readonly minRatio: number
  private readonly enabled: boolean
  private samples = 0
  private totalSec = 0
  private lastStepAt = -Infinity

  constructor(baseRatio: number, minRatio: number, enabled: boolean) {
    this.minRatio = minRatio
    this.enabled = enabled
    this.ratio = Math.max(minRatio, baseRatio)
  }

  get current() {
    return this.ratio
  }

  reset(baseRatio: number) {
    this.ratio = Math.min(this.ratio, baseRatio)
    if (this.ratio < baseRatio && !this.enabled)
      this.ratio = baseRatio
    if (!Number.isFinite(this.ratio) || this.ratio <= 0)
      this.ratio = baseRatio
    this.samples = 0
    this.totalSec = 0
  }

  sample(deltaSec: number, nowMs: number): number | null {
    if (!this.enabled)
      return null
    if (deltaSec <= 0 || deltaSec > 0.1)
      return null
    this.samples++
    this.totalSec += deltaSec
    if (this.samples < SAMPLE_WINDOW)
      return null
    const avg = this.totalSec / this.samples
    this.samples = 0
    this.totalSec = 0
    if (avg > SLOW_AVG_SEC && this.ratio > this.minRatio && nowMs - this.lastStepAt >= COOLDOWN_MS) {
      this.ratio = Math.max(this.minRatio, Math.round((this.ratio - STEP_DOWN) * 100) / 100)
      this.lastStepAt = nowMs
      return this.ratio
    }
    return null
  }
}
