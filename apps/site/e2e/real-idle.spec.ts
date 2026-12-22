import type { Page } from '@playwright/test';
import { expect, openDocs, test } from './fixtures';

test.use({ realIdleCallbacks: true });

const DOCS_PAGE = '/docs/guides/getting-started/';

/** Fails when a shim replaced the browser's own idle callbacks. */
async function expectNativeIdleCallbacks(page: Page): Promise<void> {
  expect(
    await page.evaluate(() => [
      String(window.requestIdleCallback),
      String(window.cancelIdleCallback),
    ]),
  ).toEqual([
    expect.stringContaining('[native code]'),
    expect.stringContaining('[native code]'),
  ]);
}

test('mounts the search and finds a page with real idle callbacks', async ({
  page,
}) => {
  await openDocs(page, DOCS_PAGE, 'dark');
  await expectNativeIdleCallbacks(page);

  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByPlaceholder('Search').fill('Generate an application');

  await expect(
    page
      .locator('#starlight__search')
      .getByRole('link', { name: 'Getting started' })
      .first(),
  ).toBeVisible();
});

test('makes scrolling code blocks focusable with real idle callbacks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDocs(page, DOCS_PAGE, 'dark');
  await expectNativeIdleCallbacks(page);

  /** Whether each code block that scrolls can take the keyboard focus. */
  const focusable = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.expressive-code pre')]
        .filter((pre) => pre.scrollWidth > pre.clientWidth)
        .map((pre) => pre.getAttribute('tabindex') === '0'),
    );
  expect(await focusable()).not.toEqual([]);
  await expect.poll(focusable).not.toContain(false);
});
