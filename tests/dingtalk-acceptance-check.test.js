const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { main } = require("../tools/dingtalk-doc-fetcher/cli");
const { loadConfig } = require("../tools/dingtalk-doc-fetcher/lib/config");
const {
  formatAcceptanceMarkdown,
  runAcceptanceCheck,
  writeAcceptanceReport,
} = require("../tools/dingtalk-doc-fetcher/lib/acceptance-check");

test("loadConfig allows acceptance check without DingTalk credentials", () => {
  const config = loadConfig({
    env: {},
    argv: ["acceptance:check"],
  });

  assert.equal(config.command, "acceptance:check");
});

test("acceptance check is blocked when no evidence exists", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-empty-"));
  const config = loadConfig({
    env: {},
    argv: ["acceptance:check", "--evidence-dir", dir],
  });

  const report = await runAcceptanceCheck({
    config,
    now: new Date("2026-06-30T00:00:00.000Z"),
  });

  assert.equal(report.verdict, "blocked");
  assert.equal(findCheck(report, "liveVerify.report").status, "blocked");
  assert.equal(findCheck(report, "manualEvidence.mobileEntry").status, "blocked");
});

test("acceptance check remains blocked when live verify is blocked", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-live-blocked-"));
  const liveReport = {
    verdict: "blocked",
    checks: [
      { id: "identity.mobileEntry", status: "blocked", message: "not verified" },
      { id: "identity.operatorId", status: "blocked", message: "missing" },
    ],
    security: { redacted: true },
  };
  await fs.writeFile(path.join(dir, "live-verify.json"), JSON.stringify(liveReport), "utf8");

  const config = loadConfig({
    env: {},
    argv: ["acceptance:check", "--evidence-dir", dir],
  });
  const report = await runAcceptanceCheck({ config });

  assert.equal(report.verdict, "blocked");
  assert.equal(findCheck(report, "liveVerify.verdict").status, "blocked");
  assert.match(findCheck(report, "liveVerify.verdict").message, /blocked/);
});

test("acceptance check blocks passed live verify when screenshot evidence is missing", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-no-screenshot-"));
  await writePassedLiveVerify(dir);
  await writeDocsDownloadEvidence(dir, { fullText: true });

  const config = loadConfig({
    env: {},
    argv: ["acceptance:check", "--evidence-dir", dir],
  });
  const report = await runAcceptanceCheck({ config });

  assert.equal(report.verdict, "blocked");
  assert.equal(findCheck(report, "manualEvidence.mobileEntry").status, "blocked");
  assert.equal(findCheck(report, "manualEvidence.operatorId").status, "blocked");
});

test("acceptance check fails when reports contain sensitive values", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-secret-"));
  await writePassedLiveVerify(dir);
  await fs.writeFile(
    path.join(dir, "live-verify.md"),
    "raw-super-secret\nraw-access-token\n",
    "utf8"
  );

  const config = loadConfig({
    env: {
      DINGTALK_ACCEPTANCE_SECRET_PATTERNS: "raw-super-secret,raw-access-token",
    },
    argv: ["acceptance:check", "--evidence-dir", dir],
  });
  const report = await runAcceptanceCheck({ config });

  assert.equal(report.verdict, "failed");
  assert.equal(findCheck(report, "security.noSecretLeak").status, "failed");
});

test("acceptance check passes with manual import fallback and complete manual evidence", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-manual-pass-"));
  const mobileScreenshot = path.join(dir, "mobile-entry.png");
  const operatorScreenshot = path.join(dir, "operator-id.png");
  await fs.writeFile(mobileScreenshot, "fake screenshot", "utf8");
  await fs.writeFile(operatorScreenshot, "fake screenshot", "utf8");
  await writePassedLiveVerify(dir, {
    docsDownloadStatus: "blocked",
    manualImportStatus: "passed",
  });
  await writeManualImportEvidence(dir);

  const config = loadConfig({
    env: {},
    argv: [
      "acceptance:check",
      "--evidence-dir",
      dir,
      "--mobile-entry-evidence",
      mobileScreenshot,
      "--operator-id-evidence",
      operatorScreenshot,
      "--allow-manual-import",
    ],
  });
  const report = await runAcceptanceCheck({ config });

  assert.equal(report.verdict, "pass");
  assert.equal(findCheck(report, "contentEvidence").status, "passed");
  assert.match(findCheck(report, "contentEvidence").message, /manual import/);
});

