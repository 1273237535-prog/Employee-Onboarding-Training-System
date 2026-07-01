# 正式题库后端接入契约

生成日期：2026-07-01  
输入内容包：`learning-map-formal.json` + `question-bank-formal.json`  
后端标准化输入：`backend-formal-seed.json`

## 1. 当前正式题库规模

| 指标 | 数量 |
| --- | ---: |
| 阶段 | 6 |
| checkpoint 总数 | 21 |
| 考试 checkpoint | 19 |
| 非考试/提交类 checkpoint | 2 |
| 题目总数 | 455 |
| 填空题 | 176 |
| 单选题 | 176 |
| 多选题 | 84 |
| 主观题 | 19 |
| 需人工复核 checkpoint | 10 |

所有正式题均应满足：

- `signoffStatus = business_approved`
- `publishStatus = formal_exam_ready`
- `source.status = dingtalk_fetched`

## 2. 后端接入边界

当前正式题库与原 7 关客观题服务存在结构差异：

| 维度 | 原后端 | 正式题库 |
| --- | --- | --- |
| 关卡数 | 7 | 21 checkpoint，其中 19 个考试 |
| 题型 | `single`, `multiple` | `fill_blank`, `single_choice`, `multiple_choice`, `subjective` |
| 答案 | option id 数组 | 填空文本、选项 key、主观 rubric |
| 评分 | 全客观自动评分 | 客观题自动评分，主观题人工复核 |
| 通关 | 达标即通关，最终关作业复核 | 无主观题关卡达标即通关；含主观题关卡需人工复核后通关 |
| 解锁 | 线性下一关 | stage + checkpoint unlockRule |

因此正式题库不能直接替换旧 `learning-question-bank.mjs`。需要先扩展服务层支持混合题型、阶段、角色条件、抽题数、人工复核。

## 3. API v1 建议

### 3.1 获取正式学习地图

`GET /api/formal/learn/home`

响应核心字段：

```json
{
  "map": {
    "id": "zuiqingfeng-learning-pass-2026",
    "title": "醉清风学习通关正式题库",
    "stages": [
      {
        "id": "stage-lianqi",
        "title": "炼气期：成为合格的醉清风人",
        "checkpoints": [
          {
            "id": "lianqi-company-profile",
            "title": "公司简介",
            "examRequired": true,
            "submissionRequired": false,
            "passScore": 80,
            "questionCount": 15,
            "manualQuestionCount": 0,
            "progress": {
              "status": "in_progress",
              "score": null,
              "attempts": 0,
              "completedAt": null
            }
          }
        ]
      }
    ]
  }
}
```

### 3.2 获取 checkpoint 测验

`GET /api/formal/checkpoints/{checkpointId}/quiz`

响应必须隐藏：

- `answer`
- `review.approvedAt` 可按需隐藏
- 内部抽题策略字段

响应题型示例：

```json
{
  "id": "lianqi-company-profile",
  "title": "公司简介",
  "passScore": 80,
  "questions": [
    {
      "id": "lianqi-company-profile-q001",
      "type": "fill_blank",
      "prompt": "请填空：醉清风的公司全称：____。",
      "score": 4,
      "options": []
    },
    {
      "id": "lianqi-company-profile-q007",
      "type": "single_choice",
      "prompt": "关于“公司简介”，以下哪项表述正确？",
      "score": 4,
      "options": [
        { "id": "A", "label": "醉清风的公司全称：上海醉清风健康科技股份有限公司" }
      ]
    },
    {
      "id": "lianqi-culture-q023",
      "type": "subjective",
      "prompt": "请结合一个工作场景，说明“本分”和“用户第一”发生冲突时应如何判断。",
      "score": 10,
      "options": []
    }
  ]
}
```

### 3.3 提交 checkpoint attempt

`POST /api/formal/checkpoints/{checkpointId}/attempts`

请求：

```json
{
  "answers": {
    "lianqi-company-profile-q001": { "text": "上海醉清风健康科技股份有限公司" },
    "lianqi-company-profile-q007": { "optionKeys": ["A"] },
    "lianqi-company-profile-q013": { "optionKeys": ["A", "B", "C"] },
    "lianqi-culture-q023": { "text": "我会先回到用户第一和本分的标准，判断是否牺牲长期信任..." }
  }
}
```

响应：

```json
{
  "checkpointId": "lianqi-culture",
  "checkpointTitle": "企业文化",
  "score": 100,
  "objectiveScoreAwarded": 88,
  "objectiveMaxScore": 88,
  "passScore": 80,
  "passed": false,
  "objectivePassed": true,
  "requiresManualReview": true,
  "progressStatus": "homework_pending",
  "assessmentStatus": "manual_review_pending",
  "needsMentorCoaching": false,
  "answers": [],
  "incorrectAnswers": [],
  "manualReviewItems": [
    {
      "questionId": "lianqi-culture-q023",
      "status": "pending_manual_review",
      "rubric": ["能引用本分或用户第一的标准表达"]
    }
  ]
}
```

### 3.4 人工复核主观题

`GET /api/formal/admin/manual-reviews?status=pending_manual_review`

`PATCH /api/formal/admin/manual-reviews/{reviewId}`

管理员鉴权：
- `role` 为 `admin`、`training_admin` 或 `hr_admin`
- 或用户 `id` / `dingtalkUserId` / `unionId` 命中 `FORMAL_ADMIN_USER_IDS` / `ADMIN_USER_IDS`
- 非管理员访问返回 `403 Admin permission required.`

