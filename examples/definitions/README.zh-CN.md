# 定义提取、讲解与试点评测

在 Debian 工作树根目录运行。网页构建会自动获取 [frontend-revision](../../frontend-revision) 指定的前端提交。首轮原型基于运行时 fc364dda 和前端 8061d4d，原型、方案和样例的原始内容摘要保存在 [baseline.sha256](baseline.sha256)。

~~~sh
export PATH=/root/.bun/bin:/root/.elan/bin:/usr/local/bin:/usr/bin:/bin
export DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap
bun scripts/build.ts
bun run build:web
bun examples/definitions/calibrate.ts
bun examples/definitions/replay.ts /tmp/definition-demo
~~~

每次回放选新目录。打开生成的 lesson.html，展开「记号与关键引理」后点击「查看第 3 段的应用」。proof.md 由同一份段落生成。回放中的讲解、复述和审核使用预录数据。calibrate.ts 单独运行固定版本的 Lean，核对 Transfer.lean 的摘要和三个声明。该检查覆盖像上的分解定理、同和奇偶性与同和异积。

~~~sh
bun bin/math.ts definitions --examples examples/definitions/examples.json --reply examples/definitions/reply.v2.json > /tmp/library.json
bun bin/math.ts definitions --library /tmp/library.json --question '已知两个自然数的和，能否确定它们的积？' --observation examples/definitions/product.observation.json --reply examples/definitions/product.reply.json
bun bin/math.ts definitions --lesson /tmp/library.json --example even --markdown /tmp/definition-demo/even.lesson.json
bun bin/math.ts definitions --artifact /tmp/definition-demo/artifact --reply /tmp/definition-demo/artifact.reply.json
~~~

旧版 reply.json 可照原命令回放。旧迁移记录可用原库、题目和 --reply 导入，旧 blocked 进入 review。新题默认为 decide，预设为真的证明用 --mode prove。首次仅传 --library 和 --question 取得观察请求，用 --reply 校验目标与线索。将结果作为 --observation 传入第二轮，接着用 --reply 校验应用。--run 自动执行两个隔离会话。能否应用与命题真假分别判断，未通过独立验收的建议保留 advisory。问答题面从第 0 段开始，解答为第 1 段。Lean 每个声明独立编号，段内偏移按 UTF-16 计算，右端不含。重复引文须选更长的唯一片段。

已有审阅稿可用 definitions --artifact DIR/artifact 取得请求。加 --reply FILE 或 --run 得到定义库 LIB。用 definitions --lesson LIB --artifact DIR/artifact 生成写作请求，依次追加 --draft FILE、--reader FILE、--audit FILE 取得下一步，最后保存审阅记录为 LESSON。也可用 --run 执行三个独立角色。普通问答把 --artifact DIR/artifact 换成 --example ID，可指定 --language zh 或 en。--markdown LESSON 重检摘要后导出。已有 Lean 运行目录支持下列报告命令。

~~~sh
bun bin/math.ts informalize --phase report --directory DIR --lesson LESSON --output /tmp/lesson.html
~~~

报告遇到来源、策略、引文或复核不匹配会显示原审阅稿，并在命令输出中给出 fallback。单独生成的讲解随指定它的报告导出。在线阅读器从已存的正文引用派生现有定义的跳转。用同一版材料时可直接回放 LESSON。

新讲解使用 `definition-exposition-v2`。写作者依次给出题面线索、定义、代入和第一步。独立读者只看到前三句、题面、原证明各段和自测题，需自己写出第一步、引用首次推导的原文并作答。审阅者核对两份推导和边界问题。读者提出的每个缺口都要有可见原文引文和解释。角色提示、输出结构和材料均参与校验。已有 `definition-exposition-v1` 讲解按原策略回放。

## 盲读和求解器对照

[pilot.zh.json](pilot.zh.json) 包含三个主题、六道来源题和十二道留出题。family 标识母题和解法来源，换数字、译题和改名版本沿用相同 family。协调员复核同源性、定义的量词与适用边界，以及候选是否暗含留出题答案。程序检查重复标识、归一化题面、校准题、直接泄漏和明显的题目常数。求解器提示由题组的通用 hint 冻结，自动提取质量单独计分。

读者名单为 JSON 数组，例如 [{"id":"p1","level":"new","origin":"preset"},{"id":"p2","level":"new","origin":"preset"}]。origin 取 human、model 或 preset。每个来源与先修水平的组合内随机均衡分配版本。省略 --roster 时仅准备模型请求。模型和推理强度在准备阶段冻结，默认 deepseek-flash、high，每题每组独立会话的总时限为 180 秒。若提供商支持版本化模型标识，可直接用 --model 指定。

