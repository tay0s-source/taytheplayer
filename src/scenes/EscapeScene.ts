import Phaser from 'phaser';
import { mobilePanel } from '../ui/mobileMenus';
import { shakeEnabled } from '../systems/settings';
import { sfx } from '../systems/audio';
import bluffs from '../data/bluffs.json';
import type { ExitData } from '../data/types';
import {
  BluffLine, DISTRACT_CHANCE, MASH_TIME_MS, availableBluffs, bluffChance, diveWindow, mashDrain, mashFill,
} from '../systems/escape';
import { colors, fonts, hex } from '../ui/theme';
import { glass, menuCard } from '../ui/menuArt';

export type EscapeResult =
  | { kind: 'free' }
  | { kind: 'bluff' }
  | { kind: 'distract' }
  | { kind: 'route'; route: ExitData }
  | { kind: 'fail'; why: string };

export interface EscapeInit {
  husbandName: string;
  paranoia: number;
  charmStat: number;
  escapeStat: number;
  perks: string[];
  distractions: number;
  canBluff?: boolean;
  route: ExitData;
  routeDistance: number;
  odds?: number;
  mashScale?: number;
  diveScale?: number;
  bluffBonus?: number;
  useBluffRetry?(): boolean;
  recovery?: number;
  onResult(r: EscapeResult): void;
}

type Phase = 'menu' | 'mash' | 'bluff' | 'dive' | 'result';

const DEFAULT_INIT: EscapeInit = {
  husbandName: '...', paranoia: 0.4, charmStat: 5, escapeStat: 5, perks: [], distractions: 1,
  route: { id: 'door', type: 'door', label: 'Door', x: 0, y: 0 }, routeDistance: 300, onResult: () => {},
};

/** Caught! One shot to get out of it. Overlays the paused Room. */
export class EscapeScene extends Phaser.Scene {
  private cfg!: EscapeInit;
  private phase: Phase = 'menu';
  private options: { label: string; run: () => void }[] = [];
  private sel = 0;
  private optionCards: ReturnType<typeof menuCard>[] = [];
  private title!: Phaser.GameObjects.Text;
  private sub!: Phaser.GameObjects.Text;
  private gfx!: Phaser.GameObjects.Graphics;
  private mash = 0;
  private phaseEnd = 0;
  private dive = { pos: 0, dir: 1, start: 0, width: 0.2 };
  private tap?: ReturnType<typeof menuCard>;

  constructor() { super('Escape'); }

