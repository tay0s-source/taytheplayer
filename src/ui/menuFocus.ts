import type Phaser from 'phaser';
import { ownKey } from './playerKeys';
import { sfx } from '../systems/audio';

type Card = { select(active: boolean): void; group: Phaser.GameObjects.Container };
type Action = { card: Card; run(): void };

export function menuFocus(scene: Phaser.Scene, actions: Action[], columns = 1, back?: () => void, initial = 0) {
  let selected = initial;
  const paint = () => actions.forEach(({ card }, i) => card.select(i === selected));
  const move = (by: number) => {
    selected = (selected + by + actions.length) % actions.length;
    sfx.play('move');
    paint();
  };
  const use = () => actions[selected]?.run();
  actions.forEach(({ card }, i) => card.group.on('pointerover', () => { selected = i; paint(); }));
  scene.input.keyboard?.on('keydown-LEFT', () => move(-1)).on('keydown-RIGHT', () => move(1))
    .on('keydown-UP', () => move(-columns)).on('keydown-DOWN', () => move(columns))
    .on('keydown-ENTER', ownKey(use)).on('keydown-ESC', ownKey(() => back?.()));
  scene.input.gamepad?.on('down', (pad: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => {
    if (pad === scene.input.gamepad?.pad2) return;
    if (b.index === 14) move(-1);
    if (b.index === 15) move(1);
    if (b.index === 12) move(-columns);
    if (b.index === 13) move(columns);
    if (b.index === 0) use();
    if (b.index === 1) back?.();
  });
  paint();
}
