import Phaser from 'phaser';
import { danceCharm, GOOD_MS, gradeBeat, type Grade } from '../systems/rhythm';
import { sfx } from '../systems/audio';
import { colors, fonts, hex } from '../ui/theme';
import { glass } from '../ui/menuArt';
import { mobileControl, mobilePanel } from '../ui/mobileMenus';

export interface DanceInit {
  maxCharm: number;
  onStomp(): void;
  onEnd(charm: number, perfect: boolean): void;
}

const LANES = ['←', '↓', '↑', '→'];
const PATTERN = [0, 2, 1, 3, 2, 0, 3, 1, 0, 1, 2, 3];
const HIT_Y = 525;

export class DanceScene extends Phaser.Scene {
  private elapsed = 0;
  private index = 0;
  private combo = 0;
  private sounded = 0;
  private grades: Grade[] = [];
  private notes: Phaser.GameObjects.Text[] = [];
  private feedback!: Phaser.GameObjects.Text;
  private done = false;
  private data_?: DanceInit;

  constructor() { super('Dance'); }

  create(data?: DanceInit) {
    this.data_ = data;
    this.elapsed = this.index = this.combo = this.sounded = 0;
    this.done = false;
    this.grades = [];
    const x = this.scale.width / 2;
    glass(this, x, 380, 420, 401, colors.magenta, 18, true).setAlpha(0.95);
    LANES.forEach((arrow, i) => {
      const lane = this.add.rectangle(this.laneX(i), 402, 61, 262, i % 2 ? 0x2a1742 : 0x211b3e, 0.87)
        .setStrokeStyle(1, 0x685692, 0.72).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.hit(i));
      mobileControl(this, lane, () => arrow, () => this.hit(i), true);
      glass(this, this.laneX(i), HIT_Y, 56, 42, colors.magenta, 11);
    });
    this.add.text(x, 206, 'SLOW DANCE', { fontFamily: fonts.display, fontSize: '22px', color: '#ffe1ed' }).setOrigin(0.5);
    LANES.forEach((arrow, i) => this.label(this.laneX(i), HIT_Y, arrow, 30).setAlpha(0.38));
    this.add.rectangle(x, HIT_Y + 19, 320, 2, colors.gold);
    this.label(x, 551, 'Match the arrows at the line', 15).setColor('#dac6ed');
    this.feedback = this.label(x, 242, 'Combo 0', 20);
    mobilePanel(this, () => '', 'bottom');
    this.notes = PATTERN.map((lane) => this.label(this.laneX(lane), 270, LANES[lane], 30).setVisible(false));
    ['LEFT', 'DOWN', 'UP', 'RIGHT'].forEach((key, lane) => {
      this.input.keyboard!.on(`keydown-${key}`, (event: KeyboardEvent) => { if (!event.repeat) this.hit(lane); });
    });
    this.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
      const lane = [14, 13, 12, 15].indexOf(button.index);
      if (lane >= 0) this.hit(lane);
    });
  }

  private label(x: number, y: number, text: string, size: number) {
    return this.add.text(x, y, text, { fontFamily: fonts.family, fontSize: `${size}px`, color: hex(colors.gold) }).setOrigin(0.5);
  }

  private laneX(lane: number) { return this.scale.width / 2 + (lane - 1.5) * 74; }
  private beat(i: number) { return 1100 + i * 580; }

  private hit(lane: number) {
    if (this.done || this.index >= PATTERN.length) return;
    const offset = this.elapsed - this.beat(this.index);
    if (Math.abs(offset) > GOOD_MS) return;
    this.score(lane === PATTERN[this.index] ? gradeBeat(offset) : 'Miss');
  }

  private score(grade: Grade) {
    const lane = PATTERN[this.index];
    this.notes[this.index++].setVisible(false);
    this.grades.push(grade);
    this.combo = grade === 'Miss' ? 0 : this.combo + 1;
    this.feedback.setColor(hex(grade === 'Miss' ? colors.red : grade === 'Perfect' ? colors.magenta : colors.gold));
    this.feedback.setText(`${grade}   ·   Combo ${this.combo}`);
    if (grade === 'Miss') {
      this.data_?.onStomp();
      sfx.play('oops');
    }
    if (grade === 'Perfect') {
      sfx.play('select');
      const heart = this.label(this.laneX(lane), HIT_Y - 20, '♥', 36).setColor(hex(colors.magenta));
      this.tweens.add({ targets: heart, y: heart.y - 90, alpha: 0, duration: 520, onComplete: () => heart.destroy() });
    }
  }

  update(_time: number, delta: number) {
    if (this.done) return;
    this.elapsed += delta;
    while (this.sounded < PATTERN.length && this.elapsed >= this.beat(this.sounded)) {
      this.sounded++;
      sfx.play('beat');
    }
    while (this.index < PATTERN.length && this.elapsed > this.beat(this.index) + GOOD_MS) this.score('Miss');
    for (let i = this.index; i < this.notes.length; i++) {
      const y = HIT_Y + (this.elapsed - this.beat(i)) * 0.255;
      this.notes[i].setVisible(y >= 270).setY(y);
    }
    if (this.elapsed > this.beat(PATTERN.length - 1) + 680) {
      this.done = true;
      this.data_?.onEnd(danceCharm(this.grades, this.data_.maxCharm), this.grades.every((grade) => grade === 'Perfect'));
      this.scene.stop();
    }
  }
}
