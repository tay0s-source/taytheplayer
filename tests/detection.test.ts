import { describe, it, expect } from 'vitest';
import {
  levelFor, inCone, hasLineOfSight, lightLevel, visibility, sightGain, hears, searchChance, angleDiff,
} from '../src/systems/detection';
import { NavGrid } from '../src/systems/pathfinding';

describe('detection', () => {
  it('levels by meter', () => {
    expect(levelFor(0)).toBe('calm');
    expect(levelFor(40)).toBe('suspicious');
    expect(levelFor(80)).toBe('alert');
  });
  it('angleDiff wraps', () => {
    expect(angleDiff(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
  });
  it('vision cone respects range and angle', () => {
    const o = { x: 0, y: 0 };
    expect(inCone(o, 0, { x: 100, y: 10 }, 200, 0.6)).toBe(true);
    expect(inCone(o, 0, { x: -100, y: 0 }, 200, 0.6)).toBe(false);
    expect(inCone(o, 0, { x: 300, y: 0 }, 200, 0.6)).toBe(false);
  });
  it('walls block line of sight', () => {
    const wall = { x: 50, y: -50, w: 10, h: 100 };
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 100, y: 0 }, [wall])).toBe(false);
    expect(hasLineOfSight({ x: 0, y: 0 }, { x: 100, y: 0 }, [])).toBe(true);
    expect(hasLineOfSight({ x: 0, y: 80 }, { x: 100, y: 80 }, [wall])).toBe(true);
  });
  it('lamps raise light, off lamps do not', () => {
    const lamp = { x: 0, y: 0, radius: 200, on: true };
    expect(lightLevel({ x: 10, y: 0 }, [lamp])).toBeGreaterThan(0.9);
    expect(lightLevel({ x: 10, y: 0 }, [{ ...lamp, on: false }])).toBeCloseTo(0.35);
  });
  it('sneaking in the dark is far less visible than running in light', () => {
    expect(visibility(0.35, 'sneak')).toBeLessThan(visibility(1, 'run') / 4);
    expect(visibility(1, 'walk', 9)).toBeLessThan(visibility(1, 'walk', 5));
  });
  it('sight gain falls with distance, zero out of range', () => {
    expect(sightGain(10, 200, 1)).toBeGreaterThan(sightGain(190, 200, 1));
    expect(sightGain(250, 200, 1)).toBe(0);
  });
  it('hearing scales with radius and hearing stat', () => {
    expect(hears(100, 120, 1)).toBe(false);
    expect(hears(100, 120, 1.3)).toBe(true);
  });
  it('safer spots and calmer husbands search less; overuse raises it', () => {
    expect(searchChance(5, 0.5)).toBeLessThan(searchChance(1, 0.5));
    expect(searchChance(3, 0.3)).toBeLessThan(searchChance(3, 0.9));
    expect(searchChance(3, 0.3, true)).toBeGreaterThan(searchChance(3, 0.3));
  });
});

describe('NavGrid', () => {
  it('paths around a wall without crossing it', () => {
    const wall = { x: 90, y: 0, w: 20, h: 160 };
    const grid = new NavGrid(200, 200, 10, [wall], 5);
    const path = grid.findPath({ x: 20, y: 20 }, { x: 180, y: 20 })!;
    expect(path).not.toBeNull();
    expect(path.some((p) => p.y > 160)).toBe(true);
    expect(path.every((p) => !(p.x > 85 && p.x < 115 && p.y < 165))).toBe(true);
  });
  it('returns null when the goal is sealed off', () => {
    const box = [
      { x: 140, y: 0, w: 10, h: 200 },
    ];
    const grid = new NavGrid(200, 200, 10, box, 0);
    expect(grid.findPath({ x: 20, y: 20 }, { x: 180, y: 20 })).toBeNull();
  });
});
