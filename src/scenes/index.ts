import Phaser from 'phaser';
import { BaseScene, placeholder } from './BaseScene';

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

// Replaced by real scenes in later milestones.
export const StageSelectScene = placeholder('StageSelect');
export const WardrobeScene = placeholder('Wardrobe');
export const RoomScene = placeholder('Room');
export const DialogueScene = placeholder('Dialogue');
export const EscapeScene = placeholder('Escape');
export const ResultsScene = placeholder('Results');
export const EndingScene = placeholder('Ending');

export const scenes = [
  BootScene, TitleScene, StageSelectScene, WardrobeScene, RoomScene,
  DialogueScene, EscapeScene, ResultsScene, EndingScene,
];