  create(data: EscapeInit) {
    this.cfg = data && 'onResult' in data ? data : DEFAULT_INIT;
    this.tap = undefined;
    this.phase = 'menu';
    this.sel = 0;
    const { width: W, height: H } = this.scale;
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55).setInteractive();
    this.optionCards = [];
    const lines = this.add.graphics();
    for (let i = 0; i < 43; i++) {
      const a = i * Math.PI * 2 / 43, dx = Math.cos(a), dy = Math.sin(a);
      const start = 325 + i % 6 * 24;
      lines.fillStyle(i % 4 === 0 ? colors.gold : colors.red, i % 4 === 0 ? 0.32 : 0.5)
        .fillTriangle(W / 2 + dx * start, H / 2 + dy * start,
          W / 2 + dx * 1250 - dy * (4 + i % 7), H / 2 + dy * 1250 + dx * (4 + i % 7),
          W / 2 + dx * 1250 + dy * (4 + i % 7), H / 2 + dy * 1250 - dx * (4 + i % 7));
    }
    glass(this, W / 2, H / 2, 790, 427, colors.red, 14, true);
    this.add.rectangle(W / 2, H / 2 - 139, 90, 3, colors.red);
    this.title = this.add.text(W / 2, H / 2 - 170, '', {
      fontFamily: fonts.display, fontSize: '35px', fontStyle: 'bold', color: hex(colors.red),
    }).setOrigin(0.5);
    this.sub = this.add.text(W / 2, H / 2 - 115, '', {
      fontFamily: fonts.family, fontSize: '20px', color: '#c9b8ff', align: 'center', wordWrap: { width: 680 },
    }).setOrigin(0.5);
    this.gfx = this.add.graphics();

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-ENTER', () => this.confirm());
    kb.on('keydown-SPACE', () => this.press());
    kb.on('keydown-E', () => this.press());
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.press();
    });

    if (shakeEnabled()) this.cameras.main.shake(250, 0.01);
    sfx.play('caught');
    this.showMenu();
    mobilePanel(this, () => `${this.title.text}\n${this.sub.text}`);
  }

  private setOptions(opts: { label: string; run: () => void }[]) {
    this.options = opts;
    this.sel = 0;
    this.optionCards.forEach((card) => card.group.destroy());
    const { width: W, height: H } = this.scale;
    this.optionCards = opts.map((o, i) => {
      const card = menuCard(this, W / 2, H / 2 - 42 + i * 47, 691, 39, {
        label: o.label, left: true, fontSize: 18, accent: colors.red,
      });
      card.group.on('pointerover', () => { this.sel = i; this.paint(); })
        .on('pointerdown', () => { this.sel = i; this.confirm(); });
      return card;
    });
    this.paint();
  }

  private paint() { this.optionCards.forEach((card, i) => card.select(i === this.sel)); }

  private move(d: number) {
    if (!this.options.length) return;
    this.sel = (this.sel + d + this.options.length) % this.options.length;
    sfx.play('move');
    this.paint();
  }

  private confirm() { this.options[this.sel]?.run(); }

  /** Space / E / A: mash, dive timing, or confirm in menus. */
  private press() {
    if (this.phase === 'mash') this.mash += mashFill(this.cfg.escapeStat, this.cfg.mashScale) * (this.cfg.odds ?? 1);
    else if (this.phase === 'dive') this.resolveDive();
    else this.confirm();
  }

  private showMenu() {
    this.phase = 'menu';
    this.title.setText(`${this.cfg.husbandName.toUpperCase()} GRABS YOU!`);
    this.sub.setText('One shot to get out of this. Choose fast.');
    const c = this.cfg;
    const opts = [
      { label: 'Break free  (mash Space)', run: () => this.startMash() },
    ];
    if (c.canBluff !== false) opts.push({ label: 'Smooth-talk your way out', run: () => this.showBluffs() });
    opts.push({ label: `Dive for the ${c.route.label}  (timed press)`, run: () => this.startDive() });
    if (c.distractions > 0) {
      opts.push({ label: `Distraction: set off her phone alarm  (${c.distractions} left)`, run: () => this.distract() });
    }
    this.setOptions(opts);
  }

  // ---- Break free ----
  private startMash() {
    this.setOptions([]);
    this.phase = 'mash';
    this.mash = 25;
    this.phaseEnd = this.time.now + MASH_TIME_MS;
    this.title.setText('BREAK FREE!');
    this.sub.setText('Tap quickly, or mash SPACE or A.');
    this.tapAction('Tap to break free');
  }

  // ---- Bluff ----
  private showBluffs(retry = false) {
    this.phase = 'bluff';
    this.title.setText('SMOOTH-TALK');
    this.sub.setText(retry ? 'He’s giving you one more shot. Make it count.' : `${this.cfg.husbandName} is waiting for an explanation...`);
    const lines = availableBluffs(bluffs as BluffLine[], this.cfg.perks);
    this.setOptions(lines.map((l) => {
      const p = Math.min(0.99, bluffChance(this.cfg.charmStat, this.cfg.escapeStat, this.cfg.paranoia, l.bonus + (this.cfg.bluffBonus ?? 0)) * (this.cfg.odds ?? 1));
      return { label: `${l.text}  [${Math.round(p * 100)}%]`, run: () => this.resolve(Math.random() < p, 'bluff', 'He did not buy it.') };
    }));
  }

  // ---- Distraction ----
  private distract() {
    this.resolve(Math.random() < Math.min(0.99, DISTRACT_CHANCE * (this.cfg.odds ?? 1)), 'distract', 'The alarm was on silent. Oops.');
  }

  // ---- Dive for a route ----
  private startDive() {
    this.setOptions([]);
    this.phase = 'dive';
    this.dive = { pos: 0, dir: 1, start: Math.random() * 0.6 + 0.2,
      width: diveWindow(this.cfg.escapeStat, this.cfg.routeDistance, this.cfg.diveScale) * (this.cfg.odds ?? 1) };
    this.dive.start = Math.min(this.dive.start, 1 - this.dive.width);
    this.title.setText(`DIVE FOR THE ${this.cfg.route.label.toUpperCase()}!`);
    this.sub.setText('Tap or press SPACE when the marker hits the gold zone.');
    this.tapAction('Dive now');
  }

  private tapAction(label: string) {
    this.tap = menuCard(this, this.scale.width / 2, this.scale.height / 2 + 139, 350, 62, { label });
    this.tap.group.on('pointerdown', () => this.press());
  }

  private resolveDive() {
    const d = this.dive;
    this.resolve(d.pos >= d.start && d.pos <= d.start + d.width, 'route', 'You tripped over the rug.');
  }

  private resolve(ok: boolean, kind: 'free' | 'bluff' | 'distract' | 'route', failWhy: string) {
    if (!ok && kind === 'bluff' && this.cfg.useBluffRetry?.()) {
      sfx.play('oops');
      this.showBluffs(true);
      return;
    }
    this.phase = 'result';
    this.tap?.group.destroy();
    this.tap = undefined;
    this.setOptions([]);
    this.gfx.clear();
    const result: EscapeResult = !ok ? { kind: 'fail', why: failWhy }
      : kind === 'route' ? { kind: 'route', route: this.cfg.route } : { kind } as EscapeResult;
    const msg: Record<string, string> = {
      free: 'You slip out of his grip!', bluff: `${this.cfg.husbandName} actually buys it!`,
      distract: '"BRRRING!" He turns around!', route: `Out the ${this.cfg.route.label}!`,
    };
    this.title.setText(ok ? 'ESCAPED!' : 'BUSTED!').setColor(hex(ok ? colors.green : colors.red));
    this.sub.setText(ok ? msg[kind] : failWhy);
    if (shakeEnabled()) this.cameras.main.shake(ok ? 120 : 400, ok ? 0.004 : 0.012);
    sfx.play(ok ? 'escape' : 'caught');
    this.time.delayedCall(1300 * (ok ? this.cfg.recovery ?? 1 : 1), () => {
      this.cfg.onResult(result);
      this.scene.stop();
    });
  }

  update(time: number, delta: number) {
    const { width: W, height: H } = this.scale;
    const x = W / 2 - 300, y = H / 2 + 20, w = 600;
    if (this.phase === 'mash') {
      this.mash = Math.max(0, this.mash - mashDrain(this.cfg.paranoia) * (delta / 1000));
      const left = Math.max(0, this.phaseEnd - time);
      this.gfx.clear()
        .fillStyle(0x000000, 0.7).fillRoundedRect(x - 4, y - 4, w + 8, 44, 8)
        .fillStyle(colors.magenta, 1).fillRoundedRect(x, y, Math.min(1, this.mash / 100) * w, 36, 6)
        .fillStyle(colors.gold, 1).fillRect(x, y + 60, (left / MASH_TIME_MS) * w, 6);
      if (this.mash >= 100) this.resolve(true, 'free', '');
      else if (left <= 0) this.resolve(false, 'free', 'He holds on tight.');
    } else if (this.phase === 'dive') {
      const d = this.dive;
      d.pos += d.dir * (delta / 1000) * 0.9;
      if (d.pos > 1) { d.pos = 1; d.dir = -1; }
      if (d.pos < 0) { d.pos = 0; d.dir = 1; }
      this.gfx.clear()
        .fillStyle(0x000000, 0.7).fillRoundedRect(x - 4, y - 4, w + 8, 44, 8)
        .fillStyle(colors.gold, 0.9).fillRect(x + d.start * w, y, d.width * w, 36)
        .fillStyle(0xffffff, 1).fillRect(x + d.pos * w - 3, y - 8, 6, 52);
    }
  }
}
