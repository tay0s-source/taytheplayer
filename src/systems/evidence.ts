import { SUSPICIOUS_AT, type Vec } from './detection';

export const evidenceDetails = {
  letter: { label: 'love letter', mark: '♡', line: 'Who signed this with a tiny heart?' },
  food: { label: 'tasting plate', mark: '◆', line: 'I smell a second serving.' },
  glass: { label: 'second drink glass', mark: '♢', line: 'Did I set out two glasses?' },
  shoes: { label: 'shoes', mark: '⌁', line: 'Those are definitely not my shoes.' },
  cologne: { label: 'cologne cloud', mark: '≈', line: 'Since when did we switch to Eau de Dude?' },
  phone: { label: 'dropped phone charm', mark: '▣', line: 'Why is there a tiny phone charm on the floor?' },
  jacket: { label: 'jacket', mark: '◈', line: 'That jacket has never paid rent here.' },
  footprints: { label: 'wet footprints', mark: '⋮', line: 'Either we have a visitor or the rain has feet.' },
} as const;

export type EvidenceKind = keyof typeof evidenceDetails;
export type EvidenceTrigger = 'start' | 'task' | 'buzz' | 'cuddle' | 'trail';
export type EvidenceData = { kind: EvidenceKind; lifetime?: number } &
  ({ trigger: 'start'; x: number; y: number } | ({ trigger: Exclude<EvidenceTrigger, 'start'> } & Partial<Vec>));

export function noticingChance(personality: string, kind: EvidenceKind): number {
  const role = personality.toLowerCase();
  if (role.includes('chef') && (kind === 'cologne' || kind === 'food')) return 0.96;
  if (role.includes('detective')) return 0.92;
  if (role.includes('lazy')) return kind === 'glass' ? 0.74 : 0;
  if (role.includes('gym')) return kind === 'shoes' ? 0.92 : 0.22;
  if (role.includes('jealous')) return kind === 'cologne' ? 0.96 : 0.45;
  return role.includes('security') || role.includes('paranoid') ? 0.64 : 0.34;
}

/** Independent chance over a duration, with no dependence on frame rate. */
export function exposureChance(chancePerSecond: number, seconds: number) {
  return 1 - (1 - chancePerSecond) ** Math.max(0, seconds);
}

export const huntTriggered = (found: number) => found >= 3;
export const baselineFor = (found: number) => Math.min(SUSPICIOUS_AT + 13, Math.max(0, found) * 12);
export const searchInterval = (seconds: number, found: number) => seconds / (1 + Math.max(0, found) * 0.45);
export const decayToBaseline = (meter: number, decay: number, found: number) =>
  Math.max(baselineFor(found), meter - decay);

