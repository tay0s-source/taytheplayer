import Phaser from 'phaser';
import { keyLabel, settings, useTouch } from '../systems/settings';
import { colors, fonts } from './theme';

export class TouchControls {
  readonly stick = new Phaser.Math.Vector2();
  run = false;
  sneak = false;
  visible = false;
  private pointer: number | null = null;
  private readonly root: Phaser.GameObjects.Container;
  private readonly refreshLabels: () => void;
  private readonly release: () => void;

  constructor(scene: Phaser.Scene, actions: { use(): void; throw(): void; phone(): void; pause(): void }) {
    const { width, height } = scene.scale;
    const x = 126, y = height - 160, radius = 68;
    const base = scene.add.circle(x, y, radius, colors.navy, 0.7).setStrokeStyle(2, colors.lavender, 0.7);
    const knob = scene.add.circle(x, y, 29, colors.deepPurple, 0.96).setStrokeStyle(2, colors.gold, 0.85);
    const hit = scene.add.zone(x, y, 188, 188).setInteractive();
    const nodes: Phaser.GameObjects.GameObject[] = [base, knob, hit];
    const move = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pointer) return;
      this.stick.set((p.x - x) / radius, (p.y - y) / radius).limit(1);
      knob.setPosition(x + this.stick.x * 43, y + this.stick.y * 43);
    };
    const release = this.release = () => {
      this.pointer = null;
      this.stick.reset();
      knob.setPosition(x, y);
    };
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.visible || this.pointer !== null) return;
      this.pointer = p.id;
      move(p);
    });
    scene.input.on('pointermove', move);
    const releasePointer = (p: Phaser.Input.Pointer) => { if (p.id === this.pointer) release(); };
    scene.input.on('pointerup', releasePointer).on('pointerupoutside', releasePointer).on('gameout', release);
    scene.events.on(Phaser.Scenes.Events.PAUSE, release);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.PAUSE, release);
      scene.input.off('pointermove', move).off('pointerup', releasePointer).off('pointerupoutside', releasePointer).off('gameout', release);
    });
    const button = (bx: number, by: number, label: string, action: () => void) => {
      const plate = scene.add.rectangle(bx, by, 104, 73, colors.navy, 0.86).setStrokeStyle(2, colors.lavender, 0.8)
        .setInteractive({ useHandCursor: true });
      const text = scene.add.text(bx, by, label, {
        fontFamily: fonts.family, fontSize: '19px', color: '#fff1dc', align: 'center',
      }).setOrigin(0.5);
      nodes.push(plate, text);
      plate.on('pointerdown', () => { if (this.visible) action(); });
      return { plate, text };
    };
    const use = button(width - 72, height - 120, '', actions.use);
    const throwButton = button(width - 186, height - 120, '', actions.throw);
    const phone = button(width - 300, height - 120, '', actions.phone);
    const run = button(width - 72, height - 204, 'Run', () => {
      this.run = !this.run;
      this.sneak = false;
      paint();
    });
    const sneak = button(width - 186, height - 204, 'Sneak', () => {
      this.sneak = !this.sneak;
      this.run = false;
      paint();
    });
    button(width - 300, height - 204, 'Pause', actions.pause);
    const paint = () => {
      run.plate.setFillStyle(this.run ? colors.deepPurple : colors.navy, 0.96);
      sneak.plate.setFillStyle(this.sneak ? colors.deepPurple : colors.navy, 0.96);
      run.text.setText(this.run ? 'Running' : 'Run');
      sneak.text.setText(this.sneak ? 'Sneaking' : 'Sneak');
    };
    let bindings = settings.bindings;
    const labels = () => {
      use.text.setText(`Use\n${keyLabel(bindings.use)}`);
      throwButton.text.setText(`Throw\n${keyLabel(bindings.throw)}`);
      phone.text.setText(`Phone\n${keyLabel(bindings.phone)}`);
    };
    this.refreshLabels = () => { if (bindings !== settings.bindings) { bindings = settings.bindings; labels(); } };
    labels();
    this.root = scene.add.container(0, 0, nodes).setDepth(39).setVisible(false);
  }

  update(detected: boolean, available: boolean) {
    this.refreshLabels();
    const visible = useTouch(detected) && available;
    if (this.visible === visible) return;
    this.visible = visible;
    this.root.setVisible(visible);
    if (!visible) this.release();
  }
}
