import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect, openDocs, test, THEMES } from './fixtures';
import { readSecurityHeaders } from '../tools/security-headers.mjs';

const outDir = fileURLToPath(
  new URL('../../../dist/apps/site/', import.meta.url),
);
const STATS_SEND = 'https://stats.geekvetica.cloud/api/send';

/** Records every CSP violation and console error of the page. */
async function watch(page: Page): Promise<string[]> {
  const problems: string[] = [];
  await page.exposeFunction('reportCspViolation', (text: string) =>
    problems.push(text),
  );
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) =>
      (
        window as unknown as { reportCspViolation(text: string): void }
      ).reportCspViolation(
        `CSP: ${event.violatedDirective} blocked ${event.blockedURI || 'inline'} (${event.sample})`,
      ),
    );
  });
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`page: ${error.message}`));
  return problems;
}

test('[271-S05] the preview server sends the image security headers', async ({
  page,
}) => {
  const expected = readSecurityHeaders(outDir);
  const response = await page.goto('/');
  const headers = response?.headers() ?? {};
  expect(Object.keys(expected)).toEqual(
    expect.arrayContaining(['Content-Security-Policy', 'Permissions-Policy']),
  );
  for (const [name, value] of Object.entries(expected))
    expect(headers[name.toLowerCase()], name).toBe(value);
});

test('[271-S06] the landing page and its copy button run under the CSP', async ({
  page,
}) => {
  const problems = await watch(page);
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/\bjs\b/);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page
    .getByRole('button', { name: 'Copy install command' })
    .first()
    .click();
  await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
});

for (const theme of THEMES) {
  test(`[271-S06] a docs page runs under the CSP in ${theme}`, async ({
    page,
  }) => {
    const problems = await watch(page);
    await openDocs(page, '/docs/guides/getting-started/', theme);
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  });
}

test('[271-S06] the search finds pages under the CSP', async ({ page }) => {
  const problems = await watch(page);
  await openDocs(page, '/docs/guides/getting-started/', 'dark');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByPlaceholder('Search').fill('Generate an application');
  await expect(
    page.locator('#starlight__search a[href^="/docs/"]').first(),
  ).toBeVisible();
  expect(problems).toEqual([]);
});

test('[271-S06] the 404 page runs under the CSP', async ({ page }) => {
  const problems = await watch(page);
  const response = await page.goto('/does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  // The 404 response itself is logged as a failed resource load.
  expect(
    problems.filter(
      (text) => !text.includes('the server responded with a status of 404'),
    ),
  ).toEqual([]);
});

test('[271-S07] the CSP lets the tracker post to the stats host', async ({
  page,
}) => {
  const problems = await watch(page);
  await page.goto('/');
  // Answered here, so nothing reaches the live Umami instance.
  await page.route(STATS_SEND, (route) => route.fulfill({ status: 204 }));
  const status = await page.evaluate(
    (url) =>
      fetch(url, { method: 'POST', body: '{}' }).then(
        (response) => response.status,
        (error: Error) => error.message,
      ),
    STATS_SEND,
  );
  expect(status).toBe(204);
  expect(problems).toEqual([]);
});
