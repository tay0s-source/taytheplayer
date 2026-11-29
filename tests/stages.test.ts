import { describe, it, expect } from 'vitest';
import stages from '../src/data/stages.json';
import dialogue from '../src/data/dialogue.json';
import type { StageData, Convo } from '../src/data/types';
import { NavGrid } from '../src/systems/pathfinding';
import type { Rect, Vec } from '../src/systems/detection';

const list = stages as unknown as StageData[];
const convos = dialogue as unknown as Record<string, { convos: Convo[] }>;

function grid(s: StageData, pad: number) {
  const { width: W, height: H, wall: t } = s.room;
  const solids: Rect[] = [
    { x: 0, y: 0, w: W, h: t }, { x: 0, y: H - t, w: W, h: t }, { x: 0, y: 0, w: t, h: H }, { x: W - t, y: 0, w: t, h: H },
    ...s.room.furniture.filter((f) => f.type !== 'curtain'),
  ];
  return new NavGrid(W, H, 10, solids, pad);
}

describe.each(list.map((s) => [s.id, s] as const))('%s', (_id, s) => {
  it('has bed, closet, >=2 exits, >=4 rated hiding spots', () => {
    const types = s.room.furniture.map((f) => f.type);
    expect(types).toContain('bed');
    expect(types).toContain('closet');
    expect(s.room.exits.length).toBeGreaterThanOrEqual(2);
    expect(s.room.hidingSpots.length).toBeGreaterThanOrEqual(4);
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
      ['husband spawn', s.husband.spawn],
      ...s.room.hidingSpots.map((h) => [`spot ${h.id}`, h] as [string, Vec]),
      ...s.room.exits.map((e) => [`exit ${e.id}`, e] as [string, Vec]),
      ...s.husband.patrol.map((p, i) => [`patrol ${i}`, p] as [string, Vec]),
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

describe('difficulty curve', () => {
  it('husbands get faster or sharper and arrive no later as stages go on', () => {
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1].husband, b = list[i].husband;
      const threat = (h: typeof a) => h.speed / 100 + h.coneRange / 300 + h.coneAngle / 80 + h.hearing + h.paranoia - h.checkEvery / 10;
      expect(threat(b), `${list[i].id} should be harder`).toBeGreaterThanOrEqual(threat(a) - 0.05);
      expect(b.arriveAfter).toBeLessThanOrEqual(a.arriveAfter);
    }
  });
});
