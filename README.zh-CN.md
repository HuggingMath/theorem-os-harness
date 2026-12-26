<div align="center">
  <h1>TheoremOS Harness</h1>
  <p><strong>用单个智能体或研究团队编写、检查和续跑 Lean 4 证明</strong></p>
  <p>
    由<a href="https://www.westlake.edu.cn/">西湖大学</a> <a href="https://westlakenlp.com/"><strong>WestlakeNLP 实验室</strong></a>开源研发
  </p>
  <p>
    <a href="./README.md" lang="en">English</a> · 简体中文
  </p>
  <p>
    <a href="#demo-video">1 分钟演示</a> ·
    <a href="https://theoremos.huggingmath.com/archive.html">浏览证明档案</a> ·
    <a href="https://app.huggingmath.com/">在线工作台</a> ·
    <a href="#quick-start">快速开始</a> ·
    <a href="#runtime">求解机制</a> ·
    <a href="#lean-task">求解自己的题目</a> ·
    <a href="#modules">扩展 Harness</a> ·
    <a href="#verified-proof-highlights">验收记录</a> ·
    <a href="./docs/README.md">文档导航</a> ·
    <a href="./CITATION.cff">引用本项目</a>
  </p>
  <p>
    <a href="https://github.com/HuggingMath/theorem-os-harness/actions/workflows/verify.yml"><img alt="Verify TheoremOS CI" src="https://img.shields.io/github/actions/workflow/status/HuggingMath/theorem-os-harness/verify.yml?branch=main&amp;style=flat&amp;labelColor=292524&amp;label=CI"></a>
    <a href="./examples/README.md"><img alt="Lean 4.37.1" src="https://img.shields.io/badge/Lean-4.37.1-2f6f56?style=flat&amp;labelColor=292524"></a>
    <a href="./LICENSE"><img alt="License AGPL-3.0-only" src="https://img.shields.io/badge/license-AGPL--3.0--only-c95633?style=flat&amp;labelColor=292524"></a>
  </p>
  <br>
  <a href="https://app.huggingmath.com/">
    <img src="./docs/assets/workbench-desktop.png" alt="TheoremOS 网页工作台的题目输入与研究配置" width="100%">
  </a>
</div>

TheoremOS Harness 接受 Lean 文件、自然语言或 TeX 题目。每次运行都会固定原题，建立独立的 Git 工作树，保存候选证明和 Lean 诊断。宿主对照原题逐一复核全部目标，通过后才把整题记为已解决。[验收实现](./src/solver/evaluation.ts)

