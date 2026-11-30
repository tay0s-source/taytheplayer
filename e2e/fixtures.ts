import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend<{ forceUnlocks: boolean }>({
  forceUnlocks: [true, { option: true }],
  page: async ({ page, forceUnlocks }, use) => {
    if (forceUnlocks) await page.addInitScript(() => Object.assign(window, { __forceUnlocks: true }));
    await page.route('https://fonts.googleapis.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await use(page);
  },
});
