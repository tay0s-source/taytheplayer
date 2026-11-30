import Phaser from 'phaser';
import type { RoomData } from '../data/types';
import type { Rect, Vec } from '../systems/detection';
import { gradientFill } from './backdrop';
import { colors, fonts, glow } from './theme';
import { daylight, type TimeOfDay, type Weather } from '../systems/weather';
import { drawRoomTwistArt } from './roomTwistArt';

const themes = {
  salsa: { floor: 'plank', base: 0x68434d, wall: 0x673049, trim: 0xd3adc1, rug: 0x933546, sign: 'SALSA LOFT' },
  kitchen: { floor: 'tile', base: 0x66534a, wall: 0x5c3537, trim: 0xcda275, rug: 0xa05f3b, sign: 'SERVICE UPSTAIRS' },
  drill: { floor: 'carpet', base: 0x3e5355, wall: 0x314b50, trim: 0x81bfae, rug: 0x466572, sign: 'NIGHT OFF' },
  stream: { floor: 'concrete', base: 0x373255, wall: 0x252240, trim: 0xb57be4, rug: 0x514e98, sign: 'CO-OP LIVE' },
  detail: { floor: 'marble', base: 0x535363, wall: 0x393853, trim: 0xe1bf78, rug: 0x665474, sign: 'SKYLINE SUITE' },
  apartment: { floor: 'plank', base: 0x574059, wall: 0x52325b, trim: 0xb26683, rug: 0x702d6b, sign: 'AFTER HOURS' },
  penthouse: { floor: 'marble', base: 0x535767, wall: 0x2b3c5f, trim: 0xa6b4d2, rug: 0x3a4c86, sign: 'SKYLINE' },
  beachhouse: { floor: 'deck', base: 0x37565f, wall: 0x285451, trim: 0x8cc4b4, rug: 0x9a5a53, sign: 'HIGH TIDE' },
  loft: { floor: 'concrete', base: 0x505064, wall: 0x384053, trim: 0xbb899b, rug: 0x456c71, sign: 'STUDIO' },
  mansion: { floor: 'marble', base: 0x504054, wall: 0x542b51, trim: 0xd49d66, rug: 0x842b61, sign: 'GOLD ROOM' },
  townhouse: { floor: 'carpet', base: 0x4b485a, wall: 0x353d61, trim: 0x9d8abd, rug: 0x694669, sign: 'NIGHT OWL' },
  rooftop: { floor: 'tile', base: 0x514054, wall: 0x443252, trim: 0x9c73ad, rug: 0x883a69, sign: 'UP TOP' },
  party: { floor: 'tile', base: 0x5b345b, wall: 0x50254e, trim: 0xe075a9, rug: 0x7e426e, sign: 'LOVE CLUB' },
} as const;
export type RoomTheme = keyof typeof themes;

const furnitureColors: Record<string, number> = {
  bed: 0x974d78, closet: 0x734c45, couch: 0x5066a5, table: 0x916453,
  basket: 0x9c8a6a, curtain: 0xb0306e, tv: 0x28233e, weights: 0x60647b,
  tub: 0x9aafc4, board: 0x378f89, easel: 0x8b6b4a, desk: 0x775246,
  plant: 0x2f7a4a, screen: 0x7b679d, piano: 0x2c2339, statue: 0xb8b8c8,
  bar: 0x733b59, speaker: 0x3e304b,
};

