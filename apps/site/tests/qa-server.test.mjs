import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const script = fileURLToPath(
  new URL('../tools/qa-server.mjs', import.meta.url),
);
const stateDir = mkdtempSync(join(tmpdir(), 'site-qa-'));
const other = createServer((_, response) => response.end('other'));
let env;

const listen = (server, port = 0) =>
  new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server.address().port));
  });
const close = (server) => new Promise((resolve) => server.close(resolve));
const run = (command) =>
  promisify(execFile)(process.execPath, [script, command], {
    env,
    timeout: 40_000,
  });

before(async () => {
  await listen(other);
  const probe = createServer();
  const port = await listen(probe);
  await close(probe);
  env = {
    ...process.env,
    SITE_QA_STATE_DIR: stateDir,
    SITE_QA_PORT: String(port),
  };
});

after(async () => {
  await run('stop');
  await close(other);
  rmSync(stateDir, { recursive: true, force: true });
});

test('[255-S13] starts the site, then stops only its own process', async () => {
  const site = `http://127.0.0.1:${env.SITE_QA_PORT}/docs/guides/getting-started/`;
  const otherUrl = `http://127.0.0.1:${other.address().port}/`;

  await run('start');
  assert.equal((await fetch(site)).status, 200);

  await run('stop');
  await assert.rejects(fetch(site));
  const probe = createServer();
  await listen(probe, Number(env.SITE_QA_PORT));
  await close(probe);
  assert.equal(await (await fetch(otherUrl)).text(), 'other');
});

test('[255-S13] refuses a port another process uses', async () => {
  const port = env.SITE_QA_PORT;
  const blocker = createServer((_, response) => response.end('blocker'));
  await listen(blocker, Number(port));
  try {
    await assert.rejects(run('start'), /already in use/);
    await run('stop');
    assert.equal(
      await (await fetch(`http://127.0.0.1:${port}/`)).text(),
      'blocker',
    );
  } finally {
    await close(blocker);
  }
});
