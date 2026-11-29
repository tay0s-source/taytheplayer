export type MoveMode = 'walk' | 'sneak' | 'run';

export const BASE_SPEED: Record<MoveMode, number> = { sneak: 85, walk: 170, run: 280 };

/** Noise radius (px) emitted per mode while moving. Used by hearing in Milestone 3. */
export const NOISE_RADIUS: Record<MoveMode, number> = { sneak: 30, walk: 140, run: 320 };

/** Speed stat 5 is neutral; each point is +/-6%. */
export function moveSpeed(mode: MoveMode, speedStat = 5): number {
  return BASE_SPEED[mode] * (1 + (speedStat - 5) * 0.06);
}

/** Normalize an input vector so diagonals are not faster. */
export function normalize(x: number, y: number): [number, number] {
  const len = Math.hypot(x, y);
  if (len < 0.15) return [0, 0];
  const m = Math.min(1, len);
  return [(x / len) * m, (y / len) * m];
}
