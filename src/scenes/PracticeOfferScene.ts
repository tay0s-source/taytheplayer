import Phaser from 'phaser';
import { overlayMenu } from '../ui/OverlayMenu';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { returnTo } from '../ui/menuParent';

export class PracticeOfferScene extends Phaser.Scene {
  constructor() { super('PracticeOffer'); }

  create(init?: { parent?: string; onboarding?: boolean }) {
    const back = () => {
      if (init?.onboarding) {
        const save = loadSave();
        save.tutorial ??= 'skipped';
        writeSave(save);
      }
      returnTo(this, init?.parent, 'StageSelect');
    };
    overlayMenu(this, 'Practice Night', [
      { label: () => 'Start tutorial', enterOnly: true, choose: () => this.scene.start('Room', {
        stageId: 'stage0', practice: { lesson: 0, parent: init?.parent, onboarding: init?.onboarding },
      }) },
      { label: () => init?.onboarding ? 'Skip tutorial' : 'Back', enterOnly: true, choose: back },
    ], back, 'Dre will show you the ropes in a safe apartment.');
  }
}
