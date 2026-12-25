# TheoremOS 运行指南

[文档首页](README.md) · [求解模块](solver-modules.md) · [示例与基准](../examples/README.md)

本文以 IMO 2026 第 3 题为例，介绍环境配置、运行与恢复、路线审批和结果核验。

## 环境诊断与小题示例

第一次使用可先跑[康托尔定理回放](../examples/getting-started/README.md)。准备公开题目时，用 `doctor` 检查本地工具、模型配置、Bubblewrap 权限和项目依赖。

```bash
bun run math doctor
bun run math doctor --network
bun run math doctor --project /absolute/path/to/lean-project
bun run math doctor --lean-only --json
```

`--lean-only` 跳过 Codex 认证检查。默认诊断在本地读取配置，`--network` 额外检查服务商的 HTTP 连通性，省略认证信息。必需项失败时退出码为 1。带外部依赖的题目还需在启动预检时确认 FUSE 挂载可用。

## 手动准备与运行

### 1. 准备环境并构建

| 依赖 | 要求 |
| --- | --- |
| 系统与基础工具 | Linux、Git、Node.js 22+、Bun（仓库指定版本见 [package.json](../package.json)）、`/usr/bin/python3`、util-linux |
| 模型运行时 | 已安装并完成认证的 Codex CLI，且所选模型在当前 provider 中可用 |
| 证明工具链 | Elan、与题目 `lean-toolchain` 匹配的 Lean，以及对应版本的 Mathlib/Lake 依赖 |
| 验证环境 | Bubblewrap（`bwrap`）；只读依赖环境还需要 `squashfuse` 或 `snapfuse`、`fusermount3` 或 `fusermount`、`mksquashfs`，以及可用的 FUSE 挂载权限 |

```bash
git clone https://github.com/HuggingMath/theorem-os-harness.git
cd theorem-os-harness
bun install --frozen-lockfile
bun run build
```

构建生成 `out/main/math-solver.js`，并将 Lean 检查、检索等 CLI 与 Web 共用的 Agent 工具打包到 `out/main/agent-tools/`。运行时传入构建输出中 `buildManifestRef` 对应的绝对路径。清单按哈希校验源码、求解器和工具，修改运行时代码后需重新构建。

