# 员工入职培训系统启动契约 v0（同步版）

更新时间：2026-07-01

远端同步来源：

- 仓库：`Yu-whao/Employee-Onboarding-Training-System`
- 最新提交：`46f018a content: add formal learning package`
- 产品事实源：`.agent_cache/employee-onboarding-repo/产品开发文档.md`
- 正式内容包：`.agent_cache/employee-onboarding-repo/data/learning-content/learning-map-formal.json`、`question-bank-formal.json`、`formal-validation-report.json`

## 1. 最新基线

远端产品文档已从原 `PRD.md` 升级为 `产品开发文档.md`。启动契约不再以“固定 7 关抽象主题”为基线，而以正式学习内容包为基线。

正式内容包口径：

- 地图结构：`阶段 > 关卡 > 考试`。
- 阶段数：6 个。
- 关卡数：21 个。
- 考试关卡数：19 个。
- 正式题库：455 道题。
- 题型：填空题、单选题、多选题、主观题。
- 签核状态：`business_approved`。
- 发布状态：`formal_exam_ready`。

首版仍必须覆盖钉钉 H5 入口、免登、学习地图、逐关测验、通关解锁、失败重试、进度持久化、管理端看板、学员详情、内容审核、最终复核和上线验收。

## 2. 页面结构契约

### 学员端

| 页面 | 路由建议 | 页面职责 | 最新对齐点 |
| --- | --- | --- | --- |
| 学习首页 / 学习地图 | `/learn` | 展示当前用户、整体进度、下一关、阶段化学习地图 | 必须展示阶段、岗位条件关、正式签核状态 |
| 关卡详情页 | `/learn/checkpoints/:id` | 展示关卡目标、材料、来源、签核状态、进入测验入口 | 使用正式 `checkpointId`，例如 `lianqi-company-profile` |
| 测验页 | `/learn/checkpoints/:id/quiz` | 展示题目，限制未答完提交 | 支持填空、单选、多选、主观题；提交前不暴露答案 |
| 测验结果页 | `/learn/results/:attemptId` | 展示得分、通关结论、逐题反馈和下一步 | 主观题进入人工评阅或最终复核状态 |
| 最终复核入口 | 结果页内或独立入口 | 提交关键关卡作业/主观评阅材料 | 与管理端最终复核队列联动 |

### 管理端

| 页面 | 路由建议 | 页面职责 | 最新对齐点 |
| --- | --- | --- | --- |
| 管理看板 | `/admin` | 展示整体完成率、需跟进人数、关卡通过情况、最新动态 | 包含 `assessment`、`contentAudit`、`homeworkReviewQueue` |
| 学员列表与详情 | `/admin` 或 `/admin/learners/:id` | 查看进度、成绩、尝试次数、需跟进和最终复核状态 | 以服务端进度和答题记录为准 |
| 内容审核视图 | `/admin` 或 `/admin/content` | 展示关卡/题目来源、签核状态、待确认项 | 正式包为 `business_approved`，仍需生产接入一致性复核 |
| 最终复核队列 | `/admin` | 处理待审核、已通过、已退回的最终任务 | 主观题/提交型关卡需要人工评阅闭环 |

## 3. 正式学习地图契约

| 阶段 | 关卡 | 考试口径 | 必修范围 |
| --- | --- | --- | --- |
| 使用说明 | 《学习通关手册》使用说明 | 不设置正式考试 | 全员 |
| 炼气期：成为合格的醉清风人 | 公司简介、品牌概况、发展历程、企业文化 | 每关独立考试 | 全员 |
| 筑基期：成为盈利的醉清风人 | 积极主动、热情、结构化思维、个人效率提升、客服岗必备通关、运营岗必备通关 | 通用关全员；岗位关按角色启用 | 全员 / 客服岗 / 运营岗 |
| 金丹期：成为醉清风的骨干 | 经营全盘论、企业文化润物细无声、组织发展三要素、围绕产品做业务、提升管理水平、永远的用户第一 | 重点关可抽 20 题，含少量主观题 | 骨干 / 管理路径 / 可选成长 |
| 元婴期：成为醉清风有效的管理者 | 《卓有成效的管理者》《从优秀到卓越》《基业长青》 | 深度关，主观题或人工评阅 | 二级部门以上管理路径 / 挑战者 |
| 持续学习 | 学习记录、反思、改进 | 默认提交记录，不做标准客观题 | 全员 |

岗位规则：

- 客服岗必须完成客服岗必备通关。
- 运营岗必须完成客服岗必备通关和运营岗必备通关。
- 非对应岗位可见岗位关，但不强制。

## 4. API 与 mock 契约

