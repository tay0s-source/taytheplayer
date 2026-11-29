import Phaser from 'phaser';
import { settings } from '../systems/settings';
import { sfx } from '../systems/audio';
import data from '../data/ryanna.json';
import { RyannaData, clampTrust, isGoodEnding, stealthTrust } from '../systems/trust';
import { bust, RYANNA_BUST, TAY_BUST } from '../ui/portraits';
import { colors, fonts, hex } from '../ui/theme';
import type { DialogueInit } from './DialogueScene';

const D = data as unknown as RyannaData;

export interface RyannaState { part: number; trust: number }

/** Final chapter: earn Ryanna's trust across dates, honesty and one stealth twist. */
export class RyannaScene extends Phaser.Scene {
  private st!: RyannaState;
  private bar!: Phaser.GameObjects.Graphics;
  private trustText!: Phaser.GameObjects.Text;
  private her!: Phaser.GameObjects.Container;

  constructor() { super('Ryanna'); }

  create(init: { fresh?: boolean; fromStealth?: { bluffs: number; distractions: number } }) {
    let st = this.registry.get('ryanna') as RyannaState | undefined;
    if (init?.fresh || !st) st = { part: 0, trust: D.startTrust };
    this.st = st;
    let stealthNote = '';
    if (init?.fromStealth) {
      const d = stealthTrust(D, init.fromStealth.bluffs, init.fromStealth.distractions);
      st.trust = clampTrust(st.trust + d);
      st.part = D.parts.findIndex((p) => p.type === 'stealth') + 1;
      stealthNote = d > 0 ? 'You kept it clean. Trust +' + d : `She heard about the lies and tricks. Trust ${d}`;
    }
    this.registry.set('ryanna', st);

    if (st.part >= D.parts.length) {
      this.scene.start('Ending', { good: isGoodEnding(D, st.trust), trust: st.trust });
      return;
    }
    const part = D.parts[st.part];
    this.drawBackdrop(part.scene ?? 'party');

    this.bar = this.add.graphics().setDepth(30);
    this.trustText = this.add.text(this.scale.width / 2, 26, '', {
      fontFamily: fonts.family, fontSize: '18px', fontStyle: 'bold', color: hex(colors.gold),
    }).setOrigin(0.5).setDepth(30);
    this.drawTrust();

    this.add.existing(bust(this, 380, 330, { ...TAY_BUST, scale: 1.2 }));
    this.her = bust(this, 900, 330, { ...RYANNA_BUST, scale: 1.2 });
    this.tweens.add({ targets: this.her, y: 324, yoyo: true, repeat: -1, duration: 1600, ease: 'Sine.InOut' });

    const { width: W, height: H } = this.scale;
    const card = this.add.container(0, 0).setDepth(40);
    card.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7));
    card.add(this.add.text(W / 2, H / 2 - 40, part.title, {
      fontFamily: fonts.family, fontSize: '46px', fontStyle: 'bold', color: hex(colors.magenta),
    }).setOrigin(0.5));
    const sub = stealthNote || part.intro || '';
    card.add(this.add.text(W / 2, H / 2 + 40, sub, {
      fontFamily: fonts.family, fontSize: '20px', color: '#ffffff', align: 'center', wordWrap: { width: 760 },
    }).setOrigin(0.5));

    const begin = () => {
      this.tweens.add({ targets: card, alpha: 0, duration: 400, onComplete: () => card.destroy() });
      if (part.type === 'stealth') this.scene.start('Room', { stageId: part.stageId });
      else this.talk();
    };
    if (part.type === 'stealth') {
      card.add(this.add.text(W / 2, H / 2 + 140, 'Enter: go', {
        fontFamily: fonts.family, fontSize: '18px', color: hex(colors.gold),
      }).setOrigin(0.5));
      this.input.keyboard?.once('keydown-ENTER', begin);
      this.input.gamepad?.once('down', begin);
    } else {
      this.time.delayedCall(stealthNote ? 2600 : 1600, begin);
    }
    this.input.keyboard?.on('keydown-ESC', () => { if (!this.scene.isActive('Dialogue')) this.scene.start('StageSelect'); });
  }

  private talk() {
    const part = D.parts[this.st.part];
    const init: DialogueInit = {
      speaker: 'Ryanna',
      convo: part.convo!,
      onChoice: (c) => {
        this.st.trust = clampTrust(this.st.trust + c.charm);
        this.drawTrust();
        this.react(c.charm);
        sfx.play(c.charm > 0 ? 'charm' : c.charm < 0 ? 'oops' : 'select');
      },
      onEnd: (finished) => {
        if (!finished) { this.time.delayedCall(500, () => this.talk()); return; }
        this.st.part++;
        this.registry.set('ryanna', this.st);
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.time.delayedCall(520, () => this.scene.restart({}));
      },
    };
    this.scene.launch('Dialogue', init);
    this.scene.bringToTop('Dialogue');
  }

  private react(delta: number) {
    const x = this.her.x, y = this.her.y - 160;
    if (delta > 0) {
      for (let i = 0; i < Math.ceil(delta / 4); i++) {
        const h = this.add.text(x + Phaser.Math.Between(-40, 40), y, '♥', {
          fontFamily: fonts.family, fontSize: '28px', color: hex(colors.magenta),
        }).setOrigin(0.5).setDepth(25);
        this.tweens.add({ targets: h, y: y - 80, alpha: 0, duration: 1000, delay: i * 80, onComplete: () => h.destroy() });
      }
    } else if (delta < 0) {
      const t = this.add.text(x, y, delta <= -10 ? '💔' : '...', { fontSize: '40px' }).setOrigin(0.5).setDepth(25);
      this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
      if (settings.shake) this.cameras.main.shake(150, 0.004);
      this.tweens.add({ targets: this.her, x: x + 30, duration: 200, yoyo: true });
    }
  }

  private drawTrust() {
    const W = this.scale.width, w = 420, x = W / 2 - w / 2, y = 44;
    const goal = D.goodEndingTrust / 100;
    this.bar.clear()
      .fillStyle(0x000000, 0.6).fillRoundedRect(x - 3, y - 3, w + 6, 20, 6)
      .fillStyle(colors.gold, 1).fillRoundedRect(x, y, (this.st.trust / 100) * w, 14, 4)
      .fillStyle(0xffffff, 0.9).fillRect(x + goal * w - 1, y - 6, 3, 26);
    this.trustText.setText(`RYANNA'S TRUST  ${Math.round(this.st.trust)}%`);
  }

  private drawBackdrop(kind: string) {
    const { width: W, height: H } = this.scale;
    const g = this.add.graphics();
    if (kind === 'gallery') {
      g.fillStyle(0x2a1f3a).fillRect(0, 0, W, H).fillStyle(0x1a1228).fillRect(0, H - 160, W, 160);
      const frames = [[120, 120, 160, 120, 0x7b2cff], [520, 100, 220, 150, 0xff3fa4], [1000, 130, 150, 110, 0x3ddcc4]];
      for (const [x, y, w, h, c] of frames) {
        g.fillStyle(colors.gold).fillRect(x - 8, y - 8, w + 16, h + 16).fillStyle(c).fillRect(x, y, w, h);
        this.add.circle(x + w / 2, y - 20, 120, 0xfff2c0, 0.08).setBlendMode(Phaser.BlendModes.ADD);
      }
    } else if (kind === 'dinner') {
      g.fillGradientStyle(0x1a0f2a, 0x1a0f2a, 0x0b0f2a, 0x0b0f2a, 1).fillRect(0, 0, W, H);
      g.fillStyle(0x0a0820).fillRect(440, 60, 400, 180);
      for (let i = 0; i < 40; i++) g.fillStyle(colors.gold, 0.6).fillRect(450 + (i * 37) % 380, 80 + (i * 53) % 150, 4, 6);
      g.fillStyle(0x3a1f2a).fillEllipse(W / 2, H - 120, 760, 160);
      for (const cx of [560, 720]) {
        g.fillStyle(0xf5e6c8).fillRect(cx - 5, H - 200, 10, 40);
        const flame = this.add.circle(cx, H - 208, 8, colors.gold).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: flame, scale: 1.3, alpha: 0.7, yoyo: true, repeat: -1, duration: 220 + cx % 90 });
      }
    } else {
      g.fillGradientStyle(colors.navy, colors.navy, colors.deepPurple, colors.deepPurple, 1).fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) g.fillStyle(0xffffff, 0.5).fillCircle((i * 97) % W, (i * 41) % 260, 1.5);
      for (let x = 0; x < W; x += 70) g.fillStyle(0x0a0820).fillRect(x, H - 120 - ((x * 7) % 140), 60, 300);
      g.lineStyle(4, colors.gold, 0.7).lineBetween(0, H - 140, W, H - 140);
    }
  }
}
