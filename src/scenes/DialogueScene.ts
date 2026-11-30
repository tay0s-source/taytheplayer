import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import type { Choice, Convo } from '../data/types';
import { colors, fonts, hex } from '../ui/theme';
import { bust, RYANNA_BUST, tayBust, type BustStyle } from '../ui/portraits';
import { glass, menuCard } from '../ui/menuArt';
import { settings } from '../systems/settings';
import { loadSave } from '../systems/SaveSystem';
import { sceneButton } from '../ui/sceneButton';
import { mobilePanel } from '../ui/mobileMenus';

export interface DialogueInit {
  speaker: string;
  portrait?: BustStyle;
  tay?: BustStyle;
  top?: boolean;
  leaveHint?: string;
  convo: Convo;
  reroll?: { spend(): void; charm(base: number): number };
  /** Called for each picked choice. */
  onChoice(choice: Choice): void;
  /** Called when the convo ends (`finished` false if Tay bailed with Esc). Carries any task offered. */
  onEnd(finished: boolean, task?: string): void;
}

/** Overlay dialogue panel. The Room keeps running underneath, so the husband is still a threat. */
export class DialogueScene extends Phaser.Scene {
  private init_!: DialogueInit;
  private nodeId = '';
  private sel = 0;
  private task?: string;
  private revealed = 0;
  private body_!: Phaser.GameObjects.Text;
  private cards: ReturnType<typeof menuCard>[] = [];
  private her!: ReturnType<typeof bust>;
  private tay!: ReturnType<typeof bust>;
  private panelY = 0;
  private nextBlip = 0;
  private draft?: Choice;
  private rewrite?: ReturnType<typeof sceneButton>;
  private send?: ReturnType<typeof sceneButton>;
  private draftText?: Phaser.GameObjects.Text;
  private doneButton!: Phaser.GameObjects.Container;

  constructor() { super('Dialogue'); }

