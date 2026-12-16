# Dodd Workspace Automation pack

Optional scheduled maintenance for a Dodd workspace. It has one job,
`content-commit`.

## What `content-commit` does

Every 30 minutes (at :20 and :50) the job runs the
installed core's `ops/scripts/commit-content.mjs --machine`. That script commits
the workspace's `content/` and `profiles/` trees into the workspace's own Git
repository, so session logs, notes and tasks that Dodd or Claude wrote get a
history without anyone running `git commit`.

- **What it selects:** every changed, deleted or untracked file under `content/`
  and `profiles/`. Git ignore rules apply to untracked files. A tracked file stays
  eligible even if an ignore rule now matches it.
- **What it checks first:** the workspace must be the top of a Git checkout on
  `main`. Runs are serialized. The staged files are scanned for secrets (tokens
  and private keys); on a finding nothing is committed. Every commit carries a
  `Committed-by: commit-content` trailer, and each one is recorded in
  `.dodd/commit-content.jsonl`.
- **What it does not do by default:** it does not push. The job commits locally
  only.

The exact selection and publication rules belong to the core's
`commit-content.mjs`, so they change with the core version. See "Committing
workspace content" in the core's `docs/maintenance.md`.

## The push risk

The job is **off by default**, and publishing is a second, separate opt-in.

- **Local commits** only change the workspace's Git history. Review what the job
  would select before you enable it, and again before you upgrade the core, since
  the core decides the selection.
- **Publishing (`push: true`) sends the workspace's content to `origin main`.**
  Content can hold private notes, names and customer or work records, and the
  secret scan checks only for tokens and private keys, not for personal or
  confidential text. A pushed commit is hard to take back. Turn it on only when
  `origin` is a private repository you control, after you have checked the
  destination and the unpublished history (`commit-content.mjs --machine --push
  --dry-run` previews both).
- The push never forces. A remote that has moved is rebased once, only when the
  index and worktree are clean and the script made every outgoing commit.
  Otherwise the commits stay local and the run prints a notice.

To publish, set this in `dodd.config.yaml`. Only the boolean `true` publishes; any
other value keeps the job local.

```yaml
modules:
  workspace-automation:
    config:
      push: true
```

## Install

Clone this repository beside the workspace (`git clone https://github.com/Dodd-Zone/dodd-pack-workspace-automation.git`)
and check out the release tag `v0.3.1`, next to a compatible Dodd core. Add this pack's `modules` directory to
`moduleRoots` in the workspace configuration, and restart the dashboard.
Then switch the job on in System > Jobs, with the workspace on `main`.

Scheduled Node jobs receive `DODD_CORE_ROOT` and `DODD_WORKSPACE_ROOT` from core.
Set them explicitly for manual runs: `node modules/workspace-automation/jobs/content-commit/run.mjs`.

## Compatibility and support

- **Core:** `dodd.pack.yaml` declares `host.core: ">=0.60.0 <0.62.0"`. The
  pack is tested on core 0.60.0 and a core 0.61 development build: its contract self-test checks that the gate
  reports it active inside that range and holds it outside, and that the
  job commits in a disposable workspace. The job runs the core's
  `ops/scripts/commit-content.mjs` by path (listed under `x-core-internals` in
  the manifest).
- **Platforms:** plain Node and Git, no native code. Windows and Linux (CI,
  Node 24 and 26); macOS is unverified.
- **Harnesses:** the job does not depend on Claude Code, Codex or Antigravity; it
  runs from the Dodd scheduler.

## Development

`node scripts/contract.selftest.mjs` (with `DODD_CORE_ROOT` set to a core checkout) runs
the manifest through the core's pack host and runs the job against that core in a
disposable Git workspace. `node modules/workspace-automation/selftest.mjs` runs the job's runner against a
fake core. It proves the job is local by default, publishes only for the
boolean `true`, and passes the committer's exit code through. The committer
itself is tested in the core.

## Contributing and security

Contributions are welcome. Read the [contributing guide](https://github.com/Dodd-Zone/.github/blob/main/CONTRIBUTING.md)
first: pull requests go to `stage`, small and with one purpose. Report security problems
privately, as described in the [security policy](https://github.com/Dodd-Zone/.github/blob/main/SECURITY.md),
not in a public issue. Everyone taking part follows the
[code of conduct](https://github.com/Dodd-Zone/.github/blob/main/CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 Dodd contributors.
