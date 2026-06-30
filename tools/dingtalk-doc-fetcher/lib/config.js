const path = require("node:path");

const DEFAULT_KEYWORDS = ["企业文化", "学习生态", "学习地图", "新人入职", "入职培训"];

const DEFAULT_DOC_PROBE_URLS = [
  "https://api.dingtalk.com/v1.0/doc/workspaces",
  "https://api.dingtalk.com/v2.0/wiki/workspaces",
  "https://api.dingtalk.com/v1.0/drive/spaces",
];

function splitList(value) {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function readFlag(argv, name) {
  const equalsPrefix = `${name}=`;
  const equalsValue = argv.find((arg) => arg.startsWith(equalsPrefix));
  if (equalsValue) return equalsValue.slice(equalsPrefix.length);

  const index = argv.indexOf(name);
  if (index >= 0 && argv[index + 1] && !argv[index + 1].startsWith("--")) {
    return argv[index + 1];
  }
  return undefined;
}

function hasFlag(argv, name) {
  return argv.includes(name);
}

function redactSecret(secret) {
  if (!secret) return "";
  const value = String(secret);
  if (value.length <= 6) return "*".repeat(value.length);
  return `${value.slice(0, 2)}${"*".repeat(Math.max(4, value.length - 4))}${value.slice(-2)}`;
}

function loadConfig({ env = process.env, argv = process.argv.slice(2), cwd = process.cwd() } = {}) {
  const command = argv[0] && !argv[0].startsWith("-") ? argv[0] : "sync";
  const flagArgv = command === "sync" ? argv : argv.slice(1);
  const appKey = env.DINGTALK_APP_KEY || readFlag(flagArgv, "--app-key");
  const appSecret = env.DINGTALK_APP_SECRET || readFlag(flagArgv, "--app-secret");
  const credentialOptionalCommands = new Set([
    "acceptance:check",
    "doctor",
    "evidence:check",
    "live:verify",
    "manual:import",
    "obsidian:sync",
  ]);

  if (!credentialOptionalCommands.has(command) && (!appKey || !appSecret)) {
    throw new Error(
      "DINGTALK_APP_KEY and DINGTALK_APP_SECRET are required. Set them as environment variables; do not commit secrets."
    );
  }

  const keywordValue = readFlag(flagArgv, "--keywords") || env.DINGTALK_KEYWORDS;
  const outputValue = readFlag(flagArgv, "--output-dir") || env.DINGTALK_OUTPUT_DIR || "data/dingtalk-docs";
  const probeUrls = splitList(readFlag(flagArgv, "--probe-urls") || env.DINGTALK_DOC_PROBE_URLS);
  const searchUrls = splitList(readFlag(flagArgv, "--search-urls") || env.DINGTALK_DOC_SEARCH_URLS);
  const documentIds = splitList(readFlag(flagArgv, "--doc-ids") || env.DINGTALK_DOC_IDS);
  const documentContentUrls = splitList(
    readFlag(flagArgv, "--content-urls") || env.DINGTALK_DOC_CONTENT_URLS
  );
  const unionId = env.DINGTALK_UNION_ID || readFlag(flagArgv, "--union-id") || "";
  const operatorId = env.DINGTALK_OPERATOR_ID || readFlag(flagArgv, "--operator-id") || "";
  const sourceFiles = splitList(readFlag(flagArgv, "--source-files") || env.DINGTALK_SOURCE_FILES).map((file) =>
    path.resolve(cwd, file)
  );
  const docLinks = splitList(readFlag(flagArgv, "--doc-links") || env.DINGTALK_DOC_LINKS);
  const obsidianVault = env.DINGTALK_OBSIDIAN_VAULT || readFlag(flagArgv, "--obsidian-vault") || "";
  const evidenceDir =
    readFlag(flagArgv, "--evidence-dir") ||
    env.DINGTALK_EVIDENCE_DIR ||
    outputValue;
  const acceptanceOutputValue =
    readFlag(flagArgv, "--acceptance-output-dir") ||
    readFlag(flagArgv, "--output-dir") ||
    env.DINGTALK_ACCEPTANCE_OUTPUT_DIR ||
    env.DINGTALK_OUTPUT_DIR ||
    "data/dingtalk-docs/acceptance";

  return {
    appKey,
    appSecret,
    command,
    appKeyRedacted: redactSecret(appKey),
    appSecretRedacted: redactSecret(appSecret),
    corpId: env.DINGTALK_CORP_ID || readFlag(argv, "--corp-id") || "",
    agentId: env.DINGTALK_AGENT_ID || readFlag(argv, "--agent-id") || "",
    identityHost: env.DINGTALK_IDENTITY_HOST || readFlag(flagArgv, "--host") || "127.0.0.1",
    identityPort: Number(env.DINGTALK_IDENTITY_PORT || readFlag(flagArgv, "--port") || 8787),
    mobileEntryVerified:
      env.DINGTALK_MOBILE_ENTRY_VERIFIED === "1" || hasFlag(flagArgv, "--mobile-entry-verified"),
    userInfoUrl:
      env.DINGTALK_USERINFO_URL ||
      readFlag(flagArgv, "--userinfo-url") ||
      "oapi:POST:https://oapi.dingtalk.com/topapi/v2/user/getuserinfo",
    unionId,
    operatorId,
    keywords: splitList(keywordValue).length > 0 ? splitList(keywordValue) : DEFAULT_KEYWORDS,
    outputDir: path.resolve(cwd, outputValue),
    probeUrls: buildProbeUrls({
      probeUrls: probeUrls.length > 0 ? probeUrls : DEFAULT_DOC_PROBE_URLS,
      unionId,
      operatorId,
    }),
    searchUrls,
    documentIds,
    documentContentUrls,
    sourceFiles,
    docLinks,
    evidenceDir: path.resolve(cwd, evidenceDir),
    acceptanceOutputDir: path.resolve(cwd, acceptanceOutputValue),
    mobileEntryEvidenceFiles: splitList(
      readFlag(flagArgv, "--mobile-entry-evidence") ||
        env.DINGTALK_MOBILE_ENTRY_EVIDENCE_FILES
    ).map((file) => path.resolve(cwd, file)),
    operatorIdEvidenceFiles: splitList(
      readFlag(flagArgv, "--operator-id-evidence") ||
        env.DINGTALK_OPERATOR_ID_EVIDENCE_FILES
    ).map((file) => path.resolve(cwd, file)),
    secretPatterns: splitList(
      readFlag(flagArgv, "--secret-patterns") ||
        env.DINGTALK_ACCEPTANCE_SECRET_PATTERNS
    ),
    allowManualImport:
      env.DINGTALK_ACCEPTANCE_ALLOW_MANUAL_IMPORT === "1" ||
      hasFlag(flagArgv, "--allow-manual-import"),
    obsidianVault: obsidianVault ? path.resolve(cwd, obsidianVault) : "",
    obsidianTargetDir:
      env.DINGTALK_OBSIDIAN_TARGET_DIR || readFlag(flagArgv, "--obsidian-target-dir") || "钉钉文档导入",
    fetchBodyField: env.DINGTALK_DOC_CONTENT_FIELD || readFlag(flagArgv, "--content-field") || "content",
    probeOnly: hasFlag(flagArgv, "--probe-only") || env.DINGTALK_PROBE_ONLY === "1",
  };
}

function buildProbeUrls({ probeUrls, unionId, operatorId }) {
  return probeUrls.map((probeUrl) => {
    const url = new URL(probeUrl);
    if (unionId && url.pathname.endsWith("/drive/spaces") && !url.searchParams.has("unionId")) {
      url.searchParams.set("unionId", unionId);
    }
    if (
      operatorId &&
      url.pathname.endsWith("/wiki/workspaces") &&
      !url.searchParams.has("operatorId")
    ) {
      url.searchParams.set("operatorId", operatorId);
    }
    return url.toString();
  });
}

module.exports = {
  buildProbeUrls,
  DEFAULT_DOC_PROBE_URLS,
  DEFAULT_KEYWORDS,
  loadConfig,
  redactSecret,
  splitList,
};
