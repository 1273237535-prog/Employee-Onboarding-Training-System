# DingTalk Document Fetcher

这个工具用于把钉钉资料链路做成可重复验收的本地交付物：

- 验证 H5 微应用 `AppKey` / `AppSecret` 能否换取 `access_token`。
- 通过 H5 免登辅助页获取当前登录人的 `userId`，作为 `DINGTALK_OPERATOR_ID`。
- 探测 Wiki/知识库工作区读取权限。
- 在已确认正文接口时按 `docId` 下载正文。
- 在正文接口未开放时，降级导入人工导出的 Markdown/text。
- 将抓取结果同步到 Obsidian。

密钥只允许通过环境变量或命令行临时参数注入，不写入源码、README、配置文件或提交记录。

## Runtime

本机 Codex 环境优先使用 bundled Node：

```powershell
$node = "C:/Users/zqf/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe"
```

## Environment

基础凭证：

```powershell
$env:DINGTALK_APP_KEY = "your-app-key"
$env:DINGTALK_APP_SECRET = "your-app-secret"
```

身份与权限探测：

```powershell
$env:DINGTALK_CORP_ID = "ding-corp-id"
$env:DINGTALK_OPERATOR_ID = "ding-user-id"
```

可选配置：

- `DINGTALK_OUTPUT_DIR`: 输出目录，默认 `data/dingtalk-docs`。
- `DINGTALK_KEYWORDS`: 逗号分隔关键词。
- `DINGTALK_DOC_PROBE_URLS`: 逗号分隔的权限探测接口。
- `DINGTALK_DOC_SEARCH_URLS`: 逗号分隔的文档搜索/列表接口，可用 `{keyword}`。
- `DINGTALK_DOC_CONTENT_URLS`: 逗号分隔的正文接口模板，可用 `{docId}` 或 `{documentId}`。
- `DINGTALK_SOURCE_FILES`: 人工导出的 Markdown/text 文件，逗号分隔。
- `DINGTALK_DOC_LINKS`: 原始钉钉文档链接，按位置对应 `DINGTALK_SOURCE_FILES`。
- `DINGTALK_OBSIDIAN_VAULT`: Obsidian vault 路径。
- `DINGTALK_OBSIDIAN_TARGET_DIR`: vault 内目标目录，默认 `钉钉文档导入`。
- `DINGTALK_IDENTITY_HOST`: H5 免登辅助服务监听地址，默认 `127.0.0.1`。
- `DINGTALK_IDENTITY_PORT`: H5 免登辅助服务端口，默认 `8787`。
- `DINGTALK_MOBILE_ENTRY_VERIFIED`: 设置为 `1` 表示已在真实手机钉钉 H5 入口完成免登页面验收。
- `DINGTALK_USERINFO_URL`: authCode 换用户信息接口，默认 `oapi:POST:https://oapi.dingtalk.com/topapi/v2/user/getuserinfo`。

## Commands

### `live:verify` / `doctor`

一键生成钉钉 live 验收报告。该命令允许在缺少真实凭证时运行，但不会把缺凭证、缺 `operatorId` 或缺正文接口的状态标记为成功。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js live:verify --output-dir data/dingtalk-docs/live-verify
```

别名：

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js doctor --output-dir data/dingtalk-docs/live-verify
```

输出文件：

- `live-verify.json`: 机器可读报告。
- `live-verify.md`: 人可读摘要。

报告结论：

- `passed`: 手机入口已标记验证、App 凭证可换 token、`operatorId` 存在、知识库列表成功、正文下载成功。
- `blocked`: 缺环境变量、缺 `operatorId`、手机 H5 入口未验、正文 URL/文档 ID 未配置，或需要人工导出。
- `failed`: 钉钉接口真实返回失败，例如权限不足、token 失败、正文接口只返回 metadata 或返回 403。

最少信息：

- 只判断“缺什么”：无需任何环境变量。
- 验证身份和知识库：需要 `DINGTALK_APP_KEY`、`DINGTALK_APP_SECRET`、`DINGTALK_CORP_ID`、`DINGTALK_OPERATOR_ID`。
- 标记真实手机入口验收：还需要 `DINGTALK_MOBILE_ENTRY_VERIFIED=1` 或 `--mobile-entry-verified`。
- 验证正文下载：还需要 `DINGTALK_DOC_IDS` 和 `DINGTALK_DOC_CONTENT_URLS`。

边界：`manual:import` 可在报告中显示 fallback 可用，但不会把 OpenAPI 正文下载标记为通过。

### `auth:probe`

验证凭证并探测配置的文档/知识库接口。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js auth:probe
```

成功标准：

- `access_token` 获取成功。
- `diagnostics.json` 记录 token 结果和 probe 返回。

注意：probe 成功只表示该接口可访问，不表示已经能下载文档全文。

### `whoami`

记录当前配置的 `operatorId` / `unionId`，用于确认 CLI 后续会以哪个身份探测。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js whoami --operator-id <ding-user-id>
```

服务端不能仅凭 `AppKey` / `AppSecret` 推导当前登录人，必须通过 H5 免登或管理员提供 `userId`。

### `identity:server`

启动本地 H5 免登辅助页。页面在钉钉 H5 微应用容器中调用 JSAPI 获取 `authCode`，后端用 `authCode` 换当前登录人的 `userId`，输出可直接复制的 `DINGTALK_OPERATOR_ID`。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js identity:server --corp-id <ding-corp-id> --host 0.0.0.0 --port 8787
```

启动后终端会打印：

- `DingTalk H5 identity helper is listening at ...`
- `Candidate access URL: http://127.0.0.1:8787/`
- `Candidate access URL: http://<局域网IP>:8787/`

