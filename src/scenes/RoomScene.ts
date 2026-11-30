import { recordMemory, memoryOpener, lineMemory, type Memory } from '../systems/relationshipMemories';
import { prepareRoom } from '../systems/roomPrep';
import { smarterVisit } from '../systems/lateCampaign';
import { outfitSet } from '../systems/outfitSets';
import { panicAction, type PanicAction, type PanicHistory } from '../systems/panicCombo';
import { seasonOn, seasons, seasonalRoom, partyNoise, type Season } from '../systems/seasons';
import { confetti, costume, seasonalDecor } from '../ui/seasonalDecor';
import { ExpandedMap } from '../ui/ExpandedMap';
import { AutoPerformance, haptic } from '../systems/accessibilityEffects';
import { HiredDre } from '../systems/HiredDre';
import { wingmanFee } from '../systems/wingmanAI';
import { DreOrders } from '../ui/DreOrders';
import { practiceConvos, practiceDate, practiceStage } from '../data/practiceNight';
import { PRACTICE_CASH, practiceLessons, type PracticeAction } from '../systems/practice';
import { PracticeGuide } from '../ui/PracticeGuide';
import { coachMarks, firstTimeTip } from '../ui/FirstTimeTips';
import { makeDreArt } from '../ui/characterArt';
import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { roomStages, stages, stageIds } from '../systems/campaign';
import dialogue from '../data/dialogue.json';
import type { Convo, ExitData, PillowTalk, StageData, TaskData } from '../data/types';
import { buildRoom, setLamp, LampLight } from '../systems/RoomBuilder';
import { NavGrid } from '../systems/pathfinding';
import { NOISE_RADIUS } from '../systems/movement';
import { dist, levelFor, SUSPICIOUS_AT, ALERT_AT, type Level, type Vec } from '../systems/detection';
import { CHARM_FULL, cashFor, charmGain, computeStars } from '../systems/charm';
import { Tay } from '../entities/Tay';
import { clearedRooms, loadSave, recordAchievements, recordMedals, writeSave } from '../systems/SaveSystem';
import { getOutfit, loadout, noiseMult, Stats } from '../systems/outfits';
import { Husband } from '../entities/Husband';
import { HidingSpot, stars } from '../entities/HidingSpot';
import { Hud } from '../ui/Hud';
import { RoomFx, floatLabel } from '../ui/fx';
import { icon, iconTexture } from '../ui/icons';
import { mobilePanel } from '../ui/mobileMenus';
import { tayBust, womanBust, type BustStyle } from '../ui/portraits';
import { NightLighting } from '../ui/lighting';
import { animateCharacter, firstFrame, husbandPalette, makeWomanArt } from '../ui/characterArt';
import { colors, fonts, hex } from '../ui/theme';
import type { DialogueInit } from './DialogueScene';
import type { ResultsInit } from './ResultsScene';
import type { EscapeInit, EscapeResult } from './EscapeScene';
import type { DanceInit } from './DanceScene';
import { BreathChallenge } from '../ui/BreathChallenge';
import { PhoneEvent } from '../systems/PhoneEvent';
import { styleCash, stylePoints, type StyleEvent } from '../systems/style';
import { keyLabel, settings, shakeEnabled, useTouch } from '../systems/settings';
import { CuddleActivity } from '../systems/CuddleActivity';
import { CUDDLE_CHARM_REQUIRED, cuddleCharm, pillowTalkConvo } from '../systems/romance';
import { EdgeIndicator, RoomCamera } from '../ui/RoomCamera';
import { difficulty, distractionCount, type Difficulty } from '../systems/difficulty';
import { challenges, completedChallenges } from '../systems/challenges';
import { RoomEvents } from '../systems/RoomEvents';
import { roomEvents } from '../systems/events';
import { TouchControls } from '../ui/TouchControls';
import { bindingFromEvent } from '../ui/playerKeys';
import { skillEffects } from '../systems/skills';
import { changeHeat, paranoiaMultiplier } from '../systems/reputation';
import { stormAt } from '../systems/weather';
import { dailyStage, recordDaily, type DailyChallenge } from '../systems/daily';
import { unreadMessages } from '../systems/messages';
import { sceneButton } from '../ui/sceneButton';
import { Dre } from '../entities/Dre';
import { NightRoom } from '../systems/NightRoom';
import { AllyMenu } from '../ui/AllyMenu';
import { NightHud } from '../ui/NightHud';
import type { CoverAction } from '../systems/ally';
import { Arrival, dateCharm, GHOST_CASH } from '../systems/arrival';
import { charmDuringArrival } from '../systems/arrivalPacing';
import { RoomDoors } from '../systems/RoomDoors';
import { ArrivalEffects } from '../ui/ArrivalEffects';
import { RoomTwist } from '../systems/RoomTwist';
import { ComedyChase } from '../systems/ComedyChase';
import { DateActivity } from '../systems/DateActivity';
import { dates } from '../data/dates';
import { Rival } from '../systems/Rival';
import { ReplayRecorder } from '../systems/replay';
import { comboAction, comboFor, dialogueCharm, historyFor, makeGossip, moodFor, patienceFactor,
  secondVisit, startSocial, updateSocial } from '../systems/campaignExtras';
import { roomRumors } from '../data/rumors';
import { VisitingFriend } from '../entities/VisitingFriend';
import { availableChallenges, newUnlocks, unlockedSystems, type UnlockedSystems } from '../systems/unlocks';
import { showUnlockCards } from '../ui/UnlockCards';

export interface PracticeInit { lesson: number; parent?: string; onboarding?: boolean }
export interface RoomInit { practice?: PracticeInit; stageId?: string; seed?: number; daily?: DailyChallenge; wingman?: boolean; hireDre?: boolean; night2?: boolean }

const REACH = 55;
const TALK_REACH = 80;

export class RoomScene extends Phaser.Scene {
  tay!: Tay;
  husband!: Husband;
  private threats: Husband[] = [];
  private readonly spotSearchers = new Set<Husband>();
  private hideTimer?: Phaser.Time.TimerEvent;
  private twist?: RoomTwist;
  private chase?: ComedyChase;
  private escapeThreat?: Husband;
  private date?: DateActivity;
  private dateUsed = false;
  private dateButton?: ReturnType<typeof sceneButton>;
  private rival?: Rival;
  private social = startSocial();
  private socialLabel!: Phaser.GameObjects.Text;
  private moodIcon!: Phaser.GameObjects.Image;
  private reporters = new Set<Husband>();
  private replay = new ReplayRecorder();
  private lastSeen = false;
  private nav!: NavGrid;
  spots: HidingSpot[] = [];
  charm = 0;
  private lamps: LampLight[] = [];
  private stage!: StageData;
  private hud!: Hud;
  private roomCamera!: RoomCamera;
  private effects!: RoomFx;
  private lighting!: NightLighting;
  private lastHusbandStep = 0;
  private tayBust!: BustStyle;
  private blush!: Phaser.GameObjects.Text;
  private woman!: Phaser.GameObjects.Sprite;
  private womanName!: Phaser.GameObjects.Text;
  private cuddle?: CuddleActivity;
  private convos: Convo[] = [];
  private convoIdx = 0;
  private talking = false;
  private talkReadyAt = 0;
  private pendingTask: TaskData | null = null;
  private carrying: TaskData | null = null;
  private taskIcons = new Map<string, Phaser.GameObjects.Text>();
  private exitMarkers: Phaser.GameObjects.Arc[] = [];
  private inSpot: HidingSpot | null = null;
  private lastStep = 0;
  private lastBump = 0;
  private over = false;
  private alerted = false;
  private escapes = 0;
  private bluffs = 0;
  private cheapTricks = 0;
  private stats: Stats = { charm: 5, stealth: 5, speed: 5, escape: 5 };
  private perks: string[] = [];
  private distractionsLeft = 0;
  private startTime = 0;
  private prevLevel: Level = 'calm';
  private breath!: BreathChallenge;
  private phone?: PhoneEvent;
  private dancing = false;
  private elapsed = 0;
  private style = 0;
  private conePass = false;
  private conePassAlert = false;
  private mode!: Difficulty;
  private randomEvents?: RoomEvents;
  private touch!: TouchControls;
  private touchDetected = false;
  private suspicious = false;
  private hides = 0;
  private throws = 0;
  private dancePerfect = false;
  private cuddleCompleted = false;
  private cuddleSeen = false;
  private attempt!: RoomInit;
  private skills!: ReturnType<typeof skillEffects>;
  private rerolls = 0;
  private retriedBluff = false;
  private dre?: Dre;
  private knockReady = 0;
  private talkReady = 0;
  private sneezeReady = 0;
  private thunder = { flash: false, masksNoise: false };
  private phoneButton?: ReturnType<typeof sceneButton>;
  available!: UnlockedSystems;
  private night!: NightRoom;
  private nightHud!: NightHud;
  private allyMenu?: AllyMenu;
  private arrival!: Arrival;
  private arrivalEffects!: ArrivalEffects;
  private doors!: RoomDoors;
  private makeFriend!: () => VisitingFriend;
  private friend?: VisitingFriend;
  private homeAudioAt = 0;
  private set?: ReturnType<typeof outfitSet>;
  private ngPlus = 0;
  private season?: Season;
  private countdown = false;
  private celebrated = false;
  private intel = false;
  private decoyReady = false;
  private panicHistory: PanicHistory = {};
  private panicUntil = 0;
  private expandedMap!: ExpandedMap;
  private performance = new AutoPerformance();
  private hired?: HiredDre;
  private dreOrders?: DreOrders;
  private guide?: PracticeGuide;
  private practiceGhost = false;
  private restartButton?: ReturnType<typeof sceneButton>;
  private arrivalMusicUntil = 0;
  private showedCharmCap = false;
  private replyDebt = 0;

  constructor() { super('Room'); }

  get charmFull() { return this.charm >= CHARM_FULL; }

