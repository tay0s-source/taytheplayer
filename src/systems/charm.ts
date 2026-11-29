// Pure charm / scoring math.

export const CHARM_FULL = 100;

/** Positive gains scale with the charm stat (5 neutral, 8% per point) and perks. Penalties stay fixed. */
export function charmGain(base: number, charmStat = 5, perks: string[] = [], boost = 1): number {
  if (base <= 0) return base;
  let g = base * (1 + (charmStat - 5) * 0.08);
  if (perks.includes('cologne')) g *= 1.2;
  return Math.round(g * boost * 10) / 10;
}

export interface RunStats {
  alerted: boolean;
  timeSec: number;
  parSec: number;
  escapes: number;
}

/** 3 stars, minus one for going alert, one for missing par time, one per escape. Never below 1. */
export function computeStars(r: RunStats): number {
  let s = 3;
  if (r.alerted) s--;
  if (r.timeSec > r.parSec) s--;
  s -= r.escapes;
  return Math.max(1, s);
}

export function cashFor(stars: number, stageOrder: number): number {
  return 50 + stars * 50 + stageOrder * 25;
}
