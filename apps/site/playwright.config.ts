import { createServer } from 'node:net';
import { defineConfig, devices } from '@playwright/test';

/** A free port, chosen once: the workers load this file again. */
async function sitePort(): Promise<string> {
  process.env['SITE_E2E_PORT'] ??= await new Promise<string>(
    (resolve, reject) => {
      const probe = createServer();
      probe.once('error', reject);
      probe.listen(0, '127.0.0.1', () => {
        const address = probe.address();
        const port = typeof address === 'object' && address ? address.port : 0;
        probe.close(() => resolve(String(port)));
      });
    },
  );
  return process.env['SITE_E2E_PORT'];
}

/** Set by site:qa-test to test a server that qa-server.mjs already started. */
const external = process.env['SITE_E2E_BASE_URL'];
const port = external ? '' : await sitePort();
const baseURL = external ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: 30_000,
  forbidOnly: !!process.env['CI'],
  workers: process.env['CI'] ? 2 : undefined,
  // The JSON report gives browser QA a result per test
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  // Desktop tests run at the widest viewport that browser QA plans
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    baseURL,
  },
  webServer: external
    ? undefined
    : {
        command: `node tools/serve.mjs --port ${port}`,
        url: baseURL,
        timeout: 30_000,
      },
});
