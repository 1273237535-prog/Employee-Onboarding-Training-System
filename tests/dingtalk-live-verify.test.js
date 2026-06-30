const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { main } = require("../tools/dingtalk-doc-fetcher/cli");
const { loadConfig } = require("../tools/dingtalk-doc-fetcher/lib/config");
const {
  formatLiveVerifyMarkdown,
  runLiveVerify,
  writeLiveVerifyReport,
} = require("../tools/dingtalk-doc-fetcher/lib/live-verify");

test("loadConfig allows live verify without DingTalk credentials", () => {
  const config = loadConfig({
    env: {},
    argv: ["live:verify"],
  });

  assert.equal(config.command, "live:verify");
  assert.equal(config.appKey, undefined);
  assert.equal(config.appSecret, undefined);
});

test("live verify reports blocked diagnostics when env is missing", async () => {
  let called = false;
  const config = loadConfig({
    env: {},
    argv: ["doctor", "--host", "0.0.0.0", "--port", "8787"],
  });

  const report = await runLiveVerify({
    config,
    client: {
      async getAccessToken() {
        called = true;
      },
    },
    now: new Date("2026-06-30T00:00:00.000Z"),
    networkInterfaces: {
      WiFi: [{ family: "IPv4", address: "192.168.1.8", internal: false }],
    },
  });

  assert.equal(called, false);
  assert.equal(report.verdict, "blocked");
  assert.equal(findCheck(report, "env.appCredentials").status, "blocked");
  assert.equal(findCheck(report, "env.corpId").status, "blocked");
  assert.equal(findCheck(report, "identity.operatorId").status, "blocked");
  assert.equal(findCheck(report, "identity.mobileEntry").status, "blocked");
  assert.match(findCheck(report, "identity.mobileEntry").evidence.accessUrls[1], /192\.168\.1\.8/);
  assert.equal(findCheck(report, "docs.download").status, "blocked");
});

test("live verify records Wiki permission denial as failed evidence", async () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_CORP_ID: "ding-corp-1",
      DINGTALK_OPERATOR_ID: "user-1",
      DINGTALK_MOBILE_ENTRY_VERIFIED: "1",
    },
    argv: ["live:verify"],
  });

  const report = await runLiveVerify({
    config,
    client: {
      async getAccessToken() {
        return { accessToken: "token-value", expiresIn: 7200 };
      },
      async listWikiWorkspaces() {
        return {
          workspaces: [],
          errors: [
            {
              stage: "listWikiWorkspaces",
              code: "Forbidden.AccessDenied",
              message: "permission denied: Wiki.Workspace.Read",
            },
          ],
        };
      },
    },
    now: new Date("2026-06-30T00:00:00.000Z"),
  });

  assert.equal(report.verdict, "failed");
  assert.equal(findCheck(report, "wiki.workspaces").status, "failed");
  assert.match(findCheck(report, "wiki.workspaces").message, /Wiki\.Workspace\.Read/);
});

test("live verify keeps manual import as fallback without marking API download passed", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-live-manual-"));
  const sourceFile = path.join(dir, "culture.md");
  await fs.writeFile(sourceFile, "# Culture\n\nManual content", "utf8");
  const config = loadConfig({
    env: {
      DINGTALK_SOURCE_FILES: sourceFile,
      DINGTALK_DOC_LINKS: "https://alidocs.dingtalk.com/document/preview?dentryKey=manual",
    },
    argv: ["live:verify"],
  });

  const report = await runLiveVerify({
    config,
    client: {},
    now: new Date("2026-06-30T00:00:00.000Z"),
  });

  assert.equal(report.verdict, "blocked");
  assert.equal(findCheck(report, "manualImport").status, "passed");
  assert.equal(findCheck(report, "manualImport").evidence.documentCount, 1);
  assert.equal(findCheck(report, "docs.download").status, "blocked");
  assert.match(findCheck(report, "docs.download").message, /not configured/);
});

test("live verify passes when mobile, wiki, and document content all verify", async () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_CORP_ID: "ding-corp-1",
      DINGTALK_OPERATOR_ID: "user-1",
      DINGTALK_MOBILE_ENTRY_VERIFIED: "1",
      DINGTALK_DOC_CONTENT_URLS: "https://api.example.test/docs/{docId}",
    },
    argv: ["live:verify", "--doc-ids", "doc-1"],
  });

  const report = await runLiveVerify({
    config,
    client: {
      async getAccessToken() {
        return { accessToken: "token-value", expiresIn: 7200 };
      },
      async listWikiWorkspaces() {
        return {
          workspaces: [{ id: "wiki-1", name: "Culture", raw: {} }],
          errors: [],
        };
      },
      async downloadDocumentsById() {
        return {
          documents: [
            {
              id: "doc-1",
              title: "Culture Manual",
              content: "# Culture Manual\n\nFull body",
            },
          ],
          errors: [],
        };
      },
    },
    now: new Date("2026-06-30T00:00:00.000Z"),
  });

  assert.equal(report.verdict, "passed");
  assert.equal(findCheck(report, "docs.download").status, "passed");
  assert.equal(findCheck(report, "docs.download").evidence.fullTextCount, 1);
});

