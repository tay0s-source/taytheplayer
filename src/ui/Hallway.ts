import Phaser from 'phaser';
import type { StageData } from '../data/types';
import type { SaveData } from '../systems/SaveSystem';
import { clearedRooms, starsFor } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { animateCharacter, firstFrame, makeTayArt } from './characterArt';
import { icon } from './icons';
import { mobileControl } from './mobileMenus';
import { colors, fonts } from './theme';

export const floorOf = (order: number) => Math.floor((order - 1) / 4);
const position = (order: number) => 270 + ((order - 1) % 4) * 247;

export class Hallway {
  private readonly backdrop: Phaser.GameObjects.Graphics;
  private readonly tay: Phaser.GameObjects.Sprite;
  private readonly floorText: Phaser.GameObjects.Text;
  private doors?: Phaser.GameObjects.Container;
  private floor = -1;
  private selected = -1;
  list = false;

  constructor(private scene: Phaser.Scene, save: SaveData) {
    this.backdrop = scene.add.graphics();
    this.floorText = scene.add.text(91, 145, '', {
      fontFamily: fonts.display, fontSize: '17px', color: '#ffe8b8',
    }).setOrigin(0.5);
    this.tay = scene.add.sprite(270, 390, makeTayArt(scene, save.equippedOutfit, save.equippedAccessory, 48, save.look), firstFrame)
      .setDepth(5).setScale(1.48);
  }

  refresh(stage: StageData, stages: StageData[], save: SaveData, unlocked: (order: number) => boolean,
    select: (order: number) => void, night2: boolean, redraw = false) {
    const floor = floorOf(stage.order);
    const changed = floor !== this.floor;
    this.floor = floor;
    if (changed || redraw || this.selected !== stage.order) {
      this.drawShell(floor);
      this.doors?.destroy();
      this.doors = this.scene.add.container(0, 0).setDepth(4);
      const stars = starsFor(save, settings.difficulty);
      const clear = clearedRooms(save);
      const doors = stages.filter((s) => floorOf(s.order) === floor);
      doors.forEach((door, i) => {
        const open = unlocked(door.order);
        const active = door.order === stage.order;
        const x = this.list ? 719 : position(door.order);
        const y = this.list ? 155 + i * 67 : 257;
        const w = this.list ? 850 : 180;
        const h = this.list ? 59 : 228;
        const rectangle = this.scene.add.rectangle(x, y, w, h, open ? 0x3d274b : 0x292137)
          .setStrokeStyle(active ? 3 : 2, active ? colors.gold : 0x86608f)
          .setInteractive({ useHandCursor: true }).on('pointerup', () => select(door.order));
        this.doors!.add(rectangle);
        const name = open ? door.woman.name : 'Locked';
        const rating = '★'.repeat(stars[door.id] ?? 0) + '☆'.repeat(3 - (stars[door.id] ?? 0));
        const night = night2 && clear.includes(door.id) ? 'Night 2' : '';
        const plaque = this.scene.add.text(x, this.list ? y - 10 : 209,
          this.list ? door.order + '  ·  ' + name + '  ·  ' + door.name : name,
          { fontFamily: fonts.display, fontSize: '19px', color: open ? '#fff0da' : '#d4bfe9' }).setOrigin(0.5);
        this.doors!.add(plaque);
        this.doors!.add(this.scene.add.text(x, this.list ? y + 13 : 250, open ? rating + (night ? '  ·  ' + night : '') : 'Door ' + door.order,
          { fontFamily: fonts.family, fontSize: '18px', color: open ? '#ffd390' : '#dfc5e7' }).setOrigin(0.5));
        const best = save.bestRuns[door.id + ':' + settings.difficulty];
        if (open && best) {
          const stamp = Math.floor(best.time / 60) + ':' + String(Math.floor(best.time % 60)).padStart(2, '0');
          this.doors!.add(this.scene.add.text(this.list ? x + 243 : x, this.list ? y + 13 : 281,
            stamp + (best.ghost ? ' · Ghost' : ''), { fontFamily: fonts.family, fontSize: '15px', color: '#b9f9eb' }).setOrigin(0.5));
        }
        if (!this.list) {
          this.doors!.add(this.scene.add.circle(x + 68, 311, 6, 0xccae79).setStrokeStyle(2, 0x271b31));
          if (!open) {
            this.doors!.add(this.scene.add.rectangle(x, 296, 178, 20, 0x664e58).setAngle(-11).setStrokeStyle(2, 0x2f233a));
            this.doors!.add(this.scene.add.rectangle(x, 323, 166, 18, 0x7f5a57).setAngle(10).setStrokeStyle(2, 0x2f233a));
          }
        }
        if (save.medals[door.id]?.length) this.doors!.add(icon(this.scene, 'medal', this.list ? x + 383 : x + 66, y - (this.list ? 0 : 90), colors.gold, 23));
        mobileControl(this.scene, rectangle, () => open ? door.name : '');
      });
    }
    this.tay.setVisible(!this.list);
    if (this.selected !== stage.order || changed || redraw) {
      this.scene.tweens.killTweensOf(this.tay);
      const x = position(stage.order);
      if (changed || settings.reducedMotion || this.list || this.tay.x === x) {
        this.tay.setX(x);
        animateCharacter(this.tay, 'idle');
      }
      else {
        animateCharacter(this.tay, 'walk', x > this.tay.x ? 0 : Math.PI);
        this.scene.tweens.add({ targets: this.tay, x, duration: Math.min(1100, Math.abs(x - this.tay.x) * 2.3),
          onComplete: () => animateCharacter(this.tay, 'idle') });
      }
    }
    this.selected = stage.order;
  }

  private drawShell(floor: number) {
    const g = this.backdrop.clear();
    this.floorText.setText(floor === 3 ? 'ROOF' : 'FLOOR ' + (floor + 1));
    const wall = floor === 3 ? 0x312642 : 0x3a2949;
    g.fillStyle(wall, 0.97).fillRect(24, 115, 1232, 251)
      .fillStyle(0x211832, 0.98).fillRect(24, 366, 1232, 83)
      .lineStyle(2, 0x8b6385, 0.9).strokeRect(24, 115, 1232, 334)
      .lineBetween(24, 366, 1256, 366);
    if (this.list) return;
    for (let i = 0; i < 12; i++) {
      const x = 24 + i * 111;
      g.lineStyle(1, 0x875c84, 0.29).lineBetween(x, 367, x - 14, 448);
    }
    for (let i = 0; i < 4; i++) {
      const x = 270 + i * 247;
      g.fillStyle(0xd49880, 0.18).fillEllipse(x, 399, 112, 14)
        .fillStyle(0xf0b996, 0.76).fillRoundedRect(x - 18, 128, 36, 9, 3);
    }
    g.fillStyle(0x625474).fillRect(43, 170, 97, 194).lineStyle(2, 0xaa93ad).strokeRect(43, 170, 97, 194)
      .lineBetween(92, 170, 92, 364);
  }
}
