import { test, expect } from './fixtures';

const keys = ['Title', 'StageSelect', 'Wardrobe', 'Room', 'Dialogue', 'Escape', 'Results', 'Ryanna', 'Ending',
  'Dance', 'Pause', 'Settings', 'Cutscene', 'Achievements', 'Gallery', 'SaveSlots', 'NewGame', 'Barber',
  'Skills', 'Phone', 'Daily', 'Photo', 'Credits', 'Rooftop'];

test('every scene starts without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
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

test('reset progress defaults to Cancel and returns from a paused stage to Title', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('taytheplayer.save.v1', JSON.stringify({ unlockedStage: 8, endingSeen: true }));
    localStorage.setItem('taytheplayer.settings', '{"music":0.3,"sfx":0.7,"shake":false}');
    localStorage.setItem('taytheplayer.muted', '1');
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.scene.isActive('Title'));
  const visibleText = (key: string, label: string) => page.waitForFunction(([key, label]) => {
    const scene = (window as any).__game.scene.getScene(key);
    return scene.scene.isActive() && scene.children.list.some((child: any) => child.text === label);
  }, [key, label]);
  const openReset = async () => {
    await visibleText('Settings', 'SETTINGS');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await visibleText('Settings', 'Erase this slot’s progress, skills, and photos?');
  };

  await page.keyboard.press('ArrowUp'); // Wrap past Daily Challenge to Settings.
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await openReset();
  await page.keyboard.press('Enter');
  await visibleText('Settings', 'SETTINGS');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!).endingSeen)).toBe(true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Title'));

  await page.evaluate(() => {
    const game = (window as any).__game;
    game.registry.set('ryanna', { trust: 93 });
    game.scene.stop('Title');
    game.scene.start('Room', { stageId: 'stage2' });
  });
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Room'));
  await page.keyboard.press('Escape');
  await visibleText('Pause', 'PAUSED');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await openReset();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await visibleText('Title', 'Progress reset');
  expect(await page.evaluate(() => {
    const game = (window as any).__game;
    return {
      save: localStorage.getItem('taytheplayer.save.slot.1'), settings: localStorage.getItem('taytheplayer.settings'),
      muted: localStorage.getItem('taytheplayer.muted'), ryanna: game.registry.has('ryanna'),
      stageOpen: game.scene.isActive('Room') || game.scene.isPaused('Room'),
    };
  })).toEqual({ save: null, settings: '{"music":0.3,"sfx":0.7,"shake":false}', muted: '1', ryanna: false, stageOpen: false });
});

test('every stage room loads and the husband arrives', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  for (let i = 1; i <= 12; i++) {
    const state = await page.evaluate(async (id) => {
      const g = (window as any).__game;
      g.scene.getScenes(true).forEach((s: any) => g.scene.stop(s.scene.key));
      g.scene.start('Room', { stageId: id, seed: 0 });
      await new Promise((r) => setTimeout(r, 200));
      const room = g.scene.getScene('Room');
      room.arrival.arrivalAt = 0;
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
    .toMatchObject({ music: 0.9, sfx: 0.9, shake: false, difficulty: 'Normal' });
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

test('title opens the new screens, switches slots, and replays gallery moments without changing the save', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('taytheplayer.save.slot.1', JSON.stringify({
      started: true, unlockedStage: 3, lastStage: 2, achievements: ['ghost'],
      gallery: { cuddles: ['stage1'], endings: { good: 95, quiet: 64 } },
    }));
  });
  await page.goto('/');
  const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
  const press = (key: string) => page.keyboard.press(key);
  await active('Title');
  await press('Enter');
  await active('StageSelect');
  expect(await page.evaluate(() => (window as any).__game.scene.getScene('StageSelect').sel)).toBe(1);
  await press('Enter');
  await active('Cutscene');
  await press('Escape');
  await active('Room');
  await page.evaluate(() => {
    const scenes = (window as any).__game.scene;
    scenes.stop('Room');
    scenes.start('Title');
  });
  await active('Title');
  for (let i = 0; i < 3; i++) await press('ArrowDown');
  await press('Enter');
  await active('Achievements');
  await press('Escape');
  await active('Title');
  for (let i = 0; i < 4; i++) await press('ArrowDown');
  await press('Enter');
  await active('Gallery');
  const before = await page.evaluate(() => localStorage.getItem('taytheplayer.save.slot.1'));
  await press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Gallery').children.list.some((c: any) => c.depth === 50));
  await press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Gallery').children.list.some((c: any) => c.text === 'GALLERY'));
  await press('ArrowLeft'); // His side of the story
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Gallery').children.list.some((c: any) =>
    c.list?.some((child: any) => child.text === 'His side')))).toBe(true);
  await press('ArrowLeft'); // Photos
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Gallery').children.list.some((c: any) =>
    c.text === 'Saved Photo Mode snapshots appear here.'));
  await press('ArrowLeft');
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Gallery').children.list
    .some((c: any) => c.list?.some((child: any) => child.text === 'The Honest Ending   ·   Replay')))).toBe(true);
  await press('Enter');
  await active('Ending');
  await press('Escape');
  await active('Gallery');
  await press('ArrowDown');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Gallery').children.list
    .some((row: any) => row.list?.[2]?.text === 'The Quiet Ending   ·   Replay' && row.list[1].alpha === 1));
  await press('Enter');
  await active('Ending');
  await press('Escape');
  await active('Gallery');
  expect(await page.evaluate(() => localStorage.getItem('taytheplayer.save.slot.1'))).toBe(before);
  await press('Escape');
  await active('Title');
  await press('ArrowDown');
  await press('ArrowDown');
  await press('Enter');
  await active('SaveSlots');
  await press('ArrowDown');
  await press('Enter');
  expect(await page.evaluate(() => localStorage.getItem('taytheplayer.activeSlot'))).toBe('2');
  await press('Escape');
  await active('Title');
  await press('Enter');
  await active('NewGame');
});

