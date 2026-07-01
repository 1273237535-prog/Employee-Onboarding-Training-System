const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

async function loadFormal() {
  return import("../src/lib/formal-learning-engine.mjs");
}

async function loadService() {
  return import("../src/lib/formal-learning-service.mjs");
}

async function loadStore() {
  return import("../src/lib/formal-attempt-store.mjs");
}

function sqliteUrlFor(filePath) {
  return `sqlite:///${filePath.replace(/\\/g, "/")}`;
}

async function passPrerequisites({ service, seed, checkpointId, buildPerfectFormalAnswers }) {
  const targetIndex = seed.checkpoints.findIndex((checkpoint) => checkpoint.id === checkpointId);
  for (const checkpoint of seed.checkpoints.slice(0, targetIndex).filter((item) => item.examRequired)) {
    await service.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));
  }
}

test("formal public checkpoint hides answers", async () => {
  const { loadFormalSeed, publicFormalCheckpoint } = await loadFormal();
  const seed = loadFormalSeed();
  const checkpoint = publicFormalCheckpoint(seed, "lianqi-company-profile");

  assert.equal(checkpoint.questions.length, 15);
  for (const field of ["answer", "explanation", "source", "review"]) {
    assert.equal(field in checkpoint.questions[0], false, `${field} should not be exposed before submission`);
  }
});

