import type Phaser from 'phaser';
import { menuCard } from './menuArt';
import { colors } from './theme';

export function sceneButton(scene: Phaser.Scene, x: number, y: number, width: number, label: string,
  action: () => void, height = 52) {
  const button = menuCard(scene, x, y, width, height, { label, accent: colors.gold });
  button.group.on('pointerover', () => button.select(true)).on('pointerout', () => button.select(false))
    .on('pointerup', action);
  return button;
}
