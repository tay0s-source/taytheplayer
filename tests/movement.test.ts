import { describe, it, expect } from 'vitest';
import { moveSpeed, normalize, BASE_SPEED } from '../src/systems/movement';

describe('movement', () => {
  it('sneak < walk < run', () => {
    expect(moveSpeed('sneak')).toBeLessThan(moveSpeed('walk'));
    expect(moveSpeed('walk')).toBeLessThan(moveSpeed('run'));
  });
  it('speed stat 5 is neutral, higher is faster', () => {
    expect(moveSpeed('walk', 5)).toBe(BASE_SPEED.walk);
    expect(moveSpeed('walk', 8)).toBeGreaterThan(BASE_SPEED.walk);
  });
  it('diagonals are normalized and deadzone applies', () => {
    const [x, y] = normalize(1, 1);
    expect(Math.hypot(x, y)).toBeCloseTo(1);
    expect(normalize(0.05, 0.05)).toEqual([0, 0]);
  });
});
