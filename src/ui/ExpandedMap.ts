import type Phaser from 'phaser';
import type { StageData } from '../data/types';
import type { Vec } from '../systems/detection';
import type { UnlockedSystems } from '../systems/unlocks';
import { glass } from './menuArt';
import { sceneButton } from './sceneButton';
import { colors, fonts } from './theme';

const layers = [
  ['Doors', colors.teal, 'doors'], ['Hiding spots', colors.magenta], ['Evidence', colors.lavender, 'evidence'],
  ['Props', 0xffad69, 'disguise'], ['Exits', colors.gold], ['Husband route', colors.red],
] as const;

interface MapState {
  doors: Vec[];
  spots: readonly Vec[];
  evidence: Vec[];
  props: Vec[];
  exits: readonly Vec[];
  route: readonly Vec[];
  tay: Vec;
  husband?: Vec;
  phase: string;
}

export class ExpandedMap {
  private readonly panel: Phaser.GameObjects.Container;
  private readonly route: Phaser.GameObjects.Graphics;
  private readonly phase: Phaser.GameObjects.Text;
  private readonly scale: number;
  private readonly origin: Vec;
  private next = 0;

  constructor(scene: Phaser.Scene, room: StageData['room'], rects: readonly { x: number; y: number; w: number; h: number }[],
    available: UnlockedSystems) {
    this.scale = Math.min(880 / room.width, 429 / room.height);
    this.origin = { x: (1280 - room.width * this.scale) / 2, y: 148 + (429 - room.height * this.scale) / 2 };
    const veil = scene.add.rectangle(640, 360, 1280, 720, 0x0c0a20, 0.78).setInteractive();
    const frame = glass(scene, 640, 361, 1010, 621, colors.teal, 22);
    const label = scene.add.text(186, 76, 'ROOM MAP', { fontFamily: fonts.display, fontSize: '34px', color: '#e6fff4' });
    this.phase = scene.add.text(187, 121, '', { fontFamily: fonts.family, fontSize: '18px', color: '#f2dcff' });
    const walls = scene.add.graphics().fillStyle(0x110d25)
      .fillRect(this.origin.x, this.origin.y, room.width * this.scale, room.height * this.scale)
      .fillStyle(0x74648b, 0.78);
    for (const r of rects) walls.fillRect(this.origin.x + r.x * this.scale, this.origin.y + r.y * this.scale, r.w * this.scale, r.h * this.scale);
    this.route = scene.add.graphics();
    const close = sceneButton(scene, 1030, 105, 144, 'Close map', () => this.toggle());
    const legend = layers.filter(([, , feature]) => !feature || available.has(feature))
      .map(([name, color], index) => scene.add.text(193 + index * 150, 601, name, {
        fontFamily: fonts.family, fontSize: '19px', color: '#' + color.toString(16).padStart(6, '0'),
      }));
    this.panel = scene.add.container(0, 0, [veil, frame, label, this.phase, walls, this.route, close.group, ...legend])
      .setDepth(62).setVisible(false);
  }

  get visible() { return this.panel.visible; }

  toggle() {
    this.panel.setVisible(!this.visible);
    this.next = 0;
  }

  update(now: number, state: () => MapState) {
    if (!this.visible || now < this.next) return;
    this.next = now + 125;
    const current = state();
    this.phase.setText(current.phase);
    const x = (point: Vec) => this.origin.x + point.x * this.scale;
    const y = (point: Vec) => this.origin.y + point.y * this.scale;
    const view = this.route.clear().lineStyle(3, colors.red, 0.72);
    for (let i = 1; i < current.route.length; i++) {
      const a = current.route[i - 1], b = current.route[i];
      view.lineBetween(x(a), y(a), x(b), y(b));
    }
    const points = [current.doors, current.spots, current.evidence, current.props, current.exits, current.husband ? [current.husband] : []];
    points.forEach((group, index) => {
      view.fillStyle(layers[index][1], 1);
      group.forEach((point) => view.fillCircle(x(point), y(point), 5));
    });
    view.fillStyle(0xffffff).fillCircle(x(current.tay), y(current.tay), 6);
  }
}
