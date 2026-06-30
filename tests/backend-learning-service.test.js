const assert = require("node:assert/strict");
const test = require("node:test");

async function loadBackend() {
  return import("../src/lib/server-learning-service.mjs");
}

function buildState() {
  return {
    learners: [
      {
        id: "learner-1",
        name: "测试学员",
        department: "培训部",
        role: "新人学员",
        mentor: "导师",
        joinedAt: "2026-06-30",
      },
    ],
    map: {
      id: "map-1",
      title: "测试学习地图",
      description: "测试闭环",
      checkpoints: [
        {
          id: "c1",
          order: 1,
          title: "第一关",
          subtitle: "基础学习",
          estimatedMinutes: 5,
          passScore: 80,
          review: {
            sourceTitle: "测试资料",
            sourcePath: "obsidian-export/钉钉文档导入/01.md",
            status: "reviewed",
            reviewer: "测试审核人",
            version: "test-v1",
            updatedAt: "2026-06-30",
            publishStatus: "approved",
          },
          sourceUrl: "obsidian-export/钉钉文档导入/01.md",
          materials: [{ id: "m1", type: "summary", title: "材料", body: "内容" }],
          quiz: {
            questions: [
              {
                id: "q1",
                type: "single",
                prompt: "单选题",
                options: [
                  { id: "a", label: "正确" },
                  { id: "b", label: "错误" },
                ],
                answer: ["a"],
                explanation: "选择正确项。",
              },
              {
                id: "q2",
                type: "multiple",
                prompt: "多选题",
                options: [
                  { id: "a", label: "正确 1" },
                  { id: "b", label: "正确 2" },
                  { id: "c", label: "错误" },
                ],
                answer: ["a", "b"],
                explanation: "两个正确项都要选择。",
              },
            ],
          },
        },
        {
          id: "c2",
          order: 2,
          title: "第二关",
          subtitle: "后续学习",
          estimatedMinutes: 5,
          passScore: 80,
          review: {
            sourceTitle: "测试资料 2",
            sourcePath: "obsidian-export/钉钉文档导入/02.md",
            status: "pending_source_confirmation",
            pendingReviewer: "测试待审核人",
            version: "test-v1",
            pendingReason: "缺正式原文",
            publishStatus: "blocked",
          },
          sourceUrl: "obsidian-export/钉钉文档导入/02.md",
          materials: [],
          quiz: {
            questions: [
              {
                id: "q1",
                type: "single",
                prompt: "第二关题目",
                options: [
                  { id: "a", label: "正确" },
                  { id: "b", label: "错误" },
                ],
                answer: ["a"],
                explanation: "第二关解释。",
              },
            ],
          },
        },
      ],
    },
    progressByUser: {
      "learner-1": [
        { checkpointId: "c1", status: "in_progress", score: null, attempts: 0, completedAt: null },
        { checkpointId: "c2", status: "locked", score: null, attempts: 0, completedAt: null },
      ],
    },
    attempts: [],
  };
}

const SEEDED_CHECKPOINT_IDS = [
  "who-is-zqf",
  "why-exist",
  "how-we-work",
  "what-not-to-do",
  "serve-users",
  "learn-collaborate",
  "scenario-final-gate",
];

async function buildSeededService(options = {}) {
  const backend = await loadBackend();
  const { buildInitialLearningState } = await import("../src/lib/learning-seed.mjs");
  const state = buildInitialLearningState();

  if (typeof options.prepareState === "function") {
    options.prepareState(state);
  }

  const store = backend.createMemoryLearningStore(state);
  const service = backend.createLearningService({
    idFactory: options.idFactory,
    now: options.now,
    store,
    user: { id: "user-chen", name: "Seed Learner" },
  });

  return { ...backend, service, state, store };
}

function coverageAreasFromState(state) {
  return [...new Set(state.map.checkpoints.flatMap((checkpoint) => checkpoint.coverageAreas))].sort();
}

