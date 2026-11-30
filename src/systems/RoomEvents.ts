import Phaser from 'phaser';
import type { StageData } from '../data/types';
import type { Husband } from '../entities/Husband';
import type { Tay } from '../entities/Tay';
import { dist, type Vec } from './detection';
import { roomEvents, scheduleEvents, type RoomEvent } from './events';
import { NavGrid } from './pathfinding';
import { setLamp, type LampLight } from './RoomBuilder';
import { colors } from '../ui/theme';
import { animateCharacter } from '../ui/characterArt';

export class RoomEvents {
  private readonly schedule;
  private readonly door: Vec;
  private active?: { kind: RoomEvent; end: number };
  private previousLamps: boolean[] = [];
  private womanHome?: Vec;
  private walk: Vec[] = [];
  private pet?: Phaser.GameObjects.Container;
  private petPath: Vec[] = [];
  private barkAt = 0;
  private bowlFilled = false;
  private repathAt = 0;

  constructor(private scene: Phaser.Scene, private stage: StageData, private nav: NavGrid, private husband: Husband,
    private tay: Tay, private woman: Phaser.GameObjects.Sprite, private lamps: LampLight[],
    private announce: (kind: RoomEvent) => void, private noise: (p: Vec, radius: number) => void,
    seed: number, arriveAfter: number, daily = false) {
    const earliest = arriveAfter * 1000 + 2000;
    const hasBowl = stage.opportunities?.some(({ effect }) => effect === 'pet');
    const pool = stage.events ?? [];
    this.schedule = hasBowl && !daily ? [
      { kind: 'pet' as const, at: Math.max(20_000, earliest) },
      ...scheduleEvents(pool.filter((kind) => kind !== 'pet'), seed, Math.max(earliest, 20_000) + roomEvents.pet.duration + 4000),
    ] : scheduleEvents(pool, seed, earliest, daily ? pool.length : undefined);
    this.door = stage.room.exits.find((e) => e.type === 'door') ?? stage.husband.spawn;
  }

  get lightsOut() { return this.active?.kind === 'flicker'; }
  get neighbor() { return this.active?.kind === 'neighbor'; }

  quietPet() {
    this.bowlFilled = true;
    if (this.active?.kind === 'pet') this.finish('pet');
  }

  update(elapsed: number, delta: number, busy: boolean) {
    if (this.active && elapsed >= this.active.end) this.finish(this.active.kind);
    const next = this.schedule[0];
    if (next?.kind === 'pet' && this.bowlFilled) this.schedule.shift();
    else if (!this.active && next && next.at <= elapsed && !busy && this.start(next.kind)) {
      this.schedule.shift();
      this.active = { kind: next.kind, end: elapsed + roomEvents[next.kind].duration };
      this.announce(next.kind);
    }
    if (this.neighbor && this.womanHome) {
      const next = this.walk[0];
      animateCharacter(this.woman, next ? 'walk' : 'idle',
        next ? Math.atan2(next.y - this.woman.y, next.x - this.woman.x) : undefined);
      this.move(this.woman, this.walk, delta * 0.14);
    }
    if (!this.pet) return;
    if (!this.tay.hidden && elapsed >= this.repathAt) {
      this.repathAt = elapsed + 1500;
      this.petPath = this.nav.findPath(this.pet, this.tay) ?? [];
    } else if (this.tay.hidden && !this.petPath.length) {
      const point = this.stage.husband.patrol.find((p) => dist(p, this.pet!) > 150) ?? this.tay;
      this.petPath = this.nav.findPath(this.pet, point) ?? [];
    }
    this.move(this.pet, this.petPath, delta * 0.105);
    if (!this.tay.hidden && dist(this.pet, this.tay) < 100 && elapsed >= this.barkAt) {
      this.barkAt = elapsed + 3300;
      this.noise(this.pet, 260);
    }
  }

  private start(kind: RoomEvent): boolean {
    if (kind === 'flicker') {
      this.previousLamps = this.lamps.map((lamp) => lamp.on);
      this.lamps.forEach((lamp) => setLamp(lamp, false));
    } else if (kind === 'pet') {
      const spawn = this.stage.husband.patrol.find((p) => dist(p, this.tay) < 450) ?? this.door;
      const dog = this.scene.add.graphics()
        .lineStyle(3, 0x57332d).lineBetween(-11, 0, -19, -7)
        .fillStyle(0x57332d).fillRect(-9, 1, 4, 9).fillRect(4, 1, 4, 9)
        .fillStyle(0xb77e57).fillEllipse(-3, -1, 25, 16).fillCircle(9, -6, 8)
        .fillStyle(0x654239).fillEllipse(6, -10, 6, 11)
        .fillStyle(0xdd9f72).fillEllipse(15, -3, 9, 6)
        .fillStyle(0x231727).fillCircle(17, -4, 2.2).fillCircle(12, -8, 1.4)
        .lineStyle(2, colors.gold).lineBetween(5, 0, 9, 2);
      this.pet = this.scene.add.container(spawn.x, spawn.y, [dog]).setDepth(7);
      this.repathAt = 0;
      this.petPath = this.nav.findPath(this.pet, this.tay) ?? [];
    } else {
      const atDoor = kind !== 'speaker';
      if (!this.husband.startDetour(atDoor ? [this.door] : this.stage.husband.patrol, atDoor)) return false;
      if (kind === 'neighbor') {
        this.womanHome = { x: this.woman.x, y: this.woman.y };
        this.walk = this.nav.findPath(this.woman, { x: this.door.x + 32, y: this.door.y }) ?? [];
        (this.woman.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      }
    }
    return true;
  }

  private finish(kind: RoomEvent) {
    this.active = undefined;
    if (kind === 'flicker') this.lamps.forEach((lamp, i) => setLamp(lamp, this.previousLamps[i]));
    if (kind === 'pet') { this.pet?.destroy(); this.pet = undefined; }
    if (kind === 'pizza' || kind === 'speaker' || kind === 'neighbor') this.husband.finishDetour();
    if (this.womanHome) {
      this.woman.setPosition(this.womanHome.x, this.womanHome.y);
      (this.woman.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject().enable = true;
      animateCharacter(this.woman, 'idle');
      this.womanHome = undefined;
    }
  }

  private move(actor: { x: number; y: number; setPosition(x: number, y: number): unknown }, path: Vec[], step: number) {
    const p = path[0];
    if (!p) return;
    const distance = dist(actor, p);
    if (distance <= step) {
      actor.setPosition(p.x, p.y);
      path.shift();
    } else actor.setPosition(actor.x + (p.x - actor.x) * step / distance, actor.y + (p.y - actor.y) * step / distance);
  }
}
