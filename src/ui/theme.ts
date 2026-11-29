export const colors = {
  navy: 0x0b0f2a,
  deepPurple: 0x2a1250,
  purple: 0x7b2cff,
  magenta: 0xff3fa4,
  gold: 0xffc94a,
  green: 0x3ddc84,
  yellow: 0xffd23f,
  red: 0xff4d5e,
} as const;

export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export const fonts = {
  family: 'Trebuchet MS, sans-serif',
} as const;