当前远端产品文档 M4 记录的接口以 Next route 为基线。M1 曾建议统一 `{ ok, data, error }` 包装，但当前实现多数直接返回业务对象；联调时必须确认最终是否统一包装。

mock 文件目录：`mocks/startup-contract-v0/`。

| 方法 | 路径 | 用途 | Mock 文件 |
| --- | --- | --- | --- |
| `GET` | `/api/auth/me` | 当前用户和身份状态 | `auth-me.json` |
| `GET` | `/api/learn/home` | 学员学习首页、地图、进度、下一关 | `learn-home.json` |
| `GET` | `/api/checkpoints/:id` | 关卡详情、材料、来源、签核状态 | `checkpoint-detail.json` |
| `GET` | `/api/checkpoints/:id/quiz` | 获取测验题目和尝试规则 | `checkpoint-quiz.json` |
| `POST` | `/api/checkpoints/:id/attempts` | 提交测验答案，由后端评分 | `checkpoint-attempt-submit.json` |
| `GET` | `/api/attempts/:id` | 获取测验结果详情 | `attempt-result.json` |
| `GET` | `/api/admin/dashboard` | 管理端聚合看板 | `admin-dashboard.json` |
| `GET` | `/api/admin/homework` | 管理端作业/主观题复核队列 | `admin-homework.json` |

关键字段更新：

- `checkpoint` 必须保留 `stageId`、`stageTitle`、`checkpointId`、`checkpointTitle`、`requiredFor`、`examRequired`、`submissionRequired`、`unlockRule`、`signoffStatus`、`publishStatus`。
- `question` 使用正式题库字段：`questionId`、`checkpointId`、`type`、`typeLabel`、`stem`、`options`、`score`、`sourceDoc`、`sourceSection`、`sourceStatus`、`signoffStatus`。
- 测验页接口不得返回 `answer`。
- 结果页可返回逐题结果、解析和主观题评阅状态。

## 5. 状态契约

关卡状态按远端产品文档 v0：

| 状态 | 含义 | 前端展示 |
| --- | --- | --- |
| `locked` | 未解锁 | 置灰，不允许进入测验 |
| `available` | 已解锁未学习 | 可开始学习 |
| `in_progress` | 已开始学习 | 继续学习 |
| `quiz_ready` | 已满足测验条件 | 开始测验 |
| `failed` | 最近一次测验未达标 | 重试、需补学提示 |
| `passed` | 已通关 | 已通过并解锁下一关 |

答题/评阅状态：

- `submitted`：已提交。
- `passed`：本次测验达标。
- `failed`：本次测验未达标。
- `pending_manual_review`：含主观题或提交型任务，等待人工评阅。
- `needs_follow_up`：连续失败、长时间未开始、关键关卡未通过或主观题需人工跟进。
- `resolved`：管理员已处理或学员已补齐进度。

通关规则：

- 默认及格线 80 分。
- 每关题库储备不少于 15 题。
- 默认每次考试抽取不少于 15 题，重点关可抽 20-25 题。
- 未通过不得解锁下一关。
- 连续失败进入需跟进。
- 主观题进入人工评阅或跟进状态。
- 管理端以服务端进度和答题记录为准，不读前端缓存。

## 6. 前端验收清单

正式内容展示：

- 学习首页按正式内容包展示 6 个阶段、21 个关卡。
- 19 个考试关卡展示题量、题型和签核状态。
- 岗位条件关可见但按角色决定是否强制。
- 持续学习为提交记录，不按标准客观题考试处理。

测验体验：

- 支持填空、单选、多选、主观题。
- 未答完不能提交。
- 提交前不返回答案字段。
- 客观题由后端评分。
- 主观题进入人工评阅或最终复核提示。

管理端：

- 看板展示完成率、需跟进、关卡通过情况、内容审核和最终复核队列。
- 学员详情展示每关状态、答题记录、失败原因、尝试次数和最终复核状态。
- 管理端可处理待审核、已通过、已退回的最终任务。

上线阻断：

- M8 钉钉入口与免登仍缺真实企业应用配置、HTTPS 地址和手机工作台证据。
- M9 部署与回滚仍缺目标服务器、域名证书、线上健康检查和真实回滚演练证据。

## 7. 本次同步结论

本地契约和 mock 已从旧的“7 关 / Nest REST / `/api/v1`”口径同步到远端产品开发文档的“正式学习内容包 / Next API route / 阶段化地图”口径。

后续前端联调优先事项：

- 用正式 `learning-map-formal.json` 驱动学习首页和地图展示。
- 用正式 `question-bank-formal.json` 驱动测验题型渲染。
- 补齐主观题人工评阅与管理端最终复核体验。
- 钉钉真机和部署上线继续等待外部条件。
