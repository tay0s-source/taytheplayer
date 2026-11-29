import Phaser from 'phaser';
import { colors } from '../ui/theme';

export interface Furniture { type: string; x: number; y: number; w: number; h: number }
export interface RoomData {
  width: number; height: number; wall: number; floor: string;
  spawn: { x: number; y: number };
  furniture: Furniture[];
}

const FURNITURE_COLOR: Record<string, number> = {
  bed: 0x8a3d8f, closet: 0x5a3a2a, couch: 0x3b4fa0, table: 0x6b4a30,
  lamp: colors.gold, wall: 0x2a2458,
};

/** Draws the room and returns a static group of solid bodies. */
export function buildRoom(scene: Phaser.Scene, room: RoomData) {
  const solids = scene.physics.add.staticGroup();
  const { width: W, height: H, wall: t } = room;

  scene.add.rectangle(W / 2, H / 2, W, H, Phaser.Display.Color.HexStringToColor(room.floor).color);

  const rect = (x: number, y: number, w: number, h: number, color: number, label?: string) => {
    const r = scene.add.rectangle(x + w / 2, y + h / 2, w, h, color).setStrokeStyle(2, 0x000000, 0.35);
    solids.add(r);
    if (label) {
      scene.add.text(x + w / 2, y + h / 2, label, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', color: '#ffffff',
      }).setOrigin(0.5).setAlpha(0.7);
    }
    return r;
  };

  // Outer walls
  const wc = FURNITURE_COLOR.wall;
  rect(0, 0, W, t, wc);
  rect(0, H - t, W, t, wc);
  rect(0, 0, t, H, wc);
  rect(W - t, 0, t, H, wc);

  for (const f of room.furniture) {
    rect(f.x, f.y, f.w, f.h, FURNITURE_COLOR[f.type] ?? 0x444444, f.type === 'wall' ? undefined : f.type);
  }
  return solids;
}
