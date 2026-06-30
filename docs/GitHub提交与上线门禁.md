# GitHub 提交与上线门禁

最后更新时间：2026-06-30 12:21（Asia/Shanghai）

## 目标与边界

本文用于总控判断项目是否可以进入 GitHub 提交阶段，以及是否可以进入上线验收阶段。它不代表当前已经具备上线条件。

边界：

- 不执行 `git init`、`git commit`、`git push`。
- 不假设已有 GitHub 仓库。
- 不改业务代码。
- 不把尚未完成的后端生产 DB、钉钉真实入口、HTTPS/部署写成已通过。

当前总控口径：只要生产 DB、钉钉真实入口、HTTPS/域名、部署回滚、GitHub remote、密钥泄露扫描任一 P0 hard gate 未通过，就不能进入正式上线发布。


## 固定预览入口与本地 Git 管理口径

- 第一版本地演示固定入口：新人端 `http://127.0.0.1:3000/learn`，管理端 `http://127.0.0.1:3000/admin`。
- `pnpm dev` 和 `pnpm preview:dev` 统一使用 `127.0.0.1:3000`，后续验收更新同一个入口，不频繁切换端口。
- 本地 Git 仓库已初始化，基线提交：`6f058e9 chore: initialize onboarding training system baseline`；第一版验收门禁本地里程碑提交：`6875770 chore: add first-version acceptance gates`。
- 每轮验收通过后，总控先做本地增量 Git 里程碑提交。
- GitHub remote 仍需用户提供仓库地址；未提供前只做本地 Git 管理，不执行也不宣称已完成 GitHub push。当前固定入口仍为 `http://127.0.0.1:3000/learn` 和 `http://127.0.0.1:3000/admin`。

## 总控进入 GitHub 提交阶段的判断

总控收到后端、前端、钉钉线程最终输出后，按以下顺序判断：

1. 读取 `docs/上线验收矩阵.md`，确认 P0/P1/P2 状态已更新。
2. 读取各线程最终回复，确认没有把未验证能力写成已完成。
3. 运行提交前命令，确认测试、构建、审计、敏感信息扫描通过。
4. 核对证据清单，确认每项 P0 hard gate 有文件、截图、日志或命令输出支撑。
5. 确认 GitHub 路径：新建仓库或接入已有仓库。
6. 确认 `.gitignore` 覆盖本地状态、密钥、构建产物和抓取数据。
7. 只有当“GitHub 提交门禁”全部通过时，才允许进入 commit/push 阶段。
8. 只有当“上线 hard gate”全部通过时，才允许打 release tag 和部署上线。


## Remote 到位后的执行步骤

本节只说明用户提供 GitHub 仓库地址后的操作顺序，不代表当前已经执行 remote、push、tag 或 release。

当前 Git 状态口径：

- 本地第一版验收门禁里程碑：`6875770 chore: add first-version acceptance gates`。
- 审计起点工作区应为 clean；执行 push 前必须重新确认 `git status --short` 无输出。
- GitHub remote 仍待用户提供；未提供前不得执行或宣称 `git push`。
- 固定本地验收入口：`http://127.0.0.1:3000/learn`、`http://127.0.0.1:3000/admin`。

### 1. 接收并确认用户提供的信息

总控先确认：

- GitHub 仓库 URL，例如 `git@github.com:<owner>/<repo>.git` 或 HTTPS URL。
- 默认分支策略：直接推 `main`，还是先推工作分支再 PR。
- 是否创建 release tag：不创建、创建 RC tag、还是等 P0 全部通过后创建生产 tag。

### 2. 添加或校验 remote

只在用户明确提供仓库 URL 后执行：

```powershell
git remote -v
# 如果没有 origin：
git remote add origin <GITHUB_REPO_URL>
# 如果 origin 已存在但不是用户确认的仓库：
git remote set-url origin <GITHUB_REPO_URL>
git remote -v
```

通过标准：`git remote -v` 只显示用户确认的 GitHub 仓库地址。

### 3. 推送前复验

先确认当前提交和工作区：

```powershell
git log --oneline -1
git status --short
git diff --stat
git remote -v
```

必须复验命令：

```powershell
node --test
node scripts/acceptance-audit.cjs
```

固定入口复验需要本地 3000 服务已启动。可在一个 shell 启动：

```powershell
pnpm dev
```

再在另一个 shell 执行：

```powershell
node scripts/local-first-version-check.cjs
```

如本次推送准备进入部署、RC 或 release tag 阶段，还必须执行：

