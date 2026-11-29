import Phaser from 'phaser';
import { bust, RYANNA_BUST, TAY_BUST } from '../ui/portraits';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { colors, fonts, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { glass, menuCard } from '../ui/menuArt';

export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create(data: { good?: boolean; trust?: number }) {
    const good = !!data?.good;
    const { width: W, height: H } = this.scale;
    drawCity(this, good ? 'honest-ending' : 'quiet-ending', { moon: true });
    glass(this, W / 2, 125, 980, 180, good ? colors.magenta : colors.red, 19).setAlpha(0.92);
    glass(this, W / 2, H - 73, 820, 77, colors.purple, 17);
    vignette(this, 50, 0.39);
    const tay = bust(this, good ? 560 : 420, 400, { ...TAY_BUST, scale: 1.3, expression: good ? 'smile' : 'hurt' });
    const her = bust(this, good ? 720 : 860, 400, { ...RYANNA_BUST, scale: 1.3, expression: good ? 'smile' : 'hurt' }, true);
    const say = (y: number, s: string, size: number, color: string, delay: number) => {
      const t = this.add.text(W / 2, y, s, {
        fontFamily: size > 30 ? fonts.display : fonts.family, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 900 },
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
      say(90, 'TayThePlayer stopped playing.', 37, '#ffe3f0', 300);
      say(160, 'No more hiding. No more running. Just two people,\na city full of lights, and one honest guy.', 22, '#ffffff', 1400);
      say(H - 78, 'Trust ' + Math.round(data?.trust ?? 0) + '%', 18, hex(colors.gold), 2600).setX(W / 2 - 190);
      this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Title'));
    } else {
      this.tweens.add({ targets: her, x: W + 200, duration: 2600, delay: 1200, ease: 'Sine.In' });
      say(100, 'Ryanna walks away.', 39, '#ffabc2', 300);
      say(170, '"Call me when you\'ve figured out who you are, Tay."', 24, '#ffffff', 1200);
      say(H - 78, 'Trust ' + Math.round(data?.trust ?? 0) + '%  ·  Needed 85%', 18, hex(colors.gold), 2400).setX(W / 2 - 190);
      this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Ryanna', { fresh: true }));
      this.input.keyboard?.on('keydown-ESC', () => this.scene.start('Title'));
    }
    const next = menuCard(this, W / 2 + 160, H - 74, 275, 39, {
      label: good ? 'Title  ·  Enter' : 'Try again  ·  Enter', accent: colors.gold, fontSize: 18,
    });
    next.group.setAlpha(0);
    this.tweens.add({ targets: next.group, alpha: 1, delay: 2400, duration: 500 });
    next.group.on('pointerover', () => next.select(true)).on('pointerout', () => next.select(false))
      .on('pointerup', () => this.scene.start(good ? 'Title' : 'Ryanna', good ? undefined : { fresh: true }));
    this.input.gamepad?.on('down', () => this.scene.start(good ? 'Title' : 'Ryanna', good ? undefined : { fresh: true }));
  }
}
