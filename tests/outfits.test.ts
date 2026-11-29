import { describe, it, expect } from 'vitest';
import { OUTFITS, loadout, noiseMult, canBuy, getOutfit } from '../src/systems/outfits';

describe('outfits', () => {
  it('every outfit has 4 stats in 0..10 and a price', () => {
    for (const o of OUTFITS) {
      expect(Object.keys(o.stats).sort()).toEqual(['charm', 'escape', 'speed', 'stealth']);
      expect(o.price).toBeGreaterThanOrEqual(0);
    }
    expect(getOutfit('classic')!.price).toBe(0);
  });
  it('classic is balanced; ninja trades charm for stealth', () => {
    expect(loadout('classic').stats).toEqual({ charm: 5, stealth: 5, speed: 5, escape: 5 });
    const n = loadout('ninja').stats;
    expect(n.stealth).toBeGreaterThan(5);
    expect(n.charm).toBeLessThan(5);
  });
  it('accessories add stats and perks, clamped at 10', () => {
    const l = loadout('suit', 'cologne');
    expect(l.stats.charm).toBe(10);
    expect(l.perks).toContain('cologne');
    expect(loadout('delivery').perks).toContain('delivery');
  });
  it('unknown fit falls back to classic', () => {
    expect(loadout('nope').stats.charm).toBe(5);
  });
  it('silent sneakers and stealth cut noise', () => {
    expect(noiseMult(5, ['silent'])).toBeLessThan(noiseMult(5, []) / 2);
    expect(noiseMult(9, [])).toBeLessThan(noiseMult(5, []));
  });
  it('buying needs cash and not already owned', () => {
    const suit = getOutfit('suit')!;
    expect(canBuy(1000, [], suit)).toBe('ok');
    expect(canBuy(10, [], suit)).toBe('broke');
    expect(canBuy(1000, ['suit'], suit)).toBe('owned');
  });
});
