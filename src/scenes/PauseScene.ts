import Phaser from 'phaser';
import { overlayMenu } from '../ui/OverlayMenu';
import { settings } from '../systems/settings';
import { bindingFromEvent } from '../ui/playerKeys';

export class PauseScene extends Phaser.Scene {
  constructor() { super('Pause'); }

  create(data?: { stageId: string; overlays: string[] }) {
    const resume = () => {
      if (data?.stageId) {
        this.scene.resume('Room');
        data.overlays.forEach((key) => this.scene.resume(key));
      }
      this.scene.stop();
    };
    const leave = (key: string) => {
      this.scene.stop('Room');
      this.scene.start(key, { stageId: data?.stageId });
    };
    overlayMenu(this, 'Paused', [
      { label: () => 'Resume', choose: resume },
      { label: () => 'Restart stage', choose: () => leave('Room') },
      { label: () => 'Settings', choose: () => {
        this.scene.pause();
        this.scene.launch('Settings', { parent: 'Pause' });
      } },
      { label: () => 'Quit to map', choose: () => leave('StageSelect') },
    ], resume);
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!event.repeat && bindingFromEvent(event) === settings.bindings.pause) resume();
    });
  }
}
