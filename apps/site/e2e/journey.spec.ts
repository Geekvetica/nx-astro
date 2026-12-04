import type { Page } from '@playwright/test';
import {
  expect,
  expectAccessible,
  expectNoHorizontalScroll,
  openDocs,
  test,
  THEMES,
} from './fixtures';

/** Presses Tab until the link has focus, then follows it. */
async function followByKeyboard(page: Page, href: string): Promise<void> {
  const focused = () =>
    page.evaluate(() => document.activeElement?.getAttribute('href'));
  for (let presses = 0; (await focused()) !== href; presses += 1) {
    expect(presses, `${href} was not reached by Tab`).toBeLessThan(80);
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  await page.waitForURL(`**${href}`);
}

test('[258-S05] goes from the landing page to help by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await followByKeyboard(page, '/docs/guides/getting-started/');
  await followByKeyboard(page, '/docs/help/');

  await expect(
    page.getByRole('heading', { level: 1, name: 'Help' }),
  ).toBeVisible();
});

for (const path of ['/docs/help/', '/docs/guides/examples/']) {
  for (const theme of THEMES) {
    for (const width of [390, 1440]) {
      test(`[258-S05] ${path} is accessible at ${width} px in ${theme}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await openDocs(page, path, theme);

        await expectNoHorizontalScroll(page);
        await expectAccessible(page);
      });
    }
  }
}