test("seeded backend home and admin dashboard stay aligned with the seven checkpoint model", async () => {
  const { service, state } = await buildSeededService();

  const home = await service.getLearningHome();
  const dashboard = await service.getAdminDashboard();

  assert.deepEqual(
    home.map.checkpoints.map((checkpoint) => checkpoint.id),
    SEEDED_CHECKPOINT_IDS,
  );
  assert.equal(home.progress.totalCount, 7);
  assert.equal(dashboard.contentAudit.summary.totalCheckpoints, 7);
  assert.deepEqual(
    [...dashboard.contentAudit.summary.coverageAreas].sort(),
    coverageAreasFromState(state),
  );
  for (const learner of dashboard.learners) {
    assert.equal(learner.checkpoints.length, 7);
  }
});

test("seeded backend exposes all seven checkpoint details and unlocked quizzes without answer leakage", async () => {
  const { service, state } = await buildSeededService();

  for (const checkpoint of state.map.checkpoints) {
    const detail = await service.getCheckpoint(checkpoint.id);
    assert.equal(detail.id, checkpoint.id);
    assert.deepEqual(detail.coverageAreas, checkpoint.coverageAreas);
  }

  const unlockedQuizIds = ["who-is-zqf", "why-exist"];
  for (const checkpointId of unlockedQuizIds) {
    const quiz = await service.getQuiz(checkpointId);
    assert.ok(quiz.quiz.questions.length > 0);
    for (const question of quiz.quiz.questions) {
      assert.equal("answer" in question, false);
      assert.equal("explanation" in question, false);
    }
  }
});

test("seeded backend keeps pending and blocked review risk visible in admin content audit", async () => {
  const { service } = await buildSeededService();

  const dashboard = await service.getAdminDashboard();
  const auditById = Object.fromEntries(
    dashboard.contentAudit.checkpoints.map((checkpoint) => [checkpoint.checkpointId, checkpoint]),
  );

  assert.equal(auditById["learn-collaborate"].reviewStatus, "pending_source_confirmation");
  assert.equal(auditById["learn-collaborate"].publishStatus, "blocked");
  assert.equal(auditById["learn-collaborate"].riskLevel, "blocked");
  assert.equal(auditById["how-we-work"].reviewStatus, "pending_content_review");
  assert.equal(auditById["how-we-work"].publishStatus, "blocked");
  assert.equal(auditById["scenario-final-gate"].reviewStatus, "pending_content_review");
  assert.equal(auditById["scenario-final-gate"].publishStatus, "blocked");
});

test("seeded backend attempt scoring unlocks through the expanded seven checkpoint map", async () => {
  const { service } = await buildSeededService({
    idFactory: () => "attempt-seven-model",
    now: () => new Date("2026-06-30T08:00:00.000Z"),
    prepareState(state) {
      state.progressByUser["user-chen"] = state.map.checkpoints.map((checkpoint, index) => ({
        checkpointId: checkpoint.id,
        status: index === 0 ? "in_progress" : "locked",
        score: null,
        attempts: 0,
        completedAt: null,
      }));
      state.attempts = [];
    },
  });
  const firstCheckpoint = await service.getCheckpoint("who-is-zqf");
  const selections = Object.fromEntries(
    firstCheckpoint.quiz.questions.map((question) => [question.id, [...question.answer].reverse()]),
  );

  const result = await service.submitAttempt("who-is-zqf", selections);
  const saved = await service.getAttempt("attempt-seven-model");
  const home = await service.getLearningHome();
  const dashboard = await service.getAdminDashboard();
  const currentLearner = dashboard.learners.find((learner) => learner.id === "user-chen");

  assert.equal(result.score, 100);
  assert.equal(result.passed, true);
  assert.equal(saved.id, "attempt-seven-model");
  assert.equal(home.progress.totalCount, 7);
  assert.equal(home.progress.checkpoints[0].progress.status, "passed");
  assert.equal(home.progress.checkpoints[1].progress.status, "in_progress");
  assert.equal(home.progress.checkpoints[6].progress.status, "locked");
  assert.equal(currentLearner.checkpoints.length, 7);
});

