import type Phaser from 'phaser';
import type { Husband } from '../entities/Husband';
import { animateCharacter, firstFrame, makeHusbandArt } from '../ui/characterArt';
import { colors, fonts } from '../ui/theme';
import { dist, type Vec } from './detection';
import type { NavGrid } from './pathfinding';

export class Rival {
  readonly actor: Phaser.GameObjects.Sprite;
  private readonly label: Phaser.GameObjects.Text;
  private path: Vec[] = [];
  private nextTalk = 0;
  private started = false;
  private waitingForHusband = false;
  choice?: 'ally' | 'sabotage';

  constructor(scene: Phaser.Scene, private entrance: Vec, private woman: Vec, private nav: NavGrid,
    private follow: (actor: Vec, next: Vec) => void, private announce: (line: string) => void, private steal: () => void,
    private final: boolean) {
    this.actor = scene.add.sprite(entrance.x, entrance.y, makeHusbandArt(scene, 'dance'), firstFrame).setDepth(7).setVisible(false);
    this.label = scene.add.text(0, 0, 'Smooth Steve', {
      fontFamily: fonts.family, fontSize: '15px', color: '#ffe09b', stroke: '#261627', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(8).setVisible(false);
  }

  near(tay: Vec) { return this.actor.visible && !this.choice && dist(tay, this.actor) < 68; }

  choose(choice: NonNullable<Rival['choice']>, husband: Husband) {
    if (this.choice || !this.actor.visible) return;
    this.choice = choice;
    if (choice === 'sabotage' && husband.offMap) {
      this.waitingForHusband = true;
      animateCharacter(this.actor, 'idle');
      this.announce('Tip sent. Steve hasn’t checked the door.');
      return;
    }
    this.leave(husband);
  }

  private leave(husband: Husband) {
    this.path = this.nav.findPath(this.actor, this.entrance) ?? [];
    if (this.choice === 'sabotage') husband.distractTo(this.actor);
    this.announce(this.choice === 'ally'
      ? this.final ? 'Steve concedes the race for charm. The plant demands a recount.' : 'Steve agrees to be your wingman. His hair demands top billing.'
      : this.final ? 'Steve’s concession speech: “Please stop following me.”' : '“Is that Smooth Steve?” Steve suddenly remembers another appointment.');
  }

  update(time: number, delta: number, husband: Husband) {
    if (!this.started && time >= 33_000) {
      this.started = true;
      this.actor.setVisible(true);
      this.label.setVisible(true);
      const target = { x: this.woman.x + 38, y: this.woman.y + 34 };
      this.path = this.nav.findPath(this.entrance, target) ?? [];
      this.announce(this.final ? 'Smooth Steve wants one last debate. The podium is booked.' : 'Smooth Steve has arrived. His hair was here first.');
    }
    if (!this.actor.visible) return;
    if (this.waitingForHusband) {
      if (husband.offMap) return;
      this.waitingForHusband = false;
      this.leave(husband);
    }
    const step = this.path[0];
    if (step) {
      this.follow(this.actor, step);
      const d = dist(this.actor, step);
      const travel = delta * (this.choice === 'sabotage' ? 0.22 : 0.118);
      const f = Math.min(1, travel / Math.max(1, d));
      const angle = Math.atan2(step.y - this.actor.y, step.x - this.actor.x);
      this.actor.setPosition(this.actor.x + (step.x - this.actor.x) * f, this.actor.y + (step.y - this.actor.y) * f);
      animateCharacter(this.actor, this.choice === 'sabotage' ? 'run' : 'walk', angle);
      if (f === 1) this.path.shift();
      if (this.choice === 'sabotage' && time % 800 < delta) husband.distractTo(this.actor);
    } else if (this.choice) {
      this.actor.setVisible(false);
      this.label.setVisible(false);
      return;
    } else if (time >= this.nextTalk && dist(this.actor, this.woman) < 88) {
      this.nextTalk = time + 9500;
      this.steal();
      this.announce('Steve just used your best line. −8 charm');
    }
    this.label.setPosition(this.actor.x, this.actor.y - 30);
  }
}
