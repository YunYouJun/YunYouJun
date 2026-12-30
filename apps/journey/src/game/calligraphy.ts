import { seaEdge, start, stations } from './layout'

export type TitleCharId = 'yun' | 'you' | 'ji'
export type TitlePieceId = 'plane' | 'yun' | 'you' | 'ji' | 'seal'
export type BrushPoint = readonly [number, number]

export interface BrushStroke {
  readonly pts: readonly BrushPoint[]
  readonly width: number
  readonly weight: number
}

export interface TitleProgress {
  overall: number
  chars: Record<TitleCharId, number>
  started: boolean
  plane: boolean
  yun: boolean
  you: boolean
  ji: boolean
  seal: boolean
  writtenCount: number
  complete: boolean
}

export interface StrokeWindow {
  start: number
  end: number
}

export interface BrushTip {
  x: number
  y: number
  angleDeg: number
  pressure: number
}

export interface CharacterPlaybackFrame {
  done: boolean
  activeStrokeIndex: number
  progresses: number[]
  tip: BrushTip | null
}

// Keep in sync with stroke weight sums in src/art/titleGlyphs.ts (tested in calligraphy.test.ts).
export const charWeights: Readonly<Record<TitleCharId, number>> = {
  yun: 4.3,
  you: 9.9,
  ji: 5.55,
}

export const titleWritingSpan = {
  startX: start + 0.15,
  endX: stations.yearbook,
} as const

const totalCharWeight = charWeights.yun + charWeights.you + charWeights.ji
const yunEndShare = charWeights.yun / totalCharWeight
const youEndShare = (charWeights.yun + charWeights.you) / totalCharWeight
const writingDistance = titleWritingSpan.endX - titleWritingSpan.startX

export const charProgressRanges: Readonly<Record<TitleCharId, readonly [number, number]>> = {
  yun: [0, yunEndShare],
  you: [yunEndShare, youEndShare],
  ji: [youEndShare, 1],
}

// Completion X positions reflecting continuous uniform-velocity brush writing across the trail.
export const titleMilestones: Readonly<Record<TitlePieceId, number>> = {
  plane: stations.launch,
  yun: titleWritingSpan.startX + writingDistance * yunEndShare,
  you: titleWritingSpan.startX + writingDistance * youEndShare,
  ji: stations.yearbook,
  seal: stations.yearbook,
}

const UNLOCK_EPS = 0.15

function clamp01(value: number) {
  if (!Number.isFinite(value))
    return 0
  return Math.min(1, Math.max(0, value))
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
}

export function charProgressFromOverall(overall: number): Record<TitleCharId, number> {
  const o = clamp01(overall)
  const local = (range: readonly [number, number]) => {
    const span = range[1] - range[0]
    return span > 0 ? clamp01((o - range[0]) / span) : 0
  }
  return {
    yun: local(charProgressRanges.yun),
    you: local(charProgressRanges.you),
    ji: local(charProgressRanges.ji),
  }
}

export const titleFadeSpan = {
  hiddenX: seaEdge + 0.55,
  visibleX: start - 0.15,
} as const

export function titleVisibilityAt(x: number, phase: 'trail' | 'turn' | 'meadow' | 'home'): number {
  if (phase !== 'trail' || !Number.isFinite(x))
    return 1
  const t = clamp01((x - titleFadeSpan.hiddenX) / (titleFadeSpan.visibleX - titleFadeSpan.hiddenX))
  return t * t * (3 - 2 * t)
}

