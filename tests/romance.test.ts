import { describe, expect, it } from 'vitest';
import { canCuddle, cuddleCharm, cuddleTiming } from '../src/systems/romance';

describe('cuddling', () => {
  const eligible = { charm: 50, used: false, chase: false, reach: false };

  it('requires 50% charm and a charm stage outside of chase', () => {
    expect(canCuddle(eligible)).toBe(true);
    expect(canCuddle({ ...eligible, charm: 49.9 })).toBe(false);
    expect(canCuddle({ ...eligible, reach: true })).toBe(false);
    expect(canCuddle({ ...eligible, chase: true })).toBe(false);
  });

  it('allows one invitation per stage even when charm keeps rising', () => {
    expect(canCuddle(eligible)).toBe(true);
    expect(canCuddle({ ...eligible, used: true, charm: 100 })).toBe(false);
    expect(canCuddle(eligible)).toBe(true);
  });

  it('scales the charm reward with the outfit stat and cologne', () => {
    expect(cuddleCharm(5, [])).toBe(25);
    expect(cuddleCharm(2, [])).toBe(19);
    expect(cuddleCharm(8, [])).toBe(31);
    expect(cuddleCharm(8, ['cologne'])).toBe(37.2);
  });

  it('creaks periodically and gives the kiss its own cutaway window', () => {
    expect(cuddleTiming(0, null)).toEqual({ creaks: 1, cutawayAlpha: 0, finished: false });
    expect(cuddleTiming(1399, 559)).toEqual({ creaks: 1, cutawayAlpha: 0, finished: false });
    expect(cuddleTiming(2800, 810)).toEqual({ creaks: 3, cutawayAlpha: 1, finished: false });
    expect(cuddleTiming(4200, 2060)).toEqual({ creaks: 4, cutawayAlpha: 0, finished: true });
  });
});
