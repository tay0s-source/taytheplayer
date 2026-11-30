import { describe, expect, it } from 'vitest';
import stages from '../src/data/stages.json';
import type { StageData } from '../src/data/types';
import { Patience } from '../src/systems/ally';
import { baselineFor, decayToBaseline, exposureChance, huntTriggered, noticingChance, searchInterval } from '../src/systems/evidence';
import { believability, bluffConversation, bluffOutcome, propNames, type PropKind } from '../src/systems/socialStealth';
import { opportunityReady, phaseDuration, playstyle, schedule } from '../src/systems/timeline';
import { NavGrid } from '../src/systems/pathfinding';

const list = stages as StageData[];

describe('accomplice patience', () => {
  it('scales with charm, rewards strengths, and recovers from a refusal', () => {
    const ally = new Patience(list[0].ally!);
    expect(ally.max(100)).toBeGreaterThan(ally.max(0));
    expect(ally.cost('distract')).toBeLessThan(22);
    ally.spend('distract', 0, 100);
    expect(ally.remaining('distract', 1100)).toBe(14000);
    const previous = ally.value(0);
    [2000, 3000, 4000].forEach((time) => ally.noise(0, time));
    expect(ally.value(0)).toBe(previous - 8);
    ally.penalize(100, 0, 5000);
    expect(ally.willing(100, 19999)).toBe(false);
    ally.recover(20000);
    expect(ally.value(0)).toBe(26);
  });
});

describe('evidence', () => {
  it('varies what husbands notice and makes visible exposure frame independent', () => {
    expect(noticingChance('Lazy', 'shoes')).toBe(0);
    expect(noticingChance('Lazy', 'glass')).toBeGreaterThan(0);
    expect(noticingChance('Gym bro', 'shoes')).toBeGreaterThan(noticingChance('Gym bro', 'glass'));
    expect(noticingChance('Jealous', 'cologne')).toBeGreaterThan(noticingChance('Jealous', 'phone'));
    expect(noticingChance('Detective', 'phone')).toBeGreaterThan(0.9);
    const frame = exposureChance(0.64, 1 / 60);
    expect(1 - (1 - frame) ** 60).toBeCloseTo(0.64);
  });

  it('raises the permanent floor without forcing alert, and triggers more checks', () => {
    expect(decayToBaseline(90, 100, 2)).toBe(24);
    expect(baselineFor(10)).toBeLessThan(75);
    expect(searchInterval(8, 3)).toBeLessThan(searchInterval(8, 0));
    expect(huntTriggered(2)).toBe(false);
    expect(huntTriggered(3)).toBe(true);
  });
});

describe('social stealth', () => {
  it('uses personality, prior encounters, and discovered evidence to judge the same prop', () => {
    expect(believability('Gym bro', 'gymBag', 0, 0)).toBeGreaterThan(believability('Detective', 'gymBag', 0, 0));
    expect(believability('Lazy', 'pizza', 1, 2)).toBeLessThan(believability('Lazy', 'pizza', 0, 0));
    expect(bluffOutcome(1, 2, believability('Lazy', 'pizza', 0, 0))).toBe(true);
    expect(bluffOutcome(1, 2, believability('Lazy', 'pizza', 1, 0))).toBe(false);
    expect(bluffOutcome(2, 3, 0)).toBe(false);
    expect(bluffOutcome(3, 3, 0)).toBe(true);
  });

  it('provides linked rounds with one fitting answer for every prop and profile', () => {
    for (const stage of list) for (const prop of Object.keys(propNames) as PropKind[]) {
      const first = bluffConversation(stage.husband.personality, prop, 0);
      const repeat = bluffConversation(stage.husband.personality, prop, 1);
      expect(Object.keys(first.nodes)).toHaveLength(/detective|security/i.test(stage.husband.personality) ? 3 : 2);
      expect(Object.keys(repeat.nodes)).toHaveLength(3);
      for (const convo of [first, repeat]) {
        for (const node of Object.values(convo.nodes)) {
          expect(node.choices.filter((choice) => choice.charm === 1)).toHaveLength(1);
          for (const choice of node.choices) if (choice.next) expect(convo.nodes[choice.next]).toBeDefined();
        }
      }
    }
  });
});

describe('night timeline', () => {
  it('handles exact boundaries and shorter safe windows on harder modes', () => {
    const phases = list[0].timeline!;
    expect(schedule(phases, -500, 'Normal')).toMatchObject({ index: -1, next: phases[0], remaining: 500 });
    expect(schedule(phases, 9000, 'Normal')).toMatchObject({ index: 1, current: phases[1], remaining: 14000 });
    expect(schedule(phases, 999999, 'Normal').current).toBeUndefined();
    expect(phaseDuration(phases[3], 'Hard')).toBeLessThan(phaseDuration(phases[3], 'Easy'));
    const tea = list[0].opportunities![0];
    expect([-1, 0, 1, 2].map((index) => opportunityReady(phases, tea, index))).toEqual([false, true, true, false]);
  });

  it('recognizes the four routes through a room', () => {
    expect([playstyle(0, 0, 0), playstyle(2, 0, 0), playstyle(0, 1, 0), playstyle(1, 0, 2)])
      .toEqual(['Ghost', 'Wingwoman', 'Smooth Talker', 'Mastermind']);
  });

  it.each(list)('$id gives players reachable props and opportunities', (stage) => {
    const room = stage.room;
    const nav = new NavGrid(room.width, room.height, 20, room.furniture.filter((item) => item.type !== 'curtain'), 16);
    expect(!!stage.ally).toBe(!stage.reach);
    expect(stage.timeline?.map(({ kind }) => kind)).toContain('shower');
    expect(stage.opportunities?.length).toBeGreaterThanOrEqual(2);
    for (const point of [...stage.props!, ...stage.opportunities!]) {
      const path = nav.findPath(room.spawn, point);
      expect(path, 'Room object should be reachable').not.toBeNull();
      const end = path?.at(-1) ?? room.spawn;
      expect(Math.hypot(end.x - point.x, end.y - point.y), 'Room object should be within use range').toBeLessThan(42);
    }
    for (const opportunity of stage.opportunities!) {
      expect(stage.timeline!.some((_, index) => opportunityReady(stage.timeline!, opportunity, index))).toBe(true);
    }
  });
});
