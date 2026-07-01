const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const rootDir = path.resolve(__dirname, "..");

const formalRouteFiles = [
  "app/api/formal/learn/home/route.js",
  "app/api/formal/checkpoints/[id]/quiz/route.js",
  "app/api/formal/checkpoints/[id]/attempts/route.js",
  "app/api/formal/attempts/[id]/route.js",
  "app/api/formal/admin/manual-reviews/route.js",
  "app/api/formal/admin/manual-reviews/[reviewId]/route.js",
];

test("formal API route files exist for learner and admin contracts", () => {
  for (const relativePath of formalRouteFiles) {
    assert.equal(fs.existsSync(path.join(rootDir, relativePath)), true, `${relativePath} should exist`);
  }
});

test("formal API route handlers delegate to the formal learning service", () => {
  for (const relativePath of formalRouteFiles) {
    const source = fs.readFileSync(path.join(rootDir, relativePath), "utf8");
    assert.match(source, /getServerFormalLearningService/);
  }
});

test("formal public quiz payload hides answer-side fields before submission", async () => {
  const { loadFormalSeed, publicFormalCheckpoint } = await import("../src/lib/formal-learning-engine.mjs");
  const seed = loadFormalSeed();
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.examRequired);
  const checkpoint = publicFormalCheckpoint(seed, firstExam.id);

  for (const question of checkpoint.questions) {
    for (const field of ["answer", "explanation", "source", "review"]) {
      assert.equal(field in question, false, `${field} should not be exposed on ${question.id}`);
    }
  }
});
