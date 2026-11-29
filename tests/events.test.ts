import { describe, expect, it } from 'vitest';
import { roomEvents, scheduleEvents, type RoomEvent } from '../src/systems/events';

const pool = Object.keys(roomEvents) as RoomEvent[];

describe('room event scheduling', () => {
  it('produces stable, varied, non-overlapping schedules after the first 20 seconds', () => {
    const counts = new Set<number>();
    for (let i = 0; i < 120; i++) {
      const seed = Math.imul(i, 2_654_435_761);
      const schedule = scheduleEvents(pool, seed);
      expect(scheduleEvents(pool, seed)).toEqual(schedule);
      counts.add(schedule.length);
      expect(new Set(schedule.map(({ kind }) => kind)).size).toBe(schedule.length);
      schedule.forEach(({ kind, at }, index) => {
        expect(pool).toContain(kind);
        expect(at).toBeGreaterThanOrEqual(20_000);
        const previous = schedule[index - 1];
        if (previous) expect(at).toBeGreaterThanOrEqual(previous.at + roomEvents[previous.kind].duration);
      });
    }
    expect(counts).toEqual(new Set([0, 1, 2]));
  });

  it('handles limited pools and later arrivals', () => {
    const seed = 123456789;
    expect(scheduleEvents([], seed)).toEqual([]);
    const schedule = scheduleEvents(['pizza', 'pizza'], 1000, 50_000);
    expect(schedule).toHaveLength(1);
    expect(schedule[0].at).toBeGreaterThanOrEqual(50_000);
  });
});
