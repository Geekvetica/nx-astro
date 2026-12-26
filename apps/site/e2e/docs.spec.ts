import {
  expect,
  expectAccessible,
  expectNoHorizontalScroll,
  openDocs,
  test,
  THEMES,
  WIDTHS,
} from './fixtures';

const PAGES = [
  '/docs/guides/getting-started/',
  '/docs/reference/generators/application/',
];
const CONTENT_PAGES = [
  '/docs/guides/import/',
  '/docs/guides/sharing-code/',
  '/docs/reference/generators/import/',
  '/docs/reference/executors/build/',
];
const SURFACE = { dark: 'rgb(11, 19, 38)', light: 'rgb(226, 229, 240)' };

for (const path of PAGES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      test(`[255-S06] ${path} fits ${width} px in ${theme}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await openDocs(page, path, theme);

        await expectNoHorizontalScroll(page);
        await expect(page.locator('html')).toHaveCSS(
          'background-color',
          SURFACE[theme],
        );
        await expect(page.locator('body')).toHaveCSS(
          'background-color',
          SURFACE[theme],
        );
      });

      test(`[255-S07] ${path} is accessible at ${width} px in ${theme}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await openDocs(page, path, theme);

        await expectAccessible(page);
      });
    }
  }
}

test('[255-S08] keeps the chosen theme after a reload', async ({ page }) => {
  await page.goto(PAGES[0]);
  await page.getByLabel('Select theme').first().selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('[255-S08] finds a page through the search', async ({ page }) => {
  await page.goto(PAGES[0]);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByPlaceholder('Search').fill('Generate an application');
  await page
    .locator('#starlight__search')
    .getByRole('link', { name: 'Getting started' })
    .first()
    .click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'Getting started' }),
  ).toBeVisible();
});

test('[255-S08] opens and closes the mobile menu by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PAGES[0]);
  const menu = page.getByRole('button', { name: 'Menu' });
  const entry = page
    .locator('#starlight__sidebar')
    .getByRole('link', { name: 'application' });
  await expect(entry).toBeHidden();

  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(entry).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(entry).toBeHidden();
});

for (const path of ['/', ...PAGES]) {
  test(`[255-S09] ${path} requests nothing from another site`, async ({
    page,
    baseURL,
  }) => {
    const urls: string[] = [];
    page.on('request', (request) => urls.push(request.url()));
    await page.goto(path, { waitUntil: 'networkidle' });

    expect(urls.length).toBeGreaterThan(1);
    expect(
      urls.filter(
        (url) => !url.startsWith(`${baseURL}/`) && !url.startsWith('data:'),
      ),
    ).toEqual([]);
  });
}

test('[257-S05] finds the import pages through the search', async ({
  page,
}) => {
  await page.goto(PAGES[0]);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByPlaceholder('Search').fill('import');
  await page
    .locator('#starlight__search a[href^="/docs/reference/generators/import/"]')
    .first()
    .click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'import' }),
  ).toBeVisible();
});

