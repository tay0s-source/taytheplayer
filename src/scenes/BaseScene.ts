import Phaser from 'phaser';
import { colors, fonts, hex } from '../ui/theme';

/** Placeholder scene helpers: centered title + hint, Esc back to Title. */
export class BaseScene extends Phaser.Scene {
  protected label(title: string, hint = 'Esc: back to title') {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2 - 20, title, {
      fontFamily: fonts.family, fontSize: '56px', color: hex(colors.magenta),
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 40, hint, {
      fontFamily: fonts.family, fontSize: '22px', color: hex(colors.gold),
    }).setOrigin(0.5);
  }

  protected escToTitle() {
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('Title'));
  }
}

/** Factory for scenes that are still placeholders. */
export function placeholder(key: string) {
  return class extends BaseScene {
    constructor() { super(key); }
    create() {
      this.label(key);
      this.escToTitle();
    }
  };
}
