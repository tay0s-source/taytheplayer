import Phaser from 'phaser';
import epilogues from '../data/epilogues.json';
import { loadSave } from '../systems/SaveSystem';
import { roomStages } from '../systems/campaign';
import { settings } from '../systems/settings';
import { drawCity } from '../ui/backdrop';
import { bust, womanBust } from '../ui/portraits';
import { ownKey } from '../ui/playerKeys';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts, hex } from '../ui/theme';

export class CreditsScene extends Phaser.Scene {
  constructor() { super('Credits'); }

  create(data?: { replay?: boolean; parent?: string }) {
    drawCity(this, 'the-credits', { moon: true });
    this.add.rectangle(640, 360, 1280, 720, 0x140f28, 0.78);
    this.add.text(640, 105, 'JUST FRIENDS', { fontFamily: fonts.display, fontSize: '50px', color: '#ffe8d7' }).setOrigin(0.5);
    let leaving = false;
    const finish = () => {
      if (leaving) return;
      leaving = true;
      if (data?.replay) this.scene.start('Gallery', { tab: 3, parent: data.parent });
      else this.scene.start(loadSave().gallery.endings.rooftop === undefined ? 'Title' : 'Rooftop');
    };
    let current = 0;
    const card = this.add.container(0, 0);
    const advance = () => {
      if (current >= epilogues.length - 1) return finish();
      current++;
      show();
    };
    const next = sceneButton(this, 1020, 623, 261, 'Next card · Enter', advance);
    sceneButton(this, 264, 623, 234, 'Skip credits · Esc', finish);
    const show = () => {
      this.tweens.killTweensOf(card);
      card.removeAll(true);
      const stage = roomStages[current];
      card.add(this.add.rectangle(640, 353, 1010, 325, 0x201632, 0.98).setStrokeStyle(1, 0x704d84));
      card.add(bust(this, 323, 340, { ...womanBust(stage.woman), expression: 'smile', scale: 1.12 }));
      card.add(this.add.text(470, 263, `${stage.woman.name} & ${stage.husband.name}`, {
        fontFamily: fonts.display, fontSize: '30px', color: hex(colors.gold),
      }));
      card.add(this.add.text(470, 335, epilogues[current], {
        fontFamily: fonts.family, fontSize: '27px', color: '#fff0eb', wordWrap: { width: 550 }, lineSpacing: 8,
      }));
      card.add(this.add.text(470, 460, `${current + 1} / ${epilogues.length}`, {
        fontFamily: fonts.family, fontSize: '17px', color: '#d1b7ea',
      }));
      next.text.setText(current + 1 === epilogues.length ? 'Finish · Enter' : 'Next card · Enter');
      if (!settings.reducedMotion) this.tweens.add({ targets: card.setAlpha(0.6), alpha: 1, duration: 220 });
    };
    show();
    this.input.keyboard?.on('keydown-ENTER', ownKey(advance)).on('keydown-ESC', ownKey(finish));
    this.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
      if (button.index === 0) advance();
      if (button.index === 1) finish();
    });
    if (!settings.reducedMotion) this.time.addEvent({ delay: 6500, loop: true, callback: advance });
  }
}
