const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const test = require("node:test");

function sqliteUrlFor(filePath) {
  return `sqlite:///${filePath.replace(/\\/g, "/")}`;
}

function escapeSqlitePath(filePath) {
  return filePath.replace(/\\/g, "/").replace(/'/g, "''");
}

function buildState() {
  return {
    learners: [
      {
        id: "learner-backup",
        name: "Backup Learner",
        department: "Training",
        role: "New Hire",
        mentor: "Mentor",
        joinedAt: "2026-06-30",
      },
    ],
    map: {
      id: "map-backup",
      title: "Backup Map",
      description: "Backup restore contract",
      checkpoints: [
        {
          id: "checkpoint-backup-1",
          order: 1,
          title: "First checkpoint",
          subtitle: "Persistence",
          estimatedMinutes: 5,
          passScore: 80,
          sourceUrl: "docs/source.md",
          materials: [{ id: "material-1", type: "summary", title: "Material", body: "Body" }],
          quiz: {
            questions: [
              {
                id: "question-1",
                type: "single",
                prompt: "Pick the correct option",
                options: [
                  { id: "a", label: "Correct" },
                  { id: "b", label: "Wrong" },
                ],
                answer: ["a"],
                explanation: "Option A is correct.",
              },
            ],
          },
        },
        {
          id: "checkpoint-backup-2",
          order: 2,
          title: "Second checkpoint",
          subtitle: "Unlock",
          estimatedMinutes: 5,
          passScore: 80,
          sourceUrl: "docs/source-2.md",
          materials: [],
          quiz: {
            questions: [
              {
                id: "question-2",
                type: "single",
                prompt: "Second question",
                options: [
                  { id: "a", label: "Correct" },
                  { id: "b", label: "Wrong" },
                ],
                answer: ["a"],
                explanation: "Option A is correct.",
              },
            ],
          },
        },
      ],
    },
    progressByUser: {
      "learner-backup": [
        { checkpointId: "checkpoint-backup-1", status: "in_progress", score: null, attempts: 0, completedAt: null },
        { checkpointId: "checkpoint-backup-2", status: "locked", score: null, attempts: 0, completedAt: null },
      ],
    },
    attempts: [],
  };
}

test("sqlite production adapter supports backup and restore with service-visible data", async () => {
  const { createLearningStoreForEnvironment } = await import("../src/lib/storage/learning-store.mjs");
  const { createLearningService } = await import("../src/lib/server-learning-service.mjs");
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "learning-sqlite-backup-"));
  const sourcePath = path.join(tempDir, "source.sqlite");
  const backupPath = path.join(tempDir, "backup.sqlite");
  const restoredPath = path.join(tempDir, "restored.sqlite");

  const sourceStore = createLearningStoreForEnvironment({
    env: {
      NODE_ENV: "production",
      LEARNING_DATABASE_URL: sqliteUrlFor(sourcePath),
    },
    seedState: buildState(),
  });
  const sourceService = createLearningService({
    idFactory: () => "attempt-backup",
    now: () => new Date("2026-06-30T08:00:00.000Z"),
    store: sourceStore,
    user: { id: "learner-backup", name: "Backup Learner" },
  });

  await sourceService.submitAttempt("checkpoint-backup-1", { "question-1": ["a"] });
  const sourceAttempt = await sourceService.getAttempt("attempt-backup");
  assert.equal(sourceAttempt.passed, true);

  const backupDb = new DatabaseSync(sourcePath);
  backupDb.exec(`VACUUM INTO '${escapeSqlitePath(backupPath)}'`);
  backupDb.close();
  sourceStore.close();

  await fs.copyFile(backupPath, restoredPath);

  const restoredStore = createLearningStoreForEnvironment({
    env: {
      NODE_ENV: "production",
      LEARNING_DATABASE_URL: sqliteUrlFor(restoredPath),
    },
    seedState: buildState(),
  });
  const restoredService = createLearningService({
    store: restoredStore,
    user: { id: "learner-backup", name: "Backup Learner" },
  });

  const restoredAttempt = await restoredService.getAttempt("attempt-backup");
  const restoredHome = await restoredService.getLearningHome();
  const restoredDashboard = await restoredService.getAdminDashboard();

  assert.equal(restoredAttempt.id, "attempt-backup");
  assert.equal(restoredAttempt.score, sourceAttempt.score);
  assert.equal(restoredAttempt.passed, true);
  assert.equal(restoredHome.progress.checkpoints[0].progress.status, "passed");
  assert.equal(restoredHome.progress.checkpoints[1].progress.status, "in_progress");
  assert.equal(restoredDashboard.learners[0].checkpoints[0].attempts, 1);

  restoredStore.close();
});
