const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const rootDir = path.resolve(__dirname, "..");

const requiredRouteFiles = [
  "app/api/health/route.js",
  "app/api/learn/home/route.js",
  "app/api/checkpoints/[id]/route.js",
  "app/api/checkpoints/[id]/quiz/route.js",
  "app/api/checkpoints/[id]/attempts/route.js",
  "app/api/attempts/[id]/route.js",
  "app/api/admin/dashboard/route.js",
];

test("backend API route files exist for the learning and admin contract", () => {
  for (const relativePath of requiredRouteFiles) {
    assert.equal(
      fs.existsSync(path.join(rootDir, relativePath)),
      true,
      `${relativePath} should exist`
    );
  }
});

test("backend schema exists for production persistence contract", () => {
  const schema = fs.readFileSync(path.join(rootDir, "db/schema.sql"), "utf8");

  for (const tableName of [
    "users",
    "learning_maps",
    "checkpoints",
    "materials",
    "questions",
    "question_options",
    "checkpoint_progress",
    "quiz_attempts",
    "answer_records",
    "document_sources",
  ]) {
    assert.match(schema, new RegExp(`create table ${tableName}`, "i"));
  }
});

test("formal learning flow no longer stores attempts in browser sessionStorage", () => {
  const filesToCheck = [
    "src/components/QuizClient.jsx",
    "src/components/ResultClient.jsx",
    "app/learn/results/[attemptId]/page.jsx",
  ];
  const combined = filesToCheck
    .map((relativePath) => fs.readFileSync(path.join(rootDir, relativePath), "utf8"))
    .join("\n");

  assert.equal(combined.includes("sessionStorage"), false);
  assert.equal(combined.includes("local-latest"), false);
});

test("checkpoint route handlers delegate to the dynamic server learning service", () => {
  const routesToCheck = [
    "app/api/learn/home/route.js",
    "app/api/checkpoints/[id]/route.js",
    "app/api/checkpoints/[id]/quiz/route.js",
    "app/api/checkpoints/[id]/attempts/route.js",
    "app/api/attempts/[id]/route.js",
    "app/api/admin/dashboard/route.js",
  ];

  for (const relativePath of routesToCheck) {
    const source = fs.readFileSync(path.join(rootDir, relativePath), "utf8");
    assert.match(source, /getServerLearningService/);
    assert.doesNotMatch(source, /slice\s*\(\s*0\s*,\s*6\s*\)/);
  }
});

test("checkpoint pages generate paths from the shared seven-checkpoint model", () => {
  const pagesToCheck = [
    "app/learn/checkpoints/[id]/page.jsx",
    "app/learn/checkpoints/[id]/quiz/page.jsx",
  ];

  for (const relativePath of pagesToCheck) {
    const source = fs.readFileSync(path.join(rootDir, relativePath), "utf8");
    assert.match(source, /learningMap\.checkpoints\.map/);
    assert.doesNotMatch(source, /slice\s*\(\s*0\s*,\s*6\s*\)/);
  }
});
