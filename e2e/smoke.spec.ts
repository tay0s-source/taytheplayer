import { test, expect } from '@playwright/test';

const keys = ['Title', 'StageSelect', 'Wardrobe', 'Room', 'Dialogue', 'Escape', 'Results', 'Ryanna', 'Ending', 'Dance', 'Pause', 'Settings'];

test('every scene starts without errors', async ({ page }) => {
  const errors: string[] = [];
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }));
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

test('pause preserves the room, settings persist, and restart resets the stage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate(() => {
    const { scene } = (window as any).__game;
    scene.stop('Title');
    scene.start('Room', { stageId: 'stage2' });
  });
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Room'));
  await page.evaluate(() => { (window as any).__game.scene.getScene('Room').charm = 25; });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => {
    const { scene } = (window as any).__game;
    return scene.isPaused('Room') && scene.isActive('Pause');
  });
  const time = await page.evaluate(() => (window as any).__game.scene.getScene('Room').elapsed);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Settings'));
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.settings')!)))
    .toEqual({ music: 0.9, sfx: 0.9, shake: false });
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Room').elapsed)).toBe(time);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Pause'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Room'));
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Room').charm)).toBe(25);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Pause'));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const { scene } = (window as any).__game;
    return scene.isActive('Room') && !scene.isActive('Pause');
  });
  expect(await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { stage: room.stage.id, charm: room.charm };
  })).toEqual({ stage: 'stage2', charm: 0 });
  expect(errors).toEqual([]);
});
