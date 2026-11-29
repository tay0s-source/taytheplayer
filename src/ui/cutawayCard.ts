import type Phaser from 'phaser';
import { icon } from './icons';
import { fonts } from './theme';

export function cutawayCard(scene: Phaser.Scene, caption: string) {
  const { width, height } = scene.scale;
  const black = scene.add.rectangle(0, 0, width, height, 0x000000);
  const heart = icon(scene, 'heart', 0, -58, 0xffa5cb, 34);
  const line = scene.add.text(0, 0, caption, {
    fontFamily: fonts.family, fontSize: '29px', color: '#ffe8f3', align: 'center', wordWrap: { width: width * 0.66 },
  }).setOrigin(0.5);
  return scene.add.container(width / 2, height / 2, [black, heart, line]).setDepth(50);
}
