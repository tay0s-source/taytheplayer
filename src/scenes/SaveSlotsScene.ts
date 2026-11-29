import Phaser from 'phaser';
import { activeSlot, eraseSlot, readSlot, SAVE_SLOTS, selectSlot, type SaveSlot } from '../systems/SaveSystem';
import { finalOrder } from '../systems/campaign';
import { drawCity } from '../ui/backdrop';
import { overlayMenu } from '../ui/OverlayMenu';

export class SaveSlotsScene extends Phaser.Scene {
  constructor() { super('SaveSlots'); }

  create(data?: { confirm?: SaveSlot }) {
    drawCity(this, 'slots', { moon: true });
    const back = () => this.scene.start('Title');
    if (data?.confirm) {
      const slot = data.confirm;
      const cancel = () => this.scene.restart({});
      overlayMenu(this, 'Erase save slot?', [
        { label: () => 'Cancel', choose: cancel, enterOnly: true },
        { label: () => `Erase Slot ${slot}`, choose: () => {
          eraseSlot(slot);
          if (slot === activeSlot()) this.registry.remove('ryanna');
          this.scene.restart({});
        }, enterOnly: true },
      ], cancel, `All progress in Slot ${slot} will be erased.`);
      return;
    }
    const saves = SAVE_SLOTS.map((slot) => readSlot(slot));
    let selected = activeSlot();
    const choose = (slot: SaveSlot) => {
      if (slot !== selected) this.registry.remove('ryanna');
      selectSlot(slot);
      selected = slot;
    };
    overlayMenu(this, 'Save Slots', [
      ...SAVE_SLOTS.map((slot, i) => ({
        label: () => {
          const save = saves[i];
          const summary = save?.started ? `Stage ${Math.min(save.unlockedStage, finalOrder)} · $${save.cash}` : save ? 'Ready to start' : 'Empty';
          return `Slot ${slot}   ${summary}${selected === slot ? '   ·   Active' : ''}`;
        },
        choose: () => choose(slot), enterOnly: true,
      })),
      { label: () => saves[selected - 1]?.started ? 'Continue' : 'Start new game',
        choose: () => this.scene.start(saves[selected - 1]?.started ? 'StageSelect' : 'NewGame'), enterOnly: true },
      { label: () => `Erase Slot ${selected}`, choose: () => { if (saves[selected - 1]) this.scene.restart({ confirm: selected }); }, enterOnly: true },
      { label: () => 'Title', choose: back, enterOnly: true },
    ], back, undefined, selected - 1);
  }
}
