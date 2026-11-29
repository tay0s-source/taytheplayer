import { test, expect } from '@playwright/test';

const keys = ['Title', 'StageSelect', 'Wardrobe', 'Room', 'Dialogue', 'Escape', 'Results', 'Ryanna', 'Ending'];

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

test('every stage room loads and the husband arrives', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  for (let i = 1; i <= 7; i++) {
    const state = await page.evaluate(async (id) => {
      const g = (window as any).__game;
      g.scene.getScenes(true).forEach((s: any) => g.scene.stop(s.scene.key));
      g.scene.start('Room', { stageId: id });
      await new Promise((r) => setTimeout(r, 200));
      const room = g.scene.getScene('Room');
      room.husband.arriveAt = 0;
      await new Promise((r) => setTimeout(r, 400));
      return { stage: room.stage.id, husband: room.husband.state };
    }, `stage${i}`);
    expect(state.stage).toBe(`stage${i}`);
    expect(state.husband).not.toBe('away');
  }
  expect(errors).toEqual([]);
});
