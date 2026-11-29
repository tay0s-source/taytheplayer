import type Phaser from 'phaser';
import { achievements, type Achievement } from '../systems/challenges';
import { glass } from './menuArt';
import { icon } from './icons';
import { colors, fonts } from './theme';

export function achievementToast(scene: Phaser.Scene, unlocked: readonly Achievement[]) {
  unlocked.forEach((id, i) => {
    const toast = scene.add.container(scene.scale.width / 2, 50 + i * 51, [
      glass(scene, 0, 0, 524, 44, colors.gold, 12, true),
      icon(scene, 'medal', -233, 0, colors.gold, 24),
      scene.add.text(15, 0, `Achievement unlocked  ·  ${achievements[id].title}`, {
        fontFamily: fonts.family, fontSize: '20px', color: '#ffedc8',
      }).setOrigin(0.5),
    ]).setDepth(60);
    scene.tweens.add({ targets: toast, alpha: 0, delay: 3400, duration: 380, onComplete: () => toast.destroy() });
  });
}
