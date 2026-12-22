import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { ServerResponse, createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  SNIPPET_PATH,
  inlineScriptHashes,
  parseSnippet,
  snippet,
} from '../src/csp-hashes.mjs';
import { STATS_HOST } from '../src/analytics.mjs';
import {
  alwaysSend,
  readSecurityHeaders,
  securityHeaders,
} from '../tools/security-headers.mjs';
import { exists, files, outputRoot, read } from './site-output.mjs';

const sha256 = (body) =>
  `'sha256-${createHash('sha256').update(body).digest('base64')}'`;

test('[271-S01] hashes the body of every inline script once', () => {
  const html = [
    '<script src="/a.js"></script>',
    '<script>let a = 1;</script>',
    '<script type="module">import "/b.js";</script>',
    '<SCRIPT data-src="x">let a = 1;</SCRIPT >',
  ].join('\n');
  assert.deepEqual(
    inlineScriptHashes(html),
    [sha256('let a = 1;'), sha256('import "/b.js";')].sort(),
  );
});

test('[271-S01] ends a script at an end tag with whitespace or attributes', () => {
  const html = [
    '<script>let a = 1;</script\t\n bar>',
    '<script>let b = 2;</script/>',
  ].join('\n');
  assert.deepEqual(
    inlineScriptHashes(html),
    [sha256('let a = 1;'), sha256('let b = 2;')].sort(),
  );
});

test('[271-S01] writes the hashes as one sorted nginx set line', () => {
  assert.equal(
    snippet(["'sha256-b'", "'sha256-a'", "'sha256-b'"]),
    `set $csp_script_hashes "'sha256-a' 'sha256-b'";\n`,
  );
});

test('[271-S02] the snippet allows exactly the inline scripts of every page', () => {
  assert.ok(exists(SNIPPET_PATH), `the build wrote no ${SNIPPET_PATH}`);
  const text = read(SNIPPET_PATH);
  const allowed = parseSnippet(text)?.split(' ') ?? [];
  assert.equal(
    text,
    snippet(allowed),
    `${SNIPPET_PATH} holds more than the hash line`,
  );
  const used = new Set();
  for (const page of files.filter((path) => path.endsWith('.html'))) {
    for (const source of inlineScriptHashes(read(page))) {
      used.add(source);
      assert.ok(
        allowed.includes(source),
        `${page}: inline script ${source} is not in ${SNIPPET_PATH}`,
      );
    }
  }
  assert.ok(used.size > 0, 'the build has no inline scripts to check');
  assert.deepEqual(allowed, [...used].sort(), 'the snippet lists stale hashes');
});

const NGINX_CONF = `server {
    add_header Cache-Control $site_cache_control always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Content-Security-Policy "script-src 'self' $csp_script_hashes" always;
}
`;
/** The headers of a config whose server block holds `body`. */
const serverHeaders = (body) =>
  securityHeaders(`server {\n${body}\n}\n`, snippet(["'sha256-a'"]));

test('[271-S08] resolves the nginx security headers with the built hashes', () => {
  assert.deepEqual(securityHeaders(NGINX_CONF, snippet(["'sha256-a'"])), {
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': "script-src 'self' 'sha256-a'",
  });
});

test('[271-S08] refuses a missing snippet instead of serving no hashes', () => {
  assert.throws(
    () => securityHeaders(NGINX_CONF, ''),
    /is not one set \$csp_script_hashes line/,
  );
});

test('[271-S08] refuses a snippet that holds anything but the hash line', () => {
  const line = snippet(["'sha256-YQ=='"]);
  for (const text of [
    `${line}location /x { alias /; }\n`,
    `include /etc/passwd;\n${line}`,
    `set $csp_script_hashes "'sha256-YQ==' https://evil.example";\n`,
    `set $csp_script_hashes "'unsafe-inline'";\n`,
    `set $csp_script_hashes "";\n`,
  ]) {
    assert.equal(parseSnippet(text), undefined, text);
    assert.throws(() => securityHeaders(NGINX_CONF, text), /is not one set/);
  }
  assert.equal(parseSnippet(line), "'sha256-YQ=='");
});

