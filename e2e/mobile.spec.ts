import { devices } from '@playwright/test';
import { expect, test } from './fixtures';

const { defaultBrowserType: _deviceBrowser, ...phone } = devices['iPhone 13'];
test.use(phone);

test.describe('landscape phone', () => {
  test.use({ viewport: { width: 812, height: 375 } });

  test('plays a room with the joystick, props, dialogue, and accomplice controls', async ({ page, context }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('taytheplayer.save.slot.1', JSON.stringify({ started: true }));
      localStorage.setItem('taytheplayer.settings', JSON.stringify({ reducedMotion: true }));
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const active = (key: string) => page.waitForFunction((name) => (window as any).__game?.scene.isActive(name), key);
    await button('CONTINUE').tap();
    await button('The Apartment').tap();
    await button('Go').tap();
    await button('Skip').tap();
    await active('Room');
    const x = () => page.evaluate(() => (window as any).__game.scene.getScene('Room').tay.x);
    const initialX = await x();
    const cdp = await context.newCDPSession(page);
    const startStick = async (x: number, y: number) => {
      const canvas = (await page.locator('canvas').boundingBox())!;
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: canvas.x + x / 1280 * canvas.width, y: canvas.y + y / 720 * canvas.height }],
      });
    };
    const stopStick = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await startStick(78, 553);
    await expect.poll(x).toBeLessThan(initialX - 32);
    await stopStick();
    await button('Pick up').tap();
    await expect(page.getByAltText('Disguise: the chef')).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Detection' })).toBeHidden();
    await expect(page.locator('.room-phase')).toHaveText('Date');
    await page.screenshot({ path: 'screenshots/30-mobile-landscape.png' });
    await button('More actions').tap();
    await expect(button('Drop prop')).toBeEnabled();
    await page.screenshot({ path: 'screenshots/35-mobile-more.png' });

    await button('Ask her').tap();
    const block = button(/Block the door/);
    await expect(block).toBeVisible();
    const bounds = (await block.boundingBox())!;
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: 'screenshots/32-mobile-ally.png' });
    await block.tap();
    await expect(block).toBeHidden();
    await expect(page.getByRole('meter', { name: 'Patience' })).toHaveAttribute('aria-valuenow', '37');
    await page.waitForFunction(() => !(window as any).__game.scene.getScene('Room').night.allyBusy);
    const arrival = () => page.evaluate(() => (window as any).__game.scene.getScene('Room').arrival.arrivalAt);
    const initialArrival = await arrival();
    await button('More actions').tap();
    await button('Ask her').tap();
    await button(/Stall him/).tap();
    expect(await arrival()).toBe(initialArrival + 38_000);

    await startStick(72, 552);
    await expect(button('Talk')).toBeVisible({ timeout: 3500 });
    await stopStick();
    await button('Talk').tap();
    await active('Dialogue');
    const reply = page.locator('.mobile-actions button').filter({ hasText: /^1\s/ });
    await reply.tap();
    await expect.poll(() => page.evaluate(() => (window as any).__game.scene.getScene('Room').charm)).toBeGreaterThan(0);
    await button('Leave').tap();
    await button('Pause').tap();
    await active('Pause');
    await button('Settings').tap();
    const music = page.getByRole('slider', { name: 'Music volume' });
    await expect(music).toBeVisible();
    const slider = (await music.boundingBox())!;
    await page.touchscreen.tap(slider.x + slider.width / 2, slider.y + slider.height / 2);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('taytheplayer.settings')!).music)).toBeCloseTo(0.5, 1);
    expect(errors).toEqual([]);
  });
});

test.describe('portrait phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('offers rotation and a letterboxed portrait fallback', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Rotate your phone' })).toBeVisible();
    const continueButton = page.getByRole('button', { name: 'Continue in portrait' });
    expect((await continueButton.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: 'screenshots/31-mobile-portrait.png' });
    await continueButton.tap();
    await expect(page.getByRole('heading', { name: 'Rotate your phone' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'PLAY', exact: true })).toBeVisible();
    const canvas = (await page.locator('canvas').boundingBox())!;
    expect(canvas.height).toBeLessThan(220);
  });
});
