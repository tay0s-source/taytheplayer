export type BreathPhase = 'ready' | 'hold' | 'release' | 'success' | 'found';

export function breathWindow(security: number, stealth: number, windowScale = 1) {
  const suspicionMs = 2800 - security * 150 - stealth * 50;
  const lungMs = 2850 + security * 75 + stealth * 45;
  return {
    readyMs: 950 * windowScale,
    suspicionMs,
    lungMs: suspicionMs + (lungMs - suspicionMs) * windowScale,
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
