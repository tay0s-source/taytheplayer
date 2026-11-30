import { describe, expect, it } from 'vitest';
import stages from '../src/data/stages.json';
import type { StageData } from '../src/data/types';
import { Arrival, dateCharm, selectSurprise, type ArrivalData, type Surprise } from '../src/systems/arrival';
import { charmDuringArrival } from '../src/systems/arrivalPacing';
import { doorRect, doorTransmission } from '../src/systems/doors';
import { hasLineOfSight } from '../src/systems/detection';

const apartment = stages[0] as StageData;
const surpriseNight = (surprise: Surprise) =>
  new Arrival({ ...apartment, surpriseChance: 1, surprises: [surprise] }, 'Normal', 0, true);

describe('arrival', () => {
  it('starts warning immediately after the first conversation or at 35 charm', () => {
    const clock = new Arrival(apartment, 'Normal', 0, false);
    expect(clock.arrivalAt).toBe(83_000);
    clock.progress(2000, 34);
    expect(clock.update(2000).cues).toHaveLength(0);
    clock.progress(4000, 35);
    expect(clock.act).toBe('warning');
    expect(clock.arrivalAt).toBe(32_000);
    expect(clock.update(4000).cues.map((cue) => cue.kind)).toEqual(['text']);
    const conversation = new Arrival(apartment, 'Normal', 0, false);
    conversation.progress(10_000, 0, true);
    expect(conversation.arrivalAt).toBe(38_000);
    expect(charmDuringArrival(95, false, false)).toBe(60);
    expect(charmDuringArrival(95, false, true)).toBe(95);
    expect(charmDuringArrival(105, true, false)).toBe(100);
  });
  it('scales the date, boosts positive charm, and emits each warning once', () => {
    const normal = new Arrival(apartment, 'Normal', 0, false);
    expect(new Arrival(apartment, 'Easy', 0, false).arrivalAt).toBeGreaterThan(normal.arrivalAt);
    expect(new Arrival(apartment, 'Hard', 0, false).arrivalAt).toBeLessThan(normal.arrivalAt);
    expect([dateCharm(25, true), dateCharm(25, false), dateCharm(-3, true)]).toEqual([28, 25, -3]);
    expect(normal.update(normal.arrivalAt - 28_001).cues).toEqual([]);
    expect(normal.chip(0)).toBe('Date');
    expect(normal.update(normal.arrivalAt - 28_000).cues.map((cue) => cue.kind)).toEqual(['text']);
    expect(normal.chip(normal.arrivalAt - 28_000)).toBe('He’s coming · 28s');
    expect(normal.update(normal.arrivalAt - 4000).cues.map((cue) => cue.kind)).toEqual(['headlights', 'hallway', 'keys']);
    expect(normal.ghost).toBe(true);
    expect(normal.update(normal.arrivalAt).enter).toBe(true);
    expect(normal.update(normal.arrivalAt + 1000).enter).toBe(false);
    expect(normal.ghost).toBe(false);
    expect(normal.homeTime).toBe(1000);
  });

  it('spends at most two stalls and delays unfired cues without repeating sent texts', () => {
    const clock = new Arrival(apartment, 'Normal', 0, false);
    const original = clock.arrivalAt;
    const firstWarning = original - 28_000;
    const [first, second] = apartment.ally!.stalls;
    expect(clock.update(firstWarning).cues).toHaveLength(1);
    expect(clock.stall(firstWarning, first)).toBe(true);
    expect(clock.arrivalAt).toBe(original + 24_000);
    expect(clock.update(clock.arrivalAt - 25_001).cues).toEqual([]);
    expect(clock.update(clock.arrivalAt - 25_000).cues.map((cue) => cue.kind)).toEqual(['headlights']);
    expect(clock.stall(clock.arrivalAt - 24_000, second)).toBe(true);
    expect(clock.stall(clock.arrivalAt - 20_000, first)).toBe(false);
    expect(clock.arrivalAt).toBe(original + 40_000);
    expect(clock.update(original).enter).toBe(false);
  });

  it('uses a stable single surprise and respects first-attempt protection', () => {
    const data: ArrivalData = { ...apartment, surpriseChance: 1 };
    const first = selectSurprise(data, 17, true);
    expect(data.surprises).toContain(first);
    expect(selectSurprise(data, 17, true)).toBe(first);
    expect(selectSurprise(data, 17, false)).toBeUndefined();
  });

  it('starts an early warning on repeated loud noise or the surprise time', () => {
    const early = { kind: 'early', at: 22, warning: 5, count: 3, noise: 170, text: 'Flowers!' } as const;
    const noisy = surpriseNight(early);
    for (const now of [2000, 2200, 2600]) expect(noisy.noise(now, 180)).toBeUndefined();
    expect(noisy.noise(3200, 180)).toBe('Flowers!');
    expect(noisy.arrivalAt).toBe(8200);
    expect(noisy.update(8200).enter).toBe(true);
    const timed = surpriseNight(early);
    timed.stall(10_000, apartment.ally!.stalls[0]);
    expect(timed.update(22_000).message).toBeUndefined();
    expect(timed.update(46_000).message).toBe('Flowers!');
  });

  it('pauses the home routine on the keys trip and never restores Ghost eligibility', () => {
    const clock = surpriseNight({ kind: 'keys', stay: 20, away: 40, text: 'Forgot my keys', returnText: 'Found them' });
    const firstArrival = clock.arrivalAt;
    expect(clock.update(firstArrival).enter).toBe(true);
    expect(clock.update(firstArrival + 20_000)).toMatchObject({ leave: true, message: 'Forgot my keys' });
    expect(clock.update(firstArrival + 50_000).enter).toBe(false);
    expect(clock.homeTime).toBe(20_000);
    expect(clock.ghost).toBe(false);
    expect(clock.update(firstArrival + 60_000)).toMatchObject({ enter: true, message: 'Found them' });
    expect(clock.update(firstArrival + 81_000).leave).toBe(false);
  });

  it('keeps the couch sleeper home but dormant until a loud sound', () => {
    const clock = surpriseNight({ kind: 'asleep', noise: 175, text: 'Tiptoe!', wakeText: 'Who’s there?' });
    clock.update(2000);
    expect(clock.chip(2000)).toBe('Tiptoe');
    expect(clock.homeTime).toBe(-1);
    expect(clock.ghost).toBe(false);
    expect(clock.noise(2100, 174)).toBeUndefined();
    expect(clock.noise(2200, 190)).toBe('Who’s there?');
    expect(clock.homeTime).toBe(0);
    expect(clock.chip(2200)).toBeUndefined();
  });
});

it('uses the same closed doorway for visibility and 60% noise attenuation', () => {
  const door = apartment.room.doors[1];
  const a = { x: door.x - 40, y: door.y }, b = { x: door.x + 40, y: door.y };
  expect(hasLineOfSight(a, b, [])).toBe(true);
  expect(hasLineOfSight(a, b, [doorRect(door)])).toBe(false);
  expect(doorTransmission(a, b, [door])).toBe(0.4);
  expect(doorTransmission(a, b, [])).toBe(1);
  expect(doorTransmission(a, { ...a, y: a.y + 30 }, [door])).toBe(1);
});
