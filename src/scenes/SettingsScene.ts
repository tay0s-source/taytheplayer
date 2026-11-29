import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { resetProgress } from '../systems/SaveSystem';
import { saveSetting, settings } from '../systems/settings';
import { overlayMenu } from '../ui/OverlayMenu';

export class SettingsScene extends Phaser.Scene {
  constructor() { super('Settings'); }

  create(data?: { parent?: string; confirming?: boolean }) {
    if (data?.confirming) {
      const cancel = () => this.scene.restart({ parent: data.parent });
      const confirm = () => {
        resetProgress();
        this.registry.remove('ryanna');
        if (data.parent === 'Pause') {
          this.scene.stop('Room');
          this.scene.stop('Pause');
        }
        this.scene.stop('Title');
        this.scene.start('Title', { progressReset: true });
      };
      overlayMenu(this, 'Reset progress', [
        { label: () => 'Cancel', choose: cancel, enterOnly: true },
        { label: () => 'Confirm', choose: confirm, enterOnly: true },
      ], cancel, 'Erase all stages, stars, cash and outfits?');
      return;
    }
    const back = () => {
      if (data?.parent) this.scene.resume(data.parent);
      this.scene.stop();
    };
    const change = (value: number, direction: number) => {
      const next = Math.round(value * 10) + direction;
      return ((next + 11) % 11) / 10;
    };
    overlayMenu(this, 'Settings', [
      { label: () => `Music volume  ‹ ${Math.round(settings.music * 100)}% ›`,
        choose: (direction) => sfx.setMusicVolume(change(settings.music, direction)) },
      { label: () => `SFX volume  ‹ ${Math.round(settings.sfx * 100)}% ›`,
        choose: (direction) => sfx.setSfxVolume(change(settings.sfx, direction)) },
      { label: () => `Screen shake  ${settings.shake ? 'On' : 'Off'}`, choose: () => saveSetting('shake', !settings.shake) },
      { label: () => 'Reset progress', choose: () => this.scene.restart({ parent: data?.parent, confirming: true }), enterOnly: true },
      { label: () => 'Back', choose: back },
    ], back);
  }
}
