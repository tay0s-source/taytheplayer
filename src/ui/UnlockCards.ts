import type Phaser from 'phaser';
import { activeSlot, loadSave, writeSave } from '../systems/SaveSystem';
import { keyLabel, settings, useTouch, type Action } from '../systems/settings';
import { unlockSchedule, type Unlock } from '../systems/unlocks';
import { fonts } from './theme';

export function showUnlockCards(scene: Phaser.Scene, unlocks: readonly Unlock[]) {
  if (!unlocks.length) return;
  const slot = activeSlot();
  const card = scene.add.text(640, 421, '', {
    fontFamily: fonts.family, fontSize: '24px', color: '#fff0ca', backgroundColor: '#19152d',
    align: 'center', padding: { x: 18, y: 10 }, wordWrap: { width: 610 },
  }).setOrigin(0.5).setDepth(42);
  const show = (index: number) => {
    const id = unlocks[index];
    if (!id || activeSlot() !== slot) { card.destroy(); return; }
    const { title, tips } = unlockSchedule[id];
    const device = useTouch(scene.sys.game.device.input.touch) ? 2 : scene.input.gamepad?.pad1?.connected ? 1 : 0;
    const tip = tips[device].replace(/\{(\w+)\}/g, (_tag, action: Action) => keyLabel(settings.bindings[action]));
    card.setText(`New! ${title}\n${tip}`);
    const save = loadSave();
    save.unlocksSeen.push(id);
    writeSave(save);
    scene.time.delayedCall(3200, () => show(index + 1));
  };
  show(0);
}
