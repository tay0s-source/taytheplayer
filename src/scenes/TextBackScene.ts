import Phaser from 'phaser';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { optionsFor, replyOptions, replyResult, replyWindow } from '../systems/textBack';
import { menuFocus } from '../ui/menuFocus';
import { returnTo } from '../ui/menuParent';
import { mobilePanel } from '../ui/mobileMenus';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts } from '../ui/theme';
import { glass } from '../ui/menuArt';

interface TextBackInit {
  parent?: string;
  stage: string;
  order: number;
  sender: string;
  message: string;
  id: string;
}

export class TextBackScene extends Phaser.Scene {
  constructor() { super('TextBack'); }
  create(init: TextBackInit) {
    this.add.rectangle(640, 360, 1280, 720, 0x090719, 0.94).setInteractive();
    glass(this, 640, 360, 740, 612, colors.magenta, 24);
    this.add.text(321, 100, init.sender, { fontFamily: fonts.display, fontSize: '32px', color: '#ffd9ed' });
    const copy = this.add.text(321, 172, init.sender + ' is typing…', {
      fontFamily: fonts.family, fontSize: '26px', color: '#fff4ea', wordWrap: { width: 638 },
    });
    const time = this.add.text(321, 263, '', { fontFamily: fonts.family, fontSize: '21px', color: '#ffdb91' });
    mobilePanel(this, () => init.sender + '\n' + copy.text + '\n' + time.text);
    const back = () => returnTo(this, init.parent, 'StageSelect');
    let ready = false;
    let done = false;
    const window = replyWindow(init.order);
    let startedAt = 0;
    const choose = (charm: number) => {
      if (done) return;
      done = true;
      const save = loadSave();
      if (!save.repliedTexts.includes(init.id)) {
        save.repliedTexts.push(init.id);
        save.replyCharm[init.stage] = charm;
        writeSave(save);
      }
      this.scene.restart({ ...init });
    };
    const close = () => done || !ready ? back() : choose(-10);
    const current = loadSave();
    if (current.repliedTexts.includes(init.id)) {
      copy.setText(init.message);
      const bonus = current.replyCharm[init.stage];
      time.setText(bonus === undefined ? 'Conversation complete' : `${bonus >= 0 ? '+' : ''}${bonus} charm next visit`);
      menuFocus(this, [{ card: sceneButton(this, 640, 574, 250, 'Back to Messages', back), run: back }], 1, back);
      return;
    }
    const replies = optionsFor(init.order).map((option, i) => {
      const run = () => { if (ready) choose(replyResult(this.time.now - startedAt, window, replyOptions.indexOf(option)) ?? -10); };
      const card = sceneButton(this, 640, 332 + i * 65, 610, option.text, run);
      card.group.setVisible(false);
      return { card, run };
    });
    menuFocus(this, [...replies, { card: sceneButton(this, 640, 604, 250, 'Leave on read', close), run: close }], 1, close);
    this.time.delayedCall(600, () => {
      ready = true;
      startedAt = this.time.now;
      copy.setText(init.message);
      replies.forEach(({ card }) => card.group.setVisible(true));
      const tick = () => time.setText(`Reply in ${Math.max(0, Math.ceil((startedAt + window - this.time.now) / 1000))}s`);
      tick();
      this.time.addEvent({ delay: 200, loop: true, callback: tick });
      this.time.delayedCall(window, () => choose(-10));
    });
  }
}
