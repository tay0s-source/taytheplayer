import { wingmanFee } from '../systems/wingmanAI';
import Phaser from 'phaser';
import { settings, shakeEnabled } from '../systems/settings';
import { stages, finalOrder, stageIds } from '../systems/campaign';
import type { StageData } from '../data/types';
import { clearedRooms, loadSave, starsFor, writeSave, type SaveData } from '../systems/SaveSystem';
import { challenges } from '../systems/challenges';
import { distractionCount } from '../systems/difficulty';
import { colors, fonts, glow, hex } from '../ui/theme';
import { drawCity, vignette } from '../ui/backdrop';
import { sfx } from '../systems/audio';
import { bustThumbnail, tayBust } from '../ui/portraits';
import { glass } from '../ui/menuArt';
import { Hallway, floorOf } from '../ui/Hallway';
import { sceneButton } from '../ui/sceneButton';
import { MAX_HEAT, paranoiaMultiplier } from '../systems/reputation';
import { unreadMessages } from '../systems/messages';
import { openChild } from '../ui/menuParent';
import { mobilePanel } from '../ui/mobileMenus';
import { availableChallenges, unlockedSystems, type UnlockedSystems } from '../systems/unlocks';

interface MapNode { order: number; stage: StageData }

/** Apartment corridor. Ryanna waits on the roof. */
export class StageSelectScene extends Phaser.Scene {
  private save!: SaveData;
  private available!: UnlockedSystems;
  private nodes: MapNode[] = [];
  private sel = 0;
  private hallway!: Hallway;
  private nightButton!: ReturnType<typeof sceneButton>;
  private listButton!: ReturnType<typeof sceneButton>;
  private elevatorUp!: ReturnType<typeof sceneButton>;
  private elevatorDown!: ReturnType<typeof sceneButton>;
  private goButton!: ReturnType<typeof sceneButton>;
  private prepButton!: ReturnType<typeof sceneButton>;
  private intelButton!: ReturnType<typeof sceneButton>;
  private info!: Phaser.GameObjects.Text;
  private infoTitle!: Phaser.GameObjects.Text;
  private wingmanButton!: ReturnType<typeof sceneButton>;
  private cashLabel!: Phaser.GameObjects.Text;
  private phoneButton!: ReturnType<typeof sceneButton>;

  constructor() { super('StageSelect'); }

