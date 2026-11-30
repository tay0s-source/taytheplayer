import { angleDiff, dist, type Vec } from './detection';

const points = { cone: 10, hiding: 20, breath: 30, escape: 40, spotless: 60, ghost: 80, homework: 35, panic: 55 };
export type StyleEvent = keyof typeof points;
export const stylePoints = (event: StyleEvent) => points[event];
export const styleCash = (score: number) => Math.floor(score / 10);

/** Distance to the cone sector, including its two side edges and outer arc. */
export function coneDistance(origin: Vec, facing: number, halfAngle: number, range: number, point: Vec) {
  const radius = dist(origin, point);
  const angle = Math.abs(angleDiff(facing, Math.atan2(point.y - origin.y, point.x - origin.x)));
  if (angle <= halfAngle) return Math.max(0, radius - range);
  const edgeAngle = angle - halfAngle;
  const along = Math.max(0, Math.min(range, radius * Math.cos(edgeAngle)));
  return Math.hypot(radius * Math.sin(edgeAngle), radius * Math.cos(edgeAngle) - along);
}
