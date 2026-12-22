import AxeBuilder from '@axe-core/playwright';
import {
  expect,
  type Page,
  type Response,
  test as base,
} from '@playwright/test';

export type Theme = 'dark' | 'light';
export const THEMES: Theme[] = ['dark', 'light'];
export const WIDTHS = [390, 768, 1440];

/** Every test leaves a screenshot, and on failure the page's errors. */
export const test = base.extend<{
  evidence: void;
  realIdleCallbacks: boolean;
  idleCallbacks: void;
  analyticsBlocked: void;
}>({
  /**
   * Safety net: the tracker is served from the site and the QA host is not in
   * its data-domains, so nothing should reach the stats host; if something
   * does, no test writes statistics to the live Umami instance.
   */
  analyticsBlocked: [
    async ({ context }, use) => {
      await context.route('https://stats.geekvetica.cloud/**', (route) =>
        route.abort(),
      );
      await use();
    },
    { auto: true },
  ],
  /** Turns the shim below off; only for the `real-idle` Playwright project. */
  realIdleCallbacks: [false, { option: true }],
  /**
   * Starlight mounts its search input, and Expressive Code makes scrolling
   * code blocks focusable, in idle callbacks. Headless Chromium under load can
   * starve those for over a minute, so tests run them as short timeouts.
   */
  idleCallbacks: [
    async ({ page, realIdleCallbacks }, use) => {
      if (!realIdleCallbacks)
        await page.addInitScript(() => {
          window.requestIdleCallback = (callback) =>
            window.setTimeout(() =>
              callback({ didTimeout: false, timeRemaining: () => 50 }),
            );
          window.cancelIdleCallback = (handle) => window.clearTimeout(handle);
        });
      await use();
    },
    { auto: true },
  ],
  evidence: [
    async ({ page }, use, testInfo) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error')
          problems.push(`console: ${message.text()}`);
      });
      page.on('pageerror', (error) => problems.push(`page: ${error.message}`));
      page.on('requestfailed', (request) =>
        problems.push(
          `request: ${request.url()} ${request.failure()?.errorText}`,
        ),
      );
      await use();
      const { width } = page.viewportSize() ?? { width: 0 };
      await page
        .screenshot({
          path: testInfo.outputPath(`screenshot-${width}.png`),
          fullPage: true,
        })
        .catch(() => undefined);
      if (testInfo.status !== testInfo.expectedStatus) {
        await testInfo.attach('problems', { body: problems.join('\n') });
        if (problems.length) console.log(problems.join('\n'));
      }
    },
    { auto: true },
  ],
});

export { expect };

/** Records every CSP violation and console error of the page. */
export async function watch(page: Page): Promise<string[]> {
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

/** Opens a docs page with a stored theme, as a returning reader does. */
export async function openDocs(
  page: Page,
  path: string,
  theme: Theme,
): Promise<Response | null> {
  await page.addInitScript((value) => {
    if (!localStorage.getItem('starlight-theme'))
      localStorage.setItem('starlight-theme', value);
  }, theme);
  const response = await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  return response;
}

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const [content, viewport] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(content).toBeLessThanOrEqual(viewport);
}

export async function expectAccessible(page: Page): Promise<void> {
  // Code blocks become focusable only after a script found that they scroll;
  // under parallel load that script can take longer than the default 5 s
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            [...document.querySelectorAll('.expressive-code pre')].filter(
              (pre) =>
                pre.scrollWidth > pre.clientWidth &&
                !pre.hasAttribute('tabindex'),
            ).length,
        ),
      { timeout: 15_000 },
    )
    .toBe(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const severe = violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(
      ({ id, nodes }) =>
        `${id}: ${nodes.map(({ html, failureSummary }) => `${html}\n${failureSummary}`).join('\n')}`,
    );
  expect(severe).toEqual([]);
}