  create() {
    this.save = loadSave();
    this.available = unlockedSystems(this.save);
    const { width: W, height: H } = this.scale;
    const bestStars = starsFor(this.save, settings.difficulty);

    drawCity(this, 'tay-city', { moon: true });

    glow(this.add.text(60, 30, this.save.ngPlus ? 'THE HALLWAY · NG+' + this.save.ngPlus : 'THE HALLWAY', { fontFamily: fonts.display, fontSize: '42px', color: hex(colors.magenta) }));
    bustThumbnail(this, 430, 64, tayBust(this.save.look), true, 61);
    this.add.text(458, 64, settings.difficulty.toUpperCase(), { fontFamily: fonts.family, fontSize: '23px', color: hex(colors.gold) }).setOrigin(0, 0.5);
    this.cashLabel = this.add.text(W - 60, 44, `$${this.save.cash}`, { fontFamily: fonts.family, fontSize: '26px', fontStyle: 'bold', color: hex(colors.green) }).setOrigin(1, 0);
    this.add.text(W / 2, H - 24, '← / → Walk   ·   ↑ / ↓ Elevator   ·   Enter Go   ·   L List view   ·   Esc Title', {
      fontFamily: fonts.family, fontSize: '15px', color: '#9a8cc9',
    }).setOrigin(0.5);

    const open = (key: string) => {
      if (key !== 'Phone' || this.available.has('phone')) openChild(this, key);
    };
    this.prepButton = sceneButton(this, 807, 465, 86, 'Prep', () => this.openStageTool('Prep'), 42);
    this.intelButton = sceneButton(this, 903, 465, 86, 'Intel', () => this.openStageTool('Intel'), 42);
    this.goButton = sceneButton(this, 1080, 530, 184, 'Go  ·  Enter', () => this.go());
    this.nightButton = sceneButton(this, 1080, 469, 184, 'Night 2', () => this.go(true), 45);
    this.listButton = sceneButton(this, 619, 67, 105, 'List view', () => this.toggleList(), 45);
    const heat = this.save.repHeat;
    const gauge = this.add.rectangle(748, 77, 165, 9, 0x19152e).setStrokeStyle(1, 0xa77dba);
    this.add.rectangle(gauge.x - gauge.width / 2, gauge.y, gauge.width * heat / MAX_HEAT, 7, colors.magenta).setOrigin(0, 0.5);
    const heatLabel = this.add.text(748, 48, `REP HEAT   ${heat} / ${MAX_HEAT}`, {
      fontFamily: fonts.family, fontSize: '17px', color: '#ffe1e9',
    }).setOrigin(0.5);
    const tip = this.add.text(746, 102, `Husbands start ${Math.round((paranoiaMultiplier(heat) - 1) * 100)}% extra starting paranoia, capped at 100%. Never-alerted clears cool it down.`, {
      fontFamily: fonts.family, fontSize: '16px', color: '#fff1e8', backgroundColor: '#19152e', padding: { x: 10, y: 7 },
      wordWrap: { width: 370 },
    }).setOrigin(0.5, 0).setDepth(51).setVisible(false);
    heatLabel.setInteractive({ useHandCursor: true }).on('pointerover', () => tip.setVisible(true))
      .on('pointerout', () => tip.setVisible(false)).on('pointerup', () => tip.setVisible(true));
    this.input.keyboard?.on('keydown-H', () => tip.setVisible(!tip.visible));
    this.events.on(Phaser.Scenes.Events.RESUME, this.reloadSave, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, this.reloadSave, this));

    this.nodes = stages.map((stage) => ({ order: stage.order, stage }));
    this.hallway = new Hallway(this, this.save);
    this.elevatorUp = sceneButton(this, 92, 218, 85, 'Up', () => this.elevator(1));
    this.elevatorDown = sceneButton(this, 92, 281, 85, 'Down', () => this.elevator(-1));
    this.elevatorUp.group.setDepth(6);
    this.elevatorDown.group.setDepth(6);
    this.phoneButton = sceneButton(this, 1016, 67, 180, 'Phone · F', () => open('Phone'), 39);
    this.updatePhoneBadge();

