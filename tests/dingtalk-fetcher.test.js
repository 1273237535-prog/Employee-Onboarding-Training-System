const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const {
  DEFAULT_KEYWORDS,
  buildProbeUrls,
  loadConfig,
  redactSecret,
} = require("../tools/dingtalk-doc-fetcher/lib/config");
const { DingtalkClient } = require("../tools/dingtalk-doc-fetcher/lib/dingtalk-client");
const {
  buildDiagnosticExamples,
  buildH5IdentityPage,
  createIdentityServer,
  getIdentityAccessUrls,
} = require("../tools/dingtalk-doc-fetcher/lib/identity-server");
const { loadManualDocuments } = require("../tools/dingtalk-doc-fetcher/lib/manual-source");
const { writeFetchResult } = require("../tools/dingtalk-doc-fetcher/lib/output");
const { syncToObsidianVault } = require("../tools/dingtalk-doc-fetcher/lib/obsidian-sync");
const { main } = require("../tools/dingtalk-doc-fetcher/cli");

test("loadConfig requires AppKey and AppSecret", () => {
  assert.throws(
    () => loadConfig({ env: {}, argv: [] }),
    /DINGTALK_APP_KEY and DINGTALK_APP_SECRET are required/
  );
});

test("loadConfig allows obsidian sync without DingTalk credentials", () => {
  const config = loadConfig({
    env: {
      DINGTALK_OBSIDIAN_VAULT: "C:/vault",
    },
    argv: ["obsidian:sync"],
  });

  assert.equal(config.command, "obsidian:sync");
  assert.equal(config.obsidianVault, path.resolve("C:/vault"));
});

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

test("loadConfig uses default keywords and output directory", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: [],
  });

  assert.deepEqual(config.keywords, DEFAULT_KEYWORDS);
  assert.equal(config.outputDir, path.resolve("data/dingtalk-docs"));
});

test("loadConfig default probes avoid legacy qyapi wiki endpoint", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: [],
  });

  assert.equal(config.probeUrls.some((url) => url.includes("topapi/wiki/doc/list")), false);
});

test("loadConfig default probes include v2 wiki workspace endpoint", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: [],
  });

  assert.equal(
    config.probeUrls.some((url) => url === "https://api.dingtalk.com/v2.0/wiki/workspaces"),
    true
  );
});

test("loadConfig accepts comma separated keywords and custom output directory", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_KEYWORDS: "企业文化, 学习地图",
      DINGTALK_OUTPUT_DIR: "tmp/docs",
    },
    argv: [],
  });

  assert.deepEqual(config.keywords, ["企业文化", "学习地图"]);
  assert.equal(config.outputDir, path.resolve("tmp/docs"));
});

test("loadConfig accepts manual source files and DingTalk document links", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_SOURCE_FILES: "exports/a.md,exports/b.txt",
      DINGTALK_DOC_LINKS: "https://example.com/a,https://example.com/b",
    },
    argv: [],
  });

  assert.deepEqual(config.sourceFiles, [
    path.resolve("exports/a.md"),
    path.resolve("exports/b.txt"),
  ]);
  assert.deepEqual(config.docLinks, ["https://example.com/a", "https://example.com/b"]);
});

test("loadConfig parses CLI command, document content URLs, and Obsidian vault", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_DOC_CONTENT_URLS: "https://api.example.test/docs/{docId}",
      DINGTALK_OBSIDIAN_VAULT: "C:/vault",
    },
    argv: ["docs:download", "--doc-ids", "doc-1,doc-2"],
  });

  assert.equal(config.command, "docs:download");
  assert.deepEqual(config.documentIds, ["doc-1", "doc-2"]);
  assert.deepEqual(config.documentContentUrls, ["https://api.example.test/docs/{docId}"]);
  assert.equal(config.obsidianVault, path.resolve("C:/vault"));
});

