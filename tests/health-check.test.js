const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

function sqliteUrlFor(filePath) {
  return `sqlite:///${filePath.replace(/\\/g, "/")}`;
}

async function loadHealthCheck() {
  return import("../src/lib/health-check.mjs");
}

test("production health check reports app, environment, and writable sqlite storage without leaking secrets", async () => {
  const { runHealthCheck } = await loadHealthCheck();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "learning-health-"));
  const databasePath = path.join(tempDir, "learning.sqlite");

  const result = await runHealthCheck({
    env: {
      NODE_ENV: "production",
      LEARNING_DATABASE_URL: sqliteUrlFor(databasePath),
      DINGTALK_APP_SECRET: "super-secret-value",
    },
    cwd: tempDir,
    now: () => new Date("2026-06-30T09:00:00.000Z"),
  });

  assert.equal(result.status, "ok");
  assert.equal(result.timestamp, "2026-06-30T09:00:00.000Z");
  assert.equal(result.checks.app.status, "ok");
  assert.equal(result.checks.environment.status, "ok");
  assert.equal(result.checks.environment.nodeEnv, "production");
  assert.equal(result.checks.environment.databaseConfigured, true);
  assert.equal(result.checks.environment.storageAdapter, "sqlite");
  assert.equal(result.checks.storage.status, "ok");
  assert.equal(result.checks.storage.adapter, "sqlite");
  assert.equal(result.checks.storage.writable, true);
  assert.equal(result.checks.storage.databasePath, databasePath);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("super-secret-value"), false);
  assert.equal(serialized.includes("LEARNING_DATABASE_URL=sqlite"), false);
});

test("production health check returns diagnostic error when database env is missing", async () => {
  const { runHealthCheck } = await loadHealthCheck();

  const result = await runHealthCheck({
    env: { NODE_ENV: "production" },
    now: () => new Date("2026-06-30T09:00:00.000Z"),
  });

  assert.equal(result.status, "error");
  assert.equal(result.checks.environment.status, "error");
  assert.match(result.checks.environment.message, /LEARNING_DATABASE_URL or DATABASE_URL/);
  assert.equal(result.checks.environment.databaseConfigured, false);
  assert.equal(result.checks.storage.status, "error");
});

test("health check sanitizes unsupported database URLs with credentials", async () => {
  const { runHealthCheck } = await loadHealthCheck();

  const result = await runHealthCheck({
    env: {
      NODE_ENV: "production",
      DATABASE_URL: "postgres://learning:super-secret-password@db.example.test:5432/learning",
    },
    now: () => new Date("2026-06-30T09:00:00.000Z"),
  });

  assert.equal(result.status, "error");
  assert.equal(result.checks.environment.databaseConfigured, true);
  assert.equal(result.checks.storage.status, "error");
  assert.match(result.checks.storage.message, /Unsupported learning database protocol: postgres:/);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("super-secret-password"), false);
  assert.equal(serialized.includes("db.example.test"), false);
});

test("health check route exists and returns no-store JSON", () => {
  const routePath = path.join(__dirname, "..", "app", "api", "health", "route.js");
  return fs.readFile(routePath, "utf8").then((route) => {
    assert.match(route, /export async function GET/);
    assert.match(route, /runHealthCheck/);
    assert.match(route, /no-store/);
  });
});
