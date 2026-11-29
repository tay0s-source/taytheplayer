import Phaser from 'phaser';
import type { HusbandData, RoutineData } from '../data/types';
import {
  Level, Light, Rect, Vec, CAUGHT_AT, SUSPICIOUS_AT, angleDiff, dist, hasLineOfSight, hears, inCone,
  levelFor, lightLevel, rayClearFraction, searchChance, sightGain, visibility,
} from '../systems/detection';
import type { NavGrid } from '../systems/pathfinding';
import type { HidingSpot } from './HidingSpot';
import type { Tay } from './Tay';
import { colors, fonts } from '../ui/theme';
import { coneDistance } from '../systems/style';
import { alertBurst } from '../ui/fx';
import { drawBeam } from '../ui/lighting';
import { animateCharacter, firstFrame, makeHusbandArt } from '../ui/characterArt';
import { difficulty, type Difficulty } from '../systems/difficulty';
import { settings } from '../systems/settings';
import { detectionColor } from '../ui/detectionPalette';
import { visionInWeather, type Weather } from '../systems/weather';
import { sfx } from '../systems/audio';

export interface WorldCtx {
  nav: NavGrid;
  blockers: Rect[];
  lights: Light[];
  spots: HidingSpot[];
  tay: Tay;
  weather?: Weather;
  stormFlash?(): boolean;
  thunderMasks?(): boolean;
  onCaught(reason: 'spotted' | 'found'): void;
  onSearchOccupied(spot: HidingSpot): void;
  onArrive(): void;
}

type State = 'away' | 'patrol' | 'investigate' | 'search' | 'chase' | 'look' | 'routine';

export class Husband extends Phaser.Physics.Arcade.Sprite {
  meter = 0;
  level: Level = 'calm';
  facing = Math.PI;
  state: State = 'away';
  seesTay = false;

  private path: Vec[] = [];
  private patrolIdx = 0;
  private waitUntil = 0;
  private lookBase = Math.PI;
  private lastKnown: Vec | null = null;
  private target: Vec | null = null;
  private queue: HidingSpot[] = [];
  private current: HidingSpot | null = null;
  private nextCheck = 0;
  private repathAt = 0;
  private lastHeard = 0;
  private arriveAt: number;
  private now: number;
  private nextRoutine = 0;
  private routineIndex = 0;
  private routine?: RoutineData;
  private routineUntil = 0;
  private checkingOccupied = false;
  private detour?: { points: readonly Vec[]; index: number; atDoor: boolean };
  private readonly scaleFor;
  private readonly cone: Phaser.GameObjects.Graphics;
  private readonly icon: ReturnType<typeof alertBurst>;
  private readonly outline = Array.from({ length: 29 }, () => new Phaser.Math.Vector2());
  get flashlightOutline() { return this.activity === 'flashlight' ? { points: this.outline, range: this.range } : undefined; }

