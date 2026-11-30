import Phaser from 'phaser';
import { actionIds, coverActions, type CoverAction } from '../systems/ally';
import { colors, fonts } from './theme';
import { glass, menuCard } from './menuArt';
import { sceneButton } from './sceneButton';
import { hasNativeTouch, mobilePanel } from './mobileMenus';

interface AllyOption { cost: number; status: string; enabled: boolean; detail?: string }

export class AllyMenu {
  visible = false;
  private selected = 0;
  private readonly root: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly cards: ReturnType<typeof menuCard>[];
  private readonly native = hasNativeTouch();

  constructor(scene: Phaser.Scene, private choose: (action: CoverAction) => void, close: () => void) {
    const { width, height } = scene.scale;
    const shade = scene.add.rectangle(width / 2, height / 2, width, height, colors.navy, 0.72).setInteractive();
    const panel = glass(scene, 640, 352, 958, 504, colors.magenta, 22, true);
    this.title = scene.add.text(640, 162, '', {
      fontFamily: fonts.display, fontSize: '33px', color: '#ffe4d3',
    }).setOrigin(0.5);
    this.cards = actionIds.map((id, index) => {
      const card = menuCard(scene, 440 + (index % 2) * 400, 268 + Math.floor(index / 2) * 115, 374, 97, {
        label: coverActions[id].label, fontSize: 30,
      });
      card.group.on('pointerup', () => { if (this.visible) this.choose(id); });
      return card;
    });
    const cancel = sceneButton(scene, 640, 515, 220, 'Back', close, 86);
    if (this.native) [panel, this.title, cancel.group].forEach((object) => object.setAlpha(0));
    this.root = scene.add.container(0, 0, [shade, panel, this.title, ...this.cards.map((c) => c.group), cancel.group])
      .setDepth(65).setVisible(false);
    mobilePanel(scene, () => this.visible ? this.title.text : '', 'ally');
  }

  open() {
    this.selected = 0;
    this.visible = true;
    this.root.setVisible(true);
  }

  close() {
    this.visible = false;
    this.root.setVisible(false);
  }

  move(amount: number) { this.selected = (this.selected + amount + actionIds.length) % actionIds.length; }
  pick(index = this.selected) { if (actionIds[index]) this.choose(actionIds[index]); }

  update(name: string, patience: number, options: AllyOption[]) {
    this.title.setText(`Ask ${name} · ${patience} patience`);
    this.cards.forEach((card, index) => {
      const { cost, status, enabled, detail } = options[index];
      card.text.setAlign('center').setText(`${coverActions[actionIds[index]].label}\n${status || `−${cost} patience${detail ? ` · ${detail}` : ''}`}`);
      card.group.setAlpha(this.native ? 0 : enabled ? 1 : 0.65);
      card.group.setData('mobileInactive', !enabled && status !== 'Taking a breather');
      card.select(index === this.selected && enabled);
    });
  }
}

