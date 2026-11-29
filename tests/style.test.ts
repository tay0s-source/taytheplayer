import { describe, expect, it } from 'vitest';
import { coneDistance, styleCash, stylePoints } from '../src/systems/style';

describe('close-call style', () => {
  it('awards points by event and pays a dollar for ten style', () => {
    const score = stylePoints('cone') + stylePoints('hiding') + stylePoints('breath') + stylePoints('escape');
    expect(score).toBe(100);
    expect(styleCash(score)).toBe(10);
    expect(styleCash(9)).toBe(0);
    expect(styleCash(0)).toBe(0);
  });

  it('measures distance from the edge, arc, or origin of a cone', () => {
    const distance = (x: number, y: number) => coneDistance({ x: 0, y: 0 }, 0, Math.PI / 4, 100, { x, y });
    expect(distance(60, 0)).toBe(0);
    expect(distance(140, 0)).toBe(40);
    expect(distance(-41, 0)).toBeCloseTo(41);
    expect(distance(20, 40)).toBeCloseTo(Math.sqrt(200));
  });
});
