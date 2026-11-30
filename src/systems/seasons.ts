import type { StageData } from '../data/types';

export const seasons = {
  valentine: { name: 'Valentine’s Night', accent: 0xff659f, prop: 'rose' },
  halloween: { name: 'Costume Party', accent: 0xffa847, prop: 'mask' },
  newYear: { name: 'New Year’s Eve', accent: 0xffdc82, prop: 'headset' },
} as const;
export type Season = keyof typeof seasons;

export function seasonOn(date: Date, enabled = true): Season | undefined {
  if (!enabled) return undefined;
  const month = date.getMonth(), day = date.getDate();
  if (month === 1 && day === 14) return 'valentine';
  if (month === 9 && day === 31) return 'halloween';
  if ((month === 11 && day === 31) || (month === 0 && day === 1)) return 'newYear';
}

export function seasonalRoom(stage: StageData, season: Season): StageData {
  const point = stage.room.hidingSpots[0] ?? stage.room.spawn;
  return {
    ...stage,
    props: [...(stage.props ?? []),
      ...(season === 'halloween' ? [{ ...stage.room.spawn, x: stage.room.spawn.x + 32, kind: 'pumpkin' as const }] : []),
      { x: point.x, y: point.y, kind: seasons[season].prop }],
    timeline: season === 'newYear' ? stage.timeline?.map((phase, i) => i === 0 ? { ...phase, seconds: Math.max(12, phase.seconds) } : phase) : stage.timeline,
    evidence: season === 'valentine' ? [...(stage.evidence ?? []), {
      kind: 'letter', trigger: 'start', x: stage.woman.x, y: stage.woman.y + 45,
    }] : stage.evidence,
  };
}

export function partyNoise(season: Season | undefined, homeTime: number) {
  return season === 'newYear' && homeTime >= 12_000 && homeTime < 23_000;
}