test("live verify marks metadata-only document responses as failed", async () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_CORP_ID: "ding-corp-1",
      DINGTALK_OPERATOR_ID: "user-1",
      DINGTALK_MOBILE_ENTRY_VERIFIED: "1",
      DINGTALK_DOC_CONTENT_URLS: "https://api.example.test/docs/{docId}",
    },
    argv: ["live:verify", "--doc-ids", "doc-1"],
  });

  const report = await runLiveVerify({
    config,
    client: {
      async getAccessToken() {
        return { accessToken: "token-value", expiresIn: 7200 };
      },
      async listWikiWorkspaces() {
        return { workspaces: [{ id: "wiki-1", name: "Culture", raw: {} }], errors: [] };
      },
      async downloadDocumentsById() {
        return {
          documents: [{ id: "doc-1", title: "Culture Manual", content: "" }],
          errors: [],
        };
      },
    },
    now: new Date("2026-06-30T00:00:00.000Z"),
  });

  assert.equal(report.verdict, "failed");
  assert.equal(findCheck(report, "docs.download").status, "failed");
  assert.match(findCheck(report, "docs.download").message, /metadata/);
});

test("CLI live verify writes JSON and Markdown reports", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-live-cli-"));

  const result = await main({
    env: {},
    argv: ["live:verify", "--output-dir", outputDir],
  });

  const json = JSON.parse(await fs.readFile(path.join(outputDir, "live-verify.json"), "utf8"));
  const markdown = await fs.readFile(path.join(outputDir, "live-verify.md"), "utf8");

  assert.equal(result.liveVerify.verdict, "blocked");
  assert.equal(json.verdict, "blocked");
  assert.match(markdown, /DingTalk Live Verify Report/);
  assert.match(markdown, /env\.appCredentials/);
});

test("live verify reports document redaction policy and do not leak secrets", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-live-redaction-"));
  const rawAppKey = "ding-raw-app-key";
  const rawAppSecret = "raw-super-secret";
  const rawAccessToken = "raw-access-token";
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: rawAppKey,
      DINGTALK_APP_SECRET: rawAppSecret,
      DINGTALK_CORP_ID: "ding-corp-1",
      DINGTALK_MOBILE_ENTRY_VERIFIED: "1",
    },
    argv: ["live:verify"],
  });

  const report = await runLiveVerify({
    config,
    client: {
      async getAccessToken() {
        return { accessToken: rawAccessToken, expiresIn: 7200 };
      },
    },
    now: new Date("2026-06-30T00:00:00.000Z"),
  });
  await writeLiveVerifyReport({ outputDir, report });

  const jsonText = await fs.readFile(path.join(outputDir, "live-verify.json"), "utf8");
  const markdown = await fs.readFile(path.join(outputDir, "live-verify.md"), "utf8");
  const combined = `${jsonText}\n${markdown}`;

  assert.deepEqual(report.security.redactedFields, [
    "DINGTALK_APP_KEY",
    "DINGTALK_APP_SECRET",
    "access_token",
    "DINGTALK_OPERATOR_ID",
  ]);
  assert.equal(combined.includes(rawAppKey), false);
  assert.equal(combined.includes(rawAppSecret), false);
  assert.equal(combined.includes(rawAccessToken), false);
});

test("formatLiveVerifyMarkdown renders failed and blocked checks", () => {
  const markdown = formatLiveVerifyMarkdown({
    generatedAt: "2026-06-30T00:00:00.000Z",
    verdict: "blocked",
    checks: [
      {
        id: "env.appCredentials",
        status: "blocked",
        message: "missing credentials",
        nextAction: "Set DINGTALK_APP_KEY and DINGTALK_APP_SECRET.",
      },
    ],
    summary: { passed: 0, failed: 0, blocked: 1, skipped: 0 },
  });

  assert.match(markdown, /Verdict: blocked/);
  assert.match(markdown, /missing credentials/);
  assert.match(markdown, /Set DINGTALK_APP_KEY/);
});

function findCheck(report, id) {
  return report.checks.find((check) => check.id === id);
}
