import Phaser from 'phaser';
import { drawCity, titleWall, vignette } from '../ui/backdrop';
import { bust, TAY_BUST } from '../ui/portraits';
import { glass, menuCard } from '../ui/menuArt';
import { loadSave } from '../systems/SaveSystem';
import { sfx } from '../systems/audio';
import { colors, fonts, glow, hex, type } from '../ui/theme';

export class TitleScene extends Phaser.Scene {
  private items: { label: string; run: () => void; card?: ReturnType<typeof menuCard> }[] = [];
  private sel = 0;

  constructor() { super('Title'); }

  create(data?: { progressReset?: boolean }) {
    const { width: W, height: H } = this.scale;
    const save = loadSave();
    drawCity(this, 'title', { moon: true, moonX: 1150, moonY: 96 });
    const ledge = titleWall(this);
    const tay = bust(this, 240, H - 374, { ...TAY_BUST, scale: 2.28, expression: 'smile' }).setAngle(-9);
    this.tweens.add({ targets: tay, y: tay.y - 4, angle: -8, yoyo: true, repeat: -1, duration: 2200, ease: 'Sine.InOut' });
    ledge.forEach((part) => this.add.existing(part));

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
    const logo = this.add.container(W * 0.65, 165, words).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: logo, scale: 0.83, alpha: 1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: logo, y: 165, yoyo: true, repeat: -1, duration: 2400, ease: 'Sine.InOut', delay: 900 });
    // Neon flicker
    this.time.addEvent({
      delay: 2600, loop: true, callback: () => {
        this.tweens.add({ targets: logo, alpha: 0.45, duration: 50, yoyo: true, repeat: Phaser.Math.Between(1, 3) });
      },
    });
    glow(this.add.text(W * 0.65, 246, 'a stealth-comedy of charm & close calls', {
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
    glass(this, W * 0.65, 429, 376, 260, colors.magenta, 19).setAlpha(0.9);
    this.items.forEach((it, i) => {
      it.card = menuCard(this, W * 0.65, 343 + i * 57, 312, 44, {
        label: it.label, display: true, fontSize: 21, accent: colors.gold,
      });
      it.card.group.on('pointerover', () => { this.sel = i; this.paint(); })
        .on('pointerup', () => { this.sel = i; this.choose(); });
    });
    if (save.endingSeen) {
      this.add.text(W * 0.65, 565, '♥ You found Ryanna. Replay any stage for 3 stars.', {
        fontFamily: fonts.family, fontSize: `${type.sm}px`, color: hex(colors.magenta),
      }).setOrigin(0.5);
    }
    this.add.text(W * 0.65, H - 57, 'Arrows / Enter   ·   W: wardrobe   ·   M: sound   ·   Gamepad supported', {
      fontFamily: fonts.family, fontSize: '15px', color: '#dec9ed',
    }).setOrigin(0.5);
    vignette(this, 50, 0.55);
    if (data?.progressReset) {
      const toast = this.add.text(W * 0.65, H - 104, 'Progress reset', {
        fontFamily: fonts.family, fontSize: '19px', color: hex(colors.gold), backgroundColor: '#1c1434', padding: { x: 16, y: 8 },
      }).setOrigin(0.5).setDepth(51);
      this.tweens.add({ targets: toast, alpha: 0, delay: 2600, duration: 350, onComplete: () => toast.destroy() });
    }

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
      it.card?.text.setText(it.label);
      it.card?.select(i === this.sel);
    });
  }
}
