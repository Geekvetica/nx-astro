// Serves the built site in the foreground: serve.mjs --port <port> [--token <id>]
// The token only marks the process, so that qa-server.mjs stops its own server.
// It sends the image's security headers (nginx.conf), so browser tests run
// under the same Content-Security-Policy as the site.
import { ServerResponse } from 'node:http';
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

// nginx sends the headers on every response (`always`). Astro's preview
// answers a missing page with its own 404 handler, which skips the headers
// of `server.headers`, so this process sets them on every response it writes.
const headers = readSecurityHeaders(outDir);
const writeHead = ServerResponse.prototype.writeHead;
ServerResponse.prototype.writeHead = function (...args) {
  for (const [name, value] of Object.entries(headers))
    if (!this.hasHeader(name)) this.setHeader(name, value);
  return writeHead.apply(this, args);
};

const server = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: {
    host: '127.0.0.1',
    port: Number(values.port),
  },
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
