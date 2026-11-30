import { describe, it, expect } from 'vitest';
import data from '../src/data/ryanna.json';
import { RyannaData, walkConvo, stealthTrust, isGoodEnding, clampTrust } from '../src/systems/trust';

import { finalPaths } from '../src/systems/lateCampaign';

const d = data as unknown as RyannaData;
const best = (xs: number[]) => xs.indexOf(Math.max(...xs));
const worst = (xs: number[]) => xs.indexOf(Math.min(...xs));
const run = (pick: (xs: number[]) => number, stealth: number) =>
  clampTrust(d.startTrust + stealth + d.parts.filter((p) => p.convo).reduce((t, p) => t + walkConvo(p.convo!, pick), 0));

describe('Ryanna trust', () => {
  it('has dialogue parts plus one stealth part', () => {
    expect(d.parts.filter((p) => p.type === 'stealth')).toHaveLength(1);
    expect(d.parts.filter((p) => p.type === 'dialogue').length).toBeGreaterThanOrEqual(3);
  });
  it('fully honest run reaches the good ending', () => {
    expect(isGoodEnding(d, run(best, stealthTrust(d, 0, 0)))).toBe(true);
  });
  it('can reach the good ending on either final choice with honest replies', () => {
    const honestRun = d.startTrust + stealthTrust(d, 0, 0)
      + d.parts.filter((p) => p.convo).reduce((total, p) => total + walkConvo(p.convo!, best), 0);
    for (const path of Object.values(finalPaths)) expect(isGoodEnding(d, clampTrust(honestRun + path.trust))).toBe(true);
  });
  it('lying the whole way gets the bad ending', () => {
    expect(isGoodEnding(d, run(worst, stealthTrust(d, 0, 0)))).toBe(false);
  });
  it('one big lie is enough to lose her (very hard to win)', () => {
    let lied = false;
    const oneLie = (xs: number[]) => {
      if (!lied && Math.min(...xs) <= -15) { lied = true; return worst(xs); }
      return best(xs);
    };
    expect(isGoodEnding(d, run(oneLie, stealthTrust(d, 0, 0)))).toBe(false);
  });
  it('bluffing past the ex costs trust; a clean run earns it', () => {
    expect(stealthTrust(d, 0, 0)).toBeGreaterThan(0);
    expect(stealthTrust(d, 1, 0)).toBeLessThan(0);
    expect(stealthTrust(d, 0, 1)).toBeLessThan(0);
  });
});
