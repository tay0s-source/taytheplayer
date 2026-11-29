import Phaser from 'phaser';
import type { PillowTalk } from '../data/types';
import type { Tay } from '../entities/Tay';
import { animateCharacter, firstFrame } from '../ui/characterArt';
import { icon } from '../ui/icons';
import { softLight } from '../ui/lighting';
import type { RoomCamera } from '../ui/RoomCamera';
import { colors, fonts } from '../ui/theme';
import { sfx } from './audio';
import { dist, type Rect, type Vec } from './detection';
import type { NavGrid } from './pathfinding';
import { BED_CREAK_RADIUS, canCuddle, cuddleTiming } from './romance';

interface Beats {
  talk(): void;
  kiss(at: Vec): void;
  creak(at: Vec, radius: number): void;
  complete(): void;
}

export class CuddleActivity {
  private used = false;
  private phase: 'idle' | 'approach' | 'talk' | 'kiss' = 'idle';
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

  constructor(scene: Phaser.Scene, camera: RoomCamera, private nav: NavGrid, private bed: Rect, private access: Vec,
    private tay: Tay, private woman: Phaser.GameObjects.Sprite, readonly data: PillowTalk, private beats: Beats) {
    this.womanHome = { x: woman.x, y: woman.y };
    this.center = { x: bed.x + bed.w / 2, y: bed.y + bed.h / 2 };
    this.glow = scene.add.image(this.center.x, this.center.y, softLight(scene, 0xff7ab9))
      .setDisplaySize(bed.w * 1.3, bed.h * 1.22).setDepth(5.2).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.hearts = Array.from({ length: 4 }, (_, i) => icon(scene, 'heart', 0, 0, i % 2 ? 0xffa5cb : colors.magenta, 14 + i * 2)
      .setDepth(24).setVisible(false));
    this.cutaway = camera.ui(() => {
      const { width, height } = scene.scale;
      const black = scene.add.rectangle(0, 0, width, height, 0x000000);
      const heart = icon(scene, 'heart', 0, -49, 0xffa5cb, 29);
      const line = scene.add.text(0, 0, data.cutaway, {
        fontFamily: fonts.family, fontSize: '29px', color: '#ffe8f3', align: 'center', wordWrap: { width: width * 0.66 },
      }).setOrigin(0.5);
      return scene.add.container(width / 2, height / 2, [black, heart, line]).setDepth(50).setVisible(false);
    });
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
    this.tayPath = [...tayPath, { x: this.center.x + 1, y: this.center.y - 13 }];
    this.womanPath = [...womanPath, { x: this.center.x - 3, y: this.center.y + 17 }];
    this.tay.locked = true;
    this.tay.moving = false;
    this.tay.setVelocity(0, 0).setScale(1);
    this.tay.body!.enable = false;
    (this.woman.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    return true;
  }

  kiss() {
    if (this.phase !== 'talk') return;
    this.phase = 'kiss';
    this.kissMs = 0;
    sfx.play('kiss');
    this.beats.kiss(this.center);
  }

  end() {
    if (!this.active) return;
    this.phase = 'idle';
    this.tay.cuddling = false;
    this.tay.locked = false;
    this.tay.setAngle(0);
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
  }

  update(delta: number) {
    if (this.phase === 'idle') return;
    if (this.phase === 'approach') {
      this.walk(this.tay, this.tayPath, 255 * delta / 1000);
      this.walk(this.woman, this.womanPath, 390 * delta / 1000);
      this.tay.cuddling = !this.tayPath.length;
      if (this.tayPath.length || this.womanPath.length) return;
      this.phase = 'talk';
      this.tay.anims.stop();
      this.woman.anims.stop();
      this.tay.setFrame(firstFrame).setFlipX(false).setAngle(-90);
      this.woman.setFrame('front-blush').setFlipX(false).setAngle(-90);
      this.beats.talk();
    }

    this.bedMs += delta;
    if (this.phase === 'kiss') this.kissMs += delta;
    const timing = cuddleTiming(this.bedMs, this.phase === 'kiss' ? this.kissMs : null);
    if (timing.creaks > this.creaks) {
      this.creaks = timing.creaks;
      sfx.play('creak');
      this.beats.creak(this.center, BED_CREAK_RADIUS);
    }
    this.glow.setVisible(true).setAlpha(0.35 + Math.sin(this.bedMs / 520) * 0.09);
    this.hearts.forEach((heart, i) => {
      const lift = (this.bedMs / 2000 + i / this.hearts.length) % 1;
      heart.setPosition(this.center.x - 33 + i * 22 + Math.sin(lift * Math.PI * 2) * 7, this.center.y - 26 - lift * 48)
        .setAlpha(Math.sin(lift * Math.PI) * 0.95).setVisible(true);
    });
    this.cutaway.setVisible(timing.cutawayAlpha > 0).setAlpha(timing.cutawayAlpha);
    if (timing.finished) {
      this.beats.complete();
      this.end();
    }
  }

  private walk(sprite: Phaser.GameObjects.Sprite, path: Vec[], distance: number) {
    while (path.length) {
      const target = path[0];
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