```powershell
pnpm build
```

通过标准：

- `git log --oneline -1` 指向总控准备推送的提交，当前第一版口径为 `6875770 chore: add first-version acceptance gates`。
- `git status --short` 无输出。
- `node --test` 全部通过。
- `node scripts/acceptance-audit.cjs` 无阻断项；有条件通过项必须保留条件说明。
- `node scripts/local-first-version-check.cjs` 对固定入口 `3000` 返回 PASS。
- 如执行 `pnpm build`，构建必须通过。

### 4. 推送分支

按用户确认的分支策略执行其一：

```powershell
# 直接推默认分支，前提是用户允许
git branch --show-current
git push -u origin main
```

或：

```powershell
# 推工作分支，后续走 PR
git branch --show-current
git push -u origin <branch-name>
```

推送后总控记录：remote URL、branch、commit SHA、命令输出摘要和 GitHub 页面链接。

### 5. Tag / Release 策略

只有用户明确要求创建 tag 时才执行。建议分两类：

```powershell
# RC tag：只代表第一版本地验收包，不代表生产上线
git tag -a v2026.07.06-rc1 -m "First-version acceptance candidate"
git push origin v2026.07.06-rc1
```

生产 tag 必须等真实钉钉、服务器部署、HTTPS、回滚和上线签核全部通过后再创建：

```powershell
git tag -a v2026.07.06 -m "Onboarding learning system production release"
git push origin v2026.07.06
```

### 6. 失败回滚

如果 remote 配置错但尚未 push：

```powershell
git remote set-url origin <CORRECT_GITHUB_REPO_URL>
git remote -v
```

如果分支 push 到错误仓库或错误分支：停止继续操作，保留命令输出，通知总控和用户确认是否需要在 GitHub 页面删除分支或调整权限；不要强推、不要删除远程分支，除非用户明确批准。

如果 tag 创建错但尚未 push：

```powershell
git tag -d <tag-name>
```

如果 tag 已 push：停止操作，必须由用户确认是否删除远程 tag；不得自行执行破坏性远程删除。

## 不能推送条件

出现任一情况，禁止 `git push`：

- `git status --short` 有输出，说明 worktree dirty。
- `git remote -v` 不是用户确认的 GitHub 仓库，或 remote 仍未提供。
- `git log --oneline -1` 不是总控准备推送且已经验收的提交。
- `.env*`、AppSecret、DB URL、token、cookie、本地 SQLite、备份文件、`data/dingtalk-docs/`、`.next/` 等进入 staging 或准备提交。
- `node --test`、`node scripts/acceptance-audit.cjs`、`node scripts/local-first-version-check.cjs` 任一出现阻断失败。
- 固定入口 `http://127.0.0.1:3000/learn` 或 `http://127.0.0.1:3000/admin` 无法通过本地检查。
- 文档或报告把真实钉钉工作台、免登、HTTPS、服务器部署、生产 release 写成已通过，但缺少对应真实证据。
- 用户尚未确认默认分支策略，或尚未确认是否创建 release tag。
- 准备创建生产 tag，但 P0 hard gates 尚未全部完成并签核。
## P0 Hard Gates

| 门禁 | 通过标准 | 当前状态 | Owner | 必须证据 |
|---|---|---|---|---|
| 生产 DB | 真实 PostgreSQL/MySQL adapter 可读写；重启后数据不丢 | 未通过 | 后端线程 | DB adapter 代码、迁移日志、提交测验后 DB 记录、重启复验结果 |
| 钉钉真实入口 | 手机钉钉工作台打开 H5 并完成免登，拿到真实用户身份 | 未通过 | 钉钉线程 + 后端线程 | 手机截图/录屏、后端身份日志、用户 upsert 记录 |
| HTTPS / 域名 / 权限 | H5 首页、JSAPI 安全域名、可信域名、通讯录/知识库权限可用 | 未通过 | 钉钉线程 | 钉钉后台配置截图、HTTPS 访问结果、权限探测输出 |
| 部署回滚 | 公司服务器可复现部署，能回滚上一镜像/上一 tag | 未通过 | 后端线程 | `Dockerfile`、`docker-compose.yml`、Nginx/HTTPS 配置、回滚演练记录 |
| GitHub remote | 本地里程碑 `6875770` 可追踪；GitHub remote 指向正确仓库后才允许 push/release | 有条件：本地提交已完成，remote 未提供，未 push | 总控 + 用户 | `git log --oneline -1`、`git remote -v`、仓库地址、默认分支策略 |
| 密钥泄露扫描 | 不提交 `.env*`、AppSecret、DB 密码、token、本地数据文件 | 未通过 | 总控 | `git status --short`、敏感词扫描、`.gitignore` 检查 |

