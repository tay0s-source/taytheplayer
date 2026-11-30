import Phaser from 'phaser';
import { achievements, type Achievement } from '../systems/challenges';
import { loadSave } from '../systems/SaveSystem';
import { drawCity } from '../ui/backdrop';
import { icon } from '../ui/icons';
import { glass } from '../ui/menuArt';
import { sceneButton } from '../ui/sceneButton';
import { returnTo } from '../ui/menuParent';
import { colors, fonts, hex } from '../ui/theme';
import { mobilePanel } from '../ui/mobileMenus';

export class AchievementsScene extends Phaser.Scene {
  constructor() { super('Achievements'); }

  create(data?: { parent?: string }) {
    const { width: W } = this.scale;
    const save = loadSave();
    drawCity(this, 'achievements', { moon: true });
    glass(this, W / 2, 354, 1114, 516, colors.magenta, 19);
    this.add.text(W / 2, 153, 'ACHIEVEMENTS', {
      fontFamily: fonts.display, fontSize: '43px', color: '#ffe3d5',
    }).setOrigin(0.5);
    const keys = Object.keys(achievements) as Achievement[];
    keys.forEach((id, i) => {
      const { title, detail } = achievements[id];
      const earned = save.achievements.includes(id);
      const y = 198 + i % 5 * 75;
      const x = i < 5 ? 0 : 520;
      icon(this, 'medal', 105 + x, y + 23, earned ? colors.gold : colors.muted, 43);
      this.add.text(146 + x, y, title, { fontFamily: fonts.family, fontSize: '27px', color: '#fff2e7' });
      this.add.text(146 + x, y + 26, detail, { fontFamily: fonts.family, fontSize: '16px', color: '#d9c6ef', wordWrap: { width: 395 } });
      this.add.text(570 + x, y + 7, earned ? 'UNLOCKED' : 'LOCKED', {
        fontFamily: fonts.family, fontSize: '14px', color: hex(earned ? colors.gold : colors.lavender),
      }).setOrigin(1, 0);
    });
    mobilePanel(this, () => keys.map((id) => `${achievements[id].title} · ${save.achievements.includes(id) ? 'Unlocked' : 'Locked'}\n${achievements[id].detail}`).join('\n\n'));
    const back = () => returnTo(this, data?.parent);
    sceneButton(this, W / 2, 634, 205, data?.parent ? 'Phone · Esc' : 'Title · Esc', back);
    this.input.keyboard?.on('keydown-ESC', back).on('keydown-ENTER', back);
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index <= 1) back(); });
  }
}
