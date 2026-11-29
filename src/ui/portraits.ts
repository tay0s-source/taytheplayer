
import Phaser from 'phaser';
import type { WomanData } from '../data/types';
import { women, type WomanLook } from './characterArt';
import { darkenSkin, defaultLook, hairColors, lookKey, skinTones, type TayLook } from '../systems/look';
import { drawTayHair } from './tayHair';
import { retainTayTexture } from './tayTextures';

export type Expression = 'neutral' | 'smile' | 'hurt';
export interface BustStyle {
  skin: string;
  hair: string;
  outfit: string;
  accent: string;
  look?: WomanLook;
  tayLook?: TayLook;
  scale?: number;
  expression?: Expression;
}

export function tayBust(look: TayLook = defaultLook): BustStyle {
  return { skin: skinTones[look.skin], hair: hairColors[look.color].base, outfit: '#2e294d', accent: '#aa6fff', tayLook: look };
}
export const TAY_BUST = tayBust();
export const RYANNA_BUST: BustStyle = { skin: '#a26342', hair: '#291622', outfit: '#ffc94a', accent: '#f29d54', look: 'curls' };

export function womanBust(woman: Pick<WomanData, 'color' | 'look'>): BustStyle {
  const look = woman.look ?? 'ponytail';
  if (look === 'curls') return RYANNA_BUST;
  const [skin, hair] = women[look];
  return { skin, hair, outfit: woman.color, accent: '#ffd28d', look };
}

function shade(color: string, value: number) {
  const c = Phaser.Display.Color.HexStringToColor(color);
  return value < 0 ? c.darken(-value).rgba : c.lighten(value).rgba;
}