## 仓库路径

### 路径 A：新建 GitHub 仓库

适用场景：当前项目尚无正式仓库，或公司希望为本项目单独建仓。

步骤：

1. 用户确认仓库归属：个人、公司组织或项目组织。
2. 用户确认仓库名，例如 `employee-onboarding-learning-system`。
3. 用户确认可见性：private 优先。
4. 初始化本地 git 仓库。
5. 添加 GitHub remote。
6. 创建默认分支 `main`。
7. 首次提交只包含源码、文档、测试和必要配置，不包含本地状态和密钥。
8. 推送 `main`。
9. 后续开发使用 feature 分支和 PR。

验收命令：

```bash
git rev-parse --is-inside-work-tree
git remote -v
git status --short
```

### 路径 B：接入已有 GitHub 仓库

适用场景：公司已有培训系统仓库或统一项目仓库。

步骤：

1. 用户提供仓库地址，例如 `owner/repo` 或 HTTPS/SSH URL。
2. 总控确认当前目录是否要作为根项目提交，还是进入已有 monorepo 子目录。
3. 拉取远端默认分支并检查冲突风险。
4. 建立功能分支，例如 `feature/onboarding-learning-gate`。
5. 按提交粒度分批提交。
6. 推送分支并创建 PR。
7. 通过 PR 检查和总控人工验收后合并。

验收命令：

```bash
git remote -v
git fetch origin
git branch --show-current
git status --short
```

## 分支策略

推荐策略：

- `main`：只放可部署版本。
- `develop`：可选；若公司没有该流程，可不建。
- `feature/*`：每轮功能或验收资产修改。
- `hotfix/*`：上线后紧急修复。
- `release/*`：上线候选版本，可选。

合并规则：

- P0 hard gate 未通过，不允许合并到 `main` 后声明上线。
- 文档、测试、部署资产可以先合并，但 PR 描述必须标注“不可上线原因”。
- release tag 只能打在 P0 全部通过的提交上。

## Commit 粒度

建议提交粒度：

1. `docs: add acceptance matrix and release gates`
2. `feat: add production database adapter`
3. `test: cover production persistence and restore flow`
4. `feat: add dingtalk h5 auth integration`
5. `docs: add deployment and rollback runbook`
6. `chore: add docker and env templates`

禁止把无关变更混进同一个提交，例如 UI 文案、DB adapter、钉钉权限文档、部署脚本同时塞进一个 commit。

## 提交前必跑命令

在本机或 CI 中优先运行：

```powershell
pnpm test
pnpm build
pnpm acceptance:audit
```

如果当前 shell 找不到全局 `node`，使用 Codex bundled Node 复现：

```powershell
& "C:\Users\zqf\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" --test
& "C:\Users\zqf\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" node_modules\next\dist\bin\next build
& "C:\Users\zqf\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts\acceptance-audit.cjs
```

上线候选版本还必须补充：

```bash
git status --short
git diff --stat
git remote -v
```

生产 DB 完成后追加：

```bash
psql "$LEARNING_DATABASE_URL" -f db/schema.sql
pg_dump "$LEARNING_DATABASE_URL" > backup-learning-$(date +%Y%m%d%H%M%S).sql
```

