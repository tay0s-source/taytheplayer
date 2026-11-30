import type { Vec } from './detection';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 1.9;
export const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

export function defaultRoomZoom(width: number, height: number, touch: boolean) {
  if (touch) return width > height ? 1.2 : 1.15;
  return width >= 1440 ? 1.35 : 1.3;
}

export function fitRoom(width: number, height: number, room: { width: number; height: number }) {
  return Math.min(width / room.width, height / room.height);
}

export function framePoints(tay: Vec, points: readonly Vec[], width: number, height: number, zoom: number) {
  let left = tay.x, right = tay.x, top = tay.y, bottom = tay.y;
  for (const point of points) {
    left = Math.min(left, point.x);
    right = Math.max(right, point.x);
    top = Math.min(top, point.y);
    bottom = Math.max(bottom, point.y);
  }
  return { x: (left + right) / 2, y: (top + bottom) / 2,
    zoom: Math.min(zoom, width / (right - left + 150), height / (bottom - top + 166)) };
}