test("formal service exposes staged map and initial progress", async () => {
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const service = createFormalLearningService({
    store: createMemoryFormalAttemptStore(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  const home = await service.getHome();

  assert.equal(home.map.stages.length, 6);
  assert.equal(home.progress.totalCount, 19);
  assert.equal(home.nextCheckpoint.id, "lianqi-company-profile");
  assert.equal(home.nextCheckpoint.progress.status, "in_progress");
});

test("formal service records progress and unlocks the next checkpoint after pass", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const firstCheckpoint = getFormalCheckpoint(seed, "lianqi-company-profile");
  const service = createFormalLearningService({
    seed,
    store: createMemoryFormalAttemptStore(),
    idFactory: () => "formal-progress-pass",
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await service.submitAttempt(firstCheckpoint.id, buildPerfectFormalAnswers(firstCheckpoint));
  const home = await service.getHome();
  const firstProgress = home.progress.checkpoints.find((item) => item.checkpointId === "lianqi-company-profile");
  const secondProgress = home.progress.checkpoints.find((item) => item.checkpointId === "lianqi-brand-overview");

  assert.equal(home.progress.completedCount, 1);
  assert.equal(firstProgress.status, "passed");
  assert.equal(firstProgress.attempts, 1);
  assert.equal(secondProgress.status, "in_progress");
  assert.equal(home.nextCheckpoint.id, "lianqi-brand-overview");
});

test("formal service blocks locked checkpoint submissions until prerequisites pass", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const secondCheckpoint = getFormalCheckpoint(seed, "lianqi-brand-overview");
  const service = createFormalLearningService({
    seed,
    store: createMemoryFormalAttemptStore(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await assert.rejects(
    () => service.submitAttempt(secondCheckpoint.id, buildPerfectFormalAnswers(secondCheckpoint)),
    (error) => {
      assert.equal(error.status, 403);
      assert.match(error.message, /locked/i);
      return true;
    },
  );
});

test("formal service allows failed checkpoint retry and then unlocks next checkpoint", async () => {
  const { buildFailedFormalAnswers, buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const firstCheckpoint = getFormalCheckpoint(seed, "lianqi-company-profile");
  const ids = ["formal-progress-fail", "formal-progress-retry-pass"];
  const service = createFormalLearningService({
    seed,
    store: createMemoryFormalAttemptStore(),
    idFactory: () => ids.shift(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await service.submitAttempt(firstCheckpoint.id, buildFailedFormalAnswers(firstCheckpoint));
  const failedHome = await service.getHome();
  assert.equal(
    failedHome.progress.checkpoints.find((item) => item.checkpointId === "lianqi-company-profile").status,
    "failed",
  );

  await service.submitAttempt(firstCheckpoint.id, buildPerfectFormalAnswers(firstCheckpoint));
  const passedHome = await service.getHome();
  const firstProgress = passedHome.progress.checkpoints.find((item) => item.checkpointId === "lianqi-company-profile");
  const secondProgress = passedHome.progress.checkpoints.find((item) => item.checkpointId === "lianqi-brand-overview");

  assert.equal(firstProgress.status, "passed");
  assert.equal(firstProgress.attempts, 2);
  assert.equal(secondProgress.status, "in_progress");
});

test("formal service scores objective-only checkpoint as passed", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-company-profile");
  const store = createMemoryFormalAttemptStore();
  const service = createFormalLearningService({
    seed,
    store,
    now: () => new Date("2026-07-01T08:00:00.000Z"),
    idFactory: () => "formal-attempt-1",
    user: { id: "formal-user", name: "Formal Learner" },
  });

  const attempt = await service.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));

  assert.equal(attempt.id, "formal-attempt-1");
  assert.equal(attempt.attemptId, "formal-attempt-1");
  assert.equal(attempt.score, 100);
  assert.equal(attempt.passed, true);
  assert.equal(attempt.assessmentStatus, "passed");
  assert.equal(attempt.progressStatus, "passed");

  const saved = await service.getAttempt("formal-attempt-1");
  const stored = await store.read();
  assert.equal(saved.id, "formal-attempt-1");
  assert.equal(stored.attempts.length, 1);
});

test("formal service sends subjective checkpoint to manual review after objective pass", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-culture");
  const store = createMemoryFormalAttemptStore();
  const ids = ["manual-unlock-1", "manual-unlock-2", "manual-unlock-3", "formal-attempt-manual"];
  const service = createFormalLearningService({
    seed,
    store,
    idFactory: () => ids.shift(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await passPrerequisites({ service, seed, checkpointId: checkpoint.id, buildPerfectFormalAnswers });
  const attempt = await service.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));

  assert.equal(attempt.score, 100);
  assert.equal(attempt.passed, false);
  assert.equal(attempt.objectivePassed, true);
  assert.equal(attempt.assessmentStatus, "manual_review_pending");
  assert.equal(attempt.progressStatus, "homework_pending");
  assert.equal(attempt.manualReviewItems.length, 2);

  const adminService = createFormalLearningService({
    seed,
    store,
    user: { id: "admin-user", name: "Admin User", role: "admin" },
  });
  const reviews = await adminService.listManualReviews({ status: "pending_manual_review" });
  assert.equal(reviews.length, 2);
  assert.equal(reviews[0].attemptId, "formal-attempt-manual");
});

test("formal service rejects manual review access for non-admin users", async () => {
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const service = createFormalLearningService({
    store: createMemoryFormalAttemptStore(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await assert.rejects(
    () => service.listManualReviews({ status: "pending_manual_review" }),
    (error) => {
      assert.equal(error.status, 403);
      assert.match(error.message, /Admin permission required/);
      return true;
    },
  );
});

test("formal service rejects incomplete submissions with details", async () => {
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const service = createFormalLearningService({
    store: createMemoryFormalAttemptStore(),
    user: { id: "formal-user", name: "Formal Learner" },
  });

  await assert.rejects(
    () => service.submitAttempt("lianqi-company-profile", {}),
    (error) => {
      assert.equal(error.status, 400);
      assert.equal(error.details.missingQuestionIds.length, 15);
      return true;
    },
  );
});

test("formal service approves all manual review items and marks attempt passed", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-culture");
  const store = createMemoryFormalAttemptStore();
  const ids = ["review-pass-unlock-1", "review-pass-unlock-2", "review-pass-unlock-3", "formal-attempt-review-pass"];
  const service = createFormalLearningService({
    seed,
    store,
    idFactory: () => ids.shift(),
    now: () => new Date("2026-07-01T08:00:00.000Z"),
    user: { id: "admin-user", name: "Admin User", role: "admin" },
  });
  await passPrerequisites({ service, seed, checkpointId: checkpoint.id, buildPerfectFormalAnswers });
  await service.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));
  const reviews = await service.listManualReviews({ status: "pending_manual_review" });

  let result;
  for (const review of reviews) {
    result = await service.reviewManualReview(review.id, {
      status: "approved",
      scoreAwarded: review.maxScore,
      reviewComment: "Approved.",
    });
  }

  assert.equal(result.attempt.id, "formal-attempt-review-pass");
  assert.equal(result.attempt.passed, true);
  assert.equal(result.attempt.assessmentStatus, "passed");
  assert.equal(result.attempt.progressStatus, "passed");

  const home = await service.getHome();
  assert.equal(home.nextCheckpoint.id, "zhuji-proactive");
});

test("formal service returned manual review marks attempt returned", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createMemoryFormalAttemptStore } = await loadStore();
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-culture");
  const ids = ["review-return-unlock-1", "review-return-unlock-2", "review-return-unlock-3", "formal-attempt-review-returned"];
  const service = createFormalLearningService({
    seed,
    store: createMemoryFormalAttemptStore(),
    idFactory: () => ids.shift(),
    user: { id: "admin-user", name: "Admin User", role: "admin" },
  });
  await passPrerequisites({ service, seed, checkpointId: checkpoint.id, buildPerfectFormalAnswers });
  await service.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));
  const reviews = await service.listManualReviews({ status: "pending_manual_review" });

  const result = await service.reviewManualReview(reviews[0].id, {
    status: "returned",
    reviewComment: "Please add a concrete action.",
  });

  assert.equal(result.attempt.id, "formal-attempt-review-returned");
  assert.equal(result.attempt.passed, false);
  assert.equal(result.attempt.assessmentStatus, "manual_review_returned");
  assert.equal(result.attempt.progressStatus, "homework_returned");

  const home = await service.getHome();
  assert.equal(
    home.progress.checkpoints.find((item) => item.checkpointId === "lianqi-culture").status,
    "homework_returned",
  );
  assert.equal(home.nextCheckpoint.id, "lianqi-culture");
});

test("formal dev file attempt store persists attempts and manual reviews across instances", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createDevFileFormalAttemptStore } = await loadStore();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "formal-learning-store-"));
  const filePath = path.join(tempDir, "attempts.json");
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-culture");

  const firstStore = createDevFileFormalAttemptStore({ filePath });
  const ids = ["file-unlock-1", "file-unlock-2", "file-unlock-3", "formal-file-attempt"];
  const firstService = createFormalLearningService({
    seed,
    store: firstStore,
    idFactory: () => ids.shift(),
    user: { id: "formal-user", name: "Formal Learner" },
  });
  await passPrerequisites({ service: firstService, seed, checkpointId: checkpoint.id, buildPerfectFormalAnswers });
  await firstService.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));

  const secondStore = createDevFileFormalAttemptStore({ filePath });
  const secondService = createFormalLearningService({
    seed,
    store: secondStore,
    user: { id: "formal-user", name: "Formal Learner" },
  });
  const secondAdminService = createFormalLearningService({
    seed,
    store: secondStore,
    user: { id: "admin-user", name: "Admin User", role: "admin" },
  });
  const saved = await secondService.getAttempt("formal-file-attempt");
  const reviews = await secondAdminService.listManualReviews({ status: "pending_manual_review" });

  assert.equal(saved.id, "formal-file-attempt");
  assert.equal(saved.manualReviewItems.length, 2);
  assert.equal(reviews.length, 2);
});

