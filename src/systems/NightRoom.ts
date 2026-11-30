import Phaser from 'phaser';
import type { StageData } from '../data/types';
import type { Husband } from '../entities/Husband';
import type { Tay } from '../entities/Tay';
import { actionIds, coverActions, Patience, type CoverAction } from './ally';
import { dist, type Vec } from './detection';
import type { Difficulty } from './difficulty';
import type { Arrival } from './arrival';
import { evidenceDetails, exposureChance, noticingChance, type EvidenceKind, type EvidenceTrigger } from './evidence';
import type { NavGrid } from './pathfinding';
import { believability, bluffConversation, bluffOutcome, bluffSuccessLine, propNames, type PropKind } from './socialStealth';
import { opportunityReady, phaseDuration, phaseLabels, playstyle, schedule, type Opportunity, type Phase } from './timeline';
import { animateCharacter } from '../ui/characterArt';
import { colors, fonts } from '../ui/theme';

const phaseMarks = { arrival: '›', dinner: '◇', tv: '▣', shower: '≈', check: '!', patrol: '↻', nap: '☾' };
export const propMarks: Record<PropKind, string> = {
  apron: '♨', toolbox: '⚒', gymBag: '▰', clipboard: '▤', pizza: '◭', brush: '✎', headset: '♫', flowers: '✿', rose: '❀', mask: '◉', pumpkin: '◍',
};

type Mark = { point: Vec; view: Phaser.GameObjects.Container };
type Clue = Mark & { kind: EvidenceKind; found: boolean; expires: number; cleaning: boolean };
type Prop = Mark & { kind: PropKind };
type Chance = Mark & { data: Opportunity; used: boolean; triggered: boolean };

interface Hooks {
  message(text: string): void;
  line(point: Vec, text: string): void;
  noise(point: Vec, radius: number): void;
  cutaway(text: string): void;
  quietPet(): void;
  stallText(request: string, reply: string, seconds: number): void;
  followDoor(actor: Vec, next: Vec): void;
  bluff(prop: PropKind, script: ReturnType<typeof bluffConversation>, end: (correct: number, finished: boolean) => void): void;
}

export class NightRoom {
  readonly patience?: Patience;
  carried?: Prop;
  private readonly clues: Clue[] = [];
  private readonly props: Prop[] = [];
  private readonly chances: Chance[] = [];
  private readonly worn: Phaser.GameObjects.Text;
  private readonly encounters = new Map<PropKind, number>();
  private readonly timeline;
  private readonly homeOffset: number;
  private phaseIndex = -2;
  private phaseState;
  private reward?: { phase: Phase; until: number; label: string };
  private phaseApplied = false;
  private now = 0;
  private trailAt = 0;
  private coverUses = 0;
  private wins = 0;
  private cleaned: EvidenceKind[] = [];
  private generated = 0;
  private hintIndex = 0;
  private allyMove?: { action: CoverAction; path: Vec[]; until: number; returning: boolean };
  private cleaning?: { clue: Clue; until: number };

  constructor(private scene: Phaser.Scene, private stage: StageData, private mode: Difficulty, private nav: NavGrid,
    private tay: Tay, private woman: Phaser.GameObjects.Sprite, private husband: Husband, private cologne: boolean,
    readonly arrival: Arrival, private hooks: Hooks) {
    if (stage.ally && !stage.reach) this.patience = new Patience(stage.ally);
    this.timeline = stage.timeline ?? [];
    const couch = this.timeline.findIndex((phase) => phase.kind === 'tv');
    this.homeOffset = arrival.sleeping && couch > 0
      ? this.timeline.slice(0, couch).reduce((sum, phase) => sum + phaseDuration(phase, mode), 0)
      : 0;
    this.phaseState = schedule(this.timeline, arrival.homeTime, mode);
    this.worn = scene.add.text(0, 0, '', {
      fontFamily: fonts.family, fontSize: '18px', color: '#ffd292', stroke: '#171030', strokeThickness: 4,
    }).setDepth(9).setOrigin(0.5).setVisible(false);
    for (const point of stage.props ?? []) this.props.push({ point: { x: point.x, y: point.y }, kind: point.kind,
      view: this.mark(point, propMarks[point.kind], colors.gold) });
    for (const data of stage.opportunities ?? []) this.chances.push({ point: data, data, used: false, triggered: false,
      view: this.mark(data, '✦', colors.teal).setVisible(false) });
    this.spawn('start', tay);
  }