export function bakeRoom(scene: Phaser.Scene, room: RoomData, theme: RoomTheme = 'apartment', weather: Weather = 'clear', time: TimeOfDay = 'night'): Vec[] {
  const { width: W, height: H, wall: t } = room;
  const style = themes[theme];
  const rng = new Phaser.Math.RandomDataGenerator([theme]);
  const g = scene.make.graphics({}, false);
  const blend = (color: number) => {
    const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.IntegerToColor(style.base), Phaser.Display.Color.IntegerToColor(color), 100, 28,
    );
    return Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b);
  };
  const floor = gradientFill(scene, 0, 0, W, H, [blend(0xb47d9b), blend(0xf3a367), blend(0x3c3765), blend(0xa77375)], false);
  const row = style.floor === 'deck' ? 24 : style.floor === 'plank' ? 37 : 80;
  const cell = style.floor === 'tile' ? 84 : 170;
  for (let y = t, i = 0; y < H - t; y += row, i++) {
    for (let x = i % 2 * -cell / 2; x < W; x += cell) {
      g.fillStyle(rng.pick([0xffffff, 0x140e26]), rng.realInRange(0.015, 0.09)).fillRect(x + 1, y + 1, cell - 1, row - 1);
      if (style.floor === 'marble') {
        const yy = y + rng.between(10, row - 18);
        const points = [new Phaser.Math.Vector2(x, yy), new Phaser.Math.Vector2(x + 35, yy + 11),
          new Phaser.Math.Vector2(x + 87, yy - 5), new Phaser.Math.Vector2(x + 116, yy + 5),
          new Phaser.Math.Vector2(x + cell, yy - 9)];
        g.lineStyle(4, 0xf0cddc, 0.08).strokePoints(points);
        g.lineStyle(1, 0xffeee3, 0.2).strokePoints(points);
      }
      if (style.floor === 'plank' || style.floor === 'deck') {
        for (let j = 0; j < 3; j++) {
          const px = x + rng.between(6, 54), py = y + rng.between(4, row - 4);
          g.lineStyle(1, j % 2 ? 0xffffff : 0x151020, 0.13).lineBetween(px, py, px + rng.between(26, 95), py - 1);
        }
        g.fillStyle(0x21172d, 0.38).fillCircle(x + 5, y + 6, 1).fillCircle(x + cell - 5, y + row - 6, 1);
      }
    }
    if (['deck', 'plank', 'tile'].includes(style.floor)) {
      g.lineStyle(1, 0x1a1328, 0.36).lineBetween(t, y, W - t, y);
    }
  }
  if (style.floor === 'carpet' || style.floor === 'concrete') {
    for (let i = 0; i < 2200; i++) {
      g.fillStyle(i % 2 ? 0xffffff : 0x150d24, rng.realInRange(0.03, 0.14))
        .fillRect(rng.between(t, W - t), rng.between(t, H - t), style.floor === 'carpet' ? 2 : 4, 1);
    }
  }
  for (const f of room.furniture.filter((f) => f.type === 'bed' || f.type === 'couch')) {
    const x = f.x - 15, y = f.y - 10, w = f.w + 42, h = f.h + 36;
    g.fillStyle(0x130c25, 0.4).fillRoundedRect(x + 4, y + 7, w, h, 12);
    g.fillStyle(style.rug, 0.82).fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, style.trim, 0.6).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 8);
    g.lineStyle(1, style.trim, 0.35).strokeRoundedRect(x + 11, y + 11, w - 22, h - 22, 6);
    for (let dx = 14; dx < w - 12; dx += 5) g.lineBetween(x + dx, y + h - 1, x + dx, y + h + 5);
  }

  for (const c of room.creaky) {
    g.fillStyle(0x170f22, 0.42).fillRoundedRect(c.x, c.y, c.w, c.h, 3);
    g.lineStyle(1, style.trim, 0.45);
    for (let y = c.y + 7; y < c.y + c.h - 2; y += 11) {
      g.strokePoints([new Phaser.Math.Vector2(c.x + 4, y), new Phaser.Math.Vector2(c.x + c.w * 0.48, y + 2),
        new Phaser.Math.Vector2(c.x + c.w - 4, y)]);
    }
  }

  const free = (x: number, y: number) =>
    room.furniture.every((f) => x < f.x - 24 || x > f.x + f.w + 24 || y < f.y - 24 || y > f.y + f.h + 24)
    && [...room.hidingSpots, ...room.exits, room.spawn].every((p) => Math.hypot(x - p.x, y - p.y) > 62)
    && room.creaky.every((r) => x < r.x - 16 || x > r.x + r.w + 16 || y < r.y - 16 || y > r.y + r.h + 16);
  let props = 0;
  for (let i = 0; i < 60 && props < 15; i++) {
    const x = rng.between(t + 32, W - t - 32), y = rng.between(t + 42, H - t - 32);
    if (!free(x, y)) continue;
    g.fillStyle(0x150e22, 0.42).fillEllipse(x + 2, y + 4, 27, 12);
    switch (props++ % 5) {
      case 0:
        g.fillStyle(0x945c63).fillRoundedRect(x - 8, y - 2, 16, 10, 4);
        g.fillStyle(0x609d76).fillEllipse(x - 5, y - 4, 12, 9).fillEllipse(x + 6, y - 5, 13, 9);
        g.fillStyle(0x97b687).fillEllipse(x, y - 8, 7, 13);
        break;
      case 1:
        g.fillStyle(style.trim).fillRoundedRect(x - 10, y - 8, 19, 14, 2);
        g.fillStyle(0xf2cbab, 0.8).fillRect(x - 7, y + 2, 14, 2);
        g.lineStyle(1, style.wall).lineBetween(x - 5, y - 6, x - 5, y);
        break;
      case 2:
        g.fillStyle(style.rug).fillEllipse(x, y, 24, 13).fillEllipse(x - 5, y - 4, 12, 10);
        g.lineStyle(1, style.trim, 0.8).lineBetween(x - 6, y - 5, x + 4, y + 1);
        break;
      case 3:
        g.fillStyle(0x76a49a).fillRoundedRect(x - 4, y - 8, 8, 16, 3).fillRect(x - 2, y - 13, 4, 8);
        g.fillStyle(0xffb077).fillRect(x - 4, y - 2, 8, 4);
        break;
      case 4:
        g.fillStyle(0x262039).fillCircle(x, y, 10);
        g.lineStyle(1, 0xad8bb4, 0.5).strokeCircle(x, y, 7);
        g.fillStyle(style.trim).fillCircle(x, y, 3);
        break;
    }
  }

  const wall = (x: number, y: number, w: number, h: number) => {
    g.fillStyle(style.wall).fillRect(x, y, w, h);
    g.fillStyle(style.trim, 0.85).fillRect(x, y + 2, w, 2);
    g.fillStyle(0x171329, 0.8).fillRect(x, y + h - 5, w, 5);
    g.fillStyle(style.trim, 0.6).fillRect(x, y + h - 6, w, 1);
  };
  wall(0, 0, W, t); wall(0, H - t, W, t); wall(0, 0, t, H); wall(W - t, 0, t, H);
  for (const f of room.furniture) {
    if (f.type === 'wall') wall(f.x, f.y, f.w, f.h);
    else if (f.type !== 'lamp') decorate(g, f, f.type, furnitureColors[f.type] ?? 0x4f405c);
  }
  drawRoomTwistArt(g, theme);

  const windows = [{ x: 405, y: t + 20 }, { x: 875, y: t + 20 }];
  for (const { x, y } of windows) {
    g.fillStyle(0x180f29, 0.6).fillRoundedRect(x - 66, y - 33, 134, 66, 5);
    g.fillStyle(style.trim).fillRoundedRect(x - 64, y - 31, 128, 59, 4);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(daylight[time].sky).color).fillRect(x - 60, y - 27, 120, 50);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(daylight[time].glow).color, 0.32).fillRect(x - 60, y - 14, 120, 37);
    for (let i = 0; i < 12; i++) {
      const top = y - rng.between(0, 20), bx = x - 59 + i * 10;
      g.fillStyle(0x11182f).fillRect(bx, top, 9, y + 23 - top);
      for (let wy = top + 3; wy < y + 20; wy += 6) {
        if (rng.frac() > 0.33) g.fillStyle(rng.pick([0xf5ad78, 0xac9ee7, 0x91c8ee]), 0.75).fillRect(bx + 2, wy, 2, 2);
      }
    }
    if (weather === 'fog') g.fillStyle(0xb4bfd8, 0.48).fillRect(x - 60, y - 27, 120, 50);
    if (weather === 'storm' || weather === 'rain') {
      for (let i = 0; i < 18; i++) {
        const px = x - 51 + i * 6, py = y - 24 + (i * 13 % 35);
        g.lineStyle(1, 0xd1e3fa, weather === 'storm' ? 0.58 : 0.36).lineBetween(px, py, px - 5, py + 10);
      }
    }
    g.fillStyle(style.trim).fillRect(x - 1, y - 27, 2, 51).fillRect(x - 64, y + 24, 128, 3);
  }
  for (const x of [75, W - 75]) {
    g.fillStyle(style.trim).fillRoundedRect(x - 24, t - 13, 48, 34, 2);
    g.fillStyle(0x2a173c).fillRect(x - 21, t - 10, 42, 28);
    g.fillStyle(style.rug).fillTriangle(x - 16, t + 13, x + 4, t - 7, x + 19, t + 13);
    g.fillStyle(colors.gold).fillCircle(x - 9, t - 2, 4);
  }
  const sign = glow(scene.add.text(W / 2, t + 105, style.sign, {
    fontFamily: fonts.display, fontSize: '19px', color: '#ffd4e8', stroke: '#5b2045', strokeThickness: 2,
  }).setOrigin(0.5), colors.magenta, 12);
  scene.add.renderTexture(0, 0, W, H).setOrigin(0).draw([floor, g, sign]);
  floor.destroy();
  sign.destroy();
  g.destroy();

  for (const { x, y } of windows) {
    for (let i = 0; i < 4; i++) {
      const light = scene.add.rectangle(x - 47 + i * 27, y + 4 + i % 2 * 9, 2, 2, 0xffcd86)
        .setDepth(2).setAlpha(0.15);
      scene.tweens.add({ targets: light, alpha: 0.94, yoyo: true, repeat: -1, duration: 640 + i * 230, delay: i * 175 });
    }
  }
  return windows;
}

