import { expect, expectNoHorizontalScroll, openDocs, test } from './fixtures';

const SECTIONS = [
  'What is counted',
  'What is not stored',
  'Do Not Track and Global Privacy Control',
  'Where it is counted',
];

for (const width of [360, 390, 768, 1440]) {
  test(`[273-S05] opens the Privacy page from the landing footer at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Privacy', exact: true })
      .click();

    await expect(page).toHaveURL(/\/docs\/privacy\/$/);
    for (const name of SECTIONS) {
      await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    }
    await expect(
      page.getByRole('listitem').filter({ hasText: /^Query strings:/ }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

test('[273-S05] links the docs footer to the Privacy page at 360 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openDocs(page, '/docs/guides/getting-started/', 'dark');

  const footer = page.locator('footer').filter({ hasText: 'MIT' });
  await expect(footer).toContainText(/nx-astro \S+ · MIT · Privacy/);
  await expect(
    footer.getByRole('link', { name: 'Privacy', exact: true }),
  ).toHaveAttribute('href', '/docs/privacy/');
  await expectNoHorizontalScroll(page);
});

test('[273-S03] keeps the Geekvetica link in the help page maintainer note', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDocs(page, '/docs/help/', 'dark');

  const credit = page.locator('a[data-umami-event-placement="help"]');
  await expect(credit).toBeVisible();
  await expect(credit).toHaveAttribute('href', 'https://geekveti.ca');
  await expect(credit).toHaveAttribute('data-umami-event', 'credit-click');
});
