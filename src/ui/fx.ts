import Phaser from 'phaser';
import type { Level, Vec } from '../systems/detection';
import { shakeEnabled } from '../systems/settings';
import { sfx } from '../systems/audio';
import { colors, fonts, hex } from './theme';
import { softLight } from './lighting';
import { lowGraphics } from '../systems/graphics';

export function floatLabel(scene: Phaser.Scene, x: number, y: number, text: string, color: number) {
  const label = scene.add.text(x, y, text, {
    fontFamily: fonts.family, fontSize: '21px', fontStyle: 'bold', color: hex(color), stroke: '#25142e', strokeThickness: 4,
  }).setOrigin(0.5).setDepth(25);
  scene.tweens.add({ targets: label, y: y - 42, alpha: 0, duration: 1000, onComplete: () => label.destroy() });
}

export function alertBurst(scene: Phaser.Scene) {
  const burst = scene.add.star(0, 0, 11, 17, 24, colors.yellow).setStrokeStyle(2, 0x36203f);
  const symbol = scene.add.text(0, -2, '', {
    fontFamily: fonts.display, fontSize: '25px', color: '#28132d',
  }).setOrigin(0.5);
  const group = scene.add.container(0, 0, [burst, symbol]).setDepth(20).setVisible(false);
  return { group, symbol, burst };
}

export function sparkle(scene: Phaser.Scene, x: number, y: number, tint: number = colors.gold, size = 8) {
  const glint = scene.add.star(x, y, 4, size * 0.24, size, tint).setDepth(23);
  scene.tweens.add({ targets: glint, y: y - 18, scale: 0.15, angle: 50, alpha: 0, duration: 480, onComplete: () => glint.destroy() });
}

export class RoomFx {
  private reduced = lowGraphics();
  downgrade() { this.reduced = true; }
  private readonly edges: Record<'alert' | 'suspicious', Phaser.GameObjects.Image>;
  private nextHeartbeat = 0;
  private foot = 1;
  private zoom?: Phaser.Tweens.Tween;
  zoomScale = 1;

  constructor(private scene: Phaser.Scene) {
    this.edges = { suspicious: this.vignette(colors.gold), alert: this.vignette(colors.red) };
  }

  private vignette(color: number) {
    const key = 'danger-edge-' + color;
    if (!this.scene.textures.exists(key)) {
      const tex = this.scene.textures.createCanvas(key, 320, 180)!;
      const ctx = tex.context;
      ctx.scale(1, 0.64);
      const ring = ctx.createRadialGradient(160, 140.625, 112, 160, 140.625, 200);
      ring.addColorStop(0, hex(color) + '00');
      ring.addColorStop(0.66, hex(color) + '29');
      ring.addColorStop(1, hex(color) + 'ae');
      ctx.fillStyle = ring;
      ctx.fillRect(0, 0, 320, 282);
      tex.refresh();
    }
    const { width, height } = this.scene.scale;
    return this.scene.add.image(width / 2, height / 2, key).setDisplaySize(width * 1.08, height * 1.08)
      .setDepth(29).setScrollFactor(0).setAlpha(0);
  }

