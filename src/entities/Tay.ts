import Phaser from 'phaser';
import { MoveMode, moveSpeed, normalize } from '../systems/movement';

import { animateCharacter, firstFrame, makeTayArt } from '../ui/characterArt';

export const makeTayTexture = makeTayArt;

export class Tay extends Phaser.Physics.Arcade.Sprite {
  mode: MoveMode = 'walk';
  moving = false;
  facing = -Math.PI / 2;
  speedStat = 5;
  stealthStat = 5;
  /** Inside a hiding spot: invisible to sight, cannot move. */
  hidden = false;
  cuddling = false;
  /** Busy (entering/exiting a spot, caught): ignores input. */
  locked = false;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor(scene: Phaser.Scene, x: number, y: number, fitId = 'classic', accessory = '') {
    super(scene, x, y, makeTayTexture(scene, fitId, accessory), firstFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(16, 8, 8);
    this.setCollideWorldBounds(true);

    const kb = scene.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys('W,A,S,D,C,CTRL') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  update() {
    if (this.locked || this.hidden) {
      this.setVelocity(0, 0);
      this.moving = false;
      animateCharacter(this, 'idle', this.facing);
      return;
    }
    const pad = this.scene.input.gamepad?.pad1;
    let x = 0, y = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) x -= 1;
    if (this.cursors.right.isDown || this.keys.D.isDown) x += 1;
    if (this.cursors.up.isDown || this.keys.W.isDown) y -= 1;
    if (this.cursors.down.isDown || this.keys.S.isDown) y += 1;
    if (pad && x === 0 && y === 0) { x = pad.leftStick.x; y = pad.leftStick.y; }

    const run = this.cursors.shift.isDown || !!pad?.R2 || !!pad?.B;
    const sneak = this.keys.C.isDown || this.keys.CTRL.isDown || !!pad?.L2 || !!pad?.X;
    this.mode = sneak ? 'sneak' : run ? 'run' : 'walk';

    const [nx, ny] = normalize(x, y);
    const v = moveSpeed(this.mode, this.speedStat);
    this.setVelocity(nx * v, ny * v);
    this.moving = nx !== 0 || ny !== 0;

    if (this.moving) {
      this.facing = Math.atan2(ny, nx);
      // Arcade bodies inherit the sprite scale. Preserve the original stance bounds.
      const bob = this.mode === 'run' ? 0.12 : this.mode === 'sneak' ? 0.03 : 0.07;
      const rate = this.mode === 'run' ? 0.025 : 0.015;
      this.setScale(1 + Math.sin(this.scene.time.now * rate) * bob, this.mode === 'sneak' ? 0.9 : 1);
    } else {
      this.setScale(1 + Math.sin(this.scene.time.now * 0.003) * 0.02);
    }
    animateCharacter(this, this.moving ? this.mode : 'idle', this.facing);
  }
}
