import Phaser from 'phaser';
import { stages } from '../systems/campaign';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { wingmanFee, dreUpgrades, type DreUpgrade } from '../systems/wingmanAI';
import { returnTo } from '../ui/menuParent';
import { overlayMenu } from '../ui/OverlayMenu';

export class WingmanScene extends Phaser.Scene {
  constructor() { super('Wingman'); }

  create(data: { parent: string; stageId: string }) {
    const stage = stages.find(({ id }) => id === data.stageId) ?? stages[0];
    const fee = wingmanFee(stage.order, settings.difficulty);
    const back = () => returnTo(this, data.parent, 'StageSelect');
    const change = (mode: 'ai' | 'coop' | 'off') => {
      const save = loadSave();
      if (mode === 'ai' && save.cash < fee) return;
      save.hireDre = mode === 'ai';
      save.wingman = mode === 'coop';
      writeSave(save);
      back();
    };
    const upgrade = (id: DreUpgrade) => {
      const save = loadSave();
      if (save.dreUpgrades.includes(id) || save.cash < dreUpgrades[id].price) return;
      save.cash -= dreUpgrades[id].price;
      save.dreUpgrades.push(id);
      writeSave(save);
      this.scene.restart(data);
    };
    const save = loadSave();
    overlayMenu(this, 'Bring Dre?', [
      { label: () => `Hire AI Dre · $${fee}${save.cash < fee ? ' · Need cash' : ''}`, choose: () => change('ai'), enterOnly: true },
      { label: () => 'Local co-op · Free', choose: () => change('coop'), enterOnly: true },
      { label: () => 'Go solo', choose: () => change('off'), enterOnly: true },
      ...(Object.keys(dreUpgrades) as DreUpgrade[]).map((id) => ({
        label: () => dreUpgrades[id].name + (save.dreUpgrades.includes(id) ? ' ✓' : ' · $' + dreUpgrades[id].price),
        choose: () => upgrade(id), enterOnly: true,
      })),
      { label: () => 'Back', choose: back, enterOnly: true },
    ], back, `$${save.cash} available. The hire fee is charged per attempt.`);
  }
}
