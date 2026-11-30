import Phaser from 'phaser';
import { useTouch } from '../systems/settings';
import { colors } from './theme';

interface TouchActions {
  use(): void;
  throw(): void;
  phone(): void;
  pause(): void;
  hub(): void;
  ask?: () => void;
  drop(): void;
  zoom(): void;
}

export class TouchControls {
  readonly stick = new Phaser.Math.Vector2();
  run = false;
  sneak = false;
  visible = false;
  private pointer: number | null = null;
  private readonly root: Phaser.GameObjects.Container;
  private readonly pad: HTMLElement;
  private readonly status: HTMLElement;
  private readonly indicators: HTMLElement[];
  private readonly use: HTMLButtonElement;
  private readonly drop: HTMLButtonElement;
  private readonly phone: HTMLButtonElement;
  private readonly throwButton: HTMLButtonElement;
  private readonly release: () => void;

  constructor(scene: Phaser.Scene, actions: TouchActions) {
    const x = 126, y = scene.scale.height - 160, radius = 68;
    const base = scene.add.circle(x, y, radius, colors.navy, 0.74).setStrokeStyle(3, colors.lavender, 0.75);
    const knob = scene.add.circle(x, y, 29, colors.deepPurple, 0.96).setStrokeStyle(2, colors.gold, 0.85);
    const hit = scene.add.zone(x, y, 188, 188).setInteractive();
    this.root = scene.add.container(0, 0, [base, knob, hit]).setDepth(39).setVisible(false);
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

    const game = document.querySelector('#game')!;
    this.pad = document.createElement('div');
    this.pad.className = 'room-touch';
    this.pad.hidden = true;
    this.pad.setAttribute('aria-label', 'Room controls');
    this.status = document.createElement('div');
    this.status.className = 'room-touch-status';
    this.status.hidden = true;
    this.indicators = Array.from({ length: 7 }, () => document.createElement('span'));
    this.status.append(...this.indicators);
    game.append(this.status, this.pad);
    const button = (label: string, action: () => void) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = label;
      item.addEventListener('click', action);
      this.pad.append(item);
      return item;
    };
    this.phone = button('Phone', () => this.phone.dataset.ringing === 'true' ? actions.phone() : actions.hub());
    const zoom = button('Zoom out', () => {
      actions.zoom();
      zoom.setAttribute('aria-pressed', String(zoom.getAttribute('aria-pressed') !== 'true'));
    });
    zoom.setAttribute('aria-pressed', 'false');
    button('Pause', actions.pause);
    const run = button('Run', () => {
      this.run = !this.run;
      this.sneak = false;
      paint();
    });
    const sneak = button('Sneak', () => {
      this.sneak = !this.sneak;
      this.run = false;
      paint();
    });
    this.drop = button('Drop prop', actions.drop);
    this.drop.disabled = true;
    this.throwButton = button('Throw', actions.throw);
    if (actions.ask) button('Ask her', actions.ask);
    this.use = button('Use', actions.use);
    this.use.classList.add('primary');
    const paint = () => {
      run.setAttribute('aria-pressed', String(this.run));
      sneak.setAttribute('aria-pressed', String(this.sneak));
    };
    paint();

    const pause = () => this.update(false, false);
    scene.events.on(Phaser.Scenes.Events.PAUSE, pause);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pad.remove();
      this.status.remove();
      scene.events.off(Phaser.Scenes.Events.PAUSE, pause);
      scene.input.off('pointermove', move).off('pointerup', releasePointer).off('pointerupoutside', releasePointer).off('gameout', release);
    });
  }

  setContext(verb: string, carried: boolean, ringing: boolean, throws: number, info: string[]) {
    if (this.use.textContent !== verb) this.use.textContent = verb;
    this.drop.disabled = !carried;
    const throwLabel = `Throw (${Math.max(0, throws)})`;
    if (this.throwButton.textContent !== throwLabel) this.throwButton.textContent = throwLabel;
    this.throwButton.disabled = throws <= 0;
    this.phone.dataset.ringing = String(ringing);
    if (this.phone.textContent !== (ringing ? 'Silence' : 'Phone')) this.phone.textContent = ringing ? 'Silence' : 'Phone';
    info.forEach((value, i) => {
      const indicator = this.indicators[i];
      if (indicator.textContent !== value) indicator.textContent = value;
      indicator.hidden = !value;
    });
  }

  update(detected: boolean, available: boolean) {
    const visible = useTouch(detected) && available;
    if (this.visible === visible) return;
    this.visible = visible;
    this.root.setVisible(visible);
    this.pad.hidden = this.status.hidden = !visible;
    if (!visible) this.release();
  }
}
