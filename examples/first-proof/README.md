# First Proof Batch 3 的 Lean 评测

仓库收录了 10 道原题。先检查每道题是否已有通过审核的 Lean 陈述。可以由人审核手写的陈述，也可以导入独立模型审核的完整记录。求解后，S3 用 Lean 复核全部原始目标。First Proof 官方评测由专家审阅自然语言证明，这里的本地结果单独统计。

## 检查原题和审核状态

题目取自 [First Proof Batch 3](https://github.com/1stproof/batch-3/tree/5908aab1a1067d0e858294950537d0c471d7bb7f) 的 `batch-3-problems/problem-01` 至 `problem-10`。适配器只读取各题的 `problem.tex`，逐份核对 Git 对象。

[题面检查清单](AUDIT.md)记录各题需覆盖的概念；[source-snapshot.json](batch3/source-snapshot.json)记录下载地址、字节数和 SHA256。题面原文未改动，归属及 CC-BY-SA-4.0 条款见 [NOTICE](batch3/NOTICE)、[DATA-LICENSE.md](batch3/DATA-LICENSE.md) 与 [LICENSE-DOCS](batch3/LICENSE-DOCS)。适配器代码沿用项目许可。

```bash
bun run math first-proof --phase catalog
bun run math first-proof --phase check
```

`catalog` 列出 10 题。`check` 检查审核记录与原题、声明和依赖的对应关系。所选题目中有任何一题缺少材料、尚待审核或校验失败时，退出码为 `2`。仓库自带的[形式化目录](formalizations/)仅有说明，因此首次检查会得到这个结果。

从仓库根目录构建一次。在同一终端操作，选用仓库外的新目录，保存清单、题面和实验结果。只想验证本地环境时，构建后可直接[回放康托尔定理](#离线验证运行链路)。

```bash
fp_root="$PWD/../first-proof-run"
mkdir "$fp_root"
bun run build --state-root "$fp_root" > "$fp_root/build.json"
manifest=$(bun -e 'console.log((await Bun.file(process.argv[1]).json()).buildManifestRef)' "$fp_root/build.json")
problem=first_proof_batch3_05
```

## 人工审核手写陈述

先在 `$fp_root/authored/` 目录编写 `Statement.lean`，按[审核模板](review-notes.template.json)填写 `review-notes.json`。`coverage` 把原题的精确 TeX 片段对应到每个目标，交代各小问、量词、存在性或反例、额外假设和关键定义。

```bash
bun run math first-proof --phase draft \
  --problem "$problem" \
  --statement-file "$fp_root/authored/Statement.lean" \
  --notes-file "$fp_root/authored/review-notes.json" \
  --environment mathlib --formalizations-root "$fp_root/formalizations"
```

`draft` 在 `formalizations/<题号>/` 下创建 `Statement.lean` 和状态为 `unreviewed` 的 `formalization.json`，输出 `inputDigest`。定理证明可暂用 `by sorry`，定义必须完整。程序检查源码限制和引文覆盖，编译需要另行在对应工具链中执行。

审核者应逐项对照原文与 Lean 声明，检查遗漏的小问、弱化的结论、隐含结论的假设和空类型等问题。需修改时保留 `unreviewed` 或记录 `changes_requested`。实际批准后，在 `formalization.json` 的 `review` 字段中填写以下记录。

```json
{
  "authority": "human",
  "reviewer": "实际审核者的标识",
  "reviewedAt": "实际审核时间，ISO 8601，含时区",
  "verdict": "approved",
  "inputDigest": "本次被审核输入的 SHA256",
  "summary": "审核范围、依据与结论"
}
```

把 `status` 设为 `approved`，用以下函数计算 `inputDigest` 和 `reviewDigest`。程序核对内容和摘要，审核者身份由记录提供者负责核实。源码、环境或审核说明变化后需要重新审核。

```ts
import { firstProofFormalizationInputDigest } from '../../src/math/firstProof';
import { canonicalMathJson, mathDigest } from '../../src/math/mathRuntimeIo';

const inputDigest = firstProofFormalizationInputDigest(manifest);
const reviewDigest = mathDigest(canonicalMathJson(manifest.review));
```

## 导入模型独立审核的陈述

这条路径可直接从原题开始。同一题号已有人工草稿时，请给导入结果另选 `--formalizations-root`，后续检查和准备也使用该目录。`--first-proof-problem` 会核对固定的 TeX 原文并启用[独立审核](../../docs/formalization.md#first-proof-batch-3)。`prepare` 离线冻结请求。下面的 `run` 会调用配置的模型，生成并编译陈述，再由独立会话回译、核对题意。

```bash
bun run math formalize --phase prepare \
  --directory "$fp_root/formalization-run" \
  --first-proof-problem "$problem" --build-manifest "$manifest"
bun run math formalize --phase run --directory "$fp_root/formalization-run"
```

审核通过后离线导入。`import` 要求真实模型运行的完整审核证据，逐项核对原题、目标、定义、假设和编译环境，把 `automatic-evidence.json` 与题面一起保存，并标记 `authority: "model"`。

```bash
bun run math first-proof --phase import \
  --problem "$problem" --artifact "$fp_root/formalization-run/artifact" \
  --formalizations-root "$fp_root/formalizations"
```

## 准备求解目录

任选一种审核方式后，先检查对应题号。退出码为 `0` 时再执行 `prepare`。

```bash
bun run math first-proof --phase check \
  --problem "$problem" --formalizations-root "$fp_root/formalizations"
bun run math first-proof --phase prepare \
  --problem "$problem" --formalizations-root "$fp_root/formalizations" \
  --directory "$fp_root/campaign" --build-manifest "$manifest" --case attempt-01
```

在 `campaign/cases/<题号>/attempt-01/` 中可以查看以下文件。

| 文件 | 用途 |
|---|---|
| `official-source.tex` | 未改动的完整官方题面 |
| `formalization/<problemId>/` | 本次形式化、审核身份及完整审核证据的只读快照 |
| `workspace/active-problem.json` | 原生 `lean-task` 回执，绑定不可修改的 Git 种子 |
| `workspace/generated/problem/` | 冻结的 Challenge、环境配置和可编辑的 Submission |
| `task.md` | 短合同、原题身份及完整 TeX；长题面不会被截断 |
| `case.json` | 原题、审核、环境、回执、任务及构建的绑定 |

`prepare` 返回 `runArguments`。启动求解时，把数组中的参数依次传给 `bun run math run`，并设置模型和预算。团队用 `--agent-team N` 指定含 Lead 在内的人数上限，单人用 `--workers 1`。更新题面后重新审核并选择新的 `--case` 名称。[求解参数](../../docs/usage.md)

## 离线验证运行链路

离线检查复用[本地证明回放](../getting-started/README.md)的两份预设源码。求解会话依次提交候选，本地 Lean 检查修复前后的证明，宿主对全部原始目标执行独立复核。检查仅生成本地集成测试记录。

```bash
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun scripts/mathematics/verifyFirstProofOffline.ts \
  --directory "$fp_root/offline-fixture" --build-manifest "$manifest"
```

练习使用 Lean 4.37.1 标准库和[本地验证沙箱](../getting-started/README.md)。`candidate-checks.json` 保存两次检查，`offline-fixture.json` 记录三项核验结果，以及 `benchmark: false` 和 `modelInvoked: false`。

## 汇总与证据口径

```bash
bun run math first-proof --phase summarize \
  --directory "$fp_root/campaign" --formalizations-root "$fp_root/formalizations" \
  --output "$fp_root/summary.json"
```

`--output` 只写新文件。汇总保留全部 10 题，列出审核、准备、启动、实际尝试和通过 S3 的数量。未尝试或结果不完整时，尝试成功率为 `null`。只有 10 题都实际尝试且结果完整时才给出全批通过率。

`recorded-not-replayed` 表示汇总只读取已有记录。通过的证明须能对应到同一 case、原题回执、任务、构建、运行状态和全部原始目标的 S3 回执。
