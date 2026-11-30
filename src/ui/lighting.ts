import Phaser from 'phaser';
import { daylight, type TimeOfDay } from '../systems/weather';
import type { Light, Vec } from '../systems/detection';
import { hex } from './theme';
import { lowGraphics } from '../systems/graphics';

/** Shared soft stamp. One upload per color, reused by lights and particles. */
export function softLight(scene: Phaser.Scene, color = 0xffffff) {
  const key = 'soft-light-' + color;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 128, 128)!;
    const { context: ctx } = texture;
    const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    for (const [at, alpha] of [[0, 'ff'], [0.28, 'da'], [0.58, '62'], [0.83, '17'], [1, '00']] as const) {
      gradient.addColorStop(at, hex(color) + alpha);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    texture.refresh();
  }
  return key;
}

export function drawBeam(g: Phaser.GameObjects.Graphics, origin: Vec, outline: Phaser.Math.Vector2[],
  range: number, color: number, opacity: number) {
  if (g.scene.game.renderer.type === Phaser.WEBGL) {
    const falloff = (point: Vec) => 0.04 + 0.96 * (1 - Math.min(1, Phaser.Math.Distance.BetweenPoints(origin, point) / range));
    let previous = outline[0];
    let alpha = falloff(previous) * opacity;
    for (let i = 1; i < outline.length; i++) {
      const point = outline[i];
      const next = falloff(point) * opacity;
      g.fillGradientStyle(color, color, color, color, opacity, alpha, next)
        .fillTriangle(origin.x, origin.y, previous.x, previous.y, point.x, point.y);
      previous = point;
      alpha = next;
    }
    return;
  }
  // Canvas uses translucent bands because Phaser Graphics vertex gradients are WebGL-only.
  g.fillStyle(color, opacity * 0.12).fillPoints([origin, ...outline], true);
  for (const fraction of [0.83, 0.66, 0.48, 0.27]) {
    const band = outline.map((p) => ({
      x: Phaser.Math.Linear(origin.x, p.x, fraction), y: Phaser.Math.Linear(origin.y, p.y, fraction),
    }));
    g.fillStyle(color, opacity * 0.22).fillPoints([origin, ...band], true);
  }
}

export class NightLighting {
  private readonly resolution = lowGraphics() ? 0.25 : 0.5;
  private readonly tint: number;
  private readonly daylightWash: Phaser.GameObjects.Rectangle;
  private readonly darkness: Phaser.GameObjects.RenderTexture;
  private readonly base: Phaser.Textures.CanvasTexture;
  private readonly stamp: Phaser.GameObjects.Image;
  private readonly beam: Phaser.GameObjects.Graphics;
  private readonly warm: Phaser.GameObjects.Image[];
  private last = '';
  private lampState?: string;

  constructor(scene: Phaser.Scene, width: number, height: number, private lamps: Light[], private windows: Vec[], time: TimeOfDay = 'night') {
    const resolution = this.resolution;
    const w = Math.ceil(width * resolution), h = Math.ceil(height * resolution);
    const key = ['night-mask', w, h, ...lamps.map((p) => p.x + ',' + p.y + ',' + p.radius),
      ...windows.map((p) => p.x + ',' + p.y)].join('-');
    this.base = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture
      : scene.textures.createCanvas(key, w, h)!;
    this.tint = daylight[time].tint;
    this.daylightWash = scene.add.rectangle(width / 2, height / 2, width, height, this.tint, 0.075).setDepth(4.9);
    this.darkness = scene.add.renderTexture(0, 0, w, h).setOrigin(0).setScale(1 / resolution).setDepth(5);
    this.stamp = scene.make.image({ key: softLight(scene) }, false)
      .setDisplaySize(236 * resolution, 212 * resolution).setAlpha(0.56);
    this.beam = scene.make.graphics({}, false).setScale(resolution);
    this.warm = lamps.map((lamp) => scene.add.image(lamp.x, lamp.y, softLight(scene, 0xffa660))
      .setDisplaySize(lamp.radius * 1.85, lamp.radius * 1.85).setAlpha(0.29).setDepth(5.1).setBlendMode(Phaser.BlendModes.ADD));
    for (const window of windows) {
      scene.add.image(window.x, window.y + 10, softLight(scene, daylight[time].tint))
        .setDisplaySize(320, 230).setAlpha(0.15).setDepth(5.1).setBlendMode(Phaser.BlendModes.ADD);
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stamp.destroy(); this.beam.destroy();
    });
  }

  setFlash(flash: boolean) {
    this.darkness.setAlpha(flash ? 0.04 : 1);
    this.daylightWash.setFillStyle(flash ? 0xdae7ff : this.tint, flash ? 0.2 : 0.075);
  }

  private bakeBase() {
    const resolution = this.resolution;
    const { context: ctx, width, height } = this.base;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#181025aa';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-out';
    const cut = (p: Vec, rx: number, ry: number, near: number, far: number) => {
      ctx.save();
      ctx.translate(p.x * resolution, p.y * resolution);
      ctx.scale(rx * resolution, ry * resolution);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, 'rgba(0,0,0,' + near + ')');
      gradient.addColorStop(0.58, 'rgba(0,0,0,' + far + ')');
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    for (const [i, lamp] of this.lamps.entries()) {
      this.warm[i].setVisible(lamp.on);
      if (lamp.on) cut(lamp, lamp.radius, lamp.radius, 0.99, 0.46);
    }
    for (const p of this.windows) cut(p, 188, 139, 0.55, 0.22);
    ctx.globalCompositeOperation = 'source-over';
    this.base.refresh();
  }

  update(tay: Vec & { hidden: boolean }, husband: Vec,
    flashlight?: { points: Phaser.Math.Vector2[]; range: number }) {
    const resolution = this.resolution;
    const state = this.lamps.map((lamp) => lamp.on ? '1' : '0').join('');
    if (state !== this.lampState) {
      this.lampState = state;
      this.bakeBase();
    }
    const key = [Math.round(tay.x * resolution), Math.round(tay.y * resolution), tay.hidden, state].join(':');
    if (!flashlight && this.last === key) return;
    this.last = flashlight ? '' : key;
    this.darkness.clear().drawFrame(this.base.key);
    const cutouts: Phaser.GameObjects.GameObject[] = [];
    if (!tay.hidden) cutouts.push(this.stamp.setPosition(tay.x * resolution, tay.y * resolution));
    if (flashlight?.points.length) {
      drawBeam(this.beam.clear(), husband, flashlight.points, flashlight.range, 0xffffff, 0.96);
      cutouts.push(this.beam);
    }
    if (cutouts.length) this.darkness.erase(cutouts);
  }
}
