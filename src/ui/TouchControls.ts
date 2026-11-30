import Phaser from 'phaser';
import { settings, useTouch } from '../systems/settings';
import { colors } from './theme';
import { setIconImage } from './icons';
import { TouchHud, type TouchStatus } from './TouchHud';

interface TouchActions {
  use(): void;
  throw?: () => void;
  phone?: { silence(): void; open(): void };
  pause(): void;
  ask?: () => void;
  drop?: () => void;
  zoom(active: boolean): void;
  map?: () => void;
  dre?: () => void;
}

const actionIcons: Record<string, string> = {
  Talk: 'talk', Hide: 'eye', Leave: 'door', 'Pick up': 'pick', Tidy: 'spark',
  Bluff: 'talk', 'Open door': 'door', 'Close door': 'door', Cuddle: 'heart', Give: 'hand', Use: 'hand',
};

export class TouchControls {
  readonly stick = new Phaser.Math.Vector2();
  run = false;
  sneak = false;
  visible = false;
  hudVisible = false;
  private pointer: number | null = null;
  private readonly root: Phaser.GameObjects.Container;
  private readonly pad: HTMLElement;
  private readonly hud: TouchHud;
  private readonly use: HTMLButtonElement;
  private readonly useIcon: HTMLImageElement;
  private readonly useLabel: HTMLElement;
  private readonly drop?: HTMLButtonElement;
  private readonly phone?: HTMLButtonElement;
  private readonly throwButton?: HTMLButtonElement;
  private readonly throwCount?: HTMLElement;
  private readonly more: HTMLButtonElement;
  private readonly fan: HTMLElement;
  private readonly release: () => void;
  private readonly joystick: Phaser.GameObjects.Zone;

