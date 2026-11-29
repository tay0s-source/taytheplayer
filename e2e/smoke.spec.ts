import { test, expect } from '@playwright/test';

const keys = ['Title', 'StageSelect', 'Wardrobe', 'Room', 'Dialogue', 'Escape', 'Results', 'Ending'];

test('every scene starts without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  for (const key of keys) {
    const active = await page.evaluate(async (k) => {
      const g = (window as any).__game;
      g.scene.getScenes(true).forEach((s: any) => g.scene.stop(s.scene.key));
      g.scene.start(k);
      await new Promise((r) => setTimeout(r, 150));
      return g.scene.isActive(k);
    }, key);
    expect(active, key).toBe(true);
  }
  expect(errors).toEqual([]);
});
