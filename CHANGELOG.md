# Changelog

## Unreleased

## 0.3.6 (2027-01-04)

- **Changed:** Works with Dodd core 0.67.
- **Fixed:** The README says which files content-commit leaves out.

### Upgrade notes

None.

## 0.3.5 (2026-12-24)

- **Changed:** Support Dodd 0.66.x — host.core is >=0.60.0 <0.67.0. The minimum core version is unchanged.
- **Changed:** The README shows its pictures in dark only, like the app.

### Upgrade notes

None.

## 0.3.4 (2026-12-22)

- **Changed:** Support Dodd 0.65.x — host.core is >=0.60.0 <0.66.0. The minimum core version is unchanged.
- **Changed:** The README has a new banner with the green and platinum logo, and a version of it for phones.
- **Fixed:** The pack's contract test works with Dodd 0.64.1 and newer, which commit a file only after it has been unchanged for 10 minutes.
- **Security:** A manual CI run tests only a released core: core-ref must be a vX.Y.Z tag.
- **Security:** Pin CI actions to reviewed commits so moving a version tag cannot change what runs.

### Upgrade notes

None.

## 0.3.3 (2026-12-19)

Workspace Automation pack (`Dodd-Zone/dodd-pack-workspace-automation`).

- **Changed:** Support Dodd 0.64.x — host.core is >=0.60.0 <0.65.0. The minimum core version is unchanged.

### Upgrade notes

None.

## 0.3.2 (2026-12-18)

- **Changed:** The pack now supports core 0.62.x and 0.63.x. The supported range is `>=0.60.0 <0.64.0`. The contract test checks both new minor versions and verifies that core 0.64.0 holds the pack.

### Upgrade notes

- **Before:** If the workspace has a `dodd.packs.lock.json`, back it up and refresh the Workspace Automation entry with version 0.3.2 and its installed artifact identity.
- **Verify:** System > Jobs lists `content-commit` with its previous setting. The job remains off by default.

## 0.3.1 (2026-12-16)

- **Changed:** Supports core 0.61: `host.core` is now `>=0.60.0 <0.62.0` (was `>=0.60.0 <0.61.0`), so the pack stays active on core 0.60.x and 0.61.x. No change to the job: the core's `ops/scripts/commit-content.mjs` it runs did not change between core 0.60.0 and 0.61. The contract self-test now expects core 0.60.0, 0.60.99, 0.61.0 and 0.61.99 to activate the pack and core 0.53.0, 0.59.99 and 0.62.0 to hold it.

### Upgrade notes

- **Before:** if the workspace has a `dodd.packs.lock.json`, back it up, then refresh the Workspace Automation entry to version 0.3.1 and the new installed artifact identity.
- **Verify:** `content-commit` is listed in System > Jobs (off by default, or as you left it).

## 0.3.0 (2026-12-15)

- **Changed:** First public release, from the Dodd-Zone organization: `host.core` is now `>=0.60.0 <0.61.0` (was `>=0.51.0 <0.54.0`), tested on core v0.60.0. The contract self-test now expects core 0.60.x to activate the pack and core 0.53.0, 0.59.99 and 0.61.0 to hold it. CI uses hosted runners and an anonymous core checkout; the repository starts from one snapshot commit. No change to the job: it is still off by default and local only unless `push: true`.

### Upgrade notes

- **Before:** install this release before or together with core 0.60.0: a core outside `>=0.60.0 <0.61.0` holds the pack (`core-out-of-range`).
- **Before:** if the workspace has a `dodd.packs.lock.json`, back it up, then refresh the Workspace Automation entry to version 0.3.0, source `dodd-zone`, and the new installed artifact identity.
- **Verify:** `content-commit` is listed in System > Jobs (off by default, or as you left it).

## 0.2.1 (2026-12-15)

- Supports core 0.53: `host.core` is now `>=0.51.0 <0.54.0`. No change to the job; the contract self-test now expects core 0.53.x to activate the pack and core 0.54.0 to hold it. Tested on core 0.51.0 and 0.53.0.

## 0.2.0

- **Added:** `dodd.pack.yaml`, a `dodd.pack/1` manifest. The pack's one job, `content-commit`, is a declared contribution, and `host.core` is `>=0.51.0 <0.53.0` (tested on core 0.51.0 and core stage).
- **Added:** `scripts/contract.selftest.mjs`, run by CI: the manifest parses with the core's pack host, the gate reports the pack active inside the range and holds it outside, and the job commits a file in a disposable workspace.
- **Added:** `.gitattributes` (LF line endings).
- **Changed:** `package.json` lists `dodd.pack.yaml` in `files`.
- No change to the job's behaviour: it is still off by default and local only unless `push: true`.

### Upgrade notes

- **Automatic:** nothing to do on core 0.51 or later. On core 0.50.x the gate holds the pack (outside `host.core`); stay on 0.1.0 there.
- **Verify:** `content-commit` is listed in System > Jobs (off by default).