function portraitTexture(scene: Phaser.Scene, s: BustStyle, expression: Expression) {
  const key = ['bust', s.look ?? 'tay', s.tayLook && lookKey(s.tayLook), s.skin, s.hair, s.outfit, s.accent, expression].join('-');
  if (s.tayLook) retainTayTexture(scene, key, 'bust');
  if (scene.textures.exists(key)) return key;
  const resolution = 2;
  const tex = scene.textures.createCanvas(key, 210 * resolution, 230 * resolution)!;
  const c = tex.context;
  c.scale(resolution, resolution);
  const ink = '#211329', darkSkin = shade(s.skin, -28), lightSkin = shade(s.skin, 29);
  const gold = '#ffcc78', edgeLight = '#f49bb9';
  const face = (fill: string, path: () => void, stroke = true) => {
    c.beginPath(); path(); c.closePath(); c.fillStyle = fill; c.fill();
    if (stroke) { c.lineWidth = 2.8; c.strokeStyle = ink; c.stroke(); }
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, stroke = false) =>
    face(fill, () => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), stroke);
  const line = (color: string, w: number, path: () => void) => {
    c.beginPath(); path(); c.lineWidth = w; c.strokeStyle = color;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  };
  const shape = (fill: string, pts: [number, number][], stroke = false) =>
    face(fill, () => { c.moveTo(...pts[0]); pts.slice(1).forEach((p) => c.lineTo(...p)); }, stroke);

  ellipse(108, 219, 92, 10, '#0c081d63');
  if (s.look === 'curls') {
    ellipse(105, 91, 68, 71, s.hair, true);
    for (let i = 0; i < 19; i++) {
      const a = (i / 19) * Math.PI * 2;
      const x = 105 + Math.cos(a) * 62, y = 85 + Math.sin(a) * 66;
      ellipse(x, y, 17 + i % 3 * 3, 18, shade(s.hair, i % 5 * 5), true);
      line(i < 11 ? '#80415d' : '#a75178', 1.8, () => c.arc(x + 2, y - 1, 9, 3.6, 5.8));
    }
  } else if (s.look === 'ponytail' || s.look === 'bun' || s.look === 'updo') {
    ellipse(s.look === 'ponytail' ? 57 : 94, s.look === 'ponytail' ? 110 : 29, 23, 24, s.hair, true);
    line(edgeLight, 2, () => c.arc(s.look === 'ponytail' ? 57 : 94, s.look === 'ponytail' ? 110 : 29, 19, 3, 4.7));
  }

  face(s.outfit, () => {
    c.moveTo(17, 218); c.quadraticCurveTo(21, 163, 53, 151);
    c.lineTo(82, 137); c.lineTo(126, 137); c.lineTo(160, 150);
    c.quadraticCurveTo(190, 164, 193, 218);
  });
  shape(shade(s.outfit, -29), [[17, 218], [29, 178], [52, 171], [60, 218]]);
  shape(shade(s.outfit, 35), [[55, 155], [81, 141], [111, 173], [90, 218], [64, 218]]);
  line(edgeLight, 2.6, () => { c.moveTo(20, 213); c.quadraticCurveTo(30, 166, 48, 158); });
  face(s.skin, () => {
    c.moveTo(82, 117); c.lineTo(125, 117); c.lineTo(126, 144);
    c.quadraticCurveTo(125, 158, 105, 169); c.quadraticCurveTo(87, 155, 80, 144);
  });
  shape(darkSkin, [[83, 127], [126, 121], [124, 144], [88, 148]]);
  if (!s.look || s.look === 'glasses') {
    shape('#f1dbcb', [[84, 144], [106, 169], [126, 144], [116, 218], [95, 218]], true);
    shape(shade(s.outfit, 33), [[69, 148], [82, 139], [104, 185], [81, 176], [86, 190], [61, 175]], true);
    shape(shade(s.outfit, 17), [[127, 139], [144, 150], [157, 176], [130, 191], [129, 176], [107, 187]], true);
    line(s.accent, 2.5, () => { c.moveTo(85, 148); c.quadraticCurveTo(104, 180, 124, 148); });
    line(gold, 3.3, () => { c.moveTo(89, 144); c.quadraticCurveTo(106, 164, 122, 144); });
    ellipse(106, 157, 3.4, 3.4, '#fff0a6', true);
  } else {
    line(shade(s.outfit, -24), 4, () => { c.moveTo(61, 156); c.quadraticCurveTo(104, 193, 151, 157); });
    line('#ffe8c8', 2, () => { c.moveTo(88, 148); c.quadraticCurveTo(105, 163, 123, 148); });
    if (s.look === 'updo') for (let i = 0; i < 7; i++) ellipse(87 + i * 6, 149 + Math.sin(i / 6 * Math.PI) * 8, 3, 3, '#fff1dc', true);
    else ellipse(105, 156, 3, 4, s.accent, true);
    if (s.look === 'braids') {
      for (let y = 177; y < 218; y += 10) line('#fff1bb', 2, () => { c.moveTo(50, y); c.lineTo(156, y + 5); });
    }
    if (s.look === 'beret') for (const [x, y, color] of [[63, 181, '#fd70b2'], [151, 196, '#ffbf63'], [74, 207, '#a581ef']] as const) {
      ellipse(x, y, 5, 4, color);
    }
  }

  if (s.look !== 'curls') ellipse(104, 80, 52, 53, s.hair, true);
  ellipse(58, 98, 11, 15, darkSkin, true);
  ellipse(149, 94, 10, 15, s.skin, true);
  line(lightSkin, 2, () => { c.moveTo(54, 92); c.quadraticCurveTo(61, 87, 63, 100); });
  face(s.skin, () => {
    c.moveTo(62, 65); c.quadraticCurveTo(79, 34, 110, 42);
    c.quadraticCurveTo(139, 38, 151, 67); c.lineTo(147, 107);
    c.quadraticCurveTo(140, 134, 109, 142); c.quadraticCurveTo(75, 138, 64, 111);
    c.quadraticCurveTo(58, 92, 62, 65);
  });
  face(darkSkin, () => {
    c.moveTo(62, 70); c.quadraticCurveTo(69, 90, 74, 105);
    c.quadraticCurveTo(84, 129, 108, 141); c.quadraticCurveTo(79, 138, 65, 114);
    c.quadraticCurveTo(58, 95, 62, 70);
  }, false);
  face(lightSkin, () => {
    c.moveTo(77, 70); c.quadraticCurveTo(95, 52, 127, 60); c.lineTo(131, 75);
    c.quadraticCurveTo(112, 74, 109, 93); c.quadraticCurveTo(97, 84, 77, 83);
  }, false);
  if (s.look) {
    face(s.hair, () => {
      c.moveTo(55, 82); c.quadraticCurveTo(40, 29, 93, 24); c.quadraticCurveTo(141, 17, 153, 63);
      c.lineTo(149, 83); c.quadraticCurveTo(138, 79, 134, 58);
      c.quadraticCurveTo(112, 73, 77, 62); c.quadraticCurveTo(65, 68, 55, 82);
    });
    line(shade(s.hair, 37), 2.4, () => { c.moveTo(57, 63); c.quadraticCurveTo(84, 32, 121, 38); });
    if (s.look === 'curls') for (let i = 0; i < 7; i++) {
      ellipse(64 + i * 12, 47 + Math.sin(i) * 6, 12, 12, shade(s.hair, i % 3 * 8), true);
    }
    if (s.look === 'braids') for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) ellipse(105 + side * (48 + i * 0.8), 73 + i * 9, 6.7, 7, shade(s.hair, i % 2 * 18), true);
      ellipse(105 + side * 54, 140, 6, 3, gold);
    }
    if (s.look === 'beret') {
      ellipse(91, 39, 52, 17, '#a33170', true);
      line('#ffa6c7', 2.2, () => { c.moveTo(52, 36); c.quadraticCurveTo(82, 19, 120, 34); });
      line('#4b1939', 3, () => { c.moveTo(92, 21); c.lineTo(96, 16); });
    }
    if (s.look === 'headphones') {
      line('#342542', 9, () => c.arc(104, 78, 53, Math.PI, 0));
      for (const x of [51, 153]) {
        ellipse(x, 89, 9, 16, '#3e3055', true);
        line('#8fe3ec', 2.2, () => { c.moveTo(x, 82); c.lineTo(x, 96); });
      }
    }
  } else if (!s.tayLook || s.tayLook.hair === 'shortFade') {
    face(darkenSkin(s.skin, 0.60), () => {
      c.moveTo(56, 86); c.lineTo(52, 64); c.quadraticCurveTo(53, 24, 102, 22);
      c.quadraticCurveTo(142, 21, 153, 60); c.lineTo(149, 81); c.lineTo(139, 57);
      c.quadraticCurveTo(107, 63, 76, 61); c.lineTo(64, 88);
    });
    face(s.hair, () => {
      c.moveTo(55, 63); c.quadraticCurveTo(58, 25, 103, 24);
      c.quadraticCurveTo(138, 24, 149, 53); c.quadraticCurveTo(109, 60, 75, 55); c.lineTo(62, 68);
    }, false);
    const hairColor = hairColors[s.tayLook?.color ?? defaultLook.color];
    for (let i = 0; i < 5; i++) line('ends' in hairColor && i < 2 ? hairColor.ends : shade(s.hair, i === 0 ? 32 : 19), 1.85, () => {
      c.moveTo(61 + i, 46 + i * 3);
      c.bezierCurveTo(89, 18 + i * 5, 107, 45 + i * 2, 134 + i, 40 + i * 3);
    });
  } else if (s.tayLook.hair === 'bald') {
    ellipse(99, 54, 17, 4, '#fff1d84d');
  } else {
    drawTayHair(c, s.tayLook, s.skin, 104, 52, 4.85, 3.8);
  }

  if (s.tayLook?.beard === 'line' || s.tayLook?.beard === 'full') {
    line(darkenSkin(s.skin, 0.59), s.tayLook.beard === 'full' ? 9 : 2.65, () => {
      c.moveTo(73, 113); c.quadraticCurveTo(98, 151, 133, 126); c.lineTo(143, 109);
    });
  }
  if (s.tayLook?.beard === 'full' || s.tayLook?.beard === 'goatee') {
    ellipse(111, 131, s.tayLook.beard === 'full' ? 13 : 6.5, 5, darkenSkin(s.skin, 0.62));
    line(darkenSkin(s.skin, 0.59), 2.7, () => { c.moveTo(101, 110); c.quadraticCurveTo(112, 106, 122, 109); });
  }
  for (const [x, y, side] of [[86, 91, -1], [128, 88, 1]]) {
    line(ink, 3.1, () => {
      c.moveTo(x - 8, y - 11 + (expression === 'hurt' ? -side * 3 : 1));
      c.quadraticCurveTo(x, y - 15, x + 8, y - 12 + (expression === 'hurt' ? side * 3 : 0));
    });
    if (expression === 'smile' && s.look) {
      line('#3c2132', 2.6, () => { c.moveTo(x - 6, y + 1); c.quadraticCurveTo(x, y - 7, x + 6, y); });
    } else {
      ellipse(x, y, 6.9, 3.8, '#fff2df');
      ellipse(x + (s.look ? -1.1 : 1.7), y, 2.9, 3.6, '#332135');
      ellipse(x + (s.look ? -1.8 : 1), y - 1.2, 0.9, 0.9, '#fff8e9');
    }
  }
  if (s.tayLook) {
    const mole = darkenSkin(s.skin, 0.45);
    ellipse(130, 96.6, 1.05, 0.95, mole);
    ellipse(130, 99.3, 1.05, 0.95, mole);
  }
  if (s.look === 'glasses') {
    for (const x of [86, 128]) line('#52284c', 3.5, () => c.roundRect(x - 13, 79, 26, 18, 5));
    line('#52284c', 3, () => { c.moveTo(99, 84); c.quadraticCurveTo(107, 80, 115, 84); });
  }
  line(darkSkin, 2.3, () => { c.moveTo(110, 90); c.lineTo(115, 103); c.quadraticCurveTo(115, 108, 106, 107); });
  line(lightSkin, 2, () => { c.moveTo(108, 96); c.lineTo(109, 102); });
  if (expression === 'smile') {
    face('#5b2a39', () => { c.moveTo(95, 116); c.quadraticCurveTo(108, 119, 126, 111); c.quadraticCurveTo(115, 134, 95, 116); }, false);
    line('#fff0df', 2.3, () => { c.moveTo(102, 118); c.quadraticCurveTo(110, 120, 120, 115); });
  } else {
    line('#633343', 2.5, () => {
      c.moveTo(99, expression === 'hurt' ? 122 : 118);
      c.quadraticCurveTo(111, expression === 'hurt' ? 111 : 122, 122, 115);
    });
  }
  if (s.look) {
    ellipse(76, 104, 6.6, 2.1, '#ee80a765');
    ellipse(136, 100, 6, 2, '#ee80a765');
    for (const [x, y] of [[58, 111], [150, 108]]) {
      line(gold, 2.8, () => c.ellipse(x, y, 4.5, 8, 0, 0, Math.PI * 2));
      ellipse(x, y - 4, 2, 2, '#fff3bf');
    }
  } else {
    ellipse(57, 109, 3, 3, gold, true);
    line('#f7bfc3', 1.8, () => { c.moveTo(56, 66); c.lineTo(58, 82); });
  }
  tex.add('head', 0, 28 * resolution, 9 * resolution, 154 * resolution, 152 * resolution);
  tex.refresh();
  return key;
}

