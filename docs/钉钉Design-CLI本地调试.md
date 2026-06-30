# 钉钉 Design CLI 本地 H5 调试

本文只覆盖 DingTalk Design CLI 的本地 H5 模拟调试能力，不覆盖钉钉文档抓取 CLI，也不能替代真实手机钉钉上线验收。

## 当前接入范围

- 固定调试页面：`http://127.0.0.1:3000/learn`
- 管理端仍是：`http://127.0.0.1:3000/admin`
- DingTalk H5 模拟器命令：`ding dev web --targetH5Url http://127.0.0.1:3000/learn`
- 本地调试 CORS：仅在 `DINGTALK_H5_DEBUG=1` 时启用

## 前置条件

1. 本机已安装 DingTalk Design CLI，并且命令行可运行：

```powershell
ding --version
```

2. 如果提示找不到 `ding`，请按钉钉官方 DingTalk Design CLI 文档安装。当前项目不会自动联网安装 CLI。

3. 不要把真实 `miniAppId`、token、appSecret、corpId 写进 `ding.config.json`、`.env`、日志或报告。

## 本地调试步骤

打开第一个终端，启动带钉钉调试 CORS 的 Next 本地服务：

```powershell
pnpm dev:dingtalk
```

如果使用 npm：

```powershell
npm run dev:dingtalk
```

打开第二个终端，启动 DingTalk H5 本地模拟器：

```powershell
pnpm ding:h5
```

等价原生命令：

```powershell
ding dev web --targetH5Url http://127.0.0.1:3000/learn
```

## CORS 配置

`next.config.mjs` 中的调试 headers 只在环境变量 `DINGTALK_H5_DEBUG=1` 时启用，覆盖路径：

- `/learn`
- `/learn/:path*`
- `/_next/:path*`
- `/api/:path*`
- `/favicon.ico`

默认 `pnpm dev` 和 `pnpm preview:dev` 不启用这组 headers，避免把本地 H5 模拟器调试配置混入普通开发入口。

## 不能替代的验收项

DingTalk Design CLI 本地模拟器只能用于本地页面和常用 JSAPI 调试，不能证明以下事项已经通过：

- 真实手机钉钉工作台入口可访问
- H5 微应用 HTTPS / 局域网访问策略通过
- 钉钉免登拿到真实用户身份
- `DINGTALK_OPERATOR_ID` 已验证
- 知识库权限和正文下载已经通过
- 生产发布、上传、预览码、版本审核已经完成

真实上线验收仍需按 `docs/钉钉真实验收操作包.md` 和 `docs/钉钉权限验收清单.md` 执行。

## 当前阻断

如果 `ding --version` 不可用，则只能完成项目侧配置，无法在本机实际启动 DingTalk H5 模拟器。安装 CLI 后无需改业务代码，直接运行：

```powershell
pnpm dev:dingtalk
pnpm ding:h5
```
