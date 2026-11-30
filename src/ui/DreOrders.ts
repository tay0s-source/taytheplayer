import type Phaser from 'phaser';
import { sceneButton } from './sceneButton';
import { glass } from './menuArt';
import { colors } from './theme';
import type { DreCommand } from '../systems/wingmanAI';

const orders: { action: DreCommand; label: string; x: number; y: number }[] = [
  { action: 'distract', label: 'Distract now', x: 640, y: 280 },
  { action: 'hold', label: 'Hold position', x: 470, y: 360 },
  { action: 'cover', label: 'Cover me', x: 810, y: 360 },
  { action: 'home', label: 'Go home', x: 640, y: 440 },
];

export class DreOrders {
  private readonly panel: Phaser.GameObjects.Container;
  private readonly cards: ReturnType<typeof sceneButton>[];
  private selected = 0;

  constructor(scene: Phaser.Scene, choose: (command: DreCommand) => void) {
    const panel = glass(scene, 640, 360, 600, 270, colors.teal, 22);
    this.cards = orders.map(({ action, label, x, y }) => sceneButton(scene, x, y, 172, label, () => {
      this.panel.setVisible(false);
      choose(action);
    }));
    this.panel = scene.add.container(0, 0, [panel, ...this.cards.map((card) => card.group)]).setDepth(61).setVisible(false);
  }

  get visible() { return this.panel.visible; }
  toggle() { this.panel.setVisible(!this.panel.visible); this.cards[this.selected].select(true); }
  move(direction: number) {
    this.cards[this.selected].select(false);
    this.selected = (this.selected + direction + orders.length) % orders.length;
    this.cards[this.selected].select(true);
  }
  pick() { this.cards[this.selected].group.emit('pointerup'); }
}
