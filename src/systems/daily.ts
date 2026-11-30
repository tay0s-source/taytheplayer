import type { StageData } from '../data/types';
import { roomEvents, type RoomEvent } from './events';

export const modifiers = {
  dark: 'Lamps broken', creaky: 'Creaky everywhere', early: 'Husband home from the start', double: 'Double STYLE',
} as const;
export interface DailyChallenge {
  day: string;
  seed: number;
  layout: string;
  personality: string;
  events: RoomEvent[];
  modifier: keyof typeof modifiers;
}
export interface DailyBest { style: number; timeSec: number }
export function dailyDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
export function dailySeed(day: string) {
  return [...day].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261);
}
export function generateDaily(day: string, stages: readonly StageData[], seed = dailySeed(day)): DailyChallenge {
  let state = seed;
  const pickIndex = (size: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 0x100000000 * size);
  };
  const layout = stages[pickIndex(stages.length)].id;
  const personality = stages[pickIndex(stages.length)].id;
  const pool = Object.keys(roomEvents) as RoomEvent[];
  const count = 1 + pickIndex(2);
  const events = Array.from({ length: count }, () => pool.splice(pickIndex(pool.length), 1)[0]);
  const rules = Object.keys(modifiers) as DailyChallenge['modifier'][];
  return { day, seed, layout, personality, events, modifier: rules[pickIndex(rules.length)] };
}
export function dailyStage(challenge: DailyChallenge, stages: readonly StageData[]): StageData {
  const stage = stages.find((s) => s.id === challenge.layout)!;
  const { spawn, patrol } = stage.husband;
  const profile = stages.find((s) => s.id === challenge.personality)!;
  const { routines: _routines, ...personality } = profile.husband;
  const { width, height } = stage.room;
  return {
    ...stage, husbands: undefined, twist: undefined, rival: false, events: challenge.events, challenges: [],
    room: challenge.modifier === 'creaky'
      ? { ...stage.room, creaky: [{ x: 0, y: 0, w: width, h: height }] } : stage.room,
    datePhase: challenge.modifier === 'early' ? 0 : stage.datePhase,
    arrivalCues: challenge.modifier === 'early' ? [] : profile.arrivalCues,
    husband: { ...personality, spawn, patrol },
  };
}
export function recentDays(day: string) {
  const date = new Date(day + 'T12:00:00');
  return Array.from({ length: 7 }, () => {
    const next = dailyDate(date);
    date.setDate(date.getDate() - 1);
    return next;
  });
}
export function recordDaily(bests: Record<string, DailyBest>, day: string, run: DailyBest) {
  const best = bests[day];
  const result = { style: Math.max(best?.style ?? 0, run.style), timeSec: Math.min(best?.timeSec ?? Infinity, run.timeSec) };
  return Object.fromEntries(Object.entries({ ...bests, [day]: result }).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7));
}
