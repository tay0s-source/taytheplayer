import Phaser from 'phaser';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { colors, fonts, hex } from '../ui/theme';

export interface ResultsInit {
  stageId: string;
  stageName: string;
  order: number;
  woman: string;
  stars: number;
  cash: number;
  timeSec: number;
  notes: string[];
}

export class ResultsScene extends Phaser.Scene {
  constructor() { super('Results'); }

  create(data: ResultsInit) {
    const r: ResultsInit = data?.stageId ? data : {
      stageId: 'stage1', stageName: 'Test', order: 1, woman: '...', stars: 0, cash: 0, timeSec: 0, notes: [],
    };
    if (data?.stageId) {
      const save = loadSave();
      save.cash += r.cash;
      save.stageStars[r.stageId] = Math.max(save.stageStars[r.stageId] ?? 0, r.stars);
      save.unlockedStage = Math.max(save.unlockedStage, r.order + 1);
      writeSave(save);
    }

    const { width: W } = this.scale;
    const t = (y: number, s: string, size: number, color: string) =>
      this.add.text(W / 2, y, s, { fontFamily: fonts.family, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);

    t(120, 'STAGE CLEAR', 60, hex(colors.magenta));
    t(190, `${r.stageName}  -  ${r.woman} is smitten`, 24, '#c9b8ff');
    const stars = t(290, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), 90, hex(colors.gold)).setScale(0);
    this.tweens.add({ targets: stars, scale: 1, duration: 600, ease: 'Back.Out', delay: 200 });
    t(390, `+ $${r.cash}`, 40, hex(colors.green));
    const m = Math.floor(r.timeSec / 60), s = Math.floor(r.timeSec % 60).toString().padStart(2, '0');
    t(440, `Time ${m}:${s}`, 22, '#ffffff');
    t(500, r.notes.join('\n'), 18, '#9a8cc9');
    t(640, 'Enter: continue', 22, hex(colors.gold));

    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('StageSelect'));
    this.input.gamepad?.on('down', () => this.scene.start('StageSelect'));
  }
}
