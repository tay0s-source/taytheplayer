import Phaser from 'phaser';
import type { WomanData } from '../data/types';
import { getOutfit } from '../systems/outfits';
import { darkenSkin, defaultLook, hairColors, lookKey, skinTones, type TayLook } from '../systems/look';
import { drawTayHair } from './tayHair';
import { retainTayTexture } from './tayTextures';

export type Gait = 'idle' | 'walk' | 'run' | 'sneak';
type Facing = 'front' | 'side' | 'back';
type Character = { look: string; jacket: string; accent: string; skin: string; hair: string; accessory?: string; tayLook?: TayLook };

export const women = {
  salsa: ['#b86b4f', '#592135'], kitchen: ['#77462f', '#272029'], nurse: ['#8d5037', '#171624'],
  gamer: ['#e2a98d', '#502769'], pearls: ['#976147', '#2e1927'],
  ponytail: ['#ac684d', '#24141f'], bun: ['#e0a580', '#433028'], braids: ['#935139', '#25151c'],
  beret: ['#d09570', '#4b232a'], updo: ['#784631', '#221828'], glasses: ['#a16449', '#281825'],
  headphones: ['#bf7858', '#dd4c9a'], curls: ['#a26342', '#291622'],
} as const;
export type WomanLook = keyof typeof women;

const husbands = {
  dance: ['#783047', '#ffd07c', '#b6704d'], chef: ['#d8c6b9', '#854d4c', '#af7957'],
  firefighter: ['#514132', '#ffcf55', '#b87750'], streamer: ['#412565', '#51d7cd', '#b87760'],
  senator: ['#304568', '#de5367', '#be8365'], bodyguard: ['#222532', '#d6d9e2', '#75492f'],
  tank: ['#adb0c4', '#9d4f70', '#a66c4d'], gym: ['#405b9d', '#ffc94a', '#b67d56'],
  hoodie: ['#466768', '#86d0a6', '#89543a'], detective: ['#996846', '#efc892', '#cd9369'],
  security: ['#354775', '#ffcf67', '#794732'], robe: ['#663c75', '#eea1a1', '#a96e51'],
  leather: ['#332c47', '#e84c76', '#b8795c'], varsity: ['#a83257', '#fbe0aa', '#935c43'],
} as const;
export type HusbandLook = keyof typeof husbands;

export function husbandPalette(look: HusbandLook = 'tank') {
  const [outfit, accent, skin] = husbands[look];
  return { outfit, accent, skin, hair: '#261821' };
}

const motions: Record<Gait, { steps: number[]; rate: number }> = {
  idle: { steps: [0, 0], rate: 2 }, walk: { steps: [-4, 0, 4, 0], rate: 9 },
  run: { steps: [-7, 1, 7, -1], rate: 13 }, sneak: { steps: [-3, 0, 3, 0], rate: 7 },
};

function tone(color: string, amount: number) {
  const c = Phaser.Display.Color.HexStringToColor(color);
  return amount < 0 ? c.darken(-amount).rgba : c.lighten(amount).rgba;
}

