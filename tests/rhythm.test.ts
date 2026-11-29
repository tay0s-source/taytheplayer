import { describe, expect, it } from 'vitest';
import { danceCharm, gradeBeat } from '../src/systems/rhythm';

describe('dance rhythm', () => {
  it('grades early and late hits symmetrically', () => {
    for (const sign of [-1, 1]) {
      expect(gradeBeat(sign * 75)).toBe('Perfect');
      expect(gradeBeat(sign * 76)).toBe('Good');
      expect(gradeBeat(sign * 175)).toBe('Good');
      expect(gradeBeat(sign * 176)).toBe('Miss');
    }
  });

  it('converts weighted accuracy to charm', () => {
    expect(danceCharm([], 20)).toBe(0);
    expect(danceCharm(['Miss', 'Miss'], 20)).toBe(0);
    expect(danceCharm(['Perfect', 'Good', 'Miss', 'Miss'], 20)).toBe(8);
    expect(danceCharm(['Perfect', 'Perfect'], 20)).toBe(20);
  });
});
