import Phaser from 'phaser';
import type { TimeOfDay, Weather } from './weather';
import { colors } from '../ui/theme';
import { bakeRoom, type RoomTheme } from '../ui/roomArt';
import type { RoomData } from '../data/types';
import type { Light, Rect, Vec } from './detection';

/** Tall objects block sight; low furniture (bed, couch, table) does not. */
const BLOCKS_SIGHT = new Set(['wall', 'closet', 'screen', 'board']);
const NON_SOLID = new Set(['curtain']);

export interface LampLight extends Light {
  shade: Phaser.GameObjects.Arc;
  halo: Phaser.GameObjects.Arc;
}

export interface BuiltRoom {
  solids: Phaser.Physics.Arcade.StaticGroup;
  solidRects: Rect[];
  blockers: Rect[];
  lamps: LampLight[];
  windows: Vec[];
}

export function buildRoom(scene: Phaser.Scene, room: RoomData, theme?: RoomTheme, weather?: Weather, time?: TimeOfDay): BuiltRoom {
  const solids = scene.physics.add.staticGroup();
  const solidRects: Rect[] = [];
  const blockers: Rect[] = [];
  const lamps: LampLight[] = [];
  const { width: W, height: H, wall: t } = room;
  const windows = bakeRoom(scene, room, theme, weather, time);

  const rect = (r: Rect, type: string) => {
    const x = r.x + r.w / 2, y = r.y + r.h / 2;
    if (!NON_SOLID.has(type)) {
      solids.add(scene.add.rectangle(x, y, r.w, r.h).setVisible(false));
      solidRects.push(r);
    }
    if (BLOCKS_SIGHT.has(type)) blockers.push(r);
    if (type === 'lamp') {
      const size = Math.min(r.w, r.h) * 0.46;
      scene.add.ellipse(x + 3, y + 5, size * 2 + 8, size * 2 + 5, 0x180e28, 0.7).setDepth(2);
      const halo = scene.add.circle(x, y, size + 6, 0xffae70, 0.25).setDepth(2);
      const shade = scene.add.circle(x, y, size, colors.gold).setStrokeStyle(2, 0x73402c).setDepth(2);
      scene.add.circle(x - 3, y - 3, size * 0.27, 0xfff2b8, 0.55).setDepth(2);
      lamps.push({ x, y, radius: 230, on: true, shade, halo });
    }
  };

  rect({ x: 0, y: 0, w: W, h: t }, 'wall');
  rect({ x: 0, y: H - t, w: W, h: t }, 'wall');
  rect({ x: 0, y: 0, w: t, h: H }, 'wall');
  rect({ x: W - t, y: 0, w: t, h: H }, 'wall');
  for (const f of room.furniture) rect(f, f.type);
  return { solids, solidRects, blockers, lamps, windows };
}

export function setLamp(lamp: LampLight, on: boolean) {
  lamp.on = on;
  lamp.halo.setVisible(on);
  lamp.shade.setFillStyle(on ? colors.gold : 0x5a5030);
}
