import Phaser from 'phaser';
import { overlayMenu } from '../ui/OverlayMenu';
import { settings } from '../systems/settings';
import { bindingFromEvent } from '../ui/playerKeys';
import type { RoomInit, RoomScene } from './RoomScene';

export class PauseScene extends Phaser.Scene {
  constructor() { super('Pause'); }

  create(data?: { attempt: RoomInit; overlays: string[] }) {
    const resume = () => {
      if (data?.attempt) {
        this.scene.resume('Room');
        data.overlays?.forEach((key) => this.scene.resume(key));
      }
      this.scene.stop();
    };
    const leave = (key: string) => {
      this.scene.stop('Room');
      this.scene.start(key, key === 'Room' ? data?.attempt : undefined);
    };
    overlayMenu(this, 'Paused', [
      { label: () => 'Resume', choose: resume },
      { label: () => 'Restart stage', choose: () => leave('Room') },
      { label: () => 'Settings', choose: () => {
        this.scene.pause();
        this.scene.launch('Settings', { parent: 'Pause' });
      } },
      { label: () => data?.attempt?.daily ? 'Quit to Daily' : 'Quit to map', choose: () => leave(data?.attempt?.daily ? 'Daily' : 'StageSelect') },
      { label: () => 'Photo Mode', enterOnly: true, choose: () => {
        if (!data?.attempt || !this.scene.isPaused('Room')) return;
        const room = this.scene.get('Room') as RoomScene;
        this.scene.setVisible(false);
        this.scene.pause();
        this.scene.launch('Photo', { ...room.photoCamera(), overlays: data.overlays });
        this.scene.bringToTop('Photo');
      } },
    ], resume);
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!event.repeat && bindingFromEvent(event) === settings.bindings.pause) resume();
    });
  }
}
