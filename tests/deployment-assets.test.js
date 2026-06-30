const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const rootDir = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), "utf8");
}

test("deployment assets define a durable production SQLite container setup", () => {
  const dockerfile = read("Dockerfile");
  const compose = read("docker-compose.yml");
  const envExample = read(".env.example");
  const dockerignore = read(".dockerignore");

  assert.match(dockerfile, /FROM node:24/);
  assert.match(dockerfile, /next build|pnpm build|npm run build/);
  assert.match(dockerfile, /next start|pnpm start|npm run start/);
  assert.match(dockerfile, /NODE_ENV=production/);
  assert.match(dockerfile, /EXPOSE 3000/);
  assert.match(dockerfile, /\/var\/lib\/employee-learning/);

  assert.match(compose, /learning_sqlite_data/);
  assert.match(compose, /\/var\/lib\/employee-learning/);
  assert.match(compose, /LEARNING_DATABASE_URL=sqlite:\/\/\/var\/lib\/employee-learning\/learning\.sqlite/);
  assert.match(compose, /healthcheck:/);
  assert.match(compose, /\/api\/health/);

  assert.match(envExample, /NODE_ENV=production/);
  assert.match(envExample, /NEXT_TELEMETRY_DISABLED=1/);
  assert.match(envExample, /LEARNING_DATABASE_URL=sqlite:\/\/\/var\/lib\/employee-learning\/learning\.sqlite/);

  assert.match(dockerignore, /data\/dev-learning-store\.json/);
  assert.match(dockerignore, /\.env\*/);
});

test("deployment runbook documents startup, HTTPS, health checks, backup, restore, logs, and rollback", () => {
  const runbook = read("docs/部署与回滚验收指南.md");

  assert.match(runbook, /docker compose build/);
  assert.match(runbook, /docker compose up -d/);
  assert.match(runbook, /deployment-smoke\.cjs/);
  assert.match(runbook, /\/api\/health/);
  assert.match(runbook, /\/api\/learn\/home/);
  assert.match(runbook, /Nginx/i);
  assert.match(runbook, /HTTPS/i);
  assert.match(runbook, /VACUUM INTO|backup/i);
  assert.match(runbook, /restore/i);
  assert.match(runbook, /docker compose logs/);
  assert.match(runbook, /rollback/i);
  assert.match(runbook, /learning_sqlite_data/);
});
