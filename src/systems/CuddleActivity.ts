import Phaser from 'phaser';
import type { PillowTalk } from '../data/types';
import type { Tay } from '../entities/Tay';
import { animateCharacter, firstFrame } from '../ui/characterArt';
import { icon } from '../ui/icons';
import { softLight } from '../ui/lighting';
import type { RoomCamera } from '../ui/RoomCamera';
import { colors } from '../ui/theme';
import { sfx } from './audio';
import { dist, type Rect, type Vec } from './detection';
import type { NavGrid } from './pathfinding';
import { BED_CREAK_RADIUS, canCuddle, cuddleTiming } from './romance';
import { cutawayCard } from '../ui/cutawayCard';
import { CuddlePose } from '../ui/CuddlePose';
import { settings } from './settings';

interface Beats {
  talk(): void;
  kiss(at: Vec): void;
  creak(at: Vec, radius: number): void;
  complete(): void;
  cutaway(): void;
  followDoor(actor: Vec, next: Vec): void;
  light(on: boolean): void;
}

export class CuddleActivity {
  private used = false;
  private phase: 'idle' | 'approach' | 'climb' | 'talk' | 'kiss' = 'idle';
  private tayPath: Vec[] = [];
  private womanPath: Vec[] = [];
  private readonly womanHome: Vec;
  private readonly center: Vec;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly hearts: Phaser.GameObjects.Image[];
  private readonly cutaway: Phaser.GameObjects.Container;
  private bedMs = 0;
  private kissMs = 0;
  private creaks = 0;
  private shown = false;
  private lightsOut = false;
  private readonly animation: CuddlePose;
  private readonly blackout: Phaser.GameObjects.Rectangle;
  private secondKiss = false;
  private climbMs = 0;
  private giggled = false;

  constructor(private scene: Phaser.Scene, camera: RoomCamera, private nav: NavGrid, private bed: Rect, private access: Vec,
    private tay: Tay, private woman: Phaser.GameObjects.Sprite, readonly data: PillowTalk, private beats: Beats) {
    this.womanHome = { x: woman.x, y: woman.y };
    this.center = { x: bed.x + bed.w / 2, y: bed.y + bed.h / 2 };
    this.glow = scene.add.image(this.center.x, this.center.y, softLight(scene, 0xff7ab9))
      .setDisplaySize(bed.w * 1.3, bed.h * 1.22).setDepth(5.2).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.hearts = Array.from({ length: 4 }, (_, i) => icon(scene, 'heart', 0, 0, i % 2 ? 0xffa5cb : colors.magenta, 14 + i * 2)
      .setDepth(24).setVisible(false));
    this.animation = new CuddlePose(scene, bed, this.center, tay, woman);
    this.blackout = camera.ui(() => scene.add.rectangle(scene.scale.width / 2, scene.scale.height / 2,
      scene.scale.width, scene.scale.height, 0x050410).setDepth(43).setVisible(false));
    this.cutaway = camera.ui(() => cutawayCard(scene, data.cutaway).setVisible(false));
  }

  get active() { return this.phase !== 'idle'; }

  canInvite(charm: number, chase: boolean) {
    const x = Phaser.Math.Clamp(this.tay.x, this.bed.x, this.bed.x + this.bed.w);
    const y = Phaser.Math.Clamp(this.tay.y, this.bed.y, this.bed.y + this.bed.h);
    return !this.active && Math.hypot(this.tay.x - x, this.tay.y - y) < 52
      && canCuddle({ charm, used: this.used, chase, reach: false });
  }

