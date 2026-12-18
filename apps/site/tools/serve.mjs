// Serves the built site in the foreground: serve.mjs --port <port> [--token <id>]
// The token only marks the process, so that qa-server.mjs stops its own server.
// It sends the image's security headers (nginx.conf), so browser tests run
// under the same Content-Security-Policy as the site.
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { preview } from 'astro';
import { readSecurityHeaders } from './security-headers.mjs';

const { values } = parseArgs({
  options: {
    port: { type: 'string' },
    token: { type: 'string' },
  },
});

const outDir = fileURLToPath(
  new URL('../../../dist/apps/site/', import.meta.url),
);

const server = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: {
    host: '127.0.0.1',
    port: Number(values.port),
    headers: readSecurityHeaders(outDir),
  },
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
