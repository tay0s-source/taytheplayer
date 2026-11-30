import type Phaser from 'phaser';
import type { Husband } from './Husband';
import type { Tay } from './Tay';
import { animateCharacter, firstFrame, makeHusbandArt } from '../ui/characterArt';
import { CAUGHT_AT, dist, hasLineOfSight, inCone, lightLevel, sightGain, SUSPICIOUS_AT, visibility, type Light, type Rect, type Vec } from '../systems/detection';
import type { NavGrid } from '../systems/pathfinding';
import type { RoomDoors } from '../systems/RoomDoors';

export class VisitingFriend {
  readonly actor: Phaser.GameObjects.Sprite;
  meter = 0;
  private facing = Math.PI;
  private path: Vec[] = [];
  private stop = 0;
  private next = 0;

  constructor(scene: Phaser.Scene, spawn: Vec, private route: Vec[], private nav: NavGrid,
    private doors: RoomDoors, private blockers: Rect[], private lights: Light[]) {
    this.actor = scene.add.sprite(spawn.x, spawn.y, makeHusbandArt(scene, 'gym'), firstFrame).setDepth(7).setTint(0xb8e4dc);
  }

  update(now: number, delta: number, tay: Tay, husband: Husband, caught: () => void) {
    const point = this.actor;
    const seen = !tay.hidden && inCone(point, this.facing, tay, 150, 0.67) && hasLineOfSight(point, tay, this.blockers);
    const previous = this.meter;
    const dt = delta / 1000;
    this.meter = Math.max(0, this.meter + dt * (seen ? sightGain(dist(point, tay), 150,
      visibility(lightLevel(tay, this.lights), tay.moving ? tay.mode : 'idle', tay.stealthStat)) * 0.7 : -13));
    if (this.meter >= CAUGHT_AT) { caught(); this.meter = 0; return; }
    if (previous < SUSPICIOUS_AT && this.meter >= SUSPICIOUS_AT) husband.hearNoise(point, 215, true);
    if (seen) {
      this.facing = Math.atan2(tay.y - point.y, tay.x - point.x);
      animateCharacter(point, 'idle', this.facing);
      return;
    }
    if (!this.path.length && now >= this.stop) {
      this.path = this.nav.findPath(point, this.route[this.next++ % this.route.length]) ?? [];
      this.stop = now + 2200;
    }
    const target = this.path[0];
    if (!target) { animateCharacter(point, 'idle', this.facing); return; }
    this.doors.follow(point, target, true);
    const distance = dist(point, target);
    const step = 60 * dt;
    this.facing = Math.atan2(target.y - point.y, target.x - point.x);
    if (distance <= step) {
      point.setPosition(target.x, target.y);
      this.path.shift();
    } else point.setPosition(point.x + Math.cos(this.facing) * step, point.y + Math.sin(this.facing) * step);
    animateCharacter(point, 'walk', this.facing);
  }
}