function draw(c: CanvasRenderingContext2D, s: Character, face: Facing, gait: Gait, step: number, frame: number, blush = false) {
  const ink = '#160e23', gold = '#ffd080', rim = '#ef78bb';
  const way = face === 'side' ? 1 : face === 'back' ? -0.35 : 0;
  const front = face !== 'back';
  const feminine = s.look in women;
  const back = face === 'back';
  const broad = ['gym', 'security', 'tank', 'firefighter', 'bodyguard', 'chef'].includes(s.look);
  const tay = !feminine && !(s.look in husbands);
  const body = broad ? 17 : feminine ? 11 : 13;
  const tall = tay ? 1.1 : broad ? 1.02 : 0.99;
  const bob = gait === 'idle' ? frame * 0.8 : -Math.abs(step) * 0.22;
  const crouch = gait === 'sneak' ? 5 : 0;
  const lean = gait === 'run' ? 3 : gait === 'sneak' ? 2 : 0;
  const skinShade = tone(s.skin, -25);
  const ellipse = (x: number, y: number, w: number, h: number, fill: string, edge?: string) => {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.35; c.stroke(); }
  };
  const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, edge?: string) => {
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.4; c.stroke(); }
  };
  const line = (fill: string, width: number, ...points: number[]) => {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.strokeStyle = fill; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  };
  const poly = (fill: string, ...points: number[]) => {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  };

  ellipse(1, 19, 23, 7.5, '#08061548');
  ellipse(0, 17, 19, 5.5, '#09061772');
  c.scale(tall, tall);
  c.translate(way * lean + (feminine && gait === 'idle' ? frame * 0.55 : 0), crouch + bob);
  for (const side of [-1, 1]) {
    const offset = step * side;
    const x = side * (face === 'side' ? 4.5 : 6.5) + way * offset * 0.65;
    const y = 16 + offset * (face === 'side' ? 0.4 : 0.75) - crouch;
    line(ink, 8, side * 5, 6, x, y - 1);
    line(s.look === 'track' ? s.jacket : '#39334d', 5.5, side * 5, 6, x, y - 1);
    ellipse(x + way * 2, y, 5.2, 3.4, s.look === 'tank' ? '#bd8d64' : '#221c34', ink);
    line(s.accessory === 'sneakers' ? '#6ffff0' : s.look === 'tank' ? '#e7b77e' : '#a49dbb', 1.2, x - 3, y + 1, x + 4, y + 1);
    if (s.look === 'track') line(s.accent, 1.2, side * 7, 7, x + side * 2, y - 3);
  }

  for (const side of [-1, 1]) {
    const x = side * (body - 1);
    const y = 7 - step * side * 0.55;
    const end = x - side + way * (2 - step * side * 0.4);
    line(ink, broad ? 10 : 8, x, -4, end, y);
    line(['tank', 'gym'].includes(s.look) || feminine ? skinShade : tone(s.jacket, -10), broad ? 8 : 6, x, -4, end, y);
    ellipse(end, y, 3, 3.3, s.skin, ink);
    if (tay && side === 1) line(gold, 1.8, end - 2, y - 2, end + 2, y - 2);
    if (s.look === 'robe' && side === 1) {
      rect(end, y - 4, 7, 8, 2, '#eee0cd', ink);
      ellipse(end + 3.5, y - 3, 2.4, 1.1, '#573020');
    }
  }
  const hem = ['robe', 'detective', 'braids', 'beret', 'curls', 'updo'].includes(s.look) ? 13 : 9;
  rect(-body, -10, body * 2, hem + 10, 7, tone(s.jacket, -25), ink);
  rect(-body + 1.5, -10, body * 2 - 3, hem + 6, 6, s.jacket);
  poly(tone(s.jacket, 35), -body + 2, -6, -2, -10, 0, -4, -body + 3, 4);
  line(rim, 1, -body + 2, 3, -body + 1, -4, -body + 4, -7);
  const center = way * 5;
  if (front) {
    switch (s.look) {
      case 'senator': case 'bodyguard': case 'suit': case 'detective': case 'leather': case 'robe': case 'glasses':
        poly('#fff1dc', center - 5, -8, center + 5, -8, center, 4);
        poly(s.accent, center, -5, center + 2, -1, center, 6, center - 1.7, -1);
        line(tone(s.jacket, 45), 2, center - 7, -7, center - 3, 0, center - 5, 2);
        line(tone(s.jacket, 45), 2, center + 6, -7, center + 3, 0);
        if (s.look === 'robe' || s.look === 'detective') line(s.accent, 2, -body + 3, 6, body - 3, 6);
        break;
      case 'track': case 'varsity':
        for (const side of [-1, 1]) line(s.accent, s.look === 'track' ? 1.3 : 2, side * (body - 2), -5, side * (body - 4), 5);
        line('#eee2d7', 0.8, center, -5, center, 8);
        break;
      case 'tank': ellipse(center, 4, body - 2, 6, tone(s.jacket, 15)); break;
      case 'security': case 'delivery':
        line(ink, 1, center, -6, center, 8);
        poly(gold, center + 4, -2, center + 9, -2, center + 8, 2, center + 6, 3);
        break;
      case 'hoodie': case 'ninja':
        line(s.accent, 1, center - 3, -6, center - 4, 1);
        line(s.accent, 1, center + 3, -6, center + 4, 0);
        break;
      default:
        poly(s.accent, center - 5, -8, center + 4, -8, center + 2, 7, center - 3, 7);
        if (s.look === 'beret') {
          ellipse(center - 3, 6, 2, 1.3, '#ff75b7'); ellipse(center + 4, 2, 2, 1.4, gold);
        }
    }
    if (tay && s.look !== 'ninja') {
      line(gold, 1.35, center - 6, -6, center - 2, -1, center + 2, -0.5, center + 6, -5);
      ellipse(center + 2, 0, 1.3, 1.6, '#fff1ac');
    }
  } else if (s.look === 'varsity' || s.look === 'track' || s.look === 'delivery') {
    line(s.accent, 2.2, -6, -3, 6, -3); line(s.accent, 1, -4, 1, 4, 1);
  }
  if (s.accessory === 'vibrate') {
    ellipse(body - 5, 5, 4.6, 4, '#c192ff54');
    rect(body - 7, 3, 4, 5, 1, '#d8baff');
    line('#fff0ff', 0.7, body - 6, 4, body - 4, 4);
  }

  const hx = way * (3 + lean * 0.5);
  const hy = -13 - (gait === 'run' ? 0.5 : 0);
  const hair = s.look === 'ninja' || s.look === 'hoodie' ? tone(s.jacket, -8) : s.hair;
  const hairStyle = s.look !== 'ninja' && s.look !== 'hoodie' ? s.tayLook : undefined;
  const wide = broad || s.look === 'curls' || s.look === 'hoodie' ? 11.8 : 10;
  if (s.look === 'salsa') {
    ellipse(hx - 9, hy + 3, 6, 13, hair, ink);
    ellipse(hx + 8, hy - 7, 4, 4, '#ff436d', ink);
  }
  if (s.look === 'kitchen') ellipse(hx, hy - 12, 8, 6, hair, ink);
  if (s.look === 'nurse') {
    ellipse(hx - 10, hy - 6, 4.8, 6, hair, ink);
    ellipse(hx + 10, hy - 6, 4.8, 6, hair, ink);
  }
  if (s.look === 'pearls') {
    ellipse(hx + 6, hy - 9, 7, 6, hair, ink);
    for (let i = -2; i <= 2; i++) ellipse(i * 2.2, -5 - Math.abs(i), 1.2, 1.2, '#fff2d3');
  }
  if (s.look === 'ponytail') ellipse(hx - 8 - way * 3, hy + 1, 5, 10, hair, ink);
  if (s.look === 'bun' || s.look === 'updo') ellipse(hx - 4, hy - 10, 6.5, 5, hair, ink);
  if (s.look === 'braids') for (const side of [-1, 1]) {
    line(ink, 6, hx + side * 8, hy, hx + side * 10, hy + 13);
    for (let i = 0; i < 4; i++) ellipse(hx + side * (8 + i * 0.7), hy + 2 + i * 3, 2.5, 2.4, tone(hair, i % 2 ? 25 : 9));
    ellipse(hx + side * 10, hy + 14, 1.8, 1.4, gold);
  }
  if (hairStyle) ellipse(hx, hy - 0.7, wide, 10.2, skinShade, ink);
  else ellipse(hx, hy - 2, wide, 11, hair, ink);
  if (s.look === 'chef') {
    rect(hx - 9, hy - 15, 18, 7, 2, '#f4e8d7', ink);
    for (let i = -1; i <= 1; i++) ellipse(hx + i * 6, hy - 17, 5, 5, '#f4e8d7');
  }
  if (s.look === 'firefighter') {
    ellipse(hx, hy - 7, 15, 4, '#bd4032', ink);
    ellipse(hx, hy - 11, 11, 5, '#e65a42', ink);
  }
  if (s.look === 'streamer' || s.look === 'gamer') {
    for (const side of [-1, 1]) rect(hx + side * 10 - 2, hy - 6, 5, 10, 2, '#55d2e0', ink);
  }
  if (s.look === 'curls') for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ellipse(hx + Math.cos(a) * 11, hy - 3 + Math.sin(a) * 9, 4, 4, tone(hair, i % 3 * 9), ink);
  }
  if (front) {
    ellipse(hx - 9, hy + 1, 2.6, 3.1, skinShade, ink);
    if (!way) ellipse(hx + 9, hy + 1, 2.6, 3.1, skinShade, ink);
    ellipse(hx + way * 1.5, hy + 1.8, 8.5, 8, skinShade);
    ellipse(hx + way * 2.5 - 0.3, hy + 0.4, 7.6, 7.3, s.skin);
    ellipse(hx + way * 2 - 2.5, hy - 3, 4.5, 2.5, tone(s.skin, 18));
  }
  if (hairStyle) {
    drawTayHair(c, hairStyle, s.skin, hx, hy - 5, 0.96, hairStyle.hair === 'highCurly' ? 0.63 : 0.83, back);
  } else if (back || !['ninja', 'hoodie'].includes(s.look)) {
    ellipse(hx - 0.5, hy - 6, wide - 0.7, 6, hair);
    line(tone(hair, 42), 1.05, hx - wide + 2, hy - 6, hx - 3, hy - 10, hx + 4, hy - 10);
  }
  if (['security', 'delivery', 'detective', 'beret'].includes(s.look)) {
    const hat = s.look === 'beret' ? '#a72b6e' : s.look === 'detective' ? '#58405a' : tone(s.jacket, 23);
    ellipse(hx + way * 3, hy - 5, s.look === 'detective' ? 14 : 10, 3.8, hat, ink);
    rect(hx - 8, hy - 12, 16, 8, 3, hat, ink);
    line(s.accent, 1.4, hx - 7, hy - 6, hx + 7, hy - 6);
  }
  if (s.look === 'gym') line(s.accent, 2.6, hx - 9, hy - 3, hx, hy - 4, hx + 9, hy - 3);
  if (s.look === 'headphones') for (const side of [-1, 1]) {
    rect(hx + side * 9 - 2, hy - 4, 4, 8, 2, '#211a39', ink);
    line('#71e7ef', 1, hx + side * 9, hy - 2, hx + side * 9, hy + 2);
  }
  if (!front) return;
  const eyeX = hx + way * 4;
  for (const offset of way ? [-1, 5] : [-4, 4]) {
    line('#392233', 1, eyeX + offset - 1.5, hy - 1.9, eyeX + offset + 1, hy - 1.5);
    ellipse(eyeX + offset, hy + 0.5, 1, 1.25, '#291a2b');
  }
  if (s.look === 'glasses') {
    for (const offset of way ? [-1, 5] : [-4, 4]) rect(eyeX + offset - 2.5, hy - 1.6, 5, 4, 1, '#d7c2ff35', '#44224b');
    line('#44224b', 1, eyeX - 1.5, hy + 0.1, eyeX + 1.5, hy + 0.1);
  }
  if (s.look === 'ninja') rect(hx - 7 + way * 2, hy + 4.4, 15, 5, 2, s.jacket, ink);
  else {
    const beard = s.tayLook?.beard;
    const facial = darkenSkin(s.skin, 0.53);
    if (beard === 'line' || beard === 'full') line(facial, beard === 'full' ? 3.2 : 1.4,
      hx - 5 + way, hy + 5, hx - 2 + way, hy + 8, hx + 3 + way, hy + 8, hx + 6 + way, hy + 5);
    if (beard === 'goatee' || beard === 'full') ellipse(eyeX + 0.7, hy + 6.7, 2, 1.4, facial);
    line(feminine ? '#81334e' : '#734839', 1.05, eyeX - 1.6, hy + 4.5, eyeX + 1, hy + 5, eyeX + 2.5, hy + 4);
  }
  if (s.tayLook) {
    const mole = darkenSkin(s.skin, 0.45);
    const x = eyeX + 4.2;
    ellipse(x, hy + 2.35, 0.58, 0.56, mole);
    ellipse(x, hy + 3.75, 0.58, 0.56, mole);
  }
  if (feminine) {
    if (blush) {
      ellipse(hx - 5.3, hy + 3.4, 2.6, 1.4, '#ef6b9f');
      ellipse(hx + 5.3, hy + 3.4, 2.6, 1.4, '#ef6b9f');
    }
    ellipse(hx - 8.5, hy + 4, 1.3, 1.8, gold);
    if (!way) ellipse(hx + 8.5, hy + 4, 1.3, 1.8, gold);
    if (s.look === 'updo') for (let i = -2; i <= 2; i++) ellipse(center + i * 2.3, -5 + (2 - Math.abs(i)) * 0.8, 1, 1, '#fff3db');
  }
}

