import Phaser from 'phaser';
import stages from '../data/stages.json';
import { buildRoom, RoomData } from '../systems/RoomBuilder';
import { Tay } from '../entities/Tay';
import { colors, fonts, hex } from '../ui/theme';

export class RoomScene extends Phaser.Scene {
  tay!: Tay;
  private modeText!: Phaser.GameObjects.Text;

  constructor() { super('Room'); }

  create(data: { stageId?: string }) {
    const stage = stages.find((s) => s.id === (data?.stageId ?? 'stage1')) ?? stages[0];
    const room = stage.room as RoomData;

    this.physics.world.setBounds(0, 0, room.width, room.height);
    const solids = buildRoom(this, room);
    this.tay = new Tay(this, room.spawn.x, room.spawn.y);
    this.physics.add.collider(this.tay, solids);

    this.modeText = this.add.text(40, room.height - 22, '', {
      fontFamily: fonts.family, fontSize: '16px', color: hex(colors.gold),
    }).setOrigin(0, 0.5).setDepth(10);
    this.add.text(room.width - 40, room.height - 22, 'Move: WASD/Arrows   Run: Shift   Sneak: C/Ctrl   Esc: title', {
      fontFamily: fonts.family, fontSize: '14px', color: '#c9b8ff',
    }).setOrigin(1, 0.5).setDepth(10);

    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('Title'));
  }

  update() {
    this.tay.update();
    this.modeText.setText(`Tay: ${this.tay.moving ? this.tay.mode.toUpperCase() : 'IDLE'}`);
  }
}
