import type { Difficulty } from './difficulty';
import type { Vec } from './detection';

export function wingmanFee(order: number, mode: Difficulty) {
  return Math.round((60 + 15 * order) * (mode === 'Easy' ? 0.8 : mode === 'Hard' ? 1.2 : 1));
}

export const dreUpgrades = {
  talk: { name: 'Smooth Talker', price: 90 },
  feet: { name: 'Light Feet', price: 75 },
  tidy: { name: 'Neat Freak', price: 95 },
} as const;
export type DreUpgrade = keyof typeof dreUpgrades;

export type DreCommand = 'distract' | 'hold' | 'cover' | 'home';
export type DreAction = 'knock' | 'sneeze' | 'stall' | 'tidy' | 'follow' | 'wait' | 'leave';
export interface DreSituation {
  command?: DreCommand;
  ready: boolean;
  home: boolean;
  danger: boolean;
  searching: boolean;
  bedroom: boolean;
  date: boolean;
  safe: boolean;
  canTidy: boolean;
}

export function wingmanDecision(situation: DreSituation): DreAction {
  if (situation.command === 'home') return 'leave';
  if (situation.command === 'hold') return 'wait';
  if (situation.ready && situation.home) {
    if (situation.command === 'distract') return 'knock';
    if (situation.searching) return 'sneeze';
    if ((situation.bedroom && situation.date) || situation.command === 'cover') return 'stall';
    if (situation.danger) return 'knock';
  }
  if (!situation.safe) return 'wait';
  return situation.canTidy ? 'tidy' : 'follow';
}

export function wingmanTargets(tay: Vec) {
  return [
    { x: tay.x - 108, y: tay.y + 52 }, { x: tay.x + 108, y: tay.y + 52 },
    { x: tay.x, y: tay.y - 116 }, { x: tay.x, y: tay.y + 120 },
  ];
}