test.describe('touch gameplay', () => {
  test.use({ hasTouch: true, viewport: { width: 1280, height: 720 } });

  test('joystick, room actions, settings, and minigames accept touch input', async ({ page, context }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
    const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
    const touch = await context.newCDPSession(page);
    const startTouch = (x: number, y: number) => touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x, y }],
    });
    const endTouch = () => touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await active('Title');
    await page.evaluate(() => {
      const scenes = (window as any).__game.scene;
      scenes.stop('Title');
      scenes.start('Room', { stageId: 'stage1', seed: 0 });
    });
    await active('Room');
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').touch.visible);
    await page.getByRole('button', { name: 'Got it', exact: true }).tap();

    await page.getByRole('button', { name: 'Sneak', exact: true }).tap();
    await page.getByRole('button', { name: 'Run', exact: true }).tap();
    await startTouch(170, 560);
    await page.waitForFunction(() => {
      const room = (window as any).__game.scene.getScene('Room');
      return room.tay.moving && room.tay.mode === 'run';
    });
    await endTouch();
    await page.waitForFunction(() => !(window as any).__game.scene.getScene('Room').tay.moving);

    await page.getByRole('button', { name: 'Pause', exact: true }).tap();
    await active('Pause');
    await page.getByRole('button', { name: 'Settings', exact: true }).tap();
    await active('Settings');
    await page.getByRole('button', { name: 'Text size Normal' }).tap();
    const settingsTitle = (title: string) => page.waitForFunction((text) => (window as any).__game.scene.getScene('Settings')
      .children.list.some((child: any) => child.text === text), title);
    await page.getByRole('button', { name: 'Key bindings', exact: true }).tap();
    await settingsTitle('KEY BINDINGS');
    await page.getByRole('button', { name: 'Use' , exact: true }).tap();
    await settingsTitle('USE');
    await page.getByRole('button', { name: 'R', exact: true }).tap();
    await settingsTitle('KEY BINDINGS');
    await page.getByRole('button', { name: 'Back', exact: true }).tap();
    await settingsTitle('SETTINGS');
    await page.getByRole('button', { name: 'Back', exact: true }).tap();
    await active('Pause');
    await page.getByRole('button', { name: 'Resume', exact: true }).tap();
    await active('Room');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.settings')!)))
      .toMatchObject({ largeText: true, bindings: { use: 'R' } });

    await page.evaluate(() => {
      const room = (window as any).__game.scene.getScene('Room');
      room.arrival.arrivalAt = 1e12;
      room.tay.body.reset(room.woman.x, room.woman.y + 60);
    });
    await page.getByRole('button', { name: 'Talk', exact: true }).tap();
    await active('Dialogue');
    const top = await page.evaluate(() => (window as any).__game.scene.getScene('Dialogue').panelY);
    await tap(640, top + 78);
    await tap(640, top + 145);
    await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Room').charm)).toBeGreaterThan(0);
    await tap(116, top + 241);
    await page.waitForFunction(() => !(window as any).__game.scene.isActive('Dialogue'));

    await page.evaluate(() => { (window as any).__game.scene.getScene('Room').talkReadyAt = 0; });
    await page.keyboard.press('KeyR');
    await active('Dialogue');
    const nextTop = await page.evaluate(() => (window as any).__game.scene.getScene('Dialogue').panelY);
    await tap(116, nextTop + 241);
    await page.waitForFunction(() => !(window as any).__game.scene.isActive('Dialogue'));

    await page.evaluate(() => {
      const room = (window as any).__game.scene.getScene('Room');
      room.breath.start(3, 5, (success: boolean) => room.registry.set('touchBreathPassed', success));
    });
    await startTouch(640, 360);
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').breath.title.text === 'BREATHE! Release now');
    await endTouch();
    await page.waitForFunction(() => (window as any).__game.registry.get('touchBreathPassed') === true);

    await page.evaluate(() => (window as any).__game.scene.getScene('Room').startDance(20));
    await active('Dance');
    await page.evaluate(() => { (window as any).__game.scene.getScene('Dance').elapsed = 1070; });
    await tap(529, 525);
    await page.waitForFunction(() => {
      const grade = (window as any).__game.scene.getScene('Dance').grades[0];
      return grade === 'Perfect' || grade === 'Good';
    });

    await page.evaluate(() => {
      const room = (window as any).__game.scene.getScene('Room');
      room.husband.arrive(room.time.now);
      room.caught('spotted');
      room.chase.elapsed = 12001;
    });
    await active('Escape');
    await tap(640, 318);
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Escape').phase === 'mash');
    for (let i = 0; i < 12; i++) await tap(640, 499);
    await page.waitForFunction(() => (window as any).__game.scene.getScene('Escape').phase === 'result');
    expect(errors).toEqual([]);
  });
});
