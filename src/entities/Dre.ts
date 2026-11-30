import Phaser from 'phaser';
import type { Vec } from '../systems/detection';
import { BASE_SPEED, normalize } from '../systems/movement';
import { animateCharacter, firstFrame, makeDreArt } from '../ui/characterArt';
import { colors, fonts, hex } from '../ui/theme';

export class Dre extends Phaser.Physics.Arcade.Sprite {
  private readonly keys;
  private readonly nameTag: Phaser.GameObjects.Text;
  private facing = -Math.PI / 2;
  private spotted = 0;
  bailed = false;

  constructor(scene: Phaser.Scene, at: Vec) {
    super(scene, at.x, at.y, makeDreArt(scene), firstFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    (this.body as Phaser.Physics.Arcade.Body).setCircle(16, 12, 12);
    this.setDepth(7).setCollideWorldBounds(true);
    this.keys = scene.input.keyboard!.addKeys('I,J,K,L') as Record<string, Phaser.Input.Keyboard.Key>;
    this.nameTag = scene.add.text(at.x, at.y - 29, 'DRE', {
      fontFamily: fonts.family, fontSize: '15px', color: hex(colors.green), stroke: '#15122a', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(8);
  }

  update() {
    if (this.bailed) return;
    const { I, J, K, L } = this.keys;
    const stick = this.scene.input.gamepad?.pad2?.leftStick;
    const x = Number(L.isDown) - Number(J.isDown);
    const y = Number(K.isDown) - Number(I.isDown);
    const [dx, dy] = x || y ? normalize(x, y) : normalize(stick?.x ?? 0, stick?.y ?? 0);
    this.move(dx, dy);
  }

  move(dx: number, dy: number) {
    this.setVelocity(dx * BASE_SPEED.walk, dy * BASE_SPEED.walk);
    if (dx || dy) this.facing = Math.atan2(dy, dx);
    animateCharacter(this, dx || dy ? 'walk' : 'idle', this.facing);
    this.nameTag.setPosition(this.x, this.y - 29);
  }

  watch(seen: boolean, delta: number) {
    this.spotted = Math.max(0, this.spotted + (seen ? delta : -delta * 1.5));
    return this.spotted >= 800;
  }

  bail() {
    this.bailed = true;
    (this.body as Phaser.Physics.Arcade.Body).stop();
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    this.setVisible(false);
    this.nameTag.setVisible(false);
  }
}
