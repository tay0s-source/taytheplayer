import Phaser from 'phaser';
import { stages } from '../systems/campaign';
import { loadSave } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { drawCity, gradientFill, vignette } from '../ui/backdrop';
import { bust, RYANNA_BUST, tayBust, womanBust } from '../ui/portraits';
import { icon } from '../ui/icons';
import { firstFrame, makeHusbandArt } from '../ui/characterArt';
import { sceneButton } from '../ui/sceneButton';
import { overlayMenu } from '../ui/OverlayMenu';
import { ownKey } from '../ui/playerKeys';
import { mobilePanel } from '../ui/mobileMenus';
import { colors, fonts, hex } from '../ui/theme';

export class CutsceneScene extends Phaser.Scene {
  constructor() { super('Cutscene'); }

  create(data?: { stageId?: string; wingman?: boolean; hireDre?: boolean; night2?: boolean; opportunity?: { line: string; done(): void } }) {
    const stage = stages.find((s) => s.id === data?.stageId) ?? stages[0];
    if (data?.opportunity) {
      const { line, done } = data.opportunity;
      const close = () => { this.scene.stop(); done(); };
      overlayMenu(this, 'Meanwhile…', [{ label: () => 'Back to the room', choose: close }], close, line);
      mobilePanel(this, () => `Meanwhile…\n${line}`, 'bottom');
      return;
    }
    const captions = stage.storyPanels ?? stage.story.split(/(?<=[.!?])\s+(?=[A-Z])/).reduce<string[]>((panels, part) => {
      if (panels.length < 3) panels.push(part);
      else panels[2] += ' ' + part;
      return panels;
    }, []);
    const start = () => {
      if (leaving) return;
      leaving = true;
      this.scene.start(stage.reach ? 'Ryanna' : 'Room', stage.reach ? { fresh: true } : { stageId: stage.id, wingman: data?.wingman, hireDre: data?.hireDre, night2: data?.night2 });
    };
    let leaving = false;
    const { width: W } = this.scale;
    const look = loadSave().look;
    drawCity(this, `comic-${stage.id}`, { moon: true });
    vignette(this, 3, 0.63);
    this.add.text(W / 2, 76, stage.reach ? 'RYANNA' : stage.name.toUpperCase(), {
      fontFamily: fonts.display, fontSize: '41px', color: '#ffe5d4',
    }).setOrigin(0.5).setDepth(4);
    const panelWidth = captions.length === 2 ? 470 : 360;
    const step = panelWidth + 20;
    const contrast = stage.reach ? colors.gold : colors.magenta;
    const panels = captions.map((caption, i) => {
      const x = W / 2 + (i - (captions.length - 1) / 2) * step;
      const group = this.add.container(x, 342).setDepth(4);
      const frame = this.add.rectangle(0, 0, panelWidth, 390, 0x211731).setStrokeStyle(3, 0xf2d7be);
      const background = gradientFill(this, -panelWidth / 2 + 4, -191, panelWidth - 8, 257,
        i === 1 ? [0x50395f, 0x703951, 0x34243f, 0x232541] : [0x302756, 0x593864, 0x1c1834, 0x312347]);
      const lines = this.add.graphics().lineStyle(2, contrast, 0.23);
      for (let n = 0; n < 6; n++) {
        const bx = -panelWidth / 2 + 24 + n * (panelWidth - 48) / 5;
        lines.lineBetween(bx, -185, bx + 24, 88);
      }
      group.add([frame, background, lines]);
      if (stage.reach) {
        const border = this.add.rectangle(0, -67, 139, 154, 0x362647).setStrokeStyle(6, 0xc29b72);
        const painting = this.add.graphics().fillStyle(0x785f9a).fillTriangle(-58, -9, 3, -131, 57, -15)
          .fillStyle(0xe48ca0).fillCircle(13, -77, 25);
        group.add([border, painting]);
      }
      const hasTay = i !== 1 || captions.length === 2;
      const hasHer = i !== 0 || stage.reach;
      if (hasTay) group.add(bust(this, hasHer ? -76 : -42, -62, {
        ...tayBust(look), scale: 1.03, expression: i ? 'neutral' : 'smile',
      }));
      if (hasHer) group.add(bust(this, hasTay ? 79 : 19, -56, {
        ...(stage.reach ? RYANNA_BUST : womanBust(stage.woman)), scale: 1.02, expression: 'smile',
      }, true));
      if (!hasHer) {
        group.add(icon(this, stage.order === 6 ? 'wardrobe' : 'phone', 86, -76, colors.gold, 54));
        group.add(this.add.sprite(95, 39, makeHusbandArt(this, stage.husband.look), firstFrame).setScale(1.24).setAlpha(0.75));
      }
      group.add(this.add.rectangle(0, 129, panelWidth - 8, 123, 0xf5ddc7));
      const text = this.add.text(-panelWidth / 2 + 20, 79, '', {
        fontFamily: fonts.family, fontSize: settings.largeText ? '24px' : '21px', color: '#2b1b31',
        wordWrap: { width: panelWidth - 40 }, lineSpacing: 2,
      });
      group.add(text);
      group.setVisible(false);
      return { x, group, text, caption };
    });
    let index = -1;
    let reveal: Phaser.Time.TimerEvent | undefined;
    const next = () => {
      if (leaving) return;
      if (reveal) {
        reveal.remove();
        reveal = undefined;
        panels[index].text.setText(panels[index].caption);
      }
      if (++index === panels.length) { start(); return; }
      if (index === panels.length - 1) advance.text.setText('Play  ·  Enter');
      const { x, group, text, caption } = panels[index];
      group.setVisible(true);
      if (settings.reducedMotion) { text.setText(caption); return; }
      group.setX(x + 100).setAlpha(0);
      this.tweens.add({ targets: group, x, alpha: 1, duration: 340, ease: 'Cubic.Out' });
      let count = 0;
      reveal = this.time.addEvent({
        delay: 23, repeat: Math.max(0, Math.ceil(caption.length / 2) - 1),
        callback: () => {
          count += 2;
          text.setText(caption.slice(0, count));
          if (count >= caption.length) reveal = undefined;
        },
      });
    };
    const advance = sceneButton(this, W / 2 + 118, 624, 215, 'Next panel  ·  Enter', next);
    advance.group.setDepth(5);
    sceneButton(this, W / 2 - 118, 624, 215, 'Skip  ·  Esc', start).group.setDepth(5);
    this.input.keyboard?.on('keydown-ENTER', (event?: KeyboardEvent) => { if (!event?.repeat) next(); });
    this.input.keyboard?.on('keydown-ESC', ownKey(start));
    this.input.gamepad?.on('down', (_pad: unknown, button: Phaser.Input.Gamepad.Button) => {
      if (button.index === 0) next();
      if (button.index === 1) start();
    });
    next();
    mobilePanel(this, () => captions[index] ?? '', 'bottom');
  }
}
