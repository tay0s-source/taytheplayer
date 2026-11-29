import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { colors, fonts, hex } from './theme';

interface Item { label: () => string; choose: (direction: number) => void }

export function overlayMenu(scene: Phaser.Scene, title: string, items: Item[], back: () => void) {
  const { width, height } = scene.scale;
  const x = width / 2, y = height / 2;
  scene.add.rectangle(x, y, width, height, 0x050518, 0.56).setInteractive();
  scene.add.rectangle(x, y, 480, 340, colors.navy, 0.98).setStrokeStyle(2, colors.magenta);
  scene.add.text(x, y - 123, title, { fontFamily: fonts.display, fontSize: '32px', color: hex(colors.magenta) }).setOrigin(0.5);
  let selected = 0;
  const rows = items.map((_, i) => scene.add.text(x, y - 56 + i * 48, '', {
    fontFamily: fonts.family, fontSize: '24px',
  }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    .on('pointerover', () => { selected = i; paint(); })
    .on('pointerdown', () => { selected = i; choose(1); }));
  function paint() {
    rows.forEach((row, i) => row.setText(items[i].label()).setColor(hex(i === selected ? colors.gold : colors.lavender)));
  }
  function move(direction: number) {
    selected = (selected + direction + items.length) % items.length;
    sfx.play('move');
    paint();
  }
  function choose(direction: number) {
    items[selected].choose(direction);
    sfx.play('select');
    paint();
  }
  const keys = scene.input.keyboard!;
  keys.on('keydown-UP', () => move(-1));
  keys.on('keydown-DOWN', () => move(1));
  keys.on('keydown-LEFT', () => choose(-1));
  keys.on('keydown-RIGHT', () => choose(1));
  keys.on('keydown-ENTER', () => choose(1));
  keys.on('keydown-ESC', (event: KeyboardEvent) => { if (!event.repeat) back(); });
  scene.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
    switch (button.index) {
      case 12: move(-1); break;
      case 13: move(1); break;
      case 14: choose(-1); break;
      case 0: case 15: choose(1); break;
      case 1: case 9: back(); break;
    }
  });
  paint();
}
