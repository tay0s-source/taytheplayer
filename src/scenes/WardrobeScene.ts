import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { OUTFITS, STAT_KEYS, Outfit, canBuy, loadout } from '../systems/outfits';
import { loadSave, writeSave, SaveData } from '../systems/SaveSystem';
import { makeTayTexture } from '../entities/Tay';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';

/** Browse, buy and equip fits and accessories with stage cash. */
export class WardrobeScene extends Phaser.Scene {
  private save!: SaveData;
  private sel = 0;
  private rows: Phaser.GameObjects.Text[] = [];
  private tags: Phaser.GameObjects.Text[] = [];
  private cashText!: Phaser.GameObjects.Text;
  private desc!: Phaser.GameObjects.Text;
  private statGfx!: Phaser.GameObjects.Graphics;
  private statLabels: Phaser.GameObjects.Text[] = [];
  private preview!: Phaser.GameObjects.Image;
  private toast!: Phaser.GameObjects.Text;

  constructor() { super('Wardrobe'); }

  create() {
    this.save = loadSave();
    this.sel = 0;
    const W = this.scale.width;
    const f = (size: number, color = '#ffffff', bold = false) =>
      ({ fontFamily: fonts.family, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' });

    drawCity(this, 'wardrobe');
    this.add.rectangle(W / 2, 360, W - 60, 640, colors.navy, 0.82).setStrokeStyle(1, colors.purple, 0.6);
    glow(this.add.text(60, 34, 'WARDROBE', { fontFamily: fonts.display, fontSize: '44px', color: hex(colors.magenta) }));
    vignette(this, 50, 0.45);
    this.cashText = this.add.text(W - 60, 52, '', f(28, hex(colors.green), true)).setOrigin(1, 0);
    this.add.text(W / 2, 690, 'Up/Down: browse   Enter: buy / equip   Esc: back', f(16, '#9a8cc9')).setOrigin(0.5);

    // Preview pedestal
    this.add.circle(230, 330, 130, colors.deepPurple, 0.8).setStrokeStyle(3, colors.purple, 0.8);
    this.preview = this.add.image(230, 330, makeTayTexture(this, this.save.equippedOutfit)).setScale(4.5);
    this.tweens.add({ targets: this.preview, angle: 360, duration: 9000, repeat: -1 });

    this.tags = OUTFITS.map((_o, i) => this.add.text(1180, 130 + i * 44, '', f(20)).setOrigin(1, 0));
    this.rows = OUTFITS.map((_o, i) => this.add.text(460, 130 + i * 44, '', f(22)).setInteractive({ useHandCursor: true })
      .on('pointerover', () => { this.sel = i; this.refresh(); })
      .on('pointerdown', () => { this.sel = i; this.activate(); }));
    this.desc = this.add.text(60, 476, '', { ...f(18, '#c9b8ff'), wordWrap: { width: 340 } });
    this.statGfx = this.add.graphics();
    this.statLabels = STAT_KEYS.map((k, i) => this.add.text(60, 560 + i * 28, k.toUpperCase(), f(14, '#ffffff', true)));
    this.toast = this.add.text(W / 2, 640, '', f(20, hex(colors.gold), true)).setOrigin(0.5);

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-ENTER', () => this.activate());
    kb.on('keydown-ESC', () => this.scene.start('Title'));
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.activate();
      else if (b.index === 1) this.scene.start('Title');
    });
    this.refresh();
  }

  private get item(): Outfit { return OUTFITS[this.sel]; }

  private equipped(o: Outfit) {
    return o.slot === 'fit' ? this.save.equippedOutfit === o.id : this.save.equippedAccessory === o.id;
  }

  private move(d: number) {
    this.sel = (this.sel + d + OUTFITS.length) % OUTFITS.length;
    sfx.play('move');
    this.refresh();
  }

  private activate() {
    const o = this.item;
    const s = this.save;
    const res = canBuy(s.cash, s.ownedOutfits, o);
    sfx.play(res === 'broke' ? 'oops' : 'select');
    if (res === 'broke') return this.say(`Need $${o.price - s.cash} more. Go charm somebody.`, colors.red);
    if (res === 'ok') {
      s.cash -= o.price;
      s.ownedOutfits.push(o.id);
      this.say(`Bought ${o.name}!`, colors.green);
    }
    if (o.slot === 'fit') s.equippedOutfit = o.id;
    else s.equippedAccessory = s.equippedAccessory === o.id && res === 'owned' ? '' : o.id;
    writeSave(s);
    this.preview.setTexture(makeTayTexture(this, s.equippedOutfit));
    this.refresh();
  }

  private say(t: string, color: number) {
    this.toast.setText(t).setColor(hex(color)).setAlpha(1);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({ targets: this.toast, alpha: 0, delay: 1500, duration: 400 });
  }

  private refresh() {
    const s = this.save;
    this.cashText.setText(`$${s.cash}`);
    OUTFITS.forEach((o, i) => {
      const tag = this.equipped(o) ? 'EQUIPPED' : s.ownedOutfits.includes(o.id) ? 'owned' : `$${o.price}`;
      const slot = o.slot === 'accessory' ? '  + ' : '';
      this.tags[i].setText(tag).setColor(this.equipped(o) ? hex(colors.magenta) : s.ownedOutfits.includes(o.id) ? hex(colors.muted) : hex(colors.green));
      this.rows[i].setText(`${i === this.sel ? '▸ ' : '  '}${slot}${o.name}`)
        .setColor(i === this.sel ? hex(colors.gold) : this.equipped(o) ? hex(colors.magenta) : '#c9b8ff');
    });

    // Stats of the loadout you'd have with the selected item equipped.
    const o = this.item;
    const fit = o.slot === 'fit' ? o.id : s.equippedOutfit;
    const acc = o.slot === 'accessory' ? o.id : s.equippedAccessory;
    const now = loadout(s.equippedOutfit, s.equippedAccessory).stats;
    const next = loadout(fit, acc);
    const perks = next.perks.length ? `\nPerks: ${next.perks.join(', ')}` : '';
    this.desc.setText(`${o.name}\n${o.desc}${perks}`);
    const g = this.statGfx.clear();
    STAT_KEYS.forEach((k, i) => {
      const y = 562 + i * 28, x = 160, w = 220;
      g.fillStyle(0x000000, 0.6).fillRect(x, y, w, 14);
      g.fillStyle(colors.purple, 1).fillRect(x, y, (now[k] / 10) * w, 14);
      const diff = next.stats[k] - now[k];
      if (diff > 0) g.fillStyle(colors.green, 1).fillRect(x + (now[k] / 10) * w, y, (diff / 10) * w, 14);
      if (diff < 0) g.fillStyle(colors.red, 1).fillRect(x + (next.stats[k] / 10) * w, y, (-diff / 10) * w, 14);
      this.statLabels[i].setText(`${k.toUpperCase()} ${next.stats[k]}`);
    });
  }
}
