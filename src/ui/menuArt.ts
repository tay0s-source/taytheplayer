import Phaser from 'phaser';
import { mobileControl } from './mobileMenus';
import { colors, fonts, hex } from './theme';
import { settings } from '../systems/settings';

export function glass(scene: Phaser.Scene, x: number, y: number, w: number, h: number,
  accent: number = colors.magenta, radius = 15, selected = false) {
  const key = ['glass', w, h, accent, radius, selected].join('-');
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, w + 28, h + 28)!;
    const c = texture.context;
    const tint = hex(accent);
    const path = () => { c.beginPath(); c.roundRect(14, 14, w, h, radius); };
    c.shadowBlur = 13; c.shadowOffsetY = 4; c.shadowColor = '#080614ca';
    c.fillStyle = '#0e0d25'; path(); c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    const color = c.createLinearGradient(0, 14, 0, 14 + h);
    color.addColorStop(0, selected ? '#47253f' : '#2d244d');
    color.addColorStop(0.43, selected ? '#2a1638' : '#211a39');
    color.addColorStop(1, '#100f26');
    c.fillStyle = color; path(); c.fill();
    c.shadowBlur = selected ? 8 : 4; c.shadowColor = tint;
    c.strokeStyle = tint + (selected ? 'e8' : '99'); c.lineWidth = selected ? 1.8 : 1.1;
    path(); c.stroke(); c.shadowBlur = 0;
    c.strokeStyle = '#fff0f42b'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(14 + radius, 16); c.lineTo(14 + w - radius, 16); c.stroke();
    texture.refresh();
  }
  return scene.add.image(x, y, key);
}

export function menuCard(scene: Phaser.Scene, x: number, y: number, w: number, h: number,
  options: { label?: string; fontSize?: number; display?: boolean; left?: boolean; radius?: number; accent?: number } = {}) {
  const accent = options.accent ?? colors.magenta;
  const cool = glass(scene, 0, 0, w, h, colors.purple, options.radius ?? 12);
  const hot = glass(scene, 0, 0, w, h, accent, options.radius ?? 12, true).setAlpha(0);
  const text = scene.add.text(options.left ? -w / 2 + 16 : 0, 0, options.label ?? '', {
    fontFamily: options.display ? fonts.display : fonts.family,
    fontSize: (options.fontSize ?? 20) + 'px', color: hex(colors.lavender),
  }).setOrigin(options.left ? 0 : 0.5, 0.5);
  const group = scene.add.container(x, y, [cool, hot, text]).setSize(w, h).setInteractive({ useHandCursor: true });
  let selected = false;
  let scale: Phaser.Tweens.Tween | undefined;
  const animate = (value: number) => {
    scale?.stop();
    if (settings.reducedMotion) { group.setScale(1); return; }
    scale = scene.tweens.add({ targets: group, scale: value, duration: 120, ease: 'Quad.Out' });
  };
  group.on('pointerdown', () => animate(0.97));
  group.on('pointerup', () => animate(selected ? 1.025 : 1));
  group.on('pointerout', () => animate(selected ? 1.025 : 1));
  mobileControl(scene, group, () => text.text, () => {
    group.emit('pointerdown');
    if (group.scene) group.emit('pointerup');
  });
  return {
    group, text,
    select(on: boolean) {
      if (selected === on) return;
      selected = on;
      hot.setAlpha(on ? 1 : 0);
      text.setColor(hex(on ? colors.gold : colors.lavender));
      animate(on ? 1.025 : 1);
    },
  };
}
