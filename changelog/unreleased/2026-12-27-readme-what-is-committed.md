---
type: Fixed
summary: "The README says which files content-commit leaves out."
---

## What changed

- Since Dodd 0.64.1 a file changed in the last 10 minutes waits for a later run, and new files under `content/` in `_parts/` or `_tools/`, or named `*.tmp`, are left out.
- Install: `dodd packs install <id> --yes` adds the pack to `moduleRoots` itself since Dodd 0.66.1.
