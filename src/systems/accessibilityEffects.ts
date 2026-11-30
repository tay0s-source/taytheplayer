import { settings } from './settings';

export function haptic(pattern: number | number[]) {
  if (settings.haptics && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) navigator.vibrate?.(pattern);
}

export class AutoPerformance {
  private slow = 0;
  low = false;

  update(delta: number) {
    if (this.low) return false;
    this.slow = delta > 24 ? this.slow + delta : 0;
    this.low = this.slow >= 3000;
    return this.low;
  }
}
