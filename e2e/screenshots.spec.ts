import { test, expect } from './fixtures';
import { writeFile } from 'node:fs/promises';

// Captures every scene into screenshots/ to review the look.
test('capture every scene', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => {
    localStorage.setItem('taytheplayer.save.v1', JSON.stringify({
      cash: 820, unlockedStage: 5, lifetimeStyle: 1200, skills: { smooth: 0, shadow: 1, escape: 1 }, repHeat: 36, stageStars: { stage1: 3, stage2: 2, stage3: 3, stage4: 1 },
      ownedOutfits: ['classic', 'suit'], equippedOutfit: 'suit', equippedAccessory: '',
      daily: { '2026-11-28': { style: 180, timeSec: 87 }, '2026-11-26': { style: 100, timeSec: 113 } },
      medals: { stage1: ['neverHide', 'noEscapes'] }, achievements: ['ghost'],
    }));
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  await page.waitForTimeout(2600); // Boot fonts + title intro

  const shot = async (name: string) => {
    const png = await page.evaluate(() => new Promise<string>((resolve, reject) => {
      const game = (window as any).__game;
      game.renderer.snapshot((frame?: HTMLImageElement) => {
        if (frame) resolve(frame.src.split(',')[1]);
        else reject(new Error('Could not capture the game canvas'));
      });
    }));
    await writeFile(`screenshots/${name}.png`, Buffer.from(png, 'base64'));
  };
  const run = (fn: string, wait = 600) =>
    page.evaluate(async ([code, ms]) => {
      const g = (window as any).__game;
      // eslint-disable-next-line no-new-func
      await new Function('g', `return (async () => { ${code} })()`)(g);
      await new Promise((r) => setTimeout(r, ms as number));
    }, [fn, wait]);
  const startOnly = (key: string, data = '{}') =>
    `g.scene.getScenes(false).filter(s => s.scene.isActive() || s.scene.isPaused()).forEach(s => g.scene.stop(s.scene.key));
      g.scene.start('${key}', ${data});`;

  await shot('01-title');
  await run(startOnly('StageSelect'), 800); await shot('02-stage-select');
  await run(startOnly('Wardrobe'), 800); await shot('03-wardrobe');
  await run(`${startOnly('Room', "{ stageId: 'stage3', seed: 0 }")} await new Promise(r => setTimeout(r, 300));
    const r = g.scene.getScene('Room'); r.arrival.arrivalAt = 0; r.tay.setPosition(262, 540); r.tay.facing = 0.4;`, 2500);
  await shot('04-room');
  await run(`const r = g.scene.getScene('Room'); r.tay.setPosition(r.woman.x, r.woman.y + 60);
    r.husband.setPosition(1200, 600); r.interact();`, 1600);
  await run(`g.scene.getScene('Dialogue').revealed = 999;`, 300);
  await shot('05-dialogue');
  await run(`g.scene.stop('Dialogue'); const r = g.scene.getScene('Room'); r.talking = false; r.caught('spotted'); r.chase.elapsed = 12001;`, 1200);
  await shot('06-escape');
  await run(startOnly('Results', `{ stageId: 'stage3', stageName: 'The Beach House', order: 3, woman: 'Keisha', mode: 'Hard',
    stars: 2, cash: 250, timeSec: 131, completed: ['noThrows'], challengeCash: 25, notes: ['Left through the Deck Window', 'Andre went on alert (-1 star)'] }`), 1200);
  await shot('07-results');
  await run(`${startOnly('Ryanna', '{ fresh: true }')}`, 2800);
  await run(`const d = g.scene.getScene('Dialogue'); if (d) d.revealed = 999;`, 300);
  await shot('08-ryanna');
  await run(startOnly('Ending', '{ good: true, trust: 96 }'), 3200); await shot('09-ending-good');
  await run(startOnly('Ending', '{ good: false, trust: 61 }'), 3200); await shot('10-ending-bad');
  await run(startOnly('Room', "{ stageId: 'stage5', seed: 0 }"));
  await run("g.scene.getScene('Room').startDance(20);", 720);
  await shot('11-dance');
  await run("g.scene.getScene('Dance').data_.onEnd(0); g.scene.stop('Dance');");
  await run("g.scene.getScene('Room').openPause();");
  await shot('12-pause');
  await run("g.scene.pause('Pause'); g.scene.start('Settings', { parent: 'Pause' });");
  await shot('13-settings');

  await run(`${startOnly('Room', "{ stageId: 'stage7', seed: 0 }")} await new Promise(r => setTimeout(r, 300));
    const r = g.scene.getScene('Room'); r.tay.setPosition(310, 306); r.arrival.arrivalAt = 0;`, 2250);
  const camera = () => page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    const ui = room.cameras.getCamera('Room UI');
    return { zoom: room.cameras.main.zoom, fit: room.roomCamera.fit, uiZoom: ui.zoom, uiScroll: [ui.scrollX, ui.scrollY] };
  });
  expect((await camera()).zoom).toBeCloseTo(1.3, 1);
  expect(await camera()).toMatchObject({ uiZoom: 1, uiScroll: [0, 0] });
  await shot('14-zoomed-room');
  await page.keyboard.down('Tab');
  await expect.poll(async () => (await camera()).zoom).toBeCloseTo((await camera()).fit, 1);
  await page.keyboard.up('Tab');
  await expect.poll(async () => (await camera()).zoom).toBeCloseTo(1.3, 1);

  await run(`${startOnly('Room', "{ stageId: 'stage1', seed: 0 }")} await new Promise(r => setTimeout(r, 300));
    const r = g.scene.getScene('Room'); r.charm = 55;
    r.tay.setPosition(290, 275);`, 400);
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Room').promptText()))
    .toBe('E: Invite her to cuddle');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Dialogue'));
  await run(`g.scene.getScene('Dialogue').revealed = 999;`, 2100);
  await shot('15-cuddle');

  for (let i = 0; i < 4; i++) {
    await run(`g.scene.getScene('Dialogue').revealed = 999;`, 30);
    await page.keyboard.press(i === 3 ? 'Digit2' : 'Digit1');
  }
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').cuddle.cutaway.alpha > 0.9);
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Room').cuddle.active);
  expect(await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { charm: room.charm, prompt: room.promptText(), exposed: room.tay.cuddling, locked: room.tay.locked };
  })).toEqual({ charm: 60, prompt: 'E: Hide - Under the Bed  ★★★★☆', exposed: false, locked: false });

  await run(startOnly('Cutscene', "{ stageId: 'stage1' }"), 760);
  await run("g.scene.getScene('Cutscene').input.keyboard.emit('keydown-ENTER');", 760);
  await run("g.scene.getScene('Cutscene').input.keyboard.emit('keydown-ENTER');", 760);
  await shot('16-cutscene');
  await run(startOnly('Achievements')); await shot('17-achievements');
  await run(startOnly('Gallery')); await shot('18-gallery');
  await run(startOnly('SaveSlots')); await shot('19-save-slots');
  await run(startOnly('Barber'));
  await run("const barber = g.scene.getScene('Barber'); barber.input.keyboard.emit('keydown-DOWN'); barber.input.keyboard.emit('keydown-LEFT');");
  await shot('20-barber-and-style');
  await run(startOnly('StageSelect'));
  await page.keyboard.press('KeyS');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Skills'));
  await shot('21-skills');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('StageSelect'));
  await page.keyboard.press('KeyF');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Phone'));
  await shot('22-phone');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Phone').children.list.some((c: any) => c.text === 'MESSAGES'));
  await shot('23-messages');
  await run(startOnly('Daily', "{ day: '2026-11-29' }"));
  await shot('24-daily');
  await run(`${startOnly('Room', "{ stageId: 'stage4', wingman: true, seed: 0 }")} await new Promise(r => setTimeout(r, 300));
    const r = g.scene.getScene('Room'); r.arrival.arrivalAt = 0; r.elapsed = 10300; r.tay.setPosition(300, 380);
    r.dre.setPosition(625, 275);`, 900);
  await shot('25-wingman');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Pause'));
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Photo'));
  await page.mouse.click(613, 32); // VHS scanlines
  await page.mouse.click(860, 32);
  await page.mouse.click(595, 336);
  await shot('26-photo-mode');
  await page.keyboard.press('KeyS');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!).photos.length === 1);
  await run(startOnly('Gallery', '{ tab: 4 }'));
  await shot('27-photos-gallery');
  await run(startOnly('Credits'));
  await shot('28-credits');
  await run(startOnly('Rooftop'));
  await shot('29-rooftop');
  await page.evaluate(() => localStorage.clear());
});
