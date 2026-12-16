<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img src="docs/assets/banner-light.svg" width="100%" alt="Dōdd Workspace Automation pack: commit the workspace's notes, tasks and logs on a schedule, local by default. Install with dodd packs install workspace-automation.">
</picture>

<p>
  <a href="https://github.com/Dodd-Zone/dodd"><b>Dōdd core</b></a> ·
  <a href="#install"><b>Install</b></a> ·
  <a href="https://github.com/Dodd-Zone/dodd/blob/main/docs/maintenance.md#committing-workspace-content"><b>Docs</b></a> ·
  <a href="https://github.com/Dodd-Zone/dodd-pack-workspace-automation/tags"><b>Releases</b></a> ·
  <a href="CHANGELOG.md"><b>Changelog</b></a> ·
  <a href="https://dodd.zone"><b>Website</b></a>
</p>

<a href="https://github.com/Dodd-Zone/dodd-pack-workspace-automation/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/Dodd-Zone/dodd-pack-workspace-automation/ci.yml?branch=main&style=flat-square&label=ci"></a>
<a href="https://github.com/Dodd-Zone/dodd-pack-workspace-automation/tags"><img alt="Latest release tag" src="https://img.shields.io/github/v/tag/Dodd-Zone/dodd-pack-workspace-automation?sort=semver&style=flat-square&label=release"></a>
<a href="dodd.pack.yaml"><img alt="Supports Dōdd core 0.60 and 0.61" src="https://img.shields.io/badge/core-%3E%3D0.60%20%3C0.62-5f6b69?style=flat-square"></a><!-- core range = host.core in dodd.pack.yaml: update this badge with the range -->
<a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/Dodd-Zone/dodd-pack-workspace-automation?style=flat-square"></a>

</div>

