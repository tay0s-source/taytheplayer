
import Phaser from 'phaser';
import type { Level, Rect, Vec } from '../systems/detection';
import { colors, fonts, hex } from './theme';
import { firstFrame } from './characterArt';
import { glass } from './menuArt';
import { icon } from './icons';
import { keyLabel, settings, shakeEnabled } from '../systems/settings';
import { detectionColor } from './detectionPalette';

const levelColor: Record<Level, number> = { calm: 0x77e6b0, suspicious: colors.gold, alert: colors.red };
const meterWidth = 256;

function meter(scene: Phaser.Scene, x: number, y: number) {
  const back = scene.add.rectangle(meterWidth / 2, 7, meterWidth, 14, 0x0b0c22).setStrokeStyle(1, 0x685885);
  const fill = scene.add.image(0, -6, meterTexture(scene, colors.magenta)).setOrigin(0);
  const tick = scene.add.graphics().lineStyle(1, 0x1e153a, 0.78);
  for (let i = 1; i < 10; i++) tick.lineBetween(meterWidth * i / 10, 2, meterWidth * i / 10, 12);
  const group = scene.add.container(x, y, [back, fill, tick]).setDepth(31);
  let shown = -1, tint = colors.magenta as number;
  return {
    group,
    set(value: number, color: number) {
      if (shown === value && tint === color) return;
      if (color !== tint) fill.setTexture(meterTexture(scene, color));
      fill.setCrop(0, 0, Phaser.Math.Clamp(value, 0, 100) * meterWidth / 100, 26).setVisible(value > 0);
      shown = value;
      tint = color;
    },
  };
}

function meterTexture(scene: Phaser.Scene, color: number) {
  const key = 'hud-meter-' + color;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, meterWidth, 26)!;
    const ctx = tex.context;
    const base = hex(color);
    const gradient = ctx.createLinearGradient(0, 0, meterWidth, 20);
    gradient.addColorStop(0, base + '8d');
    gradient.addColorStop(0.52, base);
    gradient.addColorStop(1, '#fff1d7');
    ctx.shadowColor = base; ctx.shadowBlur = 8;
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.roundRect(0, 6, meterWidth, 14, 3); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff42'; ctx.fillRect(0, 7, meterWidth, 2);
    tex.refresh();
  }
  return key;
}

export class Hud {
  private readonly desktop: Phaser.GameObjects.Container;
  private readonly detection: ReturnType<typeof meter>;
  private readonly detectionPlate: Phaser.GameObjects.Container;
  private readonly charm: ReturnType<typeof meter>;
  private readonly charmText: Phaser.GameObjects.Text;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly status: Phaser.GameObjects.Text;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly style: Phaser.GameObjects.Text;
  private readonly phone: Phaser.GameObjects.Container;
  private readonly timer: Phaser.GameObjects.Text;
  private readonly throws: Phaser.GameObjects.Text;
  private readonly controls: Phaser.GameObjects.Text;
  private readonly phoneLabel: Phaser.GameObjects.Text;
  private readonly eventText: Phaser.GameObjects.Text;
  private readonly eventToast: Phaser.GameObjects.Container;
  private eventIcon?: Phaser.GameObjects.Image;
  private labels: { text: Phaser.GameObjects.Text; size: number }[] = [];
  private bindings?: typeof settings.bindings;
  private largeText?: boolean;
  private colorblind?: boolean;
  private previousMeter = 0;
  private previousLevel?: Level;

