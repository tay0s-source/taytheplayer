// Pure trust math for Ryanna's final chapter.
import type { Convo } from '../data/types';

export interface RyannaPart { type: 'dialogue' | 'stealth'; title: string; convo?: Convo; stageId?: string; intro?: string; scene?: string }
export interface RyannaData {
  startTrust: number;
  goodEndingTrust: number;
  stealthCleanBonus: number;
  bluffPenalty: number;
  distractPenalty: number;
  parts: RyannaPart[];
}

export const clampTrust = (t: number) => Math.max(0, Math.min(100, t));

/** Trust change from the stealth part: clean run is a bonus; bluffs and cheap tricks cost trust. */
export function stealthTrust(d: RyannaData, bluffs: number, distractions: number): number {
  if (!bluffs && !distractions) return d.stealthCleanBonus;
  return -(bluffs * d.bluffPenalty + distractions * d.distractPenalty);
}

/** Walk a convo picking choices with `pick` (index chooser) and sum the trust deltas. */
export function walkConvo(c: Convo, pick: (deltas: number[]) => number): number {
  let total = 0;
  let id: string | null = c.start;
  while (id) {
    const node: Convo['nodes'][string] = c.nodes[id];
    const i = pick(node.choices.map((ch) => ch.charm));
    total += node.choices[i].charm;
    id = node.choices[i].next;
  }
  return total;
}

export const isGoodEnding = (d: RyannaData, trust: number) => trust >= d.goodEndingTrust;
