import Phaser from 'phaser';
import type { SpotData } from '../data/types';
import { colors } from '../ui/theme';
import { icon } from '../ui/icons';
import { glass } from '../ui/menuArt';

export class HidingSpot {
  uses = 0;
  occupied = false;
  private readonly badge: Phaser.GameObjects.Container;
  private nearby = false;
  readonly marker: Phaser.GameObjects.Arc;

  constructor(private scene: Phaser.Scene, readonly data: SpotData) {
    this.marker = scene.add.circle(data.x, data.y, 16, colors.magenta, 0.15)
      .setStrokeStyle(1, colors.magenta, 0.37).setDepth(6.2);
    const glyph = icon(scene, data.type, 0, 0, 0xffc7e5, 18);
    const plate = glass(scene, 0, 0, 29, 27, colors.magenta, 8, true);
    const frame = glass(scene, 0, 23, 70, 18, colors.gold, 8);
    const rating = Array.from({ length: 5 }, (_, i) => icon(scene, 'star', (i - 2) * 12, 23, i < data.security ? colors.gold : 0x66527c, 11));
    this.badge = scene.add.container(data.x, data.y - 35, [frame, ...rating]).setDepth(18).setVisible(false);
    scene.add.container(data.x, data.y, [plate, glyph]).setDepth(6.1).setAlpha(0.88);
  }

  showRating(nearby: boolean) {
    if (nearby === this.nearby) return;
    this.nearby = nearby;
    this.scene.tweens.killTweensOf(this.badge);
    this.badge.setVisible(nearby);
    if (nearby) this.scene.tweens.add({ targets: this.badge.setScale(0.72), scale: 1, duration: 210, ease: 'Back.Out' });
  }

  get overused() { return this.uses >= this.data.maxUses; }

  /** Brief flash when the husband checks this spot. */
  flashSearched(scene: Phaser.Scene) {
    this.marker.setStrokeStyle(3, colors.red, 1);
    scene.time.delayedCall(500, () => this.marker.setStrokeStyle(1, colors.magenta, 0.37));
  }
}

export const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);
