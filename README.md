# 员工入职培训系统

面向新人入职第一周的钉钉 H5 学习通关系统。第一版聚焦“内部学习通关系统”：新人从固定入口进入学习地图，按关卡学习醉清风企业文化、品牌业务、做事原则、用户服务和学习协同内容，完成测验后记录进度、分数和通关结果，管理端用于查看学习状态、尝试次数、内容审核状态和需跟进学员。

## 固定预览入口

本地第一版演示入口固定为：

- 新人学习端：`http://127.0.0.1:3000/learn`
- 管理端：`http://127.0.0.1:3000/admin`

启动命令：

```powershell
pnpm dev
```

如果当前 shell 找不到全局 `node`，使用 Codex bundled Node 或项目环境中可用的 Node.js 运行。

## 当前交付状态

已完成本地第一版验收门禁：

- 7 关学习地图和品牌化 UI。
- 关卡材料、资料来源、审核状态和内容覆盖维度。
- 服务端测验评分、attempt 持久化、失败重试、通关解锁。
- 管理端学习进度、分数、尝试次数、内容审核视角。
- 7 关资料证据链，区分 DingTalk live、manual import 和 Obsidian sync。
- 固定 3000 入口检查。

仍不能宣称完成：

- 真实钉钉工作台 live 上线。
- 真实生产服务器上线。
- 业务负责人正式内容签核。
- 生产 release tag。

## 验证命令

常规本地验收：

```powershell
node --test
node scripts/acceptance-audit.cjs
node scripts/local-first-version-check.cjs
```

如果全局 `node` 不在 PATH，可以改用本机可用的 Node.js 绝对路径执行同样脚本。

固定入口检查要求本地服务已在 `127.0.0.1:3000` 启动。

## 主要文档

- `docs/实时预览入口.md`
- `docs/上线验收矩阵.md`
- `docs/GitHub提交与上线门禁.md`
- `docs/总控集成验收剧本.md`
- `docs/第一版交付状态与用户决策清单.md`
- `docs/内容签核记录模板.md`
- `docs/7关资料证据链.md`

## GitHub 状态

当前代码已推送到 GitHub 的 `master` 分支：

```text
https://github.com/Yu-whao/Employee-Onboarding-Training-System.git
```

如果 GitHub 页面默认停留在 `main` / `主要的` 分支，需要切换到 `master` 才能看到完整项目文件。
