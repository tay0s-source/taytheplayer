import Phaser from 'phaser';
import { colors, fonts } from '../ui/theme';
import { vignette } from '../ui/backdrop';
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

  // Floor: base color with soft plank lines.
  const floor = Phaser.Display.Color.HexStringToColor(room.floor).color;
  scene.add.rectangle(W / 2, H / 2, W, H, floor);
  const fg = scene.add.graphics();
  fg.lineStyle(1, 0xffffff, 0.035);
  for (let y = t; y < H; y += 40) fg.lineBetween(0, y, W, y);
  for (let y = t, row = 0; y < H; y += 40, row++) {
    for (let x = (row % 2) * 90; x < W; x += 180) fg.lineBetween(x, y, x, y + 40);
  }
  // Creaky boards: warped, darker planks.
  for (const c of room.creaky) {
    fg.fillStyle(0x000000, 0.18).fillRect(c.x, c.y, c.w, c.h);
    fg.lineStyle(1, 0xc9b8ff, 0.16);
    for (let y = c.y + 8; y < c.y + c.h; y += 12) fg.lineBetween(c.x + 4, y, c.x + c.w - 4, y + 2);
  }

  const deco = scene.add.graphics().setDepth(1);
  const rect = (r: Rect, type: string, label?: string) => {
    const base = FURNITURE_COLOR[type] ?? 0x444444;
    const shape = scene.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, base).setDepth(1);
    if (type !== 'lamp') shape.setFillStyle(base, 0); // collider only; `decorate` draws the look
    decorate(deco, r, type, base);
    if (!NON_SOLID.has(type)) { solids.add(shape); solidRects.push(r); }
    if (BLOCKS_SIGHT.has(type)) blockers.push(r);
    if (label) {
      scene.add.text(r.x + r.w / 2, r.y + r.h - 10, label.toUpperCase(), {
        fontFamily: fonts.family, fontSize: '10px', color: '#ffffff', fontStyle: 'bold',
      }).setOrigin(0.5).setAlpha(0.35).setDepth(1);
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
  vignette(scene, 29, 0.55);
  return { solids, solidRects, blockers, lamps };
}

const shade = (c: number, f: number) => {
  const col = Phaser.Display.Color.IntegerToColor(c);
  return f > 0 ? col.lighten(f * 100).color : col.darken(-f * 100).color;
};

