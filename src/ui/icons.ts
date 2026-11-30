import Phaser from 'phaser';
import { hex } from './theme';

export function icon(scene: Phaser.Scene, glyph: string, x: number, y: number, tint = 0xffffff, size = 22) {
  return scene.add.image(x, y, iconTexture(scene, glyph, tint).key).setDisplaySize(size, size);
}

export function iconTexture(scene: Phaser.Scene, glyph: string, tint = 0xffffff) {
  const key = 'icon-' + glyph + '-' + tint;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, 48, 48)!;
    const c = tex.context;
    c.scale(2, 2); c.strokeStyle = c.fillStyle = hex(tint); c.lineWidth = 1.65;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const path = (...p: number[]) => {
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    };
    const box = (x: number, y: number, w: number, h: number) => c.roundRect(x, y, w, h, 2);
    switch (glyph) {
      case 'eye':
        c.moveTo(2, 12); c.quadraticCurveTo(12, 0, 22, 12); c.quadraticCurveTo(12, 24, 2, 12);
        c.stroke(); c.beginPath(); c.arc(12, 12, 3, 0, Math.PI * 2); c.fill(); break;
      case 'heart':
        c.moveTo(12, 21); c.bezierCurveTo(7, 16, 2, 13, 2, 8);
        c.bezierCurveTo(2, 2, 9, 2, 12, 7); c.bezierCurveTo(15, 2, 22, 2, 22, 8);
        c.bezierCurveTo(22, 13, 17, 17, 12, 21); c.fill(); break;
      case 'clock':
        c.arc(12, 12, 9, 0, Math.PI * 2); c.stroke(); c.beginPath(); path(12, 6, 12, 12, 16, 14); c.stroke(); break;
      case 'star':
        for (let i = 0; i < 10; i++) {
          const angle = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 4.4 : 10;
          c.lineTo(12 + Math.cos(angle) * r, 12 + Math.sin(angle) * r);
        }
        c.closePath(); c.fill(); break;
      case 'shoe':
        path(3, 16, 5, 7, 10, 8, 12, 12, 20, 13, 22, 16, 21, 19, 3, 19, 3, 16, 22, 16);
        path(9, 12, 11, 10); path(13, 14, 15, 12); c.stroke(); break;
      case 'phone':
        box(7, 3, 10, 18); path(10, 18, 14, 18); path(3, 8, 3, 15); path(21, 8, 21, 15); c.stroke(); break;
      case 'pizza':
        path(3, 7, 20, 4, 13, 22, 3, 7); path(4, 10, 18, 7); c.stroke();
        c.beginPath(); c.arc(12, 12, 1.3, 0, Math.PI * 2); c.fill(); break;
      case 'paw':
        for (const [x, y] of [[5, 9], [9, 5], [15, 5], [19, 9]]) {
          c.beginPath(); c.ellipse(x, y, 1.8, 2.6, 0, 0, Math.PI * 2); c.fill();
        }
        c.beginPath(); c.ellipse(12, 16, 6, 4, 0, 0, Math.PI * 2); c.fill(); break;
      case 'lamp':
        path(7, 4, 17, 4, 21, 14, 3, 14, 7, 4); path(12, 14, 12, 21); path(7, 21, 17, 21); c.stroke(); break;
      case 'medal':
        path(6, 2, 10, 10, 14, 10, 18, 2); path(10, 2, 12, 7, 14, 2);
        c.moveTo(18, 16); c.arc(12, 16, 6, 0, Math.PI * 2); c.stroke(); break;
      case 'bed':
        path(3, 5, 3, 20); path(21, 11, 21, 20); box(3, 10, 18, 7); box(5, 7, 6, 3); c.stroke(); break;
      case 'wardrobe': case 'closet':
        box(4, 3, 16, 17); path(12, 3, 12, 20); path(6, 20, 6, 22); path(18, 20, 18, 22);
        path(9, 11, 9, 13); path(15, 11, 15, 13); c.stroke(); break;
      case 'curtain': case 'screen':
        path(2, 4, 22, 4); path(4, 4, 6, 13, 3, 20, 10, 20, 10, 4);
        path(14, 4, 14, 20, 21, 20, 18, 13, 20, 4); c.stroke(); break;
      case 'tub':
        path(2, 12, 22, 12, 20, 18, 17, 20, 6, 20, 3, 17, 2, 12);
        path(17, 12, 17, 5, 21, 5, 21, 7); c.stroke(); break;
      case 'couch':
        box(4, 7, 16, 12); path(2, 11, 6, 11, 6, 16, 18, 16, 18, 11, 22, 11);
        path(6, 20, 6, 22); path(18, 20, 18, 22); c.stroke(); break;
      case 'basket':
        path(3, 8, 6, 20, 18, 20, 21, 8, 3, 8); path(7, 8, 9, 4, 15, 4, 17, 8);
        path(8, 12, 9, 16); path(12, 12, 12, 16); path(16, 12, 15, 16); c.stroke(); break;
      case 'piano':
        box(3, 5, 18, 14); path(3, 10, 21, 10); path(8, 10, 8, 19); path(12, 10, 12, 19); path(16, 10, 16, 19); c.stroke(); break;
      case 'speaker':
        box(5, 2, 14, 20); c.stroke(); c.beginPath(); c.arc(12, 9, 2, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(12, 16, 3, 0, Math.PI * 2); c.stroke(); break;
      case 'weights':
        path(3, 7, 3, 17); path(6, 5, 6, 19); path(6, 12, 18, 12); path(18, 5, 18, 19); path(21, 7, 21, 17); c.stroke(); break;
      case 'door':
        box(6, 3, 13, 18); path(9, 13, 11, 13); c.stroke(); break;
      case 'talk':
        path(6, 18, 3, 21, 3, 6, 21, 6, 21, 17, 8, 17, 6, 18);
        path(7, 10, 17, 10); path(7, 13, 14, 13); c.stroke(); break;
      case 'pause':
        path(9, 5, 9, 19); path(15, 5, 15, 19); c.lineWidth = 3; c.stroke(); break;
      case 'run':
        c.arc(16, 4.5, 2, 0, Math.PI * 2); c.fill(); c.beginPath();
        path(5, 21, 10, 17, 12, 11, 8, 8, 4, 11); path(12, 11, 17, 14, 21, 12);
        path(10, 16, 15, 17, 18, 21); c.stroke(); break;
      case 'more':
        for (const x of [5, 12, 19]) {
          c.beginPath(); c.arc(x, 12, 1.65, 0, Math.PI * 2); c.fill();
        }
        break;
      case 'zoom':
        path(3, 9, 3, 3, 9, 3); path(15, 3, 21, 3, 21, 9);
        path(21, 15, 21, 21, 15, 21); path(9, 21, 3, 21, 3, 15);
        path(8, 12, 16, 12); c.stroke(); break;
      case 'pick':
        path(12, 16, 12, 3, 7, 8); path(12, 3, 17, 8);
        path(4, 16, 4, 21, 20, 21, 20, 16); c.stroke(); break;
      case 'drop':
        path(12, 3, 12, 16, 7, 11); path(12, 16, 17, 11);
        path(4, 16, 4, 21, 20, 21, 20, 16); c.stroke(); break;
      case 'spark':
        path(12, 2, 14.5, 9.5, 22, 12, 14.5, 14.5, 12, 22, 9.5, 14.5, 2, 12, 9.5, 9.5, 12, 2); c.stroke(); break;
      case 'hand':
        path(8, 13, 8, 6, 10, 4, 12, 6, 12, 11, 15, 9, 20, 12, 19, 17, 16, 21, 10, 21, 4, 15, 5, 12, 8, 13); c.stroke(); break;
      case 'window':
        box(4, 4, 16, 16); path(4, 12, 20, 12); path(12, 4, 12, 20); c.stroke(); break;
      default:
        path(3, 9, 21, 9, 21, 12, 3, 12, 3, 9); path(6, 12, 6, 20);
        path(18, 12, 18, 20); c.stroke();
    }
    tex.refresh();
  }
  return scene.textures.get(key) as Phaser.Textures.CanvasTexture;
}

const imageUrls = new Map<string, string>();

export function setIconImage(scene: Phaser.Scene, image: HTMLImageElement, glyph: string, tint = 0xffe9d2) {
  const texture = iconTexture(scene, glyph, tint);
  let url = imageUrls.get(texture.key);
  if (!url) {
    url = texture.canvas.toDataURL();
    imageUrls.set(texture.key, url);
  }
  if (image.getAttribute('src') !== url) image.src = url;
}
