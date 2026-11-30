export function chaseOutcome(ms: number, unseen: number, tagged: boolean, exit: boolean) {
  if (exit || (ms >= 6000 && unseen >= 3000)) return 'escaped';
  if ((ms >= 950 && tagged) || ms >= 12_000) return 'tagged';
  return 'running';
}