/** Top-down furniture art drawn in code (easy to swap for sprites later). */
function decorate(g: Phaser.GameObjects.Graphics, r: Rect, type: string, base: number) {
  const { x, y, w, h } = r;
  const horiz = w >= h;
  if (type === 'wall') {
    g.fillStyle(base).fillRect(x, y, w, h).fillStyle(shade(base, 0.12)).fillRect(x, y, w, Math.min(4, h));
    return;
  }
  if (type === 'lamp' || type === 'curtain') {
    if (type === 'curtain') {
      g.fillStyle(base).fillRect(x, y, w, h).lineStyle(2, shade(base, -0.25), 0.8);
      for (let i = y + 8; i < y + h; i += 12) g.lineBetween(x, i, x + w, i);
    }
    return;
  }
  const rad = Math.min(10, w / 4, h / 4);
  g.fillStyle(0x000000, 0.35).fillRoundedRect(x + 5, y + 7, w, h, rad);
  g.fillStyle(base).fillRoundedRect(x, y, w, h, rad);
  g.fillStyle(shade(base, 0.18), 0.5).fillRoundedRect(x + 3, y + 3, w - 6, Math.max(4, Math.min(12, h * 0.25)), rad / 2);
  g.lineStyle(2, shade(base, -0.3), 0.9).strokeRoundedRect(x, y, w, h, rad);

  switch (type) {
    case 'bed': {
      const pw = horiz ? (w - 30) / 2 : w - 20;
      g.fillStyle(0xf1e6ff).fillRoundedRect(x + 10, y + 10, pw, 26, 8);
      if (horiz) g.fillRoundedRect(x + 20 + pw, y + 10, pw, 26, 8);
      g.fillStyle(shade(base, -0.15)).fillRoundedRect(x + 4, y + 46, w - 8, h - 50, 8);
      g.lineStyle(3, 0xffc94a, 0.7).lineBetween(x + 6, y + 56, x + w - 6, y + 56);
      break;
    }
    case 'closet':
      g.lineStyle(2, shade(base, -0.45)).lineBetween(horiz ? x + w / 2 : x, horiz ? y : y + h / 2, horiz ? x + w / 2 : x + w, horiz ? y + h : y + h / 2);
      g.fillStyle(0xffc94a).fillCircle(horiz ? x + w / 2 - 6 : x + w - 10, horiz ? y + h / 2 : y + h / 2 - 6, 3)
        .fillCircle(horiz ? x + w / 2 + 6 : x + w - 10, horiz ? y + h / 2 : y + h / 2 + 6, 3);
      break;
    case 'couch': {
      g.fillStyle(shade(base, -0.2));
      if (horiz) g.fillRoundedRect(x + 4, y + 4, w - 8, h * 0.35, 6); else g.fillRoundedRect(x + 4, y + 4, w * 0.35, h - 8, 6);
      g.lineStyle(2, shade(base, -0.35), 0.8);
      const n = 3;
      for (let i = 1; i < n; i++) {
        if (horiz) g.lineBetween(x + (w * i) / n, y + h * 0.4, x + (w * i) / n, y + h - 4);
        else g.lineBetween(x + w * 0.4, y + (h * i) / n, x + w - 4, y + (h * i) / n);
      }
      break;
    }
    case 'table': case 'desk':
      g.fillStyle(shade(base, 0.12)).fillRoundedRect(x + 8, y + 8, w - 16, h - 16, 6);
      g.fillStyle(0xf1e6ff, 0.8).fillCircle(x + w * 0.35, y + h * 0.5, Math.min(w, h) * 0.12);
      if (type === 'desk') g.fillStyle(0x7fd6ff, 0.6).fillRect(x + w * 0.55, y + 12, w * 0.3, h * 0.35);
      break;
    case 'tub':
      g.fillStyle(0x6fc3e8, 0.85).fillRoundedRect(x + 10, y + 10, w - 20, h - 20, 20);
      g.fillStyle(0xffffff, 0.4).fillCircle(x + w * 0.3, y + h * 0.4, 6).fillCircle(x + w * 0.6, y + h * 0.6, 4);
      break;
    case 'plant':
      g.fillStyle(0x3fa05a).fillCircle(x + w * 0.35, y + h * 0.4, w * 0.3).fillCircle(x + w * 0.65, y + h * 0.45, w * 0.28)
        .fillStyle(0x5fd07a).fillCircle(x + w * 0.5, y + h * 0.6, w * 0.26);
      break;
    case 'tv':
      g.fillStyle(0x7f6bff, 0.5).fillRect(x + 6, y + 4, w - 12, h - 8);
      break;
    case 'piano':
      g.fillStyle(0xf5f0ff).fillRect(x + 8, y + h - 26, w - 16, 18);
      g.lineStyle(1, 0x111111);
      for (let i = x + 14; i < x + w - 10; i += 9) g.lineBetween(i, y + h - 26, i, y + h - 8);
      break;
    case 'bar':
      g.fillStyle(shade(base, 0.25)).fillRect(x + 4, y + 4, w - 8, 10);
      [0xff3fa4, 0xffc94a, 0x3ddc84, 0x7b2cff].forEach((c, i) => g.fillStyle(c).fillCircle(x + 20 + i * 18, y + h * 0.6, 5));
      break;
    case 'basket':
      g.lineStyle(2, shade(base, -0.35), 0.8);
      for (let i = y + 8; i < y + h; i += 8) g.lineBetween(x + 4, i, x + w - 4, i);
      break;
    case 'easel':
      g.fillStyle(0xfdf6e3).fillRect(x + 8, y + 8, w - 16, h - 16).fillStyle(0xff3fa4).fillCircle(x + w / 2, y + h / 2, 8);
      break;
    case 'speaker':
      g.fillStyle(0x111111).fillCircle(x + w / 2, y + h * 0.35, w * 0.22).fillCircle(x + w / 2, y + h * 0.72, w * 0.15);
      break;
    case 'weights':
      g.lineStyle(4, 0xc9c9d9).lineBetween(x + 8, y + h / 2, x + w - 8, y + h / 2);
      g.fillStyle(0x222233).fillRect(x + 12, y + 8, 10, h - 16).fillRect(x + w - 22, y + 8, 10, h - 16);
      break;
    case 'board':
      g.lineStyle(2, 0xffffff, 0.6).lineBetween(x + w / 2, y + 10, x + w / 2, y + h - 10);
      break;
    case 'screen':
      g.lineStyle(2, shade(base, -0.4));
      for (let i = x + w / 3; i < x + w; i += w / 3) g.lineBetween(i, y, i, y + h);
      break;
    case 'statue':
      g.fillStyle(0xe8e8f0).fillCircle(x + w / 2, y + h / 2, Math.min(w, h) * 0.3);
      break;
  }
}

export function setLamp(lamp: LampLight, on: boolean) {
  lamp.on = on;
  lamp.glow.setVisible(on);
  lamp.body.setFillStyle(on ? colors.gold : 0x5a5030);
}
