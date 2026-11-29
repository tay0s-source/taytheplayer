import Phaser from 'phaser';
import { BaseScene, placeholder } from './BaseScene';
import { RoomScene } from './RoomScene';
import { DialogueScene } from './DialogueScene';
import { ResultsScene } from './ResultsScene';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() { this.scene.start('Title'); }
}

export class TitleScene extends BaseScene {
  constructor() { super('Title'); }
  create() {
    this.label('TayThePlayer', 'Enter: stage select   W: wardrobe');
    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('StageSelect'));
    this.input.keyboard?.on('keydown-W', () => this.scene.start('Wardrobe'));
  }
}

export class StageSelectScene extends BaseScene {
  constructor() { super('StageSelect'); }
  create() {
    this.label('StageSelect', 'Enter: play test room   Esc: back');
    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Room', { stageId: 'stage1' }));
    this.escToTitle();
  }
}

// Replaced by real scenes in later milestones.
export { WardrobeScene } from './WardrobeScene';
import { WardrobeScene } from './WardrobeScene';
export { EscapeScene } from './EscapeScene';
import { EscapeScene } from './EscapeScene';
export const EndingScene = placeholder('Ending');

export const scenes = [
  BootScene, TitleScene, StageSelectScene, WardrobeScene, RoomScene,
  DialogueScene, EscapeScene, ResultsScene, EndingScene,
];