  constructor(scene: Phaser.Scene, readonly cfg: HusbandData, private ctx: WorldCtx, mode: Difficulty = 'Normal') {
    super(scene, cfg.spawn.x, cfg.spawn.y, makeHusbandArt(scene, cfg.look), firstFrame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    (this.body as Phaser.Physics.Arcade.Body).setCircle(18, 10, 10);
    this.setDepth(7).setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
    this.cone = scene.add.graphics().setDepth(6);
    this.icon = alertBurst(scene);
    this.now = scene.time.now;
    this.scaleFor = difficulty[mode];
    this.arriveAt = this.now + cfg.arriveAfter * this.scaleFor.arriveDelay * 1000;
  }

  private get activity() { return this.routineUntil ? this.routine?.kind : undefined; }
  get offMap() { return this.state === 'away' || this.activity === 'bathroom'; }
  get routineStatus() {
    if (this.activity === 'bathroom') {
      return `${this.cfg.name} is in the bathroom ${Math.ceil((this.routineUntil - this.now) / 1000)}s`;
    }
    return this.routine ? `${this.cfg.name}: ${this.routine.kind}` : undefined;
  }

  private get halfAngle() {
    return Phaser.Math.DegToRad(this.cfg.coneAngle * this.scaleFor.coneAngle) / 2 * (this.activity === 'couch' ? 0.5 : 1);
  }

  private get range() { return visionInWeather(this.normalRange, this.ctx.weather); }

  private get normalRange() {
    switch (this.activity) {
      case 'pushups': return 25 * this.scaleFor.coneRange;
      case 'couch': return this.cfg.coneRange * this.scaleFor.coneRange * 0.55;
      case 'flashlight': return this.cfg.coneRange * this.scaleFor.coneRange * 1.3;
      default: return this.cfg.coneRange * this.scaleFor.coneRange;
    }
  }

  /** True if Tay is currently in the cone with clear line of sight. */
  canSee(p: Vec): boolean {
    return !this.offMap && !this.chatting && !this.detour?.atDoor && inCone(this, this.facing, p, this.range, this.halfAngle)
      && hasLineOfSight(this, p, this.ctx.blockers);
  }

  nearCone(p: Vec) {
    return !this.offMap && !this.chatting && !this.detour?.atDoor && coneDistance(this, this.facing, this.halfAngle, this.range, p) <= 40
      && hasLineOfSight(this, p, this.ctx.blockers);
  }

  hearNoise(p: Vec, radius: number, urgent = false) {
    const now = this.now;
    if (this.offMap || this.chatting || this.ctx.thunderMasks?.() || this.checkingOccupied || this.detour?.atDoor || (!urgent && now - this.lastHeard < 400)) return;
    if (!hears(radius, dist(this, p), this.cfg.hearing * this.scaleFor.hearing)) return;
    this.lastHeard = now;
    this.meter = Math.min(CAUGHT_AT - 1, this.meter + 6 + radius / 25);
    if (this.detour) return;
    if (this.state === 'chase') return;
    if (this.routine) this.endRoutine();
    if (this.meter >= SUSPICIOUS_AT) {
      this.state = 'investigate';
      this.target = { x: p.x, y: p.y };
      this.goTo(this.target);
    } else {
      // Calm: turn toward the sound and pause.
      this.lookBase = Math.atan2(p.y - this.y, p.x - this.x);
      this.path = [];
      this.waitUntil = now + 900;
    }
  }

  /** Saw Tay dive into a spot: go straight there. */
  noticeHiding(spot: HidingSpot) {
    if (this.routine) this.endRoutine();
    this.meter = Math.min(CAUGHT_AT - 1, this.meter + 30);
    sfx.bark('huh', this.cfg.voice);
    this.queue = [spot];
    this.current = null;
    this.waitUntil = 0;
    this.state = 'search';
  }

  private stunUntil = 0;
  private chatUntil = 0;

  get chatting() { return this.chatUntil > this.now; }

  smallTalk(dre: Vec) {
    if (this.offMap || this.chatting || this.checkingOccupied || this.now < this.stunUntil) return false;
    this.finishDetour();
    if (this.routine) this.endRoutine();
    this.chatUntil = this.now + 3000;
    this.state = 'look';
    this.path = [];
    this.waitUntil = this.chatUntil;
    this.lookBase = this.facing = Math.atan2(dre.y - this.y, dre.x - this.x);
    this.setVelocity(0, 0);
    this.seesTay = false;
    this.say('Wait, which team?');
    return true;
  }

  /** After a successful escape: dazed for `ms`, meter set to `meter`. */
  stun(ms: number, meter: number) {
    this.finishDetour();
    if (this.routine) this.endRoutine();
    this.stunUntil = this.now + ms;
    this.meter = meter;
    this.level = levelFor(meter);
    this.path = [];
    this.queue = [];
    this.current = null;
    this.setVelocity(0, 0);
    this.state = 'look';
    this.waitUntil = this.stunUntil + 1000;
    this.lookBase = this.facing;
  }

  /** Forced investigation of a point (thrown object, alarm). */
  distractTo(p: Vec) {
    if (this.offMap || this.chatting || this.ctx.thunderMasks?.() || this.checkingOccupied || this.detour) return;
    if (this.routine) this.endRoutine();
    this.meter = Math.max(this.meter, SUSPICIOUS_AT);
    this.state = 'investigate';
    this.target = { x: p.x, y: p.y };
    this.waitUntil = 0;
    this.goTo(this.target);
  }

  /** Back to a calm patrol from his spawn (Tay snuck out and back in). */
  resetCalm() {
    this.finishDetour();
    if (this.routine) this.endRoutine();
    this.setPosition(this.cfg.spawn.x, this.cfg.spawn.y);
    this.meter = 0;
    this.level = 'calm';
    this.state = 'patrol';
    this.queue = [];
    this.current = null;
    this.waitUntil = 0;
    this.goTo(this.cfg.patrol[this.patrolIdx]);
  }

  startDetour(points: readonly Vec[], atDoor: boolean) {
    if (this.offMap || this.chatting || this.checkingOccupied || this.now < this.stunUntil) return false;
    if (this.routine) this.endRoutine();
    this.detour = { points, index: 0, atDoor };
    this.state = 'routine';
    this.queue = [];
    this.current = null;
    this.waitUntil = 0;
    this.goTo(points[0]);
    if (!atDoor) this.say('Yeah, yeah. You’re on speaker.');
    return true;
  }

  finishDetour() {
    if (!this.detour) return;
    this.detour = undefined;
    this.state = 'patrol';
    this.nextCheck = this.now + this.cfg.checkEvery * 1000;
    this.nextRoutine = this.now + 4000;
    this.goTo(this.cfg.patrol[this.patrolIdx]);
  }

  update(time: number, delta: number) {
    this.now = time;
    const dt = delta / 1000;
    if (this.state === 'away') {
      if (time >= this.arriveAt) this.arrive(time);
      return;
    }
    if (this.checkingOccupied) return;
    if (this.chatting) {
      animateCharacter(this, 'idle', this.facing);
      this.cone.clear();
      return;
    }
    if (this.activity === 'bathroom') {
      if (time >= this.routineUntil) this.endRoutine();
      return;
    }
    if (time < this.stunUntil) {
      this.setVelocity(0, 0);
      this.facing += dt * 4; // spinning, dazed
      animateCharacter(this, 'idle', this.facing);
      this.drawCone();
      this.drawIcon();
      return;
    }
    this.perceive(dt);
    if (!this.detour) this.think(time);
    else if (!this.detour.atDoor && !this.path.length) {
      const detour = this.detour;
      detour.index = (detour.index + 1) % detour.points.length;
      this.goTo(detour.points[detour.index]);
    }
    this.move(time, dt);
    this.drawCone();
    this.drawIcon();
  }

  private arrive(time: number) {
    this.state = 'patrol';
    this.setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;
    this.nextCheck = time + this.cfg.checkEvery * 1000;
    this.nextRoutine = time + 4200;
    this.goTo(this.cfg.patrol[0]);
    this.ctx.onArrive();
  }

  private perceive(dt: number) {
    const tay = this.ctx.tay;
    this.seesTay = !tay.hidden && this.canSee(tay);
    if (this.seesTay) {
      const stance = tay.moving ? tay.mode : 'idle';
      const light = this.activity === 'flashlight' || this.ctx.stormFlash?.() ? 1 : lightLevel(tay, this.ctx.lights);
      const vis = tay.cuddling ? Math.max(1.8, light * 2.8) : visibility(light, stance, tay.stealthStat);
      this.meter += sightGain(dist(this, tay), this.range, vis) * dt * this.scaleFor.sightGain
        * (this.activity === 'phone' || this.detour ? 0.5 : 1);
      this.lastKnown = { x: tay.x, y: tay.y };
    } else {
      this.meter = Math.max(0, this.meter - (this.state === 'chase' ? 4 : 7) * dt);
    }
    this.level = levelFor(this.meter);
    if (this.meter >= CAUGHT_AT) this.ctx.onCaught('spotted');
  }

  private think(time: number) {
    // Sight beats everything once he is suspicious.
    if (this.seesTay && this.level !== 'calm') {
      if (this.routine) {
        this.endRoutine();
        this.repathAt = 0;
      }
      this.state = 'chase';
      if (time >= this.repathAt) { this.goTo(this.lastKnown!); this.repathAt = time + 300; }
      return;
    }

    switch (this.state) {
      case 'chase':
        if (!this.path.length) this.searchAround(this.lastKnown ?? this, 1.6, time);
        break;
      case 'investigate':
        if (!this.path.length) this.searchAround(this.target ?? this, 1, time);
        break;
      case 'search':
        this.runSearch(time);
        break;
      case 'routine':
        this.runRoutine(time);
        break;
      case 'look':
        if (time >= this.waitUntil) { this.state = 'patrol'; this.waitUntil = 0; this.goTo(this.cfg.patrol[this.patrolIdx]); }
        break;
      case 'patrol':
        if (this.cfg.routines?.length && this.level === 'calm' && !this.seesTay && time >= this.nextRoutine) {
          this.routine = this.cfg.routines[this.routineIndex++ % this.cfg.routines.length];
          this.state = 'routine';
          this.waitUntil = 0;
          if ('point' in this.routine) this.goTo(this.routine.point);
          this.runRoutine(time);
          break;
        }
        if (time >= this.nextCheck) {
          this.nextCheck = time + this.cfg.checkEvery * 1000;
          const pick = Phaser.Utils.Array.Shuffle([...this.ctx.spots])
            .find((s) => Math.random() < searchChance(s.data.security, this.cfg.paranoia, s.overused) * this.scaleFor.searchChance);
          if (pick) { this.queue = [pick]; this.current = null; this.state = 'search'; break; }
        }
        if (!this.path.length && time >= this.waitUntil) {
          if (this.waitUntil === 0) { this.waitUntil = time + 800; this.lookBase = this.facing; }
          else {
            this.waitUntil = 0;
            this.patrolIdx = (this.patrolIdx + 1) % this.cfg.patrol.length;
            this.goTo(this.cfg.patrol[this.patrolIdx]);
          }
        }
        break;
    }
  }

  private searchAround(p: Vec, boost: number, time: number) {
    this.queue = this.ctx.spots
      .filter((s) => dist(s.data, p) < 280)
      .filter((s) => Math.random() < searchChance(s.data.security, this.cfg.paranoia, s.overused) * boost * this.scaleFor.searchChance);
    this.current = null;
    this.state = 'search';
    if (!this.queue.length) { this.state = 'look'; this.waitUntil = time + 1500; this.lookBase = this.facing; }
  }

  private runSearch(time: number) {
    if (!this.current) {
      this.current = this.queue.shift() ?? null;
      if (!this.current) { this.state = 'look'; this.waitUntil = time + 1200; this.lookBase = this.facing; return; }
      this.waitUntil = 0;
      this.goTo(this.current.data);
      return;
    }
    if (this.path.length) return;
    if (this.waitUntil === 0) {
      this.waitUntil = time + this.cfg.searchMs;
      this.lookBase = Math.atan2(this.current.data.y - this.y, this.current.data.x - this.x);
      this.current.flashSearched(this.scene);
      return;
    }
    if (time >= this.waitUntil) {
      if (this.current.occupied) {
        this.checkingOccupied = true;
        this.setVelocity(0, 0);
        this.ctx.onSearchOccupied(this.current);
        return;
      }
      this.current = null;
      this.waitUntil = 0;
    }
  }

  finishSpotCheck(success: boolean) {
    this.checkingOccupied = false;
    this.current = null;
    this.waitUntil = 0;
    if (success) {
      this.say('...Nobody. Weird.');
      this.queue = [];
      this.nextCheck = this.now + this.cfg.checkEvery * 1000;
      this.state = 'patrol';
      this.goTo(this.cfg.patrol[this.patrolIdx]);
    }
  }

  private runRoutine(time: number) {
    const routine = this.routine!;
    if (this.routineUntil) {
      if (time >= this.routineUntil) this.endRoutine();
      return;
    }
    if ('point' in routine && this.path.length) return;
    this.routineUntil = time + routine.ms;
    if (routine.kind === 'couch') {
      this.lookBase = Math.atan2(routine.facing.y - this.y, routine.facing.x - this.x);
    }
    if (routine.kind === 'phone' && routine.lines.length) this.say(Phaser.Utils.Array.GetRandom(routine.lines));
    if (routine.kind === 'bathroom') {
      this.setVisible(false).setVelocity(0, 0);
      (this.body as Phaser.Physics.Arcade.Body).enable = false;
      this.cone.clear();
      this.icon.group.setVisible(false);
      this.seesTay = false;
    }
  }

  private endRoutine() {
    if (this.activity === 'bathroom') {
      this.setVisible(true);
      (this.body as Phaser.Physics.Arcade.Body).enable = true;
    }
    this.routine = undefined;
    this.routineUntil = 0;
    this.nextRoutine = this.now + 8000;
    this.state = 'patrol';
    this.goTo(this.cfg.patrol[this.patrolIdx]);
  }

  private goTo(p: Vec) {
    this.path = this.ctx.nav.findPath(this, p) ?? [];
  }

  private move(time: number, dt: number) {
    const mult = this.level === 'alert' ? 1.45 : this.level === 'suspicious' ? 1.15 : 1;
    const speed = this.cfg.speed * mult * this.scaleFor.husbandSpeed;
    while (this.path.length && dist(this, this.path[0]) < 8) this.path.shift();
    let desired = this.lookBase;
    if (this.path.length) {
      const n = this.path[0];
      desired = Math.atan2(n.y - this.y, n.x - this.x);
      this.setVelocity(Math.cos(desired) * speed, Math.sin(desired) * speed);
      this.lookBase = desired;
    } else {
      this.setVelocity(0, 0);
      desired = this.lookBase + (this.activity === 'couch' || this.activity === 'pushups' ? 0 : Math.sin(time * 0.0025) * 0.8);
    }
    const turn = 5 * dt;
    const d = angleDiff(this.facing, desired);
    this.facing += Phaser.Math.Clamp(d, -turn, turn);
    animateCharacter(this, this.path.length ? (this.level === 'alert' ? 'run' : 'walk') : 'idle', this.facing);
  }

  private drawCone() {
    const g = this.cone.clear();
    if (this.offMap || this.detour?.atDoor) return;
    const flashlight = this.activity === 'flashlight';
    const col = detectionColor(this.level,
      flashlight ? 0xfff0be : this.level === 'alert' ? colors.red : this.level === 'suspicious' ? colors.yellow : colors.green);
    const rays = this.outline.length - 1;
    for (let i = 0; i <= rays; i++) {
      const a = this.facing - this.halfAngle + (2 * this.halfAngle * i) / rays;
      const end = { x: this.x + Math.cos(a) * this.range, y: this.y + Math.sin(a) * this.range };
      const f = rayClearFraction(this, end, this.ctx.blockers);
      this.outline[i].set(Phaser.Math.Linear(this.x, end.x, f), Phaser.Math.Linear(this.y, end.y, f));
    }
    drawBeam(g, this, this.outline, this.range, col, flashlight ? 0.38 : 0.32);
    const shimmer = settings.reducedMotion ? 0.25 : 0.25 + Math.sin(this.now / 135) * 0.10;
    if (settings.colorblind) {
      g.lineStyle(2, col, 0.9);
      for (let i = 0; i < rays; i += 2) {
        g.lineBetween(this.outline[i].x, this.outline[i].y, this.outline[i + 1].x, this.outline[i + 1].y);
      }
      for (const p of [this.outline[0], this.outline[rays]]) {
        for (let dt = 0; dt < 1; dt += 0.12) {
          const end = Math.min(dt + 0.065, 1);
          g.lineBetween(Phaser.Math.Linear(this.x, p.x, dt), Phaser.Math.Linear(this.y, p.y, dt),
            Phaser.Math.Linear(this.x, p.x, end), Phaser.Math.Linear(this.y, p.y, end));
        }
      }
    } else g.lineStyle(1, col, shimmer).strokePoints([this, ...this.outline], true);
  }

  private drawIcon() {
    if (this.offMap) return;
    const want = this.level === 'alert' ? '!' : this.level === 'suspicious' ? '?' : '';
    const { group, symbol, burst } = this.icon;
    if (want !== symbol.text) {
      this.bark(want, symbol.text);
      symbol.setText(want);
      if (want && !settings.reducedMotion) this.scene.tweens.add({ targets: group, scale: { from: 1.7, to: 1 }, duration: 250, ease: 'Back.Out' });
    }
    const color = detectionColor(this.level, want === '!' ? colors.red : colors.yellow);
    if (burst.fillColor !== color) burst.setFillStyle(color);
    group.setPosition(this.x, this.y - 44).setVisible(!!want);
  }

  private static BARKS: Record<string, string[]> = {
    '?': ['Hm?', "Who's there?", 'Babe? That you?', 'Did the cat get in?'],
    '!': ['HEY!', 'I see you!', 'Oh, heck no!', 'Get back here!'],
    calm: ['Must be the wind.', '...Weird.', 'I need more sleep.'],
  };

  /** Comic speech bubble when his mood changes. */
  private bark(next: string, prev: string) {
    const pool = next ? Husband.BARKS[next] : prev ? Husband.BARKS.calm : null;
    if (pool) this.say(Phaser.Utils.Array.GetRandom(pool));
  }

  private say(line: string) {
    const b = this.scene.add.text(this.x, this.y - 74, line, {
      fontFamily: fonts.family, fontSize: '15px', fontStyle: 'bold', color: '#1a1020',
      backgroundColor: '#ffffff', padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setDepth(21);
    this.scene.tweens.add({ targets: b, y: b.y - 24, alpha: 0, delay: 900, duration: 600, onComplete: () => b.destroy() });
  }

  destroy(fromScene?: boolean) {
    this.cone.destroy();
    this.icon.group.destroy();
    super.destroy(fromScene);
  }
}
