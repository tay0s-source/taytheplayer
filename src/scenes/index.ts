import Phaser from 'phaser';
import { BaseScene, placeholder } from './BaseScene';
import { StageSelectScene } from './StageSelectScene';
import { WardrobeScene } from './WardrobeScene';
import { RoomScene } from './RoomScene';
import { DialogueScene } from './DialogueScene';
import { EscapeScene } from './EscapeScene';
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

// Replaced by real scenes in later milestones.
const RyannaScene = placeholder('Ryanna');
const EndingScene = placeholder('Ending');

export const scenes = [
  BootScene, TitleScene, StageSelectScene, WardrobeScene, RoomScene,
  DialogueScene, EscapeScene, ResultsScene, RyannaScene, EndingScene,
];