钉钉链路完成后追加：

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js workspaces:list --output-dir data/dingtalk-docs/live-permission
```

## 证据清单

提交 PR 或 release 前，至少附上：

- 测试结果：`pnpm test` 或 bundled Node `--test` 输出。
- 构建结果：`pnpm build` 或 bundled Node Next build 输出。
- 审计结果：`pnpm acceptance:audit` 输出。
- 新人端验收：学习地图、关卡材料、测验提交、结果页、失败重试截图或录屏。
- 管理端验收：筛选、详情、分数、尝试次数、需跟进截图。
- 内容溯源：题库审核清单、来源文档路径、钉钉原始链接或人工导入记录。
- 生产 DB：迁移日志、读写验证、重启后数据仍在、备份恢复演练。
- 钉钉入口：手机工作台访问、免登成功、真实用户身份、权限探测。
- 部署：服务器地址、HTTPS 证书状态、Nginx/compose 配置、回滚演练。
- GitHub：仓库地址、分支、commit SHA、release tag。

## 禁止提交内容

当前 `.gitignore` 已覆盖：

- `node_modules/`
- `.next/`
- `out/`
- `data/dev-learning-store.json`
- `data/dingtalk-docs/`
- `.env*`
- `!.env.example`
- `pnpm-debug.log*`
- `npm-debug.log*`
- `.next-dev*.log`

额外禁止提交：

- 真实 `DINGTALK_APP_SECRET`。
- 真实 `DINGTALK_APP_KEY`，除非公司明确允许公开且不含密钥语义。
- 真实 `LEARNING_DATABASE_URL` / `DATABASE_URL`。
- 任何 token、cookie、session、access_token、refresh_token。
- 手机钉钉截图中暴露的内部人员隐私，除非已脱敏。
- 生产备份 SQL 文件。
- 本地抓取的未脱敏知识库全文，如果公司不允许进入 GitHub。

提交前敏感词扫描建议：

```powershell
rg -n "DINGTALK_APP_SECRET|access_token|refresh_token|DATABASE_URL|LEARNING_DATABASE_URL|password|secret|AppSecret|cookie|session" .
```

扫描命中不一定都是泄露，但必须逐项确认并脱敏。

## 环境变量模板

仓库允许提交 `.env.example`，不允许提交 `.env`、`.env.local`、`.env.production`。

建议 `.env.example` 内容：

```env
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://learn.example.com
LEARNING_DATABASE_URL=postgres://user:password@host:5432/db
DINGTALK_APP_KEY=replace-me
DINGTALK_APP_SECRET=replace-me
DINGTALK_CORP_ID=replace-me
DINGTALK_AGENT_ID=replace-me
DINGTALK_DOC_SEARCH_URLS=
DINGTALK_DOC_CONTENT_URLS=
```

验收标准：

- `.env.example` 只包含占位值。
- 生产密钥只放服务器环境变量或公司密钥管理系统。
- PR 中不得出现真实密钥。

## Release Tag

只有 P0 hard gates 全部通过后，才能打 release tag。

推荐格式：

```bash
git tag -a v2026.07.06-rc1 -m "Onboarding learning system release candidate 1"
git push origin v2026.07.06-rc1
```

正式上线 tag：

```bash
git tag -a v2026.07.06 -m "Onboarding learning system production release"
git push origin v2026.07.06
```

Tag 证据必须包含：

- commit SHA。
- 对应部署镜像或部署包。
- 验收矩阵版本。
- 回滚目标版本。

## 回滚策略

最低要求：

1. 每次上线记录当前 commit SHA 和上一可用 commit SHA。
2. 每次上线记录当前镜像 tag 或部署包路径。
3. DB 迁移前必须备份。
4. 回滚应用时优先回滚镜像/代码，不直接回滚数据库。
5. 若 DB migration 不可逆，必须先在 staging 验证恢复方案。
6. 回滚后验证新人端 `/learn`、管理端 `/admin`、测验提交和钉钉入口。

回滚验收步骤：

```bash
# 示例，具体命令以后端部署方案为准
docker compose pull
docker compose up -d
```

人工确认：

- HTTPS 页面可打开。
- 钉钉工作台入口可打开。
- 管理端可查看历史进度。
- 最近一次测验记录未丢失。

## 上线前人工签核

上线前至少需要这些签核：

| 签核项 | 签核人 | 通过标准 | 当前状态 |
|---|---|---|---|
| 产品范围 | 总控 / 产品负责人 | 第一周范围与 `docs/上线验收矩阵.md` 一致 | 待签核 |
| 题库审核 | 业务负责人 / 培训负责人 | 题目、答案、解释、来源逐项确认 | 待签核 |
| 生产 DB | 后端负责人 | 持久化、备份、恢复通过 | 待签核 |
| 钉钉入口 | 钉钉负责人 / 管理员 | 工作台入口、免登、权限通过 | 待签核 |
| 部署回滚 | 运维 / 后端负责人 | HTTPS 部署和回滚演练通过 | 待签核 |
| GitHub 版本 | 总控 | remote、分支、tag、证据清单齐全 | 待签核 |

## 仍需用户决策

- GitHub 仓库地址：新建仓库还是接入已有仓库。
- 生产数据库类型：PostgreSQL 还是 MySQL。
- 公司服务器域名和 HTTPS 证书由谁提供。
- 题库审核人是谁，是否需要业务负责人逐题签核。
- 钉钉知识库正文是否必须自动化下载，还是第一周允许人工导入。
