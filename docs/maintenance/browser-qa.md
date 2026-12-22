# Browser QA

Browser QA checks a pull request that changes the site (`apps/site`) in Chromium, on the pull request's exact commit. The agent workflow runs it with `gv-qa-pr` and reads its settings from `qa.browser` in `.ai/agentic.config.json` on `main`, never from the pull request.

## Procedure

Run these in a fresh checkout of the pull request's commit, in this order:

| Step    | Command                          | What it does                                                                                                            |
| ------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Install | `pnpm install --frozen-lockfile` | Installs the locked dependencies. It downloads no browser                                                               |
| Start   | `pnpm exec nx run site:qa-start` | Builds the site, serves it on `http://127.0.0.1:4329` and returns once the site answers. It fails if the port is in use |
| Test    | `pnpm exec nx run site:qa-test`  | Runs the browser tests in `apps/site/e2e` against that server                                                           |
| Stop    | `pnpm exec nx run site:qa-stop`  | Stops that server, and only that one                                                                                    |

- **Browser:** Playwright 1.65.2 (`providerVersion`) uses the Chromium build from the shared cache (`~/.cache/ms-playwright`). Install it once per machine with `pnpm exec playwright install chromium`; QA never downloads it.
- **Fixtures:** none. The site is static and has no accounts or data.
- **Per-run input:** set `SITE_QA_STATE_DIR` for start and stop to keep the server's process record and log in the QA state directory instead of `apps/site/.qa/`.
- **Evidence:** every test writes a full-page screenshot to `apps/site/test-results/<test>/screenshot-<width>.png` (ignored by git). A failing test also attaches the page's console errors and failed requests.
- **Cleanup:** the workflow removes the checkout only when nothing ignored is left outside `cleanup.generated` and `screenshotsDir` in that config. Add the path of any new byproduct of the install, build or tests to `cleanup.generated`: a named relative path, never a glob.
- **Scenarios:** a test that covers a planned scenario carries its ID in the name, for example `[256-S05]`. Tests from issues without scenario IDs carry none.
- **Real idle callbacks:** the `real-idle` project runs last, on its own, with one retry. A test that passes only on the retry is reported as flaky and does not fail the run. Why: [Site](../technical/site.md#idle-callbacks-in-the-browser-tests).
- **Viewports:** the tests cover 360, 390, 768 and 1440 px, in the dark and light themes.

Screenshots show only the public site, so they can be published on the pull request.
