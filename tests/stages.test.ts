import { describe, it, expect } from 'vitest';
import stages from '../src/data/stages.json';
import dialogue from '../src/data/dialogue.json';
import { roomEvents, scheduleEvents } from '../src/systems/events';
import { challenges } from '../src/systems/challenges';
import { dates } from '../src/data/dates';
import { roomStages, finalOrder } from '../src/systems/campaign';
import type { StageData, Convo } from '../src/data/types';
import { NavGrid } from '../src/systems/pathfinding';
import type { Rect, Vec } from '../src/systems/detection';
import { doorRect } from '../src/systems/doors';

const list = stages as unknown as StageData[];
const convos = dialogue as unknown as Record<string, { convos: Convo[] }>;

function grid(s: StageData, pad: number, closeDoors = false) {
  const { width: W, height: H, wall: t } = s.room;
  const solids: Rect[] = [
    { x: 0, y: 0, w: W, h: t }, { x: 0, y: H - t, w: W, h: t }, { x: 0, y: 0, w: t, h: H }, { x: W - t, y: 0, w: t, h: H },
    ...s.room.furniture.filter((f) => f.type !== 'curtain'),
    ...(closeDoors ? s.room.doors.map(doorRect) : []),
  ];
  return new NavGrid(W, H, 10, solids, pad);
}

describe.each(list.map((s) => [s.id, s] as const))('%s', (_id, s) => {
  it('has bed, closet, >=2 exits, >=4 rated hiding spots', () => {
    const types = s.room.furniture.map((f) => f.type);
    expect(types).toContain('bed');
    expect(types).toContain('closet');
    expect(s.room.exits.length).toBeGreaterThanOrEqual(2);
    expect(s.room.hidingSpots.length).toBeGreaterThanOrEqual(s.twist ? 5 : 4);
    for (const h of s.room.hidingSpots) {
      expect(h.security).toBeGreaterThanOrEqual(1);
      expect(h.security).toBeLessThanOrEqual(5);
    }
    expect(s.room.hidingSpots.some((h) => h.type === 'bed')).toBe(true);
    expect(s.room.hidingSpots.some((h) => h.type === 'closet')).toBe(true);
  });

  it('every key point is open floor and reachable from spawn', () => {
    const g = grid(s, 14);
    const points: [string, Vec][] = [
      ['spawn', s.room.spawn],
      ...(s.husbands ?? [s.husband]).map((h): [string, Vec] => [h.name + ' spawn', h.spawn]),
      ...s.room.hidingSpots.map((h) => [`spot ${h.id}`, h] as [string, Vec]),
      ...s.room.exits.map((e) => [`exit ${e.id}`, e] as [string, Vec]),
      ...(s.husbands ?? [s.husband]).flatMap((h) => h.patrol.map((p, i): [string, Vec] => [h.name + ' patrol ' + i, p])),
      ...s.room.doors.map((door) => [`door ${door.id}`, door] as [string, Vec]),
      ...(s.timeline ?? []).flatMap((phase): [string, Vec][] => phase.point ? [[`phase ${phase.kind}`, phase.point]] : []),
      ...(s.husband.routines ?? []).flatMap((routine): [string, Vec][] =>
        'point' in routine ? [[`routine ${routine.kind}`, routine.point]] : []),
      ...s.tasks.map((t) => [`task ${t.id}`, t] as [string, Vec]),
      ['woman', s.woman],
    ];
    for (const [name, p] of points) {
      const [c, r] = g.cellOf(p);
      expect(g.isFree(c, r), `${name} (${p.x},${p.y}) is inside furniture`).toBe(true);
      expect(g.findPath(s.room.spawn, p), `${name} unreachable`).not.toBeNull();
    }
  });

  it('lists unique doors that partition the open floor when shut', () => {
    expect(s.room.doors.length).toBeGreaterThanOrEqual(2);
    expect(new Set(s.room.doors.map(({ id }) => id)).size).toBe(s.room.doors.length);
    const open = grid(s, 20);
    const closed = grid(s, 20, true);
    for (const door of s.room.doors) {
      const dx = door.orientation === 'vertical' ? 49 : 0;
      const dy = door.orientation === 'horizontal' ? 49 : 0;
      const a = { x: door.x - dx, y: door.y - dy };
      const b = { x: door.x + dx, y: door.y + dy };
      expect(open.findPath(a, b), door.id).not.toBeNull();
      expect(closed.findPath(a, b), door.id).toBeNull();
    }
  });

  it('uses registered events and challenges', () => {
    expect((s.events ?? []).every((key) => Object.hasOwn(roomEvents, key))).toBe(true);
    expect((s.challenges ?? []).every((key) => Object.hasOwn(challenges, key))).toBe(true);
    expect(scheduleEvents(s.events ?? [], s.order, 20_000, s.events?.length)).toHaveLength(s.events?.length ?? 0);
  });

  it('has dialogue with a task offer and its task', () => {
    if (s.reach) return; // Ryanna's stealth part has no charm dialogue
    const c = convos[s.id]?.convos ?? [];
    expect(c.length).toBeGreaterThanOrEqual(3);
    const flirt = c.find((cv) => cv.id === 'flirt');
    expect(Object.values(flirt?.nodes ?? {}).flatMap((node) => node.choices)
      .filter((choice) => choice.minigame === 'dance')).toHaveLength(1);
    const offered = c.flatMap((cv) => Object.values(cv.nodes)).map((n) => n.task).filter(Boolean);
    for (const id of offered) expect(s.tasks.map((t) => t.id)).toContain(id);
    for (const cv of c) {
      for (const n of Object.values(cv.nodes)) {
        for (const ch of n.choices) if (ch.next) expect(cv.nodes[ch.next], `${cv.id} -> ${ch.next}`).toBeDefined();
      }
    }
  });
});

it('has twelve ordered dates before Ryanna and five distinct twists', () => {
  expect(roomStages).toHaveLength(12);
  expect(list.at(-1)).toMatchObject({ id: 'ryanna', order: finalOrder, reach: true });
  expect(list.map((stage) => stage.order)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
  expect(roomStages.slice(-5).map((stage) => stage.twist)).toEqual(['salsa', 'kitchen', 'drill', 'stream', 'detail']);
  expect(roomStages.every((stage) => dates[stage.id])).toBe(true);
});

describe('difficulty curve', () => {
  it('husbands get faster or sharper and dates get shorter as stages go on', () => {
    for (let i = 1; i < list.length; i++) {
      const threat = (stage: StageData) => Math.max(...(stage.husbands ?? [stage.husband]).map((h) =>
        h.speed / 100 + h.coneRange / 300 + h.coneAngle / 80 + h.hearing + h.paranoia - h.checkEvery / 10));
      expect(threat(list[i]), `${list[i].id} should be harder`).toBeGreaterThanOrEqual(threat(list[i - 1]) - 0.05);
      expect(list[i].datePhase).toBeLessThanOrEqual(list[i - 1].datePhase);
    }
  });
});