  private mark(point: Vec, symbol: string, color: number) {
    const aura = this.scene.add.circle(0, 0, 17, color, 0.26);
    const tile = this.scene.add.circle(0, 0, 10, colors.navy, 0.84).setStrokeStyle(1, color, 0.85);
    const glyph = this.scene.add.text(0, 0, symbol, { fontFamily: fonts.family, fontSize: '16px', color: '#fff1db' }).setOrigin(0.5);
    return this.scene.add.container(point.x, point.y, [aura, tile, glyph]).setDepth(7.5);
  }

  spawn(trigger: EvidenceTrigger, origin: Vec) {
    for (const data of this.stage.evidence ?? []) {
      if (data.trigger !== trigger) continue;
      const point = { x: data.x ?? origin.x, y: data.y ?? origin.y };
      if (this.clues.some((clue) => clue.kind === data.kind && dist(point, clue.point) < 54)) continue;
      if (trigger === 'trail' && this.clues.filter((clue) => clue.kind === 'cologne').length >= 5) continue;
      const view = this.mark(point, evidenceDetails[data.kind].mark, colors.lavender).setAlpha(0.47);
      this.clues.push({ point, view, kind: data.kind, found: false, expires: data.lifetime ? this.now + data.lifetime : Infinity, cleaning: false });
      this.generated++;
    }
  }

  summary() {
    const spotless = this.generated > 0 && this.cleaned.length === this.generated;
    const tally = (kinds: EvidenceKind[]) => Object.entries(kinds.reduce<Partial<Record<EvidenceKind, number>>>((counts, kind) => {
      counts[kind] = (counts[kind] ?? 0) + 1;
      return counts;
    }, {})).map(([kind, count]) => `${evidenceDetails[kind as EvidenceKind].label}${count > 1 ? ` ×${count}` : ''}`);
    return {
      left: tally(this.clues.map((clue) => clue.kind)), cleaned: tally(this.cleaned), spotless,
      opportunist: this.chances.length > 0 && this.chances.every((chance) => chance.used),
      badge: playstyle(this.coverUses, this.wins, this.chances.filter((chance) => chance.used).length),
    };
  }

  get successfulBluffs() { return this.wins; }
  get cleanedCount() { return this.cleaned.length; }
  get mapEvidence() { return this.clues.map((clue) => clue.point); }
  get mapProps() { return this.props.map((prop) => prop.point); }
  get currentPhase() { return this.phaseState.current; }
  get currentPhaseIndex() { return this.phaseIndex; }

  tidyForDre(at: Vec) {
    const clue = this.clues.find((item) => !item.cleaning && dist(at, item.point) < 85);
    if (!clue) return false;
    this.cleaned.push(clue.kind);
    this.clues.splice(this.clues.indexOf(clue), 1);
    clue.view.destroy();
    return true;
  }

  get ghostRoute() { return this.arrival.stalls === 2 || this.chances.some((chance) => chance.used); }

  get phaseText() {
    const prelude = this.arrival.chip(this.now);
    if (prelude) return prelude;
    if (this.reward && this.now < this.reward.until) return `${this.reward.label} · ${Math.ceil((this.reward.until - this.now) / 1000)}s`;
    const { current, next, remaining } = this.phaseState;
    const active = current ? `${phaseLabels[current.kind]} · ${Math.ceil(remaining / 1000)}s` : 'Late-night patrol';
    return next ? `${active}  →  ${phaseMarks[next.kind]} ${phaseLabels[next.kind]}` : active;
  }

