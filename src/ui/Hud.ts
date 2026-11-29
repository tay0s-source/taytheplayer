import Phaser from 'phaser';
import type { Level } from '../systems/detection';
import { colors, fonts, hex } from './theme';

const LEVEL_COLOR: Record<Level, number> = { calm: colors.green, suspicious: colors.yellow, alert: colors.red };
const LEVEL_TEXT: Record<Level, string> = { calm: 'CALM', suspicious: 'SUSPICIOUS', alert: 'ALERT' };

/** In-room HUD: detection meter, interaction prompt, status line. */
export class Hud {
  private bar: Phaser.GameObjects.Graphics;
  private charmBar: Phaser.GameObjects.Graphics;
  private charmText: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private prompt: Phaser.GameObjects.Text;
  private status: Phaser.GameObjects.Text;
  private banner: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    const style = { fontFamily: fonts.family, fontSize: '16px', color: '#ffffff' };
    this.bar = scene.add.graphics().setDepth(30);
    this.charmBar = scene.add.graphics().setDepth(30);
    this.charmText = scene.add.text(0, 40, '', { ...style, fontStyle: 'bold', color: hex(colors.magenta) }).setDepth(30);
    this.levelText = scene.add.text(44, 40, '', { ...style, fontStyle: 'bold' }).setDepth(30);
    this.prompt = scene.add.text(scene.scale.width / 2, scene.scale.height - 70, '', {
      ...style, fontSize: '18px', color: hex(colors.gold), backgroundColor: '#0b0f2acc', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setDepth(30);
    this.status = scene.add.text(44, scene.scale.height - 22, '', { ...style, color: hex(colors.gold) })
      .setOrigin(0, 0.5).setDepth(30);
    this.banner = scene.add.text(scene.scale.width / 2, 140, '', {
      fontFamily: fonts.family, fontSize: '40px', fontStyle: 'bold', color: hex(colors.magenta),
      stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(40).setAlpha(0);
  }

  setDetection(meter: number, level: Level) {
    const w = 260, x = 44, y = 64;
    this.bar.clear()
      .fillStyle(0x000000, 0.6).fillRoundedRect(x - 3, y - 3, w + 6, 20, 6)
      .fillStyle(LEVEL_COLOR[level], 1).fillRoundedRect(x, y, Math.max(0, Math.min(1, meter / 100)) * w, 14, 4);
    this.levelText.setText(`DETECTION  ${LEVEL_TEXT[level]}`).setColor(hex(LEVEL_COLOR[level]));
  }

  /** Charm meter, top-right. */
  setCharm(value: number, name: string) {
    const w = 260, x = this.scene.scale.width - 44 - w, y = 64;
    this.charmBar.clear()
      .fillStyle(0x000000, 0.6).fillRoundedRect(x - 3, y - 3, w + 6, 20, 6)
      .fillStyle(colors.magenta, 1).fillRoundedRect(x, y, Math.max(0, Math.min(1, value / 100)) * w, 14, 4);
    this.charmText.setText(`♥ ${name.toUpperCase()}  ${Math.floor(value)}%`).setPosition(x, 40);
  }

  setPrompt(text: string) {
    this.prompt.setText(text).setVisible(!!text);
  }

  setStatus(text: string) {
    this.status.setText(text);
  }

  flash(text: string, color: number = colors.magenta, hold = 1400) {
    this.banner.setText(text).setColor(hex(color)).setAlpha(1).setScale(1.4);
    this.scene.tweens.killTweensOf(this.banner);
    this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 250, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: hold, duration: 400 });
  }
}
