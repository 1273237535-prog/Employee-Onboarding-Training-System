const LOCAL_FIRST_VERSION_BASE_URL = "http://127.0.0.1:3000";

const LOCAL_FIRST_VERSION_ENDPOINTS = [
  { name: "learn-page", label: "learn preview", path: "/learn", expectsJson: false, area: "learn" },
  { name: "admin-page", label: "admin preview", path: "/admin", expectsJson: false, area: "admin" },
  { name: "health", label: "health check", path: "/api/health", expectsJson: true, area: "health" },
  { name: "learn-api", label: "learn home api", path: "/api/learn/home", expectsJson: true, area: "api" },
  { name: "admin-api", label: "admin dashboard api", path: "/api/admin/dashboard", expectsJson: true, area: "admin" },
];

function sanitizeText(value) {
  return String(value || "")
    .replace(/[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s"'`]+/g, (match) => {
      const protocol = match.split(":")[0];
      return `${protocol}://[redacted]`;
    })
    .replace(/([A-Za-z0-9_-]*(?:secret|password|token|key)[A-Za-z0-9_-]*=)([^,\s]+)/gi, "$1[redacted]")
    .replace(/super-secret/gi, "[redacted]");
}

function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString();
}

function buildUrl(path) {
  return `${LOCAL_FIRST_VERSION_BASE_URL}${path}`;
}

