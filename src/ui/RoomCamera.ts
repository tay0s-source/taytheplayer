import Phaser from 'phaser';
import type { Tay } from '../entities/Tay';
import type { Level, Vec } from '../systems/detection';
import { firstFrame } from './characterArt';
import { colors } from './theme';
import { detectionColor } from './detectionPalette';

import { dist } from '../systems/detection';
import { clampZoom, defaultRoomZoom, fitRoom, framePoints } from '../systems/cameraFraming';
import { saveSetting, settings } from '../systems/settings';

export class RoomCamera {
  private readonly main: Phaser.Cameras.Scene2D.Camera;
  private readonly overlay: Phaser.Cameras.Scene2D.Camera;
  private readonly tactical: Phaser.Input.Keyboard.Key;
  private readonly focus = new Phaser.Math.Vector2();
  private readonly ahead = new Phaser.Math.Vector2();
  private makingUi = false;
  private zoom: number;
  private fit: number;
  private peekMs = 0;
  private wide = false;

  constructor(private scene: Phaser.Scene, room: { width: number; height: number }) {
    this.zoom = this.preferredZoom();
    this.main = scene.cameras.main.setBounds(0, 0, room.width, room.height).setZoom(this.zoom);
    this.fit = fitRoom(this.main.width, this.main.height, room);
    scene.input.on('wheel', (_p: unknown, _over: unknown, _dx: number, dy: number) => this.changeZoom(Math.sign(-dy) * 0.07));
    const keyboard = scene.input.keyboard!;
    keyboard.on('keydown', (event: KeyboardEvent) => {
      if (['Equal', 'NumpadAdd', 'Minus', 'NumpadSubtract'].includes(event.code)) this.changeZoom(event.code === 'Equal' || event.code === 'NumpadAdd' ? 0.1 : -0.1);
    });
    const canvas = scene.game.canvas;
    let pinch = 0;
    const motion = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !scene.scene.isActive()) { pinch = 0; return; }
      const [a, b] = [event.touches[0], event.touches[1]];
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch > 0) this.changeZoom((distance - pinch) / 310);
      pinch = distance;
    };
    canvas.addEventListener('touchstart', motion, { passive: true });
    canvas.addEventListener('touchmove', motion, { passive: true });
    canvas.addEventListener('touchend', motion, { passive: true });
    scene.events.once('shutdown', () => {
      canvas.removeEventListener('touchstart', motion);
      canvas.removeEventListener('touchmove', motion);
      canvas.removeEventListener('touchend', motion);
    });
    const ui = this.overlay = scene.cameras.add().setName('Room UI');
    const place = (object: Phaser.GameObjects.GameObject) => {
      object.cameraFilter |= this.makingUi ? this.main.id : ui.id;
    };
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, place);
    this.tactical = scene.input.keyboard!.addKey('TAB');
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, place);
      scene.input.keyboard!.removeCapture('TAB');
    });
  }

  /** World is the default, including effects spawned during play. */
  ui<T>(create: () => T): T {
    this.makingUi = true;
    try { return create(); }
    finally { this.makingUi = false; }
  }

  follow(tay: Tay, renderHud: (view: Phaser.Geom.Rectangle) => void) {
    this.focus.copy(tay);
    this.main.startFollow(this.focus, false, 0.12, 0.12).setDeadzone(48, 36);
    this.main.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE, () => renderHud(this.main.worldView));
  }

  private preferredZoom() {
    return settings.zoom ?? defaultRoomZoom(window.innerWidth, window.innerHeight, this.scene.sys.game.device.input.touch);
  }

  private changeZoom(delta: number) {
    if (delta && this.scene.scene.isActive()) saveSetting('zoom', clampZoom(this.preferredZoom() + delta));
  }

  peek() { this.peekMs = 1200; }
  setWide(wide: boolean) { this.wide = wide; }

  freeCamera() {
    const { scrollX, scrollY, zoom } = this.main;
    this.main.stopFollow();
    this.overlay.setVisible(false);
    return {
      camera: this.main,
      restore: () => {
        if (!this.main.scene) return;
        this.main.setZoom(zoom).setScroll(scrollX, scrollY).startFollow(this.focus, false, 0.12, 0.12);
        this.overlay.setVisible(true);
      },
    };
  }

  update(delta: number, tay: Tay, husband: Vec, zoomScale: number, partner?: Vec, woman?: Vec, interest?: Vec, threat = false, suspicious = false) {
    const peeking = this.peekMs > 0;
    this.peekMs -= delta;
    const tactical = this.wide || this.tactical.isDown || this.scene.input.gamepad?.pad1?.buttons[11]?.pressed;
    const ease = 1 - Math.exp(-delta / 105);
    const lead = tay.moving ? 52 : 0;
    this.ahead.x = Phaser.Math.Linear(this.ahead.x, Math.cos(tay.facing) * lead, ease);
    this.ahead.y = Phaser.Math.Linear(this.ahead.y, Math.sin(tay.facing) * lead, ease);
    const danger = threat && (suspicious || dist(tay, husband) <= 350);
    const points = [partner, woman && dist(tay, woman) < 300 ? woman : undefined,
      danger && dist(tay, husband) < 540 ? husband : undefined,
      interest && dist(tay, interest) < 260 ? interest : undefined].filter((p): p is Vec => !!p);
    const base = this.preferredZoom() * (danger ? 0.88 : 1);
    const frame = framePoints(tay, points, this.main.width, this.main.height, base);
    const target = tactical ? this.fit : peeking ? Math.min(frame.zoom, 1.12) : Math.max(this.fit, frame.zoom);
    if (tactical) this.focus.set(this.main.getBounds().centerX, this.main.getBounds().centerY);
    else if (peeking) this.focus.copy(husband);
    else this.focus.set(frame.x + this.ahead.x * 0.5, frame.y + this.ahead.y * 0.5);
    this.zoom = Phaser.Math.Linear(this.zoom, target, ease);
    this.main.setZoom(this.zoom * (tactical ? 1 : zoomScale));
  }
}

