import { darkenSkin, hairColors, type TayLook } from '../systems/look';

/** Draw on a normalized crown, shared by the portrait and every walking frame. */
export function drawTayHair(c: CanvasRenderingContext2D, look: TayLook, skin: string,
  x: number, y: number, scaleX: number, scaleY = scaleX, back = false) {
  const color = hairColors[look.color];
  const base = color.base, ends = 'ends' in color ? color.ends : undefined;
  const shadow = darkenSkin(base, 0.37);
  const line = (color: string, width: number, x1: number, y1: number, x2: number, y2: number, bend = 0) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + bend, x2, y2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const oval = (color: string, x: number, y: number, w: number, h: number) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  c.save();
  c.translate(x, y);
  c.scale(scaleX, scaleY);
  c.lineCap = 'round';
  if (look.hair === 'bald') {
    oval(skin, 0, 0, 9.7, 6.5);
    oval('#fff0d347', -3, -2.5, 3.9, 1.7);
    c.restore();
    return;
  }
  const crop = look.hair === 'shortFade' || look.hair === 'waves';
  const crown = look.hair === 'waves' ? 10.2 : look.hair === 'cornrows' ? 8.6 : 9.3;
  oval(darkenSkin(skin, 0.38), 0, 1.1, 10.5, back ? 8.5 : 5.7);
  oval(shadow, 0, -1.1, crown + 0.6, crop ? 5.5 : 6.2);
  oval(base, 0, -2, crown, look.hair === 'waves' ? 4.2 : crop ? 4.7 : 5.9);

  switch (look.hair) {
    case 'cornrows':
      for (let i = -2; i <= 2; i++) {
        const x = i * 3.6;
        line(skin, 1.1, x - 1.1, -6.7 + Math.abs(i), x + 0.1, 2.6, -0.8);
        line(base, 2.1, x + 0.45, -8 + Math.abs(i), x + 1.7, 2.8);
        if (ends) oval(ends, x + 1.7, back ? 2.5 : -5.7, 0.9, 1.5);
      }
      break;
    case 'boxBraids':
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = side * (6.7 + i * 1.9), tip = 13 + i * 2.2;
        line(shadow, 2.8, x * 0.82, -5 + i, x + side * 1.5, tip, 2);
        line(base, 1.7, x * 0.82, -5 + i, x + side * 1.5, tip, 2);
        for (let y = 2 + i; y < tip - 1; y += 3) oval('#fff4de35', x + side * y * 0.07, y, 0.75, 0.55);
        oval(ends ?? '#d7a462', x + side * 1.5, tip, 0.95, 1.4);
      }
      break;
    case 'twists':
      for (let i = -3; i <= 3; i++) {
        const x = i * 2.7, bend = i % 2 ? 1.5 : -1.5;
        line(shadow, 3.7, x, -2, x + bend, -9 + Math.abs(i) * 1.2);
        line(base, 2.5, x, -2, x + bend, -9 + Math.abs(i) * 1.2);
        oval(ends ?? '#fff2cd42', x + bend, -9 + Math.abs(i) * 1.2, 1.35, 1.5);
      }
      break;
    case 'highCurly':
      for (let i = -4; i <= 4; i++) {
        const x = i * 2.2, y = -10.5 + Math.abs(i) * 0.78;
        oval(shadow, x, y, 2.8, 4);
        oval(base, x, y - 0.9, 2.4, 3);
        oval(ends ?? '#fff2cd40', x - 0.55, y - 2.2, 0.85, 0.85);
      }
      break;
    case 'taper':
      oval(base, 0, -4.25, 8.3, 5.3);
      line(ends ?? '#fff2cd49', 1.35, -6.5, -4, 6.5, -5.7, -3.8);
      break;
    case 'waves':
      for (let i = 0; i < 4; i++) line(ends ?? '#fff2cd45', 0.75, -8 + i * 0.85, 0 - i * 1.25, 8 - i * 0.85, -1 - i * 1.25, -6);
      break;
    case 'shortFade':
      line(ends ?? '#fff2cd49', 1, -7, -2, 6, -4, -4);
      break;
  }
  c.restore();
}
