import Phaser from 'phaser';
import { colors } from './theme';
import { softLight } from './lighting';

type Corners = readonly [number, number, number, number];

/** Cached bilinear fill shared by Canvas and WebGL backdrops. */
export function gradientFill(scene: Phaser.Scene, x: number, y: number, w: number, h: number, corners: Corners, add = true) {
  const key = 'gradient-' + corners.join('-');
  if (!scene.textures.exists(key)) {
    const size = 32;
    const tex = scene.textures.createCanvas(key, size, size)!;
    const data = tex.context.createImageData(size, size);
    const channels = [16, 8, 0].map((shift) => corners.map((color) => color >>> shift & 255));
    for (let row = 0; row < size; row++) {
      const v = row / (size - 1);
      for (let col = 0; col < size; col++) {
        const u = col / (size - 1), index = (row * size + col) * 4;
        for (let channel = 0; channel < 3; channel++) {
          const [tl, tr, bl, br] = channels[channel];
          data.data[index + channel] = Phaser.Math.Linear(Phaser.Math.Linear(tl, tr, u), Phaser.Math.Linear(bl, br, u), v);
        }
        data.data[index + 3] = 255;
      }
    }
    tex.context.putImageData(data, 0, 0);
    tex.refresh();
  }
  return scene.make.image({ x, y, key }, add).setOrigin(0).setDisplaySize(w, h);
}

/** Night skyline with lit windows, stars and a moon. Deterministic per seed. */
export function drawCity(scene: Phaser.Scene, seed = 'tay-city', opts: { moon?: boolean; moonX?: number; moonY?: number } = {}) {
  const { width: W, height: H } = scene.scale;
  gradientFill(scene, 0, 0, W, H, [0x0b0f2a, 0x1b143d, 0x41204d, 0x672951]);
  const g = scene.add.graphics();
  const rnd = new Phaser.Math.RandomDataGenerator([seed]);
  for (let i = 0; i < 90; i++) g.fillStyle(0xffffff, rnd.realInRange(0.2, 0.7)).fillCircle(rnd.between(0, W), rnd.between(0, H * 0.55), rnd.realInRange(0.6, 1.8));
  if (opts.moon) {
    const x = opts.moonX ?? W - 180, y = opts.moonY ?? 130;
    scene.add.image(x, y, softLight(scene, 0xff9e72)).setDisplaySize(277, 277).setAlpha(0.25).setBlendMode(Phaser.BlendModes.ADD);
    const key = 'crescent';
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.createCanvas(key, 96, 96)!;
      const c = tex.context;
      c.fillStyle = '#fff1c6'; c.beginPath(); c.arc(48, 48, 46, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(66, 36, 43, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'source-over';
      tex.refresh();
    }
    scene.add.image(x, y, key);
  }
  // Two layers of buildings: far (lighter) and near (darker).
  for (const [base, tint, alpha] of [[0.62, 0x1a1240, 1], [0.72, 0x07061a, 1]] as const) {
    for (let x = -20; x < W; x += rnd.between(46, 96)) {
      const bw = rnd.between(40, 90), bh = rnd.between(80, 300) * (base === 0.62 ? 1.1 : 0.8);
      const top = H * base + 120 - bh;
      g.fillStyle(tint, alpha).fillRect(x, top, bw, H - top);
      g.fillStyle(base === 0.62 ? 0x6d3d6d : 0x423258, 0.43).fillRect(x, top, bw, 2).fillRect(x, top, 2, H - top);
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

/** Rooftop architecture and rain for the title illustration. */
export function titleWall(scene: Phaser.Scene) {
  const { width: W, height: H } = scene.scale;
  gradientFill(scene, 0, 0, 392, H, [0x35234a, 0x563454, 0x171429, 0x2a1d37]);
  scene.add.rectangle(33, 0, 307, H, 0x19162f).setOrigin(0);
  gradientFill(scene, 49, 0, 273, H, [0x593453, 0x321f48, 0x301c38, 0x251932]);
  const wall = scene.add.graphics();
  for (let y = 12, i = 0; y < H; y += 37, i++) {
    wall.lineStyle(1, 0x160e29, 0.42).lineBetween(48, y, 321, y);
    for (let x = 77 + i % 2 * 40; x < 320; x += 82) wall.lineBetween(x, y, x, y + 37);
  }
  wall.fillStyle(0x110e23).fillRect(345, 0, 29, H);
  wall.fillStyle(0x696085).fillRect(377, 0, 2, H);
  wall.fillStyle(0xd94891, 0.30).fillRect(323, 71, 25, 516);
  scene.add.image(337, 325, softLight(scene, 0xf752ab)).setDisplaySize(156, 650).setAlpha(0.46).setBlendMode(Phaser.BlendModes.ADD);
  scene.add.rectangle(346, 327, 3, 525, 0xffb8d9).setStrokeStyle(2, 0xdf488d, 0.71);
  for (let i = 0; i < 27; i++) {
    const rain = scene.add.rectangle(398 + (i * 57) % (W - 410), i * 337 % H, 1, 7 + i % 9, i % 4 ? 0xc4a8e4 : 0xffc58b, 0.33)
      .setAngle(-16);
    scene.tweens.add({ targets: rain, x: rain.x + 75, y: rain.y + 325, alpha: 0, duration: 820 + i % 5 * 143, repeat: -1, delay: i * 42 });
  }
  const base = gradientFill(scene, 0, H - 125, W, 125, [0x302140, 0x2b1739, 0x171227, 0x170f22], false);
  const ledge = scene.make.graphics({}, false);
  ledge.fillStyle(0x634162).fillRect(0, H - 127, W, 8);
  ledge.fillStyle(0xde789c, 0.7).fillRect(0, H - 127, W, 2);
  ledge.lineStyle(1, 0x62435c, 0.4).lineBetween(0, H - 108, W, H - 108);
  return [base, ledge];
}
