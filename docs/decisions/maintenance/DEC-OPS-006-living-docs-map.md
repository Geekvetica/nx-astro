---
status: accepted
date: 2026-12-16
area: documentation
covers: ['docs/**']
---

# DEC-OPS-006

**`docs/` has a thin living-docs map; the long guides stay beside it**

Supersedes: -

## Context

`docs/README.md` was a list of links with no record of which code each doc covers. Reviews of #262, #280 and #281 found no doc for the site, the workflows or the package manifest (#264). Alternatives: keep the list and record why; convert all guides to short docs at once; add a map with a thin baseline and leave the guides alone.

## Decision

- `docs/README.md` is the root map of the `gv-maintain-docs` layout. Each section index says which paths a doc covers and at which commit it was last checked.
- Short docs cover the overall shape, the site, the plugin package, the workspace config and the workflows. Other areas have a `Not documented yet` row until a task changes them and writes the doc.
- The long guides for users and maintainers keep their paths. Short docs link to them and do not repeat them.

## Consequences

- A change to a covered path updates its doc and index row in the same pull request.
- Some facts are in a guide and in a short doc. The short doc is the one that is checked; correct the guide when they differ.
- Existing maintenance guides have no `Covers` and `Verified` values until someone reads them in full against the code. Until then, the short doc of their area links to them.
