import { outfitSet } from '../systems/outfitSets';
import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { OUTFITS, STAT_KEYS, Outfit, canBuy, loadout } from '../systems/outfits';
import { loadSave, writeSave, SaveData } from '../systems/SaveSystem';
import { animateCharacter, firstFrame, makeTayArt } from '../ui/characterArt';
import { glass, menuCard } from '../ui/menuArt';
import { softLight } from '../ui/lighting';
import { sparkle } from '../ui/fx';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { sceneButton } from '../ui/sceneButton';
import { openChild, returnTo } from '../ui/menuParent';

/** Browse, buy and equip fits and accessories with stage cash. */
export class WardrobeScene extends Phaser.Scene {
  private save!: SaveData;
  private sel = 0;
  private rows: ReturnType<typeof menuCard>[] = [];
  private tags: Phaser.GameObjects.Text[] = [];
  private cashText!: Phaser.GameObjects.Text;
  private desc!: Phaser.GameObjects.Text;
  private statGfx!: Phaser.GameObjects.Graphics;
  private statLabels: Phaser.GameObjects.Text[] = [];
  private preview!: Phaser.GameObjects.Sprite;
  private previewAccessory = '';
  private lastSparkle = 0;
  private toast!: Phaser.GameObjects.Text;

  constructor() { super('Wardrobe'); }

  create(data?: { parent?: string }) {
    const back = () => returnTo(this, data?.parent);
    const launch = (key: string) => openChild(this, key);
    this.events.on(Phaser.Scenes.Events.RESUME, this.reloadSave, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, this.reloadSave, this));
    this.save = loadSave();
    this.sel = 0;
    this.lastSparkle = 0;
    const W = this.scale.width;
    const f = (size: number, color = '#ffffff', bold = false) =>
      ({ fontFamily: fonts.family, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' });

    drawCity(this, 'wardrobe');
    glass(this, 235, 365, 380, 602, colors.magenta, 18);
    glass(this, 838, 365, 785, 602, colors.purple, 18);
    glow(this.add.text(52, 38, 'WARDROBE', { fontFamily: fonts.display, fontSize: '38px', color: hex(colors.magenta) }));
    sceneButton(this, 595, 73, 195, 'Barber & Style', () => launch('Barber'), 44);
    sceneButton(this, 777, 73, 139, 'Back', back, 44);
    sceneButton(this, 927, 73, 130, 'Skills · K', () => launch('Skills'), 44);
    vignette(this, 50, 0.45);
    this.cashText = this.add.text(W - 73, 84, '', f(28, hex(colors.gold), true)).setOrigin(1, 0);
    this.add.text(W / 2, 690, 'Up/Down: browse   Enter: buy / equip   Tab / Y: Barber & Style   Esc: back', f(16, '#9a8cc9')).setOrigin(0.5);

    this.add.image(235, 277, softLight(this, 0x9749f7)).setDisplaySize(380, 370).setAlpha(0.48);
    this.add.ellipse(235, 448, 235, 56, 0x0f0b21, 0.74).setStrokeStyle(1, colors.magenta, 0.73);
    this.add.ellipse(235, 442, 187, 38, 0x33204c).setStrokeStyle(1, colors.purple, 0.76);
    this.preview = this.add.sprite(235, 322, makeTayArt(this, this.save.equippedOutfit, this.save.equippedAccessory, 96, this.save.look), firstFrame)
      .setDisplaySize(299, 299);
    this.rows = OUTFITS.map((outfit, i) => {
      const row = menuCard(this, 837, 149 + i * 57, 700, 46, { left: true, fontSize: 21, accent: colors.gold });
      row.group.on('pointerover', () => { this.sel = i; this.refresh(); })
        .on('pointerdown', () => { this.sel = i; this.activate(); });
      outfit.colors.forEach((color, j) => {
        const tint = Phaser.Display.Color.HexStringToColor(color).color;
        row.group.add(this.add.rectangle(164 + j * 19, 0, 15, 15, tint).setStrokeStyle(1, 0xeee0fa, 0.6));
      });
      return row;
    });
    this.tags = this.rows.map(({ group }) => {
      const tag = this.add.text(329, 0, '', f(16)).setOrigin(1, 0.5);
      group.add(tag);
      return tag;
    });
    this.desc = this.add.text(72, 481, '', { ...f(17, '#e3d2f6'), wordWrap: { width: 325 } });
    this.statGfx = this.add.graphics();
    this.statLabels = STAT_KEYS.map((k, i) => this.add.text(72, 559 + i * 22, k.toUpperCase(), f(14, '#f5ebff', true)));
    this.toast = this.add.text(837, 606, '', f(19, hex(colors.gold), true)).setOrigin(0.5);

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-ENTER', () => this.activate());
    kb.addCapture('TAB');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => kb.removeCapture('TAB'));
    kb.on('keydown-TAB', () => launch('Barber'));
    kb.on('keydown-K', () => launch('Skills'));
    kb.on('keydown-ESC', back);
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.activate();
      else if (b.index === 2) launch('Skills');
      else if (b.index === 3) launch('Barber');
      else if (b.index === 1) back();
    });
    this.refresh();
  }

  update(time: number) {
    if (this.previewAccessory !== 'cologne' || time - this.lastSparkle < 360) return;
    this.lastSparkle = time;
    sparkle(this, this.preview.x - 98, this.preview.y + Phaser.Math.Between(-53, 28), colors.gold, 8);
  }

  private reloadSave() {
    this.save = loadSave();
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
      this.rows[i].text.setText(slot + o.name);
      this.rows[i].select(i === this.sel);
    });

    // Stats of the loadout you'd have with the selected item equipped.
    const o = this.item;
    const fit = o.slot === 'fit' ? o.id : s.equippedOutfit;
    const acc = o.slot === 'accessory' ? o.id : s.equippedAccessory;
    this.previewAccessory = acc;
    const key = makeTayArt(this, fit, acc, 96, s.look);
    if (this.preview.texture.key !== key) this.preview.setTexture(key, firstFrame);
    animateCharacter(this.preview, 'walk', 0.25);
    const now = loadout(s.equippedOutfit, s.equippedAccessory).stats;
    const next = loadout(fit, acc);
    const perks = next.perks.length ? `\nPerks: ${next.perks.join(', ')}` : '';
    const set = outfitSet(fit, acc);
    this.desc.setText(`${o.name}\n${o.desc}${perks}${set ? `\n${set.name} · ${set.description}` : ""}`);
    const g = this.statGfx.clear();
    STAT_KEYS.forEach((k, i) => {
      const y = 561 + i * 22, x = 178, w = 214;
      g.fillStyle(0x000000, 0.6).fillRect(x, y, w, 14);
      g.fillStyle(colors.purple, 1).fillRect(x, y, (now[k] / 10) * w, 14);
      const diff = next.stats[k] - now[k];
      if (diff > 0) g.fillStyle(colors.green, 1).fillRect(x + (now[k] / 10) * w, y, (diff / 10) * w, 14);
      if (diff < 0) g.fillStyle(colors.red, 1).fillRect(x + (next.stats[k] / 10) * w, y, (-diff / 10) * w, 14);
      this.statLabels[i].setText(`${k.toUpperCase()} ${next.stats[k]}`);
    });
  }
}
