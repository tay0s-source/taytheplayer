import Phaser from 'phaser';
import { MoveMode, moveSpeed, normalize } from '../systems/movement';

import { animateCharacter, firstFrame, makeTayArt } from '../ui/characterArt';
import { PlayerKeys } from '../ui/playerKeys';
import type { TouchControls } from '../ui/TouchControls';
import type { TayLook } from '../systems/look';
import { settings } from '../systems/settings';
import { dist, type Vec } from '../systems/detection';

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
  private keys: PlayerKeys;
  touch?: TouchControls;
  travel: Vec[] = [];
  forceRun = false;
  autoSneak = false;

  constructor(scene: Phaser.Scene, x: number, y: number, fitId = 'classic', accessory = '', look?: TayLook) {
    super(scene, x, y, makeTayTexture(scene, fitId, accessory, 48, look), firstFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(16, 8, 8);
    this.setCollideWorldBounds(true);

    this.keys = new PlayerKeys(scene.input.keyboard!);
    this.keys.refresh();
  }

  update() {
    if (this.locked || this.hidden) {
      this.setVelocity(0, 0);
      this.moving = false;
      animateCharacter(this, 'idle', this.facing);
      return;
    }
    const pad = this.scene.input.gamepad?.pad1;
    this.keys.refresh();
    let x = Number(!!this.keys.down('right')) - Number(!!this.keys.down('left'));
    let y = Number(!!this.keys.down('down')) - Number(!!this.keys.down('up'));
    if (pad && x === 0 && y === 0) { x = pad.leftStick.x; y = pad.leftStick.y; }
    const touch = this.touch?.visible ? this.touch : undefined;
    if (touch && x === 0 && y === 0) { x = touch.stick.x; y = touch.stick.y; }
    if (x !== 0 || y !== 0) this.travel = [];
    while (this.travel.length && dist(this, this.travel[0]) < 10) this.travel.shift();
    if (this.travel.length) {
      x = this.travel[0].x - this.x;
      y = this.travel[0].y - this.y;
    }

    const run = this.keys.down('run') || !!pad?.R2 || !!pad?.B || touch?.run;
    const sneak = this.keys.down('sneak') || !!pad?.L2 || !!pad?.X || touch?.sneak;
    this.mode = this.forceRun ? 'run' : sneak || this.autoSneak ? 'sneak' : run ? 'run' : 'walk';

    const [nx, ny] = normalize(x, y);
    const v = moveSpeed(this.mode, this.speedStat);
    this.setVelocity(nx * v, ny * v);
    this.moving = nx !== 0 || ny !== 0;

    if (this.moving) {
      this.facing = Math.atan2(ny, nx);
      // Arcade bodies inherit the sprite scale. Preserve the original stance bounds.
      const bob = this.mode === 'run' ? 0.12 : this.mode === 'sneak' ? 0.03 : 0.07;
      const rate = this.mode === 'run' ? 0.025 : 0.015;
      this.setScale(1 + (settings.reducedMotion ? 0 : Math.sin(this.scene.time.now * rate) * bob), this.mode === 'sneak' ? 0.9 : 1);
    } else {
      this.setScale(1 + (settings.reducedMotion ? 0 : Math.sin(this.scene.time.now * 0.003) * 0.02));
    }
    animateCharacter(this, this.moving ? this.mode : 'idle', this.facing);
  }
}
