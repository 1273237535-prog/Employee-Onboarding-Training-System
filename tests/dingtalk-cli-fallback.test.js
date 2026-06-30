const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { main } = require("../tools/dingtalk-doc-fetcher/cli");
const { loadConfig } = require("../tools/dingtalk-doc-fetcher/lib/config");

test("loadConfig allows manual Markdown import without DingTalk credentials", () => {
  const config = loadConfig({
    env: {
      DINGTALK_SOURCE_FILES: "exports/culture.md",
    },
    argv: ["manual:import"],
  });

  assert.equal(config.command, "manual:import");
  assert.deepEqual(config.sourceFiles, [path.resolve("exports/culture.md")]);
});

test("CLI workspaces:list writes missing operatorId diagnostics", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-cli-missing-operator-"));
  const result = await main({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: ["workspaces:list", "--output-dir", outputDir],
    fetchImpl: async (url) => ({
      ok: true,
      status: 200,
      async json() {
        assert.match(url, /\/gettoken/);
        return { errcode: 0, access_token: "token-value", expires_in: 7200 };
      },
    }),
  });

  const errors = JSON.parse(await fs.readFile(path.join(outputDir, "errors.json"), "utf8"));
  const diagnostics = JSON.parse(await fs.readFile(path.join(outputDir, "diagnostics.json"), "utf8"));

  assert.equal(result.documentCount, 0);
  assert.equal(diagnostics.hasOperatorId, false);
  assert.equal(errors[0].stage, "listWikiWorkspaces");
  assert.match(errors[0].message, /DINGTALK_OPERATOR_ID/);
});

test("CLI manual:import writes Markdown fallback diagnostics without DingTalk credentials", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-cli-manual-"));
  const sourceFile = path.join(tempDir, "culture.md");
  const outputDir = path.join(tempDir, "out");
  await fs.writeFile(sourceFile, "# Culture Manual\n\nManual export content", "utf8");

  const result = await main({
    env: {},
    argv: [
      "manual:import",
      "--source-files",
      sourceFile,
      "--doc-links",
      "https://alidocs.dingtalk.com/document/preview?dentryKey=manual",
      "--output-dir",
      outputDir,
    ],
  });

  const diagnostics = JSON.parse(await fs.readFile(path.join(outputDir, "diagnostics.json"), "utf8"));
  const index = JSON.parse(await fs.readFile(path.join(outputDir, "index.json"), "utf8"));

  assert.equal(result.documentCount, 1);
  assert.equal(diagnostics.command, "manual:import");
  assert.equal(diagnostics.fallback.mode, "manual-markdown-import");
  assert.match(diagnostics.fallback.reason, /DingTalk document content API/);
  assert.equal(
    index.documents[0].sourceUrl,
    "https://alidocs.dingtalk.com/document/preview?dentryKey=manual"
  );
});

test("CLI docs:download records unavailable content URL diagnostics", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-cli-no-content-url-"));
  const result = await main({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: ["docs:download", "--doc-ids", "doc-1", "--output-dir", outputDir],
    fetchImpl: async (url) => ({
      ok: true,
      status: 200,
      async json() {
        assert.match(url, /\/gettoken/);
        return { errcode: 0, access_token: "token-value", expires_in: 7200 };
      },
    }),
  });

  const errors = JSON.parse(await fs.readFile(path.join(outputDir, "errors.json"), "utf8"));

  assert.equal(result.documentCount, 0);
  assert.equal(errors[0].stage, "downloadDocumentsById");
  assert.match(errors[0].message, /DINGTALK_DOC_CONTENT_URLS/);
});
