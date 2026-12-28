<div align="center">
  <p><a href="./README.md" lang="en">English</a> · 简体中文</p>
  <h1>TheoremOS Harness</h1>
  <p><strong>开源 Lean 4 定理证明运行框架 —— 单智能体与研究团队协同，零信任内核独立验收。</strong></p>
  <p>
    <a href="#demo-video">1 分钟演示</a> ·
    <a href="https://app.huggingmath.com/">在线工作台</a> ·
    <a href="https://theoremos.huggingmath.com/archive.html">证明档案</a> ·
    <a href="#quick-start">快速开始</a> ·
    <a href="./docs/README.md">文档导航</a>
  </p>
  <p>在 QQ 搜索群号 <strong>1138210859</strong>，加入 TheoremOS 中文交流群，一起讨论 Lean 4 和 AI 辅助证明。</p>
  <p>
    <a href="https://github.com/HuggingMath/theorem-os-harness"><img alt="GitHub stars" src="https://img.shields.io/github/stars/HuggingMath/theorem-os-harness?style=flat&amp;labelColor=292524&amp;color=1e3a5f"></a>
    <a href="https://github.com/HuggingMath/theorem-os-harness/actions/workflows/verify.yml"><img alt="Verify TheoremOS CI" src="https://img.shields.io/github/actions/workflow/status/HuggingMath/theorem-os-harness/verify.yml?branch=main&amp;style=flat&amp;labelColor=292524&amp;label=CI"></a>
    <a href="./examples/README.md"><img alt="Lean 4.37.1" src="https://img.shields.io/badge/Lean-4.37.1-2f6f56?style=flat&amp;labelColor=292524"></a>
    <a href="./LICENSE"><img alt="License AGPL-3.0-only" src="https://img.shields.io/badge/license-AGPL--3.0--only-c95633?style=flat&amp;labelColor=292524"></a>
    <a href="https://westlakenlp.com/"><img alt="WestlakeNLP Lab" src="https://img.shields.io/badge/Lab-WestlakeNLP-1e3a5f?style=flat&amp;labelColor=292524"></a>
  </p>
</div>

<br>

**从 Lean、TeX 或自然语言发起、检查并续跑形式化证明探索。** 每次运行在独立 Git 工作树中固定原始声明与研究 Skill，通过检查点保存候选提交与 Lean 诊断，并仅在宿主对全部原始目标独立复核通过后记为解决。

