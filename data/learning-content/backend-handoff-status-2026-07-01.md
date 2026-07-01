# 后端 M4/M5 交接状态 - 2026-07-01

## 已落地

- 正式题库后端 seed：`backend-formal-seed.json`，覆盖 6 个阶段、21 个 checkpoint、19 个考试 checkpoint、455 道正式题。
- 正式题库 API 路由：
  - `GET /api/formal/learn/home`
  - `GET /api/formal/checkpoints/{checkpointId}/quiz`
  - `POST /api/formal/checkpoints/{checkpointId}/attempts`
  - `GET /api/formal/attempts/{attemptId}`
  - `GET /api/formal/admin/manual-reviews?status=pending_manual_review`
  - `PATCH /api/formal/admin/manual-reviews/{reviewId}`
- 服务端评分：
  - `fill_blank` 使用 NFKC 标准化并去空白后匹配 `acceptedTexts`
  - `single_choice` 校验且只允许 1 个 option key
  - `multiple_choice` 按 option key 集合完全一致评分
  - `subjective` 不自动给分，进入人工复核
- 公开 quiz 防泄露：开考前隐藏 `answer`、`explanation`、`source`、`review`。
- 进度与通关：
  - 根据服务端 attempt 推导 `locked`、`in_progress`、`failed`、`homework_pending`、`homework_returned`、`passed`
  - 未通过允许重试
  - 待人工复核禁止重复提交
  - 通过后解锁下一考试 checkpoint
  - 人工复核 `approved` 后通关，`returned` 后回到可重交状态
- 持久化：
  - `memory` store 用于测试
  - `dev-json` store 用于本地开发
  - `sqlite` store 已支持 `formal_attempts` 与 `formal_manual_review_items`
- formal 管理端 RBAC：
  - 人工复核列表和复核动作仅允许管理员访问
  - 支持 `role=admin/training_admin/hr_admin`
  - 支持 `FORMAL_ADMIN_USER_IDS` / `ADMIN_USER_IDS` 配置用户 id、钉钉 user id 或 union id
- SQLite seed 导入：
  - `scripts/import-formal-seed-to-sqlite.cjs`
  - 将 `backend-formal-seed.json` 导入 `learning_stages`、`learning_maps`、`checkpoints`、`questions`、`question_options`、`document_sources`
- SQLite content source：
  - `src/lib/formal-seed-source.mjs`
  - 默认继续读取 `backend-formal-seed.json`
  - 设置 `FORMAL_LEARNING_CONTENT_SOURCE=sqlite` 后从 `FORMAL_LEARNING_DATABASE_URL` / `LEARNING_DATABASE_URL` / `DATABASE_URL` 读取正式题库内容
- Schema：
  - `db/formal-schema-extension.sql`
  - `data/learning-content/formal-schema-extension.sql`

## 验收证据

- `node --test tests/formal-auth.test.js tests/formal-api-contract.test.js tests/formal-seed-import.test.js tests/formal-learning-service.test.js tests/formal-learning-engine.test.cjs`
  - 24 pass / 0 fail
- `node scripts/validate-learning-content.cjs --map data/learning-content/learning-map-formal.json --bank data/learning-content/question-bank-formal.json --expected-signoff business_approved --report data/learning-content/formal-validation-report-current.json`
  - Validation passed: 19 exam checkpoints, 455 questions
- `node scripts/formal-learning-engine.cjs`
  - 首关满分通过
  - `lianqi-culture` 满分后进入 `manual_review_pending`
  - 首关错误提交为 `not_passed`
  - `sensitiveFieldLeakage=false`
- SQLite schema 装载：
  - `db/formal-schema-extension.sql` -> `formal_attempts=14`, `formal_manual_review_items=18`
  - `data/learning-content/formal-schema-extension.sql` -> `formal_attempts=14`, `formal_manual_review_items=18`
- SQLite seed 导入：
  - `stageCount=6`
  - `checkpointCount=21`
  - `examCheckpointCount=19`
  - `questionCount=455`

## 待办 / 阻断

- `db/formal-schema-extension.sql` 仍需纳入正式 migration 流程。
- `scripts/import-formal-seed-to-sqlite.cjs` 已可导入正式题库，但仍需接入部署初始化流程。
- formal 学习内容已支持 JSON / SQLite 双来源；部署时需确认默认使用哪一种。
- 前端尚需接入 `/api/formal/*`，并支持填空、单选、多选、主观题表单。
- 需由总控确认正式接口是保留 `/api/formal/*` 命名空间，还是替换旧 `/api/checkpoints/*`。
- 当前 worktree 存在大量其它线程/外部造成的删除项，本模块没有恢复或覆盖这些无关改动。
