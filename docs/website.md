# 官网与证明档案

官网和工作台的浏览器源码由 TheoremOS 产品仓维护。Harness 提供证明归档、校验脚本和构建入口。[产品仓](https://github.com/HuggingMath/TheoremOS) · [前端源码](https://github.com/HuggingMath/TheoremOS/tree/main/frontend)

## 本地预览

在 Harness 根目录安装依赖并构建静态网站。

```bash
bun install --frozen-lockfile
bun run build:site
```

打开 `out/site/index.html` 预览首页，打开 `out/site/archive.html` 查看证明档案。首次构建会获取 `frontend-revision` 指定的前端版本。联调本地改动时，把 `THEOREMOS_FRONTEND_DIR` 设为包含 `frontend/` 的产品仓根目录。[构建入口](../scripts/frontend.ts)

## 数据来源

| 内容 | 输入 | 核对方式 |
| --- | --- | --- |
| LeanEval 正式验收 | [已验收证明](../accepted/README.md)和[后续提交](../submitted/README.md) | 以官方回复为准，保留原项目、模型、题目版本和源码归属。 |
| OpenAI Math 本地验收 | [发布数据](../research/openai-math/) | 每条记录绑定原始运行、源码提交、证明摘要、Lean 回执和比较器结果。 |
| 研究快照 | [进度归档](../in-progress/README.md) | 以采集时刻为准，仅展示选定源码和进度。整题通过数只统计有对应验收记录的证明。 |

更新已验收的 OpenAI Math 数据时，把示例路径替换为归档目录。导入器读取原始记录，将通过核对的材料写入 `research/openai-math/`。[导入逻辑](../scripts/import-math-campaign.ts)

```sh
bun run import:math-results /path/to/campaign
bun run build:site
```

构建会核对收录文件的 SHA-256 和验收身份。`out/site/data/catalog.json` 保存索引，`data/sources/<id>.js` 按题加载源码，`data/proofs/<id>/` 保存对应证明包。案例涵盖前身系统、后续续跑与环境迁移，评估当前求解器的通过率需要另行实验。

## 页面与素材

- 中英文页面、样式、证明阅读与回放在[官网源码](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/docs)。产品使用说明和申请表由产品仓直接维护。[产品文档](https://github.com/HuggingMath/TheoremOS/tree/main/docs) · [Issue 模板](https://github.com/HuggingMath/TheoremOS/tree/main/.github/ISSUE_TEMPLATE)
- 更新工作台截图时先构建 `bun run build:web`，再在产品仓的前端环境执行相应脚本。素材与许可证随站点构建产物分发。[截图脚本](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/capture) · [原始设计与素材说明](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/docs/website.md#视觉素材)

## 验证与导出

前端回归测试需要 Playwright Chromium。先检查类型和目录数据，再检查本地页面。导出目录须为新路径。

```bash
bun run typecheck:site
bun run frontend -- bun run test -- tests/siteCatalog.test.ts
bun run test:site
bun run export:site /path/to/new-site-preview
```

[导出脚本](../scripts/export-site-repo.ts)复制生成的网站、`accepted/`、`submitted/` 和目录引用的 `in-progress/` 下的 Lean 源码，检查本机路径、凭据和运行状态。原始会话、检查点、环境文件和完整实验目录须留在发布包之外。在产品仓审核导出文件后再发布。