    glass(this, W / 2, 547, W - 120, 190, colors.magenta, 18);
    this.goButton.group.setDepth(2);
    this.nightButton.group.setDepth(2);
    this.infoTitle = this.add.text(90, 469, '', { fontFamily: fonts.display, fontSize: '23px', fontStyle: 'bold', color: hex(colors.magenta) });
    this.info = this.add.text(90, 507, '', { fontFamily: fonts.family, fontSize: '17px', color: '#c9b8ff', lineSpacing: 4, wordWrap: { width: 645 } });
    this.wingmanButton = sceneButton(this, 864, 530, 229, 'Bring a wingman', () => this.toggleWingman());
    sceneButton(this, 847, 597, 115, 'Skills', () => open('Skills'));
    sceneButton(this, 984, 597, 139, 'Wardrobe', () => open('Wardrobe'));
    sceneButton(this, 1129, 597, 118, 'Title', () => this.scene.start('Title'));
    mobilePanel(this, () => `${this.infoTitle.text}\n${this.info.text}`, 'hallway');
    vignette(this, 50, 0.5);
    this.sel = Phaser.Math.Clamp(this.save.lastStage || this.save.unlockedStage, 1, Math.min(this.save.unlockedStage, finalOrder)) - 1;
    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.move(-1));
    kb.on('keydown-A', () => this.move(-1));
    kb.on('keydown-RIGHT', () => this.move(1));
    kb.on('keydown-D', () => this.move(1));
    kb.on('keydown-ENTER', () => this.go());
    kb.on('keydown-N', () => this.go(true));
    kb.on('keydown-L', () => this.toggleList());
    kb.on('keydown-UP', () => this.elevator(1));
    kb.on('keydown-DOWN', () => this.elevator(-1));
    kb.on('keydown-W', () => open('Wardrobe'));
    kb.on('keydown-S', () => open('Skills'));
    kb.on('keydown-F', () => open('Phone'));
    kb.on('keydown-P', () => this.openStageTool('Prep'));
    kb.on('keydown-I', () => this.openStageTool('Intel'));
    kb.on('keydown-V', () => this.toggleWingman());
    kb.on('keydown-ESC', () => this.scene.start('Title'));
    this.input.gamepad?.on('down', (pad: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => {
      if (pad === this.input.gamepad?.pad2) return;
      if (b.index === 12) this.elevator(1);
      else if (b.index === 13) this.elevator(-1);
      else if (b.index === 14) this.move(-1);
      else if (b.index === 15) this.move(1);
      else if (b.index === 0) this.go();
      else if (b.index === 2) open('Skills');
      else if (b.index === 3) this.toggleWingman();
      else if (b.index === 4) this.openStageTool('Prep');
      else if (b.index === 5) this.openStageTool('Intel');
      else if (b.index === 8) open('Phone');
      else if (b.index === 11) this.go(true);
      else if (b.index === 1) this.scene.start('Title');
    });
    this.refresh();
  }

  private openStageTool(key: 'Prep' | 'Intel' | 'Wingman') {
    const node = this.nodes[this.sel];
    if (!this.available.has(key === 'Wingman' ? 'dre' : 'prep') || !this.unlocked(node.order) || node.stage.reach) return;
    this.scene.pause();
    this.scene.launch(key, { parent: 'StageSelect', stageId: node.stage.id });
    this.scene.bringToTop(key);
  }

  private reloadSave() {
    this.save = loadSave();
    this.available = unlockedSystems(this.save);
    this.cashLabel.setText("$" + this.save.cash);
    this.updatePhoneBadge();
    this.refresh(true);
  }

  private updatePhoneBadge() {
    this.phoneButton.group.setVisible(this.available.has('phone'));
    const unread = unreadMessages(clearedRooms(this.save), this.save.readMessages);
    this.phoneButton.text.setText(unread ? `Phone · F   ${unread} new` : 'Phone · F');
  }

  private toggleWingman() {
    this.openStageTool('Wingman');
  }

  private unlocked(order: number) {
    return order === finalOrder ? clearedRooms(this.save).length === stageIds.length : order <= this.save.unlockedStage;
  }

  private toggleList() {
    this.hallway.list = !this.hallway.list;
    this.listButton.text.setText(this.hallway.list ? 'Hallway' : 'List view');
    this.refresh(true);
  }

  private elevator(direction: number) {
    const order = (floorOf(this.sel + 1) + direction) * 4 + 1;
    if (order < 1 || order > finalOrder || !this.unlocked(order)) return;
    this.sel = order - 1;
    sfx.play('move');
    this.refresh();
  }

  private move(d: number) {
    this.sel = Phaser.Math.Clamp(this.sel + d, 0, this.nodes.length - 1);
    sfx.play('move');
    this.refresh();
  }

  private refresh(redraw = false) {
    const n = this.nodes[this.sel];
    this.hallway.refresh(n.stage, stages, this.save, (order) => this.unlocked(order), (order) => {
      this.sel = order - 1;
      this.refresh();
    }, this.available.has('night2'), redraw);
    const floor = floorOf(n.order);
    this.elevatorUp.group.setVisible(floor < 3 && this.unlocked((floor + 1) * 4 + 1));
    this.elevatorDown.group.setVisible(floor > 0);
    const canReturn = this.available.has('night2') && !n.stage.reach && clearedRooms(this.save).includes(n.stage.id);
    const nightStars = this.save.nightStars[settings.difficulty]?.[n.stage.id] ?? 0;
    this.nightButton.group.setVisible(canReturn);
    this.nightButton.text.setText(nightStars ? 'Night 2  ' + '★'.repeat(nightStars) : 'Night 2 · N');
    const open = this.unlocked(n.order);
    this.goButton.group.setAlpha(open ? 1 : 0.5).setData('mobileInactive', !open);
    const s = n.stage;
    this.wingmanButton.group.setVisible(open && !s.reach && this.available.has('dre'));
    const canPrep = open && !s.reach && this.available.has('prep');
    this.prepButton.group.setVisible(canPrep).setDepth(3);
    this.intelButton.group.setVisible(canPrep).setDepth(3);
    this.wingmanButton.text.setText(this.save.wingman ? 'Dre · Local co-op' : 'Bring Dre? $' + wingmanFee(s.order, settings.difficulty) + (this.save.hireDre ? ' ✓' : ''));
    const medals = this.save.medals[s.id] ?? [];
    const goals = availableChallenges(s.challenges, this.available).map((id) => `${challenges[id].title}${medals.includes(id) ? ' ✓' : ''}`).join('  ·  ');
    if (s.reach) {
      this.infoTitle.setText(open ? 'Ryanna' : '??? - The one everyone talks about');
      this.info.setText(open
        ? `No hiding. No tricks. Just the truth, and whether you're ready to tell it.\nChallenges  ·  ${goals}`
        : 'Clear every other stage to find her.');
      return;
    }
    if (!open) {
      this.infoTitle.setText(`Stage ${n.order}: locked`);
      this.info.setText(`Clear stage ${n.order - 1} to unlock.`);
      return;
    }
    const best = starsFor(this.save, settings.difficulty)[s.id] ?? 0;
    this.infoTitle.setText(`${n.order}. ${s.name}  -  ${s.woman.name}`);
    const record = this.save.bestRuns[s.id + ':' + settings.difficulty];
    const bestTime = record ? ' · ' + Math.floor(record.time / 60) + ':' + String(Math.floor(record.time % 60)).padStart(2, '0') + (record.ghost ? ' · Ghost run' : '') : '';
    const throws = this.available.has('combo') ? `   |   Distractions ${distractionCount(s.distractions, settings.difficulty)}` : '';
    this.info.setText([
      `${s.woman.name}: ${s.woman.personality}`,
      (s.husbands ?? [s.husband]).map((actor) => actor.name + ': ' + actor.personality).join(' · '),
      `Best: ${best ? '★'.repeat(best) + '☆'.repeat(3 - best) : 'not cleared'}${bestTime}   |   Par ${Math.floor(s.parTime / 60)}:${String(s.parTime % 60).padStart(2, '0')}${throws}`,
      goals && `Challenges  ·  ${goals}`,
      `${s.weather ?? 'clear'} · ${(s.time ?? 'night').replace('-', ' ')}`,
    ].filter(Boolean).join('\n'));
  }

  private go(night2 = false) {
    const n = this.nodes[this.sel];
    if (!this.unlocked(n.order)) {
      if (shakeEnabled()) this.cameras.main.shake(120, 0.004);
      return;
    }
    if (night2 && (!this.available.has('night2') || n.stage.reach || !clearedRooms(this.save).includes(n.stage.id))) return;
    sfx.play('select');
    this.save.started = true;
    this.save.lastStage = n.order;
    writeSave(this.save);
    if (n.stage.reach && !this.save.finalChoice) {
      this.scene.start('FinalChoice', { stageId: n.stage.id });
      return;
    }
    const canBringDre = !n.stage.reach && this.available.has('dre');
    this.scene.start('Cutscene', { stageId: n.stage.id, night2, wingman: canBringDre && this.save.wingman, hireDre: canBringDre && this.save.hireDre });
  }
}