源码检出使用 `bun run math`，安装后的命令为 `theorem-os`。通过 `CODEX_HOME` 指向已有认证的 Codex 配置目录。默认路径为 `~/.config/deepscientist/math-sol-codex`，对应本地 Sub2API 网关 `http://127.0.0.1:8080/v1`。使用其他服务商时，按其支持的模型设置 `--model` 和 `--effort`。[Codex 配置](codex-skill-runtime.md#codex-configuration)

### 2. 准备一道公开题目

以下示例使用 IMO2026 Q3，将题目仓库、求解工作区和结果放在项目目录之外：

```bash
export MATH_RUN_ROOT="$PWD/../theorem-os-runs/imo-q3"
mkdir -p "$MATH_RUN_ROOT"

git clone https://github.com/humanfia/imo2026.git "$MATH_RUN_ROOT/benchmark"
git -C "$MATH_RUN_ROOT/benchmark" checkout --detach 834c01f2ecac89b648759b1c95bc6180b0ede149

bun run math bootstrap-imo \
  --repo "$MATH_RUN_ROOT/benchmark" \
  --problem imo2026_q3 \
  --workspace "$MATH_RUN_ROOT/workspace"
```

适配器从固定提交读取公开题目，生成 `Submission.lean`、题目契约与 `active-problem.json`。`--workspace` 必须是新的空目录；支持 `imo2026_q1` 至 `imo2026_q6`。

为生成的 Lean 项目准备依赖。已有兼容缓存时可按[环境配置](#环境配置)指定，否则可在宿主上下载对应依赖与预编译缓存：

```bash
(
  cd "$MATH_RUN_ROOT/workspace/generated/imo2026_q3"
  lake exe cache get
)
```

创建给求解器的任务说明；具体 Lean 声明由题目契约提供：

```bash
cat > "$MATH_RUN_ROOT/task.md" <<'TASK'
Prove every target in the frozen IMO2026 Q3 statement.
Preserve the original declarations, definitions, and protected files.
Write complete Lean proofs in Submission.lean and repair them using compiler feedback.
TASK
```

### 3. 开始求解

将 `MATH_BUILD_MANIFEST` 替换为第 1 步输出的 `buildManifestRef`：

```bash
export MATH_BUILD_MANIFEST="/absolute/path/to/manifest.json"

bun run math run \
  --build-manifest "$MATH_BUILD_MANIFEST" \
  --workspace "$MATH_RUN_ROOT/workspace" \
  --task-file "$MATH_RUN_ROOT/task.md" \
  --agent-team 4 \
  --output "$MATH_RUN_ROOT/result.json"
```

这条命令会调用模型，默认使用 `deepseek-flash` 和 `high` 推理强度。时间、轮次和 Token 默认不限，按需设置 `--max-run-seconds`、`--max-turns` 和 `--max-total-tokens`。成功后自动生成的讲解单独计费，用 `--no-explanations` 可跳过。

首次运行可先加 `--startup-only` 检查环境，配合 `--check-statement` 编译题面。预检创建运行状态。开始求解时移除 `--startup-only` 并加 `--resume`。

### 4. 恢复运行

```bash
bun run math run \
  --build-manifest "$MATH_BUILD_MANIFEST" \
  --workspace "$MATH_RUN_ROOT/workspace" \
  --task-file "$MATH_RUN_ROOT/task.md" \
  --output "$MATH_RUN_ROOT/result.json" \
  --resume
```

`--resume` 沿用题目、构建、环境、模型、团队配置和累计用量。省略 `--effort` 时使用已保存的推理强度，显式设置时须与原值一致。宿主先核对运行身份和待检查的源码，再决定是否需要新的模型请求。

#### 新建运行并附加资料

用 `--continuation-manifest FILE` 把证明源码、笔记、诊断或参考资料附到新运行。任务文件按原文保存。清单示例如下。

```json
{
  "schema": "theorem-os.continuation-input.v1",
  "taskDigest": "TASK_FILE_SHA256",
  "problemReceiptDigest": "FROZEN_PROBLEM_RECEIPT_DIGEST",
  "attachments": [{
    "id": "old-notes",
    "kind": "research-notes",
    "path": "previous/RESEARCH.md",
    "bytes": 39133,
    "sha256": "ATTACHMENT_SHA256",
    "provenance": { "evidence": "recorded-not-replayed", "source": "previous run" }
  }]
}
```

摘要需替换为真实的 64 位十六进制值，字节数也须精确匹配。`taskDigest` 为完整任务文件的 SHA-256，`problemReceiptDigest` 为 `readSolverProblem` 返回的固定题目收据摘要；附件路径相对清单目录解析。`kind` 支持 `proof-source`、`research-notes`、`diagnostics`、`reference`，`provenance` 可省略，缺省按未验证材料处理。`reference` 用于论文、讲义或书籍章节等参考文本，须事先转成 UTF-8 纯文本（PDF 先用 `pdftotext` 等工具转换）；单个附件不超过 16 MB，全部附件合计不超过 64 MB。

宿主校验 UTF-8 内容并生成只读快照。工作树中的 `.lake/continuation.json` 提供读取入口。以下命令中的 `FILE` 和 `DIGEST` 对应本次运行生成的快照和摘要。

```bash
bun run math continuation search --snapshot FILE --sha256 DIGEST --query 'Sylow subgroup' --limit 8
bun run math continuation read --snapshot FILE --sha256 DIGEST --id old-notes --offset 0 --max-bytes 16000
```

用 `--kind` 限定搜索范围。搜索按 BM25 排序，会拆分 `List.Perm.trans`、`ContinuousOn` 等标识符，中文按相邻两个汉字匹配。按命中段落的 `startOffset` 读取原文，再用 `nextOffset` 继续，偏移以 UTF-16 代码单元计。恢复时可省略原清单，重新指定时须匹配已冻结的快照。

#### 从已有运行继续研究

换用新构建时，保留原题工作区、任务、模型与角色配置，指定新输出路径和 `--continuation-source-run`。这个选项与 `--continuation-manifest` 互斥。

```bash
bun run math run \
  --workspace "$MATH_RUN_ROOT/workspace" \
  --task-file "$MATH_RUN_ROOT/task.md" \
  --agent-team 4 \
  --output /runs/continued/result.json \
  --build-manifest "$MATH_BUILD_MANIFEST" \
  --continuation-source-run /runs/previous/result.json
```

宿主固定来源提交，核对题目、任务摘要和源码约束，将草稿与笔记作为参考，重新检查可复用的辅助声明。`--prepare-timeout-seconds` 限制准备和初始化时间。若加 `--startup-only`，宿主先保存零轮检查点，恢复时再检查辅助声明。

也可以先用新构建执行 `run --startup-only`，然后对这个零轮运行执行初始化。

```bash
bun run math continuation-seed \
  --source-run /runs/previous/result.json \
  --run /runs/continued/result.json \
  --build-manifest "$MATH_BUILD_MANIFEST" \
  --timeout-seconds 0
```

初始化完成后，用新运行的参数加 `--resume` 开始求解。中断后重试会复用首次固定的快照。若需要来源运行的最新进度，请在创建快照前让它保存并退出。

对同一题增加证书文件或理论模块时，保留原有文件的约束、题目契约、目标和受信任文件。新增文件从新基线开始。[扩展可编辑文件](solver-modules.md#扩展可编辑文件)

### 5. 查看研究状态与审批路线

```bash
bun run math inspect --run "$MATH_RUN_ROOT/result.json"
bun run math inspect --run "$MATH_RUN_ROOT/result.json" --batch /path/to/batch.json --format json
bun run math inspect --run "$MATH_RUN_ROOT/result.json" --log /path/to/run.log
bun run math inspect --run "$MATH_RUN_ROOT/result.json" \
  --format plan --output "$MATH_RUN_ROOT/plan.json"
```

`inspect` 读取结果或同一路径下的检查点，列出目标、分工、检查回执和当前进度。`--format json` 导出结构化记录。读取历史协作报告也可用此命令。复现旧调度实验时请使用该次运行固定的构建。[历史索引](history/README.md)

使用 `--batch` 时，批次中必须恰好有一个任务与结果文件的绝对路径匹配。也可以用 `--log` 单独指定日志。两项互斥。日志最多读取开头 16 MiB 的完整行，解析问题见 `artifacts.journal`。缺少时间记录时显示 `unknown`，多个记录冲突时显示 `ambiguous`。

如果启动时指定了 `--plan-approval`，请在另一个终端查看首轮路线。核对内容后，把 `VERSION` 换成刚才看到的版本号。

```bash
bun run math inspect --run "$MATH_RUN_ROOT/result.json" --format plan
bun run math edit --run "$MATH_RUN_ROOT/result.json" --approve-plan VERSION
```

等待批准期间暂停解题计时。批准后，Lead 在同一工作树中按批准的路线开始求证。[原生团队协议](codex-skill-runtime.md#agent-organized-proof-writing-team)

### 6. 同时求解多道题

分别准备每题的工作区和任务文件，将原有单题命令的完整参数数组保存到各自的 `launch.json`：

```json
{
  "args": ["bun", "/absolute/path/to/theorem-os-harness/out/main/math-solver.js", "--workspace", "/runs/q1/workspace", "--task-file", "/runs/q1/task.md", "--output", "/runs/q1/result.json", "--build-manifest", "/absolute/path/to/manifest.json", "--agent-team", "4"]
}
```

```bash
bun run math batch \
  --launch /runs/q1/launch.json \
  --launch /runs/q2/launch.json \
  --launch /runs/q3/launch.json \
  --concurrency 2 \
  --output /runs/batch.json
```

默认并发两题。每题使用独立预算和评测，日志位于 `batch.json.logs/`。`batch.json` 中的 `completed` 表示进程正常结束。证明结果请查各题的验收回执。

`--idle-timeout-seconds` 默认为 0。设置正数后，某题日志连续达到该秒数没有增长时会被终止并标为 `stalled`，批次继续处理后续题目。设置时请预留长时间没有日志输出的模型回合。

启动文件可指定 `cwd` 和 `envFile`，相对路径按启动文件所在目录解析。Ctrl+C 会停止派发并通知运行中的求解器保存退出。恢复时，在对应题目的参数中增加 `--resume`，并为新批次指定新的 `--output`。

## 协作方式

用 `--workers 1` 启动单人运行。新建单人运行时，宿主可在调用模型前尝试本地 Lean 策略。若实验要求模型从原题开始写证明，加上 `--no-original-tactics`。

用 `--agent-team N` 设置团队人数上限，含 Lead 在内可设为 2 至 8 人，默认 4 人。Lead 通过 Codex 分配任务，成员在同一工作树里研究和检查证明。每个文件在同一时间只有一名写者。所有写者停止后，宿主冻结候选源码并复核原题。[团队分工](../research/PROTOCOL.md)

## 验证与结果

宿主将检查回执绑定到提交、源码摘要和原始目标。全部目标通过 Lean 内核检查后，宿主集成候选并独立复核原题。最终结果以 `status` 和 `evaluator` 为准。

| 题目 / 评测方式 | 最终验收 |
| --- | --- |
| IMO2026 | 集成后对全部目标重新执行宿主 Lean 内核检查，记录 `official: false` |
| Lean-Eval | 执行独立官方比较器，记录比较结果与对应题目身份 |
| `--evaluator-command` | 使用指定命令作为最终评测，记录 `official: false`；它会覆盖默认评测器 |

| 输出 | 内容 |
| --- | --- |
| `<output>` | 最终结果、评测状态、证明提交、轮次与用量 |
| `<output>.runtime/state.json` | 可恢复状态，包括固定版本、检查反馈和审阅 |
| `<output>.runtime/worktree` | 本次求解的共享工作区 |
| `<output>.runtime/explanations/<language>/*/artifact/` | 每个原始目标的自动讲解 `proof.md` 与审核证据 `informalization.json` |
| 标准输出 | JSON 进度事件 |

预检成功时，`status` 为 `prepared`。求解结束后，`evaluated_passed` 表示整题通过验收，`evaluated_failed` 表示验收未通过。`incomplete`、`limit_reached` 和 `runtime_error` 分别表示证明未完成、运行达到限制或中断、运行出错。

收到 `library_requested` 时，查看 `libraryRequest.request` 中的声明和理由，保存 `libraryRequest.worktree` 中的研究进度。CLI 调用方需准备装有所请求模块的新工作区并启动新运行。网页工作台在剩余预算内自动续跑。[补装数学库](library-catalog.md#在求解过程中补装)

报告结果时注明题目版本、预算、评测方式和续跑来源。

验收通过后，CLI 保存结果，再为每个原始目标生成并审核讲解。`result.explanations` 记录进度和文件路径。默认语言为中文，`--explanation-language en` 选择英文。讲解沿用求解模型，时间与 Token 单独计算。中断后用 `--resume` 复核已接受的证明，再从讲解检查点继续。预设回放跳过讲解。[讲解流程](informalization.md)

## 配置与命令

### 常用参数

| 参数 | 默认值 | 作用 |
| --- | --- | --- |
| `--model` | `deepseek-flash` | 所选 provider 提供的模型 ID |
| `--effort` | `high` | 推理强度（Sub2API DeepSeek 支持 low/high/max） |
| `--agent-team` | `4`（Codex） | 原生团队人数上限，含 Lead，支持 2–8 人 |
| `--workers 1` | 无 | 显式启动单人研究 |
| `--plan-approval` | 关闭 | 审批 Lead 的首轮路线后开始证明 |
| `--no-explanations` | 关闭 | 跳过验收后的自动讲解 |
| `--continuation-manifest` | 无 | 新建时绑定显式历史附件；恢复时沿用同一只读快照 |
| `--prepare-timeout-seconds` | `0` | 环境准备与依赖预编译预算 |
| `--max-run-seconds` | `0` | 准备完成后的共享解题时间预算 |
| `--max-turns` | `0` | 单人会话或团队 Lead 的调度轮数 |
| `--max-total-tokens` | `0` | 服务商报告的累计 Token 阈值，包含团队成员的用量 |
| `--max-turn-seconds` | `0` | 单轮时间限制；停止写入后检查已保存源码 |
| `--proof-timeout-seconds` | `0` | 单次宿主证明检查预算；超时保存可恢复检查点 |
| `--evaluator-timeout-seconds` | `0` | 集成后 Lean 复核与最终评测共享的独立时间预算 |

时间、轮次和 Token 限制中的 `0` 表示不限。显式限定证明检查时间后，超时会保留候选。恢复并重检相同源码时，宿主逐次延长检查时间，最多 24 小时。

团队设置 Token 上限时，需要能按请求计量的 Responses 配置，例如默认 Sub2API 网关或 Web 中继。达到阈值或已执行请求的用量缺失时，宿主停止派发。进行中的请求仍可能产生超额。恢复时累计用量继续计入，省略该参数时沿用已保存的额度。

### 环境配置

数学工具配置默认读取 `~/.config/deepscientist-math/math.env`，也可通过 `DEEPSCIENTIST_MATH_ENV_FILE` 指定。该文件保存工具路径与环境设置；Codex 认证由已有 profile 管理。

| 环境变量 / 参数 | 用途 |
| --- | --- |
| `CODEX_HOME` | 指定已有 Codex profile；默认 `~/.config/deepscientist/math-sol-codex` |
| `--codex` | 指定 Codex 可执行文件 |
| `DEEPSCIENTIST_MATH_ENV_FILE` | 指定数学环境文件 |
| `ELAN_HOME` | Elan 安装位置 |
| `DEEPSCIENTIST_MATH_TRUSTED_CACHE_ROOTS` | 可复用的可信 Lean 依赖缓存根目录；多个路径用 `:` 分隔，内容须匹配冻结的 Lake manifest |
| `DEEPSCIENTIST_MATH_SANDBOX_BACKEND` | 选择验证后端，例如 `bwrap`；只读依赖环境使用其文件描述符挂载能力 |
| `DEEPSCIENTIST_LEAN_EVAL_ROOT` | 本地 Lean-Eval 仓库，供对应适配器使用 |
| `DEEPSCIENTIST_MATH_TOOLS_ROOT` | 指向包含 `manifest.json` 和 `bin/` 的工具目录，清单摘要参与环境校验。[数学工具](math-tools/README.md) |

### CLI 命令

```bash
bun run math --help
bun run math run --help
bun run math bootstrap-lean-eval --help
```

| 用途 | 命令 |
| --- | --- |
| 诊断环境、[回放小题](../examples/getting-started/README.md)和构建 | `doctor`、`example`、`build` |
| [形式化](formalization.md)或导入 Lean 题面 | `formalize`、`bootstrap-lean-task` |
| 准备 [IMO](../examples/imo2026/README.md)、Lean-Eval 或 [First Proof](../examples/first-proof/README.md) 题目 | `bootstrap-imo`、`list-lean-eval`、`bootstrap-lean-eval`、`first-proof` |
| 启动或恢复求解、查看进度和审批路线 | `run`、`batch`、`inspect`、`edit` |
| [检查证明、试用策略和生成证书](solver-modules.md#局部检查与数学工具) | `check-lean`、`tactic-probe`、`check-finite`、`kernel-certificate` |
| 冻结检索语料、查找声明和[已检查的定理](theorem-knowledge.md) | `freeze-retrieval`、`search-lean`、`declarations`、`knowledge` |
| [打包](solver-modules.md#复用库模块)、[选库和补装](library-catalog.md)、[自动建库](LIBRARY-HOST-CONFIG.md#auto-composition-and-recovery) | `library-pack`、`library-catalog`、`library`、`auto-library` |
| 确认检查点请求、读取附件、[继续研究](#从已有运行继续研究)或[恢复归档](recovery.md) | `checkpoint`、`continuation`、`continuation-seed`、`recover` |
| [讲解证明](informalization.md)和[提取定义](../examples/definitions/README.zh-CN.md) | `informalize`、`definitions` |
| 评测[形式化](formalization-evaluation.md)、讲解和定义提取 | `evaluate-formalization`、`evaluate-informalization`、`evaluate-definitions` |
| 汇总运行、核对对照实验和 [PutnamBench 报告](../examples/putnambench/README.md) | `summarize`、`compare`、`sample-putnam` |
| 导出证明或导入 [HuggingMath 私有草稿](huggingmath.md) | `hub` |

`bootstrap-lean-eval` 默认使用 `--evaluation-mode official`。复现指定版本时，按[Lean 4.34.1 复现指南](recovery.md#复现-lean-4341)选择评测方式与题库提交。

### 检索 Lean 声明

`search-lean --query` 和数学库目录支持直接粘贴单个 Lean 名称，例如 `_root_.Matrix.det_mul` 或 `#check @Set.mem_union`。

`search-lean --goal` 会匹配方向相反的等式和等价命题。结果中的 `"application": "symm"`
表示可尝试用 `exact (定理名 实参).symm`，具体实参和前提由 Lean 检查。

`search-lean` 也会检索与当前 Mathlib 提交和源文件哈希相符的 `@[to_additive]` 生成定理。
这类结果的 `generation.type` 是 Lean 导出的定理类型，`generation.from` 和 `sourceLine` 指向生成它的原声明。
更新 Mathlib 时，用该版本的 Lean 和已编译依赖运行 [导出程序](../scripts/mathematics/exportMathlibAdditive.lean)，再用
`bun scripts/mathematics/packMathlibAdditive.ts WORKSPACE mathlib-additive-types.json src/math/mathlibAdditiveData.json`
重新生成索引。索引数据来自 [Mathlib，Apache 2.0](../third_party/Mathlib-APACHE-2.0.txt)。

### 检查 Lean 文件和表达式

以下命令将单次检查限制为 90 秒。

```bash
bun run math check-lean \
  --workspace "$MATH_RUN_ROOT/workspace/generated/imo2026_q3" \
  --file Submission.lean \
  --timeout-seconds 90
```

`check-lean` 默认超时为 `0`（等待完成），保留失败退出码和最早错误；其诊断仅用于局部修复。

数学 worker 的临时目录为工作树根的 `.scratch/tmp`，由 shell 的 `TMPDIR` 指向；`/tmp` 在沙箱内只读。创建探针前运行 `mkdir -p "$TMPDIR"`，并把临时 Lean 文件、备份和诊断输出保存在该目录。宿主检查前会清理 `.scratch`，可复用代码和结论需先保存在根目录 `RESEARCH.md` 或已有的 owned Lean 文件中。

返回的 `firstBlocking` 与 `messages` 来自 Lean JSON 消息，并保留文本兼容路径。摘要不完整时按 `diagnosticArtifacts` 回读绑定源码和环境的捕获材料；`captureComplete: false` 表示超过每流 4 MiB 窗口，`null` 表示完整性未知。

要在原题声明的作用域中预检闭合类型，使用 Q3 中的 `LiuBangXiangYu.pieceLengths_sum` 作为上下文。[原题源码](../examples/imo2026/results/20261024/Q3/problem.lean)

```bash
bun run math check-lean \
  --workspace "$MATH_RUN_ROOT/workspace/generated/imo2026_q3" \
  --file Submission.lean --context LiuBangXiangYu.pieceLengths_sum \
  --type 'forall (xs ys zs : List Nat), xs.Perm ys → ys.Perm zs → xs.Perm zs'
```

`--context` 指定目标文件中已有的声明。类型预检要求恰好一个文件，宿主在擦除证明体的副本中恢复命名空间和 `open` 作用域。`elaborated` 表示在该上下文中完成类型检查。诊断保存在项目的 `.lake/type-diagnostics/`。

在同一命令中添加 `--expression 'fun _ _ _ h₁ h₂ => List.Perm.trans h₁ h₂'` 可核对置换关系的传递性证明。表达式必须是完整的 Lean 项，不能包含占位符或 `sorry`。局部声明可能作为假设参与检查，整题仍需通过独立验收。

求解器和验收器的入口见[模块接口](solver-modules.md)。测试与构建见[贡献指南](../CONTRIBUTING.zh-CN.md)。