export function titleProgressAt(furthest: number, phase: 'trail' | 'turn' | 'meadow' | 'home'): TitleProgress {
  if (phase !== 'trail') {
    return {
      overall: 1,
      chars: { yun: 1, you: 1, ji: 1 },
      started: true,
      plane: true,
      yun: true,
      you: true,
      ji: true,
      seal: true,
      writtenCount: 3,
      complete: true,
    }
  }
  const overall = clamp01((furthest - titleWritingSpan.startX) / writingDistance)
  const chars = charProgressFromOverall(overall)
  const plane = furthest >= titleMilestones.plane - UNLOCK_EPS
  const yun = chars.yun >= 1
  const you = chars.you >= 1
  const ji = chars.ji >= 1
  const seal = furthest >= titleMilestones.seal - UNLOCK_EPS || overall >= 1
  const writtenCount = Number(yun) + Number(you) + Number(ji)
  return {
    overall,
    chars,
    started: overall > 0,
    plane,
    yun,
    you,
    ji,
    seal,
    writtenCount,
    complete: plane && yun && you && ji && seal,
  }
}

/** Realistic brush nib pressure curve: entry press, mid glide, exit taper. */
export function brushPressure(t: number): number {
  const u = clamp01(t)
  if (u <= 0.14) {
    const f = u / 0.14
    return 0.68 + (1.08 - 0.68) * (1 - (1 - f) ** 2)
  }
  if (u <= 0.52) {
    const f = (u - 0.14) / 0.38
    return 1.08 + (0.86 - 1.08) * f
  }
  if (u <= 0.82) {
    const f = (u - 0.52) / 0.3
    return 0.86 + (0.96 - 0.86) * f
  }
  const f = (u - 0.82) / 0.18
  return 0.96 + (0.44 - 0.96) * f * f
}

export interface PolylineSample {
  x: number
  y: number
  tx: number
  ty: number
  totalLength: number
}

export function samplePolyline(pts: readonly BrushPoint[], t: number): PolylineSample {
  if (pts.length === 0)
    return { x: 0, y: 0, tx: 1, ty: 0, totalLength: 0 }
  if (pts.length === 1)
    return { x: pts[0][0], y: pts[0][1], tx: 1, ty: 0, totalLength: 0 }

  const segLengths: number[] = []
  let totalLength = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
    segLengths.push(len)
    totalLength += len
  }
  if (totalLength <= 1e-6)
    return { x: pts[0][0], y: pts[0][1], tx: 1, ty: 0, totalLength: 0 }

  const target = clamp01(t) * totalLength
  let acc = 0
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i]
    const nextAcc = acc + len
    if (target <= nextAcc || i === segLengths.length - 1) {
      const local = len > 1e-6 ? clamp01((target - acc) / len) : 0
      const a = pts[i]
      const b = pts[i + 1]
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const inv = len > 1e-6 ? 1 / len : 0
      return {
        x: a[0] + dx * local,
        y: a[1] + dy * local,
        tx: len > 1e-6 ? dx * inv : 1,
        ty: len > 1e-6 ? dy * inv : 0,
        totalLength,
      }
    }
    acc = nextAcc
  }
  const last = pts[pts.length - 1]
  return { x: last[0], y: last[1], tx: 1, ty: 0, totalLength }
}

function fmt(n: number) {
  return n.toFixed(1)
}

/**
 * Generates a closed variable-width SVG brush ribbon path from `0` to `progress`
 * along a stroke's centerline skeleton.
 */
