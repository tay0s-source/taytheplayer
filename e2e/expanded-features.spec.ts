import type { Page } from '@playwright/test';
import { devices } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { expect, test } from './fixtures';

const key = 'taytheplayer.save.slot.1';
const active = (page: Page, name: string) => expect.poll(
  () => page.evaluate(() => (window as any).__game?.scene.getScenes(true).map((scene: any) => scene.scene.key) ?? []),
  { message: 'Expected active ' + name, timeout: 12_000 },
).toContain(name);
const slot = (page: Page) => page.evaluate((id) => JSON.parse(localStorage.getItem(id)!), key);

async function screenshot(page: Page, name: string) {
  const pixels = await page.evaluate(() => new Promise<string>((resolve) => {
    (window as any).__game.renderer.snapshot((frame: HTMLImageElement) => resolve(frame.src.split(',')[1]));
  }));
  await writeFile('screenshots/' + name + '.png', Buffer.from(pixels, 'base64'));
}

async function seed(page: Page, data: object) {
  await page.addInitScript(([id, save]) => localStorage.setItem(id, JSON.stringify(save)), [key, data] as const);
}

async function moveNear(page: Page, target: string) {
  await page.evaluate((name) => {
    const room = (window as any).__game.scene.getScene('Room');
    const targets: Record<string, { x: number; y: number }> = {
      coach: { x: room.woman.x, y: room.woman.y + 57 }, mug: room.stage.tasks[0],
      evidence: room.stage.evidence?.[0], prop: room.stage.props?.[0], spot: room.stage.room.hidingSpots[0],
      lamp: { x: room.lamps[0]?.x, y: room.lamps[0]?.y - 36 }, door: { x: 497, y: 354 },
      exit: room.stage.room.exits[0], back: room.stage.room.exits[1],
    };
    const point = targets[name];
    room.tay.body.reset(point.x, point.y);
  }, target);
}

test('buys apartment Prep and Intel, replies to a text, and exports the Results reel', async ({ page }) => {
  test.setTimeout(100_000);
  await seed(page, { started: true, cash: 300, unlockedStage: 2, lastStage: 1, stageStars: { stage1: 2 }, achievements: ['ghost', 'solo'] });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await active(page, 'Title');
  await page.keyboard.press('Enter');
  await active(page, 'StageSelect');
  await page.keyboard.press('KeyP');
  await active(page, 'Prep');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot(page)).prep.stage1).toEqual(['oil']);
  await screenshot(page, '38-room-prep');
  await page.keyboard.press('Escape');
  await active(page, 'StageSelect');
  await page.keyboard.press('KeyI');
  await active(page, 'Intel');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot(page)).intel).toContain('stage1');
  await screenshot(page, '39-husband-intel');
  await page.keyboard.press('Escape');
  await active(page, 'StageSelect');
  await page.keyboard.press('KeyF');
  await active(page, 'Phone');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Phone').children.list.some((item: any) => item.text === 'MESSAGES'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Phone').children.list.some((item: any) => item.text === 'Jasmine'));
  await page.keyboard.press('Enter');
  await active(page, 'TextBack');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('TextBack').children.list.some((item: any) => item.text?.startsWith('Reply in')));
  await screenshot(page, '40-text-back');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await slot(page)).replyCharm.stage1).toBe(10);
  await page.keyboard.press('Escape');
  await active(page, 'Phone');
  await page.keyboard.press('KeyF');
  await active(page, 'StageSelect');
  await page.keyboard.press('Enter');
  await active(page, 'Cutscene');
  await page.keyboard.press('Escape');
  await active(page, 'Room');
  expect(await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    return { charm: room.charm, creak: room.stage.room.doors.some((door: any) => door.creaky) };
  })).toEqual({ charm: 10, creak: false });
  await page.keyboard.press('Equal');
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.settings')!).zoom))).toBeCloseTo(1.4);
  await page.keyboard.press('KeyM');
  await screenshot(page, '41-expanded-room-map');
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.arrival.arrivalAt = 0;
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').arrival.entered);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.replay.event('near');
    room.addCharm(100);
    const exit = room.stage.room.exits[1];
    room.tay.body.reset(exit.x, exit.y);
  });
  await page.keyboard.press('KeyE');
  await active(page, 'Results');
  await screenshot(page, '42-highlight-reel');
  const downloaded = page.waitForEvent('download');
  await page.mouse.click(1100, 635);
  const file = await downloaded;
  expect(file.suggestedFilename()).toBe('tay-stage1-highlights.png');
  expect(await file.failure()).toBeNull();
});