test("loadConfig appends unionId to drive space probes when provided", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_UNION_ID: "union-1",
    },
    argv: [],
  });

  const driveProbe = config.probeUrls.find((url) => url.includes("/drive/spaces"));
  assert.equal(new URL(driveProbe).searchParams.get("unionId"), "union-1");
});

test("loadConfig appends operatorId to wiki workspace probes when provided", () => {
  const config = loadConfig({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_OPERATOR_ID: "manager-user-id",
    },
    argv: [],
  });

  const wikiProbe = config.probeUrls.find((url) => url.includes("/v2.0/wiki/workspaces"));
  assert.equal(new URL(wikiProbe).searchParams.get("operatorId"), "manager-user-id");
});

test("buildProbeUrls preserves explicit unionId query values", () => {
  const urls = buildProbeUrls({
    probeUrls: ["https://api.dingtalk.com/v1.0/drive/spaces?unionId=explicit"],
    unionId: "configured",
  });

  assert.equal(new URL(urls[0]).searchParams.get("unionId"), "explicit");
});

test("redactSecret keeps logs from exposing raw secrets", () => {
  assert.equal(redactSecret("abcdef123456"), "ab********56");
  assert.equal(redactSecret("short"), "*****");
});

test("DingtalkClient obtains access token and normalizes token response", async () => {
  const requests = [];
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async (url) => {
      requests.push(url);
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            errcode: 0,
            access_token: "token-value",
            expires_in: 7200,
          };
        },
      };
    },
  });

  const token = await client.getAccessToken();

  assert.equal(token.accessToken, "token-value");
  assert.equal(token.expiresIn, 7200);
  assert.match(requests[0], /^https:\/\/oapi\.dingtalk\.com\/gettoken\?/);
  assert.equal(new URL(requests[0]).searchParams.get("appkey"), "key");
  assert.equal(new URL(requests[0]).searchParams.get("appsecret"), "secret");
});

test("DingtalkClient reports DingTalk token errors with code and message", async () => {
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          errcode: 40001,
          errmsg: "invalid credential",
        };
      },
    }),
  });

  await assert.rejects(
    () => client.getAccessToken(),
    /DingTalk access_token request failed: 40001 invalid credential/
  );
});

test("DingtalkClient probes legacy oapi endpoints with query access_token and POST", async () => {
  const requests = [];
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            errcode: 88,
            sub_code: "60011",
            sub_msg: "应用尚未开通所需的权限：[qyapi_wiki_read]",
          };
        },
      };
    },
  });

  const probes = await client.probeDocumentApis({
    accessToken: "token-value",
    probeUrls: ["oapi:POST:https://oapi.dingtalk.com/topapi/wiki/doc/list"],
  });

  assert.equal(requests[0].init.method, "POST");
  assert.equal(new URL(requests[0].url).searchParams.get("access_token"), "token-value");
  assert.equal(probes[0].ok, false);
  assert.equal(probes[0].code, "60011");
  assert.match(probes[0].message, /qyapi_wiki_read/);
});

test("DingtalkClient treats legacy oapi errcode 0 as a successful probe", async () => {
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          errcode: 0,
          result: {
            list: [],
          },
        };
      },
    }),
  });

  const probes = await client.probeDocumentApis({
    accessToken: "token-value",
    probeUrls: ["oapi:POST:https://oapi.dingtalk.com/topapi/wiki/doc/list"],
  });

  assert.equal(probes[0].ok, true);
  assert.equal(probes[0].code, 0);
});

test("DingtalkClient lists wiki workspaces with operatorId", async () => {
  const requests = [];
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            code: "0",
            result: [
              {
                workspaceId: "wiki-1",
                name: "企业文化",
              },
            ],
          };
        },
      };
    },
  });

  const result = await client.listWikiWorkspaces({
    accessToken: "token-value",
    operatorId: "user-1",
  });

  assert.equal(new URL(requests[0].url).searchParams.get("operatorId"), "user-1");
  assert.equal(requests[0].init.headers["x-acs-dingtalk-access-token"], "token-value");
  assert.deepEqual(result.workspaces, [
    {
      id: "wiki-1",
      name: "企业文化",
      raw: {
        workspaceId: "wiki-1",
        name: "企业文化",
      },
    },
  ]);
  assert.deepEqual(result.errors, []);
});

