export const roomEvents = {
  pizza: { title: 'Pizza delivery at the door', icon: 'pizza', duration: 8000 },
  pet: { title: 'A pet is on the loose', icon: 'paw', duration: 9500 },
  neighbor: { title: 'The neighbor wants a word', icon: 'door', duration: 6500 },
  flicker: { title: 'Power flicker', icon: 'lamp', duration: 5000 },
  speaker: { title: 'His friend called on speaker', icon: 'phone', duration: 8500 },
} as const;

export type RoomEvent = keyof typeof roomEvents;
export interface ScheduledEvent { kind: RoomEvent; at: number }

/** Stable PRNG that only advances while building an attempt's schedule. */
export function scheduleEvents(pool: readonly RoomEvent[], seed: number, earliest = 20_000, requiredCount?: number): ScheduledEvent[] {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const remaining = [...new Set(pool)];
  const count = Math.min(requiredCount ?? Math.floor(random() * 3), remaining.length);
  const schedule: ScheduledEvent[] = [];
  let at = Math.max(20_000, earliest);
  for (let i = 0; i < count; i++) {
    const [kind] = remaining.splice(Math.floor(random() * remaining.length), 1);
    at += Math.floor(random() * 12_000);
    schedule.push({ kind, at });
    at += roomEvents[kind].duration + 8000;
  }
  return schedule;
}
