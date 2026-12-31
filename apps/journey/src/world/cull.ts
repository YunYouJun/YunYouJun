export const TRAIL_CULL_MARGIN = 22

let activeTrailCullMargin = TRAIL_CULL_MARGIN

export function getTrailCullMargin(): number {
  return activeTrailCullMargin
}

export function setTrailCullMargin(margin: number) {
  activeTrailCullMargin = margin
}

export function inTrailRange(gameX: number, x: number, margin = activeTrailCullMargin): boolean {
  return Math.abs(gameX - x) <= margin
}
