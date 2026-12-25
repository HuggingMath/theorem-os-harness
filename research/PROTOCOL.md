# 证明团队协作协议

每次求解使用独立的 Git 工作树。Codex Lead 和成员共享这一工作树，围绕同一组冻结目标协作。团队共用运行预算，宿主负责保存检查点、核对源码并独立验收。[运行说明](../docs/codex-skill-runtime.md)

## 分工与交接

Lead 从原始目标倒推所需引理，向每位成员交代结论、假设、负责的文件和结果的使用者。可用 `--skill-preferred-profiles researcher,engineer,D011` 建议角色与领域，Lead 按证明缺口决定分工。宿主保存偏好和 Skill 版本，恢复时沿用。[团队参数](../docs/codex-skill-runtime.md#agent-organized-proof-writing-team)

- 同一文件同时只安排一名写者，包括 `RESEARCH.md`。只有一个证明文件时，其余成员在各自的临时文件中检查引理、寻找反例或复核路线。[并行工作](../skills/theoremos-research/references/parallel-work.md)
- 成员可以直接协商引理接口和质疑假设。交接时保存源码并报告路径、已证结论、假设、Lean 诊断和剩余缺口。复杂路线和可复用发现由指定写者记入 `RESEARCH.md`。
- Lead 协调整合，检查全部可编辑文件。宿主确认所有写者停止后，冻结当前源码并独立复核全部原始目标。[求解模块与验收](../docs/solver-modules.md)

| 要查的内容 | 入口 |
| --- | --- |
| 成员职责与领域背景 | [角色说明](../skills/theoremos-research/references/team-roles.md) · [领域目录](../skills/theoremos-research/references/domain-experts.md) · [参考资料](../skills/theoremos-research/references/domain-materials.md) |
| 研究方法、检查与笔记 | [研究 Skill](../skills/theoremos-research/SKILL.md) · [Lean 工具](../skills/theoremos-research/references/lean.md) |
| 会话启动、工具和本轮输入 | [Codex 会话](../src/runtime/codexSession.ts) · [研究上下文](../src/solver/skillResearchContext.ts) |

## 如何判断进度

| 成果 | 核对范围 |
| --- | --- |
| 研究笔记和成员报告 | 记录路线、已知条件与下一步。复用结论时需要找到对应源码和检查证据。 |
| 已检查的辅助引理 | 回执绑定到具体声明、源码版本与环境。其余目标仍须分别验收。 |
| 开放问题的形式化命题 | 由 Lean 检查过的命题定义，保留原题的量词、条件和未知答案。此交付仅记录命题通过编译。 |
| 整题通过 | 宿主独立验收全部冻结目标，在运行报告中写入 `evaluated_passed`。 |

## 同模型解题对照

自主求证以完成全部原始目标为准。首条引理的耗时可用于定位瓶颈。已知的同题证明、证书和定向提示留作离线对照。

同模型解题对照使用相同题目、推理强度、每题时限和独立 Lean 裁判。先比较整题通过数，通过数相同时再比较完整解题用时。逐题保留用时、未通过结果和可得的 token 用量，注明计时范围。

完整系统可以在首次模型请求前尝试固定、与题目无关的 Lean 策略。尝试时间计入每题时限，未命中时将剩余时间交给模型。两端使用同一独立裁判，并单列零模型请求的通过题数。

比较 harness 时，两端都从原题启动模型，每题由模型生成或修改证明。TheoremOS 以 `--no-original-tactics` 关闭模型前的自动解题，保留模型可用的工具与反馈。主对照按通过数、用时和用量报告。

### 从已有记录生成报告

在仓库根目录按实验目录的格式选择命令。两种报告均离线读取记录。

**逐题配对表**使用同一目录下的 `contract.json` 和 `comparison.json`。每题在 `native` 和 `theoremos` 两组各有一次尝试。

```sh
bun scripts/mathematics/paperEvidence.ts /path/to/paired-run
```

[配对脚本](../scripts/mathematics/paperEvidence.ts)核对实验约定的摘要、题号、初始 `Submission.lean` 哈希和 Lean 版本，缺项或重复时退出。它从 `attempts` 重算 Markdown 表，末尾列出两个输入文件的 SHA-256。表中判定来自记录，复验源码需另行运行 Lean。

总耗时计入失败尝试，截止到每次判定。仅在双方都通过的题目中比较快慢。时间差为 TheoremOS 用时减去原生会话用时，最大绝对差和其余题目的合计可用于判断单题对总差值的影响。用量回执不全时，Token 合计是下界。每题一次的结果只能描述这组运行。

**单题会话报告**使用 `theorem-os.native-skill-comparison.v1` 格式的 `comparison.json` 及其引用的任务输入、启动记录、工作区、状态和回执。

```sh
bun scripts/mathematics/reportNativeSkillComparison.ts --directory /path/to/session-comparison
```

[报告脚本](../scripts/mathematics/reportNativeSkillComparison.ts)输出 JSON，`rows` 中每组一条记录。`native-skill` 是单次原生会话，`runtime-skill` 是带检查反馈的单人研究循环。这种记录要求两组使用同一题面和原生加载的 Skill，模型为 `deepseek-flash`，推理强度为 `high`。核验需要原构建、固定配置和可读的运行目录。[输入校验](../scripts/mathematics/nativeSkillComparison.ts)

| 字段 | 含义 |
| --- | --- |
| `outcome` | 运行状态。`not-started` 表示缺少启动记录，`invalid` 表示输入或结果未通过核对。 |
| `outcomeComparable`、`mathematicallyAccepted` | 前者表示结果可参与对照，后者记录原始目标是否通过独立验收。通过时还会核对当前源码。 |
| `costComparable`、`totalTokens` | 有请求启动且用量完整时才可比较成本，其他情况将用量记为 `null`。 |

同模型对照的逐题结果、运行配置与早期团队提示见[历史索引](../docs/history/README.md)。
