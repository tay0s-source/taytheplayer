import type { Convo, DialogueNode, PillowTalk } from '../data/types';
import { charmGain } from './charm';

export const CUDDLE_CHARM_REQUIRED = 50;
export const BED_CREAK_RADIUS = 180;

export function canCuddle({ charm, used, chase, reach }: {
  charm: number; used: boolean; chase: boolean; reach: boolean;
}): boolean {
  return charm >= CUDDLE_CHARM_REQUIRED && !used && !chase && !reach;
}

export function cuddleCharm(stat: number, perks: string[], boost = 1): number {
  return charmGain(25, stat, perks, boost);
}

export function cuddleTiming(bedMs: number, kissMs: number | null) {
  const creaks = Math.floor(bedMs / 1400) + 1;
  if (kissMs === null) return { creaks, cutawayAlpha: 0, finished: false };

  // Leave time for the heart burst, then fade through the cutaway in under two seconds.
  const elapsed = kissMs - 560;
  const duration = 1500;
  const fadeIn = elapsed / 250;
  const fadeOut = (duration - elapsed) / 300;
  return { creaks, cutawayAlpha: Math.max(0, Math.min(1, fadeIn, fadeOut)), finished: elapsed >= duration };
}

export function pillowTalkConvo(data: PillowTalk): Convo {
  const nodes: Record<string, DialogueNode> = {};
  for (const [i, turn] of data.turns.entries()) {
    const next = i + 1 === data.turns.length ? 'kiss' : String(i + 1);
    nodes[String(i)] = { text: turn.prompt, choices: turn.replies.map((text, j) => ({ text, charm: 0, next, pose: j ? 'spoon' : 'face' })) };
  }
  nodes.pose = { text: 'How should we get comfy?', choices: [
    { text: 'Spoon', charm: 0, next: '0', pose: 'spoon' },
    { text: 'Face to face', charm: 0, next: '0', pose: 'face' },
  ] };
  nodes.kiss = { text: 'This is nice. Can I kiss you?', choices: [
    { text: 'Share a kiss', charm: 0, next: null },
    { text: 'Share a kiss, then lights out', charm: 0, next: null, lightsOut: true },
  ] };
  return { id: 'pillow-talk', start: 'pose', nodes };
}
