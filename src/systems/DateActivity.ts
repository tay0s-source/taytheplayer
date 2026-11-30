import type Phaser from 'phaser';
import type { DateData } from '../data/dates';
import type { Tay } from '../entities/Tay';
import { sceneButton } from '../ui/sceneButton';
import { mobileSlider } from '../ui/mobileMenus';
import { colors, fonts } from '../ui/theme';
import { dist } from './detection';

import { dateBeatHit, dateTarget, volumeTarget } from './dateTiming';

/** Small live game mounted over the room. Physics and detection keep running. */
export class DateActivity {
  private elapsed = 0;
  private successes = 0;
  private misses = 0;
  private lastBeat = -1;
  private volume = 0.5;
  private stable = 0;
  private cueAt = 0;
  private readonly start;
  private readonly panel: Phaser.GameObjects.Container;
  private readonly progress: Phaser.GameObjects.Graphics;
  private readonly status: Phaser.GameObjects.Text;
  private readonly knots = [{ x: 492, y: 556 }, { x: 560, y: 512 }, { x: 647, y: 545 }, { x: 735, y: 510 }, { x: 795, y: 555 }];
  private readonly trace: (p: Phaser.Input.Pointer) => void;
  private readonly key: (e: KeyboardEvent) => void;
  private readonly padPress: (_pad: Phaser.Input.Gamepad.Gamepad, button: Phaser.Input.Gamepad.Button) => void;
  private done = false;

