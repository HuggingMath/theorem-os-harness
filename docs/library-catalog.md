# 检索和安装 Lean 数学库

一个发行版由库名 `owner/name`、版本 `revision` 和 `catalog.json` 的 SHA-256 确定。目录记录公开接口、依赖、来源和源码摘要。检索只读目录，选中模块后再读取 `objects/<sha256>.lean` 并核对内容。

## 在本地查找声明

从仓库根目录查询工作台[自带的数学库](../resources/theorem-os-library/README.md)。以下命令只需要 Bun 和仓库依赖。

```bash
catalog=resources/theorem-os-library/release/catalog.json
bun run math library-catalog inspect --catalog "$catalog"
bun run math library-catalog search --catalog "$catalog" \
  --query TheoremOS.BooleanCube.sign_sq
```

`inspect` 输出 `catalogDigest`、工具链、模块数和声明数。搜索结果中，`namedReferences` 给出完整名称对应的模块和导入语句，包括 `structure`、`class` 和 `inductive`。`hits` 列出相关定理和定义。上例应找到 `import Submission.Library.TheoremOS.BooleanCube.Fourier`。

按题意检索可用 `--query` 传入关键词，按目标检索可用 `--goal` 传入 Lean 类型。两者可以并用。默认发行版附有与源码摘要对应的中英文说明。目标检索优先比较结论，也参考前提和完整类型。实际使用前请核对源码中的 `section` 变量、实例和假设。

## 为题目选择模块

把上一步确认的 `catalogDigest` 填入 `DIGEST`。`problem.lean` 是题面，`task.md` 是可选的求解指令。输出文件和锁文件都需要新路径。

```bash
bun run math library-catalog select --catalog "$catalog" --sha256 DIGEST \
  --source problem.lean --task task.md --output selected-pack.json
```

`selected-pack.json` 包含选中的源码，可交给 `bootstrap-lean-task --library-pack`。`selected-pack.json.lock.json` 记录库名、版本、目录摘要和各模块摘要。使用宿主统一管理 Lean-Eval 库时，按[宿主配置](LIBRARY-HOST-CONFIG.md)选择发行版。

[选库逻辑](../src/solver/libraryCatalog.ts)按以下顺序处理依赖。

1. 题面显式 `import Submission.Library.…` 的模块及其传递依赖必须装入，单独计算。
2. 自动选择默认最多四个根模块。任务文字中提到的公开声明完整限定名按首次出现顺序优先，可带 `_root_.` 前缀。短名参与普通检索。
3. 剩余名额由前七个定理目标和任务文字轮流选取。每个模块只保留最匹配的声明，已选依赖不重复占用名额。

所有模块及其依赖都要通过声明冲突、总文件数和字节预算检查。必需模块无法装入时命令报错，自动候选超出预算时跳过并记录原因。选库保留题面原文，证明使用模块时再添加导入。

## 在求解过程中补装

Web 工作台为 Mathlib 任务提供所选发行版。CLI 用 `run --library-catalog FILE --library-catalog-sha256 DIGEST` 启用完整目录。工作树中的 `LIBRARY.json` 记录目录、原题回执、起始提交和已安装源码。

