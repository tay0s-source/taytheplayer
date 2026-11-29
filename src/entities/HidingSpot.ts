import Phaser from 'phaser';
import type { SpotData } from '../data/types';
import { colors } from '../ui/theme';

export class HidingSpot {
  uses = 0;
  occupied = false;
  readonly marker: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, readonly data: SpotData) {
    this.marker = scene.add.circle(data.x, data.y, 14, colors.magenta, 0.15)
      .setStrokeStyle(2, colors.magenta, 0.8).setDepth(6);
    scene.tweens.add({ targets: this.marker, scale: 1.25, alpha: 0.5, yoyo: true, repeat: -1, duration: 900 });
  }

  get overused() { return this.uses >= this.data.maxUses; }

  /** Brief flash when the husband checks this spot. */
  flashSearched(scene: Phaser.Scene) {
    this.marker.setStrokeStyle(3, colors.red, 1);
    scene.time.delayedCall(500, () => this.marker.setStrokeStyle(2, colors.magenta, 0.8));
  }
}

export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);
