const http = require("node:http");
const os = require("node:os");

const DEFAULT_API_PATH = "/api/dingtalk/identity";

function buildH5IdentityPage({
  corpId = "",
  apiPath = DEFAULT_API_PATH,
  accessUrls = [],
  diagnostics = buildDiagnosticExamples(),
} = {}) {
  const corpIdJson = jsonForScript(corpId);
  const apiPathJson = jsonForScript(apiPath);
  const accessUrlsHtml =
    accessUrls.length > 0
      ? `<ul>${accessUrls.map((url) => `<li><code>${escapeHtml(url)}</code></li>`).join("")}</ul>`
      : "<p class=\"muted\">No LAN URL detected. Use the printed terminal URL or configure a tunnel.</p>";
  const diagnosticHtml = Object.entries(diagnostics)
    .map(
      ([key, item]) =>
        `<li><strong>${escapeHtml(key)}</strong>: ${escapeHtml(item.message)} <code>${escapeHtml(
          item.command || ""
        )}</code></li>`
    )
    .join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>DingTalk identity helper</title>
  <style>
    body { margin: 0; padding: 24px; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1f2937; line-height: 1.55; }
    main { max-width: 720px; margin: 0 auto; }
    button { min-height: 40px; padding: 0 14px; border: 1px solid #1d4ed8; border-radius: 6px; background: #2563eb; color: white; font-size: 15px; }
    button:disabled { border-color: #9ca3af; background: #d1d5db; color: #4b5563; }
    pre { white-space: pre-wrap; word-break: break-all; padding: 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #f9fafb; }
    code { word-break: break-all; }
    .muted { color: #6b7280; }
    .error { color: #b91c1c; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
  </style>
</head>
<body>
<main>
  <h1>DingTalk userId helper</h1>
  <p class="muted">Open this page inside the DingTalk H5 micro-app container. It requests an authCode, sends it to the local helper API, and returns the value for DINGTALK_OPERATOR_ID.</p>
  <h2>Access URLs</h2>
  <p class="muted">For phone verification, the phone and this computer must be on the same network, or this helper must be exposed through an approved HTTPS/intranet tunnel.</p>
  ${accessUrlsHtml}
  <div class="actions">
    <button id="start">Get DingTalk userId</button>
    <button id="copyOperatorId" disabled>Copy DINGTALK_OPERATOR_ID</button>
  </div>
  <pre id="result">Waiting...</pre>
  <h2>Validation boundary</h2>
  <p class="muted">A successful operatorId only enables workspaces:list and Wiki permission probes. It does not prove document full-text download; docs:download still requires a real content/export API or DINGTALK_DOC_CONTENT_URLS.</p>
  <h2>Common diagnostics</h2>
  <ul>${diagnosticHtml}</ul>
</main>
<script src="https://g.alicdn.com/dingding/open-develop/1.9.0/dingtalk.js"></script>
<script>
const corpId = ${corpIdJson};
const apiPath = ${apiPathJson};
const result = document.getElementById("result");
const copyButton = document.getElementById("copyOperatorId");
let operatorIdCommand = "";

function show(value, isError) {
  result.textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  result.className = isError ? "error" : "";
  if (!isError && value && value.copyText) {
    operatorIdCommand = value.copyText;
    copyButton.disabled = false;
  }
}

function requestAuthCode() {
  return new Promise((resolve, reject) => {
    if (!window.dd) {
      reject(new Error("DingTalk JSAPI is unavailable. Open this page inside DingTalk."));
      return;
    }
    if (dd.runtime && dd.runtime.permission && dd.runtime.permission.requestAuthCode) {
      dd.runtime.permission.requestAuthCode({
        corpId,
        onSuccess: (info) => resolve(info.code || info.authCode),
        onFail: reject,
      });
      return;
    }
    if (dd.getAuthCode) {
      dd.getAuthCode({
        corpId,
        success: (info) => resolve(info.code || info.authCode),
        fail: reject,
      });
      return;
    }
    reject(new Error("DingTalk requestAuthCode JSAPI is unavailable."));
  });
}

async function run() {
  try {
    show("Requesting DingTalk authCode...");
    const authCode = await requestAuthCode();
    show("Exchanging authCode for userId...");
    const response = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authCode }),
    });
    const payload = await response.json();
    if (!response.ok) {
      show(payload, true);
      return;
    }
    show(payload);
  } catch (error) {
    show(error && error.message ? error.message : error, true);
  }
}

document.getElementById("start").addEventListener("click", run);
copyButton.addEventListener("click", async () => {
  if (!operatorIdCommand) return;
  try {
    await navigator.clipboard.writeText(operatorIdCommand);
    show(operatorIdCommand + "\\n\\nCopied. Paste this into PowerShell, then run workspaces:list.");
  } catch (error) {
    show(operatorIdCommand + "\\n\\nCopy failed; select this text manually.");
  }
});
</script>
</body>
</html>`;
}

function buildDiagnosticExamples() {
  return {
    missingOperatorId: {
      message:
        "DINGTALK_OPERATOR_ID is missing. Run identity:server in DingTalk H5, copy the returned PowerShell line, then rerun workspaces:list.",
      command: "identity:server -> workspaces:list",
    },
    wikiPermissionDenied: {
      message:
        "Wiki.Workspace.Read permission is missing or the current user cannot read the target knowledge base.",
      command: "workspaces:list",
    },
    contentUrlUnavailable: {
      message:
        "DINGTALK_DOC_CONTENT_URLS is not configured or the content/export API is unavailable. workspaces:list success is not full-text download success.",
      command: "docs:download --content-urls ...",
    },
    manualImportOnly: {
      message:
        "Use manual:import for Markdown/text exported from DingTalk when OpenAPI content download is unavailable.",
      command: "manual:import --source-files ... --doc-links ...",
    },
  };
}

function getIdentityAccessUrls({
  host = "127.0.0.1",
  port = 8787,
  networkInterfaces = os.networkInterfaces(),
} = {}) {
  const urls = new Set();

  const normalizedHost = host === "::" ? "0.0.0.0" : host;
  if (normalizedHost === "0.0.0.0") {
    urls.add(`http://127.0.0.1:${port}/`);
    for (const entries of Object.values(networkInterfaces)) {
      for (const entry of entries || []) {
        if (entry.family === "IPv4" && !entry.internal && entry.address) {
          urls.add(`http://${entry.address}:${port}/`);
        }
      }
    }
  } else {
    urls.add(`http://${normalizedHost}:${port}/`);
  }

  return [...urls];
}

