import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import type { Choice, Convo } from '../data/types';
import { colors, fonts, hex } from '../ui/theme';

export interface DialogueInit {
  speaker: string;
  convo: Convo;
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
  private choiceTexts: Phaser.GameObjects.Text[] = [];

  constructor() { super('Dialogue'); }

  create(data: DialogueInit) {
    // Started without data (e.g. smoke test): show an empty panel and allow Esc.
    this.init_ = data?.convo ? data : {
      speaker: '...', convo: { id: 'none', start: 'a', nodes: { a: { text: '...', choices: [] } } },
      onChoice: () => {}, onEnd: () => {},
    };
    this.task = undefined;
    const { width: W, height: H } = this.scale;
    const top = H - 230;
    this.add.rectangle(W / 2, top + 110, W - 80, 210, colors.navy, 0.94).setStrokeStyle(2, colors.magenta, 0.9);
    this.add.text(70, top + 14, this.init_.speaker.toUpperCase(), {
      fontFamily: fonts.family, fontSize: '18px', fontStyle: 'bold', color: hex(colors.magenta),
    });
    this.add.text(W - 70, top + 14, 'Up/Down + Enter  |  1-3  |  Esc: walk away', {
      fontFamily: fonts.family, fontSize: '13px', color: '#9a8cc9',
    }).setOrigin(1, 0);
    this.body_ = this.add.text(70, top + 44, '', {
      fontFamily: fonts.family, fontSize: '22px', color: '#ffffff', wordWrap: { width: W - 160 },
    });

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
    kb.on('keydown-ESC', () => this.close(false));
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) this.move(-1);
      else if (b.index === 13) this.move(1);
      else if (b.index === 0) this.confirm();
      else if (b.index === 1) this.close(false);
    });

    this.show(this.init_.convo.start);
  }

  private get node() { return this.init_.convo.nodes[this.nodeId]; }

  private show(id: string) {
    this.nodeId = id;
    this.sel = 0;
    this.revealed = 0;
    if (this.node.task) this.task = this.node.task;
    this.choiceTexts.forEach((t) => t.destroy());
    const top = this.scale.height - 230;
    this.choiceTexts = this.node.choices.map((c, i) =>
      this.add.text(90, top + 112 + i * 32, `${i + 1}. ${c.text}`, {
        fontFamily: fonts.family, fontSize: '19px', color: '#c9b8ff',
      }).setInteractive({ useHandCursor: true })
        .on('pointerover', () => { this.sel = i; this.paint(); })
        .on('pointerdown', () => this.pick(i))
        .setVisible(false));
    this.paint();
  }

  private paint() {
    this.choiceTexts.forEach((t, i) => t.setColor(i === this.sel ? hex(colors.gold) : '#c9b8ff')
      .setText(`${i === this.sel ? '>' : ' '} ${i + 1}. ${this.node.choices[i].text}`));
  }

  private move(d: number) {
    const n = this.node.choices.length;
    if (!n) return;
    this.sel = (this.sel + d + n) % n;
    sfx.play('move');
    this.paint();
  }

  private confirm() {
    if (this.revealed < this.node.text.length) { this.revealed = this.node.text.length; return; }
    if (!this.node.choices.length) return this.close(true);
    this.pick(this.sel);
  }

  private pick(i: number) {
    const c = this.node.choices[i];
    if (!c || this.revealed < this.node.text.length) return;
    sfx.play('select');
    this.init_.onChoice(c);
    if (c.next) this.show(c.next);
    else this.close(true);
  }

  private close(finished: boolean) {
    this.init_.onEnd(finished, finished ? this.task : undefined);
    this.scene.stop();
  }

  update(_t: number, delta: number) {
    const text = this.node.text;
    if (this.revealed < text.length) {
      this.revealed = Math.min(text.length, this.revealed + delta * 0.05);
    }
    this.body_.setText(text.slice(0, Math.floor(this.revealed)));
    const done = this.revealed >= text.length;
    this.choiceTexts.forEach((t) => t.setVisible(done));
  }
}