手机钉钉验收优先使用局域网 URL，例如 `http://192.168.1.8:8787/`。手机和电脑必须在同一网络；如果企业 H5 地址要求 HTTPS 或外网可访问，需要用公司允许的内网代理、HTTPS 隧道或临时测试域名映射到本机服务。

页面能力：

- 显示推荐访问 URL。
- 点击 `Get DingTalk userId` 获取当前登录人 `userId`。
- 成功后显示 `$env:DINGTALK_OPERATOR_ID = "..."`。
- 点击 `Copy DINGTALK_OPERATOR_ID` 可复制 PowerShell 设置命令。
- 页面内列出常见错误诊断。
- 明确提示 `workspaces:list` 成功不等于文档全文下载成功。

常见失败：

- `DingTalk JSAPI is unavailable`: 页面不是在钉钉 H5 容器里打开，或微应用地址/JSAPI 安全域名未配置正确。
- `authCode is required`: 前端没有拿到免登码，通常是 corpId、H5 容器或 JSAPI 配置问题。
- `AccessDenied` / `Forbidden`: 应用免登或用户信息接口权限未开通。
- 手机打不开页面：检查手机与电脑网络、Windows 防火墙、端口 `8787`、是否必须 HTTPS。

### `workspaces:list`

读取钉钉 Wiki/知识库工作区列表。需要 `DINGTALK_OPERATOR_ID`。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js workspaces:list --output-dir data/dingtalk-docs/live-permission
```

成功标准：

- `diagnostics.json` 中 `accessToken.ok = true`。
- `diagnostics.workspaces.count` 是数字。
- 没有 `listWikiWorkspaces` 权限错误。

失败判断：

- `DINGTALK_OPERATOR_ID is required`: 还没有拿到 `userId`。
- `MissingoperatorId`: `operatorId` 没传入或环境变量未生效。
- `Wiki.Workspace.Read`、`AccessDenied`、`Forbidden`: 应用权限或当前用户对知识库的访问权限不足。

边界：能列工作区只证明 `Wiki.Workspace.Read` 链路可用，不证明能下载文档正文。

### `docs:list`

通过已配置的搜索/列表接口检索文档。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js docs:list --search-urls "https://api.example.test/search?keyword={keyword}"
```

当前钉钉文档搜索接口需要以企业实际开通的 OpenAPI 为准，所以此命令必须配置 `DINGTALK_DOC_SEARCH_URLS` 或 `--search-urls`。

### `docs:download`

通过已确认的正文接口模板按文档 ID 下载正文。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js docs:download --doc-ids "doc-1,doc-2" --content-urls "https://api.example.test/docs/{docId}"
```

成功标准：

- `index.json` 中有文档记录。
- `documents/<docId>.md` 包含正文，不只是链接或空模板。
- `documents/<docId>.json` 保留来源链接和元数据。

失败判断：

- `No document content URL template configured`: 未配置正文接口。
- `DINGTALK_DOC_CONTENT_URLS is not configured`: 当前只能探测身份/权限，不能下载全文。
- 单篇 403/权限错误：当前应用或用户不能读该文档正文。

边界：正文下载必须依赖真实可用的钉钉正文/导出接口或显式配置的 `DINGTALK_DOC_CONTENT_URLS`。不能把 `workspaces:list` 成功等同于全文下载成功。

### `manual:import`

当正文接口未确认、权限不足或只能人工导出时，导入本地 Markdown/text，并保留原始钉钉链接。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js manual:import `
  --source-files "exports/culture.md" `
  --doc-links "https://alidocs.dingtalk.com/document/preview?dentryKey=xxx"
```

该命令不需要 `AppKey` / `AppSecret`。输出的 `diagnostics.json` 会记录 `fallback.mode = manual-markdown-import`。

边界：`manual:import` 可以支撑本地知识库建设，但不能证明钉钉 OpenAPI 已具备正文下载能力。

### `obsidian:sync`

把 `data/dingtalk-docs` 中已保存的 Markdown 同步到 Obsidian vault。

```powershell
& $node tools/dingtalk-doc-fetcher/cli.js obsidian:sync `
  --output-dir data/dingtalk-docs `
  --obsidian-vault "C:/Users/zqf/Documents/知识库/醉清风企业文化"
```

该命令不需要钉钉凭证，只同步已有本地结果。

## Output

默认输出目录为 `data/dingtalk-docs/`：

- `index.json`: 文档索引。
- `diagnostics.json`: 凭证、身份、权限和降级诊断。
- `errors.json`: 失败项，单篇失败不影响批量继续。
- `documents/<docId>.json`: 单篇元数据。
- `documents/<docId>.md`: 单篇 Markdown 正文。

## Verification

钉钉链路测试：

```powershell
& $node --test tests/dingtalk-fetcher.test.js tests/dingtalk-cli-fallback.test.js tests/dingtalk-live-verify.test.js
```

真实外部验收顺序：

1. `doctor` / `live:verify`: 先看报告缺什么。
2. `identity:server`: 手机钉钉 H5 里拿到 `DINGTALK_OPERATOR_ID`。
3. `workspaces:list`: 用真实 `operatorId` 验证知识库权限。
4. `docs:download`: 在真实正文/导出接口确认后下载全文。
5. `manual:import`: 正文接口暂不可用时导入人工 Markdown。
