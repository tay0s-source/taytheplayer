import { sceneButton } from '../ui/sceneButton';
import Phaser from 'phaser';
import { bust, RYANNA_BUST, tayBust } from '../ui/portraits';
import { loadSave, recordAchievements, recordRooftop, writeSave } from '../systems/SaveSystem';
import { colors, fonts, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { glass, menuCard } from '../ui/menuArt';
import { achievementToast } from '../ui/achievementToast';
import { stageIds, stages } from '../systems/campaign';
import { ownKey } from '../ui/playerKeys';
import { settings } from '../systems/settings';

export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create(data: { good?: boolean; trust?: number; replay?: boolean; parent?: string }) {
    const good = !!data?.good;
    const save = loadSave();
    const finish = () => {
      if (good) this.scene.start('Credits', { replay: data?.replay, parent: data?.parent });
      else if (data?.replay) this.scene.start('Gallery', { tab: 3, parent: data.parent });
      else this.scene.start('Cutscene', { stageId: stages.find((stage) => stage.reach)?.id });
    };
    const { width: W, height: H } = this.scale;
    drawCity(this, good ? 'honest-ending' : 'quiet-ending', { moon: true });
    glass(this, W / 2, 125, 980, 180, good ? colors.magenta : colors.red, 19).setAlpha(0.92);
    glass(this, W / 2, H - 73, 820, 77, colors.purple, 17);
    vignette(this, 50, 0.39);
    const tay = bust(this, good ? 560 : 420, 400, { ...tayBust(save.look), scale: 1.3, expression: good ? 'smile' : 'hurt' });
    const her = bust(this, good ? 720 : 860, 400, { ...RYANNA_BUST, scale: 1.3, expression: good ? 'smile' : 'hurt' }, true);
    const say = (y: number, s: string, size: number, color: string, delay: number) => {
      const t = this.add.text(W / 2, y, s, {
        fontFamily: size > 30 ? fonts.display : fonts.family, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 900 },
        fontStyle: size > 30 ? 'bold' : 'normal',
      }).setOrigin(0.5).setAlpha(settings.reducedMotion ? 1 : 0);
      if (!settings.reducedMotion) this.tweens.add({ targets: t, alpha: 1, duration: 800, delay });
      return t;
    };

    if (!data?.replay && data?.trust !== undefined) {
      save.gallery.endings[good ? 'good' : 'quiet'] = data.trust;
      if (save.finalChoice) save.endingChoices[good ? 'good' : 'quiet'] = save.finalChoice;
      if (good) save.endingSeen = true;
      const unlocked = recordAchievements(save, stageIds, false, good);
      if (recordRooftop(save)) unlocked.push('rooftop');
      achievementToast(this, unlocked);
      writeSave(save);
    }
    if (good) {
      if (!settings.reducedMotion) this.time.addEvent({
        delay: 220, loop: true, callback: () => {
          const h = this.add.text(Phaser.Math.Between(80, W - 80), H + 20, '♥', {
            fontFamily: fonts.family, fontSize: `${Phaser.Math.Between(18, 40)}px`,
            color: hex(Phaser.Utils.Array.GetRandom([colors.magenta, colors.gold, colors.purple])),
          });
          this.tweens.add({ targets: h, y: -40, x: h.x + Phaser.Math.Between(-60, 60), duration: 5000, onComplete: () => h.destroy() });
        },
      });
      if (!settings.reducedMotion) this.tweens.add({ targets: [tay, her], y: 392, yoyo: true, repeat: -1, duration: 1800, ease: 'Sine.InOut' });
      say(90, save.endingChoices.good === 'honest' ? 'Tay finally told his own story.' : 'TayThePlayer stopped playing.', 37, '#ffe3f0', 300);
      say(160, 'No more hiding. No more running. Just two people,\na city full of lights, and one honest guy.', 22, '#ffffff', 1400);
      if (data?.trust !== undefined) say(H - 78, 'Trust ' + Math.round(data.trust) + '%', 18, hex(colors.gold), 2600).setX(W / 2 - 190);
    } else {
      if (!settings.reducedMotion) this.tweens.add({ targets: her, x: W + 200, duration: 2600, delay: 1200, ease: 'Sine.In' });
      say(100, 'Ryanna walks away.', 39, '#ffabc2', 300);
      say(170, '"Call me when you\'ve figured out who you are, Tay."', 24, '#ffffff', 1200);
      say(H - 78, 'Trust ' + Math.round(data?.trust ?? 0) + '%  ·  Needed 85%', 18, hex(colors.gold), 2400).setX(W / 2 - 190);
    }
    if (good && !data?.replay) sceneButton(this, W - 164, 645, 230, 'New Game+', () => this.scene.start('NewGamePlus'));
    const next = menuCard(this, W / 2 + 160, H - 74, 275, 39, {
      label: (good ? 'Credits' : data?.replay ? 'Gallery' : 'Try again') + '  ·  Enter', accent: colors.gold, fontSize: 18,
    });
    if (!settings.reducedMotion) this.tweens.add({ targets: next.group.setAlpha(0), alpha: 1, delay: 2200, duration: 500 });
    next.group.on('pointerover', () => next.select(true)).on('pointerout', () => next.select(false))
      .on('pointerup', finish);
    const back = () => this.scene.start(data?.replay ? 'Gallery' : 'Title', data?.replay ? { tab: 3, parent: data?.parent } : undefined);
    this.input.keyboard?.on('keydown-ENTER', ownKey(finish)).on('keydown-ESC', ownKey(back));
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 0) finish();
      if (b.index === 1) back();
    });
  }
}