  get propText() { return this.carried ? `${propMarks[this.carried.kind]}  ${propNames[this.carried.kind]}` : ''; }

  nextHint() {
    const unused = this.chances.filter((chance) => !chance.used);
    if (!unused.length) return undefined;
    return unused[this.hintIndex++ % unused.length].data.hint;
  }

  get hints() { return this.chances.filter((chance) => !chance.used).map((chance) => chance.data.hint); }

  noise(charm: number, loud: boolean) {
    if (loud) this.patience?.noise(charm, this.now);
  }

  alert(charm: number) { this.patience?.penalize(22, charm, this.now); }

  option(action: CoverAction, charm: number) {
    const patience = this.patience!;
    const cost = patience.cost(action);
    const wait = patience.remaining(action, this.now);
    let status = '';
    if (!patience.willing(charm, this.now)) status = 'Taking a breather';
    else if (this.allyMove) status = 'Already helping';
    else if (wait) status = `Ready in ${Math.ceil(wait / 1000)}s`;
    else if (patience.value(charm) < cost) status = `Needs ${cost} patience`;
    else if (action === 'stall') {
      const text = patience.data.stalls[this.arrival.stalls];
      status = this.arrival.entered ? 'He already came home' : text ? '' : 'Both texts sent';
      return { cost, status, enabled: !status, detail: text && !status ? `+${this.arrival.stallDuration(text)}s · ${2 - this.arrival.stalls} left` : undefined };
    }
    else if (action !== 'block' && this.husband.offMap) status = 'He’s away';
    else if (action !== 'block' && !this.husband.canTakeCover) status = 'Wait for an opening';
    else if (action === 'story' && !this.husband.canCoverStory(this.woman)) status = 'No noise nearby';
    return { cost, status, enabled: !status };
  }

  options(charm: number) { return actionIds.map((action) => this.option(action, charm)); }

  ask(action: CoverAction, charm: number) {
    const patience = this.patience;
    if (!patience) return false;
    if (!patience.willing(charm, this.now)) {
      this.allyLine('refuse');
      return false;
    }
    if (!this.option(action, charm).enabled) return false;
    if (action === 'story') {
      if (!this.husband.excuseNoise(this.woman)) return false;
      this.allyLine(action);
    } else if (action === 'stall') {
      const text = patience.data.stalls[this.arrival.stalls];
      if (!text) return false;
      const seconds = this.arrival.stallDuration(text);
      if (!this.arrival.stall(this.now, text)) return false;
      this.hooks.stallText(text.request, text.reply, seconds);
    } else {
      const point = action === 'block' ? patience.data.doorway : patience.data.distract;
      const path = this.nav.findPath(this.woman, point);
      if (!path || (action === 'distract' && !this.husband.allyCover(point, coverActions.distract.duration))) return false;
      if (action === 'distract') this.allyLine(action);
      this.walkAlly(action, path, false);
    }
    patience.spend(action, charm, this.now);
    this.coverUses++;
    return true;
  }

  private allyLine(action: CoverAction | 'refuse') {
    const pool = this.patience!.data.lines[action];
    this.hooks.line(this.woman, Phaser.Utils.Array.GetRandom(pool));
  }

