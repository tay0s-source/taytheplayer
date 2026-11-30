import Phaser from 'phaser';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { facialHair, hairColors, hairstyles, randomLook, skinTones, type TayLook } from '../systems/look';
import { settings } from '../systems/settings';
import { drawCity } from '../ui/backdrop';
import { animateCharacter, firstFrame, makeTayArt } from '../ui/characterArt';
import { bust, tayBust } from '../ui/portraits';
import { glass, menuCard } from '../ui/menuArt';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts, hex } from '../ui/theme';
import { mobileControl, mobilePanel } from '../ui/mobileMenus';

const categories = [
  { key: 'skin', title: 'Skin tone', options: Object.keys(skinTones) },
  { key: 'hair', title: 'Hairstyle', options: Object.keys(hairstyles) },
  { key: 'color', title: 'Hair color', options: Object.keys(hairColors) },
  { key: 'beard', title: 'Facial hair', options: Object.keys(facialHair) },
] as const;

export class BarberScene extends Phaser.Scene {
  constructor() { super('Barber'); }

  create(data?: { onboarding?: boolean; parent?: string }) {
    const save = loadSave();
    const { width: W } = this.scale;
    drawCity(this, 'barber', { moon: true });
    glass(this, 320, 359, 490, 508, colors.magenta, 18);
    glass(this, 904, 359, 591, 508, colors.purple, 18);
    this.add.text(76, 49, 'BARBER & STYLE', { fontFamily: fonts.display, fontSize: '38px', color: hex(colors.magenta) });
    this.add.ellipse(445, 507, 186, 31, 0x151027).setStrokeStyle(2, colors.purple);
    const sprite = this.add.sprite(444, 432, makeTayArt(this, save.equippedOutfit, save.equippedAccessory, 80, save.look), firstFrame)
      .setDisplaySize(154, 154);
    let portrait: ReturnType<typeof bust> | undefined;
    let selected = 0;
    let look = { ...save.look };
    const labels: Record<keyof TayLook, () => string> = {
      skin: () => 'Tone ' + (Object.keys(skinTones).indexOf(look.skin) + 1),
      hair: () => hairstyles[look.hair], color: () => hairColors[look.color].label, beard: () => facialHair[look.beard],
    };
    const rows = categories.map(({ title, key }, i) => {
      const y = 210 + i * 90;
      const row = menuCard(this, 904, y, 358, 54, { fontSize: 20 });
      row.group.on('pointerup', () => { selected = i; cycle(1); });
      const prev = sceneButton(this, 680, y, 69, '‹', () => { selected = i; cycle(-1); });
      const next = sceneButton(this, 1128, y, 69, '›', () => { selected = i; cycle(1); });
      prev.group.setData('mobileHidden', true);
      next.group.setData('mobileHidden', true);
      return { row, title, key };
    });
    const swatches = Object.entries(skinTones).map(([skin, color], i) =>
      this.add.rectangle(139 + i * 51, 562, 43, 44, Phaser.Display.Color.HexStringToColor(color).color)
        .setInteractive({ useHandCursor: true }).on('pointerup', () => {
          selected = 0;
          look = { ...look, skin: skin as TayLook['skin'] };
          persist();
        }));

    const randomize = () => { look = randomLook(); persist(); };
    swatches.forEach((swatch, i) => mobileControl(this, swatch, () => `Skin tone ${i + 1}`));
    mobilePanel(this, () => 'Barber & Style · Tap a setting to change it.');
    const finish = () => {
      if (data?.onboarding) {
        save.started = true;
        writeSave(save);
      }
      if (data?.parent) {
        this.scene.resume(data.parent, { changedLook: true });
        this.scene.stop();
      } else if (data?.onboarding && !save.tutorial) this.scene.start('PracticeOffer', { onboarding: true });
      else this.scene.start(data?.onboarding ? 'StageSelect' : 'Wardrobe');
    };
    sceneButton(this, 785, 556, 190, 'Randomize', randomize);
    sceneButton(this, 1032, 556, 231, data?.onboarding ? 'Start game' : 'Outfits', finish);
    this.add.text(W / 2, 664, '↑ / ↓ Category    ·    ← / → Change    ·    R Randomize    ·    Enter Done', {
      fontFamily: fonts.family, fontSize: '19px', color: '#d9c6ee',
    }).setOrigin(0.5);

    const paint = () => {
      rows.forEach(({ row, title, key }, i) => {
        row.text.setText(`${title}  ·  ${labels[key]()}`);
        row.select(selected === i);
      });
      swatches.forEach((swatch, i) => swatch.setStrokeStyle(i === Object.keys(skinTones).indexOf(look.skin) ? 4 : 1, colors.gold));
    };
    const preview = () => {
      portrait?.destroy();
      portrait = bust(this, 242, 278, { ...tayBust(look), expression: 'smile', scale: 1.64 });
      const key = makeTayArt(this, save.equippedOutfit, save.equippedAccessory, 80, look);
      sprite.setTexture(key, firstFrame).setDisplaySize(154, 154);
      if (!settings.reducedMotion) animateCharacter(sprite, 'walk', Math.PI / 2);
    };
    function persist() {
      save.look = look;
      writeSave(save);
      paint();
      preview();
    }
    function cycle(direction: number) {
      const { key, options } = categories[selected];
      const index = options.indexOf(look[key]);
      look = { ...look, [key]: options[(index + direction + options.length) % options.length] };
      persist();
    }
    const choose = (direction: number) => {
      selected = (selected + direction + categories.length) % categories.length;
      paint();
    };
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => choose(-1)).on('keydown-DOWN', () => choose(1))
      .on('keydown-LEFT', () => cycle(-1)).on('keydown-RIGHT', () => cycle(1))
      .on('keydown-R', randomize).on('keydown-ESC', finish).on('keydown-ENTER', finish);
    this.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
      if (button.index === 12) choose(-1);
      if (button.index === 13) choose(1);
      if (button.index === 14) cycle(-1);
      if (button.index === 15) cycle(1);
      if (button.index === 3) randomize();
      if (button.index === 0 || button.index === 1) finish();
    });
    paint();
    preview();
  }
}
