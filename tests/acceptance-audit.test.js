const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");

const {
  formatAcceptanceReport,
  runAcceptanceAudit,
} = require("../scripts/acceptance-audit.cjs");

const rootDir = path.resolve(__dirname, "..");

test("acceptance audit applies blocking acceptance gates to the current repo", () => {
  const audit = runAcceptanceAudit({
    rootDir,
    now: new Date("2026-06-30T10:00:00.000Z"),
  });

  assert.equal(audit.mode, "阻断式验收");
  assert.equal(audit.verdict, "有条件通过");
  assert.equal(
    audit.blockers.some((item) => item.id === "backend-persistence-missing"),
    false
  );
  assert.equal(
    audit.blockers.some((item) => item.id === "content-traceability-missing"),
    false
  );
  assert.equal(
    audit.blockers.some((item) => item.id === "dingtalk-identity-missing"),
    false
  );
  assert.equal(
    audit.risks.some((item) => item.id === "node-path-reproducibility"),
    true
  );
  assert.equal(
    audit.risks.some((item) => item.id === "production-db-adapter-missing"),
    false
  );
  assert.equal(
    audit.blockers.some((item) => item.id === "production-db-adapter-missing"),
    false
  );
  assert.equal(
    audit.blockers.some((item) => item.id === "deployment-healthcheck-missing"),
    false
  );
  assert.equal(
    audit.blockers.some((item) => item.id === "local-first-version-check-missing"),
    false
  );
  assert.equal(
    audit.currentStatus.some((item) => item.includes("健康检查") || item.includes("health")),
    true
  );
  assert.equal(
    audit.currentStatus.some((item) => item.includes("本地交付") || item.includes("local")),
    true
  );
});

test("acceptance report keeps the agreed report sections and command evidence", () => {
  const audit = runAcceptanceAudit({
    rootDir,
    now: new Date("2026-06-30T10:00:00.000Z"),
    verifiedCommands: [
      {
        command: "node --test",
        status: "passed",
        summary: "25 tests, 0 failures",
      },
    ],
  });

  const report = formatAcceptanceReport(audit);

  assert.match(report, /## 当前状态/);
  assert.match(report, /## 阻断问题/);
  assert.match(report, /## 非阻断风险/);
  assert.match(report, /## 已验证命令/);
  assert.match(report, /## 下一轮验收重点/);
  assert.match(report, /node --test/);
  assert.match(report, /25 tests, 0 failures/);
});