test("DingtalkClient reports missing operatorId before listing wiki workspaces", async () => {
  let called = false;
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async () => {
      called = true;
      throw new Error("fetch should not be called without operatorId");
    },
  });

  const result = await client.listWikiWorkspaces({
    accessToken: "token-value",
    operatorId: "",
  });

  assert.equal(called, false);
  assert.deepEqual(result.workspaces, []);
  assert.equal(result.errors[0].stage, "listWikiWorkspaces");
  assert.match(result.errors[0].message, /DINGTALK_OPERATOR_ID/);
});

test("DingtalkClient records wiki permission denial as an error", async () => {
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() {
        return {
          code: "Forbidden.AccessDenied",
          message: "permission denied: Wiki.Workspace.Read",
        };
      },
    }),
  });

  const result = await client.listWikiWorkspaces({
    accessToken: "token-value",
    operatorId: "user-1",
  });

  assert.deepEqual(result.workspaces, []);
  assert.equal(result.errors[0].code, "Forbidden.AccessDenied");
  assert.match(result.errors[0].message, /Wiki\.Workspace\.Read/);
});

test("DingtalkClient exchanges H5 authCode for userId", async () => {
  const requests = [];
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async (url, init) => {
      requests.push({ url, init });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            errcode: 0,
            result: {
              userid: "ding-user-1",
              unionid: "union-1",
              name: "Test User",
            },
          };
        },
      };
    },
  });

  const result = await client.getUserInfoByAuthCode({
    accessToken: "token-value",
    authCode: "auth-code-1",
  });

  assert.equal(new URL(requests[0].url).searchParams.get("access_token"), "token-value");
  assert.equal(JSON.parse(requests[0].init.body).code, "auth-code-1");
  assert.deepEqual(result.user, {
    userId: "ding-user-1",
    unionId: "union-1",
    name: "Test User",
    raw: {
      userid: "ding-user-1",
      unionid: "union-1",
      name: "Test User",
    },
  });
  assert.deepEqual(result.errors, []);
});

