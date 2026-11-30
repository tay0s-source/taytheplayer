import type Phaser from 'phaser';
import { colors, fonts } from './theme';
import { glass } from './menuArt';
import { icon, iconTexture } from './icons';

export class NightHud {
  private readonly root: Phaser.GameObjects.Container;
  private readonly patience: Phaser.GameObjects.Text;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly phase: Phaser.GameObjects.Text;
  private readonly phaseIcon: Phaser.GameObjects.Image;
  private readonly prop: Phaser.GameObjects.Text;
  private readonly baseline: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, ally: boolean) {
    const text = (x: number, y: number, size: number, color: string) => scene.add.text(x, y, '', {
      fontFamily: fonts.family, fontSize: size + 'px', color, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(31);
    this.phase = text(436, 48, 18, '#ffe4bd').setAlign('center');
    const plate = glass(scene, 426, 48, 218, 80, colors.gold);
    this.prop = text(426, 106, 18, '#f8d6ff').setBackgroundColor('#171332').setPadding(8, 3);
    this.baseline = text(221, 69, 18, '#ffc692');
    this.patience = text(1170, 69, 17, '#beffe9').setVisible(ally);
    this.fill = scene.add.rectangle(987, 79, 256, 4, colors.teal).setOrigin(0, 0.5).setDepth(31).setVisible(ally);
    this.phaseIcon = icon(scene, 'clock', 337, 48, colors.gold, 18);
    this.root = scene.add.container(0, 0, [plate, this.phase, this.phaseIcon, this.prop, this.baseline, this.patience, this.fill]).setDepth(32);
  }

  update(patience: number, max: number, baseline: number, phase: string, glyph: string, prop: string, touch: boolean) {
    this.root.setVisible(!touch);
    if (max) {
      this.patience.setText(`PATIENCE  ${patience}/${max}`);
      this.fill.setScale(patience / max, 1);
    }
    this.baseline.setText(baseline ? `FLOOR ${baseline}%` : '');
    this.phase.setText(phase.replace('  →  ', '\n→ '));
    const key = iconTexture(this.root.scene, glyph, colors.gold).key;
    if (this.phaseIcon.texture.key !== key) this.phaseIcon.setTexture(key);
    this.prop.setVisible(!!prop).setText(prop);
  }
}

