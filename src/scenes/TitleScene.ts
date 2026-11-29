import Phaser from 'phaser';
import { drawCity, driftHearts, vignette } from '../ui/backdrop';
import { bust, TAY_BUST } from '../ui/portraits';
import { loadSave } from '../systems/SaveSystem';
import { sfx } from '../systems/audio';
import { colors, fonts, glow, hex, type } from '../ui/theme';

export class TitleScene extends Phaser.Scene {
  private items: { label: string; run: () => void; text?: Phaser.GameObjects.Text }[] = [];
  private sel = 0;

  constructor() { super('Title'); }

  create() {
    const { width: W, height: H } = this.scale;
    const save = loadSave();
    drawCity(this, 'title', { moon: true });
    driftHearts(this, 450);

    const tay = bust(this, 230, H - 40, { ...TAY_BUST, scale: 1.6 });
    this.tweens.add({ targets: tay, y: H - 48, yoyo: true, repeat: -1, duration: 2200, ease: 'Sine.InOut' });

    // Animated neon logo
    // Display face is all-caps, so split the name into three colored words: TAY · THE · PLAYER.
    const parts: [string, number, number][] = [['TAY', 0xffffff, type.logo], ['THE', colors.gold, type.logo * 0.55], ['PLAYER', colors.magenta, type.logo]];
    const words = parts.map(([s, c, size]) => glow(this.add.text(0, 0, s, {
      fontFamily: fonts.display, fontSize: `${size}px`, color: hex(c),
    }).setOrigin(0, 0.5), c === 0xffffff ? colors.purple : c, 26));
    const gap = 14, total = words.reduce((a, w) => a + w.width, 0) + gap * 2;
    let cx = -total / 2;
    words.forEach((w) => { w.setX(cx); cx += w.width + gap; });
    words[1].setY(8);
    const logo = this.add.container(W / 2, 200, words).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: logo, scale: 1, alpha: 1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: logo, y: 192, yoyo: true, repeat: -1, duration: 2400, ease: 'Sine.InOut', delay: 900 });
    // Neon flicker
    this.time.addEvent({
      delay: 2600, loop: true, callback: () => {
        this.tweens.add({ targets: logo, alpha: 0.45, duration: 50, yoyo: true, repeat: Phaser.Math.Between(1, 3) });
      },
    });
    glow(this.add.text(W / 2, 290, 'a stealth-comedy of charm & close calls', {
      fontFamily: fonts.family, fontSize: `${type.lg}px`, color: hex(colors.gold),
    }).setOrigin(0.5), colors.gold, 10);

    this.items = [
      { label: save.unlockedStage > 1 ? 'CONTINUE' : 'PLAY', run: () => this.scene.start('StageSelect') },
      { label: 'WARDROBE', run: () => this.scene.start('Wardrobe') },
      { label: 'SOUND: ' + (sfx.muted ? 'OFF' : 'ON'), run: () => {
        sfx.toggle();
        this.items[2].label = 'SOUND: ' + (sfx.muted ? 'OFF' : 'ON');
        this.paint();
      } },
      { label: 'SETTINGS', run: () => {
        this.scene.pause();
        this.scene.launch('Settings', { parent: 'Title' });
      } },
    ];
    this.items.forEach((it, i) => {
      it.text = this.add.text(W / 2, 390 + i * 48, it.label, {
        fontFamily: fonts.display, fontSize: '30px', color: hex(colors.lavender),
      }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .on('pointerover', () => { this.sel = i; this.paint(); })
        .on('pointerdown', () => { this.sel = i; this.choose(); });
    });
    if (save.endingSeen) {
      this.add.text(W / 2, 590, '♥ You found Ryanna. Replay any stage for 3 stars.', {
        fontFamily: fonts.family, fontSize: `${type.sm}px`, color: hex(colors.magenta),
      }).setOrigin(0.5);
    }
    this.add.text(W / 2, H - 28, 'Arrows / Enter   ·   W: wardrobe   ·   M: sound   ·   Gamepad supported', {
      fontFamily: fonts.family, fontSize: `${type.xs}px`, color: hex(colors.muted),
    }).setOrigin(0.5);
    vignette(this, 50, 0.55);

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-ENTER', () => this.choose());
    kb.on('keydown-SPACE', () => this.choose());
    kb.on('keydown-W', () => this.scene.start('Wardrobe'));
    kb.on('keydown-M', () => { this.sel = 2; this.choose(); });
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.choose();
    });
    this.sel = 0;
    this.paint();
  }

  private move(d: number) {
    this.sel = (this.sel + d + this.items.length) % this.items.length;
    sfx.play('move');
    this.paint();
  }

  private choose() {
    sfx.play('select');
    this.items[this.sel].run();
  }

  private paint() {
    this.items.forEach((it, i) => {
      const on = i === this.sel;
      it.text!.setColor(on ? hex(colors.gold) : hex(colors.lavender)).setScale(on ? 1.12 : 1)
        .setText(on ? `▸ ${it.label} ◂` : it.label);
      if (on) glow(it.text!, colors.gold, 14); else it.text!.setShadow(0, 0, '#000', 0);
    });
  }
}