export function buildBrushRibbonPath(
  pts: readonly BrushPoint[],
  width: number,
  progress: number,
): string {
  const p = clamp01(progress)
  if (pts.length < 2 || width <= 0 || p <= 0.001)
    return ''

  const steps = Math.max(12, Math.min(28, pts.length * 6))
  const leftEdge: BrushPoint[] = []
  const rightEdge: BrushPoint[] = []
  let startSample: PolylineSample | null = null
  let endSample: PolylineSample | null = null

  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * p
    const sample = samplePolyline(pts, u)
    if (i === 0)
      startSample = sample
    if (i === steps)
      endSample = sample
    const nx = -sample.ty
    const ny = sample.tx
    const half = 0.5 * width * brushPressure(u)
    leftEdge.push([sample.x + nx * half, sample.y + ny * half])
    rightEdge.push([sample.x - nx * half, sample.y - ny * half])
  }

  if (!startSample || !endSample)
    return ''

  const startRadius = 0.5 * width * brushPressure(0) * 0.72
  const entryCapX = startSample.x - startSample.tx * startRadius
  const entryCapY = startSample.y - startSample.ty * startRadius

  // Tapered wet brush tip extending slightly past the current arc-length sample.
  const tipRadius = 0.5 * width * brushPressure(p) * (p < 0.99 ? 0.85 : 0.42)
  const tipX = endSample.x + endSample.tx * tipRadius
  const tipY = endSample.y + endSample.ty * tipRadius

  const parts: string[] = [`M${fmt(leftEdge[0][0])} ${fmt(leftEdge[0][1])}`]
  for (let i = 1; i < leftEdge.length; i++)
    parts.push(`L${fmt(leftEdge[i][0])} ${fmt(leftEdge[i][1])}`)
  parts.push(`Q${fmt(tipX)} ${fmt(tipY)} ${fmt(rightEdge[rightEdge.length - 1][0])} ${fmt(rightEdge[rightEdge.length - 1][1])}`)
  for (let i = rightEdge.length - 2; i >= 0; i--)
    parts.push(`L${fmt(rightEdge[i][0])} ${fmt(rightEdge[i][1])}`)
  parts.push(`Q${fmt(entryCapX)} ${fmt(entryCapY)} ${fmt(leftEdge[0][0])} ${fmt(leftEdge[0][1])}Z`)

  return parts.join('')
}

export function strokeTimings(
  strokes: readonly BrushStroke[],
  totalDurationMs: number,
  gapShare = 0.08,
): StrokeWindow[] {
  if (strokes.length === 0 || totalDurationMs <= 0)
    return []
  const totalWeight = strokes.reduce((sum, s) => sum + Math.max(0.1, s.weight), 0)
  const clampedGap = Math.min(0.3, Math.max(0, Number.isFinite(gapShare) ? gapShare : 0.08))
  const liftShare = strokes.length > 1 ? clampedGap : 0
  const drawTotal = totalDurationMs * (1 - liftShare)
  const pauseEach = strokes.length > 1 ? (totalDurationMs * liftShare) / (strokes.length - 1) : 0

  const windows: StrokeWindow[] = []
  let cursor = 0
  for (let i = 0; i < strokes.length; i++) {
    const duration = drawTotal * (Math.max(0.1, strokes[i].weight) / totalWeight)
    const start = cursor
    const end = i === strokes.length - 1 ? totalDurationMs : start + duration
    windows.push({ start, end })
    cursor = end + pauseEach
  }
  return windows
}

export function evaluateCharacterPlayback(
  strokes: readonly BrushStroke[],
  elapsedMs: number,
  totalDurationMs: number,
  gapShare = 0.08,
): CharacterPlaybackFrame {
  if (strokes.length === 0 || totalDurationMs <= 0) {
    return { done: true, activeStrokeIndex: -1, progresses: [], tip: null }
  }
  if (elapsedMs >= totalDurationMs) {
    return {
      done: true,
      activeStrokeIndex: -1,
      progresses: strokes.map(() => 1),
      tip: null,
    }
  }

  const time = Math.max(0, elapsedMs)
  const windows = strokeTimings(strokes, totalDurationMs, gapShare)
  const progresses: number[] = []
  let activeStrokeIndex = -1
  let tip: BrushTip | null = null

  for (let i = 0; i < strokes.length; i++) {
    const w = windows[i]
    if (time <= w.start) {
      progresses.push(0)
      continue
    }
    if (time >= w.end) {
      progresses.push(1)
      continue
    }
    const linear = clamp01((time - w.start) / Math.max(1e-6, w.end - w.start))
    const eased = easeInOutQuad(linear)
    progresses.push(eased)
    activeStrokeIndex = i
    const sample = samplePolyline(strokes[i].pts, eased)
    tip = {
      x: sample.x,
      y: sample.y,
      angleDeg: (Math.atan2(sample.ty, sample.tx) * 180) / Math.PI,
      pressure: brushPressure(eased),
    }
  }

  return { done: false, activeStrokeIndex, progresses, tip }
}
