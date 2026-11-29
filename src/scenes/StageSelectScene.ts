import Phaser from 'phaser';
import { settings } from '../systems/settings';
import stages from '../data/stages.json';
import type { StageData } from '../data/types';
import { loadSave, SaveData } from '../systems/SaveSystem';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { sfx } from '../systems/audio';
import { bustThumbnail, womanBust } from '../ui/portraits';
import { glass } from '../ui/menuArt';

export const FINAL_ORDER = 8;

interface MapNode { x: number; y: number; order: number; stage?: StageData }

/** Neon city map. Stages unlock in order; Ryanna waits at the end. */
export class StageSelectScene extends Phaser.Scene {
  private save!: SaveData;
  private nodes: MapNode[] = [];
  private sel = 0;
  private ring!: Phaser.GameObjects.Arc;
  private info!: Phaser.GameObjects.Text;
  private infoTitle!: Phaser.GameObjects.Text;
  private story: Phaser.GameObjects.Container | null = null;

  constructor() { super('StageSelect'); }

  create() {
    this.save = loadSave();
    this.story = null;
    const { width: W, height: H } = this.scale;
    const list = stages as unknown as StageData[];

    drawCity(this, 'tay-city', { moon: true });

    glow(this.add.text(60, 30, 'THE CITY', { fontFamily: fonts.display, fontSize: '42px', color: hex(colors.magenta) }));
    this.add.text(W - 60, 44, `$${this.save.cash}`, { fontFamily: fonts.family, fontSize: '26px', fontStyle: 'bold', color: hex(colors.green) }).setOrigin(1, 0);
    this.add.text(W / 2, H - 24, 'Left/Right: choose   Enter: go   W: wardrobe   Esc: title', {
      fontFamily: fonts.family, fontSize: '15px', color: '#9a8cc9',
    }).setOrigin(0.5);

    // Nodes along a zigzag path
    this.nodes = [];
    for (let i = 0; i < FINAL_ORDER; i++) {
      this.nodes.push({ x: 130 + i * 145, y: i % 2 ? 330 : 210, order: i + 1, stage: list.find((s) => s.order === i + 1) });
    }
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
      const final = n.order === FINAL_ORDER;
      const open = this.unlocked(n.order);
      const stars = n.stage ? this.save.stageStars[n.stage.id] ?? 0 : 0;
      const r = final ? 40 : 30;
      const c = this.add.circle(n.x, n.y, r, open ? (final ? colors.magenta : colors.deepPurple) : 0x1a1830)
        .setStrokeStyle(3, open ? (final ? colors.gold : colors.magenta) : 0x3a3360);
      const woman = n.stage?.woman;
      const face = woman ? bustThumbnail(this, n.x, n.y - 2, womanBust(woman), open, r * 1.86) : null;
      const name = n.stage?.woman.name ?? 'Ryanna';
      this.add.text(n.x, n.y + r + 16, open ? name : '???', {
        fontFamily: fonts.family, fontSize: '17px', color: open ? hex(colors.gold) : '#b5a2d3',
      }).setOrigin(0.5);
      const faceScaleX = face?.scaleX ?? 1, faceScaleY = face?.scaleY ?? 1;
      const scale = (value: number) => {
        this.tweens.killTweensOf(c);
        this.tweens.add({ targets: c, scale: value, duration: 110 });
        if (face) {
          this.tweens.killTweensOf(face);
          this.tweens.add({ targets: face, scaleX: faceScaleX * value, scaleY: faceScaleY * value, duration: 110 });
        }
      };
      c.on('pointerover', () => { if (!this.story) { this.sel = n.order - 1; this.refresh(); scale(1.09); } });
      c.on('pointerout', () => scale(1)).on('pointerdown', () => scale(0.96));
      if (stars) this.add.text(n.x, n.y + r + 36, '★'.repeat(stars) + '☆'.repeat(3 - stars), {
        fontFamily: fonts.family, fontSize: '16px', color: hex(colors.gold),
      }).setOrigin(0.5);
      c.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.sel = n.order - 1; this.refresh(); this.go(); });
    });

    this.ring = this.add.circle(0, 0, 46).setStrokeStyle(3, colors.gold, 1);
    this.tweens.add({ targets: this.ring, scale: 1.15, alpha: 0.5, yoyo: true, repeat: -1, duration: 600 });

    glass(this, W / 2, 535, W - 120, 166, colors.magenta, 18);
    this.infoTitle = this.add.text(90, 470, '', { fontFamily: fonts.display, fontSize: '23px', fontStyle: 'bold', color: hex(colors.magenta) });
    this.info = this.add.text(90, 511, '', { fontFamily: fonts.family, fontSize: '17px', color: '#c9b8ff', lineSpacing: 6 });

    vignette(this, 50, 0.5);
    this.sel = Math.min(this.save.unlockedStage, FINAL_ORDER) - 1;
    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-ENTER', () => this.go());
    kb.on('keydown-W', () => { if (!this.story) this.scene.start('Wardrobe'); });
    kb.on('keydown-ESC', () => (this.story ? this.closeStory() : this.scene.start('Title')));
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 14) this.move(-1);
      else if (b.index === 15) this.move(1);
      else if (b.index === 0) this.go();
      else if (b.index === 1) (this.story ? this.closeStory() : this.scene.start('Title'));
    });
    this.refresh();
  }

  /** Stage N is playable once N-1 is cleared. Ryanna needs all seven. */
  private unlocked(order: number) { return order <= this.save.unlockedStage; }

  private move(d: number) {
    if (this.story) return;
    this.sel = Phaser.Math.Clamp(this.sel + d, 0, this.nodes.length - 1);
    sfx.play('move');
    this.refresh();
  }

  private refresh() {
    const n = this.nodes[this.sel];
    this.ring.setPosition(n.x, n.y).setRadius(n.order === FINAL_ORDER ? 54 : 44);
    const open = this.unlocked(n.order);
    if (n.order === FINAL_ORDER) {
      this.infoTitle.setText(open ? 'Ryanna' : '??? - The one everyone talks about');
      this.info.setText(open
        ? "No hiding. No tricks. Just the truth, and whether you're ready to tell it.\nEnter: begin the final chapter"
        : 'Clear every other stage to find her.');
      return;
    }
    const s = n.stage!;
    if (!open) {
      this.infoTitle.setText(`Stage ${n.order}: locked`);
      this.info.setText(`Clear stage ${n.order - 1} to unlock.`);
      return;
    }
    const best = this.save.stageStars[s.id] ?? 0;
    this.infoTitle.setText(`${n.order}. ${s.name}  -  ${s.woman.name}`);
    this.info.setText([
      `${s.woman.name}: ${s.woman.personality}`,
      `${s.husband.name}: ${s.husband.personality}`,
      `Best: ${best ? '★'.repeat(best) + '☆'.repeat(3 - best) : 'not cleared'}   |   Par ${Math.floor(s.parTime / 60)}:${String(s.parTime % 60).padStart(2, '0')}   |   Distractions ${s.distractions}`,
    ].join('\n'));
  }

  private go() {
    const n = this.nodes[this.sel];
    if (!this.unlocked(n.order)) {
      if (settings.shake) this.cameras.main.shake(120, 0.004);
      return;
    }
    sfx.play('select');
    if (this.story) return this.start(n);
    if (n.order === FINAL_ORDER) return this.start(n);
    this.showStory(n.stage!.story, `Stage ${n.order}: ${n.stage!.name}`);
  }

  private showStory(text: string, title: string) {
    const { width: W, height: H } = this.scale;
    const bg = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75);
    const panel = glass(this, W / 2, H / 2, 820, 300, colors.magenta, 18, true);
    const t1 = this.add.text(W / 2, H / 2 - 100, title, {
      fontFamily: fonts.display, fontSize: '27px', fontStyle: 'bold', color: hex(colors.magenta),
    }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, H / 2, text, {
      fontFamily: fonts.family, fontSize: '21px', color: '#ffffff', align: 'center', wordWrap: { width: 720 }, lineSpacing: 6,
    }).setOrigin(0.5);
    const t3 = this.add.text(W / 2, H / 2 + 115, 'Enter: let\'s go   Esc: back', {
      fontFamily: fonts.family, fontSize: '16px', color: hex(colors.gold),
    }).setOrigin(0.5);
    this.story = this.add.container(0, 0, [bg, panel, t1, t2, t3]).setAlpha(0);
    this.tweens.add({ targets: this.story, alpha: 1, duration: 250 });
  }

  private closeStory() {
    this.story?.destroy();
    this.story = null;
  }

  private start(n: MapNode) {
    if (n.order === FINAL_ORDER) return this.scene.start('Ryanna', { fresh: true });
    this.scene.start('Room', { stageId: n.stage!.id });
  }
}
