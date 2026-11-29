import { describe, expect, it } from 'vitest';
import { roomStages, stageIds } from '../src/systems/campaign';
import { dailyStage, generateDaily, recentDays, recordDaily } from '../src/systems/daily';
import { availableMessages, unreadMessages } from '../src/systems/messages';
import { scheduleEvents } from '../src/systems/events';
import { changeHeat, paranoiaMultiplier } from '../src/systems/reputation';
import { defaultSave, recordPhoto, recordRooftop } from '../src/systems/SaveSystem';
import { buySkill, defaultRanks, earnedSkillPoints, skillEffects, spentSkillPoints } from '../src/systems/skills';
import { stormAt, visionInWeather } from '../src/systems/weather';
import { charmGain } from '../src/systems/charm';
import { diveWindow, mashFill } from '../src/systems/escape';
import { noiseMult } from '../src/systems/outfits';

describe('charm skills', () => {
  it('banks partial STYLE and charges the next tier only', () => {
    const empty = defaultRanks();
    expect(earnedSkillPoints(149)).toBe(0);
    expect(earnedSkillPoints(299)).toBe(1);
    expect(buySkill(empty, 149, 'smooth')).toBe(empty);
    const first = buySkill(empty, 150, 'smooth');
    expect(first).toEqual({ smooth: 1, shadow: 0, escape: 0 });
    expect(buySkill(first, 449, 'smooth')).toBe(first);
    const second = buySkill(first, 450, 'smooth');
    expect(spentSkillPoints(second)).toBe(3);
    expect(buySkill({ ...second, smooth: 4 }, 2000, 'smooth').smooth).toBe(4);
    expect(spentSkillPoints(defaultRanks())).toBe(0);
  });

  it('applies each effect at the tier that unlocks it', () => {
    const empty = skillEffects(defaultRanks());
    expect(empty).toEqual({
      charm: 1, bluffBonus: 0, rerolls: 0, cuddle: 1, breath: 1, noise: 1, hideTime: 1,
      throws: 0, mash: 1, dive: 1, bluffRetry: false, recovery: 1,
    });
    const early = skillEffects({ smooth: 1, shadow: 2, escape: 2 });
    expect(charmGain(20, 5, [], early.charm)).toBe(23);
    expect(charmGain(-10, 5, [], early.charm)).toBe(-10);
    expect(noiseMult(5, [], early.noise)).toBe(0.75);
    expect(mashFill(5, early.mash)).toBe(12.5);
    expect(diveWindow(5, 0, early.dive)).toBe(0.25);
    expect(early.bluffRetry).toBe(false);
    expect(skillEffects({ smooth: 4, shadow: 4, escape: 4 })).toEqual({
      charm: 1.15, bluffBonus: 0.12, rerolls: 1, cuddle: 1.25, breath: 1.25, noise: 0.75, hideTime: 0.75,
      throws: 1, mash: 1.25, dive: 1.25, bluffRetry: true, recovery: 0.75,
    });
    expect(spentSkillPoints({ smooth: 4, shadow: 4, escape: 4 })).toBe(30);
  });
});

describe('reputation and weather', () => {
  it('raises and cools heat, with a capped paranoia multiplier', () => {
    expect(changeHeat(0, { closeCalls: 2, escapes: 1, alerts: 1 })).toBe(20);
    expect(changeHeat(20, { clean: true })).toBe(6);
    expect(changeHeat(10, { clean: true })).toBe(0);
    expect(changeHeat(99, { alerts: 1 })).toBe(100);
    expect(paranoiaMultiplier(0)).toBe(1);
    expect(paranoiaMultiplier(50)).toBe(1.125);
    expect(paranoiaMultiplier(140)).toBe(1.25);
  });

  it('shortens fog sight by 15% and gives thunder distinct visibility and hearing windows', () => {
    expect(visionInWeather(200, 'fog')).toBe(170);
    expect(visionInWeather(200, 'storm')).toBe(200);
    expect(stormAt(10_999)).toEqual({ flash: false, masksNoise: false });
    expect(stormAt(11_299)).toEqual({ flash: true, masksNoise: true });
    expect(stormAt(11_300)).toEqual({ flash: false, masksNoise: true });
    expect(stormAt(12_000)).toEqual({ flash: false, masksNoise: false });
  });
});

describe('daily challenge', () => {
  it('uses repeatable layout, voice/personality, modifier, and one or two distinct timed events', () => {
    const day = '2026-11-29';
    const challenge = generateDaily(day, roomStages, 2791);
    expect(generateDaily(day, roomStages, 2791)).toEqual(challenge);
    expect(generateDaily(day, roomStages)).toEqual(generateDaily(day, roomStages));
    expect(challenge).not.toEqual(generateDaily(day, roomStages, 33941));
    expect(new Set(challenge.events).size).toBe(challenge.events.length);
    expect([1, 2]).toContain(challenge.events.length);
    const layout = roomStages.find(({ id }) => id === challenge.layout)!;
    const husband = roomStages.find(({ id }) => id === challenge.personality)!.husband;
    const stage = dailyStage(challenge, roomStages);
    expect(stage.husband).toMatchObject({ personality: husband.personality, patrol: layout.husband.patrol });
    expect(stage.room.spawn).toEqual(layout.room.spawn);
    expect(scheduleEvents(stage.events!, challenge.seed, 20_000, stage.events!.length)).toHaveLength(challenge.events.length);
  });

  it('keeps independent best scores and times and orders the last seven dates', () => {
    expect(recentDays('2026-03-03')).toEqual([
      '2026-03-03', '2026-03-02', '2026-03-01', '2026-02-28', '2026-02-27', '2026-02-26', '2026-02-25',
    ]);
    const dates = recentDays('2026-11-28');
    const bests = Object.fromEntries(dates.map((date) => [date, { style: 20, timeSec: 43 }]));
    const first = recordDaily(bests, '2026-11-29', { style: 110, timeSec: 36 });
    const second = recordDaily(first, '2026-11-29', { style: 70, timeSec: 32 });
    expect(second['2026-11-29']).toEqual({ style: 110, timeSec: 32 });
    expect(Object.keys(second)).toEqual(recentDays('2026-11-29'));
  });
});

describe('slot unlocks', () => {
  it('unlocks one text per cleared room and progressive Ryanna hints', () => {
    expect(availableMessages([])).toEqual([]);
    expect(availableMessages(['stage1']).map(({ from }) => from)).toEqual(['Jasmine', 'Ryanna']);
    expect(unreadMessages(['stage1', 'stage2', 'stage3'], ['jasmine', 'hint-1'])).toBe(3);
  });

  it('requires a good ending and three stars for each room, across difficulties', () => {
    const save = defaultSave();
    stageIds.forEach((id, i) => { (i % 2 ? save.modeStars.Hard : save.stageStars)[id] = 3; });
    expect(recordRooftop(save)).toBe(false);
    save.gallery.endings.good = 93;
    expect(recordRooftop(save)).toBe(true);
    expect(save.gallery.endings.rooftop).toBe(93);
    expect(save.achievements).toContain('rooftop');
    expect(recordRooftop(save)).toBe(false);
  });

  it('keeps only the twelve newest photos in the slot', () => {
    const save = defaultSave();
    for (let i = 1; i <= 13; i++) recordPhoto(save, { taken: String(i), jpeg: 'data:image/jpeg;base64,AA' });
    expect(save.photos).toHaveLength(12);
    expect(save.photos[0].taken).toBe('13');
    expect(save.photos.at(-1)?.taken).toBe('2');
  });
});
