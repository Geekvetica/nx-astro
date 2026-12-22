import type { Page } from '@playwright/test';
import { expect, test, watch } from './fixtures';

const PRODUCTION = 'https://nx-astro.geekveti.ca';
const GUIDE = '/docs/guides/getting-started/';

interface Hit {
  url: string;
  referrer: string;
  name?: string;
}

/**
 * Serves the local build as the production host, the only one the tracker
 * counts, and answers the stats host here. Nothing leaves the machine.
 * Returns the hits the tracker sent.
 */
async function visitAsProduction(
  page: Page,
  baseURL: string | undefined,
): Promise<Hit[]> {
  const hits: Hit[] = [];
  await page.route(`${PRODUCTION}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    const response = await route.fetch({
      url: new URL(pathname + search, baseURL).href,
    });
    await route.fulfill({ response });
  });
  await page.route('https://stats.geekvetica.cloud/**', async (route) => {
    hits.push(route.request().postDataJSON().payload);
    await route.fulfill({
      json: {},
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  return hits;
}

async function sendGlobalPrivacyControl(page: Page): Promise<void> {
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
      get: () => true,
    }),
  );
}

async function copyInstallCommand(page: Page): Promise<void> {
  await page
    .getByRole('button', { name: 'Copy install command' })
    .first()
    .click();
}

test('[277-AC1] counts a page view and a copy without Global Privacy Control', async ({
  page,
  baseURL,
}) => {
  const hits = await visitAsProduction(page, baseURL);
  await page.goto(`${PRODUCTION}/`);
  await copyInstallCommand(page);

  await expect
    .poll(() => hits.map(({ name }) => name ?? 'page view'))
    .toEqual(['page view', 'install-copy']);
});

for (const path of ['/', GUIDE]) {
  test(`[277-AC1] sends nothing from ${path} with Global Privacy Control`, async ({
    page,
    baseURL,
  }) => {
    const hits = await visitAsProduction(page, baseURL);
    await sendGlobalPrivacyControl(page);
    const tracker = page.waitForResponse(`${PRODUCTION}/umami/script.js`);
    await page.goto(PRODUCTION + path);
    expect((await tracker).ok()).toBe(true);
    if (path === '/') await copyInstallCommand(page);

    await page.waitForLoadState('networkidle');
    expect(hits).toEqual([]);
  });
}

test.describe('with clipboard access', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  for (const gpc of [false, true]) {
    for (const width of [390, 1440]) {
      test(`[277-AC1] copies the install command at ${width} px with Global Privacy Control ${gpc ? 'on' : 'off'}`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        const problems = await watch(page);
        const hits = await visitAsProduction(page, baseURL);
        if (gpc) await sendGlobalPrivacyControl(page);
        await page.goto(`${PRODUCTION}/`);
        await copyInstallCommand(page);

        await expect(page.getByRole('status')).toHaveText(
          'Copied to clipboard',
        );
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
          'pnpm add -Dw @geekvetica/nx-astro',
        );
        await page.waitForLoadState('networkidle');
        expect(hits).toHaveLength(gpc ? 0 : 2);
        expect(problems).toEqual([]);
      });
    }
  }
});

test('[277-AC2] opens the guide from /docs/?q=anything without errors', async ({
  page,
}) => {
  const problems = await watch(page);
  await page.goto('/docs/?q=anything');

  await expect(page).toHaveURL(GUIDE);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
});

test('[277-AC2] records a page view without the query string', async ({
  page,
  baseURL,
}) => {
  const hits = await visitAsProduction(page, baseURL);
  await page.goto(`${PRODUCTION}${GUIDE}?q=anything&utm_source=mail`);

  await expect.poll(() => hits.length).toBe(1);
  expect(hits[0].url).toBe(PRODUCTION + GUIDE);
});

test('[277-AC2] records /docs/?q=anything without the query string after its redirect', async ({
  page,
  baseURL,
}) => {
  const hits = await visitAsProduction(page, baseURL);
  await page.goto(`${PRODUCTION}/docs/?q=anything`);
  await expect(page).toHaveURL(PRODUCTION + GUIDE);

  await expect.poll(() => hits.length).toBe(1);
  expect(hits[0].url).toBe(PRODUCTION + GUIDE);
  // The redirect page itself is not counted: its address is the referrer.
  expect(hits[0].referrer).toBe('/docs/');
});