绑定 `THEOREMOS_LIBRARY_HOST_CONFIG` 的任务只能查询获准且已安装的模块。请用 `knowledge` 读取授权目录。传入 `--library-catalog` 会触发 `library_knowledge_catalog_unauthorized`。[授权目录的生成与读取](LIBRARY-HOST-CONFIG.md#installed-knowledge-authorization)

```bash
theorem-os library search --worktree WORKTREE --query '数学关键词' --goal 'Lean 目标'
theorem-os library get --worktree WORKTREE --name TheoremOS.BooleanCube.sign_sq --max-bytes 16000
theorem-os library request --worktree WORKTREE --name TheoremOS.BooleanCube.sign_sq \
  --reason '用符号函数的平方等于一化简目标'
```

- `search` 可查整个发行版，`installed-frozen` 表示模块已冻结在本题中，`not-installed` 表示可申请安装。默认返回 10 条，`--limit` 允许 1 至 32。
- `get` 按完整限定名读取模块。`--max-bytes` 限制整页 JSON 的 UTF-8 字节数。把 `source.nextOffset` 传给 `--offset` 直到 `source.complete` 为真。
- `request` 可重复传 `--name`，一次最多八个不同声明。团队成员把声明名、用途和所需前提发给 Lead，由 Lead 提交。单人运行可直接提交。`already-installed` 表示均已安装。收到 `queued` 后，保存源码和 `RESEARCH.md` 并结束本轮。

宿主读取 `LIBRARY_REQUEST.json`，核对原题、目录、提交关系和已装模块，再检查新依赖与预算。无效请求会记录原因并移除。有效请求令当前运行返回 `library_requested`。CLI 调用方据此准备新工作区和回执。[请求校验](../src/solver/libraryAccess.ts)

工作台自动用相同原题和任务文字建立新一轮运行，保存已批准的题面证据和路线。共享工作树中的源码、笔记和续跑附件供下一轮参考。新模块须通过启动检查，整题由 S3 独立验收。`library-research.json` 记录各轮回执、安装模块和续跑关系。各轮共用求解时间、轮次和 token 预算。预算耗尽或有限 token 预算缺少用量回执时停止续跑。[工作台续跑实现](../apps/web/libraryResearch.ts)

## 怎样判断库是否被使用

安装、推荐和证明引用分别记录。已装模块的推荐最多展示三条定理或定义。团队由 Lead 分配任务，成员在同一工作树中导入和检查声明。单人求解在首次调度前，还可由宿主尝试自动应用已安装的定理。[求解流程](../src/solver/research.ts)

自动应用只从摘要匹配的定理中选择最多 12 条。优先保留点名定理、排名靠前的候选以及能直接匹配结论或局部前提的候选。检索器最多补搜八个不同前提，选入至多三条辅助定理，与对应的主定理共用这 12 个名额。[候选选择](../src/solver/installedLibraryContext.ts)

宿主尝试 `exact`、`apply`、`Iff.mp`、`Iff.mpr`、`Eq.symm`、一次正向 `rw` 和 `refine'`。辅助定理只展开一层，每个成功分支必须关闭全部目标。所有原始目标共用至多 30 秒，还受剩余时间和证明检查限额约束。[Lean 应用检查](../src/solver/libraryApplication.ts)

查看最终报告的 `libraryUsage`。引用必须来自独立验收的证明，并能核对全部原始目标、提交、声明摘要和固定发行版。证据不全时只列已知引用，总数显示未知。摘要最多保留 64 个不同声明并注明省略数。[引用统计](../apps/web/libraryUsage.ts)

## 构建和部署自己的发行版

每个输入包要包含完整的本地依赖。重复模块的字节和来源必须一致，不同模块中的公开声明不能重名。输出目录需为新路径。

```bash
bun run math library-catalog build \
  --pack core-pack.json --pack algebra-pack.json \
  --id example/lean-library --revision v1 \
  --environment mathlib --output ./library-v1
```

将 `./library-v1/catalog.json` 和输出的 `digest` 分别传给 `--catalog` 和 `--sha256`。上游模块的 `origin.kind` 为 `upstream`。经宿主验收并以 `keepOriginals` 提取的模块标为 `run`，记录运行 ID、提交和回执摘要。[本地模块来源](../resources/theorem-os-library/authoring.json) · [完整源码](../resources/theorem-os-library/authored/)

部署自定义 Mathlib 发行版时，将目录和 `objects/` 一起装入 worker 镜像。预检构建和运行时须同时设置相同的 `THEOREMOS_LIBRARY_CATALOG` 和 `THEOREMOS_LIBRARY_CATALOG_SHA256`。Agent 默认读取 `/opt/theoremos-library/release/catalog.json`，用 `THEOREMOS_AGENT_LIBRARY_CATALOG` 可指定摘要相同的可读副本。[配置实现](../apps/web/frozenLibrary.ts)