test("acceptance check passes with docs download evidence and complete manual evidence", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-download-pass-"));
  const mobileScreenshot = path.join(dir, "mobile-entry.png");
  const operatorScreenshot = path.join(dir, "operator-id.png");
  await fs.writeFile(mobileScreenshot, "fake screenshot", "utf8");
  await fs.writeFile(operatorScreenshot, "fake screenshot", "utf8");
  await writePassedLiveVerify(dir);
  await writeDocsDownloadEvidence(dir, { fullText: true });

  const config = loadConfig({
    env: {},
    argv: [
      "evidence:check",
      "--evidence-dir",
      dir,
      "--mobile-entry-evidence",
      mobileScreenshot,
      "--operator-id-evidence",
      operatorScreenshot,
    ],
  });
  const report = await runAcceptanceCheck({ config });

  assert.equal(report.verdict, "pass");
  assert.equal(findCheck(report, "contentEvidence").status, "passed");
});

test("CLI acceptance check writes JSON and Markdown reports", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-acceptance-cli-"));
  const result = await main({
    env: {},
    argv: ["acceptance:check", "--evidence-dir", dir, "--output-dir", path.join(dir, "out")],
  });

  const json = JSON.parse(await fs.readFile(path.join(dir, "out", "acceptance-check.json"), "utf8"));
  const markdown = await fs.readFile(path.join(dir, "out", "acceptance-check.md"), "utf8");

  assert.equal(result.acceptance.verdict, "blocked");
  assert.equal(json.verdict, "blocked");
  assert.match(markdown, /DingTalk Acceptance Check/);
});

test("formatAcceptanceMarkdown renders pass blocked failed checks", () => {
  const markdown = formatAcceptanceMarkdown({
    generatedAt: "2026-06-30T00:00:00.000Z",
    verdict: "blocked",
    summary: { passed: 0, failed: 0, blocked: 1 },
    checks: [
      {
        id: "liveVerify.report",
        status: "blocked",
        message: "missing",
        nextAction: "Run live:verify.",
      },
    ],
  });

  assert.match(markdown, /Verdict: blocked/);
  assert.match(markdown, /Run live:verify/);
});

async function writePassedLiveVerify(dir, overrides = {}) {
  const report = {
    verdict: "passed",
    security: {
      redacted: true,
      redactedFields: ["DINGTALK_APP_SECRET", "access_token"],
    },
    checks: [
      { id: "identity.mobileEntry", status: "passed", message: "mobile verified" },
      { id: "identity.operatorId", status: "passed", message: "operator configured" },
      { id: "auth.accessToken", status: "passed", message: "token ok" },
      {
        id: "wiki.workspaces",
        status: "passed",
        message: "workspaces ok",
        evidence: { count: 1, items: [{ id: "wiki-1", name: "Culture" }] },
      },
      {
        id: "docs.download",
        status: overrides.docsDownloadStatus || "passed",
        message: "download ok",
        evidence: { fullTextCount: overrides.docsDownloadStatus === "blocked" ? 0 : 1 },
      },
      {
        id: "manualImport",
        status: overrides.manualImportStatus || "skipped",
        message: "manual import status",
      },
    ],
  };
  await fs.writeFile(path.join(dir, "live-verify.json"), JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(path.join(dir, "live-verify.md"), "# Live Verify\n", "utf8");
}

async function writeDocsDownloadEvidence(dir, { fullText }) {
  const docsDir = path.join(dir, "documents");
  await fs.mkdir(docsDir, { recursive: true });
  await fs.writeFile(
    path.join(dir, "index.json"),
    JSON.stringify({
      documentCount: 1,
      documents: [{ id: "doc-1", markdownPath: "documents/doc-1.md" }],
    }),
    "utf8"
  );
  await fs.writeFile(path.join(docsDir, "doc-1.md"), fullText ? "# Doc\n\nFull body" : "", "utf8");
}

async function writeManualImportEvidence(dir) {
  const manualDir = path.join(dir, "manual");
  const docsDir = path.join(manualDir, "documents");
  await fs.mkdir(docsDir, { recursive: true });
  await fs.writeFile(
    path.join(manualDir, "diagnostics.json"),
    JSON.stringify({ fallback: { mode: "manual-markdown-import" } }),
    "utf8"
  );
  await fs.writeFile(
    path.join(manualDir, "index.json"),
    JSON.stringify({
      documentCount: 1,
      documents: [
        {
          id: "manual-doc-1",
          sourceUrl: "https://alidocs.dingtalk.com/document/preview?dentryKey=manual",
          markdownPath: "documents/manual-doc-1.md",
        },
      ],
    }),
    "utf8"
  );
  await fs.writeFile(path.join(docsDir, "manual-doc-1.md"), "# Manual\n\nFull body", "utf8");
}

function findCheck(report, id) {
  return report.checks.find((check) => check.id === id);
}