test("formal sqlite attempt store persists attempts and manual reviews across instances", async () => {
  const { buildPerfectFormalAnswers, getFormalCheckpoint, loadFormalSeed } = await loadFormal();
  const { createFormalLearningService } = await loadService();
  const { createSqliteFormalAttemptStore } = await loadStore();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "formal-learning-sqlite-"));
  const databasePath = path.join(tempDir, "formal.sqlite");
  const seed = loadFormalSeed();
  const checkpoint = getFormalCheckpoint(seed, "lianqi-culture");

  const firstStore = createSqliteFormalAttemptStore({ databaseUrl: sqliteUrlFor(databasePath) });
  const ids = ["sqlite-unlock-1", "sqlite-unlock-2", "sqlite-unlock-3", "formal-sqlite-attempt"];
  const firstService = createFormalLearningService({
    seed,
    store: firstStore,
    idFactory: () => ids.shift(),
    user: { id: "formal-user", name: "Formal Learner" },
  });
  await passPrerequisites({ service: firstService, seed, checkpointId: checkpoint.id, buildPerfectFormalAnswers });
  await firstService.submitAttempt(checkpoint.id, buildPerfectFormalAnswers(checkpoint));
  firstStore.close();

  const secondStore = createSqliteFormalAttemptStore({ databaseUrl: sqliteUrlFor(databasePath) });
  const secondService = createFormalLearningService({
    seed,
    store: secondStore,
    user: { id: "formal-user", name: "Formal Learner" },
  });
  const secondAdminService = createFormalLearningService({
    seed,
    store: secondStore,
    user: { id: "admin-user", name: "Admin User", role: "admin" },
  });
  const saved = await secondService.getAttempt("formal-sqlite-attempt");
  const reviews = await secondAdminService.listManualReviews({ status: "pending_manual_review" });

  assert.equal(secondStore.adapter, "sqlite");
  assert.equal(saved.id, "formal-sqlite-attempt");
  assert.equal(saved.manualReviewItems.length, 2);
  assert.equal(reviews.length, 2);
  secondStore.close();
});
