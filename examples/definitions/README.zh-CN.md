# 从解答中提取定义并检验它的适用条件

只知道两个自然数的和，能确定其中奇数个数的奇偶性吗？能确定它们的积吗？两问用到同一个条件。若两个输入给出的已知信息相同，待求的值也必须相同。第一问满足该条件。第二问有反例，`1 + 3` 与 `2 + 2` 同为 4，积却分别是 3 和 4。

## 用 Lean 检查并回放讲解

从仓库根目录执行。请先按[快速开始](../../README.zh-CN.md#快速开始)安装依赖和 Lean 4.36.0。`calibrate.ts` 核对 [Transfer.lean](Transfer.lean) 的摘要，用本地 Lean 检查像上的分解定理和上面两个例子。讲解、复述和审阅使用预录数据。

```bash
bun examples/definitions/calibrate.ts
bun run build:web
demo_root=$(mktemp -d)
demo="$demo_root/lesson"
bun examples/definitions/replay.ts "$demo"
```

网页构建使用 `frontend-revision` 指定的前端。回放时使用新目录。打开输出目录中的 `lesson.html`，在「记号与关键引理」里查看第 3 段的应用。`proof.md` 保存同一份讲解。[前端构建脚本](../../scripts/frontend.ts)

## 从问答或已审阅的证明提取定义

第一条命令从[问答](examples.json)提取定义，第二条用同一份库核对乘积问题的反例。后两条分别导出偶函数例题的 Markdown 和从审阅稿提取的定义库。

```bash
bun run math definitions --examples examples/definitions/examples.json \
  --reply examples/definitions/reply.v2.json > "$demo_root/library.json"
bun run math definitions --library "$demo_root/library.json" \
  --question '已知两个自然数的和，能否确定它们的积？' \
  --observation examples/definitions/product.observation.json \
  --reply examples/definitions/product.reply.json
bun run math definitions --lesson "$demo_root/library.json" \
  --example even --markdown "$demo/even.lesson.json"
bun run math definitions --artifact "$demo/artifact" --reply "$demo/artifact.reply.json"
```

处理新题时，`--library FILE --question TEXT` 先生成只含题面的观察请求。加 `--reply FILE` 校验回答，把校验结果作为 `--observation FILE` 送入应用步骤，再用第二份 `--reply` 核对建议。`--run` 会调用模型，分两个会话自动执行。默认 `decide` 判断命题真假，已知结论为真时可用 `--mode prove`。是否适用和结论真假分别记录，建议仍需独立验证。

问答的题面为第 0 段、解答为第 1 段。Lean 讲解按声明独立编号。段内偏移按 UTF-16 计算，右端不含。引文有重复时，扩展到能唯一定位的原文片段。

### 写作和审阅

用 `definitions --lesson LIB --artifact DIR/artifact` 获取写作请求。普通问答改用 `--example ID`，可指定 `--language zh` 或 `en`。依次追加以下文件，或用 `--run` 调用三个独立会话。

| 文件 | 内容 |
| --- | --- |
| `--draft FILE` | 写出题面线索、定义、代入和第一步。 |
| `--reader FILE` | 读者根据前三句、题面、原证明和自测题独立写出第一步，引用首次推导的原文并作答。 |
| `--audit FILE` | 审阅者对照两份推导，检查适用条件，为每个缺口给出原文和解释。将最终输出保存为 `LESSON`。 |

`--markdown LESSON` 会重新核对材料、角色和审核记录。已有[证明讲解运行](../../docs/informalization.md)可用以下命令导出 HTML。此处 `DIR` 需要包含冻结请求和 `artifact/`。若讲解与审阅稿不匹配，报告使用原稿并输出 `fallback`。

```bash
bun run math informalize --phase report --directory DIR --lesson LESSON --output /tmp/lesson.html
```

## 盲读和求解对照

[试点题组](pilot.zh.json)有三个主题、六道来源题和十二道留出题。[加难题组](challenge.zh.json)沿用来源题，用精简稿与试点候选稿对照，另有十二道留出题。每个题组使用独立目录并分别计分。改名、译题和换数字的变体沿用同一 `family`。协调员核对同源关系、量词、适用边界和答案泄漏。求解器使用题组中固定的通用提示，自动提取另行计分。

在仓库外创建 `readers.json`。`origin` 可取 `human`、`model` 或 `preset`。程序按来源与先修水平分组，在组内随机均衡分配版本。省略 `--roster` 时只生成模型请求。

```json
[
  {"id":"p1","level":"new","origin":"human"},
  {"id":"p2","level":"new","origin":"human"}
]
```

```bash
study=/tmp/definition-study
bun run math evaluate-definitions --phase prepare --directory "$study" \
  --input examples/definitions/pilot.zh.json --roster /tmp/readers.json
bun examples/definitions/readers.ts pack "$study"
```

### 收集回答

- **真人盲读**。协调员保管 `private.json`。在对应 `packet` 目录依次分发 `reading.html`、`recall.html`、`transfer.html`。读者完成每个阶段后下载 JSON，关闭正文后再回忆。每人每阶段保留一份原始记录，放在试验目录外的 `/tmp/returns/`。也可使用同名 JSON 问卷。
- **模型对照**。`prepare` 固定模型、强度和单次时限，默认 `deepseek-flash`、`high`、180 秒。`bun run math evaluate-definitions --phase run --directory "$study" --codex PATH --profile DIR` 调用模型，可用 `--task extract` 或 `--task solver` 选择任务。程序跳过已保存的回答，另存失败记录。求解对照按题配对完整提示、仅定义和无提示三组。
- **外部记录**。按请求文件名中的 UUID 填写 `key`。每条模型回答还需 `origin`、`model`、`effort`、`seconds`、`sessionId`、`elapsedMs`、`tokens` 和 `reply`，未知令牌数填 `null`。手工合并问卷时，漏答的题省略整行。

### 独立评分

```bash
bun examples/definitions/readers.ts collect "$study" /tmp/returns/*.json > "$study/answers.json"
bun run math evaluate-definitions --phase blind --directory "$study" \
  --answers "$study/answers.json" > "$study/forms.json"
```

`collect` 给回忆答案配上同题阅读时间，迁移题保留作答时间，均以毫秒计。只将 `forms.json` 交给评分员。按 `rubric` 逐项给 0 或 1 分，回忆两项、迁移三项。`gap` 记录重建缺口，`misuse` 标记误用。提取题检查前提、映射与可用性，`covered` 填实际覆盖的 `source-1` 或 `source-2`。求解题记录第一步、误用、验收结论和 `receipt`，`failure` 取 `none`、`retrieval`、`deduction`、`statement` 或 `timeout`。

将填好的 `grade` 对象组成 `grades.json` 数组后运行评分。报告按来源分组，主指标为完成全部题目的读者的平均迁移分差。比例附 Wilson 95% 区间，均值附样本方差与标准误。求解对照列出各组新增和丢失的题目。

```bash
bun run math evaluate-definitions --phase score --directory "$study" \
  --answers "$study/answers.json" --grades "$study/grades.json"
```

### 短记忆盲评

读完每题、发回忆题前，收一句不超过 42 个 Unicode 码点的短记忆。`notes.json` 数组的每行保留 `reading.json` 的 `key` 和 `problem`，将原话填入 `memory`。模型读者可加 `sessionId`。

```bash
bun run math evaluate-definitions --phase blind-notes --directory "$study" \
  --answers "$study/notes.json" > "$study/note-forms.json"
```

评分员按「题中困难或变化范围」「解决它的具体条件」分别给 0 或 1 分，填写 `reviewer`、`reason` 和 `points`。将填好的 `grade` 组成 `note-grades.json` 数组。分项计入所有已评短句，版本均分差只用完成六题的读者。

```bash
bun run math evaluate-definitions --phase score-notes --directory "$study" \
  --answers "$study/notes.json" --grades "$study/note-grades.json"
```
