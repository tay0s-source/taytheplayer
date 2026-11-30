import type Phaser from 'phaser';
import type { Rect, Vec } from '../systems/detection';

export class CuddlePose {
  private readonly blanket: Phaser.GameObjects.Graphics;
  private readonly arm: Phaser.GameObjects.Graphics;
  private pose: 'spoon' | 'face' = 'spoon';
  private turn = 0;
  private laugh = -2000;

  constructor(scene: Phaser.Scene, private bed: Rect, private center: Vec,
    private tay: Phaser.GameObjects.Sprite, private woman: Phaser.GameObjects.Sprite) {
    this.arm = scene.add.graphics().setDepth(7.9);
    this.blanket = scene.add.graphics().setDepth(8);
  }

  choose(pose: 'spoon' | 'face', elapsed: number) {
    this.pose = pose;
    this.laugh = elapsed;
  }

  frame(elapsed: number, kiss: number | null, reduce: boolean, lampReach: boolean, giggle: boolean) {
    this.turn += ((this.pose === 'face' ? 1 : 0) - this.turn) * (reduce ? 1 : 0.12);
    const { x, y } = this.center;
    const breath = reduce ? 0 : Math.sin(elapsed / 470);
    const laugh = reduce ? 0 : Math.sin(elapsed / 37) * (giggle ? 1.5 : 2.3 * Math.max(0, 1 - (elapsed - this.laugh) / 600));
    const nuzzle = reduce ? 0 : Math.max(0, Math.sin(elapsed / 900) - 0.75) * 12;
    const lean = (start: number, duration: number) => kiss === null ? 0
      : Math.sin(Math.PI * Math.max(0, Math.min(1, (kiss - start) / duration)));
    const cheek = lean(0, 440);
    const forehead = lean(690, 520);
    const turn = this.turn;
    this.tay.setPosition(x - 16 - turn * 7 + nuzzle + cheek * 12 + forehead * 10,
      y - 22 + laugh + turn * 7 - forehead * 5)
      .setAngle(12 + 16 * turn + cheek * 11 + forehead * 8).setScale(1 + breath * 0.014);
    this.woman.setPosition(x + 12 + turn * 8 - cheek * 2, y - 8 + laugh - turn * 6)
      .setAngle(8 - 36 * turn - cheek * 5).setScale(1 + breath * 0.012);
    this.arm.clear().lineStyle(7, 0x503a72, 1)
      .lineBetween(this.tay.x + 4, this.tay.y + 11, this.woman.x - 8, this.woman.y - 4)
      .fillStyle(0xc68f6d).fillEllipse(this.woman.x - 6, this.woman.y - 4, 8, 5);
    if (lampReach) {
      const reach = 13 + Math.sin((kiss ?? 0) / 560 * Math.PI) * 18;
      this.arm.lineStyle(6, 0xc68f6d).lineBetween(this.woman.x + 7, this.woman.y - 3, this.woman.x + reach, this.woman.y - 16)
        .fillCircle(this.woman.x + reach, this.woman.y - 16, 4);
    }
    const left = x - this.bed.w * 0.41;
    const right = x + this.bed.w * 0.41;
    const top = y - 8 - breath * 1.3 + turn * 2;
    const bottom = y + this.bed.h * 0.42;
    this.blanket.clear().fillStyle(0x39264d, 0.62).fillRoundedRect(left - 3, top + 3, right - left + 6, bottom - top, 12)
      .fillStyle(0x834d7c).fillRoundedRect(left, top, right - left, bottom - top, 12)
      .fillStyle(0xb973a0).fillRoundedRect(left, top, right - left, 12, 5)
      .lineStyle(2, 0xc881ad, 0.42);
    for (let i = 1; i <= 4; i++) {
      const row = top + 15 + (bottom - top - 15) * i / 5;
      this.blanket.lineBetween(left + 8, row, right - 8, row);
    }
  }

  clear() {
    this.arm.clear();
    this.blanket.clear();
    this.tay.setScale(1);
    this.woman.setScale(1);
    this.turn = 0;
  }
}
