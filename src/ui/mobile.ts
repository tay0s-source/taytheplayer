import type Phaser from 'phaser';
import { hasNativeTouch, mountMobileMenus } from './mobileMenus';

export function setupMobile(game: Phaser.Game) {
  if (!hasNativeTouch()) return;
  const rotate = document.querySelector<HTMLElement>('#rotate-phone')!;
  const landscape = matchMedia('(orientation: landscape)');
  let continued = false;
  const sync = () => { rotate.hidden = landscape.matches || continued; };
  landscape.addEventListener('change', sync);
  rotate.querySelector('button')!.addEventListener('click', () => {
    continued = true;
    sync();
  });
  sync();
  document.addEventListener('touchend', () => {
    const fullscreen = document.fullscreenElement
      ? Promise.resolve()
      : document.documentElement.requestFullscreen?.().catch(() => {}) ?? Promise.resolve();
    void fullscreen.then(() => {
      const orientation = screen.orientation as ScreenOrientation & { lock?(mode: string): Promise<void> };
      return orientation?.lock?.('landscape').catch(() => {});
    });
  }, { once: true, passive: true, capture: true });
  mountMobileMenus(game);
}
