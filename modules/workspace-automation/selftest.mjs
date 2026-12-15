#!/usr/bin/env node
// Self-test for the content-commit job's runner (jobs/content-commit/run.mjs). A fake core
// stands in for ops/scripts/commit-content.mjs and records how it was called, so the test
// proves what the job passes on (above all, that publication is opt-in) without touching
// Git or a real workspace.
//
//   node modules/workspace-automation/selftest.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const runner = path.join(path.dirname(fileURLToPath(import.meta.url)), "jobs", "content-commit", "run.mjs");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "content-commit-selftest-"));
const core = path.join(scratch, "core");
const workspace = path.join(scratch, "workspace");
const seen = path.join(scratch, "seen.json");
fs.mkdirSync(path.join(core, "ops", "scripts"), { recursive: true });
fs.mkdirSync(workspace);
fs.writeFileSync(path.join(core, "ops", "scripts", "commit-content.mjs"), `
import fs from "node:fs";
fs.writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ argv: process.argv.slice(2), home: process.env.DODD_HOME }));
process.exitCode = Number(process.env.FAKE_EXIT ?? 0);
`);

function run(env) {
  fs.rmSync(seen, { force: true });
  const base = { ...process.env, DODD_CORE_ROOT: core, DODD_WORKSPACE_ROOT: workspace };
  delete base.DODD_HOME;
  delete base.DODD_MODULE_CONFIG;
  const r = spawnSync(process.execPath, [runner], { env: { ...base, ...env }, encoding: "utf8" });
  return { status: r.status, stderr: r.stderr, called: fs.existsSync(seen) ? JSON.parse(fs.readFileSync(seen, "utf8")) : null };
}

try {
  const local = run({});
  assert.equal(local.status, 0, local.stderr);
  assert.deepEqual(local.called.argv, ["--machine", "--no-push", "--message", "Workspace content"], "default is local-only");
  assert.equal(local.called.home, workspace, "the job runs in the workspace");
  console.log("workspace-automation selftest: local by default ok");

  assert.ok(run({ DODD_MODULE_CONFIG: JSON.stringify({ push: false }) }).called.argv.includes("--no-push"));
  assert.ok(run({ DODD_MODULE_CONFIG: JSON.stringify({ push: true }) }).called.argv.includes("--push"));
  // Only the boolean true publishes: a string or a number does not.
  for (const push of ["true", 1, "yes"]) {
    const r = run({ DODD_MODULE_CONFIG: JSON.stringify({ push }) });
    assert.ok(r.called.argv.includes("--no-push") && !r.called.argv.includes("--push"), `push ${JSON.stringify(push)} must not publish`);
  }
  console.log("workspace-automation selftest: push only on boolean true ok");

  assert.equal(run({ FAKE_EXIT: "3" }).status, 3, "the committer's exit code is the job's");
  console.log("workspace-automation selftest: exit code passes through ok");

  const noCore = run({ DODD_CORE_ROOT: "" });
  assert.notEqual(noCore.status, 0);
  assert.match(noCore.stderr, /DODD_CORE_ROOT/);
  assert.equal(noCore.called, null, "nothing runs without a core");
  console.log("workspace-automation selftest: refuses a manual run without a core ok");
  console.log("workspace-automation selftest: ok");
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