test("quiz payload hides correct answers before submit", async () => {
  const { createLearningService, createMemoryLearningStore } = await loadBackend();
  const service = createLearningService({
    store: createMemoryLearningStore(buildState()),
    user: { id: "learner-1", name: "测试学员" },
  });

  const quiz = await service.getQuiz("c1");

  assert.equal("answer" in quiz.quiz.questions[0], false);
  assert.equal("explanation" in quiz.quiz.questions[0], false);
});

test("passing attempt is scored on the server, persisted, and unlocks the next checkpoint", async () => {
  const { createLearningService, createMemoryLearningStore } = await loadBackend();
  const service = createLearningService({
    idFactory: () => "attempt-1",
    now: () => new Date("2026-06-30T08:00:00.000Z"),
    store: createMemoryLearningStore(buildState()),
    user: { id: "learner-1", name: "测试学员" },
  });

  const result = await service.submitAttempt("c1", {
    q1: ["a"],
    q2: ["b", "a"],
  });
  const saved = await service.getAttempt("attempt-1");
  const home = await service.getLearningHome();

  assert.equal(result.id, "attempt-1");
  assert.equal(result.score, 100);
  assert.equal(result.passed, true);
  assert.equal(saved.id, "attempt-1");
  assert.equal(home.progress.checkpoints[0].progress.status, "passed");
  assert.equal(home.progress.checkpoints[1].progress.status, "in_progress");
});

test("failed attempt is persisted with remediation and does not unlock the next checkpoint", async () => {
  const { createLearningService, createMemoryLearningStore } = await loadBackend();
  const service = createLearningService({
    idFactory: () => "attempt-failed",
    now: () => new Date("2026-06-30T08:00:00.000Z"),
    store: createMemoryLearningStore(buildState()),
    user: { id: "learner-1", name: "测试学员" },
  });

  const result = await service.submitAttempt("c1", {
    q1: ["b"],
    q2: ["a"],
  });
  const dashboard = await service.getAdminDashboard();

  assert.equal(result.passed, false);
  assert.equal(result.incorrectAnswers.length, 2);
  assert.equal(dashboard.learners[0].status, "needs_attention");
  assert.equal(dashboard.learners[0].stuckCheckpointTitle, "第一关");
  assert.equal(dashboard.learners[0].latestScore, 0);
  assert.equal(dashboard.learners[0].totalAttempts, 1);
  assert.equal(dashboard.learners[0].needsFollowUp, true);
  assert.equal(dashboard.learners[0].checkpoints[1].status, "locked");
});

test("incomplete submissions are rejected before scoring", async () => {
  const { createLearningService, createMemoryLearningStore } = await loadBackend();
  const service = createLearningService({
    store: createMemoryLearningStore(buildState()),
    user: { id: "learner-1", name: "测试学员" },
  });

  await assert.rejects(
    () => service.submitAttempt("c1", { q1: ["a"] }),
    /All questions must be answered/
  );
});

test("admin dashboard exposes content review status for publish control", async () => {
  const { createLearningService, createMemoryLearningStore } = await loadBackend();
  const service = createLearningService({
    store: createMemoryLearningStore(buildState()),
    user: { id: "learner-1", name: "测试学员" },
  });

  const dashboard = await service.getAdminDashboard();

  assert.equal(dashboard.contentAudit.summary.totalCheckpoints, 2);
  assert.equal(dashboard.contentAudit.summary.pendingCount, 1);
  assert.equal(dashboard.contentAudit.summary.blockedCount, 1);
  assert.equal(dashboard.contentAudit.checkpoints[0].reviewStatus, "reviewed");
  assert.equal(dashboard.contentAudit.checkpoints[1].reviewStatus, "pending_source_confirmation");
  assert.equal(dashboard.contentAudit.checkpoints[1].riskHint, "缺正式原文");
});
