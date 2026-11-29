// Pure detection math. No Phaser imports so it can be unit-tested.

export interface Vec { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface Light { x: number; y: number; radius: number; on: boolean }
export type Level = 'calm' | 'suspicious' | 'alert';
export type Stance = 'idle' | 'sneak' | 'walk' | 'run';

export const SUSPICIOUS_AT = 35;
export const ALERT_AT = 70;
export const CAUGHT_AT = 100;

export function levelFor(meter: number): Level {
  if (meter >= ALERT_AT) return 'alert';
  if (meter >= SUSPICIOUS_AT) return 'suspicious';
  return 'calm';
}

export const dist = (a: Vec, b: Vec) => Math.hypot(b.x - a.x, b.y - a.y);

/** Signed smallest difference from angle a to angle b, in (-PI, PI]. */
export function angleDiff(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function inCone(from: Vec, facing: number, to: Vec, range: number, halfAngle: number): boolean {
  if (dist(from, to) > range) return false;
  return Math.abs(angleDiff(facing, Math.atan2(to.y - from.y, to.x - from.x))) <= halfAngle;
}

/** Liang-Barsky: parametric t (0..1) where segment a->b first enters rect r, or null. */
export function segmentRectT(a: Vec, b: Vec, r: Rect): number | null {
  const dx = b.x - a.x, dy = b.y - a.y;
  const p = [-dx, dx, -dy, dy];
  const q = [a.x - r.x, r.x + r.w - a.x, a.y - r.y, r.y + r.h - a.y];
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; }
      else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
  }
  return t0;
}

/** Fraction (0..1) of a->b that is clear before the first blocker. */
export function rayClearFraction(a: Vec, b: Vec, blockers: Rect[]): number {
  let best = 1;
  for (const r of blockers) {
    const t = segmentRectT(a, b, r);
    if (t !== null && t < best) best = t;
  }
  return best;
}

export const hasLineOfSight = (a: Vec, b: Vec, blockers: Rect[]) => rayClearFraction(a, b, blockers) >= 1;

/** 0..1 brightness at p: ambient darkness, raised by lamps that are on. */
export function lightLevel(p: Vec, lights: Light[], ambient = 0.35): number {
  let l = ambient;
  for (const li of lights) {
    if (!li.on) continue;
    const d = dist(p, li);
    if (d < li.radius) l = Math.max(l, 1 - (d / li.radius) * 0.6);
  }
  return Math.min(1, l);
}

const STANCE_FACTOR: Record<Stance, number> = { idle: 0.8, sneak: 0.55, walk: 1, run: 1.35 };

/** How easy Tay is to see. Stealth stat 5 is neutral, each point is 7%. */
export function visibility(light: number, stance: Stance, stealthStat = 5): number {
  return Math.max(0.05, light * STANCE_FACTOR[stance] * (1 - (stealthStat - 5) * 0.07));
}

/** Detection meter gain per second while Tay is in sight. Closer is faster. */
export function sightGain(d: number, range: number, vis: number): number {
  if (d > range) return 0;
  return 120 * (1 - 0.65 * (d / range)) * vis;
}

/** Noise heard if the listener is inside the noise radius scaled by their hearing. */
export const hears = (noiseRadius: number, d: number, hearing = 1) => d <= noiseRadius * hearing;

/** Chance a spot gets checked. Higher security and lower paranoia mean safer. */
export function searchChance(security: number, paranoia: number, overused = false): number {
  const base = paranoia * (6 - security) / 5;
  return Math.max(0, Math.min(1, base + (overused ? 0.5 : 0)));
}
