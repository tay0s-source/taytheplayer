export const skinTones = {
  deep: '#3b2219', espresso: '#5a3825', bronze: '#7a4a2e', sienna: '#96603d',
  caramel: '#b07a4f', warm: '#c98e5f', golden: '#d9a679', fair: '#e8c29b',
} as const;

export const hairstyles = {
  cornrows: 'Cornrows', boxBraids: 'Box braids', twists: 'Twists', highCurly: 'High curly taper',
  taper: 'Taper fade', shortFade: 'Low / short fade', waves: 'Waves', bald: 'Bald',
} as const;

export const hairColors = {
  black: { label: 'Natural black', base: '#171522' },
  darkBrown: { label: 'Dark brown', base: '#2a1a12' },
  brown: { label: 'Brown', base: '#74442a' },
  honey: { label: 'Honey blonde', base: '#bd863c' },
  platinum: { label: 'Platinum', base: '#e9d8ae' },
  burgundy: { label: 'Burgundy', base: '#7a2944' },
  frosted: { label: 'Frosted tips', base: '#513c34', ends: '#f2e4cc' },
  ombre: { label: 'Dyed ends', base: '#341b39', ends: '#b84e7c' },
  twoTone: { label: 'Two-tone gold', base: '#171522', ends: '#dda840' },
} satisfies Record<string, { label: string; base: string; ends?: string }>;

export const facialHair = {
  none: 'None', line: 'Beard line', full: 'Full beard', goatee: 'Goatee',
} as const;

export interface TayLook {
  skin: keyof typeof skinTones;
  hair: keyof typeof hairstyles;
  color: keyof typeof hairColors;
  beard: keyof typeof facialHair;
}

export const defaultLook: Readonly<TayLook> = { skin: 'golden', hair: 'shortFade', color: 'darkBrown', beard: 'line' };

function validKey<T extends string>(value: unknown, options: Record<T, unknown>, fallback: T): T {
  return typeof value === 'string' && Object.hasOwn(options, value) ? value as T : fallback;
}

export function parseLook(value: unknown): TayLook {
  const look = (value ?? {}) as Partial<TayLook>;
  return {
    skin: validKey(look.skin, skinTones, defaultLook.skin),
    hair: validKey(look.hair, hairstyles, defaultLook.hair),
    color: validKey(look.color, hairColors, defaultLook.color),
    beard: validKey(look.beard, facialHair, defaultLook.beard),
  };
}

export function lookKey(look: TayLook): string {
  return `${look.skin}-${look.hair}-${look.color}-${look.beard}`;
}

export function randomLook(random = Math.random): TayLook {
  const pick = <T extends string>(options: Record<T, unknown>) => {
    const keys = Object.keys(options) as T[];
    return keys[Math.floor(random() * keys.length)];
  };
  return { skin: pick(skinTones), hair: pick(hairstyles), color: pick(hairColors), beard: pick(facialHair) };
}

/** Shade relative to the base so deep tones keep their detail. */
export function darkenSkin(color: string, fraction: number): string {
  const rgb = [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - fraction)));
  return '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}