export function bust(scene: Phaser.Scene, x: number, y: number, style: BustStyle, flip = false) {
  const image = scene.add.image(0, 34, portraitTexture(scene, style, style.expression ?? 'neutral'), '__BASE').setScale(0.5).setFlipX(flip);
  const container = scene.add.container(x, y, [image]).setScale(style.scale ?? 1);
  return Object.assign(container, {
    express(expression: Expression) {
      image.setTexture(portraitTexture(scene, style, expression), '__BASE');
      return container;
    },
  });
}

export function bustThumbnail(scene: Phaser.Scene, x: number, y: number, style: BustStyle, open: boolean, size: number) {
  const key = portraitTexture(scene, style, 'neutral');
  if (open) return scene.add.image(x, y, key, 'head').setDisplaySize(size, size);
  const silhouette = key + '-silhouette';
  if (!scene.textures.exists(silhouette)) {
    const source = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
    const frame = source.get('head');
    const tex = scene.textures.createCanvas(silhouette, frame.width, frame.height)!;
    const c = tex.context;
    c.drawImage(source.canvas, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.width, frame.height);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#282038';
    c.fillRect(0, 0, frame.width, frame.height);
    c.globalCompositeOperation = 'source-over';
    tex.refresh();
  }
  return scene.add.image(x, y, silhouette).setDisplaySize(size, size);
}
