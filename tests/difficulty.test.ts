import { describe, expect, it } from 'vitest';
import { breathWindow } from '../src/systems/breath';
import { difficulty, distractionCount, parseDifficulty } from '../src/systems/difficulty';

describe('difficulty', () => {
  it('keeps Normal neutral for every mechanic', () => {
    expect(Object.values(difficulty.Normal)).toHaveLength(10);
    expect(Object.values(difficulty.Normal).every((value) => value === 1)).toBe(true);
    expect(distractionCount(3, 'Normal')).toBe(3);
    expect(breathWindow(3, 5, difficulty.Normal.breathWindow)).toEqual({ readyMs: 950, suspicionMs: 2100, lungMs: 3300 });
  });

  it('orders threat and player assistance in opposite directions', () => {
    for (const key of ['husbandSpeed', 'coneRange', 'coneAngle', 'sightGain', 'hearing', 'searchChance'] as const) {
      expect(difficulty.Easy[key]).toBeLessThan(1);
      expect(difficulty.Hard[key]).toBeGreaterThan(1);
    }
    for (const key of ['arriveDelay', 'breathWindow', 'escapeOdds', 'distractions'] as const) {
      expect(difficulty.Easy[key]).toBeGreaterThan(1);
      expect(difficulty.Hard[key]).toBeLessThan(1);
    }
    expect(distractionCount(3, 'Easy')).toBeGreaterThan(3);
    expect(distractionCount(3, 'Hard')).toBeLessThan(3);
    expect(parseDifficulty('unknown')).toBe('Normal');
  });
});
