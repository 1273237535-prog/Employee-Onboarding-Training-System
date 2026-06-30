const fs = require("node:fs");
const path = require("node:path");

const REPORT_SECTIONS = [
  "当前状态",
  "阻断问题",
  "非阻断风险",
  "已验证命令",
  "下一轮验收重点",
];

function fileExists(filePath) {
  return fs.existsSync(filePath);
}

function readText(filePath) {
  if (!fileExists(filePath)) return "";
  return fs.readFileSync(filePath, "utf8");
}

function listMarkdownFiles(dirPath) {
  if (!fileExists(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => path.join(dirPath, entry.name));
}

function collectTextFromDirs(rootDir, relativeDirs) {
  const ignoredDirs = new Set(["node_modules", ".next", "output", "data"]);
  const extensions = new Set([".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"]);
  const chunks = [];

  function walk(dirPath) {
    if (!fileExists(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!ignoredDirs.has(entry.name)) {
          walk(path.join(dirPath, entry.name));
        }
        continue;
      }
      if (entry.isFile() && extensions.has(path.extname(entry.name))) {
        chunks.push(readText(path.join(dirPath, entry.name)));
      }
    }
  }

  for (const relativeDir of relativeDirs) {
    walk(path.join(rootDir, relativeDir));
  }

  return chunks.join("\n");
}

function hasAnyFile(rootDir, relativePaths) {
  return relativePaths.some((relativePath) => fileExists(path.join(rootDir, relativePath)));
}

function evaluateVerdict(blockers, risks) {
  if (blockers.length > 0) return "不通过/阻断";
  if (risks.length > 0) return "有条件通过";
  return "通过";
}

function makeItem({ id, title, evidence, impact, fix }) {
  return { id, title, evidence, impact, fix };
}

