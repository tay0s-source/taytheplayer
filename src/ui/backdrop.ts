import Phaser from 'phaser';
import { colors } from './theme';

/** Night skyline with lit windows, stars and a moon. Deterministic per seed. */
export function drawCity(scene: Phaser.Scene, seed = 'tay-city', opts: { moon?: boolean } = {}) {
  const { width: W, height: H } = scene.scale;
  const g = scene.add.graphics();
  g.fillGradientStyle(colors.navy, colors.navy, colors.deepPurple, colors.deepPurple, 1).fillRect(0, 0, W, H);
  const rnd = new Phaser.Math.RandomDataGenerator([seed]);
  for (let i = 0; i < 90; i++) g.fillStyle(0xffffff, rnd.realInRange(0.2, 0.7)).fillCircle(rnd.between(0, W), rnd.between(0, H * 0.55), rnd.realInRange(0.6, 1.8));
  if (opts.moon) {
    scene.add.circle(W - 180, 130, 90, 0xfff2c0, 0.06).setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(0xfff2c0, 0.95).fillCircle(W - 180, 130, 46).fillStyle(colors.navy, 1).fillCircle(W - 162, 118, 42);
  }
  // Two layers of buildings: far (lighter) and near (darker).
  for (const [base, tint, alpha] of [[0.62, 0x1a1240, 1], [0.72, 0x07061a, 1]] as const) {
    for (let x = -20; x < W; x += rnd.between(46, 96)) {
      const bw = rnd.between(40, 90), bh = rnd.between(80, 300) * (base === 0.62 ? 1.1 : 0.8);
      const top = H * base + 120 - bh;
      g.fillStyle(tint, alpha).fillRect(x, top, bw, H - top);
      if (rnd.frac() < 0.2) g.fillStyle(colors.red, 0.8).fillCircle(x + bw / 2, top - 6, 3); // antenna light
      for (let wy = top + 10; wy < H - 8; wy += 16) {
        for (let wx = x + 6; wx < x + bw - 6; wx += 12) {
          if (rnd.frac() < 0.22) g.fillStyle(rnd.pick([colors.gold, colors.magenta, colors.purple, 0xfff2c0]), rnd.realInRange(0.3, 0.7)).fillRect(wx, wy, 5, 7);
        }
      }
    }
  }
  return g;
}

/** Soft dark edges over the whole screen. */
export function vignette(scene: Phaser.Scene, depth = 29, strength = 0.6) {
  const { width: W, height: H } = scene.scale;
  const key = `vignette-${W}x${H}-${strength}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, W, H)!;
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(2,2,12,${strength})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    tex.refresh();
  }
  return scene.add.image(W / 2, H / 2, key).setDepth(depth).setScrollFactor(0);
}

/** Floating hearts/sparkles drifting up. */
export function driftHearts(scene: Phaser.Scene, every = 500) {
  const { width: W, height: H } = scene.scale;
  return scene.time.addEvent({
    delay: every, loop: true, callback: () => {
      const h = scene.add.text(Phaser.Math.Between(40, W - 40), H + 20, Phaser.Utils.Array.GetRandom(['♥', '✦', '♥']), {
        fontSize: `${Phaser.Math.Between(12, 26)}px`,
        color: Phaser.Utils.Array.GetRandom(['#ff3fa4', '#ffc94a', '#7b2cff']),
      }).setAlpha(0.7);
      scene.tweens.add({ targets: h, y: -30, x: h.x + Phaser.Math.Between(-80, 80), alpha: 0, duration: Phaser.Math.Between(6000, 9000), onComplete: () => h.destroy() });
    },
  });
}