请求：

```json
{
  "status": "approved",
  "scoreAwarded": 8,
  "reviewComment": "能联系实际场景，补充了用户第一判断。"
}
```

建议状态：

| 状态 | 含义 |
| --- | --- |
| `pending_manual_review` | 客观题已通过，主观题待人工评阅 |
| `approved` | 人工复核通过 |
| `returned` | 人工复核退回，需重交 |

## 4. 服务端评分规则

当前已在 `scripts/formal-learning-engine.cjs` 中锁定基础规则。

| 题型 | 判分方式 |
| --- | --- |
| `fill_blank` | 文本标准化后精确匹配 `acceptedTexts` |
| `single_choice` | 必须且只能提交 1 个 option key |
| `multiple_choice` | 提交 key 集合与标准答案完全一致 |
| `subjective` | 不自动给分，进入人工复核 |

文本标准化：

- 使用 `NFKC`
- 去除空白
- 例如 `１６ 年` 与 `16年` 视为一致

通关状态：

| 条件 | `assessmentStatus` | `progressStatus` |
| --- | --- | --- |
| 客观分低于 `passScore` | `not_passed` | `failed` |
| 客观分达标且无主观题 | `passed` | `passed` |
| 客观分达标且有主观题 | `manual_review_pending` | `homework_pending` |
| 主观复核通过 | `passed` | `passed` |
| 主观复核退回 | `manual_review_returned` | `homework_returned` |

## 5. 需要落库的新增/扩展字段

最小接入需要：

- stage 表或 checkpoint 上的 stage 字段
- checkpoint 的 `exam_required`, `submission_required`, `exam_draw_count`, `unlock_rule_json`
- question 的 `question_type`, `score`, `answer_mode`, `answer_json`, `source_json`, `review_json`
- attempt 的 `objective_score_awarded`, `objective_max_score`, `objective_passed`, `requires_manual_review`
- answer record 的 `selected_text`, `selected_option_keys`, `score_awarded`, `max_score`
- manual review 表，保存主观题答案、rubric、评阅结果和评阅人

参考 SQL：`formal-schema-extension.sql`。

## 6. 当前已完成的后端落地产物

| 产物 | 用途 |
| --- | --- |
| `question-bank-formal.json` | 内容线程输出的正式题库 |
| `learning-map-formal.json` | 内容线程输出的正式地图 |
| `formal-validation-report-current.json` | 当前 formal 校验报告 |
| `backend-formal-seed.json` | 后端标准化 seed，适配服务层/DB |
| `formal-learning-engine.cjs` | 混合题型评分与公开 quiz 过滤 |
| `formal-learning-engine.test.cjs` | 后端评分契约测试 |
| `formal-schema-extension.sql` | 正式题库落库扩展草案 |
| `src/lib/formal-learning-engine.mjs` | 应用内正式题库评分引擎 |
| `src/lib/formal-seed-source.mjs` | 正式题库内容来源，支持默认 JSON 与 `FORMAL_LEARNING_CONTENT_SOURCE=sqlite` |
| `src/lib/formal-attempt-store.mjs` | 正式题库 attempt / manual review 持久化 store，支持 memory、dev JSON 和 SQLite |
| `src/lib/formal-learning-service.mjs` | 应用内正式题库服务层 |
| `scripts/import-formal-seed-to-sqlite.cjs` | 将正式题库 seed 导入 SQLite 的初始化脚本 |
| `app/api/formal/learn/home/route.js` | 正式学习地图 API |
| `app/api/formal/checkpoints/[id]/quiz/route.js` | 正式题库 quiz API |
| `app/api/formal/checkpoints/[id]/attempts/route.js` | 正式题库服务端评分 API |
| `app/api/formal/attempts/[id]/route.js` | 正式 attempt 读回 API |
| `app/api/formal/admin/manual-reviews/route.js` | 主观题人工复核队列 API |
| `app/api/formal/admin/manual-reviews/[reviewId]/route.js` | 主观题人工复核动作 API |
| `tests/formal-auth.test.js` | 管理员身份映射与 RBAC 测试 |
| `tests/formal-seed-import.test.js` | 正式题库 SQLite seed 导入测试 |
| `tests/formal-learning-service.test.js` | 应用内正式题库服务测试 |

## 7. 剩余接入顺序

1. 将 `db/formal-schema-extension.sql` 纳入正式 migration 流程。
2. 将 `scripts/import-formal-seed-to-sqlite.cjs` 接入部署初始化/seed 流程。
3. 部署时确认 formal 学习内容默认继续读 `backend-formal-seed.json`，还是设置 `FORMAL_LEARNING_CONTENT_SOURCE=sqlite` 切到 SQLite content source。
4. 将 `/api/formal/*` 与现有学习端页面联调，或由总控确认替换旧 `/api/checkpoints/*`。
5. 前端 quiz 表单支持填空题、主观题、单选、多选。
6. 管理端加入人工复核队列界面和复核动作。
7. 如需统一审计，再将 formal attempt 表进一步映射/同步到旧 `quiz_attempts` / `answer_records` / `manual_review_items`。
8. 跑正式题库回归：内容校验、评分测试、API route 测试、RBAC 测试、SQLite seed 导入测试、SQLite 持久化测试。
