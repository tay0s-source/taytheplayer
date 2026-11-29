import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { StageSelectScene } from './StageSelectScene';
import { WardrobeScene } from './WardrobeScene';
import { RoomScene } from './RoomScene';
import { DialogueScene } from './DialogueScene';
import { EscapeScene } from './EscapeScene';
import { ResultsScene } from './ResultsScene';
import { RyannaScene } from './RyannaScene';
import { EndingScene } from './EndingScene';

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



export const scenes = [
  BootScene, TitleScene, StageSelectScene, WardrobeScene, RoomScene,
  DialogueScene, EscapeScene, ResultsScene, RyannaScene, EndingScene,
];
