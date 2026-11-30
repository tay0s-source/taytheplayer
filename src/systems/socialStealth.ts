import scripts from '../data/bluffs-social.json';
import type { Convo } from '../data/types';
import type { Vec } from './detection';

export const propNames = {
  apron: 'the chef', toolbox: 'the plumber', gymBag: 'her personal trainer', clipboard: 'the building inspector',
  pizza: 'the delivery guy', brush: 'her art tutor', headset: 'the DJ', flowers: 'the florist', rose: 'the florist', mask: 'a party guest', pumpkin: 'the party decorator',
} as const;
export type PropKind = keyof typeof propNames;
export interface PropData extends Vec { kind: PropKind }
type SocialProfile = keyof typeof scripts.profiles;

export function socialProfile(personality: string): SocialProfile {
  const name = personality.toLowerCase();
  return (Object.keys(scripts.profiles) as SocialProfile[]).find((id) => name.includes(id)) ?? 'default';
}

export function believability(personality: string, prop: PropKind, encounters: number, clues: number) {
  const profile = scripts.profiles[socialProfile(personality)];
  const ratings: Partial<Record<PropKind, number>> = profile.props;
  return Math.max(0, Math.min(1, (ratings[prop] ?? profile.default) - encounters * 0.16 - clues * 0.07));
}

export function bluffOutcome(correct: number, rounds: number, trust: number) {
  const needed = Math.min(rounds, Math.max(1, Math.ceil(rounds * (1.1 - trust * 0.65))));
  return rounds >= 2 && correct >= needed;
}

export function bluffConversation(personality: string, prop: PropKind, encounters: number): Convo {
  const profile = socialProfile(personality);
  const questions = scripts.questions[prop === 'rose' ? 'flowers' : prop === 'mask' || prop === 'pumpkin' ? 'headset' : prop];
  const personal = scripts.profiles[profile].question;
  const rounds = profile === 'detective' || profile === 'security' || encounters > 0 ? 3 : 2;
  const ordered = rounds === 3 ? [questions[0], personal, questions[1]] : [questions[0], personal];
  const nodes: Convo['nodes'] = {};
  ordered.forEach((question, i) => {
    const answers = [question.right, ...question.wrong];
    const offset = (i + encounters + Object.keys(propNames).indexOf(prop)) % answers.length;
    nodes[String(i)] = {
      text: question.prompt.replace('{role}', propNames[prop]),
      choices: answers.map((_, j) => {
        const index = (j + offset) % answers.length;
        return { text: answers[index], charm: Number(index === 0), next: i + 1 < rounds ? String(i + 1) : null };
      }),
    };
  });
  return { id: 'social-bluff', start: '0', nodes };
}

export const bluffSuccessLine = (personality: string) => scripts.profiles[socialProfile(personality)].success;

