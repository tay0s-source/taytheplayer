import Phaser from 'phaser';
import { clearedRooms, loadSave, writeSave } from '../systems/SaveSystem';
import { gossipText } from '../systems/campaignExtras';
import { stages } from '../systems/campaign';
import { availableMessages } from '../systems/messages';
import { colors, fonts, hex } from '../ui/theme';
import { sceneButton } from '../ui/sceneButton';
import { menuFocus } from '../ui/menuFocus';
import { openChild } from '../ui/menuParent';
import { settings } from '../systems/settings';
import { bindingFromEvent } from '../ui/playerKeys';
import { mobilePanel } from '../ui/mobileMenus';

interface PhoneInit { parent?: 'StageSelect' | 'Room'; overlays?: string[]; inbox?: boolean; message?: number; hints?: string[]; from?: string; tips?: boolean; feed?: number }

export class PhoneScene extends Phaser.Scene {
  constructor() { super('Phone'); }

  create(data: PhoneInit = {}) {
    const save = loadSave();
    const { width: W, height: H } = this.scale;
    const x = W / 2;
    this.add.rectangle(x, H / 2, W, H, 0x080719, 0.7).setInteractive();
    const body = this.add.graphics();
    body.fillStyle(0x090a19, 0.75).fillRoundedRect(x - 259, 48, 534, 640, 49);
    body.fillStyle(0x13122b).fillRoundedRect(x - 261, 40, 522, 640, 46);
    body.lineStyle(3, 0xff81be, 0.82).strokeRoundedRect(x - 261, 40, 522, 640, 46);
    body.fillGradientStyle(0x342058, 0x221a43, 0x12132c, 0x17142a, 1).fillRect(x - 238, 79, 476, 558);
    body.fillStyle(0xcdb4df, 0.7).fillRoundedRect(x - 36, 60, 72, 5, 3).fillCircle(x + 52, 62, 3);
    body.fillStyle(0xd4bfdc, 0.5).fillRoundedRect(x - 48, 654, 96, 4, 2);
    const headline = (s: string) => this.add.text(x, 126, s, {
      fontFamily: fonts.display, fontSize: '31px', color: '#fff0e2',
    }).setOrigin(0.5);
    const close = () => {
      if (!data.parent) {
        this.scene.start('StageSelect');
        return;
      }
      this.scene.resume(data.parent);
      data.overlays?.forEach((key) => this.scene.resume(key));
      this.scene.stop();
    };
    const go = (key: string) => openChild(this, key, true);
    const reveal = () => this.scene.setVisible(true);
    this.events.on(Phaser.Scenes.Events.RESUME, reveal);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reveal));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const shortcut = data.parent === 'Room' ? settings.bindings.hub : 'F';
      if (!event.repeat && bindingFromEvent(event) === shortcut) close();
    });
    this.input.gamepad?.on('down', (pad: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => {
      if (pad !== this.input.gamepad?.pad2 && b.index === 8) close();
    });
    const map = () => {
      if (data.parent === 'StageSelect') return close();
      if (data.parent === 'Room') this.scene.stop('Room');
      this.scene.start('StageSelect');
    };
    const inbox = () => this.scene.restart({ ...data, inbox: true, message: 0 });
    const home = () => this.scene.restart({ ...data, inbox: false, tips: false, feed: undefined });
    const all = availableMessages(clearedRooms(save)).reverse();

    if (data.feed !== undefined) {
      headline('FEED');
      const latest = [...save.gossip].reverse();
      const entry = latest[data.feed];
      const title = stages.find((stage) => stage.order === entry?.order)?.name ?? '';
      const content = entry ? gossipText[entry.kind] : 'The building is quiet. For now.';
      this.add.text(x - 187, 210, title, { fontFamily: fonts.family, fontSize: '21px', color: '#ffd98d' });
      this.add.text(x - 187, 259, content, { fontFamily: fonts.family, fontSize: '27px', color: '#fff4e9', wordWrap: { width: 372 } });
      mobilePanel(this, () => [title, content].filter(Boolean).join('\n'));
      const page = (n: number) => this.scene.restart({ ...data, feed: (data.feed! + n + latest.length) % latest.length });
      const options = latest.length > 1 ? [
        { card: sceneButton(this, x - 105, 493, 183, 'Newer', () => page(-1)), run: () => page(-1) },
        { card: sceneButton(this, x + 105, 493, 183, 'Older', () => page(1)), run: () => page(1) },
      ] : [];
      menuFocus(this, [...options, { card: sceneButton(this, x, 590, 194, 'Home · Esc', home), run: home }], 2, home);
      return;
    }

    if (data.tips) {
      mobilePanel(this, () => `${data.from ?? ''}\n${data.hints?.join('\n\n') ?? ''}`);
      headline('TONIGHT’S TEXTS');
      this.add.text(x - 188, 190, data.from ?? '', { fontFamily: fonts.family, fontSize: '26px', color: hex(colors.gold) });
      this.add.text(x - 188, 240, data.hints?.join('\n\n') ?? '', {
        fontFamily: fonts.family, fontSize: '24px', color: '#f5e7fa', wordWrap: { width: 376 }, lineSpacing: 4,
      });
      menuFocus(this, [{ card: sceneButton(this, x, 590, 194, 'Home · Esc', home), run: home }], 1, home);
      return;
    }
    if (data.inbox) {
      headline('MESSAGES');
      const index = data.message ?? 0;
      const message = all[index];
      mobilePanel(this, () => message ? `${message.from}\n${message.text}\n\n${index + 1} of ${all.length}` : 'Your inbox is quiet. Clear a room to get your first text.');
      if (message && !save.readMessages.includes(message.id)) {
        save.readMessages.push(message.id);
        writeSave(save);
      }
      this.add.text(x - 188, 203, message?.from ?? 'Your inbox is quiet.', {
        fontFamily: fonts.family, fontSize: '26px', color: hex(colors.gold),
      });
      this.add.text(x - 188, 258, message?.text ?? 'Clear a room to get your first text.', {
        fontFamily: fonts.family, fontSize: '26px', color: '#f5e7fa', wordWrap: { width: 368 }, lineSpacing: 9,
      });
      if (message) this.add.text(x, 449, `${index + 1} of ${all.length}`, {
        fontFamily: fonts.family, fontSize: '17px', color: '#e0c8ec',
      }).setOrigin(0.5);
      const page = (step: number) => {
        if (all.length < 2) return;
        this.scene.restart({ ...data, message: (index + step + all.length) % all.length });
      };
      const buttons = all.length > 1 ? [
        { card: sceneButton(this, x - 106, 506, 184, 'Newer', () => page(-1), 46), run: () => page(-1) },
        { card: sceneButton(this, x + 106, 506, 184, 'Older', () => page(1), 46), run: () => page(1) },
      ] : [];
      const stage = stages.find((item) => item.id === message?.stage);
      if (stage && message && data.parent !== 'Room') {
        const reply = () => {
          this.scene.pause();
          this.scene.launch('TextBack', { parent: 'Phone', stage: stage.id, order: stage.order,
            id: message.id, sender: message.from, message: message.text });
          this.scene.bringToTop('TextBack');
        };
        buttons.unshift({ card: sceneButton(this, x, 400, 230, 'Text back', reply), run: reply });
      }
      menuFocus(this, [...buttons, { card: sceneButton(this, x, 590, 194, 'Home · Esc', home, 44), run: home }], 2, home);
      return;
    }

    headline('TAY’S PHONE');
    const unread = all.filter(({ id }) => !save.readMessages.includes(id)).length;
    const apps = [
      { label: unread ? `Messages (${unread})` : 'Messages', run: inbox },
      { label: 'Map', run: map },
      { label: 'Closet', run: () => go('Wardrobe') },
      { label: 'Skills', run: () => go('Skills') },
      { label: 'Achievements', run: () => go('Achievements') },
      { label: 'Gallery', run: () => go('Gallery') },
      { label: 'Settings', run: () => go('Settings') },
      { label: 'Feed', run: () => this.scene.restart({ ...data, feed: 0 }) },
      { label: 'Tutorial', run: () => go('PracticeOffer') },
      { label: 'Close', run: close },
    ];
    const actions = apps.map((app, i) => ({
      ...app, card: sceneButton(this, x + (i % 2 === 0 ? -106 : 106), 209 + Math.floor(i / 2) * 92, 193, app.label, app.run, 65),
    }));
    actions.at(-1)?.card.group.setPosition(x + 106, 577);
    if (data.hints?.length) {
      const tips = () => this.scene.restart({ ...data, tips: true });
      actions.push({ label: 'Tonight’s texts', card: sceneButton(this, x, 625, 193, 'Tonight’s texts', tips, 65), run: tips });
    }
    menuFocus(this, actions, 2, close);

  }
}
