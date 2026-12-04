---
status: accepted
date: 2026-12-03
area: agent-workflow
covers: ['.ai/**']
---

# DEC-OPS-001

**Agents may merge low- and medium-risk pull requests**

Supersedes: -

## Context

Without a config, the workflow defaults let agents merge low-risk pull requests only. Alternatives: the owner merges everything; low risk only; medium risk in `shadow` mode, which records what it would have merged; medium risk in `live` mode.

## Decision

- Agents merge low-risk pull requests after a `ready-to-merge` verdict, and medium-risk ones after a Codex pass on the same commit as well (`mediumMode: live`).
- The owner merges high-risk pull requests and changes to the merge, review or docs settings or to agent instruction files.
- The external review sends diffs and repository content to OpenAI. The owner approved this.
- Pull request CI may run narrower forms of the configured checks (`nx affected`, `nx build nx-astro`); `pnpm format:check` is a narrower form for local use. These are accepted differences, not contradictions.

## Consequences

- Fewer stops during multi-issue work; a wrong verdict can reach `main`, so reverts must stay easy.
- The `general` ruleset requires a pull request and `CI Success` on `main`. It asks for no approval, so agents can merge low- and medium-risk pull requests, and lets organization admins bypass it for the release push. Agents use an account that can bypass it, and the workflow forbids them to. Revisit after a bad agent merge.
- Browser QA is configured for the site (`qa.browser`, see [Browser QA](../../maintenance/browser-qa.md)); browser-visible pull requests need its pass before an agent merge.