~~~sh
bun bin/math.ts evaluate-definitions --phase prepare --input examples/definitions/pilot.zh.json --roster readers.json --directory /tmp/definition-study
bun bin/math.ts evaluate-definitions --phase blind --directory /tmp/definition-study --answers answers.json > forms.json
bun bin/math.ts evaluate-definitions --phase score --directory /tmp/definition-study --answers answers.json --grades grades.json
~~~

1. 协调员保管 private.json。按 packet 取读者目录，先分发 reading.json，计时并收起正文后发 recall.json，最后独立发 transfer.json。elapsedMs 为各题阅读或作答毫秒数。将已填写行合为 answers.json 数组，漏答时省略整行。
2. 配有工作流执行器和模型目录时，运行 evaluate-definitions --phase run --directory /tmp/definition-study --codex PATH --profile DIR，可追加 --task extract 或 --task solver。完整提示、仅定义和无提示的请求按题配对。已保存回答会跳过，失败另存。也可把外部运行的 key、origin、model、effort、seconds、sessionId、elapsedMs、tokens、reply 组成对象并加入 answers.json。缺失令牌用 null。请求文件名中的 UUID 即 key。
3. 只把 forms.json 交给独立评分员。按 rubric 逐项填 0 或 1，回忆两项，迁移三项。gap 记录重建缺口，misuse 标记误用。提取逐条检查前提、映射与可用性，covered 填实际覆盖的 source-1 或 source-2。求解器逐题填第一步、误用、独立验收结论和验收依据 receipt。failure 取 none、retrieval、deduction、statement 或 timeout。预设证明题的反例提交题面复核。将填写完成的 grade 对象组成 grades.json 数组。
4. 报告按来源分组，完整读者的平均迁移分差为主指标。比例附 Wilson 95% 区间，均值附样本方差与标准误。未收到、未评分、零候选时的精度均可区分。配对结果列出完整提示相对各对照的新增与丢失题目。预录数据只验证流程。M4 启用条件见[执行方案](../../docs/execution/definition-learning.zh-CN.md)。

## 加难题组和短记忆盲评

[challenge.zh.json](challenge.zh.json) 沿用试点的六道来源题，把首轮的候选段落作为本轮对照，另配六段精简试读稿和十二道新留出题。准备时把上面的 --input 改为 examples/definitions/challenge.zh.json，另选新目录。不同批次分别计分。

读完每题后，先收一句不超过 42 个 Unicode 码点的短记忆，再发回忆题。协调员在 notes.json 数组的每一行保留 reading.json 的 key 和 problem，把原话写进 memory。模型读者可加 sessionId。评分员只收到打乱顺序的短句、两项评分依据和空白评分表。

~~~sh
bun bin/math.ts evaluate-definitions --phase blind-notes --directory /tmp/definition-study --answers notes.json > note-forms.json
bun bin/math.ts evaluate-definitions --phase score-notes --directory /tmp/definition-study --answers notes.json --grades note-grades.json
~~~

独立评分员填写每个 grade 的 reviewer、reason 和 points，按原句明确表达或直接蕴含的内容，分别给「题中困难或变化范围」「解决它的具体条件」打 0 或 1 分。把填写后的 grade 对象组成 note-grades.json 数组。分项计入所有已评短句，版本均分差只用完成全部六题的读者。报告列出漏答与待评项。短记忆、看题面后重建证明、携带本人短记忆解新题分别报告。

## 真人盲读页面

按先修水平登记匿名读者，名单中的 origin 填 human。使用上面的 prepare 命令准备独立试验目录，再运行以下命令。每位读者对应 private.json 中一个 packet。协调员每次只发送该目录下本阶段的 HTML 文件。先发 reading.html，收回计时记录并请读者关闭正文后发 recall.html，最后发 transfer.html。三个文件可离线打开，读者完成每一阶段后点击「下载记录」。将所有返回的 JSON 文件放入试验目录外的 returns 目录。

~~~sh
bun examples/definitions/readers.ts pack /tmp/definition-study
bun examples/definitions/readers.ts collect /tmp/definition-study /tmp/returns/*.json > /tmp/reader-answers.json
bun bin/math.ts evaluate-definitions --phase blind --directory /tmp/definition-study --answers /tmp/reader-answers.json > /tmp/reader-forms.json
bun bin/math.ts evaluate-definitions --phase score --directory /tmp/definition-study --answers /tmp/reader-answers.json --grades /tmp/reader-grades.json
~~~

阅读阶段计时从题目出现开始，到点击下一题或完成为止。合并时回忆答案使用同题阅读时间，迁移答案使用该题作答时间。回忆作答耗时保存在原始下载文件。跳过的题在报告中列为缺失。保留原始下载文件，按同一参与者同一阶段一份记录合并。独立评分员按上面的规则从 reader-forms.json 填写 reader-grades.json。
