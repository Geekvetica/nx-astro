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

for (const path of PAGES) {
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
