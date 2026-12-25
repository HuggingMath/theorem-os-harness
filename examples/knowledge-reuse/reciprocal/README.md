# 倒数不等式中哪个条件不能省

已知 `a > 0`，把 `b > 0` 改成 `b ≥ 0` 后，还能证明 `1/(a+b) < 1/a` 吗？切换两个前提，对照相同引理的 Lean 诊断，再看 `b = 0` 的反例。[案例数据](case.json) · [检查记录](recorded-checks.json)

## 回放两次应用

从仓库根目录启动静态服务器，打开 <http://127.0.0.1:8262>。

```bash
python3 -m http.server 8262 --bind 127.0.0.1 \
  --directory examples/knowledge-reuse/reciprocal
```

在搜索侧栏找到 `one_div_lt_one_div_of_lt`，依次选择「加入参考」「尝试应用」「查看检查结果」。切换前提后重新操作。浏览器只保存当前案例版本下各分支的选择和尝试，检查结果来自预先保存的记录。

## 核对引理和反例

Mathlib 中 `one_div_lt_one_div_of_lt` 的完整类型如下。

```lean
∀ {α : Type u} [Semifield α] [PartialOrder α] [PosMulReflectLT α] {a b : α},
  0 < a → a < b → 1 / b < 1 / a
```

[完整类型导出](material/declaration.txt)、[完整原文件](material/Field.Basic.lean)保留隐式参数和类型类前提。原文件第 72 行，Mathlib 提交 `db584cd6d46c92f209a44c0f1c829460d327499d`，许可为 [Apache-2.0](material/LICENSE.Mathlib)，原版权和作者信息完整保留。精确源码、许可摘要及固定上游链接都在 `case.json`。

| 分支 | 固定前提与结论 | 实际结果 |
| --- | --- | --- |
| [成功](lean/Success.lean) | `a > 0, b > 0 ⊢ 1/(a+b) < 1/a` | 原源码编译退出 0；闭合应用表达式 `elaborated`，导出的常量包含所选条目 |
| [前提不足](lean/Insufficient.lean) | `a > 0, b ≥ 0 ⊢ 1/(a+b) < 1/a` | 保留严格结论和相同应用；原源码与表达式检查均退出 1，缺少 `0 < b` |
| [独立反例](lean/Counterexample.lean) | `a = 1, b = 0` 满足弱前提，严格结论变成 `1 < 1` | 原源码编译退出 0；同时证明任意 `a` 的零边界及弱化全称命题的否定 |

实例化为 `x = a, y = a + b` 后，条目要求 `0 < a` 与 `a < a + b`。前者来自 `ha`，后者在成功分支由 `lt_add_of_pos_right a hb` 闭合。非负条件允许 `b = 0`，因此无法在原弱化目标下补出这一严格义务。

## 读懂检查结果

| 字段 | 如何核对 |
| --- | --- |
| `package.digest` | 从 `case.json` 去掉该字段后计算规范 JSON 的 SHA-256。`package.files` 列出每份材料的大小和摘要。`environment.catalogDigest` 则标识当次安装的 53 模块库。 |
| `entry.version` 和 `targetVersion` | 前者绑定声明、材料和环境。后者绑定源码、目标类型、应用表达式和环境。切换前提会选择另一个目标，页面分别保存尝试。 |
| `elaborated` 和 `failed` | 分别表示 Lean 接受或拒绝了指定表达式。失败分支中 `hb : 0 ≤ b` 无法满足 `0 < b`。结论的反例由单独的 Lean 文件证明。 |
| `selectedDeclarationUsed` | 成功分支导出的常量包含选中声明，值为 `true`。失败分支缺少有效导出，值为 `null`。 |
| `wholeProblemAcceptance.status` | 本例为 `not-run`。应用记录的 `proofAcceptance` 和 `consumerCoverage` 均为 `not-assessed`。运行时对整题另做[独立验收](../../../src/solver/evaluation.ts)。 |

原始证明在 [lean/](lean/) 中。`evidence/*/Submission.lean` 是[类型诊断工具](../../../src/math/leanTypeDiagnostics.ts)擦除证明后生成的上下文，含 `sorry`。原源码编译日志和表达式诊断可从[检查记录](recorded-checks.json)分别查阅。[运行时应用检查](../../../src/solver/knowledgeApplications.ts) · [引用记录](../../../src/solver/knowledgeUsage.ts)

## 重新运行 Lean 检查

复验需要本地 Docker 已有 `case.json` 指定的镜像，内含 Lean 4.33.0 和固定版本的 Mathlib。脚本会比较镜像和检出目录中的诊断源码。用下面的命令在临时目录组合本例和[与回执匹配的源码](https://github.com/HuggingMath/theorem-os-harness/blob/e242340012e05b800122b219160379a16d7683db/src/math/leanTypeDiagnostics.ts)。浅克隆缺少该提交时，先从本仓库获取这个 Git 对象。

```bash
(
  set -e
  recheck=$(mktemp -d)
  mkdir -p "$recheck/src/math" "$recheck/examples/knowledge-reuse"
  cp -R examples/knowledge-reuse/reciprocal "$recheck/examples/knowledge-reuse/"
  helper="$recheck/src/math/leanTypeDiagnostics.ts"
  git show e242340012e05b800122b219160379a16d7683db:src/math/leanTypeDiagnostics.ts > "$helper"
  printf '%s  %s\n' da0a6c443044ad374c7f10005f278191a64dd7d505570d36886137779c3903bb "$helper" | sha256sum -c -
  printf '复验目录 %s\n' "$recheck/results"
  bun "$recheck/examples/knowledge-reuse/reciprocal/verify.mjs" --output "$recheck/results"
)
```

容器断网运行，只读挂载示例，向新目录写入日志和回执。复验脚本核对镜像、依赖、工具源码和材料摘要。网页交互另有[Playwright 测试](test-prototype.mjs)，需要 Chromium 和新的输出目录。

```bash
bun examples/knowledge-reuse/reciprocal/test-prototype.mjs /tmp/reciprocal-browser
```
