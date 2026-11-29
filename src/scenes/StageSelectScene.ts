import Phaser from 'phaser';
import { settings, shakeEnabled } from '../systems/settings';
import { stages, finalOrder } from '../systems/campaign';
import type { StageData } from '../data/types';
import { loadSave, starsFor, writeSave, type SaveData } from '../systems/SaveSystem';
import { challenges } from '../systems/challenges';
import { distractionCount } from '../systems/difficulty';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { sfx } from '../systems/audio';
import { bustThumbnail, RYANNA_BUST, tayBust, womanBust } from '../ui/portraits';
import { glass } from '../ui/menuArt';
import { icon } from '../ui/icons';
import { sceneButton } from '../ui/sceneButton';

interface MapNode { x: number; y: number; order: number; stage: StageData }

/** Neon city map. Stages unlock in order; Ryanna waits at the end. */
export class StageSelectScene extends Phaser.Scene {
  private save!: SaveData;
  private nodes: MapNode[] = [];
  private sel = 0;
  private ring!: Phaser.GameObjects.Arc;
  private info!: Phaser.GameObjects.Text;
  private infoTitle!: Phaser.GameObjects.Text;

  constructor() { super('StageSelect'); }

  create() {
    this.save = loadSave();
    const { width: W, height: H } = this.scale;
    const bestStars = starsFor(this.save, settings.difficulty);

    drawCity(this, 'tay-city', { moon: true });

    glow(this.add.text(60, 30, 'THE CITY', { fontFamily: fonts.display, fontSize: '42px', color: hex(colors.magenta) }));
    bustThumbnail(this, 430, 64, tayBust(this.save.look), true, 61);
    this.add.text(470, 64, settings.difficulty.toUpperCase(), { fontFamily: fonts.family, fontSize: '23px', color: hex(colors.gold) }).setOrigin(0, 0.5);
    this.add.text(W - 60, 44, `$${this.save.cash}`, { fontFamily: fonts.family, fontSize: '26px', fontStyle: 'bold', color: hex(colors.green) }).setOrigin(1, 0);
    this.add.text(W / 2, H - 24, 'Left/Right: choose   Enter: go   W: wardrobe   Esc: title', {
      fontFamily: fonts.family, fontSize: '15px', color: '#9a8cc9',
    }).setOrigin(0.5);

    // Nodes along a zigzag path
    this.nodes = stages.map((stage, i) => ({ x: 130 + i * 145, y: i % 2 ? 330 : 210, order: stage.order, stage }));
    const path = this.add.graphics();
    for (let i = 1; i < this.nodes.length; i++) {
      const a = this.nodes[i - 1], b = this.nodes[i];
      const open = this.unlocked(b.order);
      const bend = (a.x + b.x) / 2;
      const points = [a, { x: bend - 19, y: a.y }, { x: bend + 19, y: b.y }, b];
      path.lineStyle(9, open ? colors.magenta : colors.purple, 0.12).strokePoints(points);
      path.lineStyle(2, open ? colors.magenta : 0x66578d, 0.82).strokePoints(points);
    }

    this.nodes.forEach((n) => {
      const final = n.stage.reach;
      const open = this.unlocked(n.order);
      const stars = bestStars[n.stage.id] ?? 0;
      const r = final ? 40 : 30;
      const c = this.add.circle(n.x, n.y, r, open ? (final ? colors.magenta : colors.deepPurple) : 0x1a1830)
        .setStrokeStyle(3, open ? (final ? colors.gold : colors.magenta) : 0x3a3360);
      const face = bustThumbnail(this, n.x, n.y - 2, final ? RYANNA_BUST : womanBust(n.stage.woman), open, r * 1.86);
      const name = n.stage.woman.name;
      this.add.text(n.x, n.y + r + 16, open ? name : '???', {
        fontFamily: fonts.family, fontSize: '17px', color: open ? hex(colors.gold) : '#b5a2d3',
      }).setOrigin(0.5);
      const faceScaleX = face?.scaleX ?? 1, faceScaleY = face?.scaleY ?? 1;
      const scale = (value: number) => {
        if (settings.reducedMotion) return;
        this.tweens.killTweensOf(c);
        this.tweens.add({ targets: c, scale: value, duration: 110 });
        if (face) {
          this.tweens.killTweensOf(face);
          this.tweens.add({ targets: face, scaleX: faceScaleX * value, scaleY: faceScaleY * value, duration: 110 });
        }
      };
      c.on('pointerover', () => scale(1.09));
      c.on('pointerout', () => scale(1)).on('pointerdown', () => scale(0.96));
      if (stars) this.add.text(n.x, n.y + r + 36, '★'.repeat(stars) + '☆'.repeat(3 - stars), {
        fontFamily: fonts.family, fontSize: '16px', color: hex(colors.gold),
      }).setOrigin(0.5);
      if (this.save.medals[n.stage.id]?.length) icon(this, 'medal', n.x + r, n.y - r + 4, colors.gold, 25);
      c.setInteractive({ useHandCursor: true }).on('pointerup', () => { this.sel = n.order - 1; this.refresh(); });
    });

    this.ring = this.add.circle(0, 0, 46).setStrokeStyle(3, colors.gold, 1);
    if (!settings.reducedMotion) this.tweens.add({ targets: this.ring, scale: 1.15, alpha: 0.5, yoyo: true, repeat: -1, duration: 600 });

    glass(this, W / 2, 547, W - 120, 190, colors.magenta, 18);
    this.infoTitle = this.add.text(90, 469, '', { fontFamily: fonts.display, fontSize: '23px', fontStyle: 'bold', color: hex(colors.magenta) });
    this.info = this.add.text(90, 507, '', { fontFamily: fonts.family, fontSize: '17px', color: '#c9b8ff', lineSpacing: 6 });
    sceneButton(this, 1080, 530, 184, 'Go  ·  Enter', () => this.go());
    sceneButton(this, 1018, 597, 130, 'Wardrobe', () => this.scene.start('Wardrobe'));
    sceneButton(this, 1156, 597, 110, 'Title', () => this.scene.start('Title'));

    vignette(this, 50, 0.5);
    this.sel = Phaser.Math.Clamp(this.save.lastStage || this.save.unlockedStage, 1, Math.min(this.save.unlockedStage, finalOrder)) - 1;
    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-ENTER', () => this.go());
    kb.on('keydown-W', () => this.scene.start('Wardrobe'));
    kb.on('keydown-ESC', () => this.scene.start('Title'));
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 14) this.move(-1);
      else if (b.index === 15) this.move(1);
      else if (b.index === 0) this.go();
      else if (b.index === 1) this.scene.start('Title');
    });
    this.refresh();
  }

  /** Stage N is playable once N-1 is cleared. Ryanna needs all seven. */
  private unlocked(order: number) { return order <= this.save.unlockedStage; }

  private move(d: number) {
    this.sel = Phaser.Math.Clamp(this.sel + d, 0, this.nodes.length - 1);
    sfx.play('move');
    this.refresh();
  }

  private refresh() {
    const n = this.nodes[this.sel];
    this.ring.setPosition(n.x, n.y).setRadius(n.stage.reach ? 54 : 44);
    const open = this.unlocked(n.order);
    const s = n.stage;
    const medals = this.save.medals[s.id] ?? [];
    const goals = (s.challenges ?? []).map((id) => `${challenges[id].title}${medals.includes(id) ? ' ✓' : ''}`).join('  ·  ');
    if (s.reach) {
      this.infoTitle.setText(open ? 'Ryanna' : '??? - The one everyone talks about');
      this.info.setText(open
        ? `No hiding. No tricks. Just the truth, and whether you're ready to tell it.\nChallenges  ·  ${goals}`
        : 'Clear every other stage to find her.');
      return;
    }
    if (!open) {
      this.infoTitle.setText(`Stage ${n.order}: locked`);
      this.info.setText(`Clear stage ${n.order - 1} to unlock.`);
      return;
    }
    const best = starsFor(this.save, settings.difficulty)[s.id] ?? 0;
    this.infoTitle.setText(`${n.order}. ${s.name}  -  ${s.woman.name}`);
    this.info.setText([
      `${s.woman.name}: ${s.woman.personality}`,
      `${s.husband.name}: ${s.husband.personality}`,
      `Best: ${best ? '★'.repeat(best) + '☆'.repeat(3 - best) : 'not cleared'}   |   Par ${Math.floor(s.parTime / 60)}:${String(s.parTime % 60).padStart(2, '0')}   |   Distractions ${distractionCount(s.distractions, settings.difficulty)}`,
      `Challenges  ·  ${goals}`,
    ].join('\n'));
  }

  private go() {
    const n = this.nodes[this.sel];
    if (!this.unlocked(n.order)) {
      if (shakeEnabled()) this.cameras.main.shake(120, 0.004);
      return;
    }
    sfx.play('select');
    this.save.started = true;
    this.save.lastStage = n.order;
    writeSave(this.save);
    this.scene.start('Cutscene', { stageId: n.stage.id });
  }
}
