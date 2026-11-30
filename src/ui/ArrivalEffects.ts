import Phaser from 'phaser';
import type { ArrivalCue } from '../systems/arrival';
import { sfx } from '../systems/audio';
import type { Vec } from '../systems/detection';
import { settings } from '../systems/settings';
import { softLight } from './lighting';
import { colors } from './theme';

export class ArrivalEffects {
  private bag?: Phaser.GameObjects.Graphics;

  constructor(private scene: Phaser.Scene, private entry: Vec, private windows: Vec[],
    private room: { width: number; height: number },
    private message: (text: string, color: number, hold: number) => void,
    private ripple: (point: Vec, radius: number) => void) {}

  cue(cue: ArrivalCue, phoneUnlocked: boolean) {
    if (cue.kind !== 'text' || phoneUnlocked) sfx.approach(cue.kind);
    this.message(cue.text, colors.gold, 2800);
    if (cue.kind === 'headlights' || cue.kind === 'carMusic') this.headlights();
    if (cue.kind === 'hallway' || cue.kind === 'keys' || cue.kind === 'creak') {
      const edge = [
        { x: 18, y: this.entry.y }, { x: this.room.width - 18, y: this.entry.y },
        { x: this.entry.x, y: 18 }, { x: this.entry.x, y: this.room.height - 18 },
      ].sort((a, b) => Phaser.Math.Distance.BetweenPoints(a, this.entry) - Phaser.Math.Distance.BetweenPoints(b, this.entry))[0];
      this.ripple(edge, cue.kind === 'hallway' ? 150 : 105);
    }
  }

  dropBag(point: Vec) {
    if (this.bag) return;
    this.bag = this.scene.add.graphics().setPosition(point.x + 26, point.y + 12).setDepth(4.8);
    this.bag.fillStyle(0x171223, 0.62).fillEllipse(0, 9, 27, 10)
      .fillStyle(0x3e2e5c).fillRoundedRect(-12, -7, 24, 15, 4)
      .lineStyle(2, 0x876783).strokeRoundedRect(-4, -11, 8, 5, 2)
      .lineBetween(-7, 0, 7, 0);
  }

  stall(woman: string, husband: string, request: string, reply: string, seconds: number) {
    sfx.play('buzz');
    this.message(`${woman}: “${request}” (+${seconds}s)`, colors.teal, 2900);
    this.scene.time.delayedCall(3100, () => {
      sfx.play('buzz');
      this.message(`${husband}: “${reply}”`, colors.teal, 2700);
    });
  }

  private headlights() {
    for (const window of this.windows) {
      const lamp = this.scene.add.image(window.x - (settings.reducedMotion ? 0 : 132), window.y + 46, softLight(this.scene, 0xffe3a6))
        .setDisplaySize(390, 280).setAlpha(0.03).setDepth(5.3).setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({ targets: lamp, alpha: settings.reducedMotion ? 0.22 : 0.7,
        duration: 750, yoyo: true, onComplete: () => lamp.destroy() });
      if (!settings.reducedMotion) this.scene.tweens.add({ targets: lamp, x: window.x + 132, duration: 1500, ease: 'Sine.InOut' });
    }
  }
}
