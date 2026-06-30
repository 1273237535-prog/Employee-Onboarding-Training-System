const assert = require("node:assert/strict");
const test = require("node:test");

const {
  normalizeBaseUrl,
  runDeploymentSmoke,
} = require("../scripts/deployment-smoke.cjs");

function jsonResponse({ ok = true, status = 200, body = {} } = {}) {
  return {
    ok,
    status,
    headers: { get: () => "application/json" },
    async text() {
      return JSON.stringify(body);
    },
  };
}

test("deployment smoke checks health, learner API, admin API, and the homepage", async () => {
  const requested = [];
  const result = await runDeploymentSmoke({
    baseUrl: "http://127.0.0.1:3000/",
    fetchImpl: async (url) => {
      requested.push(new URL(url).pathname);
      if (new URL(url).pathname === "/api/health") {
        return jsonResponse({
          body: {
            status: "ok",
            checks: {
              storage: { status: "ok", adapter: "sqlite" },
            },
          },
        });
      }
      return jsonResponse({ body: { ok: true } });
    },
  });

  assert.equal(result.status, "passed");
  assert.deepEqual(requested, ["/api/health", "/api/learn/home", "/api/admin/dashboard", "/"]);
  assert.equal(result.checks.every((check) => check.ok), true);
  assert.equal(result.checks[0].storageAdapter, "sqlite");
});

test("deployment smoke reports failed diagnostics without leaking credentials or health body secrets", async () => {
  const result = await runDeploymentSmoke({
    baseUrl: "https://operator:super-secret@example.test",
    fetchImpl: async (url) => {
      if (new URL(url).pathname === "/api/health") {
        return jsonResponse({
          ok: false,
          status: 503,
          body: {
            status: "error",
            checks: {
              storage: {
                status: "error",
                message: "permission denied for super-secret database",
              },
            },
          },
        });
      }
      return jsonResponse();
    },
  });

  assert.equal(result.status, "failed");
  assert.equal(result.baseUrl, "https://example.test");
  assert.equal(result.checks[0].ok, false);
  assert.equal(result.checks[0].httpStatus, 503);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("super-secret"), false);
  assert.equal(serialized.includes("operator:"), false);
});

test("normalizeBaseUrl rejects missing or invalid URLs with actionable errors", () => {
  assert.throws(() => normalizeBaseUrl(""), /DEPLOYMENT_BASE_URL or --base-url/);
  assert.throws(() => normalizeBaseUrl("not-a-url"), /Invalid deployment base URL/);
  assert.equal(normalizeBaseUrl("http://localhost:3000/"), "http://localhost:3000");
});
