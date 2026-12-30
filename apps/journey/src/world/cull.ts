export const TRAIL_CULL_MARGIN = 22

export function inTrailRange(gameX: number, x: number, margin = TRAIL_CULL_MARGIN): boolean {
  return Math.abs(gameX - x) <= margin
}