  constructor(private scene: Phaser.Scene, private tay: Tay, readonly data: DateData,
    private finish: (success: boolean) => void, private noise: () => void) {
    this.start = { x: tay.x, y: tay.y };
    this.panel = scene.add.container().setDepth(39);
    this.panel.add(scene.add.rectangle(640, 538, 420, 196, 0x19162b, 0.97).setStrokeStyle(2, colors.magenta));
    const title = scene.add.text(640, 457, data.title, { fontFamily: fonts.display, fontSize: '20px', color: '#ffd98d' }).setOrigin(0.5);
    const tip = scene.add.text(640, 487, data.instructions, {
      fontFamily: fonts.family, fontSize: '16px', color: '#f1e2fa', align: 'center', wordWrap: { width: 390 },
    }).setOrigin(0.5);
    this.status = scene.add.text(640, 603, '', { fontFamily: fonts.family, fontSize: '19px', color: '#fff2dd' }).setOrigin(0.5);
    this.progress = scene.add.graphics();
    this.panel.add([title, tip, this.progress, this.status]);
    if (data.mode === 'beat' || data.mode === 'sequence') {
      data.beats?.forEach((label, i, all) => {
        this.panel.add(sceneButton(scene, all.length === 1 ? 640 : 540 + i * 200, 559, 188, label, () => this.pick(i)).group);
      });
    }
    if (data.mode === 'volume') {
      const slider = scene.add.rectangle(640, 554, 290, 48, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      const adjust = (p: Phaser.Input.Pointer) => { this.volume = Math.max(0, Math.min(1, (p.x - 495) / 290)); };
      slider.on('pointerdown', adjust).on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) adjust(p); });
      mobileSlider(scene, slider, data.slider ?? 'Volume', () => this.volume, (value) => { this.volume = value; });
      this.panel.add(slider);
    }
    this.panel.add(sceneButton(scene, 850, 652, 150, 'Leave activity', () => this.end(false)).group);
    this.trace = (p) => {
      if (data.mode === 'trace' && p.isDown && this.knots[this.successes] && dist(p, this.knots[this.successes]) < 33) this.successes++;
    };
    this.key = (e) => {
      if (e.repeat) return;
      if (e.code === 'Digit1' || e.code === 'Space') this.pick(0);
      if (e.code === 'Digit2') this.pick(1);
      if (data.mode === 'trace' && e.code === 'Space') this.successes++;
      if (data.mode === 'volume' && (e.code === 'Minus' || e.code === 'Equal')) this.volume = Math.max(0, Math.min(1, this.volume + (e.code === 'Minus' ? -0.12 : 0.12)));
    };
    scene.input.on('pointerdown', this.trace).on('pointermove', this.trace);
    scene.input.keyboard?.on('keydown', this.key);
    this.padPress = (_pad, button) => {
      if (button.index === 0) this.pick(0);
      if (button.index === 2) this.pick(1);
      if (button.index === 1) this.end(false);
      if (data.mode === 'trace' && button.index === 0) this.successes++;
      if (data.mode === 'volume' && (button.index === 14 || button.index === 15)) {
        this.volume = Math.max(0, Math.min(1, this.volume + (button.index === 14 ? -0.12 : 0.12)));
      }
    };
    scene.input.gamepad?.on('down', this.padPress);
  }

  get label() { return this.data.mode === 'trace' ? '' : this.status.text; }
  private get target() { return dateTarget(this.successes + this.misses, this.data.pattern); }

  private miss() {
    this.misses++;
    this.noise();
  }

  private pick(index: number) {
    const { mode, period = 1100 } = this.data;
    if (this.done || (mode !== 'beat' && mode !== 'sequence')) return;
    const beat = Math.floor(this.elapsed / period);
    if (mode === 'beat' && this.lastBeat === beat) return;
    this.lastBeat = beat;
    this.cueAt = this.elapsed;
    if (mode === 'beat' ? dateBeatHit(this.elapsed % period / period) : index === this.target) this.successes++;
    else this.miss();
  }

  update(delta: number) {
    this.elapsed += delta;
    if (dist(this.tay, this.start) > 140) { this.end(false); return; }
    const { mode, period = 1100, goal = 4, cueDeadline } = this.data;
    if (cueDeadline && this.elapsed - this.cueAt >= cueDeadline) {
      this.cueAt = this.elapsed;
      this.miss();
    }
    const g = this.progress.clear();
    const bar = (y: number, left: number, right: number, cursor: number) => {
      g.fillStyle(0x4d4166).fillRoundedRect(495, y - 5, 290, 10, 5);
      g.fillStyle(colors.gold).fillRect(495 + left * 290, y - 5, (right - left) * 290, 10);
      g.fillStyle(0xeef4ff).fillCircle(495 + cursor * 290, y, 8);
    };
    let text = `${this.successes} / ${goal}   ·   ${Math.max(0, Math.ceil((14000 - this.elapsed) / 1000))}s`;
    if (mode === 'beat') bar(525, 0.58, 0.9, this.elapsed % period / period);
    if (mode === 'sequence') text = `${text}  ·  Next: ${this.data.beats?.[this.target]} [${this.target + 1}]`;
    if (cueDeadline) bar(525, 0, 1, Math.min(1, (this.elapsed - this.cueAt) / cueDeadline));
    if (mode === 'trace') {
      g.lineStyle(3, 0xa17aad).strokePoints(this.knots);
      this.knots.forEach((point, i) => g.fillStyle(i === this.successes ? colors.gold : 0xa17aad).fillCircle(point.x, point.y, 12));
    }
    if (mode === 'volume') {
      const target = volumeTarget(this.elapsed);
      bar(554, target - 0.13, target + 0.13, this.volume);
      if (Math.abs(this.volume - target) < 0.13) this.stable += delta;
      else if (this.elapsed % 1800 < delta && this.volume > target + 0.2) this.noise();
      this.successes = Math.floor(this.stable / 850);
    }
    if (mode === 'still') {
      if (dist(this.tay, this.start) > 12) { this.end(false); return; }
      this.successes = Math.floor(this.elapsed / 1000);
      bar(551, 0.95, 1, Math.min(1, this.elapsed / 4000));
    }
    if (this.status.text !== text) this.status.setText(text);
    if (this.successes >= goal || this.misses >= 3 || this.elapsed >= 14_000) this.end(this.successes >= goal);
  }

  end(success: boolean) {
    if (this.done) return;
    this.destroy();
    this.finish(success);
  }

  destroy() {
    if (this.done) return;
    this.done = true;
    this.panel.destroy();
    this.scene.input.off('pointerdown', this.trace).off('pointermove', this.trace);
    this.scene.input.keyboard?.off('keydown', this.key);
    this.scene.input.gamepad?.off('down', this.padPress);
  }
}
