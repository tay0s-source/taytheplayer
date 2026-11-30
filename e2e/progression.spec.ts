import { test, expect } from './fixtures';

test.use({ forceUnlocks: false });

// Walks the real scene flow: Title -> map -> every stage (charm, task, exit, results) -> Ryanna -> good ending.
// Threat AI is held in place after arrival so the run is deterministic; systems are unit-tested separately.
test('play from title through every stage to the Ryanna ending', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  await page.evaluate(() => localStorage.clear());
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Title'));

  // New-game setup offers Normal and lets Tay keep his default look.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('NewGame'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Barber'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('PracticeOffer'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('StageSelect'));

  for (let n = 1; n <= 12; n++) {
    const result = await page.evaluate(async (order) => {
      const g = (window as any).__game;
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const until = async (f: () => boolean, ms = 15000) => {
        const t0 = Date.now();
        while (!f()) { if (Date.now() - t0 > ms) {
          const room = g.scene.getScene('Room');
          throw new Error('Stage ' + order + ' timed out in ' + g.scene.getScenes(true).map((s: any) => s.scene.key).join(', ')
            + ' (charm ' + room.charm + ', interaction ' + room.promptText?.() + ')');
        } await sleep(50); }
      };
      // Map: select the stage and skip its comic.
      const map = g.scene.getScene('StageSelect');
      map.sel = order - 1; map.refresh(); map.go();
      await until(() => g.scene.isActive('Cutscene'));
      g.scene.getScene('Cutscene').input.keyboard.emit('keydown-ESC');
      await until(() => g.scene.isActive('Room'));
      await sleep(200);
      const room = g.scene.getScene('Room');
      if (order <= 3) {
        const unlocked = order === 3;
        if (!!room.phone !== unlocked || !!room.stage.room.doors.length !== unlocked
          || !!room.night.mapEvidence.length !== unlocked || room.night.mapProps.length || room.allyMenu || room.distractionsLeft) {
          throw new Error('Unexpected room systems at stage ' + order);
        }
        const save = JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!);
        if (save.unlocksSeen.includes('doors') !== unlocked) throw new Error('Unexpected doors card at stage ' + order);
      }
      room.arrival.surprise = undefined;
      room.arrival.sleeping = room.arrival.entered = false;

      // Charm: play every convo with the best choice, fetch the task item, then small talk to fill.
      const talkTo = () => { room.tay.setPosition(room.woman.x, room.woman.y + 60); room.talkReadyAt = 0; room.interact(); };
      for (let c = 0; c < 3; c++) {
        talkTo();
        await until(() => g.scene.isActive('Dialogue'));
        while (g.scene.isActive('Dialogue')) {
          const d = g.scene.getScene('Dialogue');
          d.revealed = 999; await sleep(30);
          const ch = d.node.choices;
          d.pick(ch.reduce((b: number, x: any, i: number) => (x.charm > ch[b].charm ? i : b), 0));
          await sleep(40);
        }
        if (room.pendingTask) {
          const t = room.pendingTask;
          room.tay.setPosition(t.x, t.y); room.interact();
          talkTo(); // deliver
        }
      }
      room.elapsed = room.arrival.arrivalAt;
      await until(() => room.arrival.entered);
      room.threats.forEach((husband: any) => { husband.state = "away"; });
      let guard = 0;
      while (!room.charmFull && guard++ < 20) talkTo();
      const charm = room.charm;

      // Leave through the first exit.
      const exit = room.stage.room.exits[0];
      room.tay.setPosition(exit.x, exit.y); room.interact();
      await until(() => g.scene.isActive('Results'));
      await sleep(300);
      g.scene.getScene('Results').input.keyboard.emit('keydown-ENTER');
      await until(() => g.scene.isActive('StageSelect'));
      const save = JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!);
      return { charm, unlocked: save.unlockedStage, stars: save.stageStars[`stage${order}`], cash: save.cash,
        resultMode: save.gallery.results[`stage${order}`].mode, medals: save.medals[`stage${order}`] };
    }, n);
    expect(result.charm, `stage${n} charm`).toBeGreaterThanOrEqual(100);
    expect(result.unlocked, `stage${n} unlock`).toBe(n + 1);
    expect(result.stars, `stage${n} stars`).toBe(3);
    expect(result.resultMode).toBe('Normal');
    if (n === 3) expect(result.medals).toEqual([]);
    else expect(result.medals.length).toBeGreaterThan(0);
  }

  // Ryanna: honest choices, clean stealth run, good ending.
  const ending = await page.evaluate(async () => {
    const g = (window as any).__game;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const until = async (f: () => boolean, ms = 15000) => {
      const t0 = Date.now();
      while (!f()) { if (Date.now() - t0 > ms) throw new Error('timeout'); await sleep(50); }
    };
    const map = g.scene.getScene('StageSelect');
    map.sel = 12; map.refresh(); map.go();
    await until(() => g.scene.isActive('FinalChoice'));
    g.scene.getScene('FinalChoice').input.keyboard.emit('keydown-ENTER', new KeyboardEvent('keydown'));
    await until(() => g.scene.isActive('Cutscene'));
    g.scene.getScene('Cutscene').input.keyboard.emit('keydown-ESC');
    await until(() => g.scene.isActive('Ryanna'));
    const honest = async () => {
      await until(() => g.scene.isActive('Dialogue'));
      while (g.scene.isActive('Dialogue')) {
        const d = g.scene.getScene('Dialogue');
        d.revealed = 999; await sleep(30);
        const ch = d.node.choices;
        d.pick(ch.reduce((b: number, x: any, i: number) => (x.charm > ch[b].charm ? i : b), 0));
        await sleep(40);
      }
    };
    await honest(); // Part 1
    await honest(); // Part 2
    await sleep(800);
    g.scene.getScene('Ryanna').input.keyboard.emit('keydown-ENTER'); // Part 3 card
    await until(() => g.scene.isActive('Room'));
    await sleep(300);
    const room = g.scene.getScene('Room');
    room.husband.state = 'away';
    room.tay.setPosition(room.woman.x - 10, room.woman.y + 60); room.interact();
    await until(() => g.scene.isActive('Ryanna'));
    await honest(); // Part 4
    await until(() => g.scene.isActive('Ending'));
    const save = JSON.parse(localStorage.getItem('taytheplayer.save.slot.1')!);
    return { trust: g.registry.get('ryanna').trust, endingSeen: save.endingSeen, achievements: save.achievements,
      gallery: { ryanna: Object.keys(save.gallery.ryanna), good: save.gallery.endings.good, rooftop: save.gallery.endings.rooftop } };
  });
  expect(ending.trust).toBeGreaterThanOrEqual(85);
  expect(ending.endingSeen).toBe(true);
  expect(ending.achievements).toEqual(expect.arrayContaining(['ghost', 'smoothOperator', 'reformed', 'rooftop']));
  expect(ending.gallery).toEqual({ ryanna: ['0', '1', '2', '3'], good: ending.trust, rooftop: ending.trust });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.isActive('Credits'));
  for (let i = 1; i <= 12; i++) {
    await page.waitForFunction((label) => (window as any).__game.scene.getScene('Credits').children.list
      .some((item: any) => item.list?.some((child: any) => child.text === label)), `${i} / 12`, { timeout: 5000 });
    await page.keyboard.press('Enter');
  }
  await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScenes(true).map((s: any) => s.scene.key)))
    .toContain('Rooftop');
  expect(errors).toEqual([]);
});