function makeCharacter(scene: Phaser.Scene, key: string, style: Character, size: number) {
  if (scene.textures.exists(key)) return key;
  const frames = Object.values(motions).reduce((sum, motion) => sum + motion.steps.length, 0);
  const faces: Facing[] = ['front', 'side', 'back'];
  const blush = style.look in women;
  const texture = scene.textures.createCanvas(key, size * (frames + Number(blush)), size * faces.length)!;
  const ctx = texture.context;
  for (const [row, face] of faces.entries()) {
    let col = 0;
    for (const [gait, motion] of Object.entries(motions)) {
      const names = motion.steps.map((step, i) => {
        const name = `${face}-${gait}-${i}`;
        ctx.save();
        ctx.beginPath();
        ctx.rect(size * col, size * row, size, size);
        ctx.clip();
        ctx.translate(size * (col + 0.5), size * (row + 0.5));
        ctx.scale(size / 56, size / 56);
        draw(ctx, style, face, gait as Gait, step, i);
        ctx.restore();
        texture.add(name, 0, size * col++, size * row, size, size);
        return name;
      });
      scene.anims.create({
        key: `${key}:${face}-${gait}`, frames: names.map((frame) => ({ key, frame })),
        frameRate: motion.rate, repeat: -1,
      });
    }
  }
  if (blush) {
    ctx.save();
    ctx.translate(size * (frames + 0.5), size / 2);
    ctx.scale(size / 56, size / 56);
    draw(ctx, style, 'front', 'idle', 0, 0, true);
    ctx.restore();
    texture.add('front-blush', 0, frames * size, 0, size, size);
  }
  texture.refresh();
  return key;
}