本仓库维护 TypeScript CLI、求解器、验收器和工作台后端。浏览器客户端、官网与公开证明档案由 [HuggingMath/TheoremOS](https://github.com/HuggingMath/TheoremOS) 维护。构建所用的前端版本由 `frontend-revision` 指定。

<a id="demo-video"></a>

[观看 1 分钟演示](https://github.com/user-attachments/assets/57562769-aa15-474c-87ff-73265f097ec8) · [本地部署工作台](./docs/web-workbench.md)

<a id="quick-start"></a>

## 快速开始

用两份预设证明回放康托尔定理。两个目标分别排除从原集合到幂集的满射，以及从幂集到原集合的单射。每次回放都用新目录，只需 Lean 标准库，无需模型密钥。请在 Linux 上安装 Git、Node.js 22 及以上版本、Bun、Python 3、util-linux、Elan 和 Bubblewrap，并启用用户命名空间。

```bash
git clone https://github.com/HuggingMath/theorem-os-harness.git
cd theorem-os-harness
bun install --frozen-lockfile
elan toolchain install leanprover/lean4:v4.37.1
bun run math doctor --lean-only

# 选择仓库外尚未使用的目录。
export THEOREMOS_REPLAY="$PWD/../theorem-os-runs/first-replay"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math example replay --dir "$THEOREMOS_REPLAY"
bun run math inspect --run "$THEOREMOS_REPLAY/result.json"
```

第一份证明在应用单射性时颠倒了两个谓词的次序，Lean 报告类型不匹配。第二份修正了次序。两次 `proof_checked` 事件的 `passed` 应依次为 `false`、`true`。宿主独立复核两个原始目标后，`inspect` 显示 `evaluated_passed`。[对照两份证明](./scripts/mathematics/proofReplay.ts) · [查看回放文件](./examples/getting-started/README.md)

<a id="runtime"></a>

## 求解机制

![Lean 将诊断和未解目标反馈给下一轮求解。宿主依据原始声明和固定的 Lean 环境独立复核选中的提交。](./docs/assets/harness-architecture.zh-CN.svg)

单人模式（`--workers 1`）由一个智能体在同一会话中逐步求证。团队模式由 Codex Lead 按文件分工，成员共用工作树，同一时间每个文件只有一名写者。默认团队上限为 4 人，包含 Lead。[协作方式](./docs/codex-skill-runtime.md)

宿主在 S1 检查点保存候选提交、诊断和用量，最后由 S3 独立复核选中提交的全部原始目标。在回放目录里，可将 `workspace/generated/problem/Submission.lean` 与 `result.json` 中的 `solution_commit` 和 `evaluator` 对照。`summary.json` 记录 `modelInvoked: false` 和 `official: false`。[验收步骤](./docs/solver-modules.md#从候选证明到整题通过)

<a id="lean-task"></a>

## 提交自己的题目

**自然语言或 TeX**。工作台在题面编译通过后即可启动证明，后台审核会核对陈述与原文。选「先审路线再开工」可在证明前核对题面并批准团队的首轮路线。[形式化流程](./docs/formalization.md) · [题意核对](./docs/formalization-fidelity.md)

**Lean 题面**。在仓库外准备只用标准库的 `Problem.lean` 和说明证明要求的 `task.md`。为待证定理命名。从仓库根目录执行以下命令，生成新的 `workspace` 目录。

```bash
export THEOREMOS_CASE="/absolute/path/to/my-problem"
bun run build --state-root "$THEOREMOS_CASE/build-state"
bun run math bootstrap-lean-task \
  --source "$THEOREMOS_CASE/Problem.lean" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --environment standard \
  --workspace "$THEOREMOS_CASE/workspace"
```

安装 Codex CLI 0.180.0，把 `THEOREMOS_MANIFEST` 设为构建输出的 `buildManifestRef`，填入已认证的配置目录和服务商支持的模型 ID。下面的命令使用单人模式，最多求解 3 轮，跳过验收后的自动讲解。[Codex 配置](./docs/codex-skill-runtime.md#codex-configuration)

```bash
export THEOREMOS_MANIFEST="/absolute/path/to/manifest.json"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math run \
  --build-manifest "$THEOREMOS_MANIFEST" \
  --workspace "$THEOREMOS_CASE/workspace" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --output "$THEOREMOS_CASE/result.json" \
  --harness-profile /path/to/authenticated-codex-profile \
  --model your-model-id \
  --workers 1 --max-turns 3 --no-explanations
```

- 先预检时，在命令末尾加上 `--startup-only --check-statement`。状态为 `prepared` 后，将这两个参数换成 `--resume` 开始求解。
- 团队需要先审路线时，在新任务中把 `--workers 1` 换成 `--agent-team 4 --plan-approval`。[查看与审批路线](./docs/usage.md#5-查看研究状态与审批路线)
- 求解中断后，执行 `bun run math inspect --run "$THEOREMOS_CASE/result.json"` 查看检查点。保留 `result.json.runtime/` 目录，沿用原求解命令并加上 `--resume`。[预算与恢复](./docs/usage.md#4-恢复运行)

<a id="modules"></a>

## 扩展 Harness

`runSolver(args, root, modules)` 接受带版本号的求解模块。回放用 `M1.open` 依次提供两份预设证明。M2 检查候选，M3 决定下一步，M4 组装上下文，M5 记录分工策略的版本。修改策略后更新对应模块的版本号，另开一次运行。恢复时宿主会核对 `methodDigest`。[试改 M4](./examples/components/README.md#调整-m4-的可选上下文) · [模块接口](./docs/solver-modules.md)

<a id="verified-proof-highlights"></a>
<a id="lean-eval-and-public-records"></a>
<a id="核心验证记录"></a>

## 查验证明

- **LeanEval 官方回执**。按题目查看提交来源、所用系统和官方回复。[通过记录](./accepted/README.md)
- **本地 Lean 检查**。按固定题面查看源码、证明目标和验收证据，记录标为 `official: false`。[IMO 2026](./examples/imo2026/RESULTS.md) · [OpenAI Math](./research/openai-math/)
- **本地复验**。按说明运行 [Dimitrov 下界证明](./examples/dimitrov/README.md)，或从[示例索引](./examples/README.md)选择其他题目。

## 贡献与引用

[贡献指南](./CONTRIBUTING.zh-CN.md) · [适合首次参与的问题](https://github.com/HuggingMath/theorem-os-harness/labels/good%20first%20issue) · [社区讨论](https://github.com/HuggingMath/theorem-os-harness/discussions)

本项目自有代码采用 [AGPL-3.0-only](./LICENSE) 许可证。引用时请注明使用的版本或提交。[第三方软件与题目来源](./NOTICE) · [引用信息](./CITATION.cff)
