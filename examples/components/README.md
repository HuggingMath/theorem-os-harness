# 替换求解会话

先跑一次[康托尔定理回放](../getting-started/README.md)，再从 [`replayModules()`](../../scripts/mathematics/runExample.ts) 跟踪两份候选证明如何进入求解器。

1. 函数复制 `directSolverModules`，为回放设置独立的 `id` 和 `M1.version`，替换 `M1.open`。默认接口见 [runtime.ts](../../src/solver/modules/runtime.ts)。
2. 会话的 `run` 在工作树内写入 `generated/problem/Submission.lean`。第一份证明用 `inj p q hq`，第二份用 `inj q p hq` 匹配等式 `hq : g q = g p` 的方向。每次写入都会输出 `tutorial_candidate`。[候选源码](../../scripts/mathematics/proofReplay.ts)
3. `runSolver` 使用注入的模块运行。对照两次 `proof_checked` 事件，再打开 `result.json`，检查 `evaluator` 对两个原始目标的验收结果。[模块接口与验收](../../docs/solver-modules.md)

从仓库根目录复查回放产物，`THEOREMOS_REPLAY` 指向第一步使用的目录。

```bash
node scripts/smoke-example-replay.mjs "$THEOREMOS_REPLAY"
```

## 调整 M4 的可选上下文

在 `replayModules()` 返回的对象中添加与 `M1` 并列的 `M4` 字段。将可选资料的预算设为 0，保留必需的题面、目标和 Lean 反馈。

```ts
M4: {
  ...base.M4,
  version: 'required-context-v1',
  build(problem, state, access) {
    return base.M4.build(problem, state, { ...access, maxOptionalContextBytes: 0 });
  },
},
```

用一个新目录再运行 `example replay`。在 `context_compiled` 事件中检查 `maxOptionalBytes`，默认值为 `65536`，修改后应为 `0`。打开 `result.json.runtime/state.json` 中的 `lastContextManifest`，对照本轮纳入和省略的内容。两份预设候选的检查结果应依次为 `false` 和 `true`。[上下文构建](../../src/solver/modules/context.ts)