function collectRepoFacts(rootDir) {
  const packageJsonPath = path.join(rootDir, "package.json");
  const packageJson = JSON.parse(readText(packageJsonPath) || "{}");
  const appAndSrcText = collectTextFromDirs(rootDir, ["app", "src"]);
  const storageText = collectTextFromDirs(rootDir, ["src/lib/storage"]);
  const learningModel = readText(path.join(rootDir, "src", "lib", "learning-model.mjs"));
  const dingtalkReadme = readText(path.join(rootDir, "tools", "dingtalk-doc-fetcher", "README.md"));
  const obsidianDocs = listMarkdownFiles(path.join(rootDir, "obsidian-export", "钉钉文档导入"));
  const dockerfile = readText(path.join(rootDir, "Dockerfile"));
  const composeFile = readText(path.join(rootDir, "docker-compose.yml"));
  const envExample = readText(path.join(rootDir, ".env.example"));
  const deployRunbook = readText(path.join(rootDir, "docs", "部署与回滚验收指南.md"));
  const healthRoute = readText(path.join(rootDir, "app", "api", "health", "route.js"));
  const deploymentSmokeScript = readText(path.join(rootDir, "scripts", "deployment-smoke.cjs"));
  const localFirstVersionScript = readText(path.join(rootDir, "scripts", "local-first-version-check.cjs"));
  const previewRunbook = readText(path.join(rootDir, "docs", "实时预览入口.md"));

  return {
    appAndSrcText,
    composeFile,
    deployRunbook,
    dingtalkReadme,
    dockerfile,
    envExample,
    hasApiRoutes: fileExists(path.join(rootDir, "app", "api")),
    hasDatabaseArtifact: hasAnyFile(rootDir, [
      "prisma/schema.prisma",
      "drizzle.config.js",
      "drizzle.config.ts",
      "db/schema.sql",
      "src/db.js",
      "src/db.ts",
      "src/lib/db.js",
      "src/lib/db.ts",
    ]),
    hasProductionDatabaseAdapter: storageText.includes("createSqliteLearningStore"),
    hasDockerfile: fileExists(path.join(rootDir, "Dockerfile")),
    hasDockerCompose: fileExists(path.join(rootDir, "docker-compose.yml")),
    hasEnvExample: fileExists(path.join(rootDir, ".env.example")),
    hasDeploymentRunbook: fileExists(path.join(rootDir, "docs", "部署与回滚验收指南.md")),
    hasHealthRoute: fileExists(path.join(rootDir, "app", "api", "health", "route.js")),
    hasDeploymentSmokeScript: fileExists(path.join(rootDir, "scripts", "deployment-smoke.cjs")),
    hasLocalFirstVersionScript: fileExists(path.join(rootDir, "scripts", "local-first-version-check.cjs")),
    hasDingtalkFetcher: fileExists(path.join(rootDir, "tools", "dingtalk-doc-fetcher", "cli.js")),
    hasObsidianSync: fileExists(
      path.join(rootDir, "tools", "dingtalk-doc-fetcher", "lib", "obsidian-sync.js")
    ),
    hasProjectSummary: fileExists(path.join(rootDir, "docs", "内部学习通关系统项目讨论总结.md")),
    hasUiVerifyScript: fileExists(path.join(rootDir, "scripts", "verify-ui.cjs")),
    learningModel,
    obsidianDocs,
    packageJson,
    usesDurableSqliteVolume:
      composeFile.includes("learning_sqlite_data") &&
      composeFile.includes("/var/lib/employee-learning") &&
      composeFile.includes("LEARNING_DATABASE_URL=sqlite:///var/lib/employee-learning/learning.sqlite"),
    usesHealthEndpointInCompose: composeFile.includes("/api/health"),
    healthRouteChecksStorage:
      healthRoute.includes("runHealthCheck") &&
      healthRoute.includes("no-store"),
    deploymentSmokeChecksCoreApis:
      deploymentSmokeScript.includes("/api/health") &&
      deploymentSmokeScript.includes("/api/learn/home") &&
      deploymentSmokeScript.includes("/api/admin/dashboard"),
    localFirstVersionChecksFixedEntrypoints:
      localFirstVersionScript.includes("http://127.0.0.1:3000") &&
      localFirstVersionScript.includes("/learn") &&
      localFirstVersionScript.includes("/admin") &&
      localFirstVersionScript.includes("/api/health") &&
      localFirstVersionScript.includes("/api/learn/home") &&
      localFirstVersionScript.includes("/api/admin/dashboard"),
    documentsLocalFirstVersionCheck:
      previewRunbook.includes("scripts/local-first-version-check.cjs") &&
      previewRunbook.includes("http://127.0.0.1:3000/learn") &&
      previewRunbook.includes("http://127.0.0.1:3000/admin") &&
      previewRunbook.includes("/api/health") &&
      previewRunbook.includes("/api/learn/home") &&
      previewRunbook.includes("/api/admin/dashboard"),
    documentsBackupRestore:
      /backup/i.test(deployRunbook) &&
      /restore/i.test(deployRunbook) &&
      /VACUUM INTO/i.test(deployRunbook),
    documentsHttpsAndRollback:
      /nginx/i.test(deployRunbook) &&
      /https/i.test(deployRunbook) &&
      /rollback/i.test(deployRunbook),
    documentsHealthSmoke:
      deployRunbook.includes("/api/health") &&
      deployRunbook.includes("deployment-smoke.cjs") &&
      deployRunbook.includes("DEPLOYMENT_BASE_URL"),
    usesSessionStorage: appAndSrcText.includes("sessionStorage"),
  };
}

