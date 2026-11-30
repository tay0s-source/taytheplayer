import type { Challenge } from './challenges';

export const unlockSchedule = {
  doors: { stage: 3, title: 'Doors', tips: ['Press {use} to open or close a nearby door.', 'Press A to open or close a nearby door.', 'Tap the door action to open or close it.'] },
  phone: { stage: 3, title: 'Phone', tips: ['Press {phone} to silence a buzz or {hub} to open your phone.', 'Press LB to silence a buzz or View to open your phone.', 'Open More → Phone to silence a buzz or check your messages.'] },
  evidence: { stage: 3, title: 'Evidence', tips: ['Stand by a clue and press {use} to tidy it.', 'Stand by a clue and press A to tidy it.', 'Stand by a clue and tap Tidy.'] },
  ally: { stage: 4, title: 'Ask her', tips: ['Press {ally} to ask her for cover.', 'Press RB to ask her for cover.', 'Open More → Ask her to get cover.'] },
  dance: { stage: 4, title: 'Dance', tips: ['Pick a dance reply and match the arrow cues.', 'Pick a dance reply and match the cues on the D-pad.', 'Pick a dance reply and tap the matching lanes.'] },
  disguise: { stage: 5, title: 'Disguises and bluffs', tips: ['Press {use} to grab a prop, then choose a plausible story.', 'Press A to grab a prop, then choose a plausible story.', 'Tap Pick up by a prop, then choose a plausible story.'] },
  cuddle: { stage: 5, title: 'Cuddle', tips: ['At 50% charm, press {use} by the bed to invite her.', 'At 50% charm, press A by the bed to invite her.', 'At 50% charm, tap Cuddle by the bed.'] },
  opportunities: { stage: 6, title: 'Opportunities', tips: ['Check {hub} for hints and press {use} by the object in time.', 'Check your phone for hints and press A by the object in time.', 'Check More → Phone for hints and tap the object action in time.'] },
  dre: { stage: 6, title: 'Hire Dre', tips: ['Press V in the hallway to hire Dre for a room.', 'Press Y in the hallway to hire Dre for a room.', 'Tap Bring Dre? in the hallway to hire him for a room.'] },
  prep: { stage: 6, title: 'Room Prep and Intel', tips: ['Press P for Prep or I for Intel in the hallway.', 'Press LB for Prep or RB for Intel in the hallway.', 'Tap Prep or Intel on the hallway panel.'] },
  dates: { stage: 7, title: 'Date activities', tips: ['After arrival, press T near her to start an activity.', 'After arrival, press X near her to start an activity.', 'After arrival, tap the activity button when you’re near her.'] },
  combo: { stage: 7, title: 'Mood and combos', tips: ['Match her mood to build a charm streak. Press {throw} to throw a distraction.', 'Match her mood to build a charm streak. Press Y to throw a distraction.', 'Match her mood to build a charm streak. Tap More → Throw for a distraction.'] },
  rival: { stage: 8, title: 'Smooth Steve', tips: ['Get close and press {use} to talk to your rival.', 'Get close and press A to talk to your rival.', 'Get close and tap Talk to approach your rival.'] },
  events: { stage: 8, title: 'Random events', tips: ['Watch the HUD. A knock or a barking dog can change the night.', 'Watch the HUD. A knock or a barking dog can change the night.', 'Watch the room notices for surprise visitors and distractions.'] },
  night2: { stage: 8, title: 'Night 2', tips: ['Press N in the hallway to remix a room you’ve cleared.', 'Select a cleared room and press R3 to play Night 2.', 'Choose a cleared room and tap Night 2.'] },
} as const;

export type Unlock = keyof typeof unlockSchedule;
export type UnlockedSystems = ReadonlySet<Unlock>;
const systems = Object.keys(unlockSchedule) as Unlock[];

const practiceUnlocks: Partial<Record<number, readonly Unlock[]>> = {
  1: ['combo'],
  2: ['dates'],
  3: ['ally', 'doors'],
  4: ['ally', 'evidence', 'disguise'],
  6: ['doors'],
  7: ['disguise'],
};

interface UnlockContext {
  night2?: boolean;
  daily?: boolean;
  practiceLesson?: number;
}

export function unlockedSystems(save: { unlockedStage: number; ngPlus: number }, context: UnlockContext = {}): UnlockedSystems {
  if (context.practiceLesson !== undefined) return new Set(practiceUnlocks[context.practiceLesson]);
  const force = import.meta.env.DEV && typeof window !== 'undefined'
    && (window as Window & { __forceUnlocks?: boolean }).__forceUnlocks === true;
  if (force || save.ngPlus > 0 || context.night2 || context.daily) return new Set(systems);
  return new Set(systems.filter((id) => unlockSchedule[id].stage <= save.unlockedStage));
}

export function newUnlocks(stage: number, available: UnlockedSystems, seen: readonly Unlock[]) {
  return systems.filter((id) => unlockSchedule[id].stage === stage && available.has(id) && !seen.includes(id));
}

const challengeUnlocks: Partial<Record<Challenge, Unlock>> = {
  dancePerfect: 'dance', cuddleUnseen: 'cuddle', opportunist: 'opportunities', noThrows: 'combo',
};

export function availableChallenges(ids: readonly Challenge[] | undefined, available: UnlockedSystems) {
  return (ids ?? []).filter((id) => {
    const feature = challengeUnlocks[id];
    return !feature || available.has(feature);
  });
}
