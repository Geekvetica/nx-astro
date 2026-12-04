// Starts and stops the built site for browser QA: qa-server.mjs start|stop
//   SITE_QA_PORT       port to serve on (default 4329)
//   SITE_QA_STATE_DIR  where the process record and the log are kept
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const HOST = '127.0.0.1';
const READY_PATH = '/docs/guides/getting-started/';
const READY_TIMEOUT = 20_000;
const STOP_TIMEOUT = 10_000;

const port = Number(process.env.SITE_QA_PORT ?? 4329);
const stateDir =
  process.env.SITE_QA_STATE_DIR ??
  fileURLToPath(new URL('../.qa/', import.meta.url));
const recordPath = join(stateDir, 'server.json');

/** True only for a live process that carries our token, never for a reused pid. */
function isOurs({ pid, token }) {
  try {
    return execFileSync('ps', ['-ww', '-o', 'command=', '-p', String(pid)], {
      encoding: 'utf-8',
    }).includes(token);
  } catch {
    return false;
  }
}

const readRecord = () =>
  existsSync(recordPath)
    ? JSON.parse(readFileSync(recordPath, 'utf-8'))
    : undefined;

function assertPortFree() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', () =>
      reject(new Error(`Port ${port} is already in use`)),
    );
    probe.listen(port, HOST, () => probe.close(() => resolve()));
  });
}

async function until(condition, timeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await delay(100);
  }
  return false;
}

async function start() {
  const running = readRecord();
  if (running && isOurs(running))
    throw new Error(`Already running as process ${running.pid}; stop it first`);
  await assertPortFree();

  mkdirSync(stateDir, { recursive: true });
  const log = openSync(join(stateDir, 'server.log'), 'w');
  const token = randomUUID();
  const child = spawn(
    process.execPath,
    [
      fileURLToPath(new URL('serve.mjs', import.meta.url)),
      '--port',
      String(port),
      '--token',
      token,
    ],
    { detached: true, stdio: ['ignore', log, log] },
  );
  child.unref();
  const record = { pid: child.pid, token };
  writeFileSync(recordPath, JSON.stringify(record));

  const url = `http://${HOST}:${port}${READY_PATH}`;
  const ready = await until(async () => {
    if (child.exitCode !== null) return true;
    return fetch(url).then(
      ({ ok }) => ok,
      () => false,
    );
  }, READY_TIMEOUT);
  if (!ready || child.exitCode !== null) {
    await stop();
    throw new Error(
      `The site did not start; see ${join(stateDir, 'server.log')}`,
    );
  }
  console.log(`Serving the site on http://${HOST}:${port}`);
}

async function stop() {
  const record = readRecord();
  if (record && isOurs(record)) {
    process.kill(record.pid, 'SIGTERM');
    if (!(await until(() => !isOurs(record), STOP_TIMEOUT)))
      process.kill(record.pid, 'SIGKILL');
    await until(() => !isOurs(record), STOP_TIMEOUT);
    console.log(`Stopped process ${record.pid}`);
  } else {
    console.log('The site is not running');
  }
  rmSync(recordPath, { force: true });
}

const commands = { start, stop };
const command = commands[process.argv[2]];
if (!command) {
  console.error('Usage: qa-server.mjs start|stop');
  process.exit(2);
}
try {
  await command();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