for (const path of CONTENT_PAGES) {
  for (const theme of THEMES) {
    for (const width of [390, 1440]) {
      test(`[257-S05] ${path} is accessible at ${width} px in ${theme}`, async ({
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

test('[257-S05] scrolls a wide table inside its own box', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/reference/executors/build/');
  const box = page.getByRole('region', { name: /table/i }).first();

  const [content, visible] = await box.evaluate((element) => [
    element.scrollWidth,
    element.clientWidth,
  ]);
  expect(content).toBeGreaterThan(visible);
  await expectNoHorizontalScroll(page);
});

for (const theme of THEMES) {
  for (const width of [390, 1440]) {
    test(`shows the 404 page for a missing URL at ${width} px in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const response = await openDocs(page, '/no-such-page/', theme);

      expect(response?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('404');
      await expect(page.getByText('Page not found.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
      const home = page.getByRole('link', { name: 'nx-astro', exact: true });
      await expect(home).toHaveAttribute('href', '/');
      await expectAccessible(page);
    });
  }
}

test('[274-S07] switches every package-manager tab group to bun', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDocs(page, '/docs/guides/getting-started/', 'dark');
  const groups = page.locator(
    'starlight-tabs[data-sync-key="package-manager"]',
  );
  await expect(groups).toHaveCount(3);

  await groups.first().getByRole('tab', { name: 'bun', exact: true }).click();

  for (const [index, command] of [
    'bunx create-nx-workspace@latest acme --preset=ts --pm=bun',
    'bun add -d @geekvetica/nx-astro',
    'bun add -d @astrojs/check',
  ].entries()) {
    const group = groups.nth(index);
    await expect(
      group.getByRole('tab', { name: 'bun', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(group.getByRole('tabpanel')).toContainText(command);
  }
});

test('states which package managers the end-to-end tests cover', async ({
  page,
}) => {
  await openDocs(page, '/docs/reference/compatibility/', 'dark');

  await expect(page.locator('main')).toContainText(
    'The end-to-end tests use pnpm on Nx 22, 23 and 24, and Bun on Nx 24.',
  );
});

test('[278-S04] opens the repository from the docs header in a new tab', async ({
  context,
  page,
}) => {
  // Stand in for GitHub, so the test never leaves the machine.
  await context.route('https://github.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>GitHub</title>' }),
  );
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDocs(page, '/docs/guides/getting-started/', 'dark');

  const github = page
    .getByRole('banner')
    .getByRole('link', { name: 'nx-astro on GitHub' });
  await expect(github).toBeVisible();
  await expect(github).toHaveAttribute('data-umami-event', 'repo-click');
  await expect(github).toHaveAttribute(
    'data-umami-event-placement',
    'docs-header',
  );

  const [tab] = await Promise.all([
    context.waitForEvent('page'),
    github.click(),
  ]);
  await expect(tab).toHaveURL('https://github.com/Geekvetica/nx-astro');
  await expect(page).toHaveURL(/\/docs\/guides\/getting-started\/$/);
  expect(pageErrors).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`states where the Nx and Astro ranges come from at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openDocs(page, '/docs/reference/compatibility/', 'dark');
    const main = page.locator('main');

    await expect(main).toContainText(
      'The Nx range is that of the @nx/devkit dependency of the published package.',
    );
    await expect(main).toContainText(
      'your package manager may not warn about an Nx major outside this range',
    );
    await expect(main).toContainText('The Astro range is a peer dependency.');
    const rows = main.locator('table').first().locator('tbody tr');
    await expect(rows.nth(0)).toContainText('>=22.0.0 <25.0.0');
    await expect(rows.nth(0)).toContainText('22, 23, 24');
    await expect(rows.nth(1)).toContainText('>=5.0.0 <8.0.0');
    await expect(rows.nth(1)).toContainText('5, 6, 7');
    await expectNoHorizontalScroll(page);
  });
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(`[318] says at ${width} px that a new application passes tsc -b`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openDocs(page, '/docs/reference/generators/application/', 'dark');
    const main = page.locator('main');

    await expect(
      main.getByRole('row').filter({ hasText: 'tsconfig.base.json' }),
    ).toContainText('astro/tsconfigs/strict');
    await expect(
      main
        .getByRole('paragraph')
        .filter({ hasText: 'A new application passes a plain tsc -b' })
        .getByRole('link', { name: 'check executor' }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

test('[318] opens the check executor from the application generator', async ({
  page,
}) => {
  await openDocs(page, '/docs/reference/generators/application/', 'dark');

  await page
    .locator('main')
    .getByRole('link', { name: 'check executor' })
    .click();

  await expect(page).toHaveURL(/\/docs\/reference\/executors\/check\/$/);
  await expect(page.locator('main')).toContainText(
    'A plain tsc -b skips the code inside .astro files.',
  );
});

test('[318] marks the lines that share code in the app tsconfig.json', async ({
  page,
}) => {
  await openDocs(page, '/docs/guides/sharing-code/', 'dark');

  const example = page
    .locator('figure')
    .filter({ hasText: 'apps/my-app/tsconfig.json' });
  await expect(example).not.toContainText('baseUrl');
  await expect(example.locator('.ec-line.mark')).toHaveText([
    /"include": .*libs\/ui\/src/,
    /"@acme\/ui\/\*"/,
  ]);
});

for (const width of [360, 390, 768, 1440]) {
  test(`[324] says at ${width} px which Astro preset an imported project gets`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openDocs(page, '/docs/reference/generators/import/', 'dark');

    const main = page.locator('main');
    await expect(
      main.getByRole('heading', { level: 2, name: 'TypeScript config' }),
    ).toBeVisible();
    await expect(
      main.getByRole('row', { name: /^tsconfig\.base\.json/ }),
    ).toContainText('then the Astro preset');
    await expect(main).toContainText(
      'The project keeps the astro/tsconfigs/* preset it had',
    );
    await expect(main).toContainText(
      'An imported project passes a plain tsc -b in the workspace root',
    );
    await expectNoHorizontalScroll(page);
  });
}

test('[324] opens the check executor from the import generator', async ({
  page,
}) => {
  await openDocs(page, '/docs/reference/generators/import/', 'dark');

  await page
    .locator('main')
    .getByRole('link', { name: 'check executor' })
    .click();

  await expect(page).toHaveURL(/\/docs\/reference\/executors\/check\/$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'check' }),
  ).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`[324] says at ${width} px in the import guide that the Astro preset is kept`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openDocs(page, '/docs/guides/import/', 'dark');

    await expect(
      page.getByRole('row', { name: /tsconfig\.json, tsconfig\.base\.json/ }),
    ).toContainText('The aliases and the Astro preset of the project are kept');
    await expectNoHorizontalScroll(page);
  });
}