function buildBlockers(rootDir, facts) {
  const blockers = [];

  if (!facts.hasApiRoutes || !facts.hasDatabaseArtifact || facts.usesSessionStorage) {
    blockers.push(
      makeItem({
        id: "backend-persistence-missing",
        title: "后端持久化闭环缺失",
        evidence: [
          facts.hasApiRoutes ? "已发现 app/api" : "未发现 app/api 路由目录",
          facts.hasDatabaseArtifact ? "已发现数据库/ORM 入口" : "未发现 Prisma/Drizzle/数据库 schema",
          facts.usesSessionStorage
            ? "新人端仍使用 sessionStorage 保存测验结果"
            : "新人端未发现 sessionStorage 提交路径",
        ],
        impact: "测验提交、通关状态、尝试次数和管理端统计不能证明来自同一持久化数据源。",
        fix: "先落地服务端提交接口、数据库模型、服务端评分和管理端真实查询，再做上线验收。",
      })
    );
  }

  const hasSourceDocs = facts.obsidianDocs.length > 0;
  const usesPlaceholderLinks = facts.learningModel.includes("example.dingtalk.com");
  const mentionsBrandInModel = facts.learningModel.includes("醉清风");
  if (hasSourceDocs && (usesPlaceholderLinks || !mentionsBrandInModel)) {
    blockers.push(
      makeItem({
        id: "content-traceability-missing",
        title: "学习内容未完成真实资料追溯",
        evidence: [
          `本地钉钉导入资料 ${facts.obsidianDocs.length} 份`,
          usesPlaceholderLinks ? "学习模型仍包含 example.dingtalk.com 占位来源链接" : "来源链接未见占位域名",
          mentionsBrandInModel ? "学习模型已出现醉清风品牌内容" : "学习模型未出现醉清风品牌主线",
        ],
        impact: "题目、答案和解释无法作为企业文化验收材料，容易变成泛化入职培训 demo。",
        fix: "用 obsidian-export/钉钉文档导入 的资料重建关卡、题目、解释和 sourceUrl。",
      })
    );
  }

  const hasDingtalkIdentityCode = /DINGTALK_|authCode|corpId|dd\./.test(facts.appAndSrcText);
  if (!hasDingtalkIdentityCode) {
    blockers.push(
      makeItem({
        id: "dingtalk-identity-missing",
        title: "钉钉免登与真实身份链路缺失",
        evidence: ["app/src 前台代码未发现 DINGTALK_、authCode、corpId 或 dd. 免登调用"],
        impact: "本地模拟用户可以用于开发，但不能替代手机钉钉工作台真实入口验收。",
        fix: "增加钉钉 H5 免登适配层、服务端 session/upsert 用户，并保留本地模拟模式。",
      })
    );
  }

  if (!facts.hasProjectSummary) {
    blockers.push(
      makeItem({
        id: "project-baseline-missing",
        title: "项目验收基线文档缺失",
        evidence: ["未发现 docs/内部学习通关系统项目讨论总结.md"],
        impact: "验收无法对齐第一周范围、上线标准和暂不做事项。",
        fix: "恢复或重建项目讨论总结，并以它作为验收基线。",
      })
    );
  }

  if (facts.hasDatabaseArtifact && !facts.hasProductionDatabaseAdapter) {
    blockers.push(
      makeItem({
        id: "production-db-adapter-missing",
        title: "生产数据库适配器缺失",
        evidence: ["未发现可运行的生产数据库 storage adapter"],
        impact: "生产环境下测验提交、进度、解锁状态和管理端统计无法证明服务重启后仍可信持久化。",
        fix: "实现真实数据库 adapter，并用 LEARNING_DATABASE_URL/DATABASE_URL 完成读写验证。",
      })
    );
  }

  if (
    !facts.hasDockerfile ||
    !facts.hasDockerCompose ||
    !facts.hasEnvExample ||
    !facts.hasDeploymentRunbook ||
    !facts.usesDurableSqliteVolume ||
    !facts.documentsBackupRestore ||
    !facts.documentsHttpsAndRollback
  ) {
    blockers.push(
      makeItem({
        id: "deployment-evidence-missing",
        title: "部署与回滚证据链缺失",
        evidence: [
          facts.hasDockerfile ? "已发现 Dockerfile" : "未发现 Dockerfile",
          facts.hasDockerCompose ? "已发现 docker-compose.yml" : "未发现 docker-compose.yml",
          facts.hasEnvExample ? "已发现 .env.example" : "未发现 .env.example",
          facts.hasDeploymentRunbook ? "已发现部署与回滚验收指南" : "未发现部署与回滚验收指南",
          facts.usesDurableSqliteVolume
            ? "Compose 已将 SQLite 路径挂载到持久化 volume"
            : "Compose 未证明 SQLite 使用持久化 volume",
          facts.documentsBackupRestore
            ? "部署文档包含备份与恢复步骤"
            : "部署文档缺少备份或恢复步骤",
          facts.documentsHttpsAndRollback
            ? "部署文档包含 HTTPS/Nginx 与 rollback 步骤"
            : "部署文档缺少 HTTPS/Nginx 或 rollback 步骤",
        ],
        impact: "服务器重建、容器重建、证书接入或发布失败时，无法证明数据不丢、服务可恢复。",
        fix: "补齐 Docker/Compose/env/runbook，并验证 SQLite volume、备份恢复、健康检查和回滚路径。",
      })
    );
  }

  if (
    !facts.hasHealthRoute ||
    !facts.hasDeploymentSmokeScript ||
    !facts.usesHealthEndpointInCompose ||
    !facts.healthRouteChecksStorage ||
    !facts.deploymentSmokeChecksCoreApis ||
    !facts.documentsHealthSmoke
  ) {
    blockers.push(
      makeItem({
        id: "deployment-healthcheck-missing",
        title: "生产健康检查与部署烟测缺失",
        evidence: [
          facts.hasHealthRoute ? "已发现 /api/health 路由" : "未发现 /api/health 路由",
          facts.healthRouteChecksStorage
            ? "健康检查路由调用服务端健康检查并禁用缓存"
            : "健康检查路由未证明会检查 storage 或禁用缓存",
          facts.hasDeploymentSmokeScript
            ? "已发现 scripts/deployment-smoke.cjs"
            : "未发现 scripts/deployment-smoke.cjs",
          facts.deploymentSmokeChecksCoreApis
            ? "部署烟测覆盖 health、learn home、admin dashboard"
            : "部署烟测未覆盖关键 API",
          facts.usesHealthEndpointInCompose
            ? "Compose healthcheck 指向 /api/health"
            : "Compose healthcheck 未指向 /api/health",
          facts.documentsHealthSmoke
            ? "部署文档包含健康检查与烟测命令"
            : "部署文档缺少健康检查或烟测命令",
        ],
        impact: "部署后只能看到容器进程，不能判断应用、数据库、关键 API 与环境变量是否真实可用。",
        fix: "补齐 /api/health、deployment-smoke.cjs、Compose healthcheck 和部署后烟测说明。",
      })
    );
  }

  if (
    !facts.hasLocalFirstVersionScript ||
    !facts.localFirstVersionChecksFixedEntrypoints ||
    !facts.documentsLocalFirstVersionCheck
  ) {
    blockers.push(
      makeItem({
        id: "local-first-version-check-missing",
        title: "第一版本地交付检查入口缺失",
        evidence: [
          facts.hasLocalFirstVersionScript
            ? "已发现 scripts/local-first-version-check.cjs"
            : "未发现 scripts/local-first-version-check.cjs",
          facts.localFirstVersionChecksFixedEntrypoints
            ? "本地交付检查固定覆盖 3000 预览入口和关键 API"
            : "本地交付检查未证明覆盖固定 3000 入口、健康检查和关键 API",
          facts.documentsLocalFirstVersionCheck
            ? "实时预览文档包含本地第一版验收命令"
            : "实时预览文档缺少本地第一版验收命令或检查点说明",
        ],
        impact: "总控和用户无法用同一个固定入口快速复验第一版本地交付状态。",
        fix: "补齐 scripts/local-first-version-check.cjs，并在 docs/实时预览入口.md 说明固定 3000 验收命令。",
      })
    );
  }

  return blockers;
}

