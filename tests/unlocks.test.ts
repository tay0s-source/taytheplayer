import { describe, expect, it } from 'vitest';
import { defaultSave } from '../src/systems/SaveSystem';
import { availableChallenges, newUnlocks, unlockedSystems, unlockSchedule } from '../src/systems/unlocks';

describe('system unlocks', () => {
  it('unlocks each group after the previous stage clears and keeps it on repeat visits', () => {
    const save = defaultSave();
    expect([...unlockedSystems(save)]).toEqual([]);
    save.unlockedStage = 2;
    expect([...unlockedSystems(save)]).toEqual([]);
    for (const [stage, expected] of [
      [3, ['doors', 'phone', 'evidence']],
      [4, ['ally', 'dance']],
      [5, ['disguise', 'cuddle']],
      [6, ['opportunities', 'dre', 'prep']],
      [7, ['dates', 'combo']],
      [8, ['rival', 'events', 'night2']],
    ] as const) {
      save.unlockedStage = stage;
      save.lastStage = 1;
      const available = unlockedSystems(save);
      expect(newUnlocks(stage, available, [])).toEqual(expected);
      expect(newUnlocks(stage, unlockedSystems({ ...save, unlockedStage: stage - 1 }), [])).toEqual([]);
      expect(available.has('doors')).toBe(true);
    }
    expect([...unlockedSystems(save)]).toEqual(Object.keys(unlockSchedule));
  });

  it('opens all systems in NG+, Night 2 and Daily', () => {
    expect([...unlockedSystems({ ...defaultSave(), ngPlus: 1 })]).toEqual(Object.keys(unlockSchedule));
    expect([...unlockedSystems(defaultSave(), { night2: true })]).toEqual(Object.keys(unlockSchedule));
    expect([...unlockedSystems(defaultSave(), { daily: true })]).toEqual(Object.keys(unlockSchedule));
  });

  it('exposes only the advanced systems needed by the current practice lesson', () => {
    const save = { ...defaultSave(), unlockedStage: 12 };
    expect([...unlockedSystems(save, { practiceLesson: 0 })]).toEqual([]);
    expect([...unlockedSystems(save, { practiceLesson: 1 })]).toEqual(['combo']);
    expect([...unlockedSystems(save, { practiceLesson: 2 })]).toEqual(['dates']);
    expect([...unlockedSystems(save, { practiceLesson: 3 })]).toEqual(['ally', 'doors']);
    expect([...unlockedSystems(save, { practiceLesson: 4 })]).toEqual(['ally', 'evidence', 'disguise']);
    expect([...unlockedSystems(save, { practiceLesson: 6 })]).toEqual(['doors']);
    expect([...unlockedSystems(save, { practiceLesson: 7 })]).toEqual(['disguise']);
  });

  it('only queues unseen cards for the entered stage and hides unavailable challenges', () => {
    const save = { ...defaultSave(), unlockedStage: 3 };
    const available = unlockedSystems(save);
    save.unlocksSeen.push('doors');
    expect(newUnlocks(3, available, save.unlocksSeen)).toEqual(['phone', 'evidence']);
    expect(newUnlocks(1, available, save.unlocksSeen)).toEqual([]);
    expect(defaultSave().unlocksSeen).toEqual([]);
    expect(availableChallenges(['neverHide', 'dancePerfect', 'cuddleUnseen', 'opportunist'], available)).toEqual(['neverHide']);
  });
});
