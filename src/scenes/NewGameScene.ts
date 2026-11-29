import Phaser from 'phaser';
import { DIFFICULTIES } from '../systems/difficulty';
import { saveSetting, settings } from '../systems/settings';
import { drawCity } from '../ui/backdrop';
import { overlayMenu } from '../ui/OverlayMenu';

export class NewGameScene extends Phaser.Scene {
  constructor() { super('NewGame'); }

  create() {
    drawCity(this, 'new-game', { moon: true });
    const back = () => this.scene.start('Title');
    overlayMenu(this, 'Choose difficulty', [
      ...DIFFICULTIES.map((mode) => ({
        label: () => mode,
        choose: () => {
          saveSetting('difficulty', mode);
          this.scene.start('Barber', { onboarding: true });
        },
        enterOnly: true,
      })),
      { label: () => 'Back', choose: back, enterOnly: true },
    ], back, 'You can change the difficulty in Settings.', DIFFICULTIES.indexOf(settings.difficulty));
  }
}
