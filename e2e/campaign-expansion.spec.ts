import { devices, type Page } from '@playwright/test';
import { test, expect } from './fixtures';

const active = (page: Page, key: string) =>
  expect.poll(() => page.evaluate(() => (window as any).__game?.scene.getScenes(true).map((scene: any) => scene.scene.key)),
    { message: key + ' should be active' }).toContain(key);

async function room(page: Page, stageId: string) {
  await page.evaluate((id) => {
    const game = (window as any).__game;
    game.scene.getScenes(true).forEach((scene: any) => game.scene.stop(scene.scene.key));
    game.scene.start('Room', { stageId: id, seed: 0 });
  }, stageId);
  await active(page, 'Room');
  await page.waitForFunction((id) => (window as any).__game.scene.getScene('Room').stage.id === id, stageId);
}

test('five new rooms load with their mechanics and distinct threat profiles', async ({ page }) => {
  await page.goto('/');
  await active(page, 'Title');
  const expected = [
    ['salsa', ['Rico']], ['kitchen', ['Bernard']], ['drill', ['Hank']],
    ['stream', ['Kenji']], ['detail', ['Grant', 'Vance']],
  ];
  for (let i = 0; i < expected.length; i++) {
    await room(page, 'stage' + (i + 8));
    await expect.poll(() => page.evaluate(() => {
      const run = (window as any).__game.scene.getScene('Room');
      return [run.twist.kind, run.threats.map((actor: any) => actor.cfg.name)];
    })).toEqual(expected[i]);
  }
  await page.evaluate(() => { (window as any).__game.scene.getScene('Room').arrival.arrivalAt = 0; });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').threats.every((actor: any) => !actor.offMap));
  await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    run.enterSpot(run.spots[0]);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').tay.hidden);
  const caughtBy = await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    const vance = run.threats[1];
    vance.current = run.inSpot;
    vance.path = [];
    vance.waitUntil = vance.now - 1;
    vance.runSearch(vance.now);
    run.breath.update(10_000);
    return run.chase?.pursuer.cfg.name;
  });
  expect(caughtBy).toBe('Vance');
});

test('active-room date, exit chase, results replay and a second visit', async ({ page }) => {
  await page.goto('/');
  await active(page, 'Title');
  await room(page, 'stage9');
  await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    run.arrival.arrivalAt = 0;
    run.tay.setPosition(run.woman.x, run.woman.y + 58);
  });
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Room').husband.offMap);
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => {
    const run = (window as any).__game.scene.getScene('Room');
    return run.date && !run.husband.offMap;
  });
  for (const key of ['Digit1', 'Digit2', 'Digit2', 'Digit1']) await page.keyboard.press(key);
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Room').charm)).toBeGreaterThan(0);
  await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    run.charm = 100;
    run.caught('spotted');
  });
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Room').chase);
  expect(await page.evaluate(() => (window as any).__game.scene.isActive('Escape'))).toBe(false);
  await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    const exit = run.stage.room.exits[0];
    run.tay.setPosition(exit.x, exit.y);
  });
  await active(page, 'Results');
  await page.keyboard.press('KeyR');
  await active(page, 'Replay');
  await page.keyboard.press('Escape');
  await active(page, 'Results');
  await page.keyboard.press('Enter');
  await active(page, 'StageSelect');
  await page.evaluate(() => {
    const hub = (window as any).__game.scene.getScene('StageSelect');
    hub.sel = 8;
    hub.refresh();
  });
  await page.keyboard.press('KeyN');
  await active(page, 'Cutscene');
  await page.keyboard.press('Escape');
  await active(page, 'Room');
  const remixed = await page.evaluate(() => {
    const run = (window as any).__game.scene.getScene('Room');
    return { visit: run.attempt.night2, mood: run.husband.cfg.personality };
  });
  expect(remixed.visit).toBe(true);
  expect(remixed.mood).toContain('On guard');
});

test.describe('mobile hallway and new room', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['Pixel 7 landscape'];
  test.use(phone);

  test('walks to a door, switches list view and captures touch play', async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      localStorage.setItem('taytheplayer.save.v1', JSON.stringify({
        started: true, unlockedStage: 9, lastStage: 8, stageStars: Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['stage' + (i + 1), 3])),
      }));
      localStorage.setItem('taytheplayer.settings', JSON.stringify({ oneThumb: true, largeTouch: true, autoSneak: true }));
    });
    await page.goto('/');
    await active(page, 'Title');
    await page.getByRole('button', { name: 'CONTINUE', exact: true }).tap();
    await active(page, 'StageSelect');
    await expect(page.getByRole('button', { name: 'The Salsa Loft', exact: true })).toBeVisible();
    await page.screenshot({ path: 'screenshots/36-mobile-hallway.png' });
    await page.getByRole('button', { name: 'List view', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Hallway', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Hallway', exact: true }).tap();
    await page.getByRole('button', { name: 'The Rooftop Condo', exact: true }).tap();
    await expect.poll(() => page.evaluate(() => Math.round((window as any).__game.scene.getScene('StageSelect').hallway.tay.x))).toBe(764);
    await page.getByRole('button', { name: 'The Salsa Loft', exact: true }).tap();
    await page.getByRole('button', { name: 'Go', exact: true }).tap();
    await active(page, 'Cutscene');
    const skip = page.getByRole('button', { name: 'Skip', exact: true });
    await expect(skip).toBeVisible();
    await expect(async () => {
      if (await skip.isVisible()) await skip.tap({ timeout: 2000 });
      await expect.poll(() => page.evaluate(() => (window as any).__game.scene.isActive('Room')), { timeout: 1500 }).toBe(true);
    }).toPass({ timeout: 10_000 });
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').twist?.status.text.includes('beat'));
    await page.evaluate(() => {
      const run = (window as any).__game.scene.getScene('Room');
      run.tay.setPosition(720, 220);
    });
    await page.waitForFunction(() => {
      const run = (window as any).__game.scene.getScene('Room');
      return run.cameras.main.worldView.contains(720, 220);
    });
    const canvas = (await page.locator('canvas').boundingBox())!;
    const target = await page.evaluate(() => {
      const view = (window as any).__game.scene.getScene('Room').cameras.main.worldView;
      return { x: (770 - view.x) / view.width, y: (240 - view.y) / view.height };
    });
    await page.touchscreen.tap(canvas.x + target.x * canvas.width, canvas.y + target.y * canvas.height);
    await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Room').tay.x)).toBeGreaterThan(750);
    const controls = page.locator('.room-touch .touch-action');
    expect((await controls.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: 'screenshots/37-mobile-salsa.png' });
  });
});
