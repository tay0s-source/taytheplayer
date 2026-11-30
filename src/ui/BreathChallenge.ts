import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { breathPhase, breathWindow } from '../systems/breath';
import { colors, fonts, hex } from './theme';
import { settings, useTouch } from '../systems/settings';

export class BreathChallenge {
  private panel: Phaser.GameObjects.Container;
  private title: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Graphics;
  private keys: Phaser.Input.Keyboard.Key;
  private window = breathWindow(3, 5);
  private elapsed = 0;
  private holdAt: number | null = null;
  private nextBeat = 0;
  private finish?: (success: boolean) => void;
  private pressed: number | null = null;
  private readonly touch: HTMLButtonElement;

  constructor(private scene: Phaser.Scene) {
    const label = (y: number, text: string, size: number) => scene.add.text(0, y, text, {
      fontFamily: fonts.family, fontSize: `${size}px`, color: hex(colors.gold),
    }).setOrigin(0.5);
    this.title = label(-62, '', 26);
    this.bars = scene.add.graphics();
    this.panel = scene.add.container(scene.scale.width / 2, scene.scale.height / 2, [
      scene.add.rectangle(0, 0, 460, 185, colors.navy, 0.97).setStrokeStyle(2, colors.red)
        .setInteractive().on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.active) this.pressed = p.id; }),
      this.bars, this.title, label(-24, 'HEARTBEAT · SUSPICION', 14), label(34, 'AIR LEFT', 14),
    ]).setDepth(46).setVisible(false);
    this.keys = scene.input.keyboard!.addKey('SPACE');
    this.touch = document.createElement('button');
    this.touch.type = 'button';
    this.touch.className = 'breath-touch';
    this.touch.hidden = true;
    document.querySelector('#game')!.append(this.touch);
    this.touch.addEventListener('pointerdown', (event) => {
      this.touch.setPointerCapture(event.pointerId);
      this.pressed = -1;
    });
    this.touch.addEventListener('lostpointercapture', () => { this.pressed = null; });
    const hide = () => { this.touch.hidden = true; this.pressed = null; };
    scene.events.on(Phaser.Scenes.Events.PAUSE, hide);
    const release = (p: Phaser.Input.Pointer) => { if (p.id === this.pressed) this.pressed = null; };
    scene.input.on('pointerup', release).on('pointerupoutside', release);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touch.remove();
      scene.events.off(Phaser.Scenes.Events.PAUSE, hide);
      scene.input.off('pointerup', release).off('pointerupoutside', release);
    });
  }

  get active() { return !!this.finish; }

  cancel() {
    this.finish = undefined;
    this.panel.setVisible(false);
    this.touch.hidden = true;
    this.pressed = null;
  }

  start(security: number, stealth: number, finish: (success: boolean) => void, scale = 1) {
    this.window = breathWindow(security, stealth, scale);
    this.elapsed = this.nextBeat = 0;
    this.holdAt = null;
    this.pressed = null;
    this.finish = finish;
    this.panel.setVisible(true);
    this.update(0);
  }

  update(delta: number) {
    if (!this.finish) return;
    this.elapsed += delta;
    const holding = this.pressed !== null || this.keys.isDown || !!this.scene.input.gamepad?.pad1?.A;
    if (holding && this.holdAt === null && this.elapsed < this.window.readyMs) this.holdAt = this.elapsed;
    const held = this.holdAt === null ? null : this.elapsed - this.holdAt;
    const phase = breathPhase(this.window, this.elapsed, held, holding);
    if (phase === 'found' || phase === 'success') {
      const finish = this.finish;
      this.cancel();
      finish(phase === 'success');
      return;
    }
    const suspicion = Math.max(0, 1 - (held ?? 0) / this.window.suspicionMs);
    const air = 1 - (held ?? 0) / this.window.lungMs;
    if (this.elapsed >= this.nextBeat) {
      this.nextBeat = this.elapsed + 430 + 290 * (1 - suspicion);
      sfx.play('beat');
    }
    this.title.setText(phase === 'release' ? 'BREATHE! Release now' : 'Touch and hold / SPACE / A');
    this.touch.hidden = !useTouch(this.scene.game.device.input.touch);
    const instruction = phase === 'release' ? 'Release now' : 'Hold your breath';
    if (this.touch.textContent !== instruction) this.touch.textContent = instruction;
    this.bars.clear()
      .fillStyle(0x352849).fillRect(-175, -5, 350, 14).fillRect(-175, 52, 350, 14)
      .fillStyle(colors.red, settings.reducedMotion ? 0.9 : 0.65 + 0.35 * Math.cos(this.elapsed / 54)).fillRect(-175, -5, 350 * suspicion, 14)
      .fillStyle(colors.green).fillRect(-175, 52, 350 * air, 14);
  }
}
