export type PanicAction = 'vault' | 'hide' | 'phone' | 'throw' | 'cover';
export type PanicHistory = Partial<Record<PanicAction, number>>;

export function panicAction(history: PanicHistory, action: PanicAction, now: number) {
  history[action] = now;
  if (Object.values(history).filter((at) => now - at <= 4000).length < 3) return false;
  for (const key of Object.keys(history) as PanicAction[]) delete history[key];
  return true;
}
