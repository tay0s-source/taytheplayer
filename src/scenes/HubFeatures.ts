import Phaser from 'phaser';
import { stages } from '../systems/campaign';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { INTEL_COST, intelCards, prepOptions, type Prep } from '../systems/roomPrep';
import { finalPaths, smarterVisit, type FinalChoice } from '../systems/lateCampaign';
import { secondVisit } from '../systems/campaignExtras';
import { drawCity } from '../ui/backdrop';
import { glass } from '../ui/menuArt';
import { menuFocus } from '../ui/menuFocus';
import { mobilePanel } from '../ui/mobileMenus';
import { returnTo } from '../ui/menuParent';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts } from '../ui/theme';

interface HubInit { stageId?: string; parent?: string; night2?: boolean }

function screen(scene: Phaser.Scene, heading: string, subtitle: string) {
  drawCity(scene, heading, { moon: true });
  glass(scene, 640, 360, 970, 630, colors.magenta, 22);
  scene.add.text(206, 86, heading, { fontFamily: fonts.display, fontSize: '38px', color: '#ffe3f1' });
  const copy = scene.add.text(206, 158, subtitle, {
    fontFamily: fonts.family, fontSize: '21px', color: '#efe4ff', wordWrap: { width: 866 }, lineSpacing: 7,
  });
  mobilePanel(scene, () => heading + '\n' + copy.text);
  return copy;
}

export class PrepScene extends Phaser.Scene {
  constructor() { super('Prep'); }
  create(init: HubInit) {
    const stage = stages.find((room) => room.id === init.stageId) ?? stages[0];
    const back = () => returnTo(this, init.parent, 'StageSelect');
    const copy = screen(this, 'ROOM PREP', '');
    const cards = (Object.keys(prepOptions) as Prep[]).map((id, index) => {
      const option = prepOptions[id];
      const run = () => {
        const save = loadSave();
        const owned = save.prep[stage.id] ??= [];
        if (!owned.includes(id) && save.cash >= option.cost) {
          save.cash -= option.cost;
          owned.push(id);
          writeSave(save);
        }
        refresh();
      };
      this.add.text(524, 240 + index * 76, option.description, { fontFamily: fonts.family, fontSize: '20px', color: '#efe4ff' });
      return { card: sceneButton(this, 355, 253 + index * 76, 294, option.title, run), run, id };
    });
    const refresh = () => {
      const save = loadSave();
      copy.setText(stage.name + '   ·   $' + save.cash + ' available');
      for (const { card, id } of cards) {
        const option = prepOptions[id];
        card.text.setText(option.title + ((save.prep[stage.id] ?? []).includes(id) ? ' ✓' : ' · $' + option.cost));
      }
    };
    refresh();
    menuFocus(this, [...cards, { card: sceneButton(this, 640, 598, 210, 'Back', back), run: back }], 1, back);
  }
}

