import { describe, expect, it } from 'vitest';
import { challenges, completedChallenges, earnedAchievements, type Challenge } from '../src/systems/challenges';

const ids = Object.keys(challenges) as Challenge[];
const clean = {
  hides: 0, throws: 0, timeSec: 99, parSec: 100, escapes: 0,
  dancePerfect: true, cuddleCompleted: true, cuddleSeen: false, opportunist: true,
};

describe('challenges and achievements', () => {
  it('evaluates only configured challenges and awards each once per attempt', () => {
    expect(completedChallenges(ids, clean)).toEqual(ids);
    expect(completedChallenges(['noThrows', 'noThrows'], clean)).toEqual(['noThrows']);
    expect(completedChallenges([], clean)).toEqual([]);
  });

  it('requires a strictly under-par time, a perfect dance, and a completed unseen cuddle', () => {
    expect(completedChallenges(ids, {
      ...clean, hides: 1, throws: 1, timeSec: 100, escapes: 1, dancePerfect: false, cuddleSeen: true, opportunist: false,
    })).toEqual([]);
    expect(completedChallenges(['cuddleUnseen'], { ...clean, cuddleCompleted: false })).toEqual([]);
  });

  it('requires every 3-star result in the same mode', () => {
    expect(earnedAchievements(['a', 'b'], [{ a: 3 }, { b: 3 }], false, false)).toEqual([]);
    expect(earnedAchievements(['a', 'b'], [{ a: 3, b: 3 }], true, true))
      .toEqual(['smoothOperator', 'ghost', 'reformed']);
  });
});
