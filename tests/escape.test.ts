import { describe, it, expect } from 'vitest';
import { mashFill, mashDrain, bluffChance, availableBluffs, diveWindow, MASH_TIME_MS } from '../src/systems/escape';

describe('escape', () => {
  it('neutral mash is winnable at ~6 presses/sec', () => {
    const secs = MASH_TIME_MS / 1000;
    expect(mashFill(5) * 6 * secs - mashDrain(0.4) * secs).toBeGreaterThan(100);
    expect(mashFill(8)).toBeGreaterThan(mashFill(5));
  });
  it('bluff chance rises with charm, falls with paranoia, clamped', () => {
    expect(bluffChance(8, 5, 0.4)).toBeGreaterThan(bluffChance(5, 5, 0.4));
    expect(bluffChance(5, 5, 0.9)).toBeLessThan(bluffChance(5, 5, 0.2));
    expect(bluffChance(20, 20, 0, 1)).toBe(0.95);
    expect(bluffChance(0, 0, 1, -1)).toBe(0.05);
  });
  it('perk-locked bluffs need the perk', () => {
    const lines = [{ id: 'a', text: '', bonus: 0 }, { id: 'b', text: '', bonus: 0, perk: 'delivery' }];
    expect(availableBluffs(lines, [])).toHaveLength(1);
    expect(availableBluffs(lines, ['delivery'])).toHaveLength(2);
  });
  it('dive window shrinks with distance, grows with escape stat', () => {
    expect(diveWindow(5, 600)).toBeLessThan(diveWindow(5, 100));
    expect(diveWindow(9, 300)).toBeGreaterThan(diveWindow(5, 300));
  });
});