export const firstFrame = 'front-idle-0';
export function makeTayArt(scene: Phaser.Scene, fit = 'classic', accessory = '', size = 48, look: TayLook = defaultLook) {
  const [jacket = '#2b2b3a', accent = '#7b2cff'] = getOutfit(fit)?.colors ?? [];
  const key = makeCharacter(scene, `tay-${fit}-${accessory}-${size}-${lookKey(look)}`, {
    look: fit, jacket, accent, skin: skinTones[look.skin], hair: hairColors[look.color].base, accessory, tayLook: look,
  }, size);
  retainTayTexture(scene, key, 'sprite', (oldest) => {
    for (const face of ['front', 'side', 'back']) {
      for (const gait of Object.keys(motions)) scene.anims.remove(`${oldest}:${face}-${gait}`);
    }
  });
  return key;
}

export function makeHusbandArt(scene: Phaser.Scene, look: HusbandLook = 'tank') {
  const [jacket, accent, skin] = husbands[look];
  return makeCharacter(scene, `husband-${look}`, { look, jacket, accent, skin, hair: '#291922' }, 56);
}

export function makeDreArt(scene: Phaser.Scene) {
  return makeCharacter(scene, 'dre', {
    look: 'varsity', jacket: '#1c8b76', accent: '#f4d586', skin: '#854c33', hair: '#241b2d', accessory: 'sneakers',
  }, 56);
}

export function makeWomanArt(scene: Phaser.Scene, woman: Pick<WomanData, 'look' | 'color'>) {
  const look = woman.look ?? 'ponytail';
  const [skin, hair] = women[look];
  return makeCharacter(scene, `woman-${look}-${woman.color}`, {
    look, jacket: woman.color, accent: tone(woman.color, 55), skin, hair,
  }, 48);
}

export function animateCharacter(sprite: Phaser.GameObjects.Sprite, gait: Gait, angle = Math.PI / 2) {
  const x = Math.cos(angle), y = Math.sin(angle);
  const face = Math.abs(x) > 0.76 ? 'side' : y < 0 ? 'back' : 'front';
  sprite.setFlipX(face === 'side' && x < 0);
  sprite.play(`${sprite.texture.key}:${face}-${gait}`, true);
}
