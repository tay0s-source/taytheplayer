import { describe, it, expect } from 'vitest';
import { charmGain, computeStars, cashFor } from '../src/systems/charm';

describe('charm', () => {
  it('stat 5 is neutral, higher stat and cologne boost gains', () => {
    expect(charmGain(10)).toBe(10);
    expect(charmGain(10, 8)).toBeGreaterThan(10);
    expect(charmGain(10, 5, ['cologne'])).toBe(12);
  });
  it('penalties are not scaled', () => {
    expect(charmGain(-8, 9, ['cologne'])).toBe(-8);
  });
  it('stars drop for alert, slow time and escapes, min 1', () => {
    const base = { alerted: false, timeSec: 60, parSec: 120, escapes: 0 };
    expect(computeStars(base)).toBe(3);
    expect(computeStars({ ...base, alerted: true })).toBe(2);
    expect(computeStars({ ...base, alerted: true, timeSec: 200, escapes: 2 })).toBe(1);
  });
  it('cash grows with stars and stage', () => {
    expect(cashFor(3, 1)).toBeGreaterThan(cashFor(1, 1));
    expect(cashFor(2, 5)).toBeGreaterThan(cashFor(2, 1));
  });
});