  create(data: DialogueInit) {
    // Started without data (e.g. smoke test): show an empty panel and allow Esc.
    this.init_ = data?.convo ? data : {
      speaker: '...', convo: { id: 'none', start: 'a', nodes: { a: { text: '...', choices: [] } } },
      onChoice: () => {}, onEnd: () => {},
    };
    this.task = undefined;
    this.draft = this.rewrite = this.send = this.draftText = undefined;
    const { width: W, height: H } = this.scale;
    this.cards = [];
    this.nextBlip = 0;
    const top = this.panelY = this.init_.top ? 101 : H - 321;
    glass(this, W / 2, top + 138, W - 64, 276, colors.magenta, 16, true).setAlpha(0.98);
    glass(this, 116, top + 114, 140, 195, colors.purple);
    glass(this, W - 116, top + 114, 140, 195, colors.gold);
    this.tay = bust(this, 116, top + 98, { ...(this.init_.tay ?? tayBust(loadSave().look)), scale: 0.68 }).setAlpha(0.46);
    this.her = bust(this, W - 116, top + 98, { ...(this.init_.portrait ?? RYANNA_BUST), scale: 0.68 }, true);
    this.add.text(116, top + 191, 'TAY', { fontFamily: fonts.display, fontSize: '15px', color: '#d7c1ed' }).setOrigin(0.5);
    const name = this.add.text(213, top + 15, this.init_.speaker.toUpperCase(), {
      fontFamily: fonts.display, fontSize: '18px', color: '#ffd291',
    });
    this.add.rectangle(213, top + 40, Math.max(42, name.width), 2, colors.magenta).setOrigin(0);
    this.add.text(W - 213, top + 18, 'Up / Down + Enter   ·   1–3', {
      fontFamily: fonts.family, fontSize: '15px', color: '#d5c3f0',
    }).setOrigin(1, 0);
    this.body_ = this.add.text(213, top + 49, '', {
      fontFamily: fonts.family, fontSize: settings.largeText ? '29px' : '24px', color: '#fff3ec', wordWrap: { width: W - 426 },
    });
    this.add.zone(W / 2, top + 89, W - 426, 91).setInteractive()
      .on('pointerup', () => { if (this.revealed < this.node.text.length) this.revealed = this.node.text.length; });
    sceneButton(this, 116, top + 241, 140, this.init_.leaveHint === 'Gallery' ? 'Gallery' : 'Leave', () => this.close(false), 47);
    this.doneButton = sceneButton(this, W / 2, top + 176, 230, 'Continue', () => this.confirm()).group.setVisible(false);

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-ENTER', () => this.confirm());
    kb.on('keydown-SPACE', () => this.confirm());
    kb.on('keydown-ONE', () => this.pick(0));
    kb.on('keydown-TWO', () => this.pick(1));
    kb.on('keydown-THREE', () => this.pick(2));
    kb.on('keydown-R', () => this.redo());
    kb.on('keydown-ESC', (event: KeyboardEvent) => {
      event?.stopPropagation();
      if (!event?.repeat) this.close(false);
    });
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.confirm();
      else if (b.index === 2 && this.draft) this.redo();
      else if (b.index === 1) this.close(false);
    });

    this.show(this.init_.convo.start);
    mobilePanel(this, () => `${this.init_.speaker}\n${this.node.text}${this.draftText ? '\n\n' + this.draftText.text : ''}`, 'dialogue');
  }

  private get node() { return this.init_.convo.nodes[this.nodeId]; }

  private show(id: string) {
    this.nodeId = id;
    this.sel = 0;
    this.revealed = 0;
    if (this.node.task) this.task = this.node.task;
    this.cards.forEach((card) => card.group.destroy());
    this.cards = this.node.choices.map((choice, i) => {
      const card = menuCard(this, this.scale.width / 2, this.panelY + 145 + i * 48, this.scale.width - 426, 44, {
        label: (i + 1) + '   ' + choice.text, left: true, radius: 12, fontSize: settings.largeText ? 22 : 18, accent: colors.gold,
      });
      card.group.setVisible(false)
        .on('pointerover', () => { this.sel = i; this.paint(); })
        .on('pointerdown', () => this.pick(i));
      return card;
    });
    this.paint();
    this.doneButton.setVisible(false);
  }

  private paint() {
    this.cards.forEach((card, i) => card.select(i === this.sel));
  }

  private move(d: number) {
    if (this.draft) return;
    const n = this.node.choices.length;
    if (!n) return;
    this.sel = (this.sel + d + n) % n;
    sfx.play('move');
    this.paint();
  }

  private confirm() {
    if (this.draft) return this.commit(this.draft);
    if (this.revealed < this.node.text.length) { this.revealed = this.node.text.length; return; }
    if (!this.node.choices.length) return this.close(true);
    this.pick(this.sel);
  }

  private pick(i: number) {
    const c = this.node.choices[i];
    if (!c || this.draft || this.revealed < this.node.text.length) return;
    if (!this.init_.reroll) return this.commit(c);
    this.draft = c;
    const x = this.scale.width / 2;
    const charm = this.init_.reroll.charm(c.charm);
    const score = c.minigame ? 'Dance challenge' : `${charm > 0 ? '+' : ''}${charm} charm${c.noise ? ' · Loud' : ''}`;
    this.draftText = this.add.text(x, this.panelY + 157, `${c.text}\n${score}`, {
      fontFamily: fonts.family, fontSize: '22px', color: '#fff3ec', wordWrap: { width: 750 },
    }).setOrigin(0.5);
    this.send = sceneButton(this, x - 145, this.panelY + 217, 260, 'Say it   ·   Enter / A', () => this.commit(c));
    this.rewrite = sceneButton(this, x + 145, this.panelY + 217, 260, 'Take two   ·   R / X', () => this.redo());
  }

  private clearDraft() {
    this.send?.group.destroy();
    this.rewrite?.group.destroy();
    this.draftText?.destroy();
    this.draft = this.rewrite = this.send = this.draftText = undefined;
  }

  private redo() {
    if (!this.draft) return;
    this.init_.reroll?.spend();
    this.init_ = { ...this.init_, reroll: undefined };
    this.clearDraft();
  }

  private commit(c: Choice) {
    this.clearDraft();
    sfx.play('select');
    this.init_.onChoice(c);
    if (c.next) {
      this.show(c.next);
      this.tay.express(c.charm < 0 ? 'hurt' : 'smile');
      this.her.express(c.charm > 0 ? 'smile' : c.charm < 0 ? 'hurt' : 'neutral').setAlpha(0.52);
      this.tay.setAlpha(1);
      this.time.delayedCall(185, () => { this.her.setAlpha(1); this.tay.setAlpha(0.46); });
    } else this.close(true);
  }

  private close(finished: boolean) {
    this.init_.onEnd(finished, finished ? this.task : undefined);
    this.scene.stop();
  }

  update(time: number, delta: number) {
    const text = this.node.text;
    if (this.revealed < text.length) {
      this.revealed = Math.min(text.length, this.revealed + delta * 0.05);
      if (time >= this.nextBlip && /\S/.test(text[Math.floor(this.revealed)] ?? ' ')) {
        sfx.play('blip');
        this.nextBlip = time + 68;
      }
    }
    this.body_.setText(text.slice(0, Math.floor(this.revealed)));
    const done = this.revealed >= text.length;
    this.cards.forEach((card) => card.group.setVisible(done && !this.draft));
    this.doneButton.setVisible(done && !this.cards.length);
  }
}
