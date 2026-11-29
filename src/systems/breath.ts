export type BreathPhase = 'ready' | 'hold' | 'release' | 'success' | 'found';

export function breathWindow(security: number, stealth: number) {
  return {
    readyMs: 950,
    suspicionMs: 2800 - security * 150 - stealth * 50,
    lungMs: 2850 + security * 75 + stealth * 45,
  };
}

export function breathPhase(
  window: ReturnType<typeof breathWindow>, promptMs: number, heldMs: number | null, holding: boolean,
): BreathPhase {
  if (heldMs === null) return promptMs >= window.readyMs ? 'found' : 'ready';
  if (heldMs >= window.lungMs) return 'found';
  if (!holding) return heldMs >= window.suspicionMs ? 'success' : 'found';
  return heldMs >= window.suspicionMs ? 'release' : 'hold';
}
