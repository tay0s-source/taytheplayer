import { describe, it, expect } from 'vitest';
import { loadSave, writeSave, defaultSave, resetProgress, SAVE_KEY } from '../src/systems/SaveSystem';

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
  it('erases progress and the ending flag while preserving audio and settings', () => {
    const s = memStorage();
    writeSave({ cash: 250, unlockedStage: 8, ownedOutfits: ['classic', 'suit'], equippedOutfit: 'suit',
      equippedAccessory: 'cologne', stageStars: { stage1: 3 }, endingSeen: true }, s);
    s.setItem('taytheplayer.settings', '{"shake":false}');
    s.setItem('taytheplayer.muted', '1');

    resetProgress(s);

    expect(s.getItem(SAVE_KEY)).toBeNull();
    expect(loadSave(s)).toEqual(defaultSave());
    expect(s.getItem('taytheplayer.settings')).toBe('{"shake":false}');
    expect(s.getItem('taytheplayer.muted')).toBe('1');
  });
});
