import Phaser from 'phaser';
import { colors, fonts, hex } from './theme';

const hints = {
  move: 'Move with WASD or the left stick. Hold C / X to sneak.',
  woman: 'Press E / A to talk. Smooth lines raise charm.',
  hiding: 'Press E / A to hide. More stars mean a safer spot.',
  cuddle: 'At 50% charm, press E / A by the bed to invite her to cuddle. Watch for creaks!',
  arrival: 'He’s home! Stay clear of his vision cone.',
  suspicious: 'Suspicious! Break line of sight and keep quiet.',
  lamp: 'Press E / A to switch off the lamp and blend into the dark.',
  throw: 'Press Q / Y to throw a distraction in the direction you face.',
};

export class TutorialToast {
  private seen = new Set<keyof typeof hints>();
  private pending: string[] = [];
  private text: Phaser.GameObjects.Text;
  private remaining = 0;

  constructor(scene: Phaser.Scene) {
    this.text = scene.add.text(scene.scale.width / 2, 177, '', {
      fontFamily: fonts.family, fontSize: '18px', color: hex(colors.lavender),
      backgroundColor: '#0b0f2a', padding: { x: 12, y: 7 },
    }).setOrigin(0.5).setDepth(41).setVisible(false);
  }

  show(key: keyof typeof hints) {
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.pending.push(hints[key]);
  }

  update(delta: number) {
    this.remaining -= delta;
    if (this.remaining > 0) return;
    const next = this.pending.shift();
    this.text.setText(next ?? '').setVisible(!!next);
    if (next) this.remaining = 3200;
  }
}
