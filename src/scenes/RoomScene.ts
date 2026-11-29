import Phaser from 'phaser';
import stages from '../data/stages.json';
import type { StageData } from '../data/types';
import { buildRoom, setLamp, LampLight } from '../systems/RoomBuilder';
import { NavGrid } from '../systems/pathfinding';
import { NOISE_RADIUS } from '../systems/movement';
import { dist } from '../systems/detection';
import { Tay } from '../entities/Tay';
import { Husband } from '../entities/Husband';
import { HidingSpot, stars } from '../entities/HidingSpot';
import { Hud } from '../ui/Hud';
import { colors } from '../ui/theme';

const REACH = 55;

export class RoomScene extends Phaser.Scene {
  tay!: Tay;
  husband!: Husband;
  spots: HidingSpot[] = [];
  private lamps: LampLight[] = [];
  private stage!: StageData;
  private hud!: Hud;
  private inSpot: HidingSpot | null = null;
  private lastStep = 0;
  private lastBump = 0;
  private over = false;
  private prevLevel = 'calm';

  constructor() { super('Room'); }

  create(data: { stageId?: string }) {
    const list = stages as unknown as StageData[];
    this.stage = list.find((s) => s.id === (data?.stageId ?? 'stage1')) ?? list[0];
    const room = this.stage.room;
    this.over = false;
    this.inSpot = null;
    this.prevLevel = 'calm';

    this.physics.world.setBounds(0, 0, room.width, room.height);
    const built = buildRoom(this, room);
    this.lamps = built.lamps;
    this.spots = room.hidingSpots.map((s) => new HidingSpot(this, s));

    this.tay = new Tay(this, room.spawn.x, room.spawn.y).setDepth(7);
    this.physics.add.collider(this.tay, built.solids, () => {
      if (this.tay.mode === 'run' && this.time.now - this.lastBump > 600) {
        this.lastBump = this.time.now;
        this.husband.hearNoise(this.tay, 220); // bumped furniture
        this.cameras.main.shake(80, 0.002);
      }
    });

    const nav = new NavGrid(room.width, room.height, 20, built.solidRects, 20);
    this.husband = new Husband(this, this.stage.husband, {
      nav, blockers: built.blockers, lights: this.lamps, spots: this.spots, tay: this.tay,
      onCaught: (why) => this.caught(why),
      onArrive: () => {
        this.hud.flash(`${this.stage.husband.name} is home!`, colors.red);
        this.cameras.main.shake(200, 0.004);
      },
    });
    this.physics.add.collider(this.husband, built.solids);

    this.hud = new Hud(this);
    this.add.text(room.width - 40, room.height - 22,
      'Move: WASD   Run: Shift   Sneak: C/Ctrl   Hide/Lamp: E   Esc: title', {
        fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', color: '#c9b8ff',
      }).setOrigin(1, 0.5).setDepth(30);
    this.hud.flash(`${this.stage.husband.name} gets home in ${this.stage.husband.arriveAfter}s`, colors.gold, 2200);

    const kb = this.input.keyboard!;
    kb.on('keydown-E', () => this.interact());
    kb.on('keydown-ESC', () => this.scene.start('Title'));
    this.input.gamepad?.on('down', (_p: unknown, btn: Phaser.Input.Gamepad.Button) => {
      if (btn.index === 0) this.interact();
    });
  }

  private nearest<T extends { x: number; y: number }>(items: T[]): T | null {
    let best: T | null = null, bd = REACH;
    for (const it of items) { const d = dist(this.tay, it); if (d < bd) { bd = d; best = it; } }
    return best;
  }

  private interact() {
    if (this.over || this.tay.locked) return;
    if (this.inSpot) return this.exitSpot();
    const spot = this.nearest(this.spots.map((s) => ({ x: s.data.x, y: s.data.y, s })));
    if (spot) return this.enterSpot(spot.s);
    const lamp = this.nearest(this.lamps);
    if (lamp) {
      setLamp(lamp, !lamp.on);
      this.husband.hearNoise(lamp, 90); // the click
    }
  }