  noise(p: Vec, radius: number) {
    if (radius <= 0) return;
    const color = radius >= 240 ? 0xff624b : radius >= 110 ? 0xffb16d : 0xfff0ed;
    const ring = this.scene.add.circle(p.x, p.y, radius).setStrokeStyle(2, color, 0.68)
      .setScale(Math.min(0.22, 12 / radius)).setAlpha(radius < 75 ? 0.48 : 0.8).setDepth(6.2);
    this.scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 620, ease: 'Quad.Out', onComplete: () => ring.destroy() });
  }

  footsteps(p: Vec, facing: number, mode: string, cologne: boolean) {
    const x = p.x - Math.cos(facing) * 12, y = p.y - Math.sin(facing) * 12;
    if (mode === 'run') {
      for (let i = 0; i < (this.reduced ? 1 : 3); i++) {
        const dust = this.scene.add.image(x + Phaser.Math.Between(-9, 9), y + Phaser.Math.Between(-6, 7), softLight(this.scene, 0xffd6c0))
          .setDisplaySize(13, 10).setAlpha(0.55).setDepth(6.5);
        this.scene.tweens.add({ targets: dust, x: dust.x - Math.cos(facing) * 14, y: dust.y - Math.sin(facing) * 14,
          scale: 0.21, alpha: 0, duration: 390, onComplete: () => dust.destroy() });
      }
    }
    if (mode === 'sneak') {
      this.foot *= -1;
      const mark = this.scene.add.ellipse(x + Math.sin(facing) * this.foot * 5, y - Math.cos(facing) * this.foot * 5, 8, 4, 0xd4e5ff, 0.43)
        .setRotation(facing).setDepth(6.4);
      this.scene.tweens.add({ targets: mark, alpha: 0, duration: 520, onComplete: () => mark.destroy() });
    }
    if (cologne) sparkle(this.scene, x, y, colors.gold, 5);
  }

  mood(level: Level, time: number) {
    this.edges.suspicious.setAlpha(level === 'suspicious' ? 0.55 + Math.sin(time / 115) * 0.26 : 0);
    this.edges.alert.setAlpha(level === 'alert' ? 0.64 + Math.cos(time / 82) * 0.31 : 0);
    if (level === 'alert' && time >= this.nextHeartbeat) {
      sfx.play('heartbeat');
      this.nextHeartbeat = time + 820;
    }
  }

  punch(scale: number, duration: number) {
    if (!shakeEnabled()) return;
    this.zoom?.stop();
    const from = this.zoomScale;
    this.zoom = this.scene.tweens.addCounter({
      from: 0, to: 1, duration: duration * 3, ease: 'Linear',
      onUpdate: (tween) => {
        const progress = tween.getValue() ?? 0;
        const value = progress < 1 / 3
          ? Phaser.Math.Linear(from, scale, Phaser.Math.Easing.Quadratic.Out(progress * 3))
          : Phaser.Math.Linear(scale, 1, Phaser.Math.Easing.Sine.Out((progress - 1 / 3) * 1.5));
        this.zoomScale = value;
      },
      onComplete: () => { this.zoomScale = 1; },
    });
  }

  charm(p: Vec, amount: number) {
    floatLabel(this.scene, p.x + 35, p.y - 23, '+' + Math.round(amount) + ' ♥', colors.gold);
    this.heartBurst(p, Math.min(8, Math.ceil(amount / 3)));
    if (amount >= 12) {
      const count = this.reduced ? 4 : 10;
      for (let i = 0; i < count; i++) {
        const a = i * Math.PI * 2 / count;
        sparkle(this.scene, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 24, i % 2 ? colors.gold : colors.magenta, 5);
      }
      this.punch(1.02, 95);
    }
  }

  heartBurst(p: Vec, count: number) {
    if (this.reduced) count = Math.ceil(count / 2);
    for (let i = 0; i < count; i++) {
      const heart = this.scene.add.text(p.x, p.y - 10, '♥', {
        fontFamily: fonts.family, fontSize: (18 + i % 4 * 5) + 'px', color: hex(i % 2 ? colors.magenta : 0xffa5cb),
      }).setOrigin(0.5).setDepth(24);
      this.scene.tweens.add({ targets: heart, x: p.x + (i % 2 ? 1 : -1) * (16 + i * 7),
        y: p.y - 50 - i * 4, alpha: 0, scale: 1.35, delay: i * 36, duration: 880, onComplete: () => heart.destroy() });
    }
  }

  full(p: Vec) {
    for (let i = 0; i < (this.reduced ? 12 : 36); i++) {
      const tint = [colors.gold, colors.magenta, 0x83efde, 0xc6a1ff][i % 4];
      const bit = this.scene.add.rectangle(p.x, p.y - 30, 5, 10, tint).setDepth(24).setAngle(i * 37);
      this.scene.tweens.add({ targets: bit, x: p.x + Phaser.Math.Between(-165, 165), y: p.y + Phaser.Math.Between(-95, 115),
        angle: bit.angle + 240, alpha: 0, duration: 850 + i * 18, ease: 'Cubic.Out', onComplete: () => bit.destroy() });
    }
  }

  exit(p: Vec) {
    const beam = this.scene.add.image(p.x, p.y - 24, softLight(this.scene, 0xffc94a)).setDisplaySize(50, 115)
      .setDepth(6).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({ targets: beam, alpha: 0.72, scaleY: 0.95, yoyo: true, repeat: -1, duration: 680 });
  }
}
