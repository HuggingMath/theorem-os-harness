# 参与 TheoremOS 开发

[English](CONTRIBUTING.md) · 简体中文

第一次运行 TheoremOS，请从[中文 README](README.zh-CN.md) 开始。要修改项目，可以先在下表找到负责这部分行为的代码，再按改动范围验证。各子系统的说明见[文档索引](docs/README.md)，运行时边界见 [AGENTS.md](AGENTS.md)。

## 准备开发环境

以下命令从仓库根目录运行。项目固定使用 Bun 1.4.0，CI 同时使用 Node.js 22。

```bash
bun install --frozen-lockfile
```

日常开发可用 `git sparse-checkout set --no-cone '/*' '!/results/' '!/theoremos-review/'` 跳过旧实验和审查快照，用 `git sparse-checkout disable` 恢复完整目录。`git archive` 导出的源码包也会跳过这两处归档。原始记录可从[历史索引](docs/history/README.md)查看。

需要验证真实证明时，再安装 Lean。Linux x86_64 和 aarch64 可用 [install-elan.sh](scripts/install-elan.sh) 安装指定版本的 elan；该脚本不安装默认工具链，Lean 版本应与所查项目或测试夹具保持一致。验证本地改动无需模型密钥，也不应调用真实模型或改全局 Codex 配置。

## 从哪里改起

| 要改的部分 | 入口 |
| --- | --- |
| CLI 与证明运行 | [CLI 入口](bin/math.ts)、[求解器](src/solver/)。从 [run.ts](src/solver/run.ts) 看运行生命周期，从 [evaluation.ts](src/solver/evaluation.ts) 看最终验收。 |
| 数学服务与模型连接 | [src/math/](src/math/) 负责形式化、检索和检查；[src/runtime/](src/runtime/) 连接模型。 |
| 网页工作台 | [apps/web/](apps/web/) 包含可选的服务端，客户端由[产品仓](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/apps/web/client)维护。CLI 和数学服务必须能独立运行。 |
| 官网 | 源码和构建说明在[产品仓](https://github.com/HuggingMath/TheoremOS/tree/main/frontend)。 |
| 测试 | 后端测试在 `tests/`，浏览器测试在[产品仓](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/e2e)。 |
| 研究与证明工具 | [skills/](skills/) 存放固定的研究指令，[resources/](resources/) 存放证明环境和数学库输入，[research/](research/) 存放团队协议和公开的 OpenAI Math 记录。[examples/](examples/) 里有运行实例与基准适配。 |

## 怎样验证改动

[CI](.github/workflows/verify.yml) 运行 `verify`、`verify-research-workflows` 和原生 Lean 测试 `verify-solver`（4.34.1、4.36.0、4.37.1）。修改必需作业名称或 Lean 版本矩阵时，同步更新 [main 的分支规则](https://github.com/HuggingMath/theorem-os-harness/rules?ref=refs%2Fheads%2Fmain)。

开发时先跑就近的测试，例如 `bun x vitest run tests/webOperations.test.ts`。提交代码前运行：

```bash
bun run check
```

`bun run check` 先在 Harness 仓库中检查文档、代码格式和 TypeScript 类型，再加载 `frontend-revision` 指定的前端，检查工作台和官网的类型并运行 Vitest。完整测试包含浏览器和原生 Lean 场景。要限定 Vitest 的范围，可追加测试路径，例如 `bun run check -- tests/webOperations.test.ts`。

只改文档时运行 `bun run check:docs`，追加 Markdown 路径可单独检查一页。脚本检查 Markdown 和 HTML 中的本地链接、图片及 Markdown 章节锚点。外部网址需另行核对。运行 `bun run format` 可按 [Prettier 配置](.prettierrc.json) 格式化 [package.json](package.json) 列出的源码。

| 改动范围 | 额外验证 |
| --- | --- |
| CLI 或求解运行时边界 | 运行受影响的测试，并执行 `bun run build` 构建独立 CLI。 |
| 依赖真实 Lean 的求解可靠性 | `bun run test:solver-reliability`。Lean 版本和 Linux 隔离环境要求见 [CI](.github/workflows/verify.yml) 中的 **verify-solver** 作业。 |
| 网页工作台行为 | 用 `bun run build:web` 构建，再跑对应的 Playwright 场景，例如 `bun run test:web-login`。缺少浏览器时运行 `bunx playwright install chromium`。 |
| 官网 | 执行 `bun run build:site` 和[目录数据检查](docs/website.md)。 |

扩展浏览器测试在手动触发或上游工作流要求全量检查时运行。新增场景放在[产品仓](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/e2e)，再更新 `frontend-revision` 指向对应提交。

## 哪些文件需要原样保留

- 保留公开归档的路径和文件内容：`accepted/`、`submitted/`、`in-progress/`、`results/`、`theoremos-review/`。已有证明、研究笔记和运行记录是历史证据；历史文档中的路径和版本号也应保留原貌。
- 保留测试夹具、截图和 `examples/knowledge-reuse/` 中的证据。格式化生成文件或夹具前请核对[忽略清单](.prettierignore)。

做维护时，先在隔离环境复现，再修正通用机制。未经明确授权，不得直接指导正在求解的研究者、改证明与责任分配、改进度或替题目提交。不要将凭据放进提交。

## 安全问题与升级

发现疑似漏洞时，请按[安全问题报告说明](SECURITY.md#私下报告安全问题)私下联系。

升级前可在 [GitHub Releases](https://github.com/HuggingMath/theorem-os-harness/releases) 查看已发布的标签。工作台部署和回滚见[运维指南](docs/web-operations.md)。
