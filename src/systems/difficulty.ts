export const DIFFICULTIES = ['Easy', 'Normal', 'Hard'] as const;
export type Difficulty = typeof DIFFICULTIES[number];

export const difficulty = {
  Easy: {
    husbandSpeed: 0.85, coneRange: 0.85, coneAngle: 0.85, sightGain: 0.75,
    hearing: 0.8, searchChance: 0.7, arriveDelay: 1.3, breathWindow: 1.35,
    escapeOdds: 1.2, distractions: 1.5,
  },
  Normal: {
    husbandSpeed: 1, coneRange: 1, coneAngle: 1, sightGain: 1,
    hearing: 1, searchChance: 1, arriveDelay: 1, breathWindow: 1,
    escapeOdds: 1, distractions: 1,
  },
  Hard: {
    husbandSpeed: 1.15, coneRange: 1.15, coneAngle: 1.12, sightGain: 1.25,
    hearing: 1.2, searchChance: 1.35, arriveDelay: 0.75, breathWindow: 0.75,
    escapeOdds: 0.8, distractions: 0.65,
  },
} as const;

export function distractionCount(base: number, mode: Difficulty) {
  return Math.round(base * difficulty[mode].distractions);
}

export function parseDifficulty(value: unknown): Difficulty {
  return value === 'Easy' || value === 'Hard' ? value : 'Normal';
}