export class EdgeIndicator {
  private readonly group: Phaser.GameObjects.Container;
  private readonly arrow: Phaser.GameObjects.Triangle;
  private readonly ring: Phaser.GameObjects.Arc;
  private tint = -1;

  constructor(scene: Phaser.Scene, texture: string, private offset = 0) {
    this.ring = scene.add.circle(0, 0, 17, 0x15102b, 0.94);
    const portrait = scene.add.image(0, 0, texture, firstFrame).setDisplaySize(32, 32);
    this.arrow = scene.add.triangle(0, 0, 0, 0, 11, 6, 0, 12).setStrokeStyle(1, 0x15102b);
    this.group = scene.add.container(0, 0, [this.arrow, this.ring, portrait]).setDepth(33).setVisible(false);
  }

  update(view: Phaser.Geom.Rectangle, actor: Vec, visible: boolean, level?: Level, avoid?: Vec | null): Vec | null {
    if (!visible || view.contains(actor.x, actor.y)) {
      this.group.setVisible(false);
      return null;
    }
    const { width, height } = this.group.scene.scale;
    const dx = (actor.x - view.centerX) * width / view.width;
    const dy = (actor.y - view.centerY) * height / view.height;
    const edge = Math.min((width / 2 - 38) / Math.abs(dx), (dy < 0 ? height / 2 - 137 : height / 2 - 112) / Math.abs(dy));
    const x = width / 2 + dx * edge, y = Phaser.Math.Clamp(height / 2 + dy * edge + this.offset, 115, height - 90);
    const overlap = avoid && Phaser.Math.Distance.Between(x, y, avoid.x, avoid.y) < 48;
    const side = Math.abs(dx) * height > Math.abs(dy) * width;
    const nudgeX = overlap && !side ? (x > width / 2 ? -49 : 49) : 0;
    const nudgeY = overlap && side ? (y > height / 2 ? -49 : 49) : 0;
    this.group.setPosition(x + nudgeX, y + nudgeY).setVisible(true);
    const angle = Math.atan2(dy - nudgeY, dx - nudgeX);
    this.arrow.setPosition(Math.cos(angle) * 21, Math.sin(angle) * 21).setRotation(angle);

    const distance = Math.hypot(actor.x - Phaser.Math.Clamp(actor.x, view.left, view.right),
      actor.y - Phaser.Math.Clamp(actor.y, view.top, view.bottom));
    const base = level ? detectionColor(level, level === 'alert' ? colors.red : level === 'suspicious' ? colors.yellow : 0x8ff6da) : 0xff9bd4;
    const fade = Phaser.Math.Clamp(distance / 360, 0, 1);
    const tint = Phaser.Display.Color.IntegerToColor(base).darken(fade * 27).color;
    if (this.tint !== tint) {
      this.tint = tint;
      this.ring.setStrokeStyle(2, tint);
      this.arrow.setFillStyle(tint);
    }
    return this.group;
  }
}
