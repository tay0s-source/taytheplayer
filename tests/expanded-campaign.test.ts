import { describe, expect, it } from 'vitest';
import { AutoPerformance } from '../src/systems/accessibilityEffects';
import { stages } from '../src/systems/campaign';
import { framePoints, defaultRoomZoom, fitRoom, clampZoom } from '../src/systems/cameraFraming';
import { finalPaths, smarterVisit } from '../src/systems/lateCampaign';
import { memoryOpener, recordMemory } from '../src/systems/relationshipMemories';
import { outfitSet } from '../src/systems/outfitSets';
import { panicAction, type PanicHistory } from '../src/systems/panicCombo';
import { practiceProgress, practiceLessons } from '../src/systems/practice';
import { highlightMoments, highlightFrame } from '../src/systems/highlightReel';
import type { ReplayData } from '../src/systems/replay';
import { intelCards, prepareRoom } from '../src/systems/roomPrep';
import { partyNoise, seasonalRoom, seasonOn } from '../src/systems/seasons';
import { optionsFor, replyResult, replyWindow } from '../src/systems/textBack';
import { wingmanDecision, wingmanFee, type DreSituation } from '../src/systems/wingmanAI';

const apartment = stages[0];

describe('campaign additions', () => {
  it('bounds the relationship log and draws a specific callback for another visit', () => {
    let history = recordMemory([], { kind: 'funny', detail: 'Nice lamp!' });
    for (let n = 0; n < 20; n++) history = recordMemory(history, { kind: 'gift', detail: 'mug ' + n });
    history = recordMemory(history, { kind: 'gift', detail: 'mug 18' });
    expect(history).toHaveLength(16);
    expect(history.filter((memory) => memory.detail === 'mug 18')).toHaveLength(1);
    expect(memoryOpener(history, true)).toContain('mug 18');
    expect(memoryOpener([], true)).toContain('another round');
  });

  it('times replies between eight and twelve seconds and penalizes silence', () => {
    expect([0, 1, 2, 3, 4].map(replyWindow)).toEqual([8000, 9000, 10000, 11000, 12000]);
    expect(optionsFor(3).map(({ charm }) => charm)).toEqual([-5, 15, 10, 5]);
    expect(replyResult(1100, 9000, 0)).toBe(15);
    expect(replyResult(9000, 9000, 0)).toBe(-10);
  });

  it('applies room purchases to a copy and produces husband-specific intel', () => {
    const stage = prepareRoom(apartment, ['oil', 'disguise', 'hide']);
    expect(apartment.room.doors.some((door) => door.creaky)).toBe(true);
    expect(stage.room.doors.some((door) => door.creaky)).toBe(false);
    expect(stage.room.hidingSpots.at(-1)?.id).toBe('prep-nook');
    expect(stage.props?.length).toBe((apartment.props?.length ?? 0) + 1);
    expect(intelCards(stage).join(' ')).toMatch(/Marcus.*Evidence:.*Best cover:.*Routine:/s);
  });

  it('matches exact outfit pairs and allows any delivery accessory', () => {
    expect(outfitSet('ninja', 'sneakers')?.name).toBe('Invisible');
    expect(outfitSet('suit', 'cologne')?.name).toBe('Irresistible');
    expect(outfitSet('track', 'vibrate')?.name).toBe('Escape Artist');
    expect(outfitSet('delivery', 'vibrate')?.name).toBe('Legit');
    expect(outfitSet('ninja', 'cologne')).toBeUndefined();
  });

  it('counts distinct panic actions in four seconds and resets after a combo', () => {
    const history: PanicHistory = {};
    expect(panicAction(history, 'vault', 0)).toBe(false);
    expect(panicAction(history, 'vault', 1000)).toBe(false);
    expect(panicAction(history, 'hide', 4500)).toBe(false);
    expect(panicAction(history, 'phone', 5000)).toBe(true);
    expect(panicAction(history, 'throw', 5010)).toBe(false);
  });

  it('uses calendar dates, opt-out, stage overlays and a timed party noise window', () => {
    expect(seasonOn(new Date(2026, 1, 14))).toBe('valentine');
    expect(seasonOn(new Date(2026, 9, 31))).toBe('halloween');
    expect(seasonOn(new Date(2027, 0, 1))).toBe('newYear');
    expect(seasonOn(new Date(2026, 11, 31), false)).toBeUndefined();
    expect(seasonalRoom(apartment, 'valentine').evidence?.at(-1)?.kind).toBe('letter');
    expect(seasonalRoom(apartment, 'halloween').props?.at(-1)?.kind).toBe('mask');
    expect(partyNoise('newYear', 16_000)).toBe(true);
    expect(partyNoise('newYear', 23_000)).toBe(false);
  });

  it('gives the two final paths different openings and scales the threat in NG+', () => {
    expect(finalPaths.quit.trust).toBeGreaterThan(finalPaths.honest.trust);
    const remix = smarterVisit(apartment, 2);
    expect(remix.husband.speed).toBeGreaterThan(apartment.husband.speed);
    expect(remix.husband.paranoia).toBeGreaterThan(apartment.husband.paranoia);
    expect(remix.timeline).not.toEqual(apartment.timeline);
  });

  it('ranks distinct replay beats and loops at five seconds', () => {
    const run: ReplayData = {
      positions: Array.from({ length: 100 }, (_, i) => [i, 5, i + 15, 5, 0]).flat(),
      events: [[10, 'near'], [12, 'chase'], [28, 'panic'], [47, 'near'], [90, 'spotted'], [99, 'clear']],
    };
    expect(highlightMoments(run).map((moment) => moment.event)).toEqual(['chase', 'panic', 'near']);
    expect(highlightFrame(run, 340)).toEqual(highlightFrame(run, 5340));
  });

  it('adapts the camera and fits nearby points and the entire room', () => {
    expect(defaultRoomZoom(1280, 720, false)).toBe(1.3);
    expect(defaultRoomZoom(1920, 1080, false)).toBe(1.35);
    expect(defaultRoomZoom(830, 390, true)).toBe(1.2);
    expect(fitRoom(1280, 720, { width: 1600, height: 800 })).toBe(0.8);
    expect(clampZoom(3)).toBe(1.9);
    expect(framePoints({ x: 100, y: 130 }, [{ x: 350, y: 430 }], 800, 466, 1.5)).toEqual({ x: 225, y: 280, zoom: 1 });
  });

  it('downgrades after three consecutive seconds of slow frames', () => {
    const performance = new AutoPerformance();
    for (let i = 0; i < 60; i++) performance.update(25);
    performance.update(24);
    for (let i = 0; i < 119; i++) performance.update(25);
    expect(performance.low).toBe(false);
    expect(performance.update(25)).toBe(true);
    expect(performance.update(16)).toBe(false);
    expect(performance.low).toBe(true);
  });

  it('requires Practice Night goals in order', () => {
    expect(practiceLessons).toHaveLength(10);
    expect(practiceProgress(0, 0, 'run')).toBe(0);
    expect(practiceProgress(0, 0, 'walk')).toBe(1);
    expect(practiceProgress(0, 1, 'sneak')).toBe(2);
    expect(practiceProgress(0, 2, 'run')).toBe(3);
  });

  it('prices AI Dre by order and difficulty and prioritizes urgent saves', () => {
    expect(wingmanFee(1, 'Normal')).toBe(75);
    expect(wingmanFee(4, 'Easy')).toBe(96);
    expect(wingmanFee(4, 'Hard')).toBe(144);
    const base: DreSituation = { ready: true, home: true, danger: false, searching: false, bedroom: false, date: false, safe: true, canTidy: true };
    expect(wingmanDecision(base)).toBe('tidy');
    expect(wingmanDecision({ ...base, searching: true, danger: true })).toBe('sneeze');
    expect(wingmanDecision({ ...base, danger: true })).toBe('knock');
    expect(wingmanDecision({ ...base, bedroom: true, date: true })).toBe('stall');
    expect(wingmanDecision({ ...base, command: 'hold', danger: true })).toBe('wait');
    expect(wingmanDecision({ ...base, command: 'home' })).toBe('leave');
    expect(wingmanDecision({ ...base, danger: true, ready: false, canTidy: false })).toBe('follow');
  });
});
