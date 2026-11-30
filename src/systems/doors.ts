import { hasLineOfSight, type Vec } from './detection';

export interface DoorData extends Vec {
  id: string;
  orientation: 'horizontal' | 'vertical';
  width: number;
  startOpen: boolean;
  creaky: boolean;
}

export const DOOR_DEPTH = 24;

export function doorRect(door: DoorData) {
  const w = door.orientation === 'horizontal' ? door.width : DOOR_DEPTH;
  const h = door.orientation === 'vertical' ? door.width : DOOR_DEPTH;
  return { x: door.x - w / 2, y: door.y - h / 2, w, h };
}

export function doorTransmission(from: Vec, to: Vec, closed: readonly DoorData[]) {
  return closed.reduce((volume, door) => hasLineOfSight(from, to, [doorRect(door)]) ? volume : volume * 0.4, 1);
}