  create(data: RoomInit = {}) {
    this.time.timeScale = 1;
    this.physics.world.timeScale = 1;
    this.attempt = data;
    this.guide = undefined;
    this.practiceGhost = false;
    this.stage = data.daily ? dailyStage(data.daily, roomStages) : stages.find((s) => s.id === data.stageId) ?? stages[0];
    const save = loadSave();
    if (data.practice) this.stage = practiceStage(data.practice.lesson);
    const campaign = !data.daily && !this.stage.reach && !data.practice;
    const available = this.available = unlockedSystems(save, {
      night2: data.night2, daily: !!data.daily, practiceLesson: data.practice?.lesson,
    });
    const cards = campaign && !save.ngPlus && !data.night2
      ? newUnlocks(this.stage.order, available, save.unlocksSeen) : [];
    this.ngPlus = campaign ? save.ngPlus : 0;
    this.season = campaign && available.has('events') ? seasonOn(new Date(), settings.seasonal) : undefined;
    this.countdown = this.celebrated = false;
    const roomPrep = campaign && available.has('prep');
    this.intel = roomPrep && save.intel.includes(this.stage.id);
    const prep = roomPrep ? save.prep[this.stage.id] ?? [] : [];
    this.decoyReady = prep.includes('decoy');
    if (this.ngPlus) this.stage = smarterVisit(this.stage, this.ngPlus);
    else if (campaign && data.night2) this.stage = secondVisit(this.stage);
    this.stage = prepareRoom(this.stage, prep);
    if (this.season) this.stage = seasonalRoom(this.stage, this.season);
    this.stage = {
      ...this.stage,
      room: available.has('doors') ? this.stage.room : { ...this.stage.room, doors: [] },
      ally: available.has('ally') ? this.stage.ally : undefined,
      evidence: available.has('evidence') ? this.stage.evidence : [],
      props: available.has('disguise') ? this.stage.props : [],
      opportunities: available.has('opportunities') ? this.stage.opportunities : [],
      challenges: availableChallenges(this.stage.challenges, available),
      rival: available.has('rival') && this.stage.rival,
    };
    const room = this.stage.room;
    this.panicHistory = {};
    this.panicUntil = 0;
    this.performance = new AutoPerformance();
    this.hired = this.dreOrders = this.restartButton = undefined;
    const reply = campaign && available.has('phone') ? save.replyCharm[this.stage.id] : undefined;
    this.replyDebt = Math.max(0, -(reply ?? 0));
    if (reply !== undefined) {
      delete save.replyCharm[this.stage.id];
      writeSave(save);
    }
    const history = historyFor(data.daily ? [] : save.gossip, this.stage.order);
    this.threats = [];
    this.spotSearchers.clear();
    this.hideTimer = undefined;
    this.reporters.clear();
    this.chase = this.escapeThreat = this.date = this.rival = undefined;
    this.social = startSocial();
    this.replay = new ReplayRecorder();
    this.lastSeen = this.dateUsed = false;
    const seed = data.daily?.seed ?? data.seed ?? Phaser.Math.Between(0, 0x7fffffff);
    const firstApartment = this.stage.order === 1 && !save.apartmentAttempted && save.unlockedStage <= 1;
    if (firstApartment && !data.daily) {
      save.apartmentAttempted = true;
      writeSave(save);
    }
    this.skills = skillEffects(save.skills);
    this.rerolls = this.skills.rerolls;
    this.retriedBluff = false;
    this.dre = undefined;
    this.knockReady = this.talkReady = this.sneezeReady = 0;
    this.thunder = { flash: false, masksNoise: false };
    this.mode = data.daily || data.practice ? 'Normal' : settings.difficulty;
    this.arrival = new Arrival(this.stage, this.mode, seed, available.has('events') && !firstApartment && !this.stage.reach && data.daily?.modifier !== 'early');
    this.friend = undefined;
    this.homeAudioAt = 0;
    this.arrivalMusicUntil = 0;
    this.showedCharmCap = false;
    sfx.setMusic('calm');
    Object.assign(this, {
      over: false, inSpot: null, prevLevel: 'calm', charm: Math.max(0, reply ?? 0), convoIdx: 0, talking: false, talkReadyAt: 0,
      pendingTask: null, carrying: null, alerted: false, startTime: this.time.now, exitMarkers: [],
      escapes: 0, distractionsLeft: this.canThrow ? distractionCount(this.stage.distractions, this.mode) + this.skills.throws : 0,
      elapsed: 0, style: 0,
      conePass: false, conePassAlert: false, dancing: false, lastStep: 0, lastBump: 0, lastHusbandStep: 0,
      suspicious: false, hides: 0, throws: 0, dancePerfect: false, cuddleCompleted: false, cuddleSeen: false,
      touchDetected: this.sys.game.device.input.touch,
    });
    this.taskIcons = new Map();
    const script = (dialogue as Record<string, { convos: Convo[]; pillowTalk: PillowTalk }>)[this.stage.id];
    this.convos = data.practice ? practiceConvos : script?.convos ?? [];
    if (!available.has('dance')) {
      this.convos = this.convos.map((convo) => ({
        ...convo,
        nodes: Object.fromEntries(Object.entries(convo.nodes).map(([id, node]) => [
          id, { ...node, choices: node.choices.filter((choice) => choice.minigame !== 'dance') },
        ])),
      }));
    }
    const first = this.convos[0];
    const visit = campaign && (data.night2 || this.ngPlus || save.gallery.results[this.stage.id]);
    const memory = visit ? memoryOpener(save.memories[this.stage.id] ?? [], !!this.ngPlus) : '';
    const rumor = [memory, history.latest && roomRumors[history.latest]].filter(Boolean).join(' ');
    if (first && rumor) {
      this.convos = [{ ...first, nodes: { ...first.nodes, [first.start]: {
        ...first.nodes[first.start], text: rumor + ' ' + first.nodes[first.start].text,
      } } }, ...this.convos.slice(1)];
    }

    this.physics.world.setBounds(0, 0, room.width, room.height);
    this.roomCamera = new RoomCamera(this, room);
    const built = buildRoom(this, room, this.stage.theme, this.stage.weather, this.stage.time);
    this.doors = new RoomDoors(this, room.doors, built.blockers, () => [
      this.tay, this.woman, ...this.threats.filter((actor) => !actor.offMap),
      ...(this.dre && !this.dre.bailed ? [this.dre] : []), ...(this.friend ? [this.friend.actor] : []),
    ], (at, player) => {
      sfx.play('creak');
      if (player) this.emitNoise(at, 148);
      else this.effects.noise(at, 96);
    });
    if (data.daily?.modifier === 'dark') built.lamps.forEach((lamp) => setLamp(lamp, false));
    this.effects = this.roomCamera.ui(() => new RoomFx(this));
    this.lighting = new NightLighting(this, room.width, room.height, built.lamps, built.windows, this.stage.time);
    this.lamps = built.lamps;
    this.twist = this.stage.twist ? new RoomTwist(this, this.stage.twist, built.blockers) : undefined;
    sfx.setStudio(this.twist?.kind === 'salsa');
    if (this.twist) this.roomCamera.ui(() => this.twist!.createStatus(this));
    this.spots = room.hidingSpots.map((s) => new HidingSpot(this, s));

    // Exits: dim until the charm meter is full.
    for (const e of room.exits) {
      const m = this.add.circle(e.x, e.y, 18, colors.gold, 0.08).setStrokeStyle(2, colors.gold, 0.3).setDepth(6);
      icon(this, e.type === 'door' ? 'door' : 'window', e.x, e.y, colors.gold, 21).setDepth(6.1).setAlpha(0.68);
      this.exitMarkers.push(m);
    }
    this.bluffs = 0;
    this.cheapTricks = 0;

    const w = this.stage.woman;
    this.woman = this.add.sprite(w.x, w.y, data.practice ? makeDreArt(this) : makeWomanArt(this, w), firstFrame).setDepth(7);
    this.physics.add.existing(this.woman, true);
    animateCharacter(this.woman, 'idle');
    this.blush = this.add.text(w.x, w.y - 25, '♥   ♥', { fontFamily: fonts.family, fontSize: '13px', color: '#ffa8d1', stroke: '#35172b', strokeThickness: 2 })
      .setOrigin(0.5).setDepth(8).setAlpha(0);
    this.womanName = this.add.text(w.x, w.y - 36, w.name, {
      fontFamily: fonts.family, fontSize: '14px', color: hex(colors.magenta),
    }).setOrigin(0.5).setDepth(7);

    this.tayBust = tayBust(save.look);
    const [outfit = this.tayBust.outfit, accent = this.tayBust.accent] = getOutfit(save.equippedOutfit)?.colors ?? [];
    this.tayBust = { ...this.tayBust, outfit, accent };
    const lo = loadout(save.equippedOutfit, save.equippedAccessory);
    this.set = outfitSet(save.equippedOutfit, save.equippedAccessory);
    this.stats = lo.stats;
    this.perks = lo.perks;
    this.phone = available.has('phone') ? new PhoneEvent(this.perks.includes('vibrate')) : undefined;
    this.tay = new Tay(this, room.spawn.x, room.spawn.y, save.equippedOutfit, save.equippedAccessory, save.look).setDepth(7);
    this.tay.speedStat = this.stats.speed;
    this.tay.stealthStat = this.stats.stealth;
    this.physics.add.collider(this.tay, this.woman);
    this.physics.add.collider(this.tay, this.doors.solids);
    this.physics.add.collider(this.tay, built.solids, () => {
      if (this.tay.mode === 'run' && this.time.now - this.lastBump > 600) {
        this.lastBump = this.time.now;
        this.emitNoise(this.tay, 220 * this.skills.noise); // bumped furniture
        if (shakeEnabled()) this.cameras.main.shake(80, 0.002);
      }
    });

    const nav = new NavGrid(room.width, room.height, 20, built.solidRects, 20);
    if (data.hireDre && campaign && available.has('dre')) {
      const fee = wingmanFee(this.stage.order, this.mode);
      if (save.cash >= fee) {
        save.cash -= fee;
        writeSave(save);
        this.hired = new HiredDre(fee, save.dreUpgrades);
      }
    }
    if ((data.wingman || this.hired) && campaign && available.has('dre')) {
      const cell = nav.nearestFree(...nav.cellOf({ x: room.spawn.x + 42, y: room.spawn.y }));
      this.dre = new Dre(this, cell ? nav.center(...cell) : room.spawn);
      this.physics.add.collider(this.dre, built.solids);
      this.physics.add.collider(this.dre, this.doors.solids);
      this.physics.add.collider(this.dre, this.woman);
    }
    const husband = this.stage.husband;
    this.nav = nav;
    const profiles = this.stage.husbands ?? [husband];
    this.threats = profiles.map((profile, index) => {
      const paranoia = Math.min(1, profile.paranoia * paranoiaMultiplier(data.daily ? 0 : save.repHeat) + history.wary);
      const actor = new Husband(this, { ...profile, paranoia, sightFactor: (profile.sightFactor ?? 1) * (this.set && 'sight' in this.set ? this.set.sight : 1) * (this.ngPlus ? 1.2 : 1) }, {
      nav, blockers: built.blockers, lights: this.lamps, spots: this.spots, tay: this.tay,
      weather: this.stage.weather, stormFlash: () => this.thunder.flash, thunderMasks: () => this.thunder.masksNoise,
      thermal: () => this.twist?.thermal ?? false,
      reflected: (...args) => this.twist?.reflected(...args) ?? false,
      obscured: (...args) => this.twist?.obscured(...args) ?? false,
      escort: () => this.threats.find((lead) => lead.cfg.name === profile.escortOf && !lead.offMap),
      followDoor: (actor, next) => this.doors.follow(actor, next, true),
      doorTransmission: (from, to) => this.doors.transmission(from, to),
      onCaught: (why) => this.caught(why, actor),
      onSearchOccupied: (spot) => this.checkBreath(spot, actor),
      onBagDrop: index ? undefined : (at) => this.arrivalEffects.dropBag(at),
      onDisguise: () => index === 0 && !this.chase && this.night.canDisguise(this.nightBusy),
      onBluffClose: () => this.night.bluff(this.nightBusy),
      onArrive: () => {
        if (index) return;
        sfx.play('arrive');
        sfx.bark('home', this.stage.husband.voice);
        this.floatText(this.husband.x, this.husband.y - 32, 'I’m home!', colors.gold);
        this.arrivalMusicUntil = this.elapsed + 7000;
        if (!settings.reducedMotion) this.roomCamera.peek();
        this.hud.flash(`${this.stage.husband.name} is home!`, colors.red);
        if (shakeEnabled()) this.cameras.main.shake(200, 0.004);
      },
      }, this.mode);
      this.physics.add.collider(actor, built.solids);
      this.physics.add.collider(actor, this.doors.solids);
      return actor;
    });
    this.husband = this.threats[0];
    if (this.season) seasonalDecor(this, this.stage, this.season);
    if (this.decoyReady) icon(this, 'phone', husband.spawn.x - 24, husband.spawn.y + 21, colors.teal, 22).setDepth(7);
    if (this.season === 'halloween') [this.tay, this.woman, ...this.threats, ...(this.dre ? [this.dre] : [])]
      .forEach((actor, i) => costume(this, actor, i));
    if (!room.exits.some((exit) => dist(exit, husband.spawn) < 19)) {
      icon(this, 'door', husband.spawn.x, husband.spawn.y, colors.lavender, 23).setDepth(5.8).setAlpha(0.65);
    }
    this.makeFriend = () => new VisitingFriend(this, husband.spawn, husband.patrol, nav, this.doors, built.blockers, this.lamps);
    this.arrivalEffects = new ArrivalEffects(this, husband.spawn, built.windows, room,
      (message, color, hold) => this.hud.flash(message, color, hold),
      (point, radius) => this.effects.noise(point, radius));
    this.night = new NightRoom(this, this.stage, this.mode, nav, this.tay, this.woman, this.husband, this.perks.includes('cologne'), this.arrival, {
      message: (message) => this.hud.flash(message, colors.teal, 1400),
      line: (point, line) => this.floatText(point.x, point.y - 41, line, colors.teal),
      noise: (point, radius) => this.emitNoise(point, radius),
      cutaway: (line) => {
        if (this.intel) {
          this.intel = false;
          this.awardStyle('homework');
          this.hud.flash('Did My Homework · +35 STYLE', colors.teal, 2800);
        }
        this.showOpportunity(line);
      },
      quietPet: () => this.randomEvents?.quietPet(),
      stallText: (request, reply, seconds) => this.arrivalEffects.stall(w.name, husband.name, request, reply, seconds),
      followDoor: (actor, next) => this.doors.follow(actor, next, true),
      bluff: (_prop, convo, end) => {
        let correct = 0;
        this.bluffs++;
        this.closeAlly();
        this.talking = true;
        this.tay.locked = true;
        this.scene.launch('Dialogue', {
          speaker: `${this.husband.cfg.name} · Bluff`, convo, tay: this.tayBust,
          top: this.tay.y > this.cameras.main.worldView.centerY,
          portrait: husbandPalette(this.husband.cfg.look),
          onChoice: (choice) => { correct += choice.charm; },
          onEnd: (finished) => {
            this.talking = this.tay.locked = false;
            end(correct, finished);
          },
        } satisfies DialogueInit);
      },
    });

    this.night.scentEvidence = (point) => this.twist?.scent(point, this.husband) ?? false;
    if (this.stage.rival) this.rival = new Rival(this, husband.spawn, this.woman, nav,
      (actor, next) => this.doors.follow(actor, next, true),
      (line) => this.hud.flash(line, colors.gold, 3800), () => this.applyCharm(-8), this.stage.order === 12);
    this.lighting.update(this.tay, this.husband);
    const indicators = this.roomCamera.ui(() => {
      this.hud = new Hud(this, this.canThrow);
      this.socialLabel = this.add.text(640, 161, '', { fontFamily: fonts.family, fontSize: '18px',
        color: '#ffe3a6', backgroundColor: '#19152d', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(34);
      this.moodIcon = icon(this, 'heart', 580, 175, colors.gold, 22).setDepth(35);
      this.dateButton = this.stage.reach || !available.has('dates') ? undefined : sceneButton(this, 640, 635, 340,
        (data.practice ? practiceDate.title : dates[this.stage.id]?.title ?? 'Date activity') + ' · T', () => this.startDate(), 58);
      this.dateButton?.group.setDepth(35).setVisible(false);
      this.nightHud = new NightHud(this, !!this.night.patience);
      this.allyMenu = this.night.patience ? new AllyMenu(this, (action) => this.chooseCover(action), () => this.closeAlly()) : undefined;
      mobilePanel(this, () => this.allyMenu?.mobileTitle || this.date?.label || this.guide?.mobileCopy || '',
        () => this.allyMenu?.visible ? 'ally' : this.date ? 'room-date' : 'room-action');
      this.phoneButton = this.phone ? sceneButton(this, 869, 48, 172, 'Phone · F', () => this.openPhone(), 40) : undefined;
      this.phoneButton?.group.setDepth(35).setData('mobileHidden', true);
      this.refreshPhoneBadge();
      if (this.dre) this.add.text(31, 100, this.hired ? 'DRE · Z commands' : 'DRE   IJKL · U knock · O talk / sneeze', {
        fontFamily: fonts.family, fontSize: '16px', color: '#c4ffeb', backgroundColor: '#141835', padding: { x: 8, y: 4 },
      }).setDepth(32);
      this.expandedMap = new ExpandedMap(this, room, built.solidRects, available);
      this.hud.initMinimap(room, built.solidRects, room.exits, () => this.expandedMap.toggle());
      if (this.hired) this.dreOrders = new DreOrders(this, (order) => { if (this.hired) this.hired.command = order; });
      this.hud.setOutfit(this.tay.texture.key, getOutfit(save.equippedOutfit)?.name ?? 'Classic Fit');
      this.breath = new BreathChallenge(this);
      this.touch = new TouchControls(this, {
        use: () => this.interact(), throw: this.canThrow ? () => this.throwDistraction() : undefined,
        phone: this.phone && { silence: () => this.silencePhone(), open: () => this.openPhone() },
        pause: () => this.openPause(), ask: this.allyMenu && (() => this.openAlly()),
        map: () => this.expandedMap.toggle(), dre: this.hired && (() => this.dreOrders?.toggle()),
        drop: available.has('disguise') ? () => this.dropProp() : undefined,
        zoom: (active) => this.roomCamera.setWide(active),
      });
      if (data.practice) {
        const retry = () => this.scene.restart(this.attempt);
        this.guide = new PracticeGuide(this, data.practice.lesson, retry, () => this.nextPractice(), () => this.skipPractice());
      } else if (campaign && this.touchDetected) coachMarks(this);
      showUnlockCards(this, cards);
      return { husbands: this.threats.map((actor, i) => new EdgeIndicator(this, actor.texture.key, i * 52)), woman: new EdgeIndicator(this, this.woman.texture.key) };
    });
    this.tay.touch = this.touch;
    if (data.practice) this.configurePractice(data.practice.lesson);
    if (campaign && data.night2) firstTimeTip(this, 'night2', () => this.hud.flash('Night 2: His routine, clues, and hiding spots have changed.', colors.lavender, 3200));
    this.randomEvents = available.has('events') ? new RoomEvents(this, this.stage, nav, this.husband, this.tay, this.woman, this.lamps,
      (kind) => {
        if (kind === 'pizza' || kind === 'neighbor') sfx.play('knock');
        this.roomCamera.ui(() => this.hud.event(roomEvents[kind].title, roomEvents[kind].icon));
      },
      (point, radius) => { sfx.play('bark'); this.floatText(point.x, point.y - 20, 'Woof!', colors.gold); this.emitNoise(point, radius, false, false); },
      seed, (actor, next) => this.doors.follow(actor, next, actor === this.woman), !!data.daily) : undefined;
    this.night.bluffBonus = this.set && 'bluff' in this.set ? this.set.bluff : 0;
    this.night.noticeMultiplier = this.ngPlus ? 1.3 : 1;
    this.roomCamera.follow(this.tay, (view) => {
      const husband = this.threats.map((actor, i) => indicators.husbands[i].update(view, actor, !actor.offMap, actor.level)).find(Boolean);
      indicators.woman.update(view, this.woman, true, undefined, husband);
      this.hud.updateMinimap(view, [
        { x: this.woman.x, y: this.woman.y, color: colors.magenta },
        ...this.threats.filter((actor) => !actor.offMap).map((actor, i) => ({ x: actor.x, y: actor.y, color: i ? colors.gold : colors.red, r: 3.5 })),
        ...(this.friend ? [{ x: this.friend.actor.x, y: this.friend.actor.y, color: colors.yellow, r: 3 }] : []),
        { x: this.tay.x, y: this.tay.y, color: 0xffffff, hidden: this.tay.hidden },
        ...(this.dre && !this.dre.bailed ? [{ x: this.dre.x, y: this.dre.y, color: colors.green }] : []),
      ]);
    });
    const bed = room.furniture.find((f) => f.type === 'bed');
    const bedAccess = bed && (room.hidingSpots.find((s) => s.type === 'bed') ?? { x: bed.x + bed.w / 2, y: bed.y + bed.h + 25 });
    this.cuddle = available.has('cuddle') && !this.stage.reach && bed && bedAccess && script?.pillowTalk
      ? new CuddleActivity(this, this.roomCamera, nav, bed, bedAccess, this.tay, this.woman, script.pillowTalk, {
        talk: () => this.pillowTalk(),
        kiss: (at) => { haptic(35); this.effects.heartBurst(at, 8); },
        creak: (at, radius) => { this.replay.event('creak'); this.emitNoise(at, radius); },
        light: (on) => {
          const lamp = [...this.lamps].sort((a, b) => dist(a, this.tay) - dist(b, this.tay))[0];
          if (lamp && !this.lampsUnavailable) setLamp(lamp, on);
        },
        followDoor: (actor, next) => this.doors.follow(actor, next, true),
        cutaway: () => {
          if (data.daily) return;
          const current = loadSave();
          if (!current.gallery.cuddles.includes(this.stage.id)) {
            current.gallery.cuddles.push(this.stage.id);
            writeSave(current);
          }
        },
        complete: () => {
          this.cuddleCompleted = true;
          this.remember({ kind: 'cuddle' });
          this.night.spawn('cuddle', this.tay);
          this.applyCharm(cuddleCharm(this.stats.charm, this.perks, this.skills.charm * this.skills.cuddle));
          this.womanName.setVisible(true);
        },
      }) : undefined;
    if (this.stage.reach) {
      this.charm = CHARM_FULL; // no charming here: exits are open from the start
      this.lightExits();
      this.hud.flash(`Get to ${w.name}. Don't let ${this.stage.husband.name} start anything.`, colors.gold, 2600);
    } else if (this.arrival.surprise?.kind === 'asleep') {
      const couch = this.stage.timeline?.find((phase) => phase.kind === 'tv')?.point ?? husband.spawn;
      this.husband.sleepAt(couch, room.furniture.find((item) => item.type === 'couch'));
      this.hud.flash(this.arrival.surprise.text, colors.gold, 3500);
    } else if (this.arrival.arrivalAt > 0) {
      if (memory) this.hud.flash(w.name + ': ' + memory, colors.lavender, 4000);
      else if (this.replyDebt) this.hud.flash('Left on read · Make up ' + this.replyDebt + ' charm.', colors.lavender, 3000);
      else if (!data.practice) this.hud.flash(`Charm ${w.name} while you have the place to yourselves.`, colors.gold, 2400);
    }

    const kb = this.input.keyboard!;
    kb.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) return;
      const key = bindingFromEvent(event);
      if (this.allyMenu?.visible) {
        event.stopPropagation();
        if (key === settings.bindings.pause || key === settings.bindings.ally) this.closeAlly();
        else if (key === 'UP' || key === 'DOWN') this.allyMenu.move(key === 'UP' ? -2 : 2);
        else if (key === 'LEFT' || key === 'RIGHT') this.allyMenu.move(key === 'LEFT' ? -1 : 1);
        else if (key === 'ENTER' || key === settings.bindings.use) this.allyMenu.pick();
        else if (/^[1-4]$/.test(key)) this.allyMenu.pick(Number(key) - 1);
        return;
      }
      if (this.over && this.restartButton && (key === 'ENTER' || key === settings.bindings.use)) { this.scene.restart(this.attempt); return; }
      if (this.guide && key === 'ENTER' && this.guide.done && !this.talking) { this.guide.advance(); return; }
      if (this.guide && key === 'J' && !this.talking) { this.scene.restart(this.attempt); return; }
      if (key === 'M' || (this.expandedMap.visible && key === 'ESC')) { this.expandedMap.toggle(); return; }
      if (this.expandedMap.visible) return;
      if (key === 'Z' && this.dreOrders) { this.dreOrders.toggle(); return; }
      if (this.dreOrders?.visible) {
        if (key === 'ESC') this.dreOrders.toggle();
        else if (key === 'UP' || key === 'LEFT') this.dreOrders.move(-1);
        else if (key === 'DOWN' || key === 'RIGHT') this.dreOrders.move(1);
        else if (key === 'ENTER') this.dreOrders.pick();
        return;
      }
      if (this.dre && !this.hired && (key === 'U' || key === 'O')) return this.wingmanAction(key === 'U');
      const bindings = settings.bindings;
      if (key === 'T' && key !== bindings.use) return this.startDate();
      if (key === bindings.ally) return this.openAlly();
      if (key === bindings.drop) return this.dropProp();
      if (key === bindings.hub) return this.openPhone();
      if (key === bindings.use) this.interact();
      if (key === bindings.throw) this.throwDistraction();
      if (key === bindings.phone) this.silencePhone();
      if (key === bindings.pause && (this.cuddle?.active || !this.talking)) {
        event.stopPropagation();
        if (this.cuddle?.active) this.leaveCuddle();
        else this.openPause();
      }
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, clicked: Phaser.GameObjects.GameObject[]) => {
      if (pointer.wasTouch) this.touchDetected = true;
      if (this.expandedMap.visible || this.dreOrders?.visible || !pointer.wasTouch || !settings.oneThumb || clicked.length || !this.touch.visible || this.date) return;
      const target = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.tay.travel = nav.findPath(this.tay, target) ?? [];
      this.touch.placeAction(pointer.x);
    });
    this.input.gamepad?.on('down', (pad: Phaser.Input.Gamepad.Gamepad, btn: Phaser.Input.Gamepad.Button) => {
      if (pad === this.input.gamepad?.pad2) {
        if (btn.index === 2 || btn.index === 3) this.wingmanAction(btn.index === 2);
        return;
      }
      if (this.allyMenu?.visible) {
        if (btn.index === 0) this.allyMenu.pick();
        if (btn.index === 1 || btn.index === 5 || btn.index === 9) this.closeAlly();
        if (btn.index >= 12 && btn.index <= 15) this.allyMenu.move([-2, 2, -1, 1][btn.index - 12]);
        return;
      }
      if (this.over && this.restartButton && btn.index === 0) { this.scene.restart(this.attempt); return; }
      if (this.expandedMap.visible) { if (btn.index === 1) this.expandedMap.toggle(); return; }
      if (this.dreOrders?.visible) {
        if (btn.index === 0) this.dreOrders.pick();
        if (btn.index === 1) this.dreOrders.toggle();
        if (btn.index >= 12 && btn.index <= 15) this.dreOrders.move(btn.index % 2 ? 1 : -1);
        return;
      }
      if (btn.index === 12 && this.dreOrders && !this.nightBusy) { this.dreOrders.toggle(); return; }
      if (this.guide?.done && btn.index === 0 && !this.talking) { this.guide.advance(); return; }
      if (btn.index === 5) this.openAlly();
      if (btn.index === 2) this.startDate();
      if (btn.index === 10) this.dropProp();
      if (btn.index === 8) this.openPhone();
      if (btn.index === 0 && !this.talking) this.interact();
      if (btn.index === 1 && this.cuddle?.active && !this.talking) this.leaveCuddle();
      if (btn.index === 3) this.throwDistraction();
      if (btn.index === 4) this.silencePhone();
      if (btn.index === 9) this.openPause();
    });
    this.events.on(Phaser.Scenes.Events.RESUME, this.refreshPhoneBadge, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.refreshPhoneBadge, this);
      this.stopActivities();
      this.chase?.destroy();
      sfx.setStudio(false);
      sfx.setMusic('calm');
    });
  }

  photoCamera() { return this.roomCamera.freeCamera(); }

  private get nightBusy() {
    return this.over || !!this.chase || !!this.date || this.talking || this.dancing || this.breath.active || !!this.cuddle?.active || this.night.tidying;
  }

  private openAlly() {
    if (!this.allyMenu || this.nightBusy || this.tay.locked || this.tay.hidden || this.randomEvents?.neighbor) return;
    this.allyMenu.open();
    this.tay.locked = true;
    this.updateAllyMenu();
  }

  private updateAllyMenu() {
    if (this.allyMenu?.visible) this.allyMenu.update(this.stage.woman.name,
      this.night.patience!.value(this.charm), this.night.options(this.charm));
  }

  private closeAlly() {
    if (!this.allyMenu?.visible) return;
    this.allyMenu.close();
    this.tay.locked = false;
  }

  private chooseCover(action: CoverAction) {
    const used = this.night.ask(action, this.charm);
    if (used && action === 'stall') this.practiceAction('stall');
    if (used && action === 'block') this.practiceAction('cover');
    if (used && action !== 'stall') this.panic('cover');
    if (used || !this.night.patience?.willing(this.charm, this.elapsed)) this.closeAlly();
  }

  private dropProp() {
    if (!this.nightBusy && !this.tay.locked && !this.tay.hidden && this.husband.state !== 'disguised') this.night.drop();
  }

  private showOpportunity(line: string) {
    if (this.stage.reach) this.cheapTricks++;
    this.tay.setVelocity(0, 0);
    this.scene.pause();
    this.scene.launch('Cutscene', { stageId: this.stage.id, opportunity: { line, done: () => this.scene.resume() } });
    this.scene.bringToTop('Cutscene');
  }

  private refreshPhoneBadge() {
    if (!this.phoneButton) return;
    const save = loadSave();
    const count = unreadMessages(clearedRooms(save), save.readMessages);
    const label = `Phone · ${keyLabel(settings.bindings.hub)}`;
    this.phoneButton.text.setText(count ? `${label}   ${count} new` : label);
  }

  private openPhone() {
    if (!this.phone || this.over || !this.scene.isActive()) return;
    const overlays = this.activeOverlays();
    overlays.forEach((key) => this.scene.pause(key));
    this.scene.pause();
    this.scene.launch('Phone', { parent: 'Room', overlays, hints: this.night.hints, from: this.stage.woman.name });
    this.scene.bringToTop('Phone');
  }

  private activeOverlays() { return ['Dialogue', 'Dance'].filter((key) => this.scene.isActive(key)); }

  private wingmanAction(knock: boolean) {
    const dre = this.dre;
    if (!dre || this.hired || dre.bailed || this.over || !this.scene.isActive()) return;
    const now = this.elapsed;
    if (knock) {
      if (now < this.knockReady) return;
      const door = this.stage.room.exits.some((exit) => exit.type === 'door' && dist(dre, exit) < 90);
      if (!door && dist(dre, this.stage.husband.spawn) >= 90) {
        this.floatText(dre.x, dre.y - 27, 'Find a door first!', colors.gold);
        return;
      }
      this.knockReady = now + 4500;
      sfx.play('knock');
      this.floatText(dre.x, dre.y - 27, 'Ding-dong!', colors.gold);
      this.lureFromDre(dre, 530);
    } else if (!this.husband.offMap && dist(dre, this.husband) < 88 && now >= this.talkReady && this.husband.smallTalk(dre)) {
      this.talkReady = now + 12_000;
      this.floatText(dre.x, dre.y - 27, 'How about that game?', colors.green);
    } else if (now >= this.sneezeReady) {
      this.sneezeReady = now + 5000;
      sfx.play('sneeze');
      this.floatText(dre.x, dre.y - 27, 'Achoo!', colors.gold);
      this.lureFromDre(dre, 340);
    }
  }

  private lureFromDre(dre: Dre, radius: number) {
    this.effects.noise(dre, radius);
    this.arrivalNoise(dre, radius);
    if (dist(dre, this.husband) <= radius * this.doors.transmission(dre, this.husband) * this.husband.cfg.hearing * difficulty[this.mode].hearing) {
      this.husband.distractTo(dre);
    }
  }

  private updateDre(delta: number) {
    const dre = this.dre;
    if (!dre || dre.bailed || this.over) return;
    if (this.hired) this.hired.update(this.elapsed, dre, this.husband, this.tay, this.night, this.nav, !!this.date || !!this.cuddle?.active,
      this.stage.husband.spawn, (next) => this.doors.follow(dre, next, true), (line) => {
        if (line === 'Dre faked a sneeze.' && this.breath.active) {
          this.breath.cancel();
          this.spotSearchers.delete(this.husband);
          this.tay.locked = false;
        }
        this.hud.flash(line, colors.green, 2000);
        const save = loadSave();
        save.dreAssists++;
        if (save.dreAssists >= 10 && !save.achievements.includes('bestWingman')) save.achievements.push('bestWingman');
        writeSave(save);
      });
    else dre.update();
    if (!dre.watch(this.husband.canSee(dre), delta)) return;
    this.floatText(dre.x, dre.y - 30, 'Wrong apartment!', colors.green);
    if (this.hired) {
      this.husband.meter += 12;
      this.hud.flash('Dre: “I’m the cable guy’s cable guy!”', colors.gold, 2700);
      dre.bail();
      return;
    }
    this.hud.flash('Dre bails. “I thought this was my book club!”  ·  −1 star', colors.gold, 2400);
    dre.bail();
  }

  private recordHeat(change: Parameters<typeof changeHeat>[1]) {
    if (this.attempt.daily || this.attempt.practice) return;
    const save = loadSave();
    save.repHeat = changeHeat(save.repHeat, change);
    writeSave(save);
  }

  private openPause() {
    if (this.over || !this.scene.isActive()) return;
    const overlays = this.activeOverlays();
    overlays.forEach((key) => this.scene.pause(key));
    this.scene.pause();
    this.scene.launch('Pause', { attempt: this.attempt, overlays });
    this.scene.bringToTop('Pause');
  }

  private stopActivities() {
    if (this.talking) this.scene.stop('Dialogue');
    if (this.dancing) this.scene.stop('Dance');
    this.talking = this.dancing = false;
    this.date?.destroy();
    this.date = undefined;
    if (this.breath?.active) this.breath.cancel();
    for (const searcher of this.spotSearchers) searcher.finishSpotCheck(false);
    this.spotSearchers.clear();
  }

  private nearest<T extends { x: number; y: number }>(items: T[], reach = REACH): T | null {
    let best: T | null = null, bd = reach;
    for (const it of items) { const d = dist(this.tay, it); if (d < bd && this.doors.transmission(this.tay, it) === 1) { bd = d; best = it; } }
    return best;
  }

  private get lampsUnavailable() { return this.attempt.daily?.modifier === 'dark' || this.randomEvents?.lightsOut; }
  private get canThrow() { return !this.attempt.practice && this.available.has('combo'); }

  private nearWoman() {
    return !this.night.allyBusy && !this.randomEvents?.neighbor && dist(this.tay, this.woman) < TALK_REACH
      && this.doors.transmission(this.tay, this.woman) === 1;
  }
  private nearTask() {
    const t = this.pendingTask;
    return t && !this.carrying && dist(this.tay, t) < REACH ? t : null;
  }
  private nearExit(): ExitData | null {
    if (!this.charmFull) return null;
    // Ryanna's chapter: only the balcony (first exit) leads to her.
    return this.nearest(this.stage.reach ? this.stage.room.exits.slice(0, 1) : this.stage.room.exits);
  }

  private get mood() {
    if (!this.available.has('combo')) return 'happy';
    return moodFor(this.social, this.elapsed, this.threats.some((actor) => !actor.offMap && dist(actor, this.woman) < 200));
  }

  private startDate() {
    const activity = this.attempt.practice?.lesson === 2 ? practiceDate : dates[this.stage.id];
    if (!activity || !this.dateButton || this.dateUsed || this.nightBusy || this.tay.locked || this.tay.hidden || !this.nearWoman()) return;
    if (!this.arrival.entered && !this.attempt.practice) {
      this.hud.flash('The date activity opens once he gets home.', colors.gold, 1600);
      return;
    }
    this.dateUsed = true;
    this.tay.travel = [];
    this.replay.event('date');
    this.date = this.roomCamera.ui(() => new DateActivity(this, this.tay, activity, (success) => {
      this.date = undefined;
      if (success) this.practiceAction('date');
      else if (this.attempt.practice) this.dateUsed = false;
      this.addCharm(success ? 24 : -5, true);
      this.hud.flash(success ? 'Date activity complete · +Charm' : 'Date activity ended', success ? colors.gold : colors.red);
    }, () => { this.social.streak = 0; this.emitNoise(this.tay, 190); }));
  }

  private openWebcam() {
    const twist = this.twist;
    if (!twist?.cameraAction(this.tay, this.husband)) return false;
    this.talking = this.tay.locked = true;
    this.tay.travel = [];
    this.scene.launch('Dialogue', {
      speaker: 'Webcam', tay: this.tayBust, convo: { id: 'webcam', start: 'a', nodes: { a: {
        text: 'Kenji is away. You have a moment to adjust the stream.',
        choices: [{ text: 'Turn it toward the wall', charm: 0, next: null }, { text: 'Unplug it', charm: 1, next: null }],
      } } }, onChoice: (choice) => twist.useCamera(choice.charm > 0),
      onEnd: () => { this.talking = this.tay.locked = false; },
    } satisfies DialogueInit);
    return true;
  }

  private rivalDialog() {
    const rival = this.rival;
    if (!rival || !rival.near(this.tay)) return false;
    this.talking = this.tay.locked = true;
    this.scene.launch('Dialogue', {
      speaker: 'Smooth Steve', tay: this.tayBust, convo: { id: 'steve', start: 'a', nodes: { a: {
        text: 'The competition has arrived. I brought my own hair fan.',
        choices: [{ text: 'Team up', charm: 0, next: null }, { text: 'Tip off the husband', charm: -1, next: null }],
      } } }, onChoice: (choice) => {
        rival.choose(choice.charm < 0 ? 'sabotage' : 'ally', this.husband);
        if (choice.charm === 0) this.addCharm(8);
      }, onEnd: () => { this.talking = this.tay.locked = false; },
    } satisfies DialogueInit);
    return true;
  }

  private interact() {
    if (this.expandedMap.visible || this.dreOrders?.visible) return;
    if (this.chase) {
      if (this.chase.prompt === 'Vault') this.panic('vault');
      return this.chase.action();
    }
    if (this.date) return;
    if (!this.over && this.cuddle?.active) return this.leaveCuddle();
    if (this.over || this.tay.locked || this.talking || this.breath.active) return;
    if (this.inSpot) return this.exitSpot();
    if (this.threats.some((actor) => actor.tryBluff())) return;
    if (this.rivalDialog()) return;
    if (this.nearWoman()) return this.stage.reach ? this.win(this.stage.room.exits[0]) : this.talk();
    const task = this.nearTask();
    if (task) {
      this.carrying = task;
      this.taskIcons.get(task.id)?.destroy();
      this.taskIcons.delete(task.id);
      this.hud.flash(`Got the ${task.label}`, colors.gold, 800);
      return;
    }
    const exit = this.nearExit();
    if (exit) return this.win(exit);
    if (this.tryDecoy()) return;
    if (this.openWebcam()) return;
    const nightAction = this.night.nearestAction();
    if (nightAction) return nightAction.use();
    const door = this.doors.near(this.tay);
    if (door) {
      const open = door.open;
      const toggled = this.doors.toggle(door);
      if (open && toggled) this.practiceAction('door');
      if (!toggled) this.hud.flash('Step clear of the doorway.', colors.gold, 850);
      return;
    }
    if (!this.night.allyBusy && !this.randomEvents?.neighbor && this.cuddle?.canInvite(this.charm, this.husband.state === 'chase') && this.cuddle.start()) {
      this.womanName.setVisible(false);
      this.tweens.killTweensOf(this.blush);
      this.blush.setAlpha(0);
      return;
    }
    const spot = this.nearest(this.spots.map((s) => ({ x: s.data.x, y: s.data.y, s })));
    if (spot) return this.enterSpot(spot.s);
    const lamp = this.nearest(this.lamps);
    if (lamp && !this.lampsUnavailable) {
      setLamp(lamp, !lamp.on);
      if (!lamp.on) this.practiceAction('light');
      this.emitNoise(lamp, 90); // the click
    }
  }

  private tryDecoy() {
    if (!this.decoyReady || this.husband.offMap || dist(this.tay, this.stage.husband.spawn) > 87) return false;
    this.decoyReady = false;
    sfx.play('ring');
    this.husband.distractTo(this.stage.husband.spawn);
    this.hud.flash('Decoy phone is ringing.', colors.teal, 1800);
    return true;
  }

  private remember(memory: Memory) {
    if (this.attempt.daily || this.stage.reach || this.attempt.practice) return;
    const save = loadSave();
    save.memories[this.stage.id] = recordMemory(save.memories[this.stage.id] ?? [], memory);
    writeSave(save);
  }

  private silencePhone() {
    if (this.phone?.buzzing) this.panic('phone');
    this.phone?.silence();
  }

  private panic(action: PanicAction) {
    if (!this.available.has('combo') || !panicAction(this.panicHistory, action, this.elapsed)) return;
    this.replay.event('panic');
    this.awardStyle('panic');
    this.hud.flash('SMOOTH ESCAPE · +55 STYLE', colors.gold, 2300);
    if (!settings.reducedMotion) {
      this.panicUntil = this.elapsed + 475;
      this.cameras.main.flash(170, 240, 208, 255);
      this.effects.punch(0.94, 170);
    }
  }

  // ---------- Charm ----------

  addCharm(base: number, combo = false) {
    combo &&= this.available.has('combo');
    if (combo && base > 0 && this.set && 'combo' in this.set) this.social.streak += this.set.combo - 1;
    const mult = combo ? comboAction(this.social, base, this.elapsed) : 1;
    this.applyCharm(charmGain(base * mult, this.stats.charm, this.perks, this.skills.charm));
  }

  private applyCharm(g: number) {
    g = dateCharm(g, this.arrival.act === 'date');
    const paid = Math.min(this.replyDebt, Math.max(0, g));
    this.replyDebt -= paid;
    g -= paid;
    const was = this.charmFull;
    const requested = this.charm + g;
    const next = charmDuringArrival(requested, this.stage.reach || this.arrival.entered, this.night.ghostRoute);
    if (requested > next && !this.arrival.entered && !this.night.ghostRoute && !this.showedCharmCap) {
      this.showedCharmCap = true;
      this.hud.flash('She’s nervous he’ll be home soon.', colors.lavender, 3000);
    }
    g = next - this.charm;
    this.charm = next;
    this.arrival.progress(this.elapsed, this.charm);
    if (g > 0) {
      sfx.play('charm');
      sfx.bark(g >= 19 ? 'giggle' : 'sigh', this.stage.woman.voice);
    }
    else if (g < 0) sfx.play('oops');
    if (g > 0) {
      this.effects.charm(this.woman, g);
      this.tweens.killTweensOf(this.blush);
      this.blush.setAlpha(1).setScale(1.15).setPosition(this.woman.x, this.woman.y - 25);
      this.tweens.add({ targets: this.blush, y: this.woman.y - 35, alpha: 0, scale: 1, delay: 160, duration: 550 });
    } else if (g < 0) this.floatText(this.woman.x, this.woman.y - 30, 'ugh.', colors.red);
    if (was && !this.charmFull) {
      this.exitMarkers.forEach((marker) => { this.tweens.killTweensOf(marker); marker.setScale(1).setFillStyle(colors.gold, 0.08).setStrokeStyle(2, colors.gold, 0.3); });
    }
    if (!was && this.charmFull) {
      sfx.stinger('full');
      this.hud.flash(this.stage.woman.name + " is smitten! Slip out an exit.", colors.magenta, 2200);
      this.effects.full(this.woman);
      this.lightExits();
    }
  }

  private lightExits() {
    this.exitMarkers.forEach((m) => {
      m.setFillStyle(colors.gold, 0.3).setStrokeStyle(3, colors.gold, 1);
      this.effects.exit(m);
      this.tweens.add({ targets: m, scale: 1.4, yoyo: true, repeat: -1, duration: 600 });
    });
  }

  private emitNoise(origin: { x: number; y: number }, radius: number, urgent = false, fromTay = true) {
    if (partyNoise(this.season, this.arrival.homeTime)) radius *= 0.2;
    if (this.twist?.masks(origin)) radius *= 0.18;
    if (radius < 1) return;
    this.effects.noise(origin, radius);
    if (fromTay) this.night.noise(this.charm, radius >= 115);
    this.arrivalNoise(origin, radius);
    for (const actor of this.threats) actor.hearNoise(origin, radius, urgent);
    this.suspicious ||= this.husband.meter >= SUSPICIOUS_AT;
  }

  private arrivalNoise(origin: Vec, radius: number) {
    const sleeping = this.arrival.sleeping;
    const heard = sleeping ? radius * this.doors.transmission(origin, this.husband) - dist(origin, this.husband) * 0.45 : radius;
    const message = this.arrival.noise(this.elapsed, heard);
    if (!message) return;
    if (sleeping) {
      this.husband.wake();
      this.night.reapplyPhase();
    } else sfx.play('buzz');
    this.hud.flash(message, colors.gold, 3200);
  }

  private floatText(x: number, y: number, text: string, color: number) {
    floatLabel(this, x, y, text, color);
  }

  private pillowTalk() {
    const cuddle = this.cuddle!;
    let lightsOut = false;
    this.talking = true;
    const view = this.cameras.main.worldView;
    const init: DialogueInit = {
      speaker: this.stage.woman.name,
      portrait: { ...womanBust(this.stage.woman), expression: 'smile' },
      tay: this.tayBust,
      top: this.tay.y > view.centerY,
      leaveHint: 'Walk away: hop off',
      convo: pillowTalkConvo(cuddle.data),
      onChoice: (choice) => {
        if (choice.pose) cuddle.choose(choice.pose);
        lightsOut ||= !!choice.lightsOut;
      },
      onEnd: (finished) => {
        this.talking = false;
        if (finished) cuddle.kiss(lightsOut);
        else this.leaveCuddle();
      },
    };
    this.scene.launch('Dialogue', init);
  }

  private leaveCuddle(scramble = false) {
    if (!this.cuddle?.active) return;
    if (this.talking) this.scene.stop('Dialogue');
    this.talking = false;
    this.cuddle.end(scramble);
    this.womanName.setVisible(true);
  }

  private talk() {
    const name = this.stage.woman.name;
    if (this.carrying) {
      const t = this.carrying;
      this.carrying = null;
      this.pendingTask = null;
      this.practiceAction('task');
      this.floatText(this.woman.x, this.woman.y - 40, 'My hero!', colors.gold);
      this.night.spawn('task', this.woman);
      this.remember({ kind: 'gift', detail: t.label });
      this.addCharm(t.charm);
      return;
    }
    if (this.husband.state === 'chase') return this.floatText(this.woman.x, this.woman.y - 30, 'Not now!', colors.red);
    if (this.time.now < this.talkReadyAt) return this.floatText(this.woman.x, this.woman.y - 30, 'One sec...', colors.gold);
    if (this.pendingTask) return this.floatText(this.woman.x, this.woman.y - 30, `My ${this.pendingTask.label}?`, colors.gold);
    const convo = this.convos[this.convoIdx];
    if (!convo) {
      // Out of scripted convos: small talk keeps the meter reachable after weaker choices.
      const lines = ['*wink*', 'Nice earrings.', 'You laugh like music.', 'Tell me more.'];
      this.floatText(this.tay.x, this.tay.y - 30, Phaser.Utils.Array.GetRandom(lines), colors.gold);
      const hint = this.night.nextHint();
      if (hint) this.hud.flash(`${name}: ${hint}`, colors.teal, 3500);
      this.talkReadyAt = this.time.now + 2500;
      return this.addCharm(5);
    }

    this.practiceAction('talk');
    this.talking = true;
    this.tay.locked = true;
    let danceCharm: number | undefined;
    const init: DialogueInit = {
      speaker: name,
      portrait: womanBust(this.stage.woman),
      tay: this.tayBust,
      top: (this.woman.y + this.tay.y) / 2 > this.cameras.main.worldView.centerY,
      convo,
      reroll: this.rerolls ? {
        spend: () => { this.rerolls--; },
        charm: (base) => charmGain(base, this.stats.charm, this.perks, this.skills.charm),
      } : undefined,
      onChoice: (c) => {
        this.remember(lineMemory(c));
        if (c.minigame === 'dance') danceCharm = c.charm;
        else {
          this.addCharm(dialogueCharm(c, this.mood), true);
          if (this.social.streak >= 3) this.practiceAction('combo');
          if (c.charm < 0 && c.tone === 'bold') this.bluffs++;
        }
        if (c.noise) this.emitNoise(this.woman, c.noise);
      },
      onEnd: (finished, taskId) => {
        this.talking = false;
        this.tay.locked = false;
        this.talkReadyAt = this.time.now + 3000;
        if (!finished) return;
        this.convoIdx++;
        if (this.attempt.practice?.lesson === 1 && !this.guide?.done) this.convoIdx = 0;
        if (this.convoIdx === 1 || taskId) this.arrival.progress(this.elapsed, this.charm, true);
        const task = this.stage.tasks.find((t) => t.id === taskId);
        if (task) this.offerTask(task);
        if (danceCharm !== undefined) this.startDance(danceCharm);
        const hint = this.night.nextHint();
        if (hint) this.hud.flash(`${name}: ${hint}`, colors.teal, 3800);
      },
    };
    this.scene.launch('Dialogue', init);
  }

  private startDance(maxCharm: number) {
    if (!this.available.has('dance')) return;
    this.dancing = true;
    this.tay.locked = true;
    const init: DanceInit = {
      maxCharm,
      onStomp: () => { this.social.streak = 0; this.emitNoise(this.tay, 115); },
      onEnd: (charm, perfect) => {
        this.dancing = false;
        this.tay.locked = false;
        this.addCharm(charm > 0 ? charm : -1, true);
        this.dancePerfect ||= perfect;
        if (perfect) sfx.bark('smooth');
      },
    };
    this.scene.launch('Dance', init);
  }

  private offerTask(task: TaskData) {
    this.pendingTask = task;
    const icon = this.add.text(task.x, task.y, task.icon ?? '🍷', { fontSize: '24px' }).setOrigin(0.5).setDepth(8);
    this.tweens.add({ targets: icon, y: task.y - 6, yoyo: true, repeat: -1, duration: 500 });
    this.taskIcons.set(task.id, icon);
  }

  // ---------- Hiding ----------

  private enterSpot(spot: HidingSpot) {
    this.hides++;
    this.tay.locked = true;
    this.tay.setPosition(spot.data.x, spot.data.y);
    const enterMs = spot.data.enterMs * this.skills.hideTime;
    this.tweens.add({ targets: this.tay, alpha: 0.2, duration: enterMs });
    sfx.play('hide');
    this.hideTimer = this.time.delayedCall(enterMs, () => {
      this.hideTimer = undefined;
      if (this.over) return;
      this.tay.locked = false;
      this.tay.hidden = true;
      this.tay.setVisible(false);
      (this.tay.body as Phaser.Physics.Arcade.Body).enable = false;
      spot.occupied = true;
      spot.uses++;
      spot.marker.setFillStyle(colors.magenta, 0.6);
      this.inSpot = spot;
      this.panic('hide');
      this.practiceAction('hide');
      if (this.attempt.practice?.lesson === 5) this.practiceBreath(spot);
      if (this.threats.some((actor) => !actor.offMap && dist(this.tay, actor) <= 150)) this.awardStyle('hiding');
      for (const actor of this.threats) {
        if (actor.canSee(this.tay)) actor.noticeHiding(spot);
      }
    });
  }

  private checkBreath(spot: HidingSpot, searcher: Husband) {
    this.spotSearchers.add(searcher);
    if (this.breath.active) return;
    this.breath.start(spot.data.security, this.stats.stealth, (success) => {
      for (const actor of this.spotSearchers) actor.finishSpotCheck(success);
      this.spotSearchers.clear();
      if (success) this.awardStyle('breath');
      else this.caught('found', searcher);
    }, difficulty[this.mode].breathWindow * this.skills.breath);
  }

  private awardStyle(event: StyleEvent) {
    if (this.attempt.practice) return;
    const points = stylePoints(event) * (this.attempt.daily?.modifier === 'double' ? 2 : 1);
    this.style += points;
    const save = loadSave();
    save.lifetimeStyle += points;
    if (!this.attempt.daily && event !== 'spotless' && event !== 'ghost' && event !== 'homework') save.repHeat = changeHeat(save.repHeat, event === 'escape' ? { escapes: 1 } : { closeCalls: 1 });
    writeSave(save);
    this.hud.setStyle(this.style);
    this.floatText(this.tay.x, this.tay.y - 35, `${event === 'spotless' ? 'Spotless!' : event === 'ghost' ? 'Ghost!' : 'Close call!'} +${points} STYLE`, colors.gold);
  }

  private trackConePass() {
    if (this.tay.hidden) {
      this.conePass = this.conePassAlert = false;
      return;
    }
    if (this.husband.nearCone(this.tay)) {
      this.conePass = true;
      this.conePassAlert ||= this.husband.level === 'alert';
    } else if (this.conePass) {
      if (!this.conePassAlert && this.husband.level !== 'alert') { this.replay.event('near'); this.awardStyle('cone'); }
      this.conePass = this.conePassAlert = false;
    }
  }

  private exitSpot() {
    const spot = this.inSpot!;
    this.tay.locked = true;
    this.hideTimer = this.time.delayedCall(spot.data.exitMs, () => {
      this.hideTimer = undefined;
      if (this.over) return;
      if (this.breath.active) {
        this.tay.locked = false;
        return;
      }
      spot.occupied = false;
      spot.marker.setFillStyle(colors.magenta, 0.15);
      this.inSpot = null;
      this.tay.hidden = false;
      this.tay.locked = false;
      this.tay.setVisible(true).setAlpha(1);
      (this.tay.body as Phaser.Physics.Arcade.Body).enable = true;
    });
  }

  // ---------- End states ----------

  private caught(why: 'spotted' | 'found', pursuer = this.husband) {
    if (this.over || this.chase || pursuer.offMap) return;
    this.escapeThreat = pursuer;
    haptic([60, 30, 80]);
    this.remember({ kind: 'trouble' });
    if (!this.alerted) this.recordHeat({ alerts: 1 });
    this.suspicious = this.alerted = true;
    this.social.streak = 0;
    this.closeAlly();
    this.night.cancelTidy();
    this.cuddleSeen ||= this.tay.cuddling;
    this.leaveCuddle(this.tay.cuddling);
    this.stopActivities();
    this.forceOutOfSpot();
    this.tay.locked = false;
    this.tay.travel = [];
    this.replay.event('chase');
    this.practiceAction('chase');
    sfx.play('alert');
    this.hud.flash(why === 'found' ? 'FOUND YOU! Run for an exit.' : 'CAUGHT! Run for an exit or break line of sight.', colors.red, 2800);
    this.chase = new ComedyChase(this, pursuer, this.tay, this.nav, this.stage.room.furniture, this.stage.room.exits, () => {
      const door = this.doors.near(this.tay);
      if (door) this.doors.toggle(door);
    }, this.threats);
  }

  private lastChance(why: 'spotted' | 'found') {
    if (this.over) return;
    this.closeAlly();
    this.night.cancelTidy();
    this.over = true;
    if (this.husband.level === 'alert') {
      this.alerted = true;
      this.reactToDetection();
    }
    this.touch.update(this.touchDetected, false);
    this.suspicious = true;
    this.cuddleSeen ||= this.tay.cuddling;
    this.leaveCuddle();
    this.stopActivities();
    this.conePass = this.conePassAlert = false;
    this.tay.locked = true;
    this.physics.pause();
    this.tay.anims.pause();
    this.threats.forEach((actor) => actor.anims.pause());
    this.woman.anims.pause();
    if (!settings.reducedMotion) this.cameras.main.flash(150, 255, 247, 242);
    if (shakeEnabled()) this.cameras.main.shake(300, 0.01);
    this.hud.flash(why === 'found' ? 'FOUND YOU!' : 'CAUGHT!', colors.red, 900);

    let route = this.stage.room.exits[0], rd = Infinity;
    for (const e of this.stage.room.exits) { const d = dist(this.tay, e); if (d < rd) { rd = d; route = e; } }
    const init: EscapeInit = {
      husbandName: (this.escapeThreat ?? this.husband).cfg.name, paranoia: (this.escapeThreat ?? this.husband).cfg.paranoia,
      charmStat: this.stats.charm, escapeStat: this.stats.escape, perks: this.perks, distractions: this.distractionsLeft,
      canBluff: this.available.has('disguise'),
      route, routeDistance: rd, odds: difficulty[this.mode].escapeOdds * (this.set && 'escape' in this.set ? this.set.escape : 1),
      mashScale: this.skills.mash, diveScale: this.skills.dive, bluffBonus: this.skills.bluffBonus,
      recovery: this.skills.recovery,
      useBluffRetry: () => {
        if (!this.skills.bluffRetry || this.retriedBluff) return false;
        this.retriedBluff = true;
        return true;
      },
      onResult: (r) => { this.scene.resume(); this.afterEscape(r); },
    };
    this.time.delayedCall(150, () => { this.scene.launch('Escape', init); this.scene.pause(); });
  }

  private afterEscape(r: EscapeResult) {
    if (r.kind === 'fail') {
      const run = this.replay.snapshot();
      if (run && !this.attempt.daily && !this.stage.reach && !this.attempt.practice) {
        const save = loadSave();
        save.replays[this.stage.id] = run;
        writeSave(save);
      }
      this.hud.flash('BUSTED!', colors.red, 8000);
      this.restartButton = this.roomCamera.ui(() => sceneButton(this, 640, 562, 270, 'Restart · Enter', () => this.scene.restart(this.attempt)));
      this.restartButton.group.setDepth(64);
      return;
    }
    this.practiceAction('escape');
    this.escapes++;
    this.replay.event('escape');
    this.awardStyle('escape');
    if (r.kind === 'route' && this.charmFull && (!this.stage.reach || r.route.id === this.stage.room.exits[0].id)) {
      return this.win(r.route);
    }

    this.forceOutOfSpot();
    const resume = () => {
      this.over = false;
      this.tay.locked = false;
      this.physics.resume();
      this.tay.anims.resume();
      this.threats.forEach((actor) => actor.anims.resume());
      this.woman.anims.resume();
    };
    if (r.kind === 'route') {
      // Out the window, then sneak back in through the front once he calms down.
      this.over = true;
      this.tay.locked = true;
      this.tay.travel = [];
      this.tay.setVelocity(0, 0);
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.time.delayedCall(320, () => {
        this.tay.setPosition(this.stage.room.spawn.x, this.stage.room.spawn.y);
        this.threats.forEach((actor) => { if (!actor.offMap) actor.resetCalm(); });
        if (r.route.type === 'window') this.emitNoise(this.tay, 155 * noiseMult(this.stats.stealth, this.perks, this.skills.noise));
        this.cameras.main.fadeIn(400, 0, 0, 0);
        this.hud.flash(`Out the ${r.route.label}... and back in. Smooth.`, colors.gold, 1600);
        resume();
      });
      return;
    }
    resume();
    if (r.kind === 'free') this.threats.forEach((actor) => { if (!actor.offMap) actor.stun(2500, 45); });
    if (r.kind === 'bluff') {
      this.bluffs++;
      (this.escapeThreat ?? this.husband).stun(2200, 15);
      if (this.stage.reach) this.floatText(this.tay.x, this.tay.y - 40, 'Ryanna will hear about that lie...', colors.red);
    }
    if (r.kind === 'distract') {
      this.distractionsLeft--;
      this.cheapTricks++;
      const pursuer = this.escapeThreat ?? this.husband;
      pursuer.stun(800, 40);
      this.time.delayedCall(850, () => pursuer.distractTo(this.woman));
    }
    this.hud.flash('RUN!', colors.gold, 700);
  }

  private forceOutOfSpot() {
    if (this.hideTimer) {
      this.hideTimer.remove();
      this.hideTimer = undefined;
      this.tweens.killTweensOf(this.tay);
      this.tay.setAlpha(1);
    }
    const spot = this.inSpot;
    if (!spot) return;
    spot.occupied = false;
    spot.marker.setFillStyle(colors.magenta, 0.15);
    this.inSpot = null;
    this.tay.hidden = false;
    this.tay.setVisible(true).setAlpha(1);
    (this.tay.body as Phaser.Physics.Arcade.Body).enable = true;
  }

  /** Q: toss something across the room to pull him away. */
  private throwDistraction() {
    if (this.over || this.talking || this.tay.locked || this.tay.hidden || this.distractionsLeft <= 0) return;
    this.distractionsLeft--;
    this.throws++;
    this.panic('throw');
    this.cheapTricks++;
    const a = this.tay.facing;
    const { width: W, height: H } = this.stage.room;
    const p = {
      x: Phaser.Math.Clamp(this.tay.x + Math.cos(a) * 280, 50, W - 50),
      y: Phaser.Math.Clamp(this.tay.y + Math.sin(a) * 280, 50, H - 50),
    };
    sfx.play('throw');
    const shoe = icon(this, 'shoe', this.tay.x, this.tay.y, 0xece3ff, 25).setDepth(25);
    this.tweens.add({
      targets: shoe, x: p.x, y: p.y, angle: 540, duration: 420, ease: 'Quad.Out',
      onComplete: () => {
        this.floatText(p.x, p.y - 10, 'THUD!', colors.gold);
        this.effects.noise(p, 450);
        this.night.noise(this.charm, true);
        this.arrivalNoise(p, 450);
        for (const actor of this.threats) {
          if (dist(actor, p) > 450 * this.doors.transmission(p, actor) * actor.cfg.hearing * difficulty[this.mode].hearing) continue;
          actor.distractTo(p);
          this.suspicious ||= actor.meter >= SUSPICIOUS_AT;
        }
        this.tweens.add({ targets: shoe, alpha: 0, delay: 1500, duration: 400, onComplete: () => shoe.destroy() });
      },
    });
  }

  private configurePractice(lesson: number) {
    if (lesson === 2) this.offerTask(this.stage.tasks[0]);
    if (lesson >= 3 && lesson <= 4) this.charm = 35;
    if (lesson === 9) { this.charm = 100; this.lightExits(); }
    if (lesson >= 6 && lesson <= 8) {
      this.arrival.arrivalAt = 0;
      this.add.text(669, 304, 'CARDBOARD KEVIN', {
        fontFamily: fonts.family, color: '#fbdfa7', stroke: '#231830', strokeThickness: 3, fontSize: '16px',
      }).setOrigin(0.5).setDepth(9);
      this.add.graphics().setDepth(4).lineStyle(4, 0x9d8060, 0.65)
        .lineBetween(597, 344, 736, 344);
      this.husband.setTint(0xe3bf8d);
    }
  }

  private practiceAction(action: PracticeAction) { this.guide?.record(action); }

  private practiceBreath(spot: HidingSpot) {
    this.breath.start(spot.data.security, this.stats.stealth, (success) => {
      if (success) this.practiceAction('breath');
      else this.hud.flash('Too soon! Leave the nook and try again.', colors.gold, 2100);
    }, 1.35);
  }

  private nextPractice() {
    const practice = this.attempt.practice!;
    if (practice.lesson + 1 < practiceLessons.length) {
      this.scene.restart({ ...this.attempt, practice: { ...practice, lesson: practice.lesson + 1 } });
      return;
    }
    const save = loadSave();
    const first = !save.achievements.includes('practice');
    if (first) { save.cash += PRACTICE_CASH; save.achievements.push('practice'); }
    save.tutorial = 'complete';
    writeSave(save);
    this.scene.start('Results', {
      stageId: 'stage0', stageName: 'Practice Night', order: 0, woman: 'Dre', stars: this.practiceGhost ? 3 : 2,
      cash: first ? PRACTICE_CASH : 0, timeSec: this.elapsed / 1000, style: this.practiceGhost ? 80 : 0,
      notes: [first ? 'Practice Makes Player earned' : 'Practice complete'], ghostClear: this.practiceGhost, practice,
    } satisfies ResultsInit);
  }

  private skipPractice() {
    const practice = this.attempt.practice;
    if (!practice) return;
    const save = loadSave();
    save.tutorial ??= 'skipped';
    writeSave(save);
    if (practice.parent) { this.scene.resume(practice.parent); this.scene.stop(); }
    else this.scene.start(practice.onboarding ? 'StageSelect' : 'Title');
  }

  private win(exit: ExitData) {
    if (this.guide) {
      if (this.attempt.practice?.lesson !== 9) return;
      this.practiceGhost = this.arrival.ghost;
      this.practiceAction('exit');
      this.guide.advance();
      return;
    }
    sfx.play('win');
    this.replay.event('clear');
    this.over = true;
    const timeSec = this.elapsed / 1000;
    const night = this.night.summary();
    if (night.spotless) this.awardStyle('spotless');
    const ghostClear = !this.stage.reach && this.charmFull && this.arrival.ghost;
    if (ghostClear) this.awardStyle('ghost');
    if (this.attempt.daily) {
      const { day } = this.attempt.daily;
      const save = loadSave();
      save.daily = recordDaily(save.daily, day, { style: this.style, timeSec });
      writeSave(save);
      this.scene.start('Daily', { day, run: { style: this.style, timeSec } });
      return;
    }
    if (!this.alerted) this.recordHeat({ clean: true });
    const completed = completedChallenges(this.stage.challenges ?? [], {
      hides: this.hides, throws: this.throws, timeSec, parSec: this.stage.parTime, escapes: this.escapes,
      dancePerfect: this.dancePerfect, cuddleCompleted: this.cuddleCompleted, cuddleSeen: this.cuddleSeen,
      opportunist: night.opportunist,
    });
    const challengeCash = completed.reduce((sum, id) => sum + challenges[id].cash, 0);
    if (this.stage.reach) {
      // Ryanna's chapter: report how clean it was, then back to her story.
      const save = loadSave();
      recordMedals(save, this.stage.id, completed);
      save.cash += challengeCash;
      const unlocked = recordAchievements(save, stageIds, !this.suspicious);
      writeSave(save);
      const summary = `${this.mode}   ·   ${(this.stage.challenges ?? []).map((id) => `${completed.includes(id) ? '✓' : '○'} ${challenges[id].title}`).join('   ·   ')}   ·   + $${challengeCash}`;
      this.cameras.main.fadeOut(400, 11, 15, 42);
      this.time.delayedCall(420, () => this.scene.start('Ryanna', {
        fromStealth: { bluffs: this.bluffs, distractions: this.cheapTricks, summary, unlocked },
      }));
      return;
    }
    const s = computeStars({ alerted: this.alerted, timeSec, parSec: this.stage.parTime, escapes: this.escapes + Number(!!this.dre?.bailed && !this.hired) });
    const notes = [`Left through the ${exit.label}`];
    if (this.stage.rival && this.stage.order === 12) notes.push('Steve concedes. His hair has requested a recount.');
    if (ghostClear) notes.push(`Out before he got home · +$${GHOST_CASH} and +${stylePoints('ghost')} STYLE`);
    if (this.hired) notes.push('Dre: $' + this.hired.report.fee + ' · ' + this.hired.report.assists + ' assists · ' + this.hired.report.saves + ' saves');
    if (this.dre?.bailed && !this.hired) notes.push('Dre went looking for his book club (−1 star)');
    if (this.escapes) notes.push(`Escaped ${this.escapes}x (-${this.escapes} star${this.escapes > 1 ? 's' : ''})`);
    if (this.alerted) notes.push(`${this.stage.husband.name} went on alert (-1 star)`);
    if (timeSec > this.stage.parTime) notes.push('Slower than par (-1 star)');
    const init: ResultsInit = {
      dre: this.hired?.report, ngPlus: this.ngPlus || undefined,
      stageId: this.stage.id, stageName: this.stage.name, order: this.stage.order, woman: this.stage.woman.name,
      stars: s, cash: cashFor(s, this.stage.order) + styleCash(this.style) + challengeCash + (ghostClear ? GHOST_CASH : 0),
      style: this.style, timeSec, notes,
      night2: this.attempt.night2, run: this.replay.snapshot(),
      gossip: makeGossip(this.stage.order, this.alerted, this.escapes, night.left.length, this.bluffs, this.rival?.choice),
      mode: this.mode, completed, challengeCash, ghost: !this.suspicious, ghostClear, wingman: !!this.dre,
      night: this.available.has('evidence') ? night : undefined,
    };
    this.cameras.main.fadeOut(400, 11, 15, 42);
    this.time.delayedCall(420, () => this.scene.start('Results', init));
  }

  update(_time: number, delta: number) {
    if (this.over) return;
    if (settings.graphics === 'Auto' && this.performance.update(delta)) this.effects.downgrade();
    const slow = this.elapsed < this.panicUntil && !settings.reducedMotion;
    if (slow) this.physics.world.timeScale = 1.8;
    else if (this.physics.world.timeScale === 1.8) this.physics.world.timeScale = 1;
    if (slow) delta *= 0.55;
    this.elapsed += delta;
    if (this.guide) {
      this.guide.update();
      if (this.tay.moving) this.practiceAction(this.tay.mode);
      if (this.night.cleanedCount) this.practiceAction('tidy');
      if (this.night.carried) this.practiceAction('prop');
      if (this.night.successfulBluffs) this.practiceAction('bluff');
    }
    this.expandedMap.update(this.elapsed, () => ({
      doors: this.stage.room.doors, spots: this.stage.room.hidingSpots, evidence: this.night.mapEvidence,
      props: this.night.mapProps, exits: this.stage.room.exits, tay: this.tay,
      husband: this.husband.offMap ? undefined : this.husband,
      route: this.husband.offMap ? [this.stage.husband.spawn, this.stage.timeline?.[0]?.point ?? this.stage.husband.spawn]
        : [this.husband, ...this.husband.route],
      phase: this.night.phaseText,
    }));
    const time = this.startTime + this.elapsed;
    const arrival = this.arrival.update(this.elapsed);
    if (this.season === 'newYear' && !this.countdown && this.arrival.homeTime >= 8000) {
      this.countdown = true;
      this.hud.flash('Midnight countdown · 4… 3… 2… 1…', colors.gold, 4000);
    }
    if (this.season === 'newYear' && !this.celebrated && this.arrival.homeTime >= 12000) {
      this.celebrated = true;
      this.hud.flash('Happy New Year! Party noise masks footsteps.', colors.gold, 4000);
      this.roomCamera.ui(() => this.hud.event(seasons.newYear.name, 'spark'));
      if (!settings.reducedMotion) confetti(this, this.tay);
    }
    for (const cue of arrival.cues) this.arrivalEffects.cue(cue, this.available.has('phone'));
    if (arrival.leave) this.threats.forEach((actor) => actor.depart());
    if (arrival.enter) {
      this.threats.forEach((actor) => actor.arrive(time));
      this.night.reapplyPhase();
      if (this.arrival.surprise?.kind === 'friend') this.friend = this.makeFriend();
    }
    if (arrival.message) this.hud.flash(arrival.message, colors.gold, 3300);
    const wasFlashing = this.thunder.flash || !!this.twist?.flash;
    if (this.stage.weather === 'storm') {
      const thunder = stormAt(this.elapsed);
      if (thunder.masksNoise && !this.thunder.masksNoise) {
        sfx.play('thunder');
        this.hud.flash('Lightning exposes you · Thunder masks noise', colors.lavender, 1000);
      }
      this.thunder = thunder;
    }
    this.touch.update(this.touchDetected, !this.talking && !this.dancing && !this.breath.active && !this.allyMenu?.visible);
    const nearThreat = this.threats.some((actor) => !actor.offMap && dist(actor, this.tay) < 170);
    this.tay.autoSneak = settings.autoSneak && nearThreat && !this.chase;
    this.tay.forceRun = !!this.chase;
    if (this.tay.travel.length) this.doors.follow(this.tay, this.tay.travel[0], true);
    if (!this.cuddle?.active) this.tay.update();
    this.replay.sample(this.elapsed, this.tay, this.husband);
    this.twist?.update(this.elapsed, delta, this.arrival.homeTime, this.tay, this.husband, () => this.caught('spotted'));
    const flashing = this.thunder.flash || !!this.twist?.flash;
    if (flashing !== wasFlashing && !settings.reducedMotion) this.lighting.setFlash(flashing);
    if (this.chase) {
      const chase = this.chase;
      for (const actor of this.threats) {
        if (actor !== chase.pursuer) actor.update(time, delta);
      }
      const { result, exit } = chase.update(time, delta);
      if (result !== 'running') {
        chase.destroy();
        this.chase = undefined;
        if (result === 'escaped') {
          if (exit) {
            sfx.play('escape');
            this.floatText(exit.x, exit.y - 32, 'DIVE!', colors.gold);
          }
          this.afterEscape(exit ? { kind: 'route', route: exit } : { kind: 'free' });
        }
        else this.lastChance('spotted');
      }
      this.doors.update();
      this.roomCamera.update(delta, this.tay, chase.pursuer, this.effects.zoomScale, undefined, this.woman, undefined, true, true);
      this.lighting.update(this.tay, chase.pursuer);
      this.updateHud();
      return;
    }
    this.night.update(this.elapsed, delta, this.nightBusy);
    for (const actor of this.threats) {
      actor.update(time, delta);
      if (this.chase) break;
    }
    for (const actor of this.threats) {
      if (!actor.seesTay) { this.reporters.delete(actor); continue; }
      const backup = this.threats.find((other) => other.cfg.name === actor.cfg.reportsTo && !other.offMap);
      if (backup && !this.reporters.has(actor)) {
        this.reporters.add(actor);
        if (!backup.seesTay) backup.distractTo(this.tay);
        this.hud.flash(actor.cfg.name + ' radioed ' + backup.cfg.name + '.', colors.gold, 1300);
      }
    }
    const seen = this.threats.some((actor) => actor.seesTay);
    if (seen && !this.lastSeen) this.replay.event('spotted');
    this.lastSeen = seen;
    if (this.available.has('combo')) {
      updateSocial(this.social, this.elapsed, delta, this.tay.hidden, seen);
      if (this.mood === 'bored' && this.charm > 0 && this.elapsed % 1000 < delta) this.applyCharm(-1);
      if (this.night.patience) this.night.patience.moodCost = patienceFactor(this.mood);
    }
    this.date?.update(delta);
    this.rival?.update(this.elapsed, delta, this.husband);
    this.friend?.update(time, delta, this.tay, this.husband, () => this.caught('spotted'));
    this.doors.update();
    if (this.husband.homeSound && time >= this.homeAudioAt) {
      this.homeAudioAt = time + 2450;
      const near = Math.max(0, 1 - dist(this.husband, this.tay) / 800);
      const transmission = this.doors.transmission(this.husband, this.tay);
      const clear = this.husband.clearLine(this.tay);
      sfx.atHome(this.husband.homeSound, near * (clear ? 1 : Math.min(0.54, transmission)), !clear);
    }
    this.alerted ||= (this.friend?.meter ?? 0) >= ALERT_AT;
    this.suspicious ||= (this.friend?.meter ?? 0) >= SUSPICIOUS_AT;
    this.alerted ||= this.threats.some((actor) => actor.level === 'alert' || actor.meter >= ALERT_AT);
    this.reactToDetection();
    this.updateDre(delta);
    const musicLevel = this.husband.level === 'calm' && this.elapsed < this.arrivalMusicUntil ? 'suspicious' : this.husband.level;
    sfx.setMusic(musicLevel, this.talking || !!this.cuddle?.active);
    this.suspicious ||= this.threats.some((actor) => actor.meter >= SUSPICIOUS_AT);
    this.cuddleSeen ||= this.tay.cuddling && seen;
    this.breath.update(delta);
    if (this.over) return;
    this.randomEvents?.update(this.elapsed, delta, this.nightBusy || this.night.allyBusy || !!this.allyMenu?.visible || this.arrival.returning, this.arrival.homeTime);
    if (this.cuddle?.active && this.tay.cuddling && this.threats.some((actor) =>
      !actor.offMap && dist(actor, this.tay) < 160 && actor.clearLine(this.tay))) this.leaveCuddle(true);
    this.cuddle?.update(delta);
    this.womanName.setPosition(this.woman.x, this.woman.y - 36);
    this.roomCamera.update(delta, this.tay, this.husband, this.effects.zoomScale, this.dre?.bailed || this.hired ? undefined : this.dre,
      this.woman, this.charmFull ? this.stage.room.exits.reduce((a, b) => dist(this.tay, a) < dist(this.tay, b) ? a : b) : this.stage.room.hidingSpots.find((spot) => dist(this.tay, spot) < 220),
      !this.husband.offMap, this.husband.level !== 'calm');
    this.trackConePass();
    if (!this.performance.low || this.elapsed % 50 < delta) this.lighting.update(this.tay, this.husband, this.husband.flashlightOutline);
    this.effects.mood(this.husband.level, time);
    this.spots.forEach((spot) => spot.showRating(dist(spot.data, this.tay) < REACH));
    const husbandBody = this.husband.body as Phaser.Physics.Arcade.Body;
    if (shakeEnabled() && !this.husband.offMap && husbandBody.velocity.lengthSq() > 0
      && dist(this.husband, this.tay) < 115 && time - this.lastHusbandStep > 410) {
      this.lastHusbandStep = time;
      this.cameras.main.shake(65, 0.0009);
    }
    const phone = this.phone?.update(delta);
    if (phone) sfx.play(phone);
    if (phone === 'buzz') this.night.spawn('buzz', this.tay);
    if (phone === 'ring') this.emitNoise(this.tay, 320, true);
    this.hud.setPhone(!!this.phone?.buzzing && !this.touch.visible);
    if (!this.attempt.daily && !this.attempt.practice) {
      if (this.rival && this.rival.near(this.tay)) firstTimeTip(this, 'rival', () => this.hud.flash('Smooth Steve steals charm. Talk to him to decide what to do.', colors.lavender, 4000));
      if (this.stage.order > 1 && this.social.streak >= 3) firstTimeTip(this, 'combo', () => this.hud.flash('Keep a streak to earn more charm. Notice her mood before you reply.', colors.lavender, 3900));
    }

    // Footstep noise and creaky floor.
    if (this.tay.moving && time - this.lastStep > 300) {
      this.lastStep = time;
      this.effects.footsteps(this.tay, this.tay.facing, this.tay.mode, this.perks.includes('cologne'));
      const r = NOISE_RADIUS[this.tay.mode] * noiseMult(this.stats.stealth, this.perks, this.skills.noise) * (this.set && 'noise' in this.set ? this.set.noise : 1);
      const creak = this.stage.room.creaky.some((c) =>
        this.tay.x > c.x && this.tay.x < c.x + c.w && this.tay.y > c.y && this.tay.y < c.y + c.h);
      if (creak && !this.twist?.quietStep()) this.replay.event('creak');
      if (!this.twist?.quietStep()) this.emitNoise(this.tay, creak ? Math.max(r, (this.tay.mode === 'sneak' ? 130 : 280) * this.skills.noise) : r);
    }

    this.updateHud();
  }

  private reactToDetection() {
    const previous = this.prevLevel;
    this.prevLevel = this.husband.level;
    if (this.husband.level !== previous) {
      if (this.husband.level === 'suspicious' && previous === 'calm') {
        sfx.play('suspicious');
        haptic(28);
        sfx.bark('hm', this.stage.husband.voice);
      }
      if (this.husband.level === 'alert') {
        this.night.alert(this.charm);
        sfx.play('alert');
        sfx.bark('hey', this.stage.husband.voice);
        sfx.stinger('alert');
        this.recordHeat({ alerts: 1 });
        if (this.over) return;
        this.effects.punch(1.032, 100);
        if (shakeEnabled()) this.cameras.main.shake(150, 0.004);
        if (!settings.reducedMotion) {
          this.time.timeScale = 0.5; this.physics.world.timeScale = 2;
          this.time.delayedCall(200, () => { this.time.timeScale = 1; this.physics.world.timeScale = 1; });
        }
      }
      if (this.husband.level === 'calm' && previous === 'suspicious') sfx.bark('huh', this.stage.husband.voice);
    }
  }

  private updateHud() {
    const patience = this.night.patience;
    const currentPatience = patience?.value(this.charm) ?? 0;
    const maxPatience = patience?.max(this.charm) ?? 0;
    const phaseIcon = this.arrival.act === 'date' ? 'heart' : this.arrival.sleeping ? 'couch' : this.arrival.act === 'warning' ? 'clock' : 'door';
    const touch = this.touch.hudVisible;
    this.nightHud.update(currentPatience, maxPatience, this.husband.baseline, this.night.phaseText, phaseIcon, this.night.propText, touch);
    this.updateAllyMenu();
    this.phoneButton?.group.setVisible(!touch);
    const detection = Math.max(...this.threats.map((actor) => actor.meter), this.friend?.meter ?? 0);
    const combo = comboFor(this.social.streak);
    const glyph = { happy: 'heart', bored: 'clock', annoyed: 'spark', nervous: 'eye' }[this.mood];
    const social = this.stage.reach || !this.available.has('combo') ? '' : this.stage.woman.name + ' · ' + this.mood + (combo > 1 ? '  ·  ×' + combo + ' charm' : '');
    if (this.socialLabel.text !== (social ? '     ' + social : '')) {
      this.socialLabel.setText(social ? '     ' + social : '');
      this.moodIcon.setTexture(iconTexture(this, glyph, colors.gold).key).setDisplaySize(20, 20)
        .setPosition(649 - this.socialLabel.width / 2, 161);
    }
    this.socialLabel.setVisible(!touch && !!social);
    this.moodIcon.setVisible(!touch && !!social);
    this.twist?.status.setVisible(!touch);
    this.dateButton?.group.setVisible((this.arrival.entered || this.attempt.practice?.lesson === 2) && !this.dateUsed && !this.nightBusy && !this.tay.hidden && this.nearWoman());
    const level = levelFor(detection);
    const threat = this.arrival.entered && !this.arrival.sleeping && !this.arrival.returning;
    const charm = this.stage.reach ? (this.registry.get('ryanna')?.trust as number) ?? 0 : this.charm;
    const prompt = this.promptText();
    this.touch.setContext(this.touchVerb(), !!this.phone?.buzzing, this.distractionsLeft, {
      charm, charmName: this.stage.reach ? 'Trust' : 'Charm', detection, level, threat,
      patience: currentPatience, maxPatience, phase: this.night.phaseText, phaseIcon, prop: this.night.carried?.kind,
      prompt: this.touch.visible ? prompt.replace(/(?:E \/ Esc|E): (\w)/, (_match, first: string) => `Tap ACTION to ${first.toLowerCase()}`) : '',
      notice: this.hud.notice, social, moodIcon: social ? glyph : undefined, twist: this.twist?.status.text,
    });
    this.hud.updatePreferences(touch);
    this.hud.setDetection(detection, level, threat);
    this.hud.setCharm(charm, this.stage.reach ? 'Trust' : this.stage.woman.name);
    this.hud.setPrompt((touch ? '' : prompt).replace(/\bE(?=[: /])/g, keyLabel(settings.bindings.use))
      .replace(' / Esc', ' / ' + keyLabel(settings.bindings.pause)));
    const secs = Math.floor(this.elapsed / 1000);
    const state = this.husband.state === 'away' ? 'not home yet' : this.husband.state;
    const husbandStatus = this.threats.length === 1 ? this.husband.routineStatus ?? `${this.stage.husband.name}: ${state}`
      : this.threats.map((actor) => `${actor.cfg.name} ${actor.state} ${Math.round(actor.meter)}%`).join(' · ');
    const timer = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    const mode = this.cuddle?.active ? (this.tay.cuddling ? 'CUDDLING' : 'HEADING TO BED')
      : this.tay.hidden ? 'HIDDEN' : this.tay.moving ? this.tay.mode.toUpperCase() : 'IDLE';
    const carrying = this.carrying ? ' · ' + this.carrying.label : '';
    this.hud.setStatus(timer, 'Tay: ' + mode + carrying + '   ·   ' + husbandStatus,
      this.canThrow ? this.distractionsLeft : undefined);
  }

  private promptText(): string {
    if (this.chase) return `CHASE · ${this.chase.remaining}s   E: ${this.chase.prompt}`;
    const camera = this.twist?.cameraAction(this.tay, this.husband);
    if (camera && !this.nightBusy) return `E: ${camera}`;
    if (this.rival?.near(this.tay) && !this.nightBusy) return 'E: Talk to Smooth Steve';
    if (this.cuddle?.active) return this.talking ? '' : 'E / Esc: Hop off the bed';
    if (this.night.tidying) return 'Tidying…';
    if (this.nightBusy || this.allyMenu?.visible) return '';
    if (this.inSpot) return `Hiding: ${this.inSpot.data.label}  ${stars(this.inSpot.data.security)}   E: leave`;
    if (this.nearWoman()) {
      if (this.stage.reach) return `E: Join ${this.stage.woman.name}`;
      return this.carrying ? `E: Give ${this.carrying.label}` : `E: Talk to ${this.stage.woman.name}`;
    }
    const task = this.nearTask();
    if (task) return `E: Pick up ${task.label}`;
    const exit = this.nearExit();
    if (exit) return `E: Leave via ${exit.label}`;
    if (this.decoyReady && !this.husband.offMap && dist(this.tay, this.stage.husband.spawn) < 87) return 'E: Ring decoy phone';
    const action = this.night.nearestAction();
    if (action) return `E: ${action.label}`;
    if (this.husband.state === 'disguised') return 'He wants a word…';
    const door = this.doors.near(this.tay);
    if (door) return `E: ${door.open ? 'Close' : 'Open'} door`;
    if (!this.night.allyBusy && !this.randomEvents?.neighbor && this.cuddle?.canInvite(this.charm, this.husband.state === 'chase')) return 'E: Invite her to cuddle';
    const s = this.nearest(this.spots.map((sp) => ({ x: sp.data.x, y: sp.data.y, sp })));
    if (s) return `E: Hide - ${s.sp.data.label}  ${stars(s.sp.data.security)}${s.sp.overused ? '  (he may check here)' : ''}`;
    const lamp = this.nearest(this.lamps);
    return lamp && !this.lampsUnavailable ? `E: Turn lamp ${lamp.on ? 'off' : 'on'}` : '';
  }

  private touchVerb() {
    if (this.chase) return this.chase.prompt;
    const camera = this.twist?.cameraAction(this.tay, this.husband);
    if (camera) return camera;
    if (this.rival?.near(this.tay)) return 'Talk';
    if (this.cuddle?.active || this.inSpot) return 'Leave';
    if (this.husband.state === 'disguised') return 'Bluff';
    if (this.nearWoman()) return this.carrying ? 'Give' : 'Talk';
    if (this.nearTask()) return 'Pick up';
    if (this.nearExit()) return 'Leave';
    const action = this.night.nearestAction();
    if (action) return action.verb;
    const door = this.doors.near(this.tay);
    if (door) return door.open ? 'Close door' : 'Open door';
    if (!this.night.allyBusy && !this.randomEvents?.neighbor && this.cuddle?.canInvite(this.charm, this.husband.state === 'chase')) return 'Cuddle';
    return this.nearest(this.stage.room.hidingSpots) ? 'Hide' : 'Use';
  }
}