test('opens the final choice and starts NG+ in the same slot after a good ending', async ({ page }) => {
  test.setTimeout(70_000);
  await seed(page, { started: true, cash: 150, lastStage: 13, unlockedStage: 13, endingSeen: true,
    ownedOutfits: ['classic', 'suit'], equippedOutfit: 'suit', achievements: ['reformed'],
    stageStars: Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['stage' + (i + 1), 2])) });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await active(page, 'Title');
  await page.keyboard.press('Enter');
  await active(page, 'StageSelect');
  await page.keyboard.press('Enter');
  await active(page, 'FinalChoice');
  await screenshot(page, '43-final-choice');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await active(page, 'Cutscene');
  expect((await slot(page)).finalChoice).toBe('honest');
  await page.evaluate(() => {
    const game = (window as any).__game;
    game.scene.stop('Cutscene');
    game.scene.start('Title');
  });
  await active(page, 'Title');
  await page.keyboard.press('KeyN');
  await active(page, 'NewGamePlus');
  await screenshot(page, '44-new-game-plus');
  await page.mouse.click(640, 406);
  await active(page, 'StageSelect');
  expect(await slot(page)).toMatchObject({ unlockedStage: 1, ngPlus: 1, ownedOutfits: ['classic', 'suit'], achievements: ['reformed'] });
  await page.keyboard.press('Enter');
  await active(page, 'Cutscene');
  await page.keyboard.press('Escape');
  await active(page, 'Room');
  expect(await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    const first = room.convos[0];
    return first.nodes[first.start].text;
  })).toContain('back for another round');
});

test('hires AI Dre, pays each attempt, and gets a doorbell assist', async ({ page }) => {
  test.setTimeout(60_000);
  await seed(page, { started: true, cash: 200 });
  await page.goto('/');
  await active(page, 'Title');
  await page.keyboard.press('Enter');
  await active(page, 'StageSelect');
  await page.keyboard.press('KeyV');
  await active(page, 'Wingman');
  await page.keyboard.press('Enter');
  await active(page, 'StageSelect');
  expect((await slot(page)).cash).toBe(200);
  await page.keyboard.press('Enter');
  await active(page, 'Cutscene');
  await page.keyboard.press('Escape');
  await active(page, 'Room');
  expect((await slot(page)).cash).toBe(125);
  await page.evaluate(() => { (window as any).__game.scene.getScene('Room').arrival.arrivalAt = 0; });
  await page.waitForFunction(() => !(window as any).__game.scene.getScene('Room').husband.offMap);
  await page.keyboard.press('KeyZ');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').hired.report.saves === 1);
  expect((await slot(page)).dreAssists).toBeGreaterThanOrEqual(1);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.addCharm(100);
    const exit = room.stage.room.exits[1];
    room.tay.body.reset(exit.x, exit.y);
  });
  await page.keyboard.press('KeyE');
  await active(page, 'Results');
  expect((await slot(page)).gallery.results.stage1.dre).toMatchObject({ fee: 75, assists: expect.any(Number), saves: 1 });
});

