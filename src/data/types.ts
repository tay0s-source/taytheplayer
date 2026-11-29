import type { Rect, Vec } from '../systems/detection';

export interface Furniture extends Rect { type: string }

export interface SpotData {
  id: string;
  type: string;
  label: string;
  /** Where Tay stands to use it. */
  x: number; y: number;
  security: number; // 1-5
  enterMs: number;
  exitMs: number;
  /** Uses before the husband gets wise to it. */
  maxUses: number;
}

export interface HusbandData {
  name: string;
  personality: string;
  speed: number;
  coneRange: number;
  coneAngle: number; // degrees, full width
  hearing: number;
  paranoia: number; // 0..1
  checkEvery: number; // seconds between random spot checks
  searchMs: number;
  arriveAfter: number; // seconds
  spawn: Vec;
  patrol: Vec[];
}

export interface RoomData {
  width: number; height: number; wall: number; floor: string;
  spawn: Vec;
  furniture: Furniture[];
  hidingSpots: SpotData[];
  creaky: Rect[];
}

export interface StageData {
  id: string;
  name: string;
  order: number;
  room: RoomData;
  husband: HusbandData;
}