  start() {
    const cell = this.nav.cellOf(this.access);
    const entrance = this.nav.nearestFree(...cell);
    if (!entrance) return false;
    if (!this.nav.isFree(...cell)) this.access = this.nav.center(...entrance);
    const tayPath = this.nav.findPath(this.tay, this.access);
    const womanPath = this.nav.findPath(this.woman, this.access);
    if (!tayPath || !womanPath) return false;
    this.used = true;
    this.phase = 'approach';
    this.tayPath = tayPath;
    this.womanPath = womanPath;
    this.tay.locked = true;
    this.tay.moving = false;
    this.tay.setVelocity(0, 0).setScale(1);
    this.tay.body!.enable = false;
    (this.woman.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    return true;
  }

  choose(pose: 'spoon' | 'face') { this.animation.choose(pose, this.bedMs); }

  kiss(lightsOut = false) {
    if (this.phase !== 'talk') return;
    this.phase = 'kiss';
    this.kissMs = 0;
    this.lightsOut = lightsOut;
  }

  end(scramble = false) {
    if (!this.active) return;
    this.phase = 'idle';
    this.tay.cuddling = false;
    this.tay.locked = false;
    this.tay.setAngle(0);
    const landingFrom = { x: this.tay.x, y: this.tay.y };
    this.animation.clear();
    const body = this.tay.body as Phaser.Physics.Arcade.Body;
    const exit = this.nav.isFree(...this.nav.cellOf(this.tay)) ? this.tay : this.access;
    body.reset(exit.x, exit.y);
    body.enable = true;
    this.woman.setPosition(this.womanHome.x, this.womanHome.y).setAngle(0);
    animateCharacter(this.woman, 'idle');
    const womanBody = this.woman.body as Phaser.Physics.Arcade.StaticBody;
    womanBody.updateFromGameObject().enable = true;
    this.glow.setVisible(false);
    this.hearts.forEach((heart) => heart.setVisible(false));
    this.cutaway.setVisible(false);
    this.blackout.setVisible(false);
    if (scramble) {
      this.beats.creak(exit, BED_CREAK_RADIUS);
      if (!settings.reducedMotion) {
        const jump = this.scene.add.sprite(landingFrom.x, landingFrom.y, this.tay.texture.key, firstFrame).setDepth(9).setAngle(-22);
        this.tay.setAlpha(0);
        this.scene.tweens.add({
          targets: jump, x: exit.x, y: exit.y, angle: 0, duration: 270, ease: 'Back.Out',
          onComplete: () => { jump.destroy(); this.tay.setAlpha(1); },
        });
      }
    }
  }

  update(delta: number) {
    if (this.phase === 'idle') return;
    if (this.phase === 'approach') {
      this.walk(this.tay, this.tayPath, 255 * delta / 1000);
      this.walk(this.woman, this.womanPath, 390 * delta / 1000);
      if (this.tayPath.length || this.womanPath.length) return;
      this.phase = 'climb';
    }
    if (this.phase === 'climb') {
      this.climbMs += delta;
      this.tay.cuddling = true;
      const p = Math.min(1, this.climbMs / (settings.reducedMotion ? 150 : 430));
      const arc = settings.reducedMotion ? 0 : 15 * Math.sin(p * Math.PI);
      this.tay.setPosition(Phaser.Math.Linear(this.access.x, this.center.x - 16, p),
        Phaser.Math.Linear(this.access.y, this.center.y - 22, p) - arc).setAngle(12 * p);
      this.woman.setPosition(Phaser.Math.Linear(this.access.x + 10, this.center.x + 11, p),
        Phaser.Math.Linear(this.access.y, this.center.y - 8, p) - arc).setAngle(12 * p);
      if (p < 1) return;
      this.phase = 'talk';
      this.tay.anims.stop();
      this.woman.anims.stop();
      this.tay.setFrame(firstFrame).setFlipX(false).setAngle(-90);
      this.woman.setFrame('front-blush').setFlipX(false).setAngle(-90);
      this.beats.talk();
    }

    this.bedMs += delta;
    if (this.phase === 'kiss') {
      const previous = this.kissMs;
      this.kissMs += delta;
      if (previous < 220 && this.kissMs >= 220) {
        sfx.play('kiss');
        this.beats.kiss({ x: this.woman.x - 8, y: this.woman.y - 8 });
      }
    }
    const timing = cuddleTiming(this.bedMs, this.phase === 'kiss' ? this.kissMs : null);
    if (timing.creaks > this.creaks) {
      this.creaks = timing.creaks;
      sfx.play('creak');
      this.beats.creak(this.center, BED_CREAK_RADIUS);
    }
    this.animation.frame(this.bedMs, this.phase === 'kiss' ? this.kissMs : null, settings.reducedMotion,
      this.lightsOut && this.kissMs > 270 && this.kissMs < 810, this.lightsOut && timing.finished);
    this.glow.setVisible(!this.shown || !this.lightsOut).setAlpha(0.35 + Math.sin(this.bedMs / 520) * 0.09);
    this.hearts.forEach((heart, i) => {
      const lift = (this.bedMs / 2000 + i / this.hearts.length) % 1;
      heart.setPosition(this.center.x - 33 + i * 22 + Math.sin(lift * Math.PI * 2) * 7, this.center.y - 26 - lift * 48)
        .setAlpha(Math.sin(lift * Math.PI) * 0.95).setVisible(this.phase === 'kiss' && this.kissMs < 1220);
    });
    if (this.phase === 'kiss' && !this.secondKiss && this.kissMs >= 920 && !this.lightsOut) {
      this.secondKiss = true;
      sfx.play('kiss');
      this.beats.kiss({ x: this.woman.x, y: this.woman.y - 15 });
    }
    this.blackout.setVisible(this.lightsOut && timing.cutawayAlpha > 0).setAlpha(timing.cutawayAlpha);
    const cardAlpha = Math.max(0, Math.min(1, (this.kissMs - 800) / 200, (1960 - this.kissMs) / 250));
    this.cutaway.setVisible(this.lightsOut && cardAlpha > 0).setAlpha(cardAlpha);
    if (timing.cutawayAlpha > 0 && !this.shown) {
      this.shown = true;
      if (this.lightsOut) {
        this.beats.light(false);
        this.beats.cutaway();
      }
    }
    if (timing.finished) {
      if (this.lightsOut && !this.giggled) { sfx.bark('giggle'); this.giggled = true; }
      if (this.lightsOut && this.kissMs < 3000) return;
      this.beats.complete();
      this.end();
    }
  }

  private walk(sprite: Phaser.GameObjects.Sprite, path: Vec[], distance: number) {
    while (path.length) {
      const target = path[0];
      this.beats.followDoor(sprite, target);
      const step = dist(sprite, target);
      if (step <= distance) {
        sprite.setPosition(target.x, target.y);
        path.shift();
        distance -= step;
      } else {
        const angle = Math.atan2(target.y - sprite.y, target.x - sprite.x);
        sprite.setPosition(sprite.x + Math.cos(angle) * distance, sprite.y + Math.sin(angle) * distance);
        animateCharacter(sprite, 'walk', angle);
        return;
      }
    }
    animateCharacter(sprite, 'idle');
  }
}