  private walkAlly(action: CoverAction, path: Vec[], returning: boolean) {
    (this.woman.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    this.allyMove = { action, path, returning, until: 0 };
  }

  private updateAlly(delta: number) {
    const move = this.allyMove;
    if (!move) return;
    const { action, path } = move;
    if (path.length) {
      const target = path[0];
      this.hooks.followDoor(this.woman, target);
      const distance = dist(this.woman, target);
      const step = delta * 0.21;
      animateCharacter(this.woman, 'walk', Math.atan2(target.y - this.woman.y, target.x - this.woman.x));
      if (distance <= step) {
        this.woman.setPosition(target.x, target.y);
        path.shift();
      } else this.woman.setPosition(this.woman.x + (target.x - this.woman.x) * step / distance,
        this.woman.y + (target.y - this.woman.y) * step / distance);
      return;
    }
    animateCharacter(this.woman, 'idle');
    if (move.returning) {
      (this.woman.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject().enable = true;
      this.allyMove = undefined;
    } else if (!move.until) {
      if (action === 'block') {
        this.allyLine(action);
        this.husband.blockPath(this.woman);
      }
      move.until = this.now + coverActions[action].duration;
    } else if (move.until <= this.now) {
      if (action === 'block') this.husband.blockPath();
      this.walkAlly(action, this.nav.findPath(this.woman, this.stage.woman) ?? [], true);
    }
  }

  get allyBusy() { return !!this.allyMove; }
  get tidying() { return !!this.cleaning; }

  nearestAction(): { label: string; verb: string; use(): void } | undefined {
    const nearby = <T extends Mark>(items: T[], reach: number) =>
      items.reduce<T | undefined>((best, item) => dist(this.tay, item.point) < (best ? dist(this.tay, best.point) : reach) ? item : best, undefined);
    const clue = nearby(this.clues.filter((item) => !item.cleaning), 42);
    const prop = nearby(this.props.filter((item) => item !== this.carried), 46);
    const chance = nearby(this.chances.filter((item) => !item.used && this.ready(item)), 48);
    if (prop && (!clue || dist(this.tay, prop.point) < dist(this.tay, clue.point))) {
      return { label: `${this.carried ? 'Swap for' : 'Pick up'} ${propNames[prop.kind]} disguise`, verb: 'Pick up', use: () => this.pickUp(prop) };
    }
    if (clue) return { label: `Tidy up ${evidenceDetails[clue.kind].label}`, verb: 'Tidy', use: () => this.tidy(clue) };
    if (chance) return { label: chance.data.label, verb: 'Use', use: () => this.arm(chance) };
  }

  private pickUp(prop: Prop) {
    this.drop();
    this.carried = prop;
    prop.view.setVisible(false);
    this.worn.setText(propMarks[prop.kind]).setVisible(true);
    this.hooks.message(`Disguise: ${propNames[prop.kind]}`);
  }

  drop() {
    if (!this.carried) return;
    const { point, view } = this.carried;
    Object.assign(point, { x: this.tay.x, y: this.tay.y });
    view.setPosition(point.x, point.y).setVisible(true);
    this.carried = undefined;
    this.worn.setVisible(false);
  }

  private tidy(clue: Clue) {
    this.cleaning = { clue, until: this.now + 1000 };
    clue.cleaning = true;
    this.tay.locked = true;
    this.hooks.message(`Tidying ${evidenceDetails[clue.kind].label}…`);
  }

  cancelTidy() {
    if (!this.cleaning) return;
    this.cleaning.clue.cleaning = false;
    this.cleaning = undefined;
  }

  private finishTidy() {
    const { clue } = this.cleaning!;
    this.cleaning = undefined;
    this.tay.locked = false;
    this.cleaned.push(clue.kind);
    this.clues.splice(this.clues.indexOf(clue), 1);
    clue.view.destroy();
    this.hooks.noise(this.tay, 73);
    this.hooks.message(`Tidied ${evidenceDetails[clue.kind].label}`);
  }

  private ready(chance: Chance) {
    return opportunityReady(this.timeline, chance.data, this.arrival.entered ? this.phaseIndex : 0);
  }

  private arm(chance: Chance) {
    chance.used = true;
    chance.view.destroy();
    this.hooks.cutaway(chance.data.cutaway);
  }

  private updateTimeline() {
    if (this.arrival.sleeping || this.arrival.returning) return;
    this.phaseState = schedule(this.timeline, this.arrival.homeTime + this.homeOffset, this.mode);
    const { index, current, remaining } = this.phaseState;
    if (index !== this.phaseIndex) {
      this.phaseIndex = index;
      this.phaseApplied = false;
      for (const chance of this.chances) {
        if (!chance.used || chance.triggered || chance.data.when !== current?.kind) continue;
        chance.triggered = true;
        const { seconds, effect } = chance.data;
        if (effect === 'pet') this.hooks.quietPet();
        else {
          const phase: Phase = effect === 'nap'
            ? { ...current, kind: 'nap', seconds } : { kind: 'shower', seconds };
          const label = effect === 'nap' ? 'Napping' : 'Out of the room';
          this.reward = { phase, until: Math.max(this.reward?.until ?? 0, this.now + seconds * 1000), label };
        }
      }
    }
    if (this.reward && this.now >= this.reward.until) {
      this.reward = undefined;
      this.phaseApplied = false;
    }
    if (!this.phaseApplied && this.arrival.entered) this.phaseApplied = this.husband.setPhase(this.reward?.phase ?? current,
      this.reward ? this.reward.until - this.now : remaining);
    for (const chance of this.chances) {
      if (!chance.used) chance.view.setVisible(this.ready(chance) && dist(this.tay, chance.point) < 145);
    }
  }

  reapplyPhase() { this.phaseApplied = false; }

  update(now: number, delta: number, busy: boolean) {
    this.now = now;
    this.patience?.recover(now);
    this.updateTimeline();
    this.updateAlly(delta);
    this.worn.setPosition(this.tay.x + 17, this.tay.y - 21).setVisible(!!this.carried && !this.tay.hidden);
    if (this.cleaning && this.cleaning.until <= now) this.finishTidy();
    if (this.cologne && this.tay.moving && !busy && now >= this.trailAt) {
      this.trailAt = now + 2300;
      this.spawn('trail', this.tay);
    }
    for (let i = this.clues.length - 1; i >= 0; i--) {
      const clue = this.clues[i];
      const close = dist(this.tay, clue.point) < 115;
      if (now >= clue.expires && !clue.cleaning) {
        clue.view.destroy();
        this.clues.splice(i, 1);
        continue;
      }
      const opacity = close ? 0.95 : 0.42;
      clue.view.setAlpha(opacity * Math.min(1, Math.max(0.25, (clue.expires - now) / 5000)));
      const scented = (clue.kind === 'cologne' || clue.kind === 'food') && this.scentEvidence?.(clue.point);
      if (clue.found || (!scented && !this.husband.canSee(clue.point))) continue;
      const chance = noticingChance(this.husband.cfg.personality, clue.kind);
      if (Math.random() < exposureChance(chance, this.noticeMultiplier * delta / 1000)) {
        clue.found = true;
        this.husband.findClue(evidenceDetails[clue.kind].line);
      }
    }
  }

  bluffBonus = 0;
  noticeMultiplier = 1;

  scentEvidence?: (point: Vec) => boolean;

  canDisguise(busy: boolean) { return !!this.carried && !busy && !this.tay.cuddling; }

  bluff(busy: boolean) {
    if (!this.canDisguise(busy)) return false;
    const kind = this.carried!.kind;
    if (kind === 'mask') {
      this.husband.endBluff(true, 'Great costume. Have we met?');
      this.wins++;
      this.carried = undefined;
      return true;
    }
    const count = this.encounters.get(kind) ?? 0;
    const script = bluffConversation(this.husband.cfg.personality, kind, count);
    this.encounters.set(kind, count + 1);
    this.hooks.bluff(kind, script, (correct, finished) => {
      const trust = believability(this.husband.cfg.personality, kind, count, this.husband.clues) + this.bluffBonus;
      const success = finished && bluffOutcome(correct, Object.keys(script.nodes).length, trust);
      if (success) this.wins++;
      this.husband.endBluff(success, success ? bluffSuccessLine(this.husband.cfg.personality) : 'I’m going to need a second opinion. HEY!');
    });
    return true;
  }
}

