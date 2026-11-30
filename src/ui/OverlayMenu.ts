import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { colors, fonts } from './theme';
import { glass, menuCard } from './menuArt';
import { mobilePanel, mobileSlider, type Slider } from './mobileMenus';

interface Item {
  label: () => string;
  choose: (direction: number) => void;
  enterOnly?: boolean;
  slider?: Slider & { label: string };
}

export function overlayMenu(scene: Phaser.Scene, title: string, items: Item[], back: () => void, message?: string, initial = 0) {
  const { width, height } = scene.scale;
  const x = width / 2, y = height / 2;
  const stride = items.length > 12 ? 40 : items.length > 8 ? 49 : 54;
  const panelHeight = Math.max(message ? 304 : 352, (message ? 170 : 120) + (items.length - 1) * stride + 53);
  const top = y - panelHeight / 2;
  scene.add.rectangle(x, y, width, height, 0x050518, 0.56).setInteractive();
  glass(scene, x, y, message ? 700 : 520, panelHeight, colors.magenta, 18, true);
  scene.add.text(x, top + 52, title.toUpperCase(), { fontFamily: fonts.display, fontSize: '32px', color: '#ffe4d3' }).setOrigin(0.5);
  scene.add.rectangle(x, top + 80, 77, 2, colors.magenta);
  if (message) {
    scene.add.text(x, top + 116, message, { fontFamily: fonts.family, fontSize: '20px', color: '#f4e9ff' }).setOrigin(0.5);
  }
  let selected = initial;
  const sliders = new Map<number, Phaser.GameObjects.Arc>();
  const rows = items.map((_, i) => {
    const row = menuCard(scene, x, top + (message ? 170 : 120) + i * stride, 408, Math.min(43, stride - 4), { fontSize: 21, accent: colors.gold });
    row.group.on('pointerover', () => { selected = i; paint(); })
      .on('pointerdown', () => { selected = i; choose(1); });
    const slider = items[i].slider;
    if (slider) mobileSlider(scene, row.group, slider.label, slider.value, (value) => { slider.set(value); paint(); }, slider);
    if (slider?.min !== undefined && slider.max !== undefined) {
      const barX = x + 214, barY = row.group.y;
      scene.add.rectangle(barX + 54, barY, 105, 6, colors.lavender, 0.46);
      const knob = scene.add.circle(barX, barY, 8, colors.gold);
      sliders.set(i, knob);
      const target = scene.add.zone(barX + 54, barY, 111, 44).setInteractive({ useHandCursor: true, draggable: true });
      const change = (pointer: Phaser.Input.Pointer) => {
        const percent = Phaser.Math.Clamp((pointer.x - barX) / 105, 0, 1);
        slider.set(slider.min! + percent * (slider.max! - slider.min!));
        paint();
      };
      target.on('pointerdown', change).on('drag', change);
    }
    return row;
  });
  mobilePanel(scene, () => [title, message].filter(Boolean).join('\n'));
  function paint() {
    rows.forEach((row, i) => {
      row.text.setText(items[i].label());
      row.select(i === selected);
      const slider = items[i].slider;
      if (slider?.min !== undefined && slider.max !== undefined) {
        sliders.get(i)?.setX(x + 214 + 105 * (slider.value() - slider.min) / (slider.max - slider.min));
      }
    });
  }
  function move(direction: number) {
    selected = (selected + direction + items.length) % items.length;
    sfx.play('move');
    paint();
  }
  function choose(direction: number, fromArrow = false) {
    if (fromArrow && items[selected].enterOnly) return;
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
  onKey('LEFT', () => choose(-1, true));
  onKey('RIGHT', () => choose(1, true));
  onKey('ENTER', (event) => { if (!event.repeat) choose(1); });
  onKey('ESC', (event) => { if (!event.repeat) back(); });
  scene.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
    switch (button.index) {
      case 12: move(-1); break;
      case 13: move(1); break;
      case 14: choose(-1, true); break;
      case 15: choose(1, true); break;
      case 0: choose(1); break;
      case 1: case 9: back(); break;
    }
  });
  paint();
}