function createIdentityServer({ config, client }) {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://127.0.0.1");

      if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
        sendHtml(
          response,
          buildH5IdentityPage({
            corpId: config.corpId,
            accessUrls:
              config.accessUrls ||
              getIdentityAccessUrls({
                host: config.identityHost,
                port: config.identityPort,
              }),
          })
        );
        return;
      }

      if (request.method === "GET" && url.pathname === "/healthz") {
        sendJson(response, 200, { ok: true });
        return;
      }

      if (request.method === "GET" && url.pathname === "/diagnostics") {
        sendJson(response, 200, {
          ok: true,
          examples: buildDiagnosticExamples(),
        });
        return;
      }

      if (request.method === "POST" && url.pathname === DEFAULT_API_PATH) {
        const body = await readJsonBody(request);
        const token = await client.getAccessToken();
        const identity = await client.getUserInfoByAuthCode({
          accessToken: token.accessToken,
          authCode: body.authCode,
          userInfoUrl: config.userInfoUrl,
        });

        if (identity.errors.length > 0) {
          sendJson(response, 400, {
            ok: false,
            errors: identity.errors,
          });
          return;
        }

        sendJson(response, 200, {
          ok: true,
          operatorId: identity.user.userId,
          userId: identity.user.userId,
          unionId: identity.user.unionId || null,
          name: identity.user.name || null,
          powershell: `$env:DINGTALK_OPERATOR_ID = "${identity.user.userId}"`,
          copyText: `$env:DINGTALK_OPERATOR_ID = "${identity.user.userId}"`,
          nextSteps: [
            "Paste copyText into PowerShell, then run workspaces:list to verify Wiki.Workspace.Read and current-user knowledge-base visibility.",
            "Run docs:download only after a real content/export URL is configured.",
          ],
          boundary:
            "operatorId success does not prove document full-text download; it only unlocks identity-bound permission probes.",
          note: "Use this operatorId for workspaces:list and Wiki permission probes. It does not prove document full-text download permission.",
        });
        return;
      }

      sendJson(response, 404, { ok: false, message: "Not found" });
    } catch (error) {
      sendJson(response, 500, {
        ok: false,
        message: error.message,
      });
    }
  });
}

function startIdentityServer({ config, client }) {
  const server = createIdentityServer({ config, client });
  return new Promise((resolve) => {
    server.listen(config.identityPort, config.identityHost, () => {
      const address = server.address();
      resolve({
        server,
        url: `http://${address.address}:${address.port}/`,
        accessUrls: getIdentityAccessUrls({
          host: config.identityHost,
          port: address.port,
        }),
      });
    });
  });
}

async function readJsonBody(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function sendHtml(response, html) {
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(html);
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(`${JSON.stringify(payload, null, 2)}\n`);
}

function jsonForScript(value) {
  return JSON.stringify(String(value)).replaceAll("</", "<\\/");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

module.exports = {
  DEFAULT_API_PATH,
  buildDiagnosticExamples,
  buildH5IdentityPage,
  createIdentityServer,
  getIdentityAccessUrls,
  startIdentityServer,
};
