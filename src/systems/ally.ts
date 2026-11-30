import type { StallText } from './arrival';

export const coverActions = {
  distract: { label: 'Distract him', cost: 22, cooldown: 15_000, duration: 5_000 },
  block: { label: 'Block the door', cost: 18, cooldown: 14_000, duration: 6_000 },
  stall: { label: 'Stall him', cost: 24, cooldown: 16_000, duration: 0 },
  story: { label: 'Cover story', cost: 14, cooldown: 11_000, duration: 0 },
} as const;
export type CoverAction = keyof typeof coverActions;
export const actionIds = Object.keys(coverActions) as CoverAction[];

export interface AllyData {
  stalls: [StallText, StallText];
  patience: number;
  strengths: CoverAction[];
  distract: { x: number; y: number };
  doorway: { x: number; y: number };
  lines: Record<CoverAction | 'refuse', string[]>;
}

export class Patience {
  private spent = 0;
  moodCost = 1;
  private ready = new Map<CoverAction, number>();
  private refusesUntil = 0;
  private noiseCount = 0;
  private lastNoise = -Infinity;

  constructor(readonly data: AllyData) {}

  max(charm: number) { return this.data.patience + Math.floor(charm * 0.45); }
  value(charm: number) { return Math.max(0, this.max(charm) - this.spent); }
  cost(action: CoverAction) { return Math.ceil(coverActions[action].cost * this.moodCost * (this.data.strengths.includes(action) ? 0.65 : 1)); }
  remaining(action: CoverAction, now: number) { return Math.max(0, (this.ready.get(action) ?? 0) - now); }
  willing(charm: number, now: number) { return this.value(charm) > 0 && now >= this.refusesUntil; }

  spend(action: CoverAction, charm: number, now: number) {
    this.penalize(this.cost(action), charm, now);
    this.ready.set(action, now + coverActions[action].cooldown);
  }

  penalize(amount: number, charm: number, now: number) {
    if (now < this.refusesUntil) return;
    this.spent = Math.min(this.max(charm), this.spent + amount);
    if (!this.value(charm)) this.refusesUntil = now + 15_000;
  }

  noise(charm: number, now: number) {
    this.noiseCount = now - this.lastNoise <= 4000 ? this.noiseCount + 1 : 1;
    this.lastNoise = now;
    if (this.noiseCount % 3 === 0) this.penalize(8, charm, now);
  }

  recover(now: number) {
    if (!this.refusesUntil || now < this.refusesUntil) return;
    this.refusesUntil = 0;
    this.spent = Math.max(0, this.spent - 26);
  }
}

