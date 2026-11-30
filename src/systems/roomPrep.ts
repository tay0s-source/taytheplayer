import type { StageData } from '../data/types';
import { noticingChance, evidenceDetails, type EvidenceKind } from './evidence';
import { believability, propNames, type PropKind } from './socialStealth';
import { phaseLabels } from './timeline';

export const prepOptions = {
  oil: { title: 'Oil the creak', cost: 35, description: 'Quiet one creaky door or floor.' },
  disguise: { title: 'Stash a disguise', cost: 45, description: 'Leave a delivery bag in the closet.' },
  hide: { title: 'Open a hiding spot', cost: 60, description: 'Unlock a second nook near the safest spot.' },
  decoy: { title: 'Plant a decoy phone', cost: 40, description: 'Ring a phone by the front door on demand.' },
} as const;
export type Prep = keyof typeof prepOptions;
export const INTEL_COST = 40;

export function prepareRoom(stage: StageData, prep: readonly Prep[]): StageData {
  if (!prep.length) return stage;
  const room = { ...stage.room };
  const props = [...(stage.props ?? [])];
  const closet = room.hidingSpots.find((spot) => /closet/i.test(spot.id + spot.label)) ?? room.hidingSpots[0];
  if (prep.includes('oil')) {
    const creak = room.doors.find((door) => door.creaky);
    if (creak) room.doors = room.doors.map((door) => door === creak ? { ...door, creaky: false } : door);
    else room.creaky = room.creaky?.slice(1);
  }
  if (closet && prep.includes('disguise')) props.push({ x: closet.x, y: closet.y, kind: 'pizza' });
  if (closet && prep.includes('hide')) room.hidingSpots = [...room.hidingSpots,
    { ...closet, x: room.spawn.x, y: room.spawn.y, id: 'prep-nook', label: 'Prepared nook', security: 4 }];
  return { ...stage, room, props };
}

export function intelCards(stage: StageData) {
  const roles = (stage.husbands ?? [stage.husband]).map((actor) => {
    const evidence = (Object.keys(evidenceDetails) as EvidenceKind[]).filter((kind) => noticingChance(actor.personality, kind) > 0.5);
    const props = (Object.keys(propNames) as PropKind[]).sort((a, b) =>
      believability(actor.personality, b, 0, 0) - believability(actor.personality, a, 0, 0)).slice(0, 3);
    return actor.name + ' · ' + actor.personality + '\nEvidence: ' + (evidence.map((kind) => evidenceDetails[kind].label).join(', ') || 'No clue stands out')
      + '\nBest cover: ' + props.map((prop) => propNames[prop]).join(', ');
  });
  return [
    ...roles,
    'Routine: ' + (stage.timeline ?? []).map((phase) => phaseLabels[phase.kind] + ' ' + phase.seconds + 's').join(' → '),
    'Openings: ' + (stage.opportunities ?? []).map((chance) => chance.hint).join(' '),
  ];
}
