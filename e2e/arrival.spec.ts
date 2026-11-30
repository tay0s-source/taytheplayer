import { writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

test.describe.configure({ timeout: 60_000 });

async function apartment(page: Page, seed = 0) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  await page.evaluate((value) => {
    const { scene } = (window as any).__game;
    scene.stop('Title');
    scene.start('Room', { stageId: 'stage1', seed: value });
  }, seed);
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Room'));
}

test('Marcus arrives within 100 seconds on Normal with no stalls', async ({ page }) => {
  await apartment(page);
  const scheduled = await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.elapsed = room.arrival.arrivalAt - 500;
    return { at: room.arrival.arrivalAt, away: room.husband.offMap };
  });
  expect(scheduled.away).toBe(true);
  expect(scheduled.at).toBeLessThan(100_000);
  await page.waitForFunction(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return room.arrival.entered && !room.husband.offMap;
  }, undefined, { timeout: 5000 });
  const state = await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { elapsed: room.elapsed, stalls: room.arrival.stalls, mode: room.mode };
  });
  expect(state).toMatchObject({ stalls: 0, mode: 'Normal' });
  expect(state.elapsed).toBeLessThan(100_000);
});

test('warning cues fire in order and a stall delays the remaining cues and arrival', async ({ page }) => {
  await apartment(page);
  const clock = () => page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { chip: room.night.phaseText, notice: room.hud.notice, at: room.arrival.arrivalAt, away: room.husband.offMap };
  });
  const advance = (remaining: number) => page.evaluate((seconds) => {
    const room = (window as any).__game.scene.getScene('Room');
    room.elapsed = room.arrival.arrivalAt - seconds * 1000;
  }, remaining);
  expect(await clock()).toMatchObject({ chip: 'Date', away: true });
  const original = (await clock()).at;
  await advance(28);
  await expect.poll(clock).toMatchObject({ chip: 'He’s coming · 28s', notice: 'Leaving work 🚗', away: true });
  await writeFile('screenshots/33-warning.png', await page.locator('canvas').screenshot());
  await page.keyboard.press('KeyG');
  await page.keyboard.press('Digit3');
  await expect.poll(clock).toMatchObject({ at: original + 24_000, notice: expect.stringContaining('oat milk') });
  await expect.poll(clock, { timeout: 6000 }).toMatchObject({ notice: expect.stringContaining('Define fancy') });
  await advance(47);
  await expect.poll(clock).toMatchObject({ away: true });
  await advance(25);
  await expect.poll(clock).toMatchObject({ notice: 'Headlights sweep across the windows.' });
  await advance(12);
  await expect.poll(clock).toMatchObject({ notice: 'A ding in the hall. Footsteps outside.' });
  await advance(4);
  await expect.poll(clock).toMatchObject({ notice: 'Keys jingle at the door.', away: true });
  await advance(0);
  await expect.poll(clock).toMatchObject({ away: false });
});

test('a shut door blocks the husband’s sight until Tay opens it', async ({ page }) => {
  await apartment(page);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.arrival.arrivalAt = 0;
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').arrival.entered);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    const hall = room.doors.doors.find((door: any) => door.data.id === 'hall');
    room.husband.body.reset(hall.x + 49, hall.y);
    room.husband.path = [];
    room.husband.facing = room.husband.lookBase = Math.PI;
    room.tay.body.reset(hall.x - 49, hall.y);
  });
  const view = () => page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    const hall = room.doors.doors.find((door: any) => door.data.id === 'hall');
    return { open: hall.open, seen: room.husband.canSee(room.tay), prompt: room.promptText() };
  });
  await expect.poll(view).toEqual({ open: false, seen: false, prompt: 'E: Open door' });
  await page.waitForTimeout(1300);
  await page.locator('canvas').screenshot({ path: 'screenshots/34-door.png' });
  await page.keyboard.press('KeyE');
  await expect.poll(view).toMatchObject({ open: true, seen: true });
});

test('a prepared opportunity allows a Ghost clear through the pre-arrival charm cap', async ({ page }) => {
  await apartment(page);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    const exit = room.stage.room.exits[1];
    room.addCharm(100);
    if (room.charm !== 60) throw new Error("Expected the 60% cap");
    room.night.arm(room.night.chances[0]);
    room.addCharm(100);
    room.tay.body.reset(exit.x, exit.y);
  });
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Cutscene'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Room'));
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Results'));
  const result = await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!);
    const banner = (window as any).__game.scene.getScene('Results').children.list.some((item: any) => item.text === 'GHOST CLEAR');
    return { run: save.gallery.results.stage1, unlocked: save.achievements, banner };
  });
  expect(result.run).toMatchObject({ ghostClear: true, stars: 3, style: 80 });
  expect(result.run.cash).toBe(225 + 8 + 50 + result.run.challengeCash);
  expect(result.unlocked).toContain('ghostClear');
  expect(result.banner).toBe(true);
});

test('seeded surprises skip the first Apartment attempt and change later attempts', async ({ page }) => {
  await apartment(page, 20);
  const start = (stageId: string, seed: number) => page.evaluate(([id, value]) => {
    const { scene } = (window as any).__game;
    scene.stop('Room');
    scene.start('Room', { stageId: id, seed: value });
  }, [stageId, seed] as const);
  const state = () => page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { kind: room.arrival.surprise?.kind, sleeping: room.arrival.sleeping, friend: !!room.friend,
      notice: room.hud.notice, returning: room.arrival.returning, away: room.husband.offMap };
  });
  const advance = (ms: number) => page.evaluate((amount) => {
    const room = (window as any).__game.scene.getScene('Room');
    room.elapsed = room.arrival.arrivalAt + amount;
  }, ms);
  expect(await state()).toMatchObject({ kind: undefined, away: true });
  await start('stage1', 20); // Keys
  await expect.poll(state).toMatchObject({ kind: 'keys', away: true });
  await advance(0);
  await expect.poll(state).toMatchObject({ away: false });
  await advance(20_010);
  await expect.poll(state).toMatchObject({ returning: true, notice: expect.stringContaining('Forgot my keys') });
  await advance(0);
  await expect.poll(state).toMatchObject({ returning: false, notice: expect.stringContaining('He’s back') });

  await start('stage2', 20); // Friend
  await expect.poll(state).toMatchObject({ kind: 'friend', friend: false });
  await advance(0);
  await expect.poll(state).toMatchObject({ friend: true, notice: expect.stringContaining('brought a friend') });

  await start('stage3', 36); // Couch sleeper
  await expect.poll(state).toMatchObject({ kind: 'asleep', sleeping: true, away: false, notice: expect.stringContaining('Tiptoe') });
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.emitNoise(room.husband, 240);
  });
  await expect.poll(state).toMatchObject({ sleeping: false, notice: expect.stringContaining('He’s awake') });
});