test("H5 identity page requests authCode without exposing app secret", () => {
  const html = buildH5IdentityPage({
    corpId: "ding-corp-1",
    apiPath: "/api/dingtalk/identity",
    accessUrls: ["http://192.168.1.8:8787/"],
  });

  assert.match(html, /dd\.runtime\.permission\.requestAuthCode/);
  assert.match(html, /ding-corp-1/);
  assert.match(html, /DINGTALK_OPERATOR_ID/);
  assert.match(html, /copyOperatorId/);
  assert.match(html, /http:\/\/192\.168\.1\.8:8787\//);
  assert.match(html, /workspaces:list/);
  assert.match(html, /does not prove document full-text download/);
  assert.equal(html.includes("app-secret"), false);
});

test("getIdentityAccessUrls recommends local and LAN URLs for DingTalk mobile access", () => {
  const urls = getIdentityAccessUrls({
    host: "0.0.0.0",
    port: 8787,
    networkInterfaces: {
      WiFi: [
        {
          family: "IPv4",
          address: "192.168.1.8",
          internal: false,
        },
      ],
      Loopback: [
        {
          family: "IPv4",
          address: "127.0.0.1",
          internal: true,
        },
      ],
    },
  });

  assert.deepEqual(urls, ["http://127.0.0.1:8787/", "http://192.168.1.8:8787/"]);
});

test("buildDiagnosticExamples documents common DingTalk validation failures", () => {
  const examples = buildDiagnosticExamples();

  assert.match(examples.missingOperatorId.message, /DINGTALK_OPERATOR_ID/);
  assert.match(examples.wikiPermissionDenied.message, /Wiki\.Workspace\.Read/);
  assert.match(examples.contentUrlUnavailable.message, /DINGTALK_DOC_CONTENT_URLS/);
  assert.match(examples.manualImportOnly.message, /manual:import/);
});

test("identity server exchanges posted authCode and returns operatorId", async () => {
  const server = createIdentityServer({
    config: {
      corpId: "ding-corp-1",
    },
    client: {
      async getAccessToken() {
        return { accessToken: "token-value", expiresIn: 7200 };
      },
      async getUserInfoByAuthCode({ accessToken, authCode }) {
        assert.equal(accessToken, "token-value");
        assert.equal(authCode, "auth-code-1");
        return {
          user: {
            userId: "ding-user-1",
            unionId: "union-1",
            name: "Test User",
            raw: {},
          },
          errors: [],
        };
      },
    },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/dingtalk/identity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authCode: "auth-code-1" }),
    });
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.operatorId, "ding-user-1");
    assert.match(payload.powershell, /DINGTALK_OPERATOR_ID/);
    assert.equal(payload.copyText, '$env:DINGTALK_OPERATOR_ID = "ding-user-1"');
    assert.match(payload.nextSteps[0], /workspaces:list/);
    assert.match(payload.boundary, /does not prove document full-text download/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("DingtalkClient downloads configured document IDs and records item failures", async () => {
  const requests = [];
  const client = new DingtalkClient({
    appKey: "key",
    appSecret: "secret",
    fetchImpl: async (url) => {
      requests.push(url);
      const docId = url.includes("doc-1") ? "doc-1" : "doc-2";
      return {
        ok: docId === "doc-1",
        status: docId === "doc-1" ? 200 : 403,
        async json() {
          if (docId === "doc-2") return { code: "Forbidden", message: "permission denied" };
          return {
            code: "0",
            result: {
              docId,
              title: "企业文化手册",
              content: "# 企业文化手册\n\n正文",
              url: "https://alidocs.dingtalk.com/document/preview?doc=doc-1",
            },
          };
        },
      };
    },
  });

  const result = await client.downloadDocumentsById({
    accessToken: "token-value",
    documentIds: ["doc-1", "doc-2"],
    contentUrls: ["https://api.example.test/docs/{docId}"],
  });

  assert.equal(requests.length, 2);
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].id, "doc-1");
  assert.equal(result.documents[0].title, "企业文化手册");
  assert.equal(result.documents[0].content, "# 企业文化手册\n\n正文");
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].documentId, "doc-2");
  assert.match(result.errors[0].message, /permission denied/);
});

test("loadManualDocuments turns exported files into normalized documents", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-manual-"));
  const sourceFile = path.join(dir, "culture.md");
  await fs.writeFile(sourceFile, "# 企业文化手册\n\n新人入职需要阅读。", "utf8");

  const documents = await loadManualDocuments({
    sourceFiles: [sourceFile],
    docLinks: ["https://example.com/dingtalk-culture"],
    keywords: ["企业文化", "学习地图"],
  });

  assert.equal(documents.length, 1);
  assert.equal(documents[0].title, "企业文化手册");
  assert.equal(documents[0].url, "https://example.com/dingtalk-culture");
  assert.deepEqual(documents[0].matchedKeywords, ["企业文化"]);
  assert.equal(documents[0].content, "# 企业文化手册\n\n新人入职需要阅读。");
});

