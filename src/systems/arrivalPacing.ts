export const WARNING_CHARM = 35;
export const PRE_ARRIVAL_CHARM = 60;
export const MAX_STALL_SECONDS = 40;

export function stallSeconds(requested: number, total: number, attempts: number) {
  return Math.max(0, Math.min(requested, MAX_STALL_SECONDS - total, attempts === 0 ? 24 : MAX_STALL_SECONDS));
}

export function charmDuringArrival(value: number, entered: boolean, ghostRoute: boolean) {
  return Math.max(0, Math.min(value, entered || ghostRoute ? 100 : PRE_ARRIVAL_CHARM));
}
