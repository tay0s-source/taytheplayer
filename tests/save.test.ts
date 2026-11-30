import { describe, it, expect } from 'vitest';
import {
  activeSlot, defaultSave, eraseSlot, loadSave, readSlot, resetProgress, SAVE_KEY, selectSlot, slotKey, starsFor, writeSave,
} from '../src/systems/SaveSystem';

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

  it('migrates v1 into Slot 1 even when another slot is selected, preserving Normal stars', () => {
    const storage = memStorage();
    storage.setItem(SAVE_KEY, JSON.stringify({ cash: 45, unlockedStage: 2, stageStars: { stage1: 3 }, endingSeen: true }));
    selectSlot(2, storage);
    expect(activeSlot(storage)).toBe(2);
    expect(loadSave(storage)).toEqual(defaultSave());
    expect(storage.getItem(SAVE_KEY)).toBeNull();
    expect(storage.getItem(slotKey(1))).not.toBeNull();
    const migrated = readSlot(1, storage)!;
    expect(migrated).toMatchObject({ cash: 45, unlockedStage: 2, started: true, achievements: ['reformed'] });
    expect(starsFor(migrated, 'Normal')).toEqual({ stage1: 3 });
    expect(starsFor(migrated, 'Easy')).toEqual({});
  });

  it('keeps slots, stars, gallery unlocks, tutorial cards, and looks independent', () => {
    const storage = memStorage();
    const original = defaultSave();
    original.modeStars.Hard.stage1 = 3;
    original.gallery.cuddles.push('stage1');
    original.unlocksSeen.push('doors');
    original.look.hair = 'twists';
    writeSave(original, storage);
    selectSlot(3, storage);
    writeSave({ ...defaultSave(), cash: 900 }, storage);
    expect(loadSave(storage).cash).toBe(900);
    expect(loadSave(storage).unlocksSeen).toEqual([]);
    expect(readSlot(1, storage)).toEqual(original);
    resetProgress(storage);
    expect(readSlot(3, storage)).toBeUndefined();
    expect(readSlot(1, storage)).toEqual(original);
    eraseSlot(1, storage);
    selectSlot(1, storage);
    expect(loadSave(storage)).toEqual(defaultSave());
  });
});
