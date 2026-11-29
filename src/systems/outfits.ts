import outfitData from '../data/outfits.json';

export interface Stats { charm: number; stealth: number; speed: number; escape: number }
export interface Outfit {
  id: string;
  slot: 'fit' | 'accessory';
  name: string;
  price: number;
  desc: string;
  stats: Stats;
  perks: string[];
  colors: string[];
}

export const OUTFITS = outfitData as Outfit[];
export const STAT_KEYS: (keyof Stats)[] = ['charm', 'stealth', 'speed', 'escape'];

export const getOutfit = (id: string, list = OUTFITS) => list.find((o) => o.id === id);

const clamp = (v: number) => Math.max(1, Math.min(10, v));

/** Fit stats plus accessory modifiers, clamped 1..10, with merged perks. */
export function loadout(fitId: string, accessoryId = '', list = OUTFITS): { stats: Stats; perks: string[] } {
  const fit = getOutfit(fitId, list) ?? list[0];
  const acc = accessoryId ? getOutfit(accessoryId, list) : undefined;
  const stats = { ...fit.stats };
  if (acc) for (const k of STAT_KEYS) stats[k] = clamp(stats[k] + acc.stats[k]);
  for (const k of STAT_KEYS) stats[k] = clamp(stats[k]);
  return { stats, perks: [...fit.perks, ...(acc?.perks ?? [])] };
}

/** Footstep noise multiplier from stealth stat and the silent perk. */
export function noiseMult(stealth: number, perks: string[], skill = 1): number {
  return Math.max(0.15, 1 - (stealth - 5) * 0.08) * (perks.includes('silent') ? 0.35 : 1) * skill;
}

export type BuyResult = 'ok' | 'owned' | 'broke';

export function canBuy(cash: number, owned: string[], o: Outfit): BuyResult {
  if (owned.includes(o.id)) return 'owned';
  return cash >= o.price ? 'ok' : 'broke';
}
