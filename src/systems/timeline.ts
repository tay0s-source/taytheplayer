import { difficulty, type Difficulty } from './difficulty';
import type { Vec } from './detection';

export type PhaseKind = 'arrival' | 'dinner' | 'tv' | 'shower' | 'check' | 'patrol' | 'nap';
export interface Phase {
  kind: PhaseKind;
  seconds: number;
  point?: Vec;
  facing?: Vec;
}

export interface Opportunity extends Vec {
  id: string;
  label: string;
  hint: string;
  cutaway: string;
  before: PhaseKind;
  when: PhaseKind;
  effect: 'away' | 'nap' | 'pet';
  seconds: number;
}

export const phaseLabels: Record<PhaseKind, string> = {
  arrival: 'Arrival', dinner: 'Kitchen', tv: 'TV time', shower: 'Shower', check: 'Bedtime check', patrol: 'Patrol', nap: 'Napping',
};

export function phaseDuration(phase: Phase, mode: Difficulty) {
  const speed = difficulty[mode].husbandSpeed;
  return phase.seconds * 1000 / (phase.kind === 'shower' ? speed : 2 - speed);
}

export function schedule(timeline: readonly Phase[], sinceArrival: number, mode: Difficulty) {
  if (sinceArrival < 0) return { index: -1, current: undefined, next: timeline[0], remaining: -sinceArrival };
  let elapsed = sinceArrival;
  for (let index = 0; index < timeline.length; index++) {
    const current = timeline[index];
    const duration = phaseDuration(current, mode);
    if (elapsed < duration) return { index, current, next: timeline[index + 1], remaining: duration - elapsed };
    elapsed -= duration;
  }
  return { index: timeline.length, current: undefined, next: undefined, remaining: 0 };
}

export function opportunityReady(timeline: readonly Phase[], opportunity: Opportunity, index: number) {
  const opens = timeline.findIndex((phase) => phase.kind === opportunity.before);
  const closes = timeline.findIndex((phase) => phase.kind === opportunity.when);
  return opens >= 0 && closes > opens && index >= opens && index < closes;
}

export type Playstyle = 'Ghost' | 'Smooth Talker' | 'Mastermind' | 'Wingwoman';
export function playstyle(cover: number, bluffs: number, opportunities: number): Playstyle {
  if (opportunities && opportunities * 2 >= Math.max(cover, bluffs * 2)) return 'Mastermind';
  if (bluffs && bluffs * 2 >= cover) return 'Smooth Talker';
  return cover ? 'Wingwoman' : 'Ghost';
}