  private enterSpot(spot: HidingSpot) {
    this.tay.locked = true;
    this.tay.setPosition(spot.data.x, spot.data.y);
    this.tweens.add({ targets: this.tay, alpha: 0.2, duration: spot.data.enterMs });
    this.time.delayedCall(spot.data.enterMs, () => {
      if (this.over) return;
      const seen = this.husband.canSee(this.tay);
      this.tay.locked = false;
      this.tay.hidden = true;
      this.tay.setVisible(false);
      (this.tay.body as Phaser.Physics.Arcade.Body).enable = false;
      spot.occupied = true;
      spot.uses++;
      spot.marker.setFillStyle(colors.magenta, 0.6);
      this.inSpot = spot;
      if (seen) this.husband.noticeHiding(spot);
    });
  }

  private exitSpot() {
    const spot = this.inSpot!;
    this.tay.locked = true;
    this.time.delayedCall(spot.data.exitMs, () => {
      if (this.over) return;
      spot.occupied = false;
      spot.marker.setFillStyle(colors.magenta, 0.15);
      this.inSpot = null;
      this.tay.hidden = false;
      this.tay.locked = false;
      this.tay.setVisible(true).setAlpha(1);
      (this.tay.body as Phaser.Physics.Arcade.Body).enable = true;
    });
  }

  private caught(why: 'spotted' | 'found') {
    if (this.over) return;
    this.over = true;
    this.tay.locked = true;
    this.physics.pause();
    this.cameras.main.shake(400, 0.01);
    this.hud.flash(why === 'found' ? 'FOUND YOU!' : 'CAUGHT!', colors.red, 2000);
    // Milestone 5 replaces this with the Escape sequence.
    this.time.delayedCall(2200, () => this.scene.restart({ stageId: this.stage.id }));
  }

  update(time: number, delta: number) {
    if (this.over) return;
    this.tay.update();
    this.husband.update(time, delta);

    // Footstep noise and creaky floor.
    if (this.tay.moving && time - this.lastStep > 300) {
      this.lastStep = time;
      const r = NOISE_RADIUS[this.tay.mode] * (1 - (this.tay.stealthStat - 5) * 0.08);
      const creak = this.stage.room.creaky.some((c) =>
        this.tay.x > c.x && this.tay.x < c.x + c.w && this.tay.y > c.y && this.tay.y < c.y + c.h);
      this.husband.hearNoise(this.tay, creak ? Math.max(r, this.tay.mode === 'sneak' ? 130 : 280) : r);
    }

    // Close-call juice when the level rises.
    if (this.husband.level !== this.prevLevel) {
      if (this.husband.level === 'alert') {
        this.cameras.main.shake(150, 0.004);
        this.time.timeScale = 0.5; this.physics.world.timeScale = 2;
        this.time.delayedCall(200, () => { this.time.timeScale = 1; this.physics.world.timeScale = 1; });
      }
      this.prevLevel = this.husband.level;
    }

    this.hud.setDetection(this.husband.meter, this.husband.level);
    if (this.inSpot) {
      this.hud.setPrompt(`Hiding: ${this.inSpot.data.label}  ${stars(this.inSpot.data.security)}   E: leave`);
    } else {
      const s = this.nearest(this.spots.map((sp) => ({ x: sp.data.x, y: sp.data.y, sp })));
      const lamp = s ? null : this.nearest(this.lamps);
      this.hud.setPrompt(
        s ? `E: Hide - ${s.sp.data.label}  ${stars(s.sp.data.security)}${s.sp.overused ? '  (he may check here)' : ''}`
          : lamp ? `E: Turn lamp ${lamp.on ? 'off' : 'on'}` : '');
    }
    const state = this.husband.state === 'away' ? 'not home yet' : this.husband.state;
    this.hud.setStatus(`Tay: ${this.tay.hidden ? 'HIDDEN' : this.tay.moving ? this.tay.mode.toUpperCase() : 'IDLE'}   |   ${this.stage.husband.name}: ${state}`);
  }
}
