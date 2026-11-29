import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { colors, fonts } from './theme';
import { glass, menuCard } from './menuArt';

interface Item { label: () => string; choose: (direction: number) => void }

export function overlayMenu(scene: Phaser.Scene, title: string, items: Item[], back: () => void) {
  const { width, height } = scene.scale;
  const x = width / 2, y = height / 2;
  scene.add.rectangle(x, y, width, height, 0x050518, 0.56).setInteractive();
  glass(scene, x, y, 520, 352, colors.magenta, 18, true);
  scene.add.text(x, y - 124, title.toUpperCase(), { fontFamily: fonts.display, fontSize: '32px', color: '#ffe4d3' }).setOrigin(0.5);
  scene.add.rectangle(x, y - 96, 77, 2, colors.magenta);
  let selected = 0;
  const rows = items.map((_, i) => {
    const row = menuCard(scene, x, y - 56 + i * 54, 408, 43, { fontSize: 21, accent: colors.gold });
    row.group.on('pointerover', () => { selected = i; paint(); })
      .on('pointerdown', () => { selected = i; choose(1); });
    return row;
  });
  function paint() {
    rows.forEach((row, i) => { row.text.setText(items[i].label()); row.select(i === selected); });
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
  const onKey = (key: string, action: (event: KeyboardEvent) => void) => {
    keys.on('keydown-' + key, (event: KeyboardEvent) => {
      // A key can remain queued when the next event arrives before the next frame.
      event.stopPropagation();
      action(event);
    });
  };
  onKey('UP', () => move(-1));
  onKey('DOWN', () => move(1));
  onKey('LEFT', () => choose(-1));
  onKey('RIGHT', () => choose(1));
  onKey('ENTER', () => choose(1));
  onKey('ESC', (event) => { if (!event.repeat) back(); });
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
