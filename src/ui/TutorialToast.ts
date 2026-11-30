import Phaser from 'phaser';
import { colors, fonts, hex } from './theme';
import { keyLabel, settings } from '../systems/settings';

const hints = {
  move: () => {
    const { up, left, down, right, sneak } = settings.bindings;
    return `Move with ${[up, left, down, right].map(keyLabel).join(' ')} or the left stick. ${keyLabel(sneak)} / X to sneak.`;
  },
  woman: () => `${keyLabel(settings.bindings.use)} / A or tap Use to talk. Smooth lines raise charm.`,
  hiding: () => `${keyLabel(settings.bindings.use)} / A or tap Use to hide. More stars mean a safer spot.`,
  cuddle: () => 'At 50% charm, use the bed to invite her to cuddle. Watch for creaks!',
  arrival: 'He’s home! Stay clear of his vision cone.',
  ally: () => `${keyLabel(settings.bindings.ally)} / RB or tap Ask her when you need cover.`,
  suspicious: 'Suspicious! Break line of sight and keep quiet.',
  lamp: 'Use a lamp to switch it off and blend into the dark.',
  throw: () => `${keyLabel(settings.bindings.throw)} / Y or tap Throw to toss a distraction in the direction you face.`,
};

export class TutorialToast {
  private seen = new Set<keyof typeof hints>();
  private pending: string[] = [];
  private text: Phaser.GameObjects.Text;
  private remaining = 0;

  constructor(scene: Phaser.Scene) {
    this.text = scene.add.text(scene.scale.width / 2, 238, '', {
      fontFamily: fonts.family, fontSize: '18px', color: hex(colors.lavender),
      backgroundColor: '#0b0f2a', padding: { x: 12, y: 7 },
    }).setOrigin(0.5).setDepth(41).setVisible(false);
  }

  show(key: keyof typeof hints) {
    if (this.seen.has(key)) return;
    this.seen.add(key);
    const hint = hints[key];
    this.pending.push(typeof hint === 'function' ? hint() : hint);
  }

  update(delta: number) {
    this.remaining -= delta;
    if (this.remaining > 0) return;
    const next = this.pending.shift();
    this.text.setText(next ?? '').setVisible(!!next);
    this.text.setFontSize(settings.largeText ? 22 : 18);
    if (next) this.remaining = 3200;
  }
}
