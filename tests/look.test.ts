import { describe, expect, it } from 'vitest';
import { defaultLook, facialHair, hairColors, hairstyles, lookKey, parseLook, skinTones, type TayLook } from '../src/systems/look';

describe('Tay appearance', () => {
  it('preserves the default look and validates individual values', () => {
    expect(parseLook(undefined)).toEqual(defaultLook);
    expect(skinTones[defaultLook.skin]).toBe('#d9a679');
    expect(defaultLook).toEqual({ skin: 'golden', hair: 'shortFade', color: 'darkBrown', beard: 'line' });
    expect(parseLook({ skin: 'deep', hair: 'future', color: '__proto__', beard: false }))
      .toEqual({ ...defaultLook, skin: 'deep' });
  });

  it('round-trips every supported look with a unique texture key', () => {
    const keys = new Set<string>();
    let count = 0;
    for (const skin of Object.keys(skinTones)) for (const hair of Object.keys(hairstyles)) {
      for (const color of Object.keys(hairColors)) for (const beard of Object.keys(facialHair)) {
        const look = { skin, hair, color, beard } as TayLook;
        expect(parseLook(JSON.parse(JSON.stringify(look)))).toEqual(look);
        keys.add(lookKey(look));
        count++;
      }
    }
    expect(keys.size).toBe(count);
  });
});
