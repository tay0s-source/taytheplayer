import type Phaser from 'phaser';
import { stove, studioMirror, webcam } from '../systems/stageTwists';
import type { RoomTheme } from './roomArt';

export function drawRoomTwistArt(g: Phaser.GameObjects.Graphics, theme: RoomTheme) {
  if (theme === 'salsa') {
    const { left, right, y } = studioMirror;
    g.fillStyle(0x41546e).fillRoundedRect(left - 3, y - 22, right - left + 6, 26, 3);
    g.fillStyle(0x91bccb).fillRect(left, y - 19, right - left, 20);
    for (let x = left + 10; x < right - 12; x += 32) {
      g.lineStyle(2, 0xe1f8ff, 0.6).lineBetween(x, y, x + 13, y - 19);
    }
    g.lineStyle(2, 0xe8b78a, 0.55).strokeRoundedRect(603, 149, 133, 123, 8);
    g.lineStyle(1, 0xe8b78a, 0.45).strokeCircle(669, 210, 46);
  } else if (theme === 'kitchen') {
    const { x, y } = stove;
    g.fillStyle(0x2e2635).fillRoundedRect(x - 22, y - 16, 44, 31, 5);
    g.lineStyle(2, 0xab8e96).strokeRoundedRect(x - 22, y - 16, 44, 31, 5);
    g.lineStyle(2, 0xff9363).strokeCircle(x - 10, y, 7).strokeCircle(x + 10, y, 7);
    g.fillStyle(0x423544).fillCircle(x + 9, y - 1, 7).lineStyle(3, 0xc3a69b).lineBetween(x + 9, y + 3, x + 15, y + 14);
  } else if (theme === 'drill') {
    for (const [x, y] of [[813, 167], [1046, 342]]) {
      g.fillStyle(0x6a304b).fillRoundedRect(x - 10, y - 6, 20, 12, 3);
      g.fillStyle(0xffa49c).fillRect(x - 5, y - 3, 10, 6);
    }
  } else if (theme === 'stream') {
    g.lineStyle(3, 0xbb81ff, 0.85).strokeRoundedRect(1087, 175, 146, 66, 8);
    for (const x of [1120, 1165]) {
      g.fillStyle(0x292039).fillRoundedRect(x, 185, 36, 17, 3);
      g.fillStyle(x === 1120 ? 0x79d7eb : 0xca8cec).fillRect(x + 3, 188, 30, 9);
    }
    g.lineStyle(2, 0xb293ca).lineBetween(webcam.x, webcam.y, webcam.x - 1, 232);
  }
}
