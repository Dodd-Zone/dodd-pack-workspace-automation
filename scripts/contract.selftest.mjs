#!/usr/bin/env node
// The pack's manifest against the core's pack host: it parses as dodd.pack/1, the core's
// gate reports the pack active on the supported cores and holds it outside the range, every
// module part the host runs is declared, and the content-commit job, started as its config.yaml says, really
// commits in a disposable workspace. DODD_CORE_ROOT names a core checkout within host.core.
//
//   DODD_CORE_ROOT=<core> node scripts/contract.selftest.mjs

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const PACK = fileURLToPath(new URL("..", import.meta.url));
const CORE = process.env.DODD_CORE_ROOT?.trim();
if (!CORE) throw new Error("Set DODD_CORE_ROOT to a Dodd core checkout.");
const fromCore = (rel) => import(pathToFileURL(path.join(CORE, "packages", "core-lib", "src", rel)).href);
// The pack has no dependencies of its own: the module manifest is parsed with the core's yaml.
const YAML = createRequire(path.join(CORE, "packages", "core-lib", "package.json"))("yaml");
const { parsePackManifest } = await fromCore("pack-host.mjs");
const { gatePacks } = await fromCore("pack-gate.mjs");
const { mapModuleParts } = await fromCore("pack-contributions.mjs");

let pass = 0;
let total = 0;
function check(name, cond, detail = "") {
  total++;
  if (cond) pass++;
  console.log(`${cond ? "OK  " : "FAIL"} ${name}${detail && !cond ? `  (${String(detail).slice(0, 400)})` : ""}`);
}

const parsed = parsePackManifest(fs.readFileSync(path.join(PACK, "dodd.pack.yaml"), "utf8"));
check("dodd.pack.yaml is a valid dodd.pack/1 manifest", parsed.ok, JSON.stringify(parsed.errors));
const m = parsed.manifest ?? {};
const pkg = JSON.parse(fs.readFileSync(path.join(PACK, "package.json"), "utf8"));
check("id is workspace-automation", m.id === "workspace-automation", m.id);
check("manifest version equals package.json version", m.version === pkg.version, `${m.version} vs ${pkg.version}`);
check("uses pack API 1 and names no artifact", m.packApi === 1 && m.artifact === undefined);
check("requires no capabilities", m.requires?.capabilities?.length === 0);
check("runs on every platform", (m.platforms ?? []).length === 0, JSON.stringify(m.platforms));
for (const c of m.contributions ?? []) check(`contribution ${c.id}: entry ${c.entry} exists`, fs.existsSync(path.join(PACK, c.entry)));
for (const c of m.contributions ?? []) for (const f of c.files ?? []) check(`contribution ${c.id}: listed file ${f} exists`, fs.existsSync(path.join(PACK, f)));
const types = (m.contributions ?? []).map((c) => `${c.type}:${c.id}`).sort().join(",");
check("declares exactly the content-commit job", types === "job:content-commit", types);
const internals = YAML.parse(fs.readFileSync(path.join(PACK, "dodd.pack.yaml"), "utf8"))["x-core-internals"];
check("lists the core script the job calls", internals?.scripts?.includes("ops/scripts/commit-content.mjs") && fs.existsSync(path.join(CORE, "ops/scripts/commit-content.mjs")), JSON.stringify(internals));