const shade = (c: number, f: number) => {
  const col = Phaser.Display.Color.IntegerToColor(c);
  return f > 0 ? col.lighten(f * 100).color : col.darken(-f * 100).color;
};

/** Top-down furniture art drawn in code (easy to swap for sprites later). */
function decorate(g: Phaser.GameObjects.Graphics, r: Rect, type: string, base: number) {
  const { x, y, w, h } = r;
  const horiz = w >= h;
  if (type === 'curtain') {
    g.fillStyle(base).fillRect(x, y, w, h).lineStyle(2, shade(base, -0.25), 0.8);
    for (let i = y + 8; i < y + h; i += 12) g.lineBetween(x, i, x + w, i);
    return;
  }
  const rad = Math.min(10, w / 4, h / 4);
  for (let i = 5; i >= 1; i--) {
    g.fillStyle(0x160e27, 0.064).fillRoundedRect(x + 1 + i, y + 4 + i, w + 2, h + 2, rad + i);
  }
  g.fillStyle(shade(base, -0.36)).fillRoundedRect(x, y + 6, w, h, rad);
  g.lineStyle(1, 0xe59ac2, 0.4).lineBetween(x + rad, y + h + 2, x + w - rad, y + h + 2);
  g.fillStyle(base).fillRoundedRect(x, y, w, h, rad);
  g.fillStyle(shade(base, 0.18), 0.5).fillRoundedRect(x + 3, y + 3, w - 6, Math.max(4, Math.min(12, h * 0.25)), rad / 2);
  g.lineStyle(2, shade(base, -0.3), 0.9).strokeRoundedRect(x, y, w, h, rad);

  switch (type) {
    case 'bed': {
      const pw = horiz ? (w - 30) / 2 : w - 20;
      g.fillStyle(0xf1e6ff).fillRoundedRect(x + 10, y + 10, pw, 26, 8);
      if (horiz) g.fillRoundedRect(x + 20 + pw, y + 10, pw, 26, 8);
      g.fillStyle(shade(base, -0.15)).fillRoundedRect(x + 4, y + 46, w - 8, h - 50, 8);
      g.lineStyle(2, 0xffc94a, 0.65).lineBetween(x + 6, y + 56, x + w - 6, y + 56);
      g.lineStyle(1, 0xe5a3c4, 0.3);
      for (let dx = x + 13; dx < x + w - 10; dx += 9) {
        for (let dy = y + 62; dy < y + h - 6; dy += 11) g.lineBetween(dx, dy, dx + 3, dy + 3);
      }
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
      for (let dy = 14; dy < h - 12; dy += 7) {
        g.lineStyle(1, 0x321c32, 0.3).lineBetween(x + 9, y + dy, x + w - 9, y + dy + 2);
      }
      g.lineStyle(1, 0xffd2b9, 0.38).strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 6);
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
