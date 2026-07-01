const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const test = require("node:test");

const { importFormalSeedToSqlite, sqliteUrlFor } = require("../scripts/import-formal-seed-to-sqlite.cjs");

test("formal seed importer writes stages, checkpoints, questions, and source metadata into SQLite", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "formal-seed-import-"));
  const databasePath = path.join(tempDir, "learning.sqlite");

  const summary = importFormalSeedToSqlite({
    databaseUrl: sqliteUrlFor(databasePath),
    seedPath: path.join("data", "learning-content", "backend-formal-seed.json"),
  });

  assert.deepEqual(summary, {
    mapId: "zuiqingfeng-learning-pass-2026",
    stageCount: 6,
    checkpointCount: 21,
    examCheckpointCount: 19,
    questionCount: 455,
  });

  const db = new DatabaseSync(databasePath);
  db.exec("pragma foreign_keys = on");
  try {
    const questionTypes = Object.fromEntries(
      db.prepare("select question_type, count(*) as count from questions group by question_type").all().map((row) => [
        row.question_type,
        row.count,
      ]),
    );
    assert.deepEqual(questionTypes, {
      fill_blank: 176,
      multiple_choice: 84,
      single_choice: 176,
      subjective: 19,
    });

    const firstQuestion = db
      .prepare("select question_type, score, answer_mode, source_json, review_json, answer_json from questions where id = ?")
      .get("lianqi-company-profile-q001");
    assert.equal(firstQuestion.question_type, "fill_blank");
    assert.equal(firstQuestion.score, 4);
    assert.equal(firstQuestion.answer_mode, "exact_text");
    assert.match(firstQuestion.answer_json, /上海醉清风健康科技股份有限公司/);
    assert.match(firstQuestion.source_json, /dingtalk_fetched/);
    assert.match(firstQuestion.review_json, /business_approved/);

    const firstCheckpoint = db.prepare("select stage_id, exam_required, submission_required, publish_status from checkpoints where id = ?").get(
      "lianqi-company-profile",
    );
    assert.equal(firstCheckpoint.stage_id, "stage-lianqi");
    assert.equal(firstCheckpoint.exam_required, 1);
    assert.equal(firstCheckpoint.submission_required, 0);
    assert.equal(firstCheckpoint.publish_status, "formal_exam_ready");
  } finally {
    db.close();
  }

  const { buildPerfectFormalAnswers, getFormalCheckpoint, gradeFormalAttempt } = await import("../src/lib/formal-learning-engine.mjs");
  const { loadFormalSeedForEnvironment, loadFormalSeedFromSqlite } = await import("../src/lib/formal-seed-source.mjs");

  const seedFromSqlite = loadFormalSeedFromSqlite({ databaseUrl: sqliteUrlFor(databasePath) });
  assert.equal(seedFromSqlite.summary.examCheckpointCount, 19);
  assert.equal(seedFromSqlite.summary.questionCount, 455);
  assert.equal(seedFromSqlite.map.stages.length, 6);

  const firstExam = getFormalCheckpoint(seedFromSqlite, "lianqi-company-profile");
  const result = gradeFormalAttempt(seedFromSqlite, firstExam.id, buildPerfectFormalAnswers(firstExam));
  assert.equal(result.score, 100);
  assert.equal(result.assessmentStatus, "passed");

  const seedFromEnvironment = loadFormalSeedForEnvironment({
    env: {
      FORMAL_LEARNING_CONTENT_SOURCE: "sqlite",
      FORMAL_LEARNING_DATABASE_URL: sqliteUrlFor(databasePath),
    },
  });
  assert.equal(seedFromEnvironment.checkpoints.length, 21);
});
