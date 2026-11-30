import { highlightReel } from '../ui/HighlightReel';
import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { loadSave, recordAchievements, recordMedals, recordRooftop, starsFor, writeSave, type StageResult } from '../systems/SaveSystem';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, driftHearts, vignette } from '../ui/backdrop';
import { glass, menuCard } from '../ui/menuArt';
import { icon } from '../ui/icons';
import { softLight } from '../ui/lighting';
import { styleCash } from '../systems/style';
import { stages, stageIds } from '../systems/campaign';
import { challenges, type Achievement } from '../systems/challenges';
import { settings } from '../systems/settings';
import { achievementToast } from '../ui/achievementToast';
import { sceneButton } from '../ui/sceneButton';
import { recordGossip, type Gossip } from '../systems/campaignExtras';
import type { ReplayData } from '../systems/replay';
import { mobilePanel } from '../ui/mobileMenus';
import { availableChallenges, unlockedSystems } from '../systems/unlocks';

export interface ResultsInit extends StageResult {
  replay?: boolean;
  ghost?: boolean;
  wingman?: boolean;
  parent?: string;
  run?: ReplayData;
  practice?: { parent?: string; onboarding?: boolean };
  gossip?: Gossip[];
}

export class ResultsScene extends Phaser.Scene {
  constructor() { super('Results'); }

