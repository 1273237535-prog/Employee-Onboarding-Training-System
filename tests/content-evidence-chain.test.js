const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const rootDir = path.resolve(__dirname, "..");
const evidencePath = path.join(rootDir, "docs", "7关资料证据链.md");

function readEvidenceChain() {
  return fs.readFileSync(evidencePath, "utf8");
}

test("content evidence chain covers all 7 accepted checkpoint aliases", () => {
  const doc = readEvidenceChain();
  const requiredIds = [
    "brand-origin",
    "why-we-exist",
    "how-we-work",
    "do-not-do-list",
    "serve-users",
    "learn-collaborate",
    "scenario-final-gate",
  ];

  for (const id of requiredIds) {
    assert.match(doc, new RegExp(`\\\`${id}\\\``), `${id} missing from evidence chain`);
  }
});

test("content evidence chain keeps learning collaboration and final gate blocked", () => {
  const doc = readEvidenceChain();

  assert.match(doc, /`learn-collaborate`[\s\S]*正式学习生态手册 \/ 学习地图钉钉原文/);
  assert.match(doc, /`learn-collaborate`[\s\S]*不能写成 fully signed/);
  assert.match(doc, /`scenario-final-gate`[\s\S]*依赖学习协同关卡/);
  assert.match(doc, /`scenario-final-gate`[\s\S]*不能独立通过/);
});

test("content evidence chain distinguishes DingTalk live, manual import, and Obsidian sync", () => {
  const doc = readEvidenceChain();

  assert.match(doc, /DingTalk live[\s\S]*`blocked`/);
  assert.match(doc, /DingTalk manual import[\s\S]*不证明 OpenAPI 正文下载通过/);
  assert.match(doc, /Obsidian sync[\s\S]*不是钉钉 live 权限证据/);
  assert.match(doc, /不能把 workspace 列表成功当成全文下载成功/);
});

test("content evidence chain avoids storing raw full-text artifacts", () => {
  const doc = readEvidenceChain();

  assert.match(doc, /不复制原始 PDF、LOGO 或知识库全文/);
  assert.match(doc, /只记录第一版 7 关学习内容的资料来源、审核状态和待补证据/);
});
