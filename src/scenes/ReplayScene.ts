import Phaser from 'phaser';
import { stages } from '../systems/campaign';
import { replayCaptions, replayFrame, replayLength, REPLAY_SAMPLE_MS, type ReplayData } from '../systems/replay';
import { loadSave } from '../systems/SaveSystem';
import { sceneButton } from '../ui/sceneButton';
import { bakeRoom } from '../ui/roomArt';
import { animateCharacter, firstFrame, makeHusbandArt, makeTayArt } from '../ui/characterArt';
import { colors, fonts } from '../ui/theme';
import { mobilePanel } from '../ui/mobileMenus';

export interface ReplayInit { stageId: string; run: ReplayData; parent: string }

export class ReplayScene extends Phaser.Scene {
  constructor() { super('Replay'); }

  create({ stageId, run, parent }: ReplayInit) {
    const stage = stages.find((s) => s.id === stageId);
    const close = () => { this.scene.resume(parent); this.scene.stop(); };
    if (!stage || !replayLength(run)) { close(); return; }
    const { width, height } = stage.room;
    const save = loadSave();
    const world = this.cameras.main;
    world.setBounds(0, 0, width, height).setZoom(1.28);
    bakeRoom(this, stage.room, stage.theme, stage.weather, stage.time);
    const origin = stage.husband.spawn;
    const first = replayFrame(run, 0);
    const husband = this.add.sprite(origin.x, origin.y, makeHusbandArt(this, stage.husband.look), firstFrame).setDepth(8);
    const tay = this.add.sprite(first.tay.x, first.tay.y, makeTayArt(this, save.equippedOutfit, save.equippedAccessory, 48, save.look), firstFrame).setDepth(8);
    const cone = this.add.graphics().setDepth(6);
    const overlay = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, 'Replay overlay');
    overlay.ignore(this.children.list);
    const title = this.add.text(640, 53, 'HIS SIDE OF THE STORY  ·  4×', {
      fontFamily: fonts.display, fontSize: '28px', color: '#ffdc9e', backgroundColor: '#161129', padding: { x: 12, y: 8 },
    }).setOrigin(0.5);
    const caption = this.add.text(640, 580, `${stage.husband.name} reviews the evening.`, {
      fontFamily: fonts.family, fontSize: '25px', color: '#fff2e4', backgroundColor: '#161129', padding: { x: 12, y: 8 },
    }).setOrigin(0.5);
    const back = sceneButton(this, 640, 655, 250, 'Back · Esc', close);
    world.ignore([title, caption, back.group]);
    mobilePanel(this, () => `His side of the story\n${caption.text}`, 'bottom');
    this.input.keyboard?.on('keydown-ESC', close).on('keydown-ENTER', close);
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index <= 1) close(); });
    let ms = 0;
    let index = 0;
    const step = run.step ?? REPLAY_SAMPLE_MS;
    world.centerOn(origin.x, origin.y);
    this.time.addEvent({ delay: 33, loop: true, callback: () => {
      if (ms >= replayLength(run) * step + 1400) return;
      ms += 132;
      const sample = ms / step;
      const frame = replayFrame(run, sample);
      tay.setPosition(frame.tay.x, frame.tay.y);
      husband.setPosition(frame.husband.x, frame.husband.y).setVisible(!frame.away);
      animateCharacter(husband, 'walk', frame.facing);
      const point = frame.away ? origin : frame.husband;
      world.centerOn(point.x, point.y);
      cone.clear();
      if (!frame.away) cone.fillStyle(colors.gold, 0.2).beginPath().moveTo(point.x, point.y)
        .arc(point.x, point.y, 230, frame.facing - 0.55, frame.facing + 0.55).closePath().fillPath();
      while (run.events[index]?.[0] <= sample) caption.setText(replayCaptions[run.events[index++][1]]);
      if (ms >= replayLength(run) * step + 1200) title.setText('HIS SIDE OF THE STORY  ·  END');
    } });
  }
}
