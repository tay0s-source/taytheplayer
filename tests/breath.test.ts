import { describe, expect, it } from 'vitest';
import { breathPhase, breathWindow } from '../src/systems/breath';

describe('hold your breath', () => {
  const window = breathWindow(3, 5);

  it('gives safer spots and stealthier outfits more time to release', () => {
    const width = (security: number, stealth: number) => {
      const limits = breathWindow(security, stealth);
      return limits.lungMs - limits.suspicionMs;
    };
    expect(width(5, 5)).toBeGreaterThan(width(1, 5));
    expect(width(3, 9)).toBeGreaterThan(width(3, 3));
  });

  it('requires an initial hold before the prompt expires', () => {
    expect(breathPhase(window, window.readyMs - 1, null, false)).toBe('ready');
    expect(breathPhase(window, window.readyMs, null, false)).toBe('found');
  });

  it('fails on early release and when the lungs empty', () => {
    expect(breathPhase(window, 0, window.suspicionMs - 1, true)).toBe('hold');
    expect(breathPhase(window, 0, window.suspicionMs - 1, false)).toBe('found');
    expect(breathPhase(window, 0, window.lungMs, true)).toBe('found');
    expect(breathPhase(window, 0, window.lungMs, false)).toBe('found');
  });

  it('succeeds only on release after suspicion clears', () => {
    expect(breathPhase(window, 0, window.suspicionMs, true)).toBe('release');
    expect(breathPhase(window, 0, window.suspicionMs, false)).toBe('success');
    expect(breathPhase(window, 0, window.lungMs - 1, false)).toBe('success');
  });
});
