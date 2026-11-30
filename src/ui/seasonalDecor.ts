import type Phaser from 'phaser';
import type { StageData } from '../data/types';
import { seasons, type Season } from '../systems/seasons';

export function seasonalDecor(scene: Phaser.Scene, stage: StageData, season: Season) {
  const { room } = stage;
  const graphics = scene.add.graphics().setDepth(4);
  const accent = seasons[season].accent;
  for (let x = 75; x <= room.width - 55; x += 130) {
    if (season === 'valentine') {
      graphics.fillStyle(accent, 0.85).fillCircle(x - 5, 46, 7).fillCircle(x + 5, 46, 7)
        .fillTriangle(x - 11, 48, x + 11, 48, x, 62);
    } else if (season === 'halloween') {
      graphics.fillStyle(accent, 0.9).fillEllipse(x, 50, 30, 19).fillEllipse(x - 7, 50, 15, 18)
        .fillStyle(0x563052).fillTriangle(x - 9, 51, x - 3, 51, x - 6, 44).fillTriangle(x + 3, 51, x + 9, 51, x + 6, 44)
        .fillRect(x - 2, 37, 4, 6);
    } else {
      graphics.lineStyle(1, accent, 0.7).lineBetween(x, 28, x + 18, 52)
        .fillStyle(accent, 0.8).fillTriangle(x + 2, 49, x + 23, 50, x + 14, 68);
    }
  }
}

export function costume(scene: Phaser.Scene, actor: Phaser.GameObjects.Sprite, index: number) {
  const hat = scene.add.graphics().setDepth(8);
  const palette = [0xbe76ff, 0xff885b, 0x6fe4b6, 0xfc6797];
  hat.fillStyle(palette[index % palette.length], 1).fillTriangle(-8, -9, 8, -9, 3, -23)
    .fillEllipse(0, -8, 23, 5).fillRoundedRect(-9, 1, 18, 6, 3)
    .fillStyle(0x211436, 1).fillCircle(-4, 3, 2).fillCircle(4, 3, 2);
  const update = () => hat.setPosition(actor.x, actor.y).setVisible(actor.visible && actor.alpha > 0.1);
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => scene.events.off('postupdate', update));
  update();
}

export function confetti(scene: Phaser.Scene, at: { x: number; y: number }) {
  const view = scene.add.graphics().setDepth(23);
  const ink = [0xff6da2, 0xffe392, 0xa099ff, 0x7afbd0];
  const x = at.x, y = at.y;
  scene.tweens.addCounter({ from: 0, to: 1, duration: 1900, onUpdate: (tween) => {
    const t = tween.getValue() ?? 0;
    view.clear();
    for (let i = 0; i < 24; i++) {
      view.fillStyle(ink[i % ink.length], 1 - t).fillRect(x + Math.cos(i * 2.3) * t * 230,
        y + Math.sin(i * 3.4) * t * 130 - 160 + t * t * 240, 4 + i % 4, 7 - i % 3);
    }
  }, onComplete: () => view.destroy() });
}