export class IntelScene extends Phaser.Scene {
  constructor() { super('Intel'); }
  create(init: HubInit) {
    const base = stages.find((room) => room.id === init.stageId) ?? stages[0];
    const save = loadSave();
    const stage = save.ngPlus ? smarterVisit(base, save.ngPlus) : init.night2 ? secondVisit(base) : base;
    const back = () => returnTo(this, init.parent, 'StageSelect');
    const copy = screen(this, 'HUSBAND INTEL', '');
    copy.setColor('#ffedce');
    const scout = () => {
      const latest = loadSave();
      if (latest.intel.includes(stage.id) || latest.cash < INTEL_COST) return;
      latest.cash -= INTEL_COST;
      latest.intel.push(stage.id);
      writeSave(latest);
      this.scene.restart(init);
    };
    if (save.intel.includes(stage.id)) {
      const cards = intelCards(stage);
      mobilePanel(this, () => ['Husband intel', stage.name, ...cards].join('\n\n'));
      copy.setText(stage.name);
      const board = this.add.rectangle(640, 383, 884, 360, 0x7c5435).setStrokeStyle(9, 0x42293c);
      const grain = this.add.graphics().lineStyle(1, 0xffcf91, 0.12);
      for (let i = 0; i < 245; i++) {
        const px = board.x - 430 + (i * 169) % 851, py = 216 + (i * 137) % 331;
        grain.lineBetween(px, py, px + 2 + i % 5, py + i % 3);
      }
      cards.forEach((line, index) => {
        const x = 421 + index % 2 * 438, y = 293 + Math.floor(index / 2) * 177;
        this.add.rectangle(x + 2, y + 5, 414, 162, 0x3b2436, 0.6);
        this.add.rectangle(x, y, 414, 162, index % 2 ? 0xf9dfaa : 0xffeed1);
        this.add.circle(x + 42, y - 73, 5, 0xba415b).setStrokeStyle(1, 0x722749);
        this.add.text(x - 189, y - 58, line, {
          fontFamily: fonts.family, fontSize: '17px', lineSpacing: 3, color: '#332039', wordWrap: { width: 375 },
        });
      });
    } else copy.setText(stage.name + '\n\nScout the routine, evidence and best disguises.\nUse an opportunity to earn Did My Homework STYLE.');
    const actions = [{ card: sceneButton(this, 790, 597, 206, 'Back', back), run: back }];
    if (!save.intel.includes(stage.id)) {
      actions.unshift({ card: sceneButton(this, 505, 597, 255,
        save.cash >= INTEL_COST ? 'Scout · $' + INTEL_COST : 'Need $' + INTEL_COST, scout), run: scout });
    }
    menuFocus(this, actions, 2, back);
  }
}

export class FinalChoiceScene extends Phaser.Scene {
  constructor() { super('FinalChoice'); }
  create(init: HubInit) {
    screen(this, 'BEFORE RYANNA', 'Dre: “You can leave the old game at this door. What do you want her to know about you?”');
    const choose = (choice: FinalChoice) => {
      const save = loadSave();
      save.finalChoice = choice;
      writeSave(save);
      this.scene.start('Cutscene', { stageId: init.stageId });
    };
    const back = () => this.scene.start('StageSelect');
    menuFocus(this, [
      { card: sceneButton(this, 640, 300, 488, finalPaths.quit.label, () => choose('quit')), run: () => choose('quit') },
      { card: sceneButton(this, 640, 386, 488, finalPaths.honest.label, () => choose('honest')), run: () => choose('honest') },
      { card: sceneButton(this, 640, 562, 210, 'Back', back), run: back },
    ], 1, back);
  }
}

export class NewGamePlusScene extends Phaser.Scene {
  constructor() { super('NewGamePlus'); }
  create() {
    const save = loadSave();
    screen(this, 'NEW GAME+', 'Start the circuit again in this slot. Keep your wardrobe, skills, look and achievements. Rooms start with Night 2 routines, and everyone remembers Tay.');
    const back = () => this.scene.start('Title');
    const start = () => {
      const latest = loadSave();
      if (!latest.endingSeen) return;
      latest.ngPlus++;
      latest.endingSeen = false;
      latest.unlockedStage = 1;
      latest.lastStage = 1;
      latest.finalChoice = undefined;
      latest.repHeat = 0;
      latest.gossip = [];
      latest.stageStars = {};
      latest.modeStars = { Easy: {}, Hard: {} };
      latest.nightStars = {};
      latest.gallery.results = {};
      latest.gallery.ryanna = {};
      writeSave(latest);
      this.scene.start('StageSelect');
    };
    menuFocus(this, [
      { card: sceneButton(this, 640, 564, 230, 'Back', back), run: back },
      ...(save.endingSeen ? [{ card: sceneButton(this, 640, 406, 370, 'Start New Game+', start), run: start }] : []),
    ], 1, back);
  }
}
