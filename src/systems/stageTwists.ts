import { dist, hasLineOfSight, inCone, type Rect, type Vec } from './detection';

export const studioMirror = { left: 610, right: 845, y: 41 };
export const stove = { x: 625, y: 556 };
export const webcam = { x: 1204, y: 250 };
export const beatMs = 500;
export const beatPhase = (time: number) => ((time % beatMs) + beatMs) % beatMs / beatMs;
export const onBeat = (time: number) => Math.min(beatPhase(time), 1 - beatPhase(time)) <= 0.2;
export const byStove = (p: Vec) => dist(p, stove) <= 125;
export const smokeAt = (t: number): Rect | undefined =>
  t % 7200 < 2900 ? { x: 590, y: 490, w: 106, h: 81 } : undefined;
export const drillAt = (t: number) => ({ alarm: t % 12_000 < 6200, flash: t % 12_000 < 6200 && t % 2200 < 330 });

export function mirrorSight(from: Vec, to: Vec, facing: number, range: number, half: number, blockers: Rect[]) {
  const y = studioMirror.y;
  if (from.y <= y || to.y <= y) return false;
  const reflected = { x: to.x, y: 2 * y - to.y };
  const factor = (y - from.y) / (reflected.y - from.y);
  const hit = { x: from.x + (to.x - from.x) * factor, y };
  return hit.x >= studioMirror.left && hit.x <= studioMirror.right
    && inCone(from, facing, reflected, range, half)
    && hasLineOfSight(from, hit, blockers) && hasLineOfSight(hit, to, blockers);
}

export function cameraSuspicion(meter: number, seen: boolean, delta: number) {
  return Math.min(100, Math.max(0, meter + delta / 1000 * (seen ? 30 : -12)));
}
