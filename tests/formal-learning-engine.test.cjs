const assert = require("node:assert/strict");
const test = require("node:test");

const {
  buildIntentionallyFailedAnswers,
  buildPerfectObjectiveAnswers,
  gradeAttempt,
  loadFormalSeed,
  normalizeText,
  publicCheckpoint,
  publicLearningMap
} = require("../scripts/formal-learning-engine.cjs");

test("formal seed exposes public map without leaking answers", () => {
  const seed = loadFormalSeed();
  const map = publicLearningMap(seed);
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.examRequired);
  const checkpoint = publicCheckpoint(seed, firstExam.id);

  assert.equal(map.stages.length, 6);
  assert.equal(checkpoint.questions.length, firstExam.questionCount);
  for (const field of ["answer", "explanation", "source", "review"]) {
    assert.equal(field in checkpoint.questions[0], false, `${field} should not be exposed before submission`);
  }
});

test("formal engine scores fill blank, single choice, and multiple choice on the server", () => {
  const seed = loadFormalSeed();
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.id === "lianqi-company-profile");
  const result = gradeAttempt(seed, firstExam.id, buildPerfectObjectiveAnswers(firstExam));

  assert.equal(result.score, 100);
  assert.equal(result.objectivePassed, true);
  assert.equal(result.passed, true);
  assert.equal(result.assessmentStatus, "passed");
  assert.equal(result.requiresManualReview, false);
  assert.equal(result.incorrectAnswers.length, 0);
});

test("formal engine sends subjective questions to manual review after objective pass", () => {
  const seed = loadFormalSeed();
  const manualCheckpoint = seed.checkpoints.find((checkpoint) => checkpoint.manualQuestionCount > 0);
  const result = gradeAttempt(seed, manualCheckpoint.id, buildPerfectObjectiveAnswers(manualCheckpoint));

  assert.equal(result.objectivePassed, true);
  assert.equal(result.passed, false);
  assert.equal(result.requiresManualReview, true);
  assert.equal(result.assessmentStatus, "manual_review_pending");
  assert.equal(result.progressStatus, "homework_pending");
  assert.equal(result.manualReviewItems.length, manualCheckpoint.manualQuestionCount);
});

test("formal engine fails wrong objective answers and blocks progress", () => {
  const seed = loadFormalSeed();
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.id === "lianqi-company-profile");
  const result = gradeAttempt(seed, firstExam.id, buildIntentionallyFailedAnswers(firstExam));

  assert.equal(result.objectivePassed, false);
  assert.equal(result.passed, false);
  assert.equal(result.assessmentStatus, "not_passed");
  assert.equal(result.progressStatus, "failed");
  assert.equal(result.needsMentorCoaching, true);
  assert.equal(result.incorrectAnswers.length > 0, true);
});

test("formal engine rejects incomplete submissions before scoring", () => {
  const seed = loadFormalSeed();
  const firstExam = seed.checkpoints.find((checkpoint) => checkpoint.id === "lianqi-company-profile");

  assert.throws(
    () => gradeAttempt(seed, firstExam.id, {}),
    /All questions must be answered/
  );
});

test("fill blank normalization handles full-width and whitespace variants", () => {
  assert.equal(normalizeText(" １６ 年 "), normalizeText("16年"));
});