function buildRisks(facts) {
  const risks = [];
  const scripts = facts.packageJson.scripts || {};

  if (scripts.test === "node --test" || scripts.build === "next build") {
    risks.push(
      makeItem({
        id: "node-path-reproducibility",
        title: "Node 运行环境依赖全局 PATH",
        evidence: [
          `test 脚本: ${scripts.test || "未配置"}`,
          `build 脚本: ${scripts.build || "未配置"}`,
        ],
        impact: "当前 Codex shell 中普通 pnpm test/build 可能因找不到全局 node 失败。",
        fix: "固定 Node 版本和运行方式，或补充 Codex bundled Node 的验证命令说明。",
      })
    );
  }

  if (facts.hasDingtalkFetcher && !/auth:probe/.test(facts.dingtalkReadme)) {
    risks.push(
      makeItem({
        id: "dingtalk-cli-readme-lag",
        title: "钉钉 CLI README 与新命令可能不同步",
        evidence: ["README 未发现 auth:probe 命令说明"],
        impact: "其他线程实现 CLI 后，使用者可能仍按旧单入口方式操作。",
        fix: "在钉钉文档获取线程收尾时同步 README 和验收命令。",
      })
    );
  }

  if (!facts.hasUiVerifyScript) {
    risks.push(
      makeItem({
        id: "ui-smoke-script-missing",
        title: "UI 冒烟脚本缺失",
        evidence: ["未发现 scripts/verify-ui.cjs"],
        impact: "移动端学习链路和管理端详情抽屉缺少可重复验收入口。",
        fix: "补充 Playwright UI 冒烟脚本并纳入验收命令。",
      })
    );
  }

  if (facts.hasDingtalkFetcher && !facts.hasObsidianSync) {
    risks.push(
      makeItem({
        id: "obsidian-sync-missing",
        title: "Obsidian 同步能力缺失",
        evidence: ["未发现 tools/dingtalk-doc-fetcher/lib/obsidian-sync.js"],
        impact: "资料建设链路不能稳定沉淀到本地知识库。",
        fix: "实现并测试 Obsidian 同步模块。",
      })
    );
  }

  return risks;
}

