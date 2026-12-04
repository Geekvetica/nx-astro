// Serves the built site in the foreground: serve.mjs --port <port> [--token <id>]
// The token only marks the process, so that qa-server.mjs stops its own server.
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { preview } from 'astro';

const { values } = parseArgs({
  options: {
    port: { type: 'string' },
    token: { type: 'string' },
  },
});

const server = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: { host: '127.0.0.1', port: Number(values.port) },
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
