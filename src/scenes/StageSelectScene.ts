import Phaser from 'phaser';
import stages from '../data/stages.json';
import type { StageData } from '../data/types';
import { loadSave, SaveData } from '../systems/SaveSystem';
import { colors, fonts, hex } from '../ui/theme';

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

    // Sky + skyline
    const g = this.add.graphics();
    g.fillGradientStyle(colors.navy, colors.navy, colors.deepPurple, colors.deepPurple, 1).fillRect(0, 0, W, H);
    const rnd = new Phaser.Math.RandomDataGenerator(['tay-city']);
    for (let x = 0; x < W; x += rnd.between(50, 90)) {
      const bw = rnd.between(40, 80), bh = rnd.between(90, 260);
      g.fillStyle(0x0a0820, 1).fillRect(x, H - bh, bw, bh);
      for (let wy = H - bh + 12; wy < H - 10; wy += 18) {
        for (let wx = x + 8; wx < x + bw - 8; wx += 14) {
          if (rnd.frac() < 0.3) g.fillStyle(rnd.pick([colors.gold, colors.magenta, colors.purple]), 0.55).fillRect(wx, wy, 5, 7);
        }
      }
    }

    this.add.text(60, 36, 'THE CITY', { fontFamily: fonts.family, fontSize: '40px', fontStyle: 'bold', color: hex(colors.magenta) });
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
      path.lineStyle(4, open ? colors.magenta : 0x3a3360, open ? 0.8 : 0.6).lineBetween(a.x, a.y, b.x, b.y);
    }

    this.nodes.forEach((n) => {
      const final = n.order === FINAL_ORDER;
      const open = this.unlocked(n.order);
      const stars = n.stage ? this.save.stageStars[n.stage.id] ?? 0 : 0;
      const r = final ? 40 : 30;
      const c = this.add.circle(n.x, n.y, r, open ? (final ? colors.magenta : colors.deepPurple) : 0x1a1830)
        .setStrokeStyle(3, open ? (final ? colors.gold : colors.magenta) : 0x3a3360);
      if (open) this.tweens.add({ targets: c, scale: 1.06, yoyo: true, repeat: -1, duration: 900 + n.order * 40 });
      const label = final ? '♥' : open ? String(n.order) : '🔒';
      this.add.text(n.x, n.y, label, {
        fontFamily: fonts.family, fontSize: final ? '34px' : '24px', fontStyle: 'bold', color: open ? '#ffffff' : '#5a5380',
      }).setOrigin(0.5);
      const name = final ? 'Ryanna' : n.stage?.woman.name ?? '';
      this.add.text(n.x, n.y + r + 16, open ? name : '???', {
        fontFamily: fonts.family, fontSize: '15px', color: open ? hex(colors.gold) : '#5a5380',
      }).setOrigin(0.5);
      if (stars) this.add.text(n.x, n.y + r + 36, '★'.repeat(stars) + '☆'.repeat(3 - stars), {
        fontFamily: fonts.family, fontSize: '16px', color: hex(colors.gold),
      }).setOrigin(0.5);
      c.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.sel = n.order - 1; this.refresh(); this.go(); });
    });

    this.ring = this.add.circle(0, 0, 46).setStrokeStyle(3, colors.gold, 1);
    this.tweens.add({ targets: this.ring, scale: 1.15, alpha: 0.5, yoyo: true, repeat: -1, duration: 600 });

    this.add.rectangle(W / 2, 520, W - 120, 150, colors.navy, 0.85).setStrokeStyle(2, colors.purple, 0.8);
    this.infoTitle = this.add.text(90, 462, '', { fontFamily: fonts.family, fontSize: '26px', fontStyle: 'bold', color: hex(colors.magenta) });
    this.info = this.add.text(90, 500, '', { fontFamily: fonts.family, fontSize: '17px', color: '#c9b8ff', lineSpacing: 6 });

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
      this.cameras.main.shake(120, 0.004);
      return;
    }
    if (this.story) return this.start(n);
    if (n.order === FINAL_ORDER) return this.start(n);
    this.showStory(n.stage!.story, `Stage ${n.order}: ${n.stage!.name}`);
  }

  private showStory(text: string, title: string) {
    const { width: W, height: H } = this.scale;
    const bg = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75);
    const panel = this.add.rectangle(W / 2, H / 2, 820, 300, colors.navy, 0.98).setStrokeStyle(2, colors.magenta);
    const t1 = this.add.text(W / 2, H / 2 - 100, title, {
      fontFamily: fonts.family, fontSize: '28px', fontStyle: 'bold', color: hex(colors.magenta),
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
