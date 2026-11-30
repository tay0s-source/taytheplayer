import type Phaser from 'phaser';
// Design tokens shared by every screen.

export const colors = {
  navy: 0x0b0f2a,
  deepPurple: 0x2a1250,
  purple: 0x7b2cff,
  magenta: 0xff3fa4,
  gold: 0xffc94a,
  green: 0x3ddc84,
  teal: 0x62e6cf,
  yellow: 0xffd23f,
  red: 0xff4d5e,
  lavender: 0xc9b8ff,
  muted: 0x9a8cc9,
} as const;

export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export const fonts = {
  /** Body / UI text. */
  family: "'Outfit', 'Trebuchet MS', sans-serif",
  /** Neon display face for logos and big headings. */
  display: "'Bungee', Impact, sans-serif",
} as const;

/** Type scale (px). */
export const type = { xs: 13, sm: 15, md: 18, lg: 24, xl: 40, xxl: 64, logo: 92 } as const;

/** Spacing scale (px). */
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40, xxl: 64 } as const;

/** Neon glow on a text object. Pads the text canvas so the blur is not clipped into a box. */
export function glow<T extends Phaser.GameObjects.Text>(t: T, color: number = colors.magenta, blur = 18): T {
  t.setPadding(blur + 6, blur + 6, blur + 6, blur + 6);
  return t.setShadow(0, 0, hex(color), blur, false, true);
}
