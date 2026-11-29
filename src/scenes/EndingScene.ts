import Phaser from 'phaser';
import { bust, RYANNA_BUST, TAY_BUST } from '../ui/portraits';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { colors, fonts, hex } from '../ui/theme';

export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create(data: { good?: boolean; trust?: number }) {
    const good = !!data?.good;
    const { width: W, height: H } = this.scale;
    const g = this.add.graphics();
    g.fillGradientStyle(colors.navy, colors.navy, good ? 0x3a1450 : 0x15151f, good ? 0x3a1450 : 0x15151f, 1).fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 64) g.fillStyle(0x0a0820).fillRect(x, H - 140 - ((x * 13) % 160), 58, 400);
    for (let i = 0; i < 80; i++) g.fillStyle(0xffffff, 0.45).fillCircle((i * 89) % W, (i * 37) % 300, 1.4);

    const tay = bust(this, good ? 560 : 420, 400, TAY_BUST);
    const her = bust(this, good ? 720 : 860, 400, RYANNA_BUST);
    const say = (y: number, s: string, size: number, color: string, delay: number) => {
      const t = this.add.text(W / 2, y, s, {
        fontFamily: fonts.family, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 900 },
        fontStyle: size > 30 ? 'bold' : 'normal',
      }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 800, delay });
      return t;
    };

    if (good) {
      const save = loadSave();
      writeSave({ ...save, endingSeen: true });
      this.time.addEvent({
        delay: 220, loop: true, callback: () => {
          const h = this.add.text(Phaser.Math.Between(80, W - 80), H + 20, '♥', {
            fontFamily: fonts.family, fontSize: `${Phaser.Math.Between(18, 40)}px`,
            color: hex(Phaser.Utils.Array.GetRandom([colors.magenta, colors.gold, colors.purple])),
          });
          this.tweens.add({ targets: h, y: -40, x: h.x + Phaser.Math.Between(-60, 60), duration: 5000, onComplete: () => h.destroy() });
        },
      });
      this.tweens.add({ targets: [tay, her], y: 392, yoyo: true, repeat: -1, duration: 1800, ease: 'Sine.InOut' });
      say(90, 'TayThePlayer stopped playing.', 46, hex(colors.magenta), 300);
      say(160, 'No more hiding. No more running. Just two people,\na city full of lights, and one honest guy.', 22, '#ffffff', 1400);
      say(H - 60, `Trust ${Math.round(data?.trust ?? 0)}%   -   THE END   -   Enter: title`, 18, hex(colors.gold), 2600);
      this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Title'));
    } else {
      this.tweens.add({ targets: her, x: W + 200, duration: 2600, delay: 1200, ease: 'Sine.In' });
      say(100, 'Ryanna walks away.', 44, hex(colors.red), 300);
      say(170, '"Call me when you\'ve figured out who you are, Tay."', 24, '#ffffff', 1200);
      say(H - 60, `Trust ${Math.round(data?.trust ?? 0)}% (needed 85%)   -   Enter: try again   Esc: title`, 18, hex(colors.gold), 2400);
      this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Ryanna', { fresh: true }));
      this.input.keyboard?.on('keydown-ESC', () => this.scene.start('Title'));
    }
    this.input.gamepad?.on('down', () => this.scene.start(good ? 'Title' : 'Ryanna', good ? undefined : { fresh: true }));
  }
}
