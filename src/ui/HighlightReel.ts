import type Phaser from 'phaser';
import type { RoomData } from '../data/types';
import { highlightFrame } from '../systems/highlightReel';
import type { ReplayData } from '../systems/replay';
import { settings } from '../systems/settings';
import { sceneButton } from './sceneButton';
import { colors } from './theme';

const labels = { panic: 'SMOOTH ESCAPE', chase: 'THE CHASE', near: 'NEAR MISS', spotted: 'SPOTTED', clear: 'THE EXIT' };
const width = 276, height = 156;

function paint(ctx: CanvasRenderingContext2D, room: RoomData, run: ReplayData, elapsed: number, offset = 0) {
  const frame = highlightFrame(run, elapsed);
  const scale = Math.min((width - 18) / room.width, (height - 28) / room.height);
  const x = (point: { x: number }) => offset + (width - room.width * scale) / 2 + point.x * scale;
  const y = (point: { y: number }) => 4 + point.y * scale;
  ctx.fillStyle = '#100e24';
  ctx.fillRect(offset, 0, width, height);
  ctx.fillStyle = '#332846';
  ctx.fillRect(x({ x: 0 }), 4, room.width * scale, room.height * scale);
  ctx.fillStyle = '#655577';
  for (const item of room.furniture) ctx.fillRect(x(item), y(item), item.w * scale, item.h * scale);
  const dot = (point: { x: number; y: number }, rgb: string) => {
    ctx.fillStyle = rgb;
    ctx.beginPath();
    ctx.arc(x(point), y(point), 4, 0, Math.PI * 2);
    ctx.fill();
  };
  if (!frame.away) {
    ctx.beginPath();
    ctx.moveTo(x(frame.husband), y(frame.husband));
    ctx.arc(x(frame.husband), y(frame.husband), 41, frame.facing - 0.53, frame.facing + 0.53);
    ctx.closePath();
    ctx.fillStyle = '#ff78664a';
    ctx.fill();
    dot(frame.husband, '#ff7867');
  }
  room.exits.forEach((point) => dot(point, '#ffd989'));
  dot(frame.tay, '#b5ffe4');
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#ffdfbb';
  ctx.fillText(labels[frame.event as keyof typeof labels] ?? 'CLOSE CALL', offset + 10, height - 9);
}

export function highlightReel(scene: Phaser.Scene, room: RoomData, run: ReplayData, x: number, y: number, stageId: string) {
  const key = 'results-highlight';
  scene.textures.removeKey(key);
  const texture = scene.textures.createCanvas(key, width, height)!;
  scene.add.rectangle(x, y, width + 12, height + 12, colors.navy, 0.95).setStrokeStyle(1, colors.teal);
  const preview = scene.add.image(x, y, key);
  const expanded = sceneButton(scene, x, y - 106, 188, 'Highlight reel', () => {
    const fullscreen = preview.displayWidth === width;
    preview.setDisplaySize(width * (fullscreen ? 2.6 : 1), height * (fullscreen ? 2.6 : 1))
      .setPosition(fullscreen ? 640 : x, fullscreen ? 335 : y).setDepth(fullscreen ? 69 : 0);
    expanded.text.setText(fullscreen ? 'Close reel' : 'Highlight reel');
    expanded.group.setDepth(70);
  }, 40);
  const file = () => {
    const strip = document.createElement('canvas');
    strip.width = width * 5;
    strip.height = height;
    const ctx = strip.getContext('2d')!;
    for (let i = 0; i < 5; i++) paint(ctx, room, run, 400 + i * 1000, i * width);
    const binary = atob(strip.toDataURL('image/png').split(',')[1]);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new File([bytes], `tay-${stageId}-highlights.png`, { type: 'image/png' });
  };
  const save = () => {
    const clip = file();
    const url = URL.createObjectURL(clip);
    const link = document.createElement('a');
    link.href = url;
    link.download = clip.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  sceneButton(scene, x, y + 107, 122, 'Save reel', save, 45).group.setDepth(70);
  if (navigator.share) sceneButton(scene, x, y + 163, 122, 'Share reel', () => {
    const share = { files: [file()], title: 'TayThePlayer highlight reel' };
    if (!navigator.canShare || navigator.canShare(share)) void navigator.share(share).catch(() => {});
    else save();
  }, 45).group.setDepth(70);
  const render = (elapsed: number) => {
    paint(texture.context, room, run, elapsed);
    texture.refresh();
  };
  render(0);
  if (!settings.reducedMotion) {
    const start = scene.time.now;
    scene.time.addEvent({ delay: 67, loop: true, callback: () => render(scene.time.now - start) });
  }
  scene.events.once('shutdown', () => scene.textures.removeKey(key));
}
