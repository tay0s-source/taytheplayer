import Phaser from 'phaser';
import { TitleScene } from './TitleScene';
import { StageSelectScene } from './StageSelectScene';
import { WardrobeScene } from './WardrobeScene';
import { RoomScene } from './RoomScene';
import { DialogueScene } from './DialogueScene';
import { EscapeScene } from './EscapeScene';
import { ResultsScene } from './ResultsScene';
import { RyannaScene } from './RyannaScene';
import { EndingScene } from './EndingScene';
import { DanceScene } from './DanceScene';
import { PauseScene } from './PauseScene';
import { SettingsScene } from './SettingsScene';
import { CutsceneScene } from './CutsceneScene';
import { AchievementsScene } from './AchievementsScene';
import { GalleryScene } from './GalleryScene';
import { SaveSlotsScene } from './SaveSlotsScene';
import { NewGameScene } from './NewGameScene';
import { BarberScene } from './BarberScene';
import { PhoneScene } from './PhoneScene';
import { SkillsScene } from './SkillsScene';
import { DailyScene } from './DailyScene';
import { PhotoScene } from './PhotoScene';
import { CreditsScene } from './CreditsScene';
import { RooftopScene } from './RooftopScene';
import { PrepScene, IntelScene, FinalChoiceScene, NewGamePlusScene } from './HubFeatures';
import { WingmanScene } from './WingmanScene';
import { PracticeOfferScene } from './PracticeOfferScene';
import { TextBackScene } from './TextBackScene';
import { ReplayScene } from './ReplayScene';

/** Waits (max 2.5s) for the web fonts so Phaser text renders in the right face. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const fontsReady = document.fonts
      ? Promise.all(['40px Bungee', '20px Outfit', 'bold 20px Outfit'].map((f) => document.fonts.load(f)))
      : Promise.resolve();
    const timeout = new Promise((r) => setTimeout(r, 2500));
    Promise.race([fontsReady, timeout]).catch(() => {}).finally(() => this.scene.start('Title'));
  }
}

export const scenes = [
  BootScene, TitleScene, StageSelectScene, WardrobeScene, RoomScene,
  DialogueScene, EscapeScene, ResultsScene, RyannaScene, EndingScene, DanceScene, PauseScene, SettingsScene,
  CutsceneScene, AchievementsScene, GalleryScene, SaveSlotsScene, NewGameScene, BarberScene,
  PhoneScene, SkillsScene, DailyScene, PhotoScene, CreditsScene, RooftopScene, ReplayScene, PrepScene, IntelScene, FinalChoiceScene, NewGamePlusScene, TextBackScene, PracticeOfferScene, WingmanScene,
];