const coreVersion = JSON.parse(fs.readFileSync(path.join(CORE, "package.json"), "utf8")).version;
const ws = fs.mkdtempSync(path.join(os.tmpdir(), "wa-pack-contract-"));
try {
  const moduleRoot = path.join(PACK, "modules");
  const packGate = (version) => gatePacks({
    workspaceRoot: ws, coreRoot: CORE, coreVersion: version, modules: [{ name: "workspace-automation", root: moduleRoot }],
  });
  for (const [version, supported] of [
    ["0.53.0", false],
    ["0.59.99", false],
    ["0.60.0", true],
    ["0.60.99", true],
    ["0.61.0", true],
    ["0.61.99", true],
    ["0.62.0", true],
    ["0.62.99", true],
    ["0.63.0", true],
    ["0.63.99", true],
    ["0.64.0", true],
    ["0.64.99", true],
    ["0.65.0", true],
    ["0.65.99", true],
    ["0.66.0", true],
    ["0.66.99", true],
    ["0.67.0", true],
    ["0.67.99", true],
    ["0.68.0", false],
  ]) {
    const candidate = packGate(version).decisions?.[0]?.folder;
    const compatible = candidate?.state === "active" && !candidate.held;
    const incompatible = candidate?.state === "incompatible" && candidate.held
      && candidate.reasons.some(({ code }) => code === "core-out-of-range");
    check(`core ${version} ${supported ? "activates" : "holds"} the pack`, supported ? compatible : incompatible, JSON.stringify(candidate?.reasons));
  }

  const gate = packGate(coreVersion);
  const folder = gate.decisions?.[0]?.folder;
  check(`core ${coreVersion} gate reports the pack active`, folder?.kind === "contract" && folder.state === "active" && !folder.held, `${folder?.kind} ${folder?.state} ${JSON.stringify(folder?.reasons)} ${JSON.stringify(gate.errors)}`);
  check("the gate reports no errors", (gate.errors ?? []).length === 0, JSON.stringify(gate.errors));
  check("the content-commit contribution is active", folder?.contributions?.get("content-commit")?.state === "active", JSON.stringify([...(folder?.contributions ?? [])]));

  // Every module folder: each job folder the host would run is declared.
  for (const name of fs.readdirSync(moduleRoot)) {
    const moduleDir = path.join(moduleRoot, name);
    const manifestFile = path.join(moduleDir, "dodd.module.yaml");
    if (!fs.existsSync(manifestFile)) continue;
    const manifest = YAML.parse(fs.readFileSync(manifestFile, "utf8"));
    const jobsDir = path.join(moduleDir, "jobs");
    const jobs = fs.existsSync(jobsDir) ? fs.readdirSync(jobsDir).filter((j) => fs.existsSync(path.join(jobsDir, j, "config.yaml"))).sort() : [];
    const mapping = mapModuleParts({ folder, moduleDir, manifestFile, manifest, jobs });
    check(`module ${name}: mapped by the contract`, mapping.mapped === true);
    check(`module ${name}: every job is declared`, mapping.jobs.join(",") === jobs.join(","), `${mapping.jobs} vs ${jobs}`);
    check(`module ${name}: no undeclared parts`, mapping.problems.length === 0, mapping.problems.map((p) => p.message).join(" | "));
  }

  // The job as its config.yaml starts it, with the settings a user gets, against this core: only the note under
  // content/ is committed. Two files that Git ignores and a file outside content/ that somebody else
  // staged stay as they are, and nothing reaches origin. All folders are disposable, and Git runs without the
  // user's config.
  const run = fs.mkdtempSync(path.join(os.tmpdir(), "wa-pack-run-"));
  try {
    const wsRepo = path.join(run, "workspace");
    const origin = path.join(run, "origin.git");
    const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(run, "no-config"), GIT_CONFIG_NOSYSTEM: "1", DODD_CORE_ROOT: CORE, DODD_WORKSPACE_ROOT: wsRepo, DODD_NO_BROWSER: "1" };
    delete env.DODD_HOME;
    const git = (...args) => {
      const r = spawnSync("git", args, { cwd: wsRepo, env, encoding: "utf8", windowsHide: true });
      if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
      return r.stdout.trim();
    };
    const put = (file, text) => {
      const target = path.join(wsRepo, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
      // Since core 0.64.1 the job leaves a file changed in the last 10 minutes for its next run.
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      fs.utimesSync(target, hourAgo, hourAgo);
    };
    fs.mkdirSync(wsRepo);
    git("init", "-q", "-b", "main");
    git("init", "-q", "--bare", "-b", "main", origin);
    git("config", "user.email", "selftest" + "@" + "example.invalid");
    git("config", "user.name", "Selftest");
    git("remote", "add", "origin", origin);
    put(".gitignore", ".env\n*.tmp\n.dodd/\n");
    git("add", ".gitignore");
    git("commit", "-q", "-m", "Start");
    git("push", "-q", "-u", "origin", "main");
    const before = git("rev-parse", "HEAD");
    put("content/note.md", "# Note\n\nA note the job should commit.\n");
    put("content/.env", "NAME=value\n");
    put("content/draft.tmp", "ignored\n");
    put("staged-by-somebody.txt", "not for this commit\n");
    git("add", "staged-by-somebody.txt");

    const moduleDir = path.join(moduleRoot, "workspace-automation");
    const jobDir = path.join(moduleDir, "jobs", "content-commit");
    const job = YAML.parse(fs.readFileSync(path.join(jobDir, "config.yaml"), "utf8"));
    const settings = YAML.parse(fs.readFileSync(path.join(moduleDir, "dodd.module.yaml"), "utf8")).config;
    env.DODD_MODULE_CONFIG = JSON.stringify(Object.fromEntries(Object.entries(settings).map(([name, { default: value }]) => [name, value])));
    check("the job is off until the user turns it on", job.enabled === false, job.enabled);
    check("the job starts in its own folder with this Node.js", job.runner === "node" && job.exec.base === "job" && job.exec.command === "node", JSON.stringify([job.runner, job.exec]));
    const ran = spawnSync(process.execPath, job.exec.args, { cwd: jobDir, env, encoding: "utf8", windowsHide: true });
    check("content-commit exits 0 against this core", ran.status === 0, `${ran.status} ${ran.stderr}${ran.stdout}`);
    check("one commit holds the note and nothing else", git("rev-list", "--count", `${before}..HEAD`) === "1" && git("diff", "--name-only", before, "HEAD") === "content/note.md", git("log", "--stat", "--format=%an|%s"));
    check("the commit carries the Committed-by trailer", /Committed-by: commit-content/.test(git("log", "-1", "--format=%b")), git("log", "-1", "--format=%B"));
    check("a file that somebody else staged stays staged", git("diff", "--cached", "--name-only") === "staged-by-somebody.txt", git("status", "--porcelain"));
    check("nothing is left to commit under content/", git("status", "--porcelain", "--", "content") === "", git("status", "--porcelain"));
    check("nothing reached origin", git("ls-remote", "origin").split(/\s+/)[0] === before && git("ls-remote", "origin", "refs/heads/*").split("\n").length === 1, git("ls-remote", "origin"));
  } finally {
    fs.rmSync(run, { recursive: true, force: true, maxRetries: 5 });
  }
} finally {
  fs.rmSync(ws, { recursive: true, force: true });
}

console.log(`\n${pass}/${total} passed`);
process.exit(pass === total ? 0 : 1);
