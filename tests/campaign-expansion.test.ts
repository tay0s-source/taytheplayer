import { describe, expect, it } from 'vitest';
import { chaseOutcome } from '../src/systems/chase';
import { roomStages } from '../src/systems/campaign';
import { comboAction, dialogueCharm, historyFor, makeGossip, moodFor, patienceFactor, recordGossip,
  secondVisit, startSocial, updateSocial } from '../src/systems/campaignExtras';
import { byStove, cameraSuspicion, drillAt, mirrorSight, onBeat, smokeAt, stove } from '../src/systems/stageTwists';
import { dateBeatHit, dateTarget, volumeTarget } from '../src/systems/dateTiming';
import { ReplayRecorder, replayFrame, replayLength } from '../src/systems/replay';

describe('mood and charm streaks', () => {
  it('changes mood while hiding, near danger and after a bad reply', () => {
    const state = startSocial();
    updateSocial(state, 20_000, 20_000, true, false);
    expect(moodFor(state, 20_000, false)).toBe('bored');
    expect(moodFor(state, 20_000, true)).toBe('nervous');
    comboAction(state, -4, 20_000);
    expect(moodFor(state, 25_000, false)).toBe('annoyed');
    expect(patienceFactor('nervous')).toBeGreaterThan(patienceFactor('happy'));
    expect(dialogueCharm({ text: 'Take your time', tone: 'calm', charm: 10, next: null }, 'nervous')).toBe(12);
    expect(dialogueCharm({ text: 'Watch this', tone: 'bold', charm: 10, next: null }, 'nervous')).toBe(7);
  });

  it('builds every multiplier and resets on a miss, a spot and inactivity', () => {
    const state = startSocial();
    expect(Array.from({ length: 5 }, (_, i) => comboAction(state, 10, i * 1000))).toEqual([1, 1, 1.2, 1.5, 2]);
    comboAction(state, -1, 6000);
    expect(state.streak).toBe(0);
    comboAction(state, 8, 7000);
    updateSocial(state, 7100, 100, false, true);
    expect(state.streak).toBe(0);
    comboAction(state, 9, 8000);
    updateSocial(state, 38_000, 30_000, false, false);
    expect(state.streak).toBe(0);
  });
});

it('carries gossip forward, keeps early stages independent and caps trust and wariness', () => {
  const quiet = makeGossip(1, false, 0, 0, 0, 'ally');
  const messy = makeGossip(2, true, 1, 2, 1, 'sabotage');
  expect(historyFor([...quiet, ...messy], 2)).toMatchObject({ trust: 4, wary: 0, latest: 'ally' });
  expect(historyFor([...quiet, ...messy], 3)).toMatchObject({ trust: -1, wary: 0.06, latest: 'sabotage' });
  expect(recordGossip(Array.from({ length: 64 }, () => quiet[0]), messy)).toHaveLength(64);
  expect(historyFor(Array.from({ length: 10 }, (_, i) => makeGossip(i + 1, true, 1, 1, 1)).flat(), 13))
    .toMatchObject({ trust: -8, wary: 0.12 });
});

it('remixes a second visit without changing the original stage', () => {
  for (const stage of roomStages) {
    const before = structuredClone(stage);
    const remix = secondVisit(stage);
    expect(remix.id).toBe(stage.id);
    expect(remix.timeline).not.toEqual(stage.timeline);
    expect(remix.room.hidingSpots).not.toEqual(stage.room.hidingSpots);
    expect(remix.evidence).not.toEqual(stage.evidence);
    expect(remix.opportunities).not.toEqual(stage.opportunities);
    expect(stage).toEqual(before);
  }
});

it('respects the beat, kitchen cover, drill timing and camera meter', () => {
  expect([0, 55, 250, 460].map(onBeat)).toEqual([true, true, false, true]);
  expect(byStove(stove)).toBe(true);
  expect(byStove({ x: 60, y: 60 })).toBe(false);
  expect(smokeAt(0)).toBeDefined();
  expect(smokeAt(4000)).toBeUndefined();
  expect(drillAt(2200)).toEqual({ alarm: true, flash: true });
  expect(drillAt(6500)).toEqual({ alarm: false, flash: false });
  expect(cameraSuspicion(cameraSuspicion(25, true, 2500), false, 5000)).toBe(40);
  expect(mirrorSight({ x: 630, y: 110 }, { x: 810, y: 110 }, -0.65, 330, 0.14, [])).toBe(true);
  expect(mirrorSight({ x: 630, y: 110 }, { x: 810, y: 110 }, -0.65, 330, 0.14,
    [{ x: 770, y: 65, w: 14, h: 70 }])).toBe(false);
});

it('ends a chase at an exit, after three seconds behind cover, or when tagged', () => {
  expect(chaseOutcome(5900, 3500, false, false)).toBe('running');
  expect(chaseOutcome(6000, 2999, false, false)).toBe('running');
  expect(chaseOutcome(6000, 3000, false, false)).toBe('escaped');
  expect(chaseOutcome(5000, 0, false, true)).toBe('escaped');
  expect(chaseOutcome(949, 0, true, false)).toBe('running');
  expect(chaseOutcome(950, 0, true, false)).toBe('tagged');
  expect(chaseOutcome(12_000, 0, false, false)).toBe('tagged');
});

it('records positions and caption events at the replay sample rate', () => {
  const recorder = new ReplayRecorder();
  const husband = { x: 101, y: 304, facing: 1.23, offMap: false };
  for (const time of [0, 40, 100, 149, 200]) recorder.sample(time, { x: time, y: 50 }, husband);
  recorder.event('creak');
  recorder.event('creak');
  const data = recorder.snapshot()!;
  expect(replayLength(data)).toBe(3);
  expect(data.events).toEqual([[3, 'creak']]);
  expect(replayFrame(data, 1)).toMatchObject({ tay: { x: 100, y: 50 }, facing: 1.23, away: false });
});

it('keeps the full replay by reducing the sample rate for long nights', () => {
  const recorder = new ReplayRecorder();
  const actor = { x: 30, y: 40, facing: 0, offMap: false };
  for (let i = 0; i <= 1800; i++) recorder.sample(i * 100, { x: i % 1000, y: 50 }, actor);
  const run = recorder.snapshot()!;
  expect(run.step).toBe(200);
  expect(replayLength(run)).toBe(901);
  expect(replayFrame(run, 900).tay).toEqual({ x: 800, y: 50 });
});

it('scores date timing and generates deterministic activity cues', () => {
  expect([0.3, 0.6, 0.95].map(dateBeatHit)).toEqual([false, true, false]);
  expect(Array.from({ length: 7 }, (_, i) => dateTarget(i))).toEqual([0, 1, 1, 0, 1, 0, 0]);
  expect(Array.from({ length: 4 }, (_, i) => dateTarget(i, [1, 1, 0]))).toEqual([1, 1, 0, 1]);
  expect(volumeTarget(0)).toBe(0.5);
  expect(volumeTarget(Math.PI * 350)).toBeCloseTo(0.82);
});
