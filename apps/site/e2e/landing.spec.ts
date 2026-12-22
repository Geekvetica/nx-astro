import {
  expect,
  expectAccessible,
  expectNoHorizontalScroll,
  test,
} from './fixtures';

test.describe('with clipboard access', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('[256-S05] copies the command of the chosen package manager', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'npm', exact: true }).click();
    const command = page.locator('.hero [data-install-command]');
    await expect(command).toHaveText(
      'npm install --save-dev @geekvetica/nx-astro',
    );
    await expect(
      page.locator('.quick-start [data-install-command]'),
    ).toHaveText('npm install --save-dev @geekvetica/nx-astro');

    await page
      .getByRole('button', { name: 'Copy install command' })
      .first()
      .click();

    await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'npm install --save-dev @geekvetica/nx-astro',
    );
  });

  test('[274-S06] offers pnpm, npm, yarn and bun, and copies the bun command', async ({
    page,
  }) => {
    await page.goto('/');
    const options = page.locator('.hero [data-package-manager]');
    await expect(options).toHaveText(['pnpm', 'npm', 'yarn', 'bun']);

    await page.getByRole('button', { name: 'bun', exact: true }).click();
    await expect(page.locator('.hero [data-install-command]')).toHaveText(
      'bun add -d @geekvetica/nx-astro',
    );
    await page
      .getByRole('button', { name: 'Copy install command' })
      .first()
      .click();

    await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'bun add -d @geekvetica/nx-astro',
    );
  });
});

test('[256-S05] says so when copying is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
  });
  await page.goto('/');

  await page
    .getByRole('button', { name: 'Copy install command' })
    .first()
    .click();

  await expect(page.getByRole('status')).toContainText('Copying is blocked');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(
    'pnpm add -Dw @geekvetica/nx-astro',
  );
});

test.describe('with the tracker served from the site', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('[273-S06] still copies the command, with the tracker loaded and no request to the stats host', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const statsRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().startsWith('https://stats.geekvetica.cloud/'))
        statsRequests.push(request.url());
    });
    const tracker = page.waitForResponse((response) =>
      response.url().endsWith('/umami/script.js'),
    );
    await page.goto('/');
    expect((await tracker).ok()).toBe(true);

    await page
      .getByRole('button', { name: 'Copy generate command' })
      .first()
      .click();

    await expect(page.getByRole('status')).toHaveText('Copied to clipboard');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'nx g @geekvetica/nx-astro:application marketing',
    );
    expect(errors).toEqual([]);
    expect(statsRequests).toEqual([]);
  });
});

const CHOICES = [
  {
    choice: 'nothing',
    marketing: 'from cache',
    docs: 'from cache',
    ui: 'unchanged',
    note: 'Nothing changed',
  },
  {
    choice: 'apps/docs',
    marketing: 'not affected',
    docs: 'build runs',
    ui: 'unchanged',
    note: 'Only apps/docs changed',
  },
  {
    choice: 'libs/ui',
    marketing: 'build runs',
    docs: 'build runs',
    ui: 'changed',
    note: '.astro pages import it',
  },
];

for (const { choice, marketing, docs, ui, note } of CHOICES) {
  test(`[256-S06] shows what a change of ${choice} runs`, async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: choice, exact: true });
    await button.click();

    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.locator('[data-node="marketing"] [data-state-label]'),
    ).toHaveText(marketing);
    await expect(
      page.locator('[data-node="docs"] [data-state-label]'),
    ).toHaveText(docs);
    await expect(
      page.locator('[data-node="ui"] [data-state-label]'),
    ).toHaveText(ui);
    await expect(page.locator('[data-workspace-note]')).toContainText(note);
    await expect(page.locator('.workspace pre:visible')).toHaveCount(1);
  });
}

for (const width of [360, 390, 768, 1440]) {
  test(`[256-S07] fits ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expectNoHorizontalScroll(page);
  });

  test(`[256-S08] is accessible at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expectAccessible(page);
  });
}

test('[256-S08] shows the focus through the hero', async ({ page }) => {
  await page.goto('/');
  const visited: string[] = [];
  for (let i = 0; i < 13; i += 1) {
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveCSS('outline-style', 'solid');
    visited.push(
      (
        (await focused.getAttribute('aria-label')) ??
        (await focused.innerText())
      ).trim(),
    );
  }
  for (const name of [
    'pnpm',
    'npm',
    'yarn',
    'bun',
    'Copy install command',
    'Get started',
    'Browse the reference',
  ]) {
    expect(visited).toContain(name);
  }
});

test('[256-S08] skips to the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Skip to content' }),
  ).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('[256-S09] shows the command and every section', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('.hero [data-install-command]')).toBeVisible();
    await expect(page.locator('.hero [data-install-command]')).toHaveText(
      'pnpm add -Dw @geekvetica/nx-astro',
    );
    for (const heading of await page.getByRole('heading').all())
      await expect(heading).toBeVisible();
    await expect(page.getByRole('heading')).toHaveCount(15);
    await expect(page.locator('[data-workspace-note]')).toBeVisible();
    await expect(page.locator('button:visible')).toHaveCount(0);
  });
});

for (const width of [360, 1440]) {
  test(`names the @nx/devkit range for Nx in the compatibility card at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const matrix = page.locator('.matrix');
    const nx = matrix
      .locator('div')
      .filter({ has: page.locator('dt', { hasText: /^Nx$/ }) });
    const astro = matrix
      .locator('div')
      .filter({ has: page.locator('dt', { hasText: /^Astro$/ }) });

    await nx.scrollIntoViewIfNeeded();
    await expect(nx.locator('.majors')).toHaveText('222324');
    await expect(nx).toContainText('Range of @nx/devkit >=22.0.0 <25.0.0');
    await expect(astro).toContainText('Peer range >=5.0.0 <8.0.0');
    await expectNoHorizontalScroll(page);
  });
}

for (const [width, height] of [
  [360, 800],
  [1440, 900],
]) {
  test(`[318] shows the generated TypeScript config at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');

    await expect(
      page.getByRole('region', { name: 'created in apps/marketing' }),
    ).toContainText(
      /tsconfig\.base\.json\s+extends the workspace and Astro's strict/,
    );
    const tsconfig = page.getByRole('region', {
      name: 'apps/marketing/tsconfig.json',
    });
    await expect(tsconfig).toContainText('"@/*": ["./src/*"]');
    await expect(tsconfig).not.toContainText('baseUrl');
    await expectNoHorizontalScroll(page);
  });
}
