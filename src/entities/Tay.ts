import Phaser from 'phaser';
import { MoveMode, moveSpeed, normalize } from '../systems/movement';
import { getOutfit } from '../systems/outfits';

/** Generates the placeholder Tay texture for an outfit (top-down: shoulders + head). Returns its key. */
export function makeTayTexture(scene: Phaser.Scene, fitId = 'classic'): string {
  const key = `tay-${fitId}`;
  if (scene.textures.exists(key)) return key;
  const [jacket = '#2b2b3a', accent = '#7b2cff'] = getOutfit(fitId)?.colors ?? [];
  const c = (h: string) => Phaser.Display.Color.HexStringToColor(h).color;
  const g = scene.add.graphics();
  g.fillStyle(c(jacket)).fillEllipse(24, 26, 44, 26);   // shoulders / jacket
  g.fillStyle(c(accent)).fillRect(20, 14, 8, 24);       // shirt stripe / accent
  g.fillStyle(0x8d5a3b).fillCircle(24, 24, 11);         // head (brown skin)
  g.fillStyle(0x1a1010).fillCircle(24, 21, 9);          // hair
  g.generateTexture(key, 48, 48);
  g.destroy();
  return key;
}

export class Tay extends Phaser.Physics.Arcade.Sprite {
  mode: MoveMode = 'walk';
  moving = false;
  speedStat = 5;
  stealthStat = 5;
  /** Inside a hiding spot: invisible to sight, cannot move. */
  hidden = false;
  /** Busy (entering/exiting a spot, caught): ignores input. */
  locked = false;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor(scene: Phaser.Scene, x: number, y: number, fitId = 'classic') {
    super(scene, x, y, makeTayTexture(scene, fitId));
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
      this.rotation = Math.atan2(ny, nx) + Math.PI / 2;
      // Simple bob: faster when running, slight when sneaking.
      const bob = this.mode === 'run' ? 0.12 : this.mode === 'sneak' ? 0.03 : 0.07;
      const rate = this.mode === 'run' ? 0.025 : 0.015;
      this.setScale(1 + Math.sin(this.scene.time.now * rate) * bob, this.mode === 'sneak' ? 0.9 : 1);
    } else {
      this.setScale(1 + Math.sin(this.scene.time.now * 0.003) * 0.02); // idle breathe
    }
  }
}
