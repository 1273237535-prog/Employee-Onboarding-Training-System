const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

async function loadStorage() {
  return import("../src/lib/storage/learning-store.mjs");
}

async function loadBackend() {
  return import("../src/lib/server-learning-service.mjs");
}

function sqliteUrlFor(filePath) {
  return `sqlite:///${filePath.replace(/\\/g, "/")}`;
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

async function verifyServiceContract(store) {
  const { createLearningService } = await loadBackend();
  const service = createLearningService({
    idFactory: () => "attempt-contract",
    now: () => new Date("2026-06-30T08:00:00.000Z"),
    store,
    user: { id: "learner-1", name: "测试学员" },
  });

  const result = await service.submitAttempt("c1", { q1: ["a"] });
  const saved = await service.getAttempt("attempt-contract");
  const home = await service.getLearningHome();
  const dashboard = await service.getAdminDashboard();

  assert.equal(result.passed, true);
  assert.equal(saved.id, "attempt-contract");
  assert.equal(home.progress.checkpoints[0].progress.status, "passed");
  assert.equal(home.progress.checkpoints[1].progress.status, "in_progress");
  assert.equal(dashboard.learners[0].checkpoints[0].attempts, 1);
}

test("production storage fails fast without formal database configuration", async () => {
  const { resolveLearningStorageConfig } = await loadStorage();

  assert.throws(
    () => resolveLearningStorageConfig({ env: { NODE_ENV: "production" } }),
    /Production learning storage requires LEARNING_DATABASE_URL/
  );
});

test("development storage keeps using the JSON fallback explicitly", async () => {
  const { createLearningStoreForEnvironment, resolveLearningStorageConfig } = await loadStorage();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "learning-store-dev-"));
  const filePath = path.join(tempDir, "store.json");
  const config = resolveLearningStorageConfig({
    env: {
      NODE_ENV: "development",
      LEARNING_STORE_PATH: filePath,
    },
  });

  assert.equal(config.adapter, "dev-json");
  assert.equal(config.filePath, filePath);

  const store = createLearningStoreForEnvironment({
    env: {
      NODE_ENV: "development",
      LEARNING_STORE_PATH: filePath,
    },
    seedState: buildState(),
  });
  await verifyServiceContract(store);

  const persisted = JSON.parse(await fs.readFile(filePath, "utf8"));
  assert.equal(persisted.attempts[0].id, "attempt-contract");
});

test("configured production database adapter is explicit when driver support is absent", async () => {
  const { createLearningStoreForEnvironment, resolveLearningStorageConfig } = await loadStorage();
  const env = {
    NODE_ENV: "production",
    LEARNING_DATABASE_URL: "postgres://learning:secret@db.example.test:5432/learning",
  };
  const config = resolveLearningStorageConfig({ env });

  assert.equal(config.adapter, "database");
  assert.equal(config.databaseUrl, env.LEARNING_DATABASE_URL);

  const store = createLearningStoreForEnvironment({ env, seedState: buildState() });

  await assert.rejects(
    () => store.read(),
    /Unsupported learning database URL protocol/
  );
});

test("sqlite production database adapter persists attempts across store instances", async () => {
  const { createLearningStoreForEnvironment, resolveLearningStorageConfig } = await loadStorage();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "learning-sqlite-store-"));
  const databasePath = path.join(tempDir, "learning.sqlite");
  const env = {
    NODE_ENV: "production",
    LEARNING_DATABASE_URL: sqliteUrlFor(databasePath),
  };
  const config = resolveLearningStorageConfig({ env });

  assert.equal(config.adapter, "sqlite");

  const firstStore = createLearningStoreForEnvironment({ env, seedState: buildState() });
  assert.equal(firstStore.adapter, "sqlite");
  await verifyServiceContract(firstStore);

  const { createLearningService } = await loadBackend();
  const secondStore = createLearningStoreForEnvironment({ env, seedState: buildState() });
  const service = createLearningService({
    store: secondStore,
    user: { id: "learner-1", name: "测试学员" },
  });
  const saved = await service.getAttempt("attempt-contract");
  const dashboard = await service.getAdminDashboard();

  assert.equal(saved.id, "attempt-contract");
  assert.equal(dashboard.learners[0].checkpoints[0].attempts, 1);
});

test("memory store and dev file store satisfy the same service contract", async () => {
  const { createLearningStoreForEnvironment, createMemoryLearningStore } = await loadStorage();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "learning-store-contract-"));

  await verifyServiceContract(createMemoryLearningStore(buildState()));
  await verifyServiceContract(
    createLearningStoreForEnvironment({
      env: {
        NODE_ENV: "test",
        LEARNING_STORE_PATH: path.join(tempDir, "store.json"),
      },
      seedState: buildState(),
    })
  );
});

test("database operations document migration, configuration, backup, and dev fallback boundaries", async () => {
  const readme = await fs.readFile(path.join(__dirname, "..", "db", "README.md"), "utf8");
  const envExample = await fs.readFile(path.join(__dirname, "..", ".env.example"), "utf8");

  assert.match(readme, /LEARNING_DATABASE_URL/);
  assert.match(readme, /schema\.sql/);
  assert.match(readme, /dev-learning-store\.json/);
  assert.match(readme, /backup/i);
  assert.match(readme, /restore/i);
  assert.match(envExample, /LEARNING_DATABASE_URL/);
  assert.match(envExample, /sqlite:\/\/\//);
});
