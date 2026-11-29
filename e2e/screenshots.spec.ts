import { test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

// Captures every scene into screenshots/ to review the look.
test('capture every scene', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__game?.isBooted);
  await page.evaluate(() => {
    localStorage.setItem('taytheplayer.save.v1', JSON.stringify({
      cash: 820, unlockedStage: 5, stageStars: { stage1: 3, stage2: 2, stage3: 3, stage4: 1 },
      ownedOutfits: ['classic', 'suit'], equippedOutfit: 'suit', equippedAccessory: '',
    }));
  });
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
  await run(`${startOnly('Room', "{ stageId: 'stage3' }")} await new Promise(r => setTimeout(r, 300));
    const r = g.scene.getScene('Room'); r.husband.arriveAt = 0; r.tay.setPosition(292, 540); r.tay.facing = 0.4;`, 2500);
  await shot('04-room');
  await run(`const r = g.scene.getScene('Room'); r.husband.arriveAt = 1e12; r.tay.setPosition(r.woman.x, r.woman.y + 60);
    r.husband.setPosition(1200, 600); r.interact();`, 1600);
  await run(`g.scene.getScene('Dialogue').revealed = 999;`, 300);
  await shot('05-dialogue');
  await run(`g.scene.stop('Dialogue'); const r = g.scene.getScene('Room'); r.talking = false; r.caught('spotted');`, 1200);
  await shot('06-escape');
  await run(startOnly('Results', `{ stageId: 'x', stageName: 'The Beach House', order: 3, woman: 'Keisha', stars: 2, cash: 225, timeSec: 131, notes: ['Left through the Deck Window', 'Andre went on alert (-1 star)'] }`), 1200);
  await shot('07-results');
  await run(`${startOnly('Ryanna', '{ fresh: true }')}`, 2800);
  await run(`const d = g.scene.getScene('Dialogue'); if (d) d.revealed = 999;`, 300);
  await shot('08-ryanna');
  await run(startOnly('Ending', '{ good: true, trust: 96 }'), 3200); await shot('09-ending-good');
  await run(startOnly('Ending', '{ good: false, trust: 61 }'), 3200); await shot('10-ending-bad');
  await run(startOnly('Room', "{ stageId: 'stage5' }"));
  await run("g.scene.getScene('Room').startDance(20);", 720);
  await shot('11-dance');
  await run("g.scene.getScene('Dance').data_.onEnd(0); g.scene.stop('Dance');");
  await run("g.scene.getScene('Room').openPause();");
  await shot('12-pause');
  await run("g.scene.pause('Pause'); g.scene.start('Settings', { parent: 'Pause' });");
  await shot('13-settings');
  await page.evaluate(() => localStorage.clear());
});
