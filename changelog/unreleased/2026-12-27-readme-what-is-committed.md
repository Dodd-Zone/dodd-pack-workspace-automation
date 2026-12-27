---
type: Fixed
summary: "The README says which files content-commit leaves out."
---

## What changed

- A file changed in the last 10 minutes waits for a later run (since Dodd 0.64.1). New files in `_parts/` or `_tools/`, or named `*.tmp`, are never committed.
- Install: `dodd packs install <id> --yes` adds the pack to `moduleRoots` itself since Dodd 0.66.1.
