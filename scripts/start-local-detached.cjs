const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const backend = path.join(root, "backend");
const nodeBin = "C:\\Users\\zqf\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\bin";
const toolBin = "C:\\Users\\zqf\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\bin";
const pnpm = path.join(toolBin, "pnpm.cmd");
const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
const out = fs.openSync(path.join(root, `backend-local-node-${stamp}.out.log`), "a");
const err = fs.openSync(path.join(root, `backend-local-node-${stamp}.err.log`), "a");
const env = { ...process.env };
const currentPath = env.Path || env.PATH || "";

delete env.PATH;
env.Path = `${nodeBin};${toolBin};${currentPath}`;

const child = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `${pnpm} start:local`], {
  cwd: backend,
  detached: true,
  env,
  stdio: ["ignore", out, err],
  windowsHide: true
});

child.unref();
console.log(`started ${child.pid}`);
