const DEFAULT_ENDPOINTS = [
  { name: "health", path: "/api/health", expectsJson: true },
  { name: "learn-home", path: "/api/learn/home", expectsJson: true },
  { name: "admin-dashboard", path: "/api/admin/dashboard", expectsJson: true },
  { name: "homepage", path: "/", expectsJson: false },
];

function sanitizeText(value) {
  return String(value || "")
    .replace(/[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s]+/g, (match) => {
      const url = new URL(match);
      url.username = "";
      url.password = "";
      url.search = "";
      return url.toString().replace(/\/$/, "");
    })
    .replace(/[A-Za-z0-9_-]*secret[A-Za-z0-9_-]*/gi, "[redacted]")
    .replace(/[A-Za-z0-9_-]*password[A-Za-z0-9_-]*/gi, "[redacted]")
    .replace(/[A-Za-z0-9_-]*token[A-Za-z0-9_-]*/gi, "[redacted]");
}

function normalizeBaseUrl(value) {
  if (!value) {
    throw new Error("DEPLOYMENT_BASE_URL or --base-url is required.");
  }

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("unsupported protocol");
    }
    url.username = "";
    url.password = "";
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch (error) {
    throw new Error(`Invalid deployment base URL: ${sanitizeText(value)}`);
  }
}

function buildUrl(baseUrl, endpointPath) {
  return `${baseUrl}${endpointPath}`;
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

async function readBody(response, expectsJson) {
  const text = await response.text();
  if (!expectsJson) return { text };
  try {
    return { json: JSON.parse(text || "{}") };
  } catch {
    return { json: null, parseError: "Response was not valid JSON." };
  }
}

function evaluateEndpoint({ endpoint, response, body }) {
  const result = {
    name: endpoint.name,
    path: endpoint.path,
    ok: response.ok,
    httpStatus: response.status,
  };

  if (body.parseError) {
    return {
      ...result,
      ok: false,
      error: body.parseError,
    };
  }

  if (endpoint.name === "health") {
    const health = body.json || {};
    const storage = health.checks?.storage || {};
    return {
      ...result,
      ok: response.ok && health.status === "ok" && storage.status === "ok",
      healthStatus: health.status || "unknown",
      storageStatus: storage.status || "unknown",
      storageAdapter: storage.adapter || "unknown",
    };
  }

  return result;
}

async function checkEndpoint({ baseUrl, endpoint, fetchImpl, timeoutMs }) {
  const url = buildUrl(baseUrl, endpoint.path);
  try {
    const response = await fetchWithTimeout({ fetchImpl, url, timeoutMs });
    const body = await readBody(response, endpoint.expectsJson);
    return evaluateEndpoint({ endpoint, response, body });
  } catch (error) {
    return {
      name: endpoint.name,
      path: endpoint.path,
      ok: false,
      httpStatus: 0,
      error: sanitizeText(error.message),
    };
  }
}

async function runDeploymentSmoke({
  baseUrl = process.env.DEPLOYMENT_BASE_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
  endpoints = DEFAULT_ENDPOINTS,
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new Error("A fetch implementation is required.");
  }

  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const checks = [];

  for (const endpoint of endpoints) {
    checks.push(await checkEndpoint({
      baseUrl: normalizedBaseUrl,
      endpoint,
      fetchImpl,
      timeoutMs,
    }));
  }

  return {
    status: checks.every((check) => check.ok) ? "passed" : "failed",
    baseUrl: normalizedBaseUrl,
    checkedAt: new Date().toISOString(),
    checks,
  };
}

function parseArgs(argv) {
  const options = {};
  for (const arg of argv) {
    if (arg.startsWith("--base-url=")) {
      options.baseUrl = arg.slice("--base-url=".length);
    }
    if (arg.startsWith("--timeout-ms=")) {
      options.timeoutMs = Number(arg.slice("--timeout-ms=".length));
    }
  }
  return options;
}

async function main(argv = process.argv.slice(2)) {
  try {
    const result = await runDeploymentSmoke(parseArgs(argv));
    console.log(JSON.stringify(result, null, 2));
    if (result.status !== "passed") {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(JSON.stringify({
      status: "failed",
      error: sanitizeText(error.message),
    }, null, 2));
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  normalizeBaseUrl,
  runDeploymentSmoke,
};
