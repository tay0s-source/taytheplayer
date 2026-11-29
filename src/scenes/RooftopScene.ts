import Phaser from 'phaser';
import { stages } from '../systems/campaign';
import { loadSave } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { gradientFill } from '../ui/backdrop';
import { firstFrame, makeDreArt, makeHusbandArt, makeWomanArt } from '../ui/characterArt';
import { bust, RYANNA_BUST, tayBust } from '../ui/portraits';
import { ownKey } from '../ui/playerKeys';
import { sceneButton } from '../ui/sceneButton';
import { fonts } from '../ui/theme';

export class RooftopScene extends Phaser.Scene {
  constructor() { super('Rooftop'); }

  create(data?: { replay?: boolean; parent?: string }) {
    const save = loadSave();
    const next = () => this.scene.start(data?.replay ? 'Gallery' : 'Title', { tab: 3, parent: data?.parent });
    const { width: W, height: H } = this.scale;
    gradientFill(this, 0, 0, W, H, [0x302051, 0x533368, 0xec8b80, 0xffc486]);
    this.add.circle(640, 421, 146, 0xffd3a0, 0.93);
    this.add.circle(640, 421, 159).setStrokeStyle(12, 0xffc694, 0.24);
    this.add.text(640, 83, 'FIRST LIGHT', { fontFamily: fonts.display, fontSize: '64px', color: '#fff0d3' }).setOrigin(0.5);
    this.add.text(640, 148, 'Everybody waved. Nobody called security.', {
      fontFamily: fonts.family, fontSize: '25px', color: '#fff0e8',
    }).setOrigin(0.5);

    const city = this.add.graphics();
    for (let i = 0; i < 22; i++) city.fillStyle(0x3b2a48, 0.52).fillRect(i * 61, 410 - i * 29 % 129, 54, 290);
    stages.forEach((stage, i) => {
      const x = 39 + i * 150;
      const y = 339 + (i % 4 === 1 || i % 4 === 2 ? 60 : 0);
      city.fillStyle(0x292035).fillRect(x, y - 30, 131, 390);
      city.fillStyle(0x684057).fillRect(x - 3, y - 32, 137, 6);
      city.fillStyle(0xffb788).fillRect(x + 12, y, 106, 70);
      city.fillStyle(0xd18280).fillRect(x + 16, y + 5, 98, 58);
      city.fillStyle(0x6e4159, 0.52).fillRect(x + 64, y + 4, 3, 62);
      const woman = stage.reach ? makeDreArt(this) : makeWomanArt(this, stage.woman);
      this.add.image(x + 42, y + 38, woman, firstFrame).setScale(1.03);
      this.add.image(x + 88, y + 38, makeHusbandArt(this, stage.husband.look), firstFrame).setScale(1.03);
      for (const side of [28, 103]) {
        const hand = this.add.circle(x + side, y + 24, 5, 0xffd5ab);
        if (!settings.reducedMotion) this.tweens.add({ targets: hand, x: hand.x + (side < 50 ? -5 : 5), y: hand.y - 5,
          duration: 320 + i * 31, delay: i * 55, yoyo: true, repeat: -1 });
      }
      this.add.rectangle(x + 65, y + 66, 112, 8, 0x573348);
    });
    this.add.rectangle(640, 644, W, 152, 0x191526);
    this.add.rectangle(640, 562, W, 13, 0x4d344c);
    bust(this, 559, 527, { ...tayBust(save.look), expression: 'smile', scale: 1.15 });
    bust(this, 720, 527, { ...RYANNA_BUST, expression: 'smile', scale: 1.15 }, true);
    this.add.text(640, 624, 'Tay & Ryanna', { fontFamily: fonts.family, fontSize: '25px', color: '#ffd7a6' }).setOrigin(0.5);
    sceneButton(this, W - 163, H - 59, 221, data?.replay ? 'Gallery · Enter' : 'Title · Enter', next);
    this.input.keyboard?.on('keydown-ENTER', ownKey(next)).on('keydown-ESC', ownKey(next));
    this.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => { if (button.index <= 1) next(); });
  }
}
