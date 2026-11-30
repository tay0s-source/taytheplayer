export const challenges = {
  neverHide: { title: 'Never hide', cash: 30 },
  noThrows: { title: 'No throws', cash: 25 },
  underPar: { title: 'Under par', cash: 30 },
  noEscapes: { title: 'No escapes', cash: 30 },
  dancePerfect: { title: 'Dance perfect', cash: 55 },
  cuddleUnseen: { title: 'Cuddle unseen', cash: 45 },
  opportunist: { title: 'Opportunist', cash: 55 },
} as const;

export type Challenge = keyof typeof challenges;
export interface AttemptStats {
  hides: number;
  throws: number;
  timeSec: number;
  parSec: number;
  escapes: number;
  dancePerfect: boolean;
  cuddleCompleted: boolean;
  cuddleSeen: boolean;
  opportunist?: boolean;
}

export function completedChallenges(ids: readonly Challenge[], s: AttemptStats): Challenge[] {
  const met: Record<Challenge, boolean> = {
    neverHide: s.hides === 0, noThrows: s.throws === 0, underPar: s.timeSec < s.parSec,
    noEscapes: s.escapes === 0, dancePerfect: s.dancePerfect,
    cuddleUnseen: s.cuddleCompleted && !s.cuddleSeen,
    opportunist: s.opportunist === true,
  };
  return [...new Set(ids)].filter((id) => met[id]);
}

export const achievements = {
  practice: { title: 'Practice Makes Player', detail: 'Complete all ten lessons with Dre.' },
  solo: { title: 'Solo Act', detail: 'Clear a room without hiring a wingman.' },
  bestWingman: { title: 'Best Wingman', detail: 'Get ten assists from AI Dre across attempts.' },
  opportunist: { title: 'Opportunist', detail: 'Use every opportunity in one campaign room and clear it.' },
  wingman: { title: 'Two to Tango', detail: 'Clear a room with Dre as your wingman.' },
  rooftop: { title: 'First Light', detail: 'Earn 3 stars in each room and reach the good ending with Ryanna.' },
  smoothOperator: { title: 'Smooth Operator', detail: 'Earn 3 stars on every room stage in one difficulty.' },
  ghost: { title: 'Ghost', detail: 'Finish a stage without reaching Suspicious.' },
  ghostClear: { title: 'Gone Before He Got Home', detail: 'Fill charm and leave before he ever comes home.' },
  reformed: { title: 'Heartbreaker… reformed', detail: 'Reach the good ending with Ryanna.' },
} as const;

export type Achievement = keyof typeof achievements;

export function earnedAchievements(stageIds: readonly string[], starTables: readonly Record<string, number>[],
  ghost: boolean, goodEnding: boolean): Achievement[] {
  const earned: Achievement[] = [];
  if (stageIds.length && starTables.some((stars) => stageIds.every((id) => stars[id] === 3))) earned.push('smoothOperator');
  if (ghost) earned.push('ghost');
  if (goodEnding) earned.push('reformed');
  return earned;
}
