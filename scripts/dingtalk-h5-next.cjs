const { spawn } = require("node:child_process");
const path = require("node:path");

const nextBin = path.join(
  process.cwd(),
  "node_modules",
  ".bin",
  process.platform === "win32" ? "next.cmd" : "next"
);

const child = spawn(
  nextBin,
  ["dev", "--hostname", "127.0.0.1", "--port", "3000"],
  {
    env: {
      ...process.env,
      DINGTALK_H5_DEBUG: "1",
    },
    stdio: "inherit",
    shell: false,
  }
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
