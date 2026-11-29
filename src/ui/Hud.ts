import Phaser from 'phaser';
import type { Level, Rect, Vec } from '../systems/detection';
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
  private style: Phaser.GameObjects.Text;
  private phone: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    const style = { fontFamily: fonts.family, fontSize: '16px', color: '#ffffff' };
    this.bar = scene.add.graphics().setDepth(30);
    this.charmBar = scene.add.graphics().setDepth(30);
    this.charmText = scene.add.text(0, 40, '', { ...style, fontStyle: 'bold', color: hex(colors.magenta) }).setDepth(30);
    this.levelText = scene.add.text(44, 40, '', { ...style, fontStyle: 'bold' }).setDepth(30);
    this.style = scene.add.text(44, 91, 'STYLE  0', { ...style, color: hex(colors.gold) }).setDepth(30);
    this.phone = scene.add.text(scene.scale.width / 2, scene.scale.height - 112, 'PHONE! Press P to silence (LB on gamepad)', {
      ...style, color: hex(colors.gold), backgroundColor: '#0b0f2a', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setDepth(43).setVisible(false);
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

  private mm?: { g: Phaser.GameObjects.Graphics; x: number; y: number; s: number };

  /** Mini-map of the room, top-center: furniture, exits, and live dots. */
  initMinimap(room: { width: number; height: number }, rects: Rect[], exits: Vec[]) {
    const s = 0.14, w = room.width * s, h = room.height * s;
    const x = this.scene.scale.width / 2 - w / 2, y = 12;
    const bg = this.scene.add.graphics().setDepth(30);
    bg.fillStyle(colors.navy, 0.85).fillRoundedRect(x - 5, y - 5, w + 10, h + 10, 6)
      .lineStyle(1, colors.purple, 0.9).strokeRoundedRect(x - 5, y - 5, w + 10, h + 10, 6);
    bg.fillStyle(0x4a4278, 1);
    rects.forEach((r) => bg.fillRect(x + r.x * s, y + r.y * s, Math.max(1, r.w * s), Math.max(1, r.h * s)));
    bg.fillStyle(colors.gold, 1);
    exits.forEach((e) => bg.fillCircle(x + e.x * s, y + e.y * s, 2.5));
    this.mm = { g: this.scene.add.graphics().setDepth(31), x, y, s };
  }

  updateMinimap(dots: { x: number; y: number; color: number; r?: number; hidden?: boolean }[]) {
    if (!this.mm) return;
    const { g, x, y, s } = this.mm;
    g.clear();
    for (const d of dots) {
      if (d.hidden) g.lineStyle(1.5, d.color, 1).strokeCircle(x + d.x * s, y + d.y * s, d.r ?? 3);
      else g.fillStyle(d.color, 1).fillCircle(x + d.x * s, y + d.y * s, d.r ?? 3);
    }
  }

  /** Equipped outfit badge under the charm meter. */
  setOutfit(textureKey: string, name: string) {
    const x = this.scene.scale.width - 304, y = 108;
    this.scene.add.circle(x, y, 18, colors.deepPurple, 0.9).setStrokeStyle(2, colors.purple).setDepth(30);
    this.scene.add.image(x, y, textureKey).setScale(0.62).setDepth(31);
    this.scene.add.text(x + 26, y, name, { fontFamily: fonts.family, fontSize: '14px', color: hex(colors.lavender) })
      .setOrigin(0, 0.5).setDepth(30);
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

  setStyle(score: number) { this.style.setText(`STYLE  ${score}`); }
  setPhone(buzzing: boolean) { this.phone.setVisible(buzzing); }

  flash(text: string, color: number = colors.magenta, hold = 1400) {
    this.banner.setText(text).setColor(hex(color)).setAlpha(1).setScale(1.4);
    this.scene.tweens.killTweensOf(this.banner);
    this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 250, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: hold, duration: 400 });
  }
}
