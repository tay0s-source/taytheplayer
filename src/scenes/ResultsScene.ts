import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, driftHearts, vignette } from '../ui/backdrop';
import { glass, menuCard } from '../ui/menuArt';
import { icon } from '../ui/icons';
import { softLight } from '../ui/lighting';
import { styleCash } from '../systems/style';

export interface ResultsInit {
  stageId: string;
  stageName: string;
  order: number;
  woman: string;
  stars: number;
  cash: number;
  style?: number;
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
    drawCity(this, 'results', { moon: true });
    driftHearts(this, 300);
    glass(this, W / 2, 360, 760, 600, colors.magenta, 22, true);
    vignette(this, 50, 0.5);
    const t = (y: number, s: string, size: number, color: string) =>
      this.add.text(W / 2, y, s, { fontFamily: fonts.family, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);

    glow(this.add.text(W / 2, 120, 'STAGE CLEAR', { fontFamily: fonts.display, fontSize: '64px', color: hex(colors.magenta) }).setOrigin(0.5), colors.magenta, 24);
    t(190, `${r.stageName}  -  ${r.woman} is smitten`, 24, '#c9b8ff');
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 116, y = i === 1 ? 272 : 291;
      const earned = i < r.stars;
      if (earned) this.add.image(x, y, softLight(this, 0xfd9d46)).setDisplaySize(148, 130).setAlpha(0.42);
      const star = icon(this, 'star', x, y, earned ? colors.gold : 0x66577c, 95);
      const scale = star.scaleX;
      this.tweens.add({ targets: star.setScale(scale * 1.75).setAlpha(0), scale, alpha: 1, duration: 295, ease: 'Back.Out', delay: 170 + i * 140 });
    }
    this.time.delayedCall(200, () => sfx.play('win'));
    const cash = t(374, '+ $0', 40, '#9ef3bd');
    this.tweens.addCounter({ from: 0, to: r.cash, delay: 270, duration: 750, ease: 'Cubic.Out',
      onUpdate: (tween) => cash.setText('+ $' + Math.round(tween.getValue() ?? 0)) });
    const style = r.style ?? 0;
    t(421, `STYLE ${style}  ·  + $${styleCash(style)} included`, 17, hex(colors.gold));
    const m = Math.floor(r.timeSec / 60), s = Math.floor(r.timeSec % 60).toString().padStart(2, '0');
    t(451, `Time ${m}:${s}`, 22, '#ffffff');
    t(500, r.notes.join('\n'), 18, '#9a8cc9');
    const next = menuCard(this, W / 2, 614, 252, 44, { label: 'Continue  ·  Enter', accent: colors.gold });
    next.group.on('pointerover', () => next.select(true)).on('pointerout', () => next.select(false))
      .on('pointerup', () => this.scene.start('StageSelect'));

    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('StageSelect'));
    this.input.gamepad?.on('down', () => this.scene.start('StageSelect'));
  }
}
