#!/usr/bin/env bash
# Smoke test of a running site container: pages, redirects, 404 and headers.
# Usage: smoke-test.sh <base-url>, for example http://127.0.0.1:8080
set -euo pipefail

base_url="${1:?usage: smoke-test.sh <base-url>}"
failures=0

fail() {
  echo "FAIL: $*" >&2
  failures=$((failures + 1))
}

# expect_status <path> <status>
expect_status() {
  local status
  status=$(curl -s -o /dev/null -w '%{http_code}' "$base_url$1" || true)
  [[ "$status" == "$2" ]] || fail "$1 returned $status, expected $2"
}

# expect_header <path> <header line pattern (case-insensitive ERE)>
expect_header() {
  local headers
  headers=$(curl -s -o /dev/null -D - "$base_url$1" | tr -d '\r' || true)
  grep -qiE "$2" <<<"$headers" || fail "$1 has no header matching '$2'"
}

if ! curl -s -o /dev/null "$base_url/"; then
  echo "FAIL: $base_url is not reachable" >&2
  exit 1
fi

expect_status / 200
expect_status /docs/ 200

# Every page the sitemaps list (the landing page, all guides and reference
# pages), as paths on this server.
pages=()
sitemap_index=$(curl -s "$base_url/sitemap-index.xml" || true)
for sitemap in $(grep -oE '<loc>[^<]+</loc>' <<<"$sitemap_index" | sed -E 's#</?loc>##g; s#^https?://[^/]+##' || true); do
  sitemap_xml=$(curl -s "$base_url$sitemap" || true)
  while IFS= read -r page; do
    pages+=("$page")
  done < <(grep -oE '<loc>[^<]+</loc>' <<<"$sitemap_xml" | sed -E 's#</?loc>##g; s#^https?://[^/]+##' || true)
done
if ((${#pages[@]} == 0)); then
  fail "the sitemaps list no pages"
fi
for page in "${pages[@]}"; do
  expect_status "$page" 200
done
grep -qx '/docs/guides/getting-started/' < <(printf '%s\n' "${pages[@]}") ||
  fail "the sitemaps do not list the getting started guide"

expect_status /does-not-exist/ 404
# The base image's own error page must not be reachable.
expect_status /50x.html 404
not_found_page=$(curl -s "$base_url/does-not-exist/" || true)
grep -q '<title>404 | nx-astro</title>' <<<"$not_found_page" ||
  fail "the 404 response is not the site's 404 page"

# A directory without its trailing slash redirects, relative to the host.
expect_status /docs 301
expect_header /docs '^location: /docs/$'

expect_header / '^x-content-type-options: nosniff$'
expect_header / '^x-frame-options: SAMEORIGIN$'
expect_header / '^referrer-policy: strict-origin-when-cross-origin$'
expect_header / '^cache-control: no-cache$'
expect_header /does-not-exist/ '^x-content-type-options: nosniff$'

# [271-S04] The policy carries the build's inline script hashes and never
# allows inline scripts wholesale; the hash snippet itself is not served.
for path in / /docs/guides/getting-started/ /does-not-exist/; do
  expect_header "$path" "^content-security-policy: default-src 'self'; script-src 'self' 'sha256-[^;]+ 'wasm-unsafe-eval';"
  expect_header "$path" "^content-security-policy: .*connect-src 'self' https://stats\.geekvetica\.cloud;"
  expect_header "$path" "^content-security-policy: .*frame-ancestors 'self'$"
  expect_header "$path" '^permissions-policy: .*camera=\(\).*microphone=\(\)'
done
csp=$(curl -s -o /dev/null -D - "$base_url/" | tr -d '\r' | grep -i '^content-security-policy:' || true)
if grep -qiE "script-src[^;]*'unsafe-inline'" <<<"$csp"; then
  fail "script-src allows 'unsafe-inline'"
fi
expect_status /_nginx/csp-script-hashes.conf 404

landing_page=$(curl -s "$base_url/" || true)
asset=$(grep -oE '/_astro/[^"]+\.css' <<<"$landing_page" | head -n 1 || true)
if [[ -n "$asset" ]]; then
  expect_status "$asset" 200
  expect_header "$asset" '^cache-control: public, max-age=31536000, immutable$'
else
  fail "the landing page links no /_astro/ stylesheet"
fi

# server_tokens off: no nginx version in the Server header.
expect_header / '^server: nginx$'

if ((failures > 0)); then
  echo "$failures smoke check(s) failed" >&2
  exit 1
fi
echo "All smoke checks passed against $base_url"
