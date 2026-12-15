import path from "node:path";
import { spawnSync } from "node:child_process";

const core = process.env.DODD_CORE_ROOT;
const workspace = process.env.DODD_WORKSPACE_ROOT || process.env.DODD_HOME;
if (!core || !workspace) throw new Error("Set DODD_CORE_ROOT and DODD_WORKSPACE_ROOT for a manual run.");
const config = JSON.parse(process.env.DODD_MODULE_CONFIG ?? "{}");
const publication = config.push === true ? "--push" : "--no-push";
const result = spawnSync(process.execPath, [
  path.join(core, "ops/scripts/commit-content.mjs"), "--machine", publication, "--message",
  "Workspace content",
], { stdio: "inherit", env: { ...process.env, DODD_HOME: workspace }, windowsHide: true });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
