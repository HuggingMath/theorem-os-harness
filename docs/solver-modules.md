# 求解模块与验收

> [!NOTE]
> 当前生产运行的单智能体与团队证明流程以 [Codex Skill 与协作运行时](codex-skill-runtime.md) 为主；下文的 `M1–M5` 接口仅作为 `runSolver` 内部程序化扩展点与历史兼容边界保留。

[`runSolver(args, root, customModules)`](../src/solver/run.ts) 接收一组带版本号的求解模块。要试验一种策略，从 `directSolverModules` 复制默认配置，替换目标接口并更新模块版本。宿主把配置写入运行身份，在恢复时核对 `methodDigest`。策略变化后应新建运行。[接口定义](../src/solver/modules/runtime.ts) · [版本与摘要](../src/solver/modules/moduleIdentity.ts)

## 模块边界

| 模块 | 接口 | 输入和结果 |
| --- | --- | --- |
| [M1 执行](../src/solver/modules/execution.ts) | `open`、`execute` | 打开会话，执行一轮求解。智能体将证明和研究笔记写入工作树。 |
| [M2 证据](../src/solver/modules/evidence.ts) | `check` | 按冻结的题面、提交和环境检查候选，返回与源码及原始目标绑定的回执。 |
| [M3 搜索](../src/solver/modules/search.ts) | `select`、`retry` | 根据可用操作、剩余预算和失败原因决定继续、重试或停止。 |
| [M4 上下文](../src/solver/modules/context.ts) | `build` | 组装任务、原始目标、Lean 诊断和可选资料，记录纳入和省略的内容。 |
| [M5 组织](../src/solver/modules/moduleIdentity.ts) | `version` | 保留已有运行的分工策略版本。新团队由 Codex Lead 分工。 |

[研究循环](../src/solver/research.ts)根据运行模式选择上下文。精简的 Skill 会话走 [`buildSkillResearchContext`](../src/solver/skillResearchContext.ts)。修改 M4 时，先核对实验使用的路径。

[离线回放](../scripts/mathematics/runExample.ts)中的 `replayModules()` 只替换 M1 的会话入口。它依次写入两份预设证明，沿用正常的 Lean 检查和独立验收。执行[回放示例](../examples/getting-started/README.md)后，检查两次 `proof_checked` 事件和结果文件中的 `evaluator`。

## 从候选证明到整题通过

1. [宿主](../src/solver/problem.ts)固定原始声明、允许编辑的文件、起始提交和 Lean 环境。团队共用本次运行的工作树，Lead 为每个文件指定一名写者。[团队协作](../research/PROTOCOL.md)
2. 写入停止后，宿主核对修改范围，保存候选提交。Lean 诊断和未解目标可供下一轮使用。[候选保存](../src/solver/skillProofLifecycle.ts) · [错误反馈](../src/solver/feedback.ts)
3. [S1 归档](../src/solver/archive.ts)记录源码版本、检查点、失败和累计用量。检查超时时保留候选，恢复时核对输入再决定是否重检。[检查超时](../src/solver/verificationCheckpoint.ts)
4. 原始目标全部通过后，[S3 验收](../src/solver/evaluation.ts)在任务工作区复核选中的提交、源码摘要和全部声明，按题目配置使用宿主 Lean 检查、官方比较器或外部评测命令。通过时报告写入 `evaluated_passed`。[评测与结果](usage.md#验证与结果)

单人会话还可以提交辅助声明，由宿主按完整类型独立检查。回执中的 `originalProblemAcceptance: "not-assessed"` 表示整题仍待验收。跨运行复用前，宿主需要在消费方的环境中重新检查该声明。[声明回执](codex-skill-runtime.md#independent-declaration-artifacts) · [定理知识库](theorem-knowledge.md)

## 局部检查与数学工具

- `check-lean` 提供源码诊断。`--context` 和 `--type` 可以预检声明类型，加 `--expression` 可以核对具体应用。`elaborated` 只说明表达式在给定上下文中通过类型检查。[命令示例](usage.md#检查-lean-文件和表达式)
- `bun run math check-finite --input examples/finite/old-b1-nine-constraints.json` 对这组布尔约束枚举 256 种赋值，返回 5 个满足赋值。结论只适用于输入的约束。超出枚举上限时返回 `unsupported`。[有限检查器](../src/math/finiteBooleanCheck.ts)
- `kernel-certificate` 为整数区间上的 `box` 或 `witnesses` 声明生成证书。省略 `--workspace` 时只输出计划和 `inputDigest`。写入后须用 Lean 检查所有模块。[证书生成](../src/math/kernelCertificate.ts)
- `DEEPSCIENTIST_MATH_TOOLS_ROOT` 指向带 `manifest.json` 和 `bin/` 的目录。清单摘要参与环境校验。把命令、输入和输出写入 `RESEARCH.md`，再用 Lean 证明所需结论。[数学工具与样例](math-tools/README.md)

## 复用库模块

`library-pack extract` 从已保存的运行提取模块，移除原题声明及依赖它们的声明。`library-pack upstream` 从本地仓库的指定提交复制上游文件。`library-pack inspect` 列出包摘要、声明数和外部导入。[库包实现](../src/math/libraryPacks.ts)

允许本地库包时，用 `bootstrap-lean-eval --library-pack PACK` 安装。宿主检查文件冲突、依赖摘要和导入闭包，冻结 `Submission/Library/` 下的模块。求解器可导入这些模块。检查失败、超时或包含 `sorry` 时，查看 `library-pack-diagnostics.json`。由宿主管理发布版本的环境使用[宿主配置](LIBRARY-HOST-CONFIG.md)和[库目录](library-catalog.md)。

## 扩展可编辑文件

LeanEval 题目可在引导时配置 `--certificate-slots N` 或 `--theory-modules M`，取值均为 1 至 64。前者为内核证书预留分块文件，`Kernel.lean` 由宿主冻结。后者在 `Submission/Theory/` 中预留模块，声明须放在 `Submission.Theory` 命名空间中。模块间的导入须保持无环。[证书槽位](../src/math/certificateSlots.ts) · [理论模块](../src/math/theoryModules.ts)

若重新引导同一题只增加可编辑文件，保留原有文件的约束、目标、题目契约和受信任文件。用新的输出路径和 `--continuation-source-run` 初始化运行。新增文件从新基线开始，可复用的声明会重新检查。[继续研究](usage.md#4-恢复运行)

旧任务图、角色调度和条件证明的字段说明见[原版模块协议](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/docs/solver-modules.md)。
