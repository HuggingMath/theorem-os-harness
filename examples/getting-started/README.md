# 在本机回放与验证证明

回放验证康托尔定理的两个表述。对任意集合，原集合到其幂集不存在满射，幂集到原集合也不存在单射。Lean 用谓词表示子集，整个证明只依赖标准库。[题面与两份候选证明](../../scripts/mathematics/proofReplay.ts)

可以先回放预设的证明尝试，看看 TheoremOS 如何检查失败、接收修复并验收结果；
准备好模型后，再让 Agent 从未完成的证明开始求解。

## 准备工具

在 Linux 上安装 Git、Bun 1.4.0（仓库固定版本）、Node.js 22+、Python 3、util-linux 和 Bubblewrap。
宿主需要允许 Bubblewrap 创建用户命名空间。
安装 Elan 后，准备示例固定的编译器：

```bash
elan toolchain install leanprover/lean4:v4.37.1
```

从项目根目录执行 `bun install --frozen-lockfile`。配置了数学环境文件时，
其中的 `PATH`、`ELAN_HOME` 和 `LEAN_SYSROOT` 也需要对应这一版本；
可以为示例使用单独的环境文件，保留已有实验配置。

## 先看一次回放

选择一个仓库外的新目录：

```bash
export THEOREMOS_REPLAY="$PWD/../theorem-os-runs/first-replay"
bun run math doctor --lean-only
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math example replay --dir "$THEOREMOS_REPLAY"
```

这条命令构建并固定运行时，然后按顺序提交两份预设证明。

1. 第一份用对角线论证排除满射，再由假设的单射构造满射。在应用单射性时，两个谓词的次序与等式方向相反，Lean 报告类型不匹配。
2. 第二份修正参数次序。Lean 检查两个目标后，宿主合入候选提交并独立复核。

两次 `proof_checked` 事件的 `passed` 依次为 `false`、`true`。最终验收通过时，`result.json` 中的 `status` 为 `evaluated_passed`。

```bash
bun run math inspect --run "$THEOREMOS_REPLAY/result.json"
```

## 再让 Agent 自己证明

先安装 Codex CLI 0.180.0，并选用自己已认证的 Codex 配置目录。把下面两个示例值换成你的目录和服务商支持的模型名。未设置 `CODEX_HOME` 时，CLI 会查找 `~/.config/deepscientist/math-sol-codex`；仓库不包含该目录的凭据。若 `codex` 不在 PATH 中，可设置 `DEEPSCIENTIST_MATH_CODEX_EXECUTABLE` 为可执行文件的绝对路径，供预检和求解使用。

```bash
export CODEX_HOME="/path/to/your/authenticated/codex-profile"
export THEOREMOS_MODEL="your-provider-model-id"
export THEOREMOS_CASE="$PWD/../theorem-os-runs/first-model-run"

bun run math doctor
bun run math example prepare --dir "$THEOREMOS_CASE" \
  --model "$THEOREMOS_MODEL" --effort high \
  --max-turns 3 --max-total-tokens 12000 --no-explanations
bun run math doctor --project "$THEOREMOS_CASE/workspace/generated/problem"
bun run math example check --dir "$THEOREMOS_CASE"
```

以上命令只准备和检查环境，不调用模型。预检通过后，执行下面这条命令才会开始模型求解，费用按服务商规则计算：

```bash
bun run math example resume --dir "$THEOREMOS_CASE"
```

这次求解最多调度 3 轮。服务商报告的累计用量达到 12000 token 后，不再开启新轮次；正在执行的一轮仍可能超出该数值。示例没有时间上限。`--no-explanations` 跳过验收通过后的模型讲解；启用讲解时，其用量不计入求解预算。

示例默认使用单 Agent、`deepseek-flash` 和 `high`。轮数或 token 限额设为 `0` 或省略时，该项不限；省略 `--no-explanations` 时会自动讲解。在 `prepare` 阶段选定这些配置。中断后使用原目录重复 `resume`，会沿用相同的模型、限额与累计用量。

## 文件与结果

| 文件 | 内容 |
| --- | --- |
| `workspace/generated/problem/Submission.lean` | 题目和最终集成的证明 |
| `case.json` | 固定构建与运行方式 |
| `result.json` | 最终验收状态，以及 `example.source` 标注的候选来源 |
| `summary.json` | 本次执行摘要，注明预设回放或模型运行 |
| `result.json.runtime/` | 会话状态、候选、检查反馈和可恢复记录 |

`prepared` 只表示预检完成；报错、超时和未完成都不会算作证明成功。
本地验收记录标为 `official: false`。
运行真实公开题目可以继续看 [IMO2026 示例](../imo2026/README.md)；
想改研究方法，可以继续看[组件示例](../components/README.md)。
