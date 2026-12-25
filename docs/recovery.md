# LeanEval 源码恢复与版本复现

用 `bun run math recover` 读取[研究快照](../in-progress/README.md)，找回主线源码和成员草稿。要从固定题库提交新建题目，见[复现 Lean 4.34.1](#复现-lean-4341)。

## 恢复源码

恢复时按快照中的官方提交和 SHA-256 补齐 `config.json`、`holes.json` 等冻结文件。已有包含相应文件内容的本地 Git 仓库时，可直接将它传给 `--source-repo`。也可联网准备一个裸仓库，取回三个快照对应的两次提交。

```sh
git init --bare /PATH/lean-eval.git
git -C /PATH/lean-eval.git fetch --depth=1 \
  https://github.com/leanprover/lean-eval.git \
  96a09300f9debeef864d8037635d6e0248c43960:refs/snapshots/dimitrov \
  38361be884302c7edce1908c4aef8296eb2cb27e:refs/snapshots/hopf-rinow-szemeredi
```

备齐对象后，离线恢复指定题目的源码。

```sh
bun run math recover \
  --snapshot in-progress/dimitrov \
  --source-repo /PATH/lean-eval.git \
  --output /PATH/recovered/dimitrov
```

`--output` 指向快照目录外尚不存在的目录。[恢复程序](../src/solver/recovery.ts)核对清单中的文件大小、SHA-256 和路径，拒绝符号链接。初始提交可能尚无主定理声明，因此恢复时选用满足冻结约束的主线版本作为基线。

| 输出 | 内容 |
| --- | --- |
| `history/`、`recovery.json` | 导入的 Git 历史、原提交与新提交的映射、缺失引用、候选任务及草稿的源码错误。过滤导出的 `original-oid` 可用于追溯原提交。 |
| `workspace/`、`workers/<id>/` | 经检查的主线源码，以及各成员的草稿、研究笔记和交付日志。 |
| `task.md`、`state.json` | 与原任务摘要匹配的指令和新建的检查状态。原运行的验收回执留在快照中。 |

## 重新校验

按项目的 `lean-toolchain` 和 `lake-manifest.json` 准备工具链、包源码及编译缓存。Dimitrov 使用 Lean v4.33.0，Hopf–Rinow 和 Szemerédi 使用 v4.35.0-rc3。

```sh
DEEPSCIENTIST_MATH_ENV_FILE=/PATH/new-runtime-env.json \
  bun run math recover \
  --recheck /PATH/recovered/dimitrov \
  --packages /PATH/pinned-project/.lake/packages \
  --timeout-seconds 300

bun run math inspect --run /PATH/recovered/dimitrov/state.json
```

用本机的 `.env` 或新生成的运行环境 JSON 指定工具链和缓存。旧主机的冻结 JSON 含绝对路径，会覆盖部分环境变量。

`--recheck` 检查所有曾有通过记录的任务，包括后来标为 `blocked` 的任务。相同源码投影会合并检查，批量失败后逐项复查。新回执的源码和投影提交保存在 `refs/math/<new-run-id>/evidence/`。

退出码 `0` 表示候选辅助证明全部通过，`2` 表示仍有候选未通过，`1` 表示恢复或执行错误。取消时保存当前进度，再次执行会重新核验全部候选。

## 证据与继续求解

用 `inspect` 查看新回执，在 `recovery.json` 中查找缺失的原始对象。重检只覆盖辅助证明。要继续证明主定理，请用恢复的源码和研究笔记[准备新运行](usage.md)，重新验收原题。`run --resume` 需要原运行的检查点、构建和会话。

## 复现 Lean 4.34.1

要从指定版本的公开题目新建评测工作区，使用 `bootstrap-lean-eval`。默认提交是 `38361be884302c7edce1908c4aef8296eb2cb27e`。复现 Lean 4.34.1 时同时指定以下两个评测参数，输入仓库须含提交 `4ae7061fe4b0b70dcb7fe24fdee067b68636226b`，工作区须位于仓库外且为空。

```sh
bun run math bootstrap-lean-eval \
  --repo /PATH/lean-eval \
  --problem pascal \
  --workspace /PATH/new-held-out-workspace \
  --evaluation-mode benchmark \
  --benchmark-profile lean-eval-4.34.1-v1
```

[环境校验](../src/math/leanEvalBenchmark.ts)核对工具链、项目 TOML、Mathlib 提交 `d13f23b723b8a846827a245b89c10fc7d3f11612` 和根锁文件的 SHA-256（`c3c219aedffad64d63d9571dc48f598274eb0eff5e137d51fc911e5d81922e8c`）。任务锁从根锁中移除构建工具 `«lean-eval-generator»`，保留其余依赖。使用[宿主数学库](LIBRARY-HOST-CONFIG.md)时，将 `pascal` 和完整题库提交映射到获准的发行版，省略 `--library-pack`。

回执记录 `benchmarkProfile`、`benchmarkCommit` 和 `historical-benchmark:no-live-credits`。本地复验使用空的排行榜记录。求解器只接收公开题目，`Solution.lean` 留在工作区外。已有该提交时可运行[离线集成测试](../tests/leanEvalHistoricalBootstrap.test.ts)。

```sh
THEOREMOS_LEAN_EVAL_HISTORY_REPO=/PATH/lean-eval \
  bun x vitest run tests/leanEvalHistoricalBootstrap.test.ts
```
