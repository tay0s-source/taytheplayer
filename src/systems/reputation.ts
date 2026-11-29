export const MAX_HEAT = 100;
export function changeHeat(heat: number, { closeCalls = 0, escapes = 0, alerts = 0, clean = false } = {}) {
  return Math.max(0, Math.min(MAX_HEAT, heat + closeCalls * 2 + escapes * 7 + alerts * 9 - (clean ? 14 : 0)));
}
export function paranoiaMultiplier(heat: number) {
  return 1 + Math.max(0, Math.min(MAX_HEAT, heat)) * 0.0025;
}