test('[271-S08] refuses a header with an nginx variable it cannot resolve', () => {
  assert.throws(
    () => serverHeaders('add_header X-Test "$unknown" always;'),
    /X-Test uses \$unknown/,
  );
  assert.throws(
    () => serverHeaders('add_header X-Test "${unknown}" always;'),
    /X-Test uses \$\{unknown/,
  );
});

test('[271-S08] refuses an add_header it cannot read exactly', () => {
  for (const line of [
    'add_header X-Test "a";',
    'add_header X-Test "a" always',
    'add_header X-Test always;',
    'add_header X-Test "" always;',
    'add_header X-Test "a\\"b" always;',
    'add_header X-Test "a\nb" always;',
  ]) {
    assert.throws(() => serverHeaders(line), /add_header/, line);
  }
});

test('reads add_header in any layout that nginx accepts', () => {
  assert.deepEqual(
    serverHeaders(
      `add_header X-A "a"\n  always; add_header X-B 'b' always; add_header X-C c always;`,
    ),
    { 'X-A': 'a', 'X-B': 'b', 'X-C': 'c' },
  );
});

test('refuses an add_header in a one-line block', () => {
  assert.throws(
    () => serverHeaders('location / { add_header X-Test "a" always; }'),
    /add_header in server > location/,
  );
});

test('refuses an add_header in a multi-line block', () => {
  for (const block of ['location /docs/', 'location ~ "^/v\\d{1}/"', 'if ($x)'])
    assert.throws(
      () =>
        serverHeaders(
          `add_header X-A "a" always;\n${block} {\n  add_header X-B "b" always;\n}`,
        ),
      /add_header in server > (location|if)/,
      block,
    );
});

test('refuses an add_header in a nested block', () => {
  assert.throws(
    () =>
      serverHeaders(
        'location / {\n  limit_except GET {\n    deny all;\n  }\n  add_header X-A "a" always;\n}',
      ),
    /add_header in server > location/,
  );
});

test('refuses an add_header outside the server block', () => {
  assert.throws(
    () =>
      securityHeaders(
        'add_header X-A "a" always;\nserver {\n}\n',
        snippet(["'sha256-a'"]),
      ),
    /add_header in the top level/,
  );
});

test('refuses a directive that changes how add_header is inherited', () => {
  assert.throws(
    () => serverHeaders('location / {\n  add_header_inherit off;\n}'),
    /add_header_inherit/,
  );
});

test('refuses an add_header that a missing semicolon hides', () => {
  for (const body of [
    'add_header X-A "a" always\nlocation / {\n}',
    'server_tokens off\nadd_header X-A "a" always;',
  ])
    assert.throws(() => serverHeaders(body), /no ; .*add_header/, body);
});

test('reads quoted directive and header names as nginx does', () => {
  assert.deepEqual(
    serverHeaders(`"add_header" "X-A" "a" always;\nadd_header 'X-B' b always;`),
    { 'X-A': 'a', 'X-B': 'b' },
  );
  assert.throws(
    () => serverHeaders(`location / {\n  'add_header' X-A "a" always;\n}`),
    /add_header in server > location/,
  );
  assert.throws(
    () => serverHeaders('add_header "X A" "a" always;'),
    /is not add_header <Name>/,
  );
});

test('refuses a second server block', () => {
  assert.throws(
    () =>
      securityHeaders(
        'server {\n  add_header X-A "a" always;\n}\nserver {\n  add_header X-B "b" always;\n}\n',
        snippet(["'sha256-a'"]),
      ),
    /more than one server block/,
  );
});

test('refuses a header that is set twice', () => {
  assert.throws(
    () =>
      serverHeaders('add_header X-A "a" always;\nadd_header x-a "b" always;'),
    /x-a twice/,
  );
});

test('refuses an include other than the hash snippet', () => {
  assert.throws(
    () => serverHeaders('include /etc/nginx/more.conf;'),
    /includes \/etc\/nginx\/more\.conf/,
  );
  assert.deepEqual(
    serverHeaders(
      'include /usr/share/nginx/html/_nginx/csp-script-hashes.conf;',
    ),
    {},
  );
});

test('keeps a # inside a quoted value', () => {
  assert.deepEqual(
    serverHeaders(
      `add_header X-A "a # b" always; # add_header X-No "no" always;\nadd_header X-B 'b#c' always;\nadd_header X-C c#d always;`,
    ),
    { 'X-A': 'a # b', 'X-B': 'b#c', 'X-C': 'c#d' },
  );
});

test('ignores braces, semicolons and add_header in comments and strings', () => {
  assert.deepEqual(
    serverHeaders(
      `# } add_header X-No "no" always;\nadd_header X-A "a; } b {" always;\nadd_header X-B "add_header" always;`,
    ),
    { 'X-A': 'a; } b {', 'X-B': 'add_header' },
  );
});

test('sends the nginx values over headers that the server sets itself', async () => {
  class Response extends ServerResponse {}
  alwaysSend(Response.prototype, { 'X-A': 'nginx' });
  const own = { 'x-a': 'own', 'X-Own': 'kept' };
  const responders = {
    setHeader: (response) => {
      response.setHeader('x-a', 'own');
      response.setHeader('X-Own', 'kept');
      response.end();
    },
    object: (response) => response.writeHead(200, own).end(),
    reason: (response) => response.writeHead(200, 'Fine', own).end(),
    array: (response) =>
      response.writeHead(200, Object.entries(own).flat()).end(),
  };
  let respond;
  const server = createServer({ ServerResponse: Response }, (_, response) =>
    respond(response),
  );
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const [form, responder] of Object.entries(responders)) {
      respond = responder;
      const response = await fetch(
        `http://127.0.0.1:${server.address().port}/`,
      );
      assert.equal(response.headers.get('x-a'), 'nginx', form);
      assert.equal(response.headers.get('x-own'), 'kept', form);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

const CHECK_SNIPPET = fileURLToPath(
  new URL('../tools/check-csp-snippet.mjs', import.meta.url),
);
const checkSnippet = (text) => {
  const dir = mkdtempSync(join(tmpdir(), 'csp-snippet-'));
  try {
    const path = join(dir, 'csp-script-hashes.conf');
    writeFileSync(path, text);
    return spawnSync(process.execPath, [CHECK_SNIPPET, path], {
      encoding: 'utf-8',
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test('[271-S04] the image check passes the hash line and fails anything else', () => {
  assert.equal(checkSnippet(snippet(["'sha256-YQ=='"])).status, 0);
  const extra = checkSnippet(
    `${snippet(["'sha256-YQ=='"])}location /x { alias /; }\n`,
  );
  assert.equal(extra.status, 1);
  assert.match(extra.stderr, /is not exactly one set \$csp_script_hashes line/);
});

/** The directives of the policy, each as a list of its sources. */
const directives = (policy) =>
  Object.fromEntries(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );

test('[271-S03] nginx.conf sends the specified policies', () => {
  const headers = readSecurityHeaders(outputRoot);
  const csp = directives(headers['Content-Security-Policy']);
  assert.deepEqual(csp['default-src'], ["'self'"]);
  assert.equal(csp['script-src'][0], "'self'");
  assert.ok(csp['script-src'].includes("'wasm-unsafe-eval'"));
  assert.ok(
    csp['script-src'].some((source) => source.startsWith("'sha256-")),
    'script-src has no hashes',
  );
  for (const unsafe of ["'unsafe-inline'", "'unsafe-eval'", '*', 'data:']) {
    assert.ok(
      !csp['script-src'].includes(unsafe),
      `script-src allows ${unsafe}`,
    );
  }
  assert.deepEqual(csp['style-src'], ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(csp['img-src'], ["'self'", 'data:']);
  // Vite inlines the smallest Fontsource subsets into the stylesheet
  assert.deepEqual(csp['font-src'], ["'self'", 'data:']);
  assert.deepEqual(csp['connect-src'], ["'self'", STATS_HOST]);
  assert.deepEqual(csp['worker-src'], ["'self'"]);
  assert.deepEqual(csp['manifest-src'], ["'self'"]);
  assert.deepEqual(csp['object-src'], ["'none'"]);
  assert.deepEqual(csp['base-uri'], ["'self'"]);
  assert.deepEqual(csp['form-action'], ["'self'"]);
  assert.deepEqual(csp['frame-ancestors'], ["'self'"]);

  const permissions = headers['Permissions-Policy'].split(/,\s*/);
  for (const feature of [
    'camera',
    'microphone',
    'geolocation',
    'payment',
    'usb',
  ])
    assert.ok(permissions.includes(`${feature}=()`), `${feature} is allowed`);
  assert.ok(
    !permissions.some((entry) => entry.startsWith('clipboard-write=')),
    'the copy buttons need clipboard-write',
  );
});
