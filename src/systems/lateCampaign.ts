import type { StageData } from '../data/types';
import { secondVisit } from './campaignExtras';

export type FinalChoice = 'quit' | 'honest';
export const finalPaths = {
  quit: { label: 'Quit the player life now', trust: 10, reply: 'I was tired of treating people like scores. I’m done with that.', line: 'I heard you walked away from the old game. Tell me what changed.' },
  honest: { label: 'Go as you are', trust: -7, reply: 'I chased the easy win. I’d rather tell you what I actually did.', line: 'I know your reputation, Tay. What are you ready to tell me yourself?' },
} as const;

export function smarterVisit(stage: StageData, loop: number) {
  const profile = (actor: StageData['husband']) => ({
    ...actor, checkEvery: Math.max(2, actor.checkEvery - loop), paranoia: Math.min(1, actor.paranoia + 0.04 * loop),
    speed: Math.round(actor.speed * (1 + Math.min(loop, 4) * 0.07)),
    patrol: [...actor.patrol.slice(loop % actor.patrol.length), ...actor.patrol.slice(0, loop % actor.patrol.length)],
  });
  const remix = secondVisit(stage);
  return { ...remix, husband: profile(remix.husband), husbands: remix.husbands?.map(profile),
    timeline: remix.timeline?.map((phase, index) => ({
      ...phase, seconds: Math.max(4, phase.seconds + (index % 2 ? -1 : 1) * (loop + 2)),
    })),
  };
}
