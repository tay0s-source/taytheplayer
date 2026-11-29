import { describe, it, expect } from 'vitest';
import { loadSave, writeSave, defaultSave, SAVE_KEY } from '../src/systems/SaveSystem';

function memStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => { m.delete(k); },
    setItem: (k, v) => { m.set(k, v); },
  };
}

describe('SaveSystem', () => {
  it('returns defaults when empty', () => {
    expect(loadSave(memStorage())).toEqual(defaultSave());
  });
  it('round-trips', () => {
    const s = memStorage();
    const d = { ...defaultSave(), cash: 250, stageStars: { stage1: 3 } };
    writeSave(d, s);
    expect(loadSave(s)).toEqual(d);
  });
  it('corrupt JSON returns defaults', () => {
    const s = memStorage();
    s.setItem(SAVE_KEY, '{not json');
    expect(loadSave(s)).toEqual(defaultSave());
  });
});