An optional pack for [Dōdd](https://github.com/Dodd-Zone/dodd): scheduled maintenance for a
workspace. It has one job, `content-commit`, which commits the workspace's `content/` and
`profiles/` trees into the workspace's own Git repository, so session logs, notes and tasks that
Dōdd or an agent wrote get a history without anyone running `git commit`.

**Contents:** [What you get](#what-you-get) · [Install](#install) · [How it plugs in](#how-it-plugs-in) ·
[What content-commit does](#what-content-commit-does) · [The push risk](#the-push-risk) ·
[Compatibility](#compatibility-and-support) · [Contributing](#contributing-and-security)

## What you get

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/assets/icons/commit.svg" width="40" alt=""><br>
<b>A history for your workspace</b><br>
<sub>Every changed, deleted or untracked file under <code>content/</code> and <code>profiles/</code>, committed with a <code>Committed-by: commit-content</code> trailer.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/assets/icons/clock.svg" width="40" alt=""><br>
<b>Every 30 minutes</b><br>
<sub>At :20 and :50, from the Dōdd scheduler. Off until you switch it on in System › Jobs.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/assets/icons/shield.svg" width="40" alt=""><br>
<b>Checked first</b><br>
<sub>The workspace must be a Git checkout on <code>main</code>; staged files are scanned for tokens and private keys, and a finding commits nothing.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/assets/icons/lock.svg" width="40" alt=""><br>
<b>Local by default</b><br>
<sub>It never pushes unless you opt in with <code>push: true</code>, and the push never forces.</sub>
</td>
</tr>
</table>

## Install

> [!IMPORTANT]
> You need a Dōdd core in `>=0.60.0 <0.62.0` (`host.core` in [`dodd.pack.yaml`](dodd.pack.yaml)),
> Node and Git, and a workspace that is its own Git checkout on `main`.

Pick it when `setup` offers the catalog packs (`--packs workspace-automation`), or add it later.
With the dashboard stopped:

```bash
dodd packs install workspace-automation         # shows what it would install; changes nothing
dodd packs install workspace-automation --yes   # installs its newest release that fits the core
```

Add the line it prints to `moduleRoots` in the workspace's `dodd.config.yaml`
(`- ../packages/dodd-pack-workspace-automation/modules`) and run `dodd start`. Then switch the job on
in System › Jobs, with the workspace on `main`.

<details>
<summary><b>Install from a clone</b></summary>

<br>

Clone this repository beside the workspace
(`git clone https://github.com/Dodd-Zone/dodd-pack-workspace-automation.git`) and check out the
release tag `v0.3.1`, next to a compatible Dōdd core. Add this pack's `modules` directory to
`moduleRoots` in the workspace configuration, and restart the dashboard. Then switch the job on in
System › Jobs, with the workspace on `main`.

Scheduled Node jobs receive `DODD_CORE_ROOT` and `DODD_WORKSPACE_ROOT` from core. Set them
explicitly for manual runs: `node modules/workspace-automation/jobs/content-commit/run.mjs`.

</details>

## How it plugs in

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/pack-dark.png">
  <img src="docs/assets/pack-light.png" width="100%" alt="Workspace Automation pack: dodd packs install workspace-automation --yes, the core's gate, then its one contribution: the content-commit job (off by default) → the workspace's Git history, local commits, pushed only if you opt in.">
</picture>

## What `content-commit` does

Every 30 minutes (at :20 and :50) the job runs the installed core's
`ops/scripts/commit-content.mjs --machine`. That script commits the workspace's `content/` and
`profiles/` trees into the workspace's own Git repository.

- **What it selects:** every changed, deleted or untracked file under `content/` and `profiles/`.
  Git ignore rules apply to untracked files. A tracked file stays eligible even if an ignore rule
  now matches it.
- **What it checks first:** the workspace must be the top of a Git checkout on `main`. Runs are
  serialized. The staged files are scanned for secrets (tokens and private keys); on a finding
  nothing is committed. Every commit carries a `Committed-by: commit-content` trailer, and each one
  is recorded in `.dodd/commit-content.jsonl`.
- **What it does not do by default:** it does not push. The job commits locally only.

The exact selection and publication rules belong to the core's `commit-content.mjs`, so they change
with the core version. See "Committing workspace content" in the core's
[docs/maintenance.md](https://github.com/Dodd-Zone/dodd/blob/main/docs/maintenance.md#committing-workspace-content).

## The push risk

The job is **off by default**, and publishing is a second, separate opt-in.

- **Local commits** only change the workspace's Git history. Review what the job would select
  before you enable it, and again before you upgrade the core, since the core decides the selection.
- The push never forces. A remote that has moved is rebased once, only when the index and worktree
  are clean and the script made every outgoing commit. Otherwise the commits stay local and the run
  prints a notice.

> [!WARNING]
> **Publishing (`push: true`) sends the workspace's content to `origin main`.** Content can hold
> private notes, names and customer or work records, and the secret scan checks only for tokens and
> private keys, not for personal or confidential text. A pushed commit is hard to take back. Turn it
> on only when `origin` is a private repository you control, after you have checked the destination
> and the unpublished history (`commit-content.mjs --machine --push --dry-run` previews both).

To publish, set this in `dodd.config.yaml`. Only the boolean `true` publishes; any other value keeps
the job local.

```yaml
modules:
  workspace-automation:
    config:
      push: true
```

## Compatibility and support

- **Core:** `dodd.pack.yaml` declares `host.core: ">=0.60.0 <0.62.0"`. The pack is tested on core
  0.60.0 and on a 0.61 build before the 0.61.0 release: its contract self-test checks that the gate reports it
  active inside that range and holds it outside, and that the job commits in a disposable workspace.
  The job runs the core's `ops/scripts/commit-content.mjs` by path (listed under `x-core-internals`
  in the manifest).
- **Platforms:** plain Node and Git, no native code. Windows and Linux (CI, Node 24 and 26); macOS is
  unverified.
- **Harnesses:** the job does not depend on Claude Code, Codex or Antigravity; it runs from the Dōdd
  scheduler.

<details>
<summary><b>Development</b></summary>

<br>

`node scripts/contract.selftest.mjs` (with `DODD_CORE_ROOT` set to a core checkout) runs the manifest
through the core's pack host and runs the job against that core in a disposable Git workspace.
`node modules/workspace-automation/selftest.mjs` runs the job's runner against a fake core. It
proves the job is local by default, publishes only for the boolean `true`, and passes the
committer's exit code through. The committer itself is tested in the core. The images in this README
are built from [docs/assets/src](docs/assets/src/README.md).

</details>

## Contributing and security

Contributions are welcome. Read the [contributing guide](https://github.com/Dodd-Zone/.github/blob/main/CONTRIBUTING.md)
first: pull requests go to `stage`, small and with one purpose. Report security problems
privately, as described in the [security policy](https://github.com/Dodd-Zone/.github/blob/main/SECURITY.md),
not in a public issue. Everyone taking part follows the
[code of conduct](https://github.com/Dodd-Zone/.github/blob/main/CODE_OF_CONDUCT.md).
Questions and bugs go to [issues](https://github.com/Dodd-Zone/dodd-pack-workspace-automation/issues).

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 Dodd contributors.

<div align="center">
<br>
<sub><a href="https://dodd.zone">dodd.zone</a> · A pack for the <a href="https://github.com/Dodd-Zone/dodd">Dōdd core</a> · MIT licensed</sub>
</div>