> [!NOTE]
> 本仓库（`AGPL-3.0-only`）包含 **CLI、Codex 智能体求解运行时、独立验收器与工作台后端**。
> 前端客户端、产品官网与 29 条公开证明档案维护于 [`HuggingMath/TheoremOS`](https://github.com/HuggingMath/TheoremOS)（通过 `frontend-revision` 锁定构建版本）。

---

<a id="verified-proof-highlights"></a>
<a id="lean-eval-and-public-records"></a>
<a id="核心验证记录"></a>

## 核心验证成果

- **IMO 2026（`6/6`，15/15 原始目标）** — 共享固定形式化上的本地零 `sorry` Lean 内核通过记录（`official: false`）→ [逐题对比与验收证据](./examples/imo2026/RESULTS.md)
- **Lean-Eval 官方通过回执** — 含提交链接、所用系统与完整来源记录 → [通过记录](./accepted/README.md) · [Dimitrov 复核包](./examples/dimitrov/README.md)
- **OpenAI Math 档案** — 固定题面上的本地 Lean 核验与完整研究轨迹（`official: false`）→ [OpenAI Math 记录](./research/openai-math/) · [全部示例](./examples/README.md)

<a id="demo-video"></a>

> 🎬 **[观看 1 分钟演示](https://github.com/user-attachments/assets/57562769-aa15-474c-87ff-73265f097ec8)** · **[本地部署网页工作台](./docs/web-workbench.md)**

---

<a id="quick-start"></a>
<a id="快速开始"></a>

## 快速开始（免 API Key 本地回放）

用两份预设 Lean 4.37.1 证明回放康托尔定理（第 1 份因谓词次序颠倒被 Lean 拒绝 → 第 2 份修正通过 → 宿主独立复核报告 `evaluated_passed`），**无需模型密钥**。

*需 Linux 环境及 Git、Node.js 22+、Bun、Python 3、`util-linux`、Elan 与开启 `user_namespaces` 的 Bubblewrap；macOS / Windows 用户可在 WSL2 或 Linux 虚拟机中运行，或直接体验 [在线工作台](https://app.huggingmath.com/)。*

```bash
git clone --depth 1 https://github.com/HuggingMath/theorem-os-harness.git && cd theorem-os-harness
bun install --frozen-lockfile
elan toolchain install leanprover/lean4:v4.37.1
bun run math doctor --lean-only

# 选择仓库外尚未使用的目录
export THEOREMOS_REPLAY="$PWD/../theorem-os-runs/first-replay"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math example replay --dir "$THEOREMOS_REPLAY"
bun run math inspect --run "$THEOREMOS_REPLAY/result.json"
# proof_checked: passed=false -> passed=true  |  宿主复核: evaluated_passed
```

[对照两份证明](./scripts/mathematics/proofReplay.ts) · [查看回放文件](./examples/getting-started/README.md)

---

<a id="runtime"></a>
<a id="modules"></a>

## 运行架构与机制

```mermaid
flowchart LR
  A["固定题面与 Lean 环境"] --> B["单智能体或 Codex 团队"]
  B -->|"在独立工作树编辑候选证明"| C["本地 Lean 诊断"]
  C -->|"错误反馈与未解目标"| B
  B -->|"写者停止并冻结源码"| D["宿主独立复核"]
  D --> E["验收证明与可复用产物"]
```

- **固定题面与研究 Skill** — 在独立 Git 工作树中固定原始 Lean 声明、可编辑文件、`Lean 4.37.1` 工具链与 `.agents/skills/theoremos-research`。
- **单智能体或 Codex 协作团队** — 支持单会话（`--workers 1`）或由 Lead 组织的多智能体团队（`--agent-team 2–8`，单文件单写者），支持人工审批首轮路线（`--plan-approval`）、角色分工及自定义 Agent/Skill 专家卡片（[协作机制](./docs/codex-skill-runtime.md)）。
- **形式化与草稿反例检查** — 将自然语言或 TeX 转为 Lean 4，提供独立的题意核对与 Lean 草稿反例审查（[形式化流程](./docs/formalization.md) · [题意核对](./docs/formalization-fidelity.md)）。
- **检查点续跑与独立内核验收** — 持久化候选提交、诊断与用量以支持 `--resume` 断点续跑；写者退出后由宿主对照原题面独立复核全部目标，通过后写入 `evaluated_passed`（[验收实现](./src/solver/evaluation.ts) · [数学库目录](./docs/library-catalog.md) · [定理知识库](./docs/theorem-knowledge.md)）。

如需了解程序化求解器接口与宿主验收细节，见 [`docs/solver-modules.md`](./docs/solver-modules.md)。

---

<a id="lean-task"></a>

## 求解自己的题目

- **自然语言或 TeX**：通过 [网页工作台](./docs/web-workbench.md) 提交；选择「先审路线再开工」可在启动证明前核对形式化陈述并审批首轮路线（[形式化流程](./docs/formalization.md) · [题意核对](./docs/formalization-fidelity.md)）。
- **Lean 题面**：在仓库外准备只用标准库的 `Problem.lean`（命名待证定理）和 `task.md`，使用 Codex CLI `0.180.0` 初始化并运行（[Codex 配置](./docs/codex-skill-runtime.md#codex-configuration)）：

```bash
export THEOREMOS_CASE="/absolute/path/to/my-problem"
bun run build --state-root "$THEOREMOS_CASE/build-state"
bun run math bootstrap-lean-task \
  --source "$THEOREMOS_CASE/Problem.lean" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --environment standard \
  --workspace "$THEOREMOS_CASE/workspace"

# 将 THEOREMOS_MANIFEST 设为 `bun run build` 输出的 buildManifestRef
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

- **先做预检**：在命令末尾加 `--startup-only --check-statement`，状态变为 `prepared` 后替换为 `--resume` 开始求解。
- **团队审批路线**：将 `--workers 1` 改为 `--agent-team 4 --plan-approval`（[查看与审批路线](./docs/usage.md#5-查看研究状态与审批路线)）。
- **中断续跑**：执行 `bun run math inspect --run "$THEOREMOS_CASE/result.json"`，保留 `result.json.runtime/` 并加 `--resume` 重跑原命令（[恢复运行](./docs/usage.md#4-恢复运行)）。

<details>
<summary><b>展开查看网页工作台界面截图</b></summary>
<br>
<a href="https://app.huggingmath.com/">
  <img src="./docs/assets/workbench-desktop.png" alt="TheoremOS 网页工作台的题目输入与研究配置" width="100%">
</a>
</details>

---

## 社区、许可与引用

由西湖大学 **[WestlakeNLP 实验室](https://westlakenlp.com/)**（自然语言处理实验室）开源研发。

[贡献指南](./CONTRIBUTING.zh-CN.md) · [适合首次参与的问题](https://github.com/HuggingMath/theorem-os-harness/labels/good%20first%20issue) · [社区讨论](https://github.com/HuggingMath/theorem-os-harness/discussions) · [官网与公开档案](https://github.com/HuggingMath/TheoremOS)

本项目自有代码采用 **[AGPL-3.0-only](./LICENSE)** 许可证（[第三方软件与题目来源](./NOTICE) · [CITATION.cff](./CITATION.cff)）。

<details>
<summary><b>引用 TheoremOS Harness（BibTeX）</b></summary>

```bibtex
@software{liu2026theoremos_harness,
  author  = {Liu, Zhenhao and {TheoremOS contributors}},
  title   = {TheoremOS Harness},
  year    = {2026},
  note    = {WestlakeNLP, Westlake University},
  url     = {https://github.com/HuggingMath/theorem-os-harness}
}
```

</details>