test('completes ten Practice Night lessons with keyboard inputs', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await active(page, 'Title');
  await page.keyboard.press('KeyT');
  await active(page, 'PracticeOffer');
  await page.keyboard.press('Enter');
  await active(page, 'Room');
  const lesson = (index: number) => page.waitForFunction((i) => (window as any).__game.scene.getScene('Room').guide?.lesson === i, index);
  const next = async (index: number) => {
    await expect.poll(() => page.evaluate(() => (window as any).__game?.scene.getScene('Room').guide?.done),
      { timeout: 15_000, message: 'Finish practice lesson ' + index }).toBe(true);
    await page.keyboard.press('Enter');
    await lesson(index);
  };
  await lesson(0);
  await screenshot(page, '45-practice-movement');
  const goal = (n: number) => expect.poll(() => page.evaluate(() => (window as any).__game?.scene.getScene('Room').guide?.completed),
    { timeout: 12_000, message: 'Finish practice goal ' + n }).toBeGreaterThanOrEqual(n);
  await page.keyboard.down('KeyD');
  await goal(1);
  await page.keyboard.down('KeyC');
  await goal(2);
  await page.keyboard.up('KeyC');
  await page.keyboard.down('Shift');
  await goal(3);
  await page.keyboard.up('Shift');
  await page.keyboard.up('KeyD');
  await next(1);
  await moveNear(page, 'coach');
  await page.keyboard.press('KeyE');
  await active(page, 'Dialogue');
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => { (window as any).__game.scene.getScene('Dialogue').revealed = 999; });
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(90);
  }
  await next(2);
  await moveNear(page, 'mug');
  await page.keyboard.press('KeyE');
  await moveNear(page, 'coach');
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => !!(window as any).__game.scene.getScene('Room').date);
  await screenshot(page, '46-practice-date');
  for (const code of ['Digit1', 'Digit2', 'Digit1']) await page.keyboard.press(code);
  await next(3);
  await page.keyboard.press('KeyG');
  await page.keyboard.press('Digit2');
  await next(4);
  await page.keyboard.press('KeyG');
  await page.keyboard.press('Digit3');
  await moveNear(page, 'evidence');
  await page.keyboard.press('KeyE');
  await goal(2);
  await moveNear(page, 'prop');
  await page.keyboard.press('KeyE');
  await next(5);
  await moveNear(page, 'spot');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').breath.active);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').breath.title.text === 'BREATHE! Release now');
  await page.keyboard.up('Space');
  await screenshot(page, '47-practice-hiding');
  await next(6);
  await moveNear(page, 'lamp');
  await page.keyboard.press('KeyE');
  await goal(1);
  await moveNear(page, 'door');
  await page.keyboard.press('KeyE');
  await next(7);
  await moveNear(page, 'prop');
  await page.keyboard.press('KeyE');
  await goal(1);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.husband.body.reset(651, 351);
    room.husband.path = [];
    room.husband.facing = room.husband.lookBase = Math.PI;
    room.tay.body.reset(593, 351);
  });
  await page.waitForFunction(() => (window as any).__game.scene.getScene('Room').husband.state === 'disguised');
  await page.keyboard.press('KeyE');
  await active(page, 'Dialogue');
  for (let i = 0; i < 2; i++) {
    const answer = await page.evaluate(() => {
      const d = (window as any).__game.scene.getScene('Dialogue');
      d.revealed = 999;
      return 1 + d.node.choices.findIndex((choice: any) => choice.charm === 1);
    });
    await page.keyboard.press('Digit' + answer);
    await page.waitForTimeout(75);
  }
  await next(8);
  await page.evaluate(() => {
    const room = (window as any).__game.scene.getScene('Room');
    room.husband.body.reset(651, 351);
    room.husband.path = [];
    room.husband.facing = room.husband.lookBase = Math.PI;
    room.husband.meter = 98;
    room.tay.body.reset(593, 351);
  });
  await goal(1);
  await moveNear(page, 'back');
  await next(9);
  await moveNear(page, 'exit');
  await page.keyboard.press('KeyE');
  await active(page, 'Results');
  expect(await slot(page)).toMatchObject({ tutorial: 'complete', cash: 75, achievements: ['practice'], unlockedStage: 1 });
});

test.describe('mobile additions', () => {
  const { defaultBrowserType: _browser, ...phone } = devices['Pixel 7 landscape'];
  test.use(phone);
  test('opens Text-back and Prep from hallway touch controls', async ({ page }) => {
    test.setTimeout(65_000);
    await seed(page, { started: true, cash: 120, lastStage: 1, stageStars: { stage1: 3 } });
    await page.goto('/');
    await active(page, 'Title');
    await page.getByRole('button', { name: 'CONTINUE', exact: true }).tap();
    await active(page, 'StageSelect');
    await page.getByRole('button', { name: 'Prep', exact: true }).tap();
    await active(page, 'Prep');
    await page.getByRole('button', { name: 'Oil the creak · $35', exact: true }).tap();
    await expect.poll(async () => (await slot(page)).prep.stage1).toEqual(['oil']);
    await page.getByRole('button', { name: 'Back', exact: true }).tap();
    await page.getByRole('button', { name: /^Phone/ }).tap();
    await page.getByRole('button', { name: /^Messages/ }).tap();
    await page.getByRole('button', { name: 'Older', exact: true }).tap();
    await page.getByRole('button', { name: 'Text back', exact: true }).tap();
    await active(page, 'TextBack');
    const reply = page.getByRole('button', { name: 'I had fun. How are you holding up?' });
    await expect(reply).toBeVisible();
    await page.screenshot({ path: 'screenshots/48-mobile-text-back.png', timeout: 5000 });
    await reply.tap();
    await expect.poll(async () => (await slot(page)).replyCharm.stage1).toBe(15);
  });
});
