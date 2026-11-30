import { settings } from './settings';

export function lowGraphics() {
  if (settings.graphics !== 'Auto') return settings.graphics === 'Low';
  if (typeof navigator === 'undefined') return false;
  const smallTouch = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 540;
  return smallTouch || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
}