  constructor(private scene: Phaser.Scene, canThrow: boolean) {
    const { width: W, height: H } = scene.scale;
    const start = scene.children.list.length;
    const style = { fontFamily: fonts.family, fontSize: '16px', color: '#f4e9ff' };
    const label = (x: number, y: number, text: string, color = '#f4e9ff') => {
      const node = scene.add.text(x, y, text, { ...style, color }).setOrigin(0, 0.5).setDepth(31);
      this.labels.push({ text: node, size: 16 });
      return node;
    };
    glass(scene, 165, 48, 284, 80, colors.purple).setDepth(30);
    glass(scene, W - 165, 48, 284, 80, colors.magenta).setDepth(30);
    const eye = icon(scene, 'eye', 48, 27, 0xd2b6ff, 21).setDepth(31);
    const detectionLabel = label(66, 27, 'DETECTION', '#e9d8fd');
    this.levelText = label(291, 27, '').setOrigin(1, 0.5);
    this.detection = meter(scene, 37, 40);
    this.detectionPlate = scene.add.container(0, 0, [eye, detectionLabel, this.levelText, this.detection.group]).setDepth(31);
    icon(scene, 'star', 48, 69, colors.gold, 16).setDepth(31);
    this.style = label(64, 69, 'STYLE  0', hex(colors.gold));
    icon(scene, 'heart', W - 282, 27, colors.magenta, 19).setDepth(31);
    this.charmText = label(W - 265, 27, '', '#ffd3ef');
    this.charm = meter(scene, W - 293, 40);

    glass(scene, W / 2, H - 23, W - 48, 34, colors.purple, 12).setDepth(30).setAlpha(0.93);
    icon(scene, 'clock', 46, H - 23, colors.gold, 17).setDepth(31);
    this.timer = label(61, H - 23, '0:00', hex(colors.gold));
    if (canThrow) icon(scene, 'shoe', 130, H - 23, colors.gold, 20).setDepth(31);
    this.throws = label(147, H - 23, '', hex(colors.gold));
    this.status = label(221, H - 23, '');
    this.controls = label(W - 38, H - 23, '', '#dbc7f4').setOrigin(1, 0.5);
    this.desktop = scene.add.container(0, 0, scene.children.list.slice(start)).setDepth(30);

    const call = glass(scene, 0, 0, 248, 41, colors.gold, 12, true);
    const callIcon = icon(scene, 'phone', -103, 0, colors.gold, 24);
    this.phoneLabel = scene.add.text(-82, 0, '', { ...style, color: hex(colors.gold) }).setOrigin(0, 0.5);
    this.labels.push({ text: this.phoneLabel, size: 16 });
    this.phone = scene.add.container(W - 148, 139, [call, callIcon, this.phoneLabel]).setDepth(43).setVisible(false);

    this.prompt = scene.add.text(W / 2, H - 67, '', {
      ...style, fontSize: '18px', color: '#ffe3a0', backgroundColor: '#1c1434ef', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setDepth(32);
    this.banner = scene.add.text(W / 2, 136, '', {
      fontFamily: fonts.display, fontSize: '26px', color: hex(colors.magenta), stroke: '#160e2f', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(40).setAlpha(0);
    this.eventText = scene.add.text(19, 0, '', { ...style, fontSize: '21px', color: '#fff1d8' }).setOrigin(0.5);
    this.labels.push({ text: this.prompt, size: 18 }, { text: this.banner, size: 26 }, { text: this.eventText, size: 21 });
    this.eventToast = scene.add.container(W / 2, 192, [
      glass(scene, 0, 0, 460, 51, colors.gold, 12, true), this.eventText,
    ]).setDepth(41).setAlpha(0);
    this.updatePreferences(false);
  }

  updatePreferences(touch: boolean) {
    this.desktop.setVisible(!touch);
    this.banner.setVisible(!touch);
    this.eventToast.setVisible(!touch);
    this.map?.view.setScale(touch ? 0.63 : 1).setPosition(touch ? this.scene.scale.width - 502 : 0, touch ? 62 : 0);
    if (this.bindings !== settings.bindings) {
      this.bindings = settings.bindings;
      const b = this.bindings;
      this.controls.setText(`${[b.up, b.left, b.down, b.right].map(keyLabel).join(' ')} Move   ${keyLabel(b.run)} Run   ${keyLabel(b.sneak)} Sneak   ${keyLabel(b.use)} Use   ${keyLabel(b.pause)} Pause`);
      this.phoneLabel.setText(`Phone · ${keyLabel(b.phone)} / LB to silence`);
    }
    if (this.largeText !== settings.largeText) {
      this.largeText = settings.largeText;
      this.labels.forEach(({ text, size }) => text.setFontSize(this.largeText ? Math.round(size * 1.2) : size));
    }
  }

  setDetection(value: number, level: Level, active = true) {
    const color = detectionColor(level, levelColor[level]);
    this.detectionPlate.setAlpha(active ? 1 : 0.31);
    this.levelText.setVisible(active);
    this.detection.set(value, color);
    this.detection.group.x = 37 + (shakeEnabled() && value > this.previousMeter ? Math.sin(this.scene.time.now * 0.061) * 2.5 : 0);
    this.previousMeter = value;
    if (this.previousLevel !== level || this.colorblind !== settings.colorblind) {
      this.previousLevel = level;
      this.colorblind = settings.colorblind;
      this.levelText.setText(level.toUpperCase()).setColor(hex(color));
    }
  }

  private map?: { view: Phaser.GameObjects.Container; dots: Phaser.GameObjects.Graphics; x: number; y: number; s: number; w: number; h: number };

  initMinimap(room: { width: number; height: number }, rects: Rect[], exits: Vec[], toggle?: () => void) {
    const s = 0.116, w = room.width * s, h = room.height * s;
    const x = this.scene.scale.width / 2 - w / 2, y = 18;
    const bezel = glass(this.scene, x + w / 2, y + h / 2, Math.ceil(w) + 12, Math.ceil(h) + 12, colors.purple, 10);
    const bg = this.scene.add.graphics().setDepth(30);
    bg.fillStyle(0x130f29).fillRoundedRect(x, y, w, h, 5);
    bg.fillStyle(0x7a679d, 0.69);
    rects.forEach((r) => bg.fillRect(x + r.x * s, y + r.y * s, Math.max(1, r.w * s), Math.max(1, r.h * s)));
    bg.fillStyle(colors.gold);
    exits.forEach((e) => bg.fillCircle(x + e.x * s, y + e.y * s, 2.4));
    const dots = this.scene.add.graphics();
    const target = this.scene.add.zone(x + w / 2, y + h / 2, w + 12, h + 12);
    if (toggle) target.setInteractive({ useHandCursor: true }).on('pointerup', toggle);
    this.map = { view: this.scene.add.container(0, 0, [bezel, bg, dots, target]).setDepth(30), dots, x, y, s, w, h };
  }

  updateMinimap(view: Phaser.Geom.Rectangle, people: { x: number; y: number; color: number; r?: number; hidden?: boolean }[]) {
    if (!this.map) return;
    const { dots, x, y, s, w, h } = this.map;
    dots.clear();
    const left = Math.max(0, view.left * s), top = Math.max(0, view.top * s);
    const right = Math.min(w, view.right * s), bottom = Math.min(h, view.bottom * s);
    dots.fillStyle(colors.lavender, 0.13).fillRect(x + left, y + top, right - left, bottom - top)
      .lineStyle(1, colors.lavender, 0.86).strokeRect(x + left, y + top, right - left, bottom - top);
    for (const d of people) {
      const px = x + d.x * s, py = y + d.y * s, r = d.r ?? 3;
      if (d.hidden) dots.lineStyle(1.5, d.color).strokeCircle(px, py, r);
      else dots.fillStyle(d.color, 0.2).fillCircle(px, py, r + 3).fillStyle(d.color).fillCircle(px, py, r);
    }
  }

  setOutfit(key: string, name: string) {
    const x = this.scene.scale.width - 286, y = 69;
    this.desktop.add(this.scene.add.image(x, y, key, firstFrame).setDisplaySize(25, 25));
    const text = this.scene.add.text(x + 16, y, name, { fontFamily: fonts.family, fontSize: settings.largeText ? '17px' : '14px', color: '#e4d4fb' })
      .setOrigin(0, 0.5).setDepth(31);
    this.labels.push({ text, size: 14 });
    this.desktop.add(text);
  }

  setCharm(value: number, name: string) {
    this.charm.set(value, colors.magenta);
    this.charmText.setText(name.toUpperCase() + '   ' + Math.floor(value) + '%');
  }

  setPrompt(text: string) { this.prompt.setText(text).setVisible(!!text); }
  setStatus(time: string, text: string, remaining?: number) {
    this.timer.setText(time); this.status.setText(text);
    this.throws.setText(remaining === undefined ? '' : keyLabel(settings.bindings.throw) + '  ' + remaining);
  }

  setStyle(score: number) { this.style.setText('STYLE  ' + score); }
  setPhone(buzzing: boolean) { this.phone.setVisible(buzzing); }
  get notice() { return this.banner.alpha > 0 ? this.banner.text : this.eventToast.alpha > 0 ? this.eventText.text : ''; }

  flash(text: string, color: number = colors.magenta, hold = 1400) {
    this.scene.tweens.killTweensOf(this.banner);
    this.banner.setText(text).setColor(hex(color)).setAlpha(1).setScale(settings.reducedMotion ? 1 : 1.15);
    if (!settings.reducedMotion) this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 240, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: hold, duration: 400 });
  }

  event(message: string, glyph: string) {
    this.scene.tweens.killTweensOf(this.eventToast);
    this.eventIcon?.destroy();
    this.eventIcon = icon(this.scene, glyph, -197, 0, colors.gold, 25);
    this.eventToast.add(this.eventIcon);
    this.eventText.setText(message);
    this.eventToast.setAlpha(1);
    this.scene.tweens.add({ targets: this.eventToast, alpha: 0, delay: 2700, duration: 300 });
  }
}
