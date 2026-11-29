// Pure escape-sequence math.

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Break-free QTE: fill per press grows with the escape stat. */
export const mashFill = (escapeStat = 5, power = 1) => 10 * (1 + (escapeStat - 5) * 0.1) * power;

/** Bar drain per second; paranoid / tougher husbands hold on harder. */
export const mashDrain = (paranoia: number) => 16 + paranoia * 20;

export const MASH_TIME_MS = 3500;

export interface BluffLine { id: string; text: string; bonus: number; perk?: string }

/** Smooth-talk success chance. */
export function bluffChance(charmStat: number, escapeStat: number, paranoia: number, bonus = 0): number {
  return clamp(0.5 + (charmStat - 5) * 0.06 + (escapeStat - 5) * 0.03 + bonus - paranoia * 0.4, 0.05, 0.95);
}

/** Lines Tay can use, given his perks. Perk-locked lines only show with the perk. */
export const availableBluffs = (lines: BluffLine[], perks: string[]) =>
  lines.filter((l) => !l.perk || perks.includes(l.perk));

/** Width (0..1) of the timed-press success zone for diving out an escape route. Farther is harder. */
export function diveWindow(escapeStat: number, distance: number, widthScale = 1): number {
  return clamp(0.2 + (escapeStat - 5) * 0.025 - distance / 3000, 0.06, 0.35) * widthScale;
}

export const DISTRACT_CHANCE = 0.9;