  constructor(private scene: Phaser.Scene, actions: TouchActions) {
    const x = 126, y = scene.scale.height - 160, radius = 68;
    const base = scene.add.circle(x, y, radius, colors.navy, 0.48).setStrokeStyle(3, colors.lavender, 0.62);
    const knob = scene.add.circle(x, y, 29, colors.deepPurple, 0.78).setStrokeStyle(2, colors.gold, 0.85);
    const hit = scene.add.zone(x, y, 188, 188).setInteractive();
    this.joystick = hit;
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

    const game = document.querySelector<HTMLElement>('#game')!;
    this.pad = document.createElement('div');
    this.pad.className = 'room-touch';
    this.pad.hidden = true;
    this.pad.setAttribute('aria-label', 'Room controls');
    game.append(this.pad);
    this.hud = new TouchHud(scene, game);
    this.fan = document.createElement('div');
    this.fan.className = 'touch-fan';
    this.fan.hidden = true;
    this.pad.append(this.fan);
    const button = (label: string, glyph: string, className: string, action: () => void, fan = false) => {
      const item = document.createElement('button');
      const image = document.createElement('img');
      image.alt = '';
      item.append(image);
      item.type = 'button';
      item.className = className;
      item.setAttribute('aria-label', label);
      item.title = label;
      setIconImage(scene, image, glyph);
      item.addEventListener('click', () => { if (fan) this.expand(false); action(); });
      (fan ? this.fan : this.pad).append(item);
      return item;
    };
    this.more = button('More actions', 'more', 'touch-more', () => this.expand(!!this.fan.hidden));
    this.more.setAttribute('aria-expanded', 'false');
    if (actions.throw) {
      this.throwButton = button('Throw', 'shoe', 'touch-throw', actions.throw, true);
      this.throwCount = document.createElement('span');
      this.throwCount.className = 'touch-count';
      this.throwButton.append(this.throwCount);
    }
    if (actions.map) button('Room map', 'map', 'touch-map', actions.map, true);
    if (actions.dre) button('Dre commands', 'talk', 'touch-dre', actions.dre, true);
    if (actions.ask) button('Ask her', 'talk', 'touch-ask', actions.ask, true);
    const phone = actions.phone;
    if (phone) this.phone = button('Phone', 'phone', 'touch-phone', () =>
      this.phone?.dataset.ringing === 'true' ? phone.silence() : phone.open(), true);
    if (actions.drop) {
      this.drop = button('Drop prop', 'drop', 'touch-drop', actions.drop, true);
      this.drop.disabled = true;
    }
    const zoom = button('Hold for overview', 'zoom', 'touch-zoom', () => {}, true);
    const view = (active: boolean) => {
      actions.zoom(active);
      zoom.setAttribute('aria-pressed', String(active));
    };
    zoom.setAttribute('aria-pressed', 'false');
    zoom.addEventListener('pointerdown', (event) => {
      zoom.setPointerCapture(event.pointerId);
      view(true);
    });
    zoom.addEventListener('lostpointercapture', () => view(false));
    zoom.addEventListener('keydown', (event) => {
      if (event.key === ' ' || event.key === 'Enter') view(true);
    });
    zoom.addEventListener('keyup', () => view(false));
    zoom.addEventListener('blur', () => view(false));
    button('Pause', 'pause', 'touch-pause', actions.pause);
    const stance = button('Sneak', 'shoe', 'touch-stance', () => {
      const next = this.run ? 'Walk' : this.sneak ? 'Run' : 'Sneak';
      this.sneak = next === 'Sneak';
      this.run = next === 'Run';
      stance.setAttribute('aria-pressed', String(this.sneak || this.run));
      const nextLabel = this.run ? 'Walk' : this.sneak ? 'Run' : 'Sneak';
      stance.setAttribute('aria-label', nextLabel);
      stance.title = nextLabel;
      setIconImage(scene, stance.querySelector('img')!, this.run ? 'run' : 'shoe', this.sneak ? colors.teal : 0xffe9d2);
    });
    stance.setAttribute('aria-pressed', 'false');
    this.use = button('Use', 'hand', 'touch-action', () => { this.expand(false); actions.use(); });
    this.useIcon = this.use.querySelector('img')!;
    this.useLabel = document.createElement('span');
    this.useLabel.textContent = 'Use';
    this.use.append(this.useLabel);

    const pause = () => { this.update(false, false); this.hud.root.hidden = true; };
    scene.events.on(Phaser.Scenes.Events.PAUSE, pause);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pad.remove();
      this.hud.root.remove();
      scene.events.off(Phaser.Scenes.Events.PAUSE, pause);
      scene.input.off('pointermove', move).off('pointerup', releasePointer).off('pointerupoutside', releasePointer).off('gameout', release);
    });
  }

  private expand(open: boolean) {
    this.fan.hidden = !open;
    this.more.setAttribute('aria-expanded', String(open));
  }

  setContext(verb: string, ringing: boolean, throws: number, info: TouchStatus) {
    if (this.useLabel.textContent !== verb) {
      this.useLabel.textContent = verb;
      this.use.setAttribute('aria-label', verb);
      setIconImage(this.scene, this.useIcon, actionIcons[verb] ?? 'hand');
    }
    if (this.drop) this.drop.disabled = !info.prop;
    if (this.throwButton && this.throwCount) {
      const count = String(Math.max(0, throws));
      if (this.throwCount.textContent !== count) this.throwCount.textContent = count;
      this.throwButton.disabled = throws <= 0;
    }
    this.more.dataset.ringing = String(ringing);
    if (this.phone) {
      this.phone.dataset.ringing = String(ringing);
      this.phone.setAttribute('aria-label', ringing ? 'Silence phone' : 'Phone');
      this.phone.title = ringing ? 'Silence phone' : 'Phone';
    }
    if (this.hudVisible) this.hud.update(info);
  }

  update(detected: boolean, available: boolean) {
    this.hudVisible = useTouch(detected);
    this.hud.root.hidden = !this.hudVisible;
    const visible = this.hudVisible && available;
    this.pad.classList.toggle('large-touch', settings.largeTouch);
    this.root.setVisible(visible && !settings.oneThumb);
    if (this.joystick.input) this.joystick.input.enabled = visible && !settings.oneThumb;
    if (this.visible === visible) return;
    this.visible = visible;
    this.pad.hidden = !visible;
    if (!visible) {
      this.release();
      this.expand(false);
    }
  }

  placeAction(x: number) {
    this.pad.classList.toggle('left-action', settings.oneThumb && x < this.scene.scale.width / 2);
  }
}
