import type { Choice, StageData } from '../data/types';

export type Mood = 'happy' | 'bored' | 'annoyed' | 'nervous';
export type Tone = 'funny' | 'sweet' | 'bold' | 'calm';
export interface SocialState { streak: number; lastCharm: number; idle: number; annoyedUntil: number }
export const startSocial = (): SocialState => ({ streak: 0, lastCharm: 0, idle: 0, annoyedUntil: 0 });
export function moodFor(state: SocialState, now: number, nearThreat: boolean): Mood {
  if (nearThreat) return 'nervous';
  if (now < state.annoyedUntil) return 'annoyed';
  return state.idle >= 16_000 ? 'bored' : 'happy';
}
export function updateSocial(state: SocialState, now: number, delta: number, hiding: boolean, spotted: boolean) {
  state.idle = hiding ? state.idle + delta : 0;
  if (spotted || now - state.lastCharm >= 30_000) state.streak = 0;
}
export const comboFor = (streak: number) => streak >= 5 ? 2 : streak >= 4 ? 1.5 : streak >= 3 ? 1.2 : 1;
export function comboAction(state: SocialState, charm: number, now: number) {
  if (charm < 0) {
    state.streak = 0;
    state.annoyedUntil = now + 9000;
  } else if (charm > 0) {
    state.lastCharm = now;
    state.idle = 0;
    state.streak++;
  }
  return comboFor(state.streak);
}
export function dialogueCharm(choice: Choice, mood: Mood) {
  const favored: Record<Mood, Tone[]> = {
    happy: ['sweet', 'funny'], bored: ['funny', 'bold'], annoyed: ['sweet', 'calm'], nervous: ['calm'],
  };
  if (!choice.tone || choice.charm <= 0 || mood === 'happy') return choice.charm;
  return Math.round(choice.charm * (favored[mood].includes(choice.tone) ? 1.2 : 0.7));
}
export const patienceFactor = (mood: Mood) => ({ happy: 1, bored: 1.1, annoyed: 1.35, nervous: 1.2 })[mood];

export type GossipKind = 'clean' | 'alerts' | 'escapes' | 'evidence' | 'lies' | 'ally' | 'sabotage';
export interface Gossip { order: number; kind: GossipKind }
export const gossipText: Record<GossipKind, string> = {
  clean: 'Tay got out without making a scene.',
  alerts: 'Someone heard Tay set off the whole apartment.',
  escapes: 'A witness says Tay dove out feet first.',
  evidence: 'Tay left a little too much behind.',
  lies: 'Tay gave a story with several different endings.',
  ally: 'Smooth Steve says Tay shared the spotlight.',
  sabotage: 'Smooth Steve says Tay sold him out.',
};
export function makeGossip(order: number, alerts: boolean, escapes: number, left: number, lies: number, rival?: 'ally' | 'sabotage') {
  const kinds: GossipKind[] = [];
  if (alerts) kinds.push('alerts');
  if (escapes) kinds.push('escapes');
  if (left) kinds.push('evidence');
  if (lies) kinds.push('lies');
  if (!alerts && !escapes && !lies) kinds.unshift('clean');
  if (rival) kinds.push(rival);
  return kinds.map((kind) => ({ order, kind }));
}
export function historyFor(entries: Gossip[], order: number) {
  const earlier = [...new Map(entries.filter((entry) => entry.order < order)
    .map((entry) => [entry.order + ':' + entry.kind, entry])).values()];
  const good = earlier.filter((entry) => entry.kind === 'clean' || entry.kind === 'ally').length;
  const bad = earlier.length - good;
  return { trust: Math.max(-8, Math.min(8, good * 2 - bad)), wary: Math.min(0.12, bad * 0.012), latest: earlier.at(-1)?.kind };
}
export function recordGossip(previous: Gossip[], fresh: Gossip[]) {
  return [...previous, ...fresh].slice(-64);
}

export interface NightVariant { phaseShift: number; securityShift: number; paranoia: number; delay: number; spot: string }
const defaultVariant: NightVariant = { phaseShift: 5, securityShift: -1, paranoia: 0.08, delay: -15, spot: 'underbed' };
export function secondVisit(stage: StageData): StageData {
  const remix = stage.night2 ?? defaultVariant;
  const profile = (husband: StageData['husband']) => ({
    ...husband, paranoia: Math.min(1, husband.paranoia + remix.paranoia), checkEvery: Math.max(3, husband.checkEvery - 1),
    personality: husband.personality + ' On guard after the last visit.',
  });
  const timeline = stage.timeline?.map((phase, index) => ({ ...phase, seconds: Math.max(4, phase.seconds + (index % 2 ? -1 : 1) * remix.phaseShift) }));
  const evidence = stage.evidence?.map((clue, index) => {
    const spot = stage.room.hidingSpots[(index + 2) % stage.room.hidingSpots.length];
    return clue.trigger === 'start' && spot ? { ...clue, x: spot.x, y: spot.y } : clue;
  });
  return {
    ...stage, datePhase: Math.max(30, stage.datePhase + remix.delay), husband: profile(stage.husband),
    husbands: stage.husbands?.map(profile), timeline, evidence,
    opportunities: stage.opportunities?.map((item, index) => ({
      ...item, seconds: Math.max(4, item.seconds + remix.phaseShift),
      x: stage.opportunities?.[stage.opportunities.length - index - 1].x ?? item.x,
      y: stage.opportunities?.[stage.opportunities.length - index - 1].y ?? item.y,
    })),
    room: { ...stage.room, hidingSpots: stage.room.hidingSpots.map((spot, i) => i === 0 || spot.id === remix.spot
      ? { ...spot, security: Math.max(1, Math.min(5, spot.security + remix.securityShift)) } : spot) },
  };
}
