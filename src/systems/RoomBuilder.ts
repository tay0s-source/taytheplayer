import Phaser from 'phaser';
import { colors } from '../ui/theme';
import type { RoomData } from '../data/types';
import type { Light, Rect } from './detection';

const FURNITURE_COLOR: Record<string, number> = {
  bed: 0x8a3d8f, closet: 0x5a3a2a, couch: 0x3b4fa0, table: 0x6b4a30,
  lamp: colors.gold, wall: 0x2a2458, basket: 0x9c8a6a, curtain: 0xb0306e,
  tv: 0x1c1c30, weights: 0x55556a, tub: 0x8fa9c0, board: 0x2fb8a6, easel: 0x8b6b4a, desk: 0x5a4030,
  plant: 0x2f7a4a, screen: 0x6a5a8a, piano: 0x121218, statue: 0xb8b8c8, bar: 0x4a2a3a,
};

/** Tall objects block sight; low furniture (bed, couch, table) does not. */
const BLOCKS_SIGHT = new Set(['wall', 'closet', 'screen', 'board']);
/** Things Tay can walk past (curtains hang on the wall). */
const NON_SOLID = new Set(['curtain']);

export interface LampLight extends Light { glow: Phaser.GameObjects.Arc; body: Phaser.GameObjects.Rectangle }

export interface BuiltRoom {
  solids: Phaser.Physics.Arcade.StaticGroup;
  solidRects: Rect[];
  blockers: Rect[];
  lamps: LampLight[];
}

/** Draws the room and returns colliders, sight blockers and lamps. */
export function buildRoom(scene: Phaser.Scene, room: RoomData): BuiltRoom {
  const solids = scene.physics.add.staticGroup();
  const solidRects: Rect[] = [];
  const blockers: Rect[] = [];
  const lamps: LampLight[] = [];
  const { width: W, height: H, wall: t } = room;

  scene.add.rectangle(W / 2, H / 2, W, H, Phaser.Display.Color.HexStringToColor(room.floor).color);
  for (const c of room.creaky) {
    scene.add.rectangle(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, 0x2a2050).setStrokeStyle(1, 0x5a4a90, 0.6);
  }

  const rect = (r: Rect, type: string, label?: string) => {
    const shape = scene.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, FURNITURE_COLOR[type] ?? 0x444444)
      .setStrokeStyle(2, 0x000000, 0.35).setDepth(1);
    if (!NON_SOLID.has(type)) { solids.add(shape); solidRects.push(r); }
    if (BLOCKS_SIGHT.has(type)) blockers.push(r);
    if (label) {
      scene.add.text(r.x + r.w / 2, r.y + r.h / 2, label, {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '13px', color: '#ffffff',
      }).setOrigin(0.5).setAlpha(0.6).setDepth(1);
    }
    return shape;
  };

  rect({ x: 0, y: 0, w: W, h: t }, 'wall');
  rect({ x: 0, y: H - t, w: W, h: t }, 'wall');
  rect({ x: 0, y: 0, w: t, h: H }, 'wall');
  rect({ x: W - t, y: 0, w: t, h: H }, 'wall');

  for (const f of room.furniture) {
    const shape = rect(f, f.type, ['wall', 'lamp', 'curtain'].includes(f.type) ? undefined : f.type);
    if (f.type === 'lamp') {
      const x = f.x + f.w / 2, y = f.y + f.h / 2;
      const glow = scene.add.circle(x, y, 230, colors.gold, 0.1).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
      lamps.push({ x, y, radius: 230, on: true, glow, body: shape });
    }
  }

  // Night darkness over the floor; lamp glows sit above it.
  scene.add.rectangle(W / 2, H / 2, W, H, 0x05061a, 0.38).setDepth(5);
  return { solids, solidRects, blockers, lamps };
}

export function setLamp(lamp: LampLight, on: boolean) {
  lamp.on = on;
  lamp.glow.setVisible(on);
  lamp.body.setFillStyle(on ? colors.gold : 0x5a5030);
}