test("writeFetchResult writes index, document metadata, markdown, and errors", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-docs-"));

  await writeFetchResult({
    outputDir,
    keywords: ["企业文化"],
    documents: [
      {
        id: "doc-1",
        title: "企业文化手册",
        url: "https://example.com/doc-1",
        updatedAt: "2026-06-29T00:00:00.000Z",
        matchedKeywords: ["企业文化"],
        metadata: { creator: "hr" },
        content: "# 企业文化手册\n\n正文",
      },
    ],
    errors: [
      {
        stage: "fetchDocument",
        message: "permission denied",
        documentId: "doc-2",
      },
    ],
  });

  const index = JSON.parse(await fs.readFile(path.join(outputDir, "index.json"), "utf8"));
  const metadata = JSON.parse(
    await fs.readFile(path.join(outputDir, "documents", "doc-1.json"), "utf8")
  );
  const markdown = await fs.readFile(path.join(outputDir, "documents", "doc-1.md"), "utf8");
  const errors = JSON.parse(await fs.readFile(path.join(outputDir, "errors.json"), "utf8"));

  assert.equal(index.documents.length, 1);
  assert.equal(index.documents[0].sourceUrl, "https://example.com/doc-1");
  assert.equal(metadata.title, "企业文化手册");
  assert.equal(markdown, "# 企业文化手册\n\n正文\n");
  assert.equal(errors[0].message, "permission denied");
});

test("syncToObsidianVault copies fetched markdown and writes a navigation note", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-output-"));
  const vaultDir = await fs.mkdtemp(path.join(os.tmpdir(), "obsidian-vault-"));

  await writeFetchResult({
    outputDir,
    keywords: ["企业文化"],
    documents: [
      {
        id: "doc-1",
        title: "企业文化手册",
        url: "https://example.com/doc-1",
        content: "# 企业文化手册\n\n正文",
      },
    ],
  });

  const result = await syncToObsidianVault({
    outputDir,
    vaultDir,
    targetDirName: "钉钉文档导入",
  });

  assert.equal(result.syncedCount, 1);
  assert.equal(
    await fs.readFile(path.join(vaultDir, "钉钉文档导入", "企业文化手册.md"), "utf8"),
    "# 企业文化手册\n\n正文\n"
  );
  const nav = await fs.readFile(path.join(vaultDir, "钉钉文档导入", "00 导航.md"), "utf8");
  assert.match(nav, /\[\[企业文化手册\]\]/);
});

test("CLI workspaces:list writes workspace diagnostics", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-cli-workspaces-"));
  const result = await main({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
    },
    argv: ["workspaces:list", "--operator-id", "user-1", "--output-dir", outputDir],
    fetchImpl: async (url) => ({
      ok: true,
      status: 200,
      async json() {
        if (url.includes("/gettoken")) {
          return { errcode: 0, access_token: "token-value", expires_in: 7200 };
        }
        return {
          code: "0",
          result: [{ workspaceId: "wiki-1", name: "企业文化" }],
        };
      },
    }),
  });

  const diagnostics = JSON.parse(await fs.readFile(path.join(outputDir, "diagnostics.json"), "utf8"));

  assert.equal(result.documentCount, 0);
  assert.equal(diagnostics.command, "workspaces:list");
  assert.deepEqual(diagnostics.workspaces.items, [{ id: "wiki-1", name: "企业文化" }]);
});

test("CLI docs:download writes fetched document markdown", async () => {
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "dingtalk-cli-download-"));
  const result = await main({
    env: {
      DINGTALK_APP_KEY: "app-key",
      DINGTALK_APP_SECRET: "app-secret",
      DINGTALK_DOC_CONTENT_URLS: "https://api.example.test/docs/{docId}",
    },
    argv: ["docs:download", "--doc-ids", "doc-1", "--output-dir", outputDir],
    fetchImpl: async (url) => ({
      ok: true,
      status: 200,
      async json() {
        if (url.includes("/gettoken")) {
          return { errcode: 0, access_token: "token-value", expires_in: 7200 };
        }
        return {
          code: "0",
          result: {
            docId: "doc-1",
            title: "企业文化手册",
            content: "# 企业文化手册\n\n正文",
          },
        };
      },
    }),
  });

  const index = JSON.parse(await fs.readFile(path.join(outputDir, "index.json"), "utf8"));
  const markdown = await fs.readFile(
    path.join(outputDir, index.documents[0].markdownPath),
    "utf8"
  );

  assert.equal(result.documentCount, 1);
  assert.equal(index.documents[0].title, "企业文化手册");
  assert.equal(markdown, "# 企业文化手册\n\n正文\n");
});
