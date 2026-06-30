const assert = require("node:assert/strict");
const test = require("node:test");

const {
  formatLocalFirstVersionSummary,
  runLocalFirstVersionCheck,
} = require("../scripts/local-first-version-check.cjs");

function response({ ok = true, status = 200, body = "", contentType = "text/html" } = {}) {
  return {
    ok,
    status,
    headers: {
      get(name) {
        return name.toLowerCase() === "content-type" ? contentType : "";
      },
    },
    async text() {
      return typeof body === "string" ? body : JSON.stringify(body);
    },
  };
}

test("local first version check uses the fixed port 3000 preview and verifies all delivery endpoints", async () => {
  const requested = [];
  const result = await runLocalFirstVersionCheck({
    fetchImpl: async (url) => {
      const pathname = new URL(url).pathname;
      requested.push(pathname);

      if (pathname === "/api/health") {
        return response({
          contentType: "application/json",
          body: { status: "ok", checks: { storage: { status: "ok", adapter: "sqlite" } } },
        });
      }
      if (pathname.startsWith("/api/")) {
        return response({ contentType: "application/json", body: { ok: true } });
      }
      return response({ body: "<html>ok</html>" });
    },
    now: () => new Date("2026-06-30T12:00:00.000Z"),
  });

  assert.equal(result.status, "passed");
  assert.equal(result.baseUrl, "http://127.0.0.1:3000");
  assert.equal(result.checkedAt, "2026-06-30T12:00:00.000Z");
  assert.deepEqual(requested, [
    "/learn",
    "/admin",
    "/api/health",
    "/api/learn/home",
    "/api/admin/dashboard",
  ]);
  assert.equal(result.checks.every((item) => item.ok), true);

  const summary = formatLocalFirstVersionSummary(result);
  assert.match(summary, /第一版本地交付检查/);
  assert.match(summary, /PASS/);
  assert.match(summary, /http:\/\/127\.0\.0\.1:3000\/learn/);
  assert.match(summary, /http:\/\/127\.0\.0\.1:3000\/admin/);
});

test("local first version check diagnoses service-not-started when fixed port is unreachable", async () => {
  const result = await runLocalFirstVersionCheck({
    fetchImpl: async () => {
      throw new Error("connect ECONNREFUSED 127.0.0.1:3000 password=super-secret");
    },
    now: () => new Date("2026-06-30T12:00:00.000Z"),
  });

  assert.equal(result.status, "failed");
  assert.equal(result.failureCategory, "service-not-started");
  assert.equal(result.checks.every((item) => item.httpStatus === 0), true);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("super-secret"), false);
  assert.match(formatLocalFirstVersionSummary(result), /服务未启动|service-not-started/);
});

test("local first version check diagnoses health-check-failed without leaking health secrets", async () => {
  const result = await runLocalFirstVersionCheck({
    fetchImpl: async (url) => {
      const pathname = new URL(url).pathname;
      if (pathname === "/api/health") {
        return response({
          ok: false,
          status: 503,
          contentType: "application/json",
          body: {
            status: "error",
            checks: {
              storage: {
                status: "error",
                adapter: "sqlite",
                message: "cannot open sqlite:///tmp/super-secret.sqlite",
              },
            },
          },
        });
      }
      return response({ body: pathname.startsWith("/api/") ? { ok: true } : "<html>ok</html>" });
    },
  });

  assert.equal(result.status, "failed");
  assert.equal(result.failureCategory, "health-check-failed");
  assert.equal(result.checks.find((item) => item.name === "health").httpStatus, 503);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("super-secret"), false);
  assert.equal(serialized.includes("sqlite:///tmp"), false);
});

test("local first version check separates api and admin failures", async () => {
  const apiFailure = await runLocalFirstVersionCheck({
    fetchImpl: async (url) => {
      const pathname = new URL(url).pathname;
      if (pathname === "/api/health") {
        return response({
          contentType: "application/json",
          body: { status: "ok", checks: { storage: { status: "ok", adapter: "sqlite" } } },
        });
      }
      if (pathname === "/api/learn/home") {
        return response({ ok: false, status: 500, contentType: "application/json", body: { error: "failed" } });
      }
      return response({ contentType: pathname.startsWith("/api/") ? "application/json" : "text/html", body: { ok: true } });
    },
  });

  assert.equal(apiFailure.status, "failed");
  assert.equal(apiFailure.failureCategory, "api-failed");

  const adminFailure = await runLocalFirstVersionCheck({
    fetchImpl: async (url) => {
      const pathname = new URL(url).pathname;
      if (pathname === "/admin") {
        return response({ ok: false, status: 500, body: "admin crashed token=super-secret" });
      }
      if (pathname === "/api/health") {
        return response({
          contentType: "application/json",
          body: { status: "ok", checks: { storage: { status: "ok", adapter: "sqlite" } } },
        });
      }
      return response({ contentType: pathname.startsWith("/api/") ? "application/json" : "text/html", body: { ok: true } });
    },
  });

  assert.equal(adminFailure.status, "failed");
  assert.equal(adminFailure.failureCategory, "admin-failed");
  assert.equal(JSON.stringify(adminFailure).includes("super-secret"), false);
});
