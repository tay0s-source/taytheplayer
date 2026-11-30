import { expect, test } from './fixtures';

test('map and Wardrobe open Skills, and the phone reads texts and returns to the paused room', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('taytheplayer.save.slot.1', JSON.stringify({
      started: true, unlockedStage: 2, lastStage: 1, stageStars: { stage1: 3 }, lifetimeStyle: 450,
    }));
  });
  await page.goto('/');
  const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
  await active('Title');
  await page.keyboard.press('Enter');
  await active('StageSelect');
  await page.keyboard.press('KeyS');
  await active('Skills');
  await page.keyboard.press('Enter');
  const slot = () => page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!));
  await expect.poll(async () => (await slot()).skills.smooth).toBe(1);
  await page.keyboard.press('Escape');
  await active('StageSelect');
  await page.keyboard.press('KeyW');
  await active('Wardrobe');
  await page.keyboard.press('KeyK');
  await active('Skills');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot()).skills.smooth).toBe(0);
  await page.keyboard.press('Escape');
  await active('Wardrobe');
  await page.keyboard.press('Escape');
  await active('StageSelect');
  await page.keyboard.press('Enter');
  await active('Cutscene');
  await page.keyboard.press('Escape');
  await active('Room');
  await page.keyboard.press('KeyF');
  await active('Phone');
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.isPaused('Room'))).toBe(true);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot()).readMessages).toContain('hint-1');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot()).readMessages).toContain('jasmine');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Phone').children.list.some((c: any) => c.text === 'TAY’S PHONE'));
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Phone').children.list
    .some((card: any) => card.list?.[2]?.text === 'Closet' && card.list[1].alpha === 1));
  await page.keyboard.press('Enter');
  await active('Wardrobe');
  await page.keyboard.press('Escape');
  await active('Phone');
  await page.keyboard.press('Escape');
  await active('Room');
  expect(errors).toEqual([]);
});

test('starts Dre from the map and captures a frozen room photo', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => localStorage.setItem('taytheplayer.save.slot.1', JSON.stringify({ started: true })));
  await page.goto('/');
  const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
  await active('Title');
  await page.keyboard.press('Enter');
  await active('StageSelect');
  await page.keyboard.press('KeyV');
  await active('Wingman');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await active('StageSelect');
  await page.keyboard.press('Enter');
  await active('Cutscene');
  await page.keyboard.press('Escape');
  await active('Room');
  const room = () => page.evaluate(() => {
    const r = (window as any).__game.scene.getScene('Room');
    return { dreX: r.dre.x, tayX: r.tay.x, elapsed: r.elapsed, hud: r.cameras.getCamera('Room UI').visible };
  });
  const before = await room();
  await page.keyboard.down('KeyL');
  await expect.poll(async () => (await room()).dreX).toBeGreaterThan(before.dreX + 20);
  await page.keyboard.up('KeyL');
  expect((await room()).tayX).toBe(before.tayX);
  await page.keyboard.press('Escape');
  await active('Pause');
  const stopped = (await room()).elapsed;
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await active('Photo');
  expect(await room()).toMatchObject({ elapsed: stopped, hud: false });
  const zoom = () => page.evaluate(() => (window as any).__game.scene.getScene('Room').cameras.main.zoom);
  const originalZoom = await zoom();
  await page.mouse.move(640, 350);
  await page.mouse.wheel(0, -140);
  await expect.poll(zoom).toBeGreaterThan(originalZoom);
  await page.mouse.click(500, 32); // Noir
  await page.mouse.click(861, 32); // Heart
  await page.mouse.click(640, 350);
  const downloaded = page.waitForEvent('download');
  await page.keyboard.press('KeyS');
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/^taytheplayer-\d{4}-\d{2}-\d{2}\.png$/);
  expect(await file.failure()).toBeNull();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!).photos[0]?.jpeg))
    .toMatch(/^data:image\/jpeg;base64,/);
  const thumbnailColors = await page.evaluate(async () => {
    const image = new Image();
    image.src = JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!).photos[0].jpeg;
    await image.decode();
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, image.width, image.height);
    return new Set(Array.from(data).filter((_, i) => i % 4 === 0)).size;
  });
  expect(thumbnailColors).toBeGreaterThan(16);
  expect((await room()).elapsed).toBe(stopped);
  await page.keyboard.press('Escape');
  await active('Pause');
  expect(await room()).toMatchObject({ elapsed: stopped, hud: true });
  expect(await zoom()).toBeCloseTo(originalZoom);
  await page.keyboard.press('Escape');
  await active('Room');
  await page.evaluate(() => {
    const r = (window as any).__game.scene.getScene('Room');
    r.win(r.stage.room.exits[0]);
  });
  await active('Results');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!).achievements)).toContain('wingman');
  expect(errors).toEqual([]);
});

test('runs today’s seeded room and saves daily results independently', async ({ page }) => {
  await page.goto('/');
  const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
  await active('Title');
  await page.keyboard.press('KeyD');
  await active('Daily');
  await page.keyboard.press('Enter');
  await active('Room');
  const challenge = await page.evaluate(() => {
    const r = (window as any).__game.scene.getScene('Room');
    const daily = r.attempt.daily;
    r.style = 75;
    r.elapsed = 31000;
    r.win(r.stage.room.exits[0]);
    return daily;
  });
  await active('Daily');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!));
  expect(save.daily[challenge.day]).toEqual({ style: 75, timeSec: 31 });
  expect(save.stageStars).toEqual({});
  await page.keyboard.press('Enter');
  await active('Room');
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('Room').attempt.daily)).toEqual(challenge);
});