  create(data: ResultsInit) {
    const r: ResultsInit = data?.stageId ? data : {
      stageId: 'stage1', stageName: 'Test', order: 1, woman: '...', stars: 0, cash: 0, timeSec: 0, notes: [],
    };
    const mode = r.mode ?? settings.difficulty;
    const save = loadSave();
    const goals = availableChallenges(stages.find((stage) => stage.id === r.stageId)?.challenges,
      unlockedSystems(save, { night2: r.night2 }));
    let unlocked: Achievement[] = [];
    if (data?.stageId && !data.replay && !data.practice) {
      const { ghost, wingman, replay: _replay, parent: _parent, run, gossip, ...result } = r;
      save.cash += r.cash;
      const best = r.night2 ? (save.nightStars[mode] ??= {}) : starsFor(save, mode);
      best[r.stageId] = Math.max(best[r.stageId] ?? 0, r.stars);
      save.started = true;
      save.lastStage = !r.night2 && r.order >= save.unlockedStage ? r.order + 1 : r.order;
      if (!r.night2) save.unlockedStage = Math.max(save.unlockedStage, r.order + 1);
      const bestKey = r.stageId + ':' + mode;
      const previous = save.bestRuns[bestKey];
      save.bestRuns[bestKey] = { time: Math.min(previous?.time ?? Infinity, r.timeSec), ghost: !!(previous?.ghost || r.ghostClear) };
      if (gossip) save.gossip = recordGossip(save.gossip, gossip);
      if (run) save.replays[r.stageId] = run;
      recordMedals(save, r.stageId, r.completed ?? []);
      save.gallery.results[r.night2 ? r.stageId + ":night2" : r.stageId] = { ...result, mode };
      unlocked = recordAchievements(save, stageIds, ghost);
      if (r.ghostClear && !save.achievements.includes('ghostClear')) {
        save.achievements.push('ghostClear');
        unlocked.push('ghostClear');
      }
      if (!wingman && !r.dre && !save.achievements.includes('solo')) {
        save.achievements.push('solo'); unlocked.push('solo');
      }
      if (wingman && !save.achievements.includes('wingman')) {
        save.achievements.push('wingman');
        unlocked.push('wingman');
      }
      if (r.night?.opportunist && !save.achievements.includes('opportunist')) {
        save.achievements.push('opportunist');
        unlocked.push('opportunist');
      }
      if (recordRooftop(save)) unlocked.push('rooftop');
      writeSave(save);
    }

    const { width: W } = this.scale;
    drawCity(this, 'results', { moon: true });
    if (!settings.reducedMotion) driftHearts(this, 300);
    glass(this, W / 2, 360, 760, 600, colors.magenta, 22, true);
    vignette(this, 50, 0.5);
    const t = (y: number, s: string, size: number, color: string) =>
      this.add.text(W / 2, y, s, { fontFamily: fonts.family, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);

    const banner = r.ghostClear ? 'GHOST CLEAR' : r.practice ? 'PRACTICE COMPLETE' : 'STAGE CLEAR';
    const accent = r.ghostClear ? colors.teal : colors.magenta;
    glow(this.add.text(W / 2, 120, banner, { fontFamily: fonts.display, fontSize: '64px', color: hex(accent) }).setOrigin(0.5), accent, 24);
    t(190, `${r.stageName}${r.night2 ? " · Night 2" : ""}  ·  ${r.practice ? "Ten lessons with Dre" : r.woman + " is smitten"}  ·  ${mode}${r.ngPlus ? " · NG+" + r.ngPlus : ""}`, 24, '#c9b8ff');
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 116, y = i === 1 ? 272 : 291;
      const earned = i < r.stars;
      if (earned) this.add.image(x, y, softLight(this, 0xfd9d46)).setDisplaySize(148, 130).setAlpha(0.42);
      const star = icon(this, 'star', x, y, earned ? colors.gold : 0x66577c, 95);
      const scale = star.scaleX;
      if (!settings.reducedMotion) this.tweens.add({ targets: star.setScale(scale * 1.75).setAlpha(0), scale, alpha: 1, duration: 295, ease: 'Back.Out', delay: 170 + i * 140 });
    }
    this.time.delayedCall(200, () => sfx.play('win'));
    const cash = t(360, '+ $' + (settings.reducedMotion ? r.cash : 0), 40, '#9ef3bd');
    if (!settings.reducedMotion) this.tweens.addCounter({ from: 0, to: r.cash, delay: 270, duration: 750, ease: 'Cubic.Out',
      onUpdate: (tween) => cash.setText('+ $' + Math.round(tween.getValue() ?? 0)) });
    const style = r.style ?? 0;
    t(407, `STYLE ${style}  ·  + $${styleCash(style)} included`, 17, hex(colors.gold));
    const m = Math.floor(r.timeSec / 60), s = Math.floor(r.timeSec % 60).toString().padStart(2, '0');
    t(438, `Time ${m}:${s}`, 22, '#ffffff');
    t(491, r.notes.join('\n'), 18, '#c0aedc');
    if (r.night) {
      for (const [x, heading, lines] of [
        [142, 'EVIDENCE LEFT', r.night.left], [1138, 'TIDIED', r.night.cleaned],
      ] as const) {
        glass(this, x, 354, 224, 302, colors.teal, 16);
        this.add.text(x, 231, heading, { fontFamily: fonts.display, fontSize: '16px', color: '#beffe9' }).setOrigin(0.5);
        this.add.text(x, 264, lines.join('\n') || 'None', {
          fontFamily: fonts.family, fontSize: '21px', color: '#f4e7ff', align: 'center', lineSpacing: 8,
        }).setOrigin(0.5, 0);
      }
      t(328, `${r.night.badge}${r.night.spotless ? '  ·  Spotless +60 STYLE' : ''}`, 21, '#beffe9');
    }
    const checks = goals.map((id) => `${r.completed?.includes(id) ? '✓' : '○'} ${challenges[id].title}`);
    if (checks.length) t(556, `${checks.join('   ·   ')}  ·  + $${r.challengeCash ?? 0}`, 17, hex(colors.gold));
    achievementToast(this, unlocked);
    mobilePanel(this, () => [r.ghostClear ? 'Ghost clear' : '', r.stageName, `${r.stars}/3 stars · +$${r.cash} · ${style} style`,
      r.night && [r.night.badge + (r.night.spotless ? ' · Spotless' : ''),
        `Evidence left · ${r.night.left.join(', ') || 'None'}`, `Tidied · ${r.night.cleaned.join(', ') || 'None'}`].join('\n'),
      ...r.notes, checks.join(' · ')].filter(Boolean).join('\n'));
    const go = () => {
      if (r.practice) {
        if (r.practice.parent) { this.scene.resume(r.practice.parent); this.scene.stop(); }
        else this.scene.start(r.practice.onboarding ? 'StageSelect' : 'Title');
        return;
      }
      this.scene.start(r.replay ? 'Gallery' : 'StageSelect', r.replay ? { tab: 1, parent: r.parent } : undefined);
    };
    const showRun = r.run ?? loadSave().replays[r.stageId];
    const playedStage = stages.find((stage) => stage.id === r.stageId);
    if (showRun && playedStage) highlightReel(this, playedStage.room, showRun, 1100, 528, r.stageId);
    const replayRun = () => {
      if (!showRun || this.scene.isActive('Replay')) return;
      this.scene.pause();
      this.scene.launch('Replay', { stageId: r.stageId, run: showRun, parent: 'Results' });
      this.scene.bringToTop('Replay');
    };
    if (showRun) sceneButton(this, W / 2, 672, 290, 'His side of the story · R', replayRun);
    this.input.keyboard?.on('keydown-R', replayRun);
    const next = menuCard(this, W / 2, 614, 252, 44, { label: r.replay ? 'Gallery  ·  Enter' : 'Continue  ·  Enter', accent: colors.gold });
    next.group.on('pointerover', () => next.select(true)).on('pointerout', () => next.select(false))
      .on('pointerup', go);
    this.input.keyboard?.on('keydown-ENTER', go).on('keydown-ESC', go);
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index <= 1) go(); });
  }
}