async function fetchWithTimeout({ fetchImpl, url, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function readResponseBody(response, expectsJson) {
  const text = await response.text();
  if (!expectsJson) {
    return { text: sanitizeText(text.slice(0, 160)) };
  }

  try {
    return { json: JSON.parse(text || "{}") };
  } catch {
    return {
      json: null,
      parseError: "Response was not valid JSON.",
    };
  }
}

function evaluateHealth({ endpoint, response, body }) {
  const health = body.json || {};
  const storage = health.checks?.storage || {};
  const ok = response.ok && health.status === "ok" && storage.status === "ok";

  return {
    name: endpoint.name,
    label: endpoint.label,
    path: endpoint.path,
    url: buildUrl(endpoint.path),
    ok,
    httpStatus: response.status,
    healthStatus: health.status || "unknown",
    storageStatus: storage.status || "unknown",
    storageAdapter: storage.adapter || "unknown",
    error: ok ? undefined : sanitizeText(storage.message || health.message || `HTTP ${response.status}`),
  };
}

function evaluateEndpoint({ endpoint, response, body }) {
  if (body.parseError) {
    return {
      name: endpoint.name,
      label: endpoint.label,
      path: endpoint.path,
      url: buildUrl(endpoint.path),
      ok: false,
      httpStatus: response.status,
      error: body.parseError,
    };
  }

  if (endpoint.name === "health") {
    return evaluateHealth({ endpoint, response, body });
  }

  return {
    name: endpoint.name,
    label: endpoint.label,
    path: endpoint.path,
    url: buildUrl(endpoint.path),
    ok: response.ok,
    httpStatus: response.status,
    error: response.ok ? undefined : `HTTP ${response.status}`,
  };
}

async function checkEndpoint({ endpoint, fetchImpl, timeoutMs }) {
  const url = buildUrl(endpoint.path);
  try {
    const response = await fetchWithTimeout({ fetchImpl, url, timeoutMs });
    const body = await readResponseBody(response, endpoint.expectsJson);
    return evaluateEndpoint({ endpoint, response, body });
  } catch (error) {
    return {
      name: endpoint.name,
      label: endpoint.label,
      path: endpoint.path,
      url,
      ok: false,
      httpStatus: 0,
      error: sanitizeText(error.message),
    };
  }
}

function classifyFailure(checks) {
  if (checks.every((item) => !item.ok && item.httpStatus === 0)) {
    return "service-not-started";
  }

  const health = checks.find((item) => item.name === "health");
  if (health && !health.ok) {
    return "health-check-failed";
  }

  if (checks.some((item) => item.name === "admin-page" && !item.ok)) {
    return "admin-failed";
  }

  if (checks.some((item) => item.name === "admin-api" && !item.ok)) {
    return "admin-failed";
  }

  if (checks.some((item) => item.name.endsWith("-api") && !item.ok)) {
    return "api-failed";
  }

  if (checks.some((item) => item.name.endsWith("-page") && !item.ok)) {
    return "preview-page-failed";
  }

  return "unknown-failed";
}

function buildCounts(checks) {
  const passed = checks.filter((item) => item.ok).length;
  return {
    total: checks.length,
    passed,
    failed: checks.length - passed,
  };
}

async function runLocalFirstVersionCheck({
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
  now = () => new Date(),
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("A fetch implementation is required.");
  }

  const checks = [];
  for (const endpoint of LOCAL_FIRST_VERSION_ENDPOINTS) {
    checks.push(await checkEndpoint({ endpoint, fetchImpl, timeoutMs }));
  }

  const passed = checks.every((item) => item.ok);
  const result = {
    status: passed ? "passed" : "failed",
    baseUrl: LOCAL_FIRST_VERSION_BASE_URL,
    checkedAt: toIsoString(now()),
    fixedEntrypoints: {
      learn: `${LOCAL_FIRST_VERSION_BASE_URL}/learn`,
      admin: `${LOCAL_FIRST_VERSION_BASE_URL}/admin`,
      health: `${LOCAL_FIRST_VERSION_BASE_URL}/api/health`,
    },
    counts: buildCounts(checks),
    checks,
  };

  if (!passed) {
    result.failureCategory = classifyFailure(checks);
  }

  return result;
}

function formatLocalFirstVersionSummary(result) {
  const lines = [
    `第一版本地交付检查: ${result.status === "passed" ? "PASS" : "FAIL"}`,
    `Base URL: ${result.baseUrl}`,
    `Learn: ${result.fixedEntrypoints.learn}`,
    `Admin: ${result.fixedEntrypoints.admin}`,
    `Health: ${result.fixedEntrypoints.health}`,
    `Checks: ${result.counts.passed}/${result.counts.total} passed`,
  ];

  if (result.failureCategory) {
    lines.push(`Failure category: ${result.failureCategory}`);
  }

  for (const check of result.checks) {
    lines.push(
      `- ${check.ok ? "PASS" : "FAIL"} ${check.name} ${check.path} status=${check.httpStatus}` +
        (check.error ? ` error=${check.error}` : "")
    );
  }

  return lines.join("\n");
}

async function main(argv = process.argv.slice(2)) {
  const jsonOnly = argv.includes("--json");
  try {
    const result = await runLocalFirstVersionCheck();
    if (!jsonOnly) {
      console.log(formatLocalFirstVersionSummary(result));
      console.log("");
      console.log("JSON:");
    }
    console.log(JSON.stringify(result, null, 2));
    if (result.status !== "passed") {
      process.exitCode = 1;
    }
  } catch (error) {
    const result = {
      status: "failed",
      baseUrl: LOCAL_FIRST_VERSION_BASE_URL,
      failureCategory: "local-check-error",
      error: sanitizeText(error.message),
    };
    if (!jsonOnly) {
      console.log(formatLocalFirstVersionSummary({
        ...result,
        checkedAt: new Date().toISOString(),
        fixedEntrypoints: {
          learn: `${LOCAL_FIRST_VERSION_BASE_URL}/learn`,
          admin: `${LOCAL_FIRST_VERSION_BASE_URL}/admin`,
          health: `${LOCAL_FIRST_VERSION_BASE_URL}/api/health`,
        },
        counts: { total: 0, passed: 0, failed: 0 },
        checks: [],
      }));
      console.log("");
      console.log("JSON:");
    }
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  LOCAL_FIRST_VERSION_BASE_URL,
  LOCAL_FIRST_VERSION_ENDPOINTS,
  formatLocalFirstVersionSummary,
  runLocalFirstVersionCheck,
};
