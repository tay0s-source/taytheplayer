import Phaser from 'phaser';
import type { ExitData, Furniture } from '../data/types';
import type { Husband } from '../entities/Husband';
import type { Tay } from '../entities/Tay';
import { floatLabel } from '../ui/fx';
import { colors } from '../ui/theme';
import { sfx } from './audio';
import { chaseOutcome } from './chase';
import { dist, type Vec } from './detection';
import type { NavGrid } from './pathfinding';
import { settings } from './settings';

export class ComedyChase {
  private elapsed = 0;
  private unseen = 0;
  private lastSeen: Vec;
  private vault?: { landing: Vec; tween: Phaser.Tweens.Tween };
  private trip?: { point: Vec; end: number; view: Phaser.GameObjects.Graphics };
  private spent = new Set<Furniture>();

  constructor(private scene: Phaser.Scene, readonly pursuer: Husband, private tay: Tay, private nav: NavGrid,
    private furniture: Furniture[], private exits: ExitData[], private door: () => void,
    private threats: Husband[]) {
    this.lastSeen = { x: tay.x, y: tay.y };
  }

  get prompt() {
    const item = this.nearby();
    return item ? (['bed', 'couch'].includes(item.type) ? 'Vault' : 'Knock over') : 'Open door';
  }

  get remaining() { return Math.ceil((12_000 - this.elapsed) / 1000); }

  action() {
    if (this.vault) return;
    const item = this.nearby();
    if (!item) { this.door(); return; }
    if (item.type === 'bed' || item.type === 'couch') {
      const landing = this.landing(item);
      if (!landing) return;
      const body = this.tay.body as Phaser.Physics.Arcade.Body;
      body.enable = false;
      this.tay.locked = true;
      this.tay.travel = [];
      const tween = this.scene.tweens.add({
        targets: this.tay, x: landing.x, y: landing.y, angle: settings.reducedMotion ? 0 : 68,
        duration: settings.reducedMotion ? 140 : 290, ease: 'Sine.InOut',
        onComplete: () => this.land(),
      });
      this.vault = { landing, tween };
      floatLabel(this.scene, this.tay.x, this.tay.y - 24, 'WHOOSH!', colors.gold);
    } else {
      this.spent.add(item);
      this.trip?.view.destroy();
      const point = { x: this.tay.x, y: this.tay.y };
      const view = this.scene.add.graphics({ x: item.x + item.w / 2, y: item.y + item.h / 2 }).setDepth(8);
      if (item.type === 'plant') {
        view.fillStyle(0xa56d4f).fillRoundedRect(-10, -3, 20, 17, 4)
          .fillStyle(0x608848).fillEllipse(-8, -7, 19, 11).fillEllipse(8, -9, 17, 13)
          .fillStyle(0x93aa51).fillEllipse(0, -12, 11, 20);
      } else {
        view.lineStyle(4, 0x513449).strokeRect(-17, -10, 34, 21)
          .fillStyle(0xa56d4f).fillRoundedRect(-16, -9, 32, 18, 3);
      }
      this.scene.tweens.add({ targets: view, x: point.x, y: point.y, angle: 78,
        duration: settings.reducedMotion ? 0 : 210, ease: 'Back.Out' });
      this.trip = { point, end: this.elapsed + 4500, view };
      sfx.play('creak');
    }
  }

  update(time: number, delta: number) {
    this.elapsed += delta;
    const { tay, pursuer, trip } = this;
    if (pursuer.clearLine(tay)) this.lastSeen = { x: tay.x, y: tay.y };
    pursuer.pursue(time, delta, this.lastSeen);
    const active = this.threats.filter((actor) => !actor.offMap);
    const tripped = trip && active.find((actor) => !actor.dazed && dist(actor, trip.point) < 34);
    if (trip && (this.elapsed >= trip.end || tripped)) {
      if (tripped && this.elapsed < trip.end) {
        tripped.stun(1750, 30);
        for (let i = 0; i < 3; i++) floatLabel(this.scene, tripped.x - 16 + i * 16, tripped.y - 18 - i * 5, '★', colors.gold);
        sfx.play('oops');
      }
      this.scene.tweens.killTweensOf(trip.view);
      trip.view.destroy();
      this.trip = undefined;
    }
    this.unseen = active.some((actor) => actor.clearLine(tay)) ? 0 : this.unseen + delta;
    const exit = this.vault ? undefined : this.exits.find((point) => dist(tay, point) < 36);
    const tagged = !this.vault && active.some((actor) => !actor.dazed && dist(tay, actor) < 31);
    return { result: chaseOutcome(this.elapsed, this.unseen, tagged, !!exit), exit };
  }

  destroy() {
    if (this.trip) {
      this.scene.tweens.killTweensOf(this.trip.view);
      this.trip.view.destroy();
    }
    if (this.vault) {
      this.vault.tween.stop();
      this.land();
    }
  }

  private land() {
    if (!this.vault) return;
    const { x, y } = this.vault.landing;
    this.vault = undefined;
    const body = this.tay.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;
    body.reset(x, y);
    body.enable = true;
    this.tay.setAngle(0);
    this.tay.locked = false;
  }

  private nearby() {
    return this.furniture.find((f) => {
      if (this.spent.has(f) || !['couch', 'bed', 'plant', 'table', 'basket'].includes(f.type)) return false;
      const dx = Math.max(f.x - this.tay.x, 0, this.tay.x - f.x - f.w);
      const dy = Math.max(f.y - this.tay.y, 0, this.tay.y - f.y - f.h);
      return Math.hypot(dx, dy) < 50 && (!['couch', 'bed'].includes(f.type) || !!this.landing(f));
    });
  }

  private landing(f: Furniture) {
    const { x, y } = this.tay;
    const center = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
    const across = [
      { x: f.x - 27, y: Phaser.Math.Clamp(y, f.y, f.y + f.h) },
      { x: f.x + f.w + 27, y: Phaser.Math.Clamp(y, f.y, f.y + f.h) },
      { x: Phaser.Math.Clamp(x, f.x, f.x + f.w), y: f.y - 27 },
      { x: Phaser.Math.Clamp(x, f.x, f.x + f.w), y: f.y + f.h + 27 },
    ];
    return across.filter((p) => (p.x - center.x) * (x - center.x) + (p.y - center.y) * (y - center.y) < 0
      && this.nav.isFree(...this.nav.cellOf(p))).sort((a, b) => dist(a, this.tay) - dist(b, this.tay))[0];
  }
}