function runAcceptanceAudit({
  rootDir = process.cwd(),
  now = new Date(),
  verifiedCommands = [],
} = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const facts = collectRepoFacts(resolvedRoot);
  const blockers = buildBlockers(resolvedRoot, facts);
  const risks = buildRisks(facts);
  const verdict = evaluateVerdict(blockers, risks);

  return {
    generatedAt: now.toISOString(),
    mode: "阻断式验收",
    rootDir: resolvedRoot,
    verdict,
    currentStatus: [
      facts.hasProjectSummary ? "项目目标基线文档存在" : "项目目标基线文档缺失",
      facts.hasDingtalkFetcher ? "钉钉资料抓取工具存在" : "钉钉资料抓取工具缺失",
      facts.hasUiVerifyScript ? "UI 冒烟脚本存在" : "UI 冒烟脚本缺失",
      facts.hasApiRoutes ? "已发现后端 API 路由" : "未发现后端 API 路由",
      facts.hasDatabaseArtifact ? "已发现数据库/ORM 入口" : "未发现数据库/ORM 入口",
      facts.hasDockerfile && facts.hasDockerCompose ? "部署容器资产存在" : "部署容器资产缺失",
      facts.usesDurableSqliteVolume ? "SQLite 生产路径使用持久化 volume" : "SQLite 生产路径持久化证据缺失",
      facts.documentsBackupRestore ? "部署文档包含备份恢复步骤" : "部署文档缺少备份恢复步骤",
      facts.hasHealthRoute && facts.hasDeploymentSmokeScript ? "生产健康检查与部署 smoke 脚本存在" : "生产健康检查或部署 smoke 脚本缺失",
      facts.hasLocalFirstVersionScript ? "第一版本地交付检查脚本存在" : "第一版本地交付检查脚本缺失",
      `本地钉钉导入资料 ${facts.obsidianDocs.length} 份`,
    ],
    blockers,
    risks,
    verifiedCommands,
    nextFocus: [
      "先验收后端持久化闭环：API、数据库、服务端评分、进度记录、管理端真实统计。",
      "再验收内容追溯：关卡、题目、答案、解释必须来自醉清风资料并保留来源链接。",
      "最后验收钉钉真实入口：手机工作台、免登、真实用户身份、HTTPS 和服务重启数据不丢失。",
    ],
  };
}

function formatItem(item) {
  const evidence = item.evidence.map((line) => `  - 证据：${line}`).join("\n");
  return [
    `- **${item.title}** (${item.id})`,
    evidence,
    `  - 影响：${item.impact}`,
    `  - 修复顺序：${item.fix}`,
  ].join("\n");
}

function formatAcceptanceReport(audit) {
  const lines = [
    "# 产品验收监管报告",
    "",
    `生成时间：${audit.generatedAt}`,
    `验收模式：${audit.mode}`,
    `验收结论：${audit.verdict}`,
    `工作区：${audit.rootDir}`,
    "",
  ];

  for (const section of REPORT_SECTIONS) {
    lines.push(`## ${section}`, "");
    if (section === "当前状态") {
      lines.push(...audit.currentStatus.map((item) => `- ${item}`), "");
    }
    if (section === "阻断问题") {
      lines.push(
        audit.blockers.length > 0 ? audit.blockers.map(formatItem).join("\n") : "- 无阻断问题。",
        ""
      );
    }
    if (section === "非阻断风险") {
      lines.push(
        audit.risks.length > 0 ? audit.risks.map(formatItem).join("\n") : "- 无非阻断风险。",
        ""
      );
    }
    if (section === "已验证命令") {
      if (audit.verifiedCommands.length === 0) {
        lines.push("- 本次审计未附加命令执行结果。", "");
      } else {
        lines.push(
          ...audit.verifiedCommands.map(
            (item) => `- ${item.command}: ${item.status} (${item.summary})`
          ),
          ""
        );
      }
    }
    if (section === "下一轮验收重点") {
      lines.push(...audit.nextFocus.map((item) => `- ${item}`), "");
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}

function parseVerifiedCommands(argv) {
  return argv
    .filter((arg) => arg.startsWith("--verified-command="))
    .map((arg) => {
      const value = arg.slice("--verified-command=".length);
      const [command, status = "unknown", summary = ""] = value.split("|");
      return { command, status, summary };
    });
}

function main(argv = process.argv.slice(2)) {
  const audit = runAcceptanceAudit({
    verifiedCommands: parseVerifiedCommands(argv),
  });

  if (argv.includes("--json")) {
    console.log(JSON.stringify(audit, null, 2));
  } else {
    console.log(formatAcceptanceReport(audit));
  }

  if (audit.blockers.length > 0) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  formatAcceptanceReport,
  runAcceptanceAudit,
};
