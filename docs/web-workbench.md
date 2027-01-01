# 网页研究工作台

工作台接受自然语言、TeX 和 Lean 题目。浏览器客户端由 [TheoremOS 产品仓](https://github.com/HuggingMath/TheoremOS/tree/main/frontend)维护，构建时使用 `frontend-revision` 指定的提交。[Web 后端](../apps/web/server.ts)管理账号和队列，通过 Docker 启动求解容器。证明和最终验收使用与 CLI 相同的[求解器](solver-modules.md)。

[提交题目](#提交题目) · [配置模型](#配置兼容-responses-api-的服务) · [部署到服务器](#部署到服务器) · [长任务恢复](#长任务恢复) · [运维指南](web-operations.md)

## 本地启动

准备 Linux、Git、Bun、Node.js 22+ 和 Docker Engine / Compose。宿主机需要允许非特权用户创建用户命名空间，并提供 `/dev/fuse`。首次构建会下载前端、Codex CLI、Lean 和 Mathlib 依赖。为每个并发 Mathlib 运行预留约 30 GiB 可用磁盘。

在仓库根目录先生成 `out/web` 和 `out/web-report`，再构建 Web 服务、求解和 PDF 编译镜像。[Dockerfile](../apps/web/Dockerfile) · [Compose 配置](../apps/web/compose.yml)

```bash
git clone https://github.com/HuggingMath/theorem-os-harness.git
cd theorem-os-harness
bun install --frozen-lockfile
bun run build:web
THEOREMOS_SOURCE_COMMIT=$(git rev-parse HEAD) docker compose -f apps/web/compose.yml build worker web tex
docker compose -f apps/web/compose.yml up -d web
docker compose -f apps/web/compose.yml ps
```

使用 GHCR 时，按[发布镜像](web-operations.md#发布镜像)设置 `THEOREMOS_IMAGE_TAG`，拉取并核对同一版本的三个镜像，然后启动服务。

```bash
docker compose -f apps/web/compose.yml -f apps/web/compose.ghcr.yml up -d --no-build web
```

打开 <http://127.0.0.1:8787>，在设置里选服务商、模型和 Key。直接用 Bun 启动后端时，在构建前端和 worker 镜像后运行 `bun run web`。服务会核对浏览器访问地址与 `THEOREMOS_WEB_PUBLIC_URL`。

### 停止本地服务

```bash
docker compose -f apps/web/compose.yml down
```

正常停止会取消未完成的任务。需要保留运行进度的部署，请先[排空队列](web-operations.md#维护与排空)。

## 提交题目

新任务默认使用 TheoremOS 数学环境（`mathlib`），包括固定版本的 Lean、Mathlib 和 `theorem-os/core`。预检、形式化和求解按同一环境读取源码。查看已有任务时，以它保存的环境和原题摘要为准。[环境清单](../resources/mathlib/environment.json) · [库目录](library-catalog.md)

### 自然语言与 TeX

输入原文（最多 32 KiB），选择参与方式后发送。

- **自动推进**。Lean 陈述编译通过后，团队即可开始证明。后台审核另外核对陈述与原文的含义。打开形式化记录查看审核意见，核验具体量词、假设和结论。
- **先审路线再开工**。先核对原题和生成的 Lean 陈述，确认后再审阅 Lead 提交的首轮路线。等待路线批准期间暂停解题计时。
- **只生成题面**。在 `formalize.html` 单独生成并检查陈述，确认后可带入研究草稿。更改原文或环境后需要重新生成。直接编辑已带入的 Lean 源码会形成新的 Lean 题目。

服务保存编译证据和独立的 `backgroundReview` 结果。编译失败时可以查看 Lean 诊断。若证明队列已满，形式化记录会显示 `formalization_research_queue_failed`。选择「继续证明」可复用已冻结的陈述和服务商配置。[题意核对](formalization-fidelity.md)

### 复核 Lean 草稿

打开 `formalize.html?mode=review`，输入原题和已有的 Lean 草稿，选择「开始复核」。按 UTF-8 编码计算，原题最多 32 KiB，草稿最多 128 KiB。系统按提交内容保存两份输入，在草稿副本中移除证明和注释，编译陈述后核对题意。

在复核记录中查看结论、差异和待确认的问题。修改原题或草稿后，重新提交复核。要开始证明，请在工作台提交核对后的 Lean 源码。

### Lean 文件和项目

单文件求解接受 UTF-8 的 `.lean` 源码，最多 128 KiB，至少包含一条命名的 `theorem` 或 `lemma`。研究任务说明最多 8,000 字节。预检用固定环境编译源码，可以按诊断位置修改，无需调用模型。

检查多文件项目时，打开「检查 Lean 项目」，选择 Lake 根目录和目标文件，或粘贴含 40 位提交号的公开 GitHub 文件永久链接。浏览器提交目标、递归导入的项目源码和可用的工具链、Lake 配置与依赖清单。含目标最多 512 个模块，单个文件最多 4 MiB，源码合计最多 16 MiB。[输入限制](../apps/web/shared.ts)

项目预检依据 `lakefile.toml` 的 `srcDir`、`roots`、`globs` 和可执行入口定位文件，使用预装依赖逐个编译。服务跳过 `lakefile.lean` 和外部包安装。修改本地依赖后请重新选择目录。

`sorries` 统计 Lean 发出的 `sorry` 警告。`ready` 表示编译通过且收到这类警告，`complete` 表示编译通过且未收到。多个占位符可能只产生一条警告。要确认整题通过，请查独立验收结果。

对于含待证目标的源码，预检还会尝试用 Lean 证明目标的否定。`sanity.risks` 列出可能缺少的假设，例如求导时缺少可微性。`sanity.search` 为 `inconclusive` 表示本轮未找到反例，`unavailable` 表示检查暂不可用。两种情况都允许继续求证。

新任务启动时，服务按原题和固定依赖核查反例。求解持续 10 分钟没有新的证明进展时，服务可扩大搜索范围复查一次。只有 Lean 核验了完整目标的否定，才会将 `sanity.search` 记为 `refuted`，以 `statement_refuted` 停止该次求解。请核对 `sanity.refutations` 中的目标和证明，修改陈述后重新提交。[反例检查](../apps/web/statementSanity.ts)

### 团队与预算

原生团队默认最多 4 人，可设为 2–8 人，包含 Lead。成员共用本次运行的工作树。可用「指导 Agent」把建议交给 Lead 在下一轮接收，提交后可查投递回执。对话追问用于讨论，首轮路线需要单独批准。[团队协作](../research/PROTOCOL.md)

默认服务商使用 Sub2API 的 `deepseek-flash`。形式化与证明的推理强度默认均为 `high`。形式化请求可用 `researchEffort` 单独指定证明强度，省略时沿用 `effort`。已保存的任务使用各自的配置。

时间、Token 和证明轮次留空或填 0 表示该项不限。填写正数时，服务接受以下范围。[请求校验](../apps/web/server.ts) · [形式化限制](../apps/web/formalizationTypes.ts)

| 阶段 | 时间 | Token | 证明轮次 |
| --- | --- | --- | --- |
| 形式化 | 30–1,800 秒 | 10,000–2,000,000 | 由生成流程控制 |
| 证明 | 30–900 秒 | 10,000–100,000,000 | 1–20 |

后台审核使用形式化剩余的 Token 和原任务截止时间。环境准备和最终验收单独计时。服务商按实际用量计费，单轮请求结束后报告的用量可能超过设定值。

## 查看结果与继续研究

在「解题过程」中打开目标，核对声明、候选版本、诊断和回执。运行中的源码可以复制、下载或与原题对照。标为「源码片段」的下载以 `.partial.txt` 结尾。完整题目的本地验收以结果中的 `evaluated_passed` 为准。自然语言原题还需查看对应的题意审核。

- **复核证明**。报告中的「证明结构」列出目标、辅助声明、公理和记录的引用。下载本地复核包后，按包内 README 运行 `lake build Submission` 和 `lake env lean Check.lean`，检查源码与公理依赖。
- **阅读讲解**。启用了讲解的 worker 支持 Sub2API 的 `deepseek-flash`。通过验收且题面已确认时，服务默认逐个目标生成讲解。API 可用 `autoExplain: false` 关闭，或用 `explanationLanguage` 选择 `zh`、`en`。每个开始生成的目标消耗一份讲解额度。「问为什么」按次调用服务商，和讲解一样单独计费。[证明讲解](informalization.md) · [导出论文](lean-to-tex.md)
- **创建新研究**。「从这一版继续」把指定提交的源码作为参考附件带入新任务，由宿主重新检查。可在[研究空间](research-space.md)查找解答、邀请成员或引用库声明。在新任务中选择知识目录时，服务会固定目录摘要。[定理知识库](theorem-knowledge.md)
- **分享与归档**。通过验收后可创建只读分享链接，持有链接的人可查看题目、证明和所列运行信息。停止分享或删除运行会使链接失效。需要完整事件、诊断、源码和回执时，请先下载研究归档。

### 草稿与运行记录

工作台按账号保存当前标签页中的草稿，匿名使用时按会话保存。任务草稿包含原题、研究任务和执行设置，密钥单独管理。导入草稿或运行档案时先预览，确认后载入输入。若提交响应丢失，先核对运行列表，再用原请求标识重试。修改题目或配置时使用新的标识。

Compose 用 `research-data` 卷保存 `/var/lib/theorem-os` 下的记录，`bun run web` 默认使用 `out/web-data`。一个数据目录由一个 Web 服务进程写入。登录账号可跨设备读取记录，匿名会话需要保留有效 Cookie。每个所有者最多保存 40 条运行记录。删除已结束的运行会释放容量，并删除该运行的归档。已导入的知识目录有独立版本。

## 协作 HTTP 接口

接口遵循当前会话的访问权限，写入时检查来源和 CSRF。路径中的 `:id` 是 Web 记录 ID。向 Lead 投递指导时，另从当前观测中读取 `solverRunId`。

`POST /api/runs` 支持 `requestId` 或 `Idempotency-Key` 请求头。两者同时提供时须相同。标识由 1–128 个字母、数字、下划线或连字符组成。相同所有者、标识和配置返回原记录，配置冲突返回 409，原记录已删除返回 410。形式化提交也可以用 `requestId` 核对重试。

| 接口 | 用途 |
| --- | --- |
| `GET /api/research/messages`、`GET /api/research/messages/unread` | 登录后读取私信列表或未读总数 |
| `GET /api/research/messages/:peerId` | 读取最近 50 条私信，用 `before` 向前翻页 |
| `POST /api/research/messages/:peerId`、`POST /api/research/messages/:peerId/read` | 用 `{ requestId, text }` 发送私信，或用 `{ requestId, through }` 标记已读到指定序号 |
| `GET /api/runs/stream` | 接收 `runs-changed` 通知后，再读取运行列表 |
| `GET /api/runs/:id/observation` | 获取当前求解轮次、成员、进展和证据 |
| `GET /api/formalizations` | 查询任务和服务能力 |
| `POST /api/formalizations` | 提交 `original` 生成题面。`solve: true` 开启证明，配合 `humanReview: true` 要求人工确认。复核已有草稿时一并提交 `original` 和 `fixedDraft`，两项开关均须关闭 |
| `GET /api/formalizations/:id`、`DELETE /api/formalizations/:id` | 读取或删除形式化记录。草稿记录的 `status: "audited"` 表示复核已完成，结论见 `draftReview.verdict`（`approved`、`changes_requested` 或 `unknown`），待确认的问题见 `draftReview.questions` |
| `POST /api/formalizations/:id/confirm`、`research`、`cancel` | 分别确认 `evidenceSha256`、继续证明或取消任务 |
| `GET /api/runs/:id/events?after=N` | 按序号分页读取已保存事件，返回保留范围 |
| `GET /api/runs/:id/tasks/:taskId/source?version=V` | 指定任务版本的 owned-file 源码与身份 |
| `GET /api/runs/:id/checks/:receiptId` | 已记录的检查回执 |
| `POST /api/runs/:id/plan-approval` | 用 `{ id, planVersion }` 批准原生团队发布的路线 |
| `POST /api/runs/:id/lead-guidance` | 在进行中的 Skill 会话提交 `{ id, solverRunId, text }`，指导内容最多 2,000 字 |
| `GET /api/runs/:id/guidance/:guidanceId` | 查询指导投递状态 |
| `GET /api/runs/:id/commands/:commandId` | 查询原命令回执、应用或投递状态 |
| `POST /api/runs/:id/archive`、`GET /api/runs/:id/archives/:archiveId` | 保存与下载可复核归档 |
| `GET /api/runs/:id/download`、`GET /api/runs/:id/snapshot` | 下载完整研究归档或运行快照 |
| `GET /api/knowledge/catalogs`、`GET /api/knowledge/search` | 不可变目录版本和检索 |
| `GET /api/knowledge/:entryId` | metadata/source/dependencies/consumers/finding 视图，保留分页范围 |
| `GET /api/modules` | 实际可用模块注册表 |
| `POST /api/precheck` | 提交 `{ environment, source }`。项目另传 `project`，含目标路径 `target` 和 `dependencies: [{ file, source }]`。同一 `checkScope` 的检查被取代时返回 409 |
| `GET /api/runs/:id/outline`、`GET /api/runs/:id/verification-kit` | 查看候选证明结构或下载复核包 |

`theorem-os.web-archive.v2` 按源码摘要在 `sourceBlobs` 中保存原文。解析存档时也要支持内联文本。核对覆盖范围和 `summary.digest` 后，可按需提取证据。恢复执行需要专门的[恢复点](#长任务恢复)。

## 配置兼容 Responses API 的服务

部署者可通过 `THEOREMOS_WEB_PROVIDERS` 配置服务商。每项使用唯一的 `id`、显示名 `name` 和 `baseUrl`。公网使用 HTTPS，`host.docker.internal` 和私有 IPv4 地址可以使用 HTTP。Base URL 中请省略凭据、查询参数和片段。[配置校验](../apps/web/config.ts)

```bash
export THEOREMOS_WEB_PROVIDERS='[{"id":"sub2api","name":"Sub2API · DeepSeek","baseUrl":"http://host.docker.internal:8080/v1"},{"id":"openai","name":"OpenAI","baseUrl":"https://api.openai.com/v1"}]'
docker compose -f apps/web/compose.yml up -d web
```

上例是默认列表。Compose 通过 `host-gateway` 访问宿主机网关。直接用 Bun 运行时，宿主机也要能解析该地址。Sub2API 形式化和讲解使用 `sub2api` 的 HTTP `/v1` 网关。其他兼容 Responses 的 HTTPS 服务可用于形式化，支持情况见 `GET /api/formalizations`。

登录后可通过 `PUT /api/providers/custom` 添加个人服务地址，每个账号最多 8 个。请填写公网 HTTPS 域名和基础路径，如 `https://api.example.org/v1`，省略 `/responses`。连接检查 `POST /api/providers/:id/check` 读取模型列表。[地址规则](../src/runtime/codexConnectivity.ts)

手填 Key 优先。留空时，后端依次查找账号保存的 Key 和管理员可用的服务端 Key。开启账号密钥库后，用户可选择「保存到我的账号」。密文绑定账号、服务商和地址，页面仅显示末四位。浏览器也可只在当前标签页记住 Key。每次运行用独立的 Codex 配置，Key 通过标准输入传给 worker。[密钥库](../apps/web/keyVault.ts)

### 账号登录

本机回环地址默认匿名。公开地址默认启用 `email`，需要设置发信服务与发件人。下面的示例从部署环境读取 SMTP 地址和凭据。

```bash
export THEOREMOS_WEB_PUBLIC_URL=https://workbench.example.org
export THEOREMOS_WEB_AUTH=email
export THEOREMOS_WEB_MAIL_FROM='TheoremOS <login@example.org>'
export THEOREMOS_WEB_ALLOWLIST='alice@example.org'
export THEOREMOS_WEB_ADMINS='admin@example.org'
docker compose -f apps/web/compose.yml up -d web
```

预先设置 `THEOREMOS_WEB_SMTP_URL`。本机调试可用 `log:` 在服务日志中读取验证码。默认从环境变量和数据目录下的 `allowlist.txt` 读取白名单。开放注册时设 `THEOREMOS_WEB_SIGNUP=open`，并核对条款和隐私页的版本。管理员可以管理白名单、暂停或恢复账号。

管理员邮箱由 `THEOREMOS_WEB_ADMINS` 指定，可直接登录。管理员可在「账号与权限」中查看白名单条目的来源，在线增删 `allowlist.txt` 中的邮箱。由环境变量指定的邮箱需在部署配置中修改。

登录用户提交新题时，默认勾选允许管理员只读查看原题、后续提问和回答。可以在发送前取消勾选，浏览器按账号记住选择。已有对话保留原权限。通过「历史 → … → 共享给管理员」手动共享时，管理员只能看到共享当时的内容。选择「停止共享给管理员」、删除对话或删除账号均可撤销访问。管理员可在「账号与权限」筛选「有共享对话」，展开账号后点击「查看对话」。

通过邮箱验证码登录后，可在账号窗口设置密码和结束邮件偏好。已有用户名账号可用密码登录。密码至少 12 个字符、最多 256 字节。删除账号前请下载需要的记录。删除会终止活动任务，服务在当前额度窗口保留用量摘要。

对接 HuggingMath 时，配置 `THEOREMOS_WEB_HUGGINGMATH_CALLBACK_URL` 和 `THEOREMOS_WEB_HUGGINGMATH_CLIENT_SECRET`。贡献者名单使用 `THEOREMOS_WEB_HUGGINGMATH_ALLOWLIST` 或 `THEOREMOS_WEB_HUGGINGMATH_ALLOWLIST_FILE`。[HuggingMath 集成](huggingmath.md)

### 环境变量

下表列出后端启动参数。使用 Compose 时，核对 [compose.yml](../apps/web/compose.yml) 中映射到容器的变量。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `THEOREMOS_WEB_PUBLIC_URL` | `http://127.0.0.1:8787` | 浏览器实际访问的 origin，不带子路径 |
| `THEOREMOS_WEB_PROVIDERS` | Sub2API、OpenAI | 服务商 JSON 数组 |
| `THEOREMOS_WEB_ACCOUNT_PROVIDER_URLS` | 空 | 部署者按账号 UUID 覆盖已配置服务商的地址，格式为 `{"账号 UUID":{"服务商 ID":"Base URL"}}`，需要 `email` 登录 |
| `THEOREMOS_WEB_UNLIMITED_JOB_SLOTS` | `0` | 设为 `1` 可取消证明和讲解的并发与队列名额限制 |
| `THEOREMOS_WEB_PROOF_SPARE_SLOT` | `0` | 公平队列的临时证明名额上限，0–2，第二个名额要求两项证明明确暂停等待审批，详见[单机慢任务与账号隔离](web-operations.md#单机慢任务与账号隔离) |
| `THEOREMOS_WEB_PROOF_QUEUE_SPARE_MINUTES` | `0` | 常规证明名额已满时，其他账号可申请第一个临时名额的排队分钟数，1–60，0 关闭，需开启公平队列和临时证明名额 |
| `THEOREMOS_WEB_CONCURRENCY` | `1` | 同时运行的证明研究数，1–8 |
| `THEOREMOS_WEB_QUEUE_LIMIT` | `8` | 等待和执行中的证明总数，1–32 |
| `THEOREMOS_WEB_FAIR_QUEUE` | `0` | 设为 `1` 并启用并发上限后，各队列按账号轮转。每账号最多同时运行 1 个证明、1 个形式化、1 个后台审核、1 个讲解和 2 个预检。证明可额外排队 1 个 |
| `THEOREMOS_WEB_FORMALIZATION_CONCURRENCY` | `1` | 形式化生成与后台审核各自的并发数，1–8 |
| `THEOREMOS_WEB_EXPLANATION_CONCURRENCY` | `1` | 讲解并发数，1–8，最多同时接纳 4 组讲解 |
| `THEOREMOS_WEB_GENERATION_BURST_SLOTS` | `0` | 公平队列且资源持续充足时，形式化生成与讲解共享的临时名额，0–2，详见[多用户负载保护](web-operations.md#多用户负载保护) |
| `THEOREMOS_WEB_PRECHECK_CONCURRENCY` | `2` | Lean 预检并发数，1–8 |
| `THEOREMOS_WEB_PRECHECK_BURST_CONCURRENCY` | `0` | 公平队列且资源持续充足时的 Lean 预检并发上限，1–8，0 关闭，详见[多用户负载保护](web-operations.md#多用户负载保护) |
| `THEOREMOS_WEB_CPU_SHARES` | `0` | Compose 中 Web 容器的相对 CPU 权重，0 沿用 Docker 默认值 |
| `THEOREMOS_WEB_MAX_IO_PRESSURE` | `0` | I/O 全局停顿达到此百分比时暂停派发，1–100，0 关闭 |
| `THEOREMOS_WEB_MAX_MEMORY_PRESSURE` | `0` | 内存回收全局停顿达到此百分比时暂停派发，1–100，0 关闭 |
| `THEOREMOS_WEB_WORKER_SCRATCH_ROOT` | 空 | Worker 编译临时文件与证明日志的专用绝对目录。需提前创建并以同一路径读写挂载到 Web 容器 |
| `THEOREMOS_WEB_WORKER_RECOVERY_ROOT` | 空 | 新证明恢复点的独立持久目录。需与临时目录分开，以同一路径读写挂载，续跑时保留原卷名 |
| `THEOREMOS_WEB_MIN_ROOT_FREE_GIB` | `0` | Web 容器根分区的最低可用 GiB，低于此值时暂停接单和派发，低于 1.5 倍时并发减半，低于 2 倍时停发临时名额 |
| `THEOREMOS_WEB_MIN_SCRATCH_FREE_GIB` | `0` | 已指定的临时目录和恢复目录各自所在分区的最低可用 GiB，低于此值时暂停接单和派发，低于 1.5 倍时并发减半，低于 2 倍时停发临时名额 |
| `THEOREMOS_WEB_WORKER_IMAGE` | `theorem-os-worker:local` | 运行镜像；Compose 使用固定本地标签 |
| `THEOREMOS_WEB_EXPLANATION_WORKER_IMAGE` | 跟随 `THEOREMOS_WEB_WORKER_IMAGE` | 仅新启动的证明讲解使用；求解、预检和形式化仍使用运行镜像 |
| `THEOREMOS_WEB_TEX_IMAGE` | `theorem-os-tex:local` | 论文 PDF 编译镜像；Compose 使用固定本地标签 |
| `THEOREMOS_WEB_HOST` | `127.0.0.1` | 直接启动时的监听地址；容器内为 `0.0.0.0` |
| `THEOREMOS_WEB_PORT` | `8787` | 直接启动时的端口 |
| `THEOREMOS_WEB_STATIC_ROOT` | `out/web` | 直接启动时的静态文件目录 |
| `THEOREMOS_WEB_DATA_ROOT` | `out/web-data` | 直接启动时的持久目录；Compose 固定为 `/var/lib/theorem-os` |
| `THEOREMOS_WEB_SESSION_TTL_SECONDS` | `2592000` | 持久会话闲置有效期，60 秒至 365 天；有效请求续期 |
| `THEOREMOS_WEB_AUTH` | 公网 `email`，回环地址 `none` | `email` 启用账号登录，`none` 使用匿名会话 |
| `THEOREMOS_WEB_SMTP_URL` | 无 | 发信地址，`smtp://` 或 `smtps://`，含账号密码；回环地址可用 `log:` |
| `THEOREMOS_WEB_MAIL_FROM` | 无 | 验证码邮件和结束邮件的发件人，例如 `TheoremOS <login@example.org>` |
| `THEOREMOS_WEB_ALLOWLIST` | 空 | 逗号分隔的内测邮箱；另可写入数据目录的 `allowlist.txt` |
| `THEOREMOS_WEB_ALLOWLIST_FILE` | 数据目录下 `allowlist.txt` | 白名单文件路径 |
| `THEOREMOS_WEB_SIGNUP` | `allowlist` | `allowlist` 按名单开放邮箱登录，`open` 允许邮箱注册 |
| `THEOREMOS_WEB_TERMS_VERSION` | 开放注册时 `2026-11-07` | 账号同意的条款版本，需与 `terms.html`、`privacy.html` 的版本行一致 |
| `THEOREMOS_WEB_QUOTA_WINDOW_HOURS` | `24` | 用量额度窗口，1 小时至 30 天 |
| `THEOREMOS_WEB_QUOTA_RUNS` | `30` | 每窗口每人研究次数，0 为关闭 |
| `THEOREMOS_WEB_QUOTA_FORMALIZATIONS` | `8` | 每窗口每人形式化次数，0 为关闭 |
| `THEOREMOS_WEB_QUOTA_EXPLANATIONS` | `4` | 每窗口每人证明讲解份数，0 为关闭 |
| `THEOREMOS_WEB_ADMINS` | 空 | 逗号分隔的管理员邮箱，可登录并管理白名单；需要邮箱登录 |
| `THEOREMOS_WEB_ADMIN_KEYS` | 空 | JSON `{"服务商 ID": "Key"}`，管理员 Key 留空时由服务器填入；Key 只放在 `.env` 或密钥管理里 |
| `THEOREMOS_WEB_KEY_SECRET` | 空 | 64 位十六进制，加密账号保存的 API Key；空表示不能保存。只放在 `.env` 或密钥管理里，丢失或更换后已保存的 Key 失效 |
| `THEOREMOS_WEB_CLIENT_IP_HEADER` | 空 | 代理写入的访客地址请求头（如 `cf-connecting-ip`），用于按访客限流 |

## 无模型费用的验证

在仓库根目录安装依赖，检查类型并构建前端。工作台测试通过 `frontend-revision` 加载对应版本的页面和测试代码。

```bash
bun install --frozen-lockfile
bun run typecheck
bun run typecheck:web
bun run build:web
bun run frontend -- bun run test -- tests/webServer.test.ts tests/webJobs.test.ts tests/webPrecheck.test.ts
bun run frontend -- bun run test -- tests/webFormalizations.test.ts tests/formalizationAudit.test.ts tests/webBackgroundReview.test.ts
```

按改动范围选择场景。浏览器场景需要 Playwright Chromium，Docker 场景需要已构建的基础 worker 镜像。

| 验证目标 | 命令 |
| --- | --- |
| 提交、状态更新与结果 | `bun run test:web-ui` |
| [账号切换、草稿、预检、重试与取消](https://github.com/HuggingMath/TheoremOS/blob/main/frontend/scripts/e2e/test-web-review-regressions.ts) | `bun run test:web-review-regressions` |
| Lean 题面预检 | `bun run test:web-precheck` |
| 原生团队与首轮路线审批 | `bun run frontend -- bun scripts/e2e/test-web-native-team.ts`、`bun run test:web-plan-approval` |
| 证明讲解 | `bun run test:web-explain` |
| Docker 中的真实 Lean 检查与取消 | `bun run frontend -- bun scripts/e2e/test-web-runtime.ts` |

Docker 场景使用模拟 Codex 服务，报告写入 `out/web-runtime-smoke/report.json`。加 `--case mathlib-valid` 可单独检查 Mathlib 正例。[测试脚本](../package.json) · [CI 工作流](../.github/workflows/verify.yml)

## 部署到服务器

将 HTTPS 域名反向代理到 `127.0.0.1:8787`，保留原始 Host，并将 `THEOREMOS_WEB_PUBLIC_URL` 设为外部访问的 origin。让代理省略请求体和认证信息的日志。只有端口仅对可信代理开放、且代理会重写来源地址时，才设置 `THEOREMOS_WEB_CLIENT_IP_HEADER`。

Web 容器挂载 Docker socket，在专用宿主机上管理一次性 worker。worker 使用只读根文件系统和独立工作区。嵌套 Bubblewrap 需要用户命名空间、允许挂载 procfs 的隔离配置以及 Mathlib 所需的 FUSE 设备。具体挂载、权限与资源限制见[运行容器参数](../apps/web/runner.ts)。

检查 `/healthz` 返回的提交号和 `/readyz` 的 `ready`、`nativeTeam`。若镜像未就绪，核对 Docker 访问权限、镜像标签和本地拉取结果。若 Lean 检查启动失败，运行[离线 Docker 验证](#无模型费用的验证)。

用对应版本的干净检出目录[记录部署](web-operations.md#记录部署版本)，核对运行中的镜像和实际提供的页面脚本。升级前先[排空队列](web-operations.md#维护与排空)并[验证备份](web-operations.md#备份与隔离恢复)。

### 长任务恢复

服务重启后，先打开原运行核对状态。支持恢复的 worker 会在独立命名卷中保存已停止写入、请求已结算的求解状态、Git 工作区与 Codex 线程历史。卷中含私有研究数据。正常完成、取消或删除运行时，服务尝试清理恢复卷。

1. 查找 `recoveryPoint.digest`，确认最新报告、观测和恢复点对应同一轮。恢复还需要原任务、服务商、模型、冻结配置及可用的恢复卷。
2. 由任务所有者向 `POST /api/runs/:id/resume` 发送 `{ "digest": "恢复点摘要", "apiKey": "" }`。空 Key 使用已保存的授权。同一回执重复提交返回原任务，续跑沿用累计轮次、用量和剩余时间。
3. 若出现 `math_model_turn_unconfirmed`，先核对服务商用量。请求尚未结算、观测领先于恢复点或已跨库轮换时，服务会阻止从更早的状态重放。`math_workspace_full` 指向工作区容量或配额问题，`math_persistence_failed` 指向写入故障。

### 有效容量

队列分别计数。下表为默认限制。先排空任务再更改并发配置。`THEOREMOS_WEB_UNLIMITED_JOB_SLOTS=1` 仅作用于证明和讲解的执行与排队名额。账号用量额度、记录容量及同一证明逐目标生成讲解的顺序独立计算。

| 队列 | 同时执行 | 等待与执行合计 | 账号限制 |
| --- | --- | --- | --- |
| 形式化 | 1 | 8 | 同时接收 2 个 |
| 后台题意审核 | 1 | 8 | 使用原形式化预算 |
| 证明 | 1 | 8 | 最多保存 40 条记录 |
| 提交前 Lean 检查 | 2 | 8 | 每页面 1 个，每分钟 20 次 |
| 讲解 | 1 | 4 | 同时接收 2 个 |

`THEOREMOS_WEB_QUOTA_*` 按时间窗口限制普通账号的使用次数，某类设为 0 会关闭该类功能。已发起的任务即使失败也消耗次数。讲解失败可以重试，原证明的验收结果单独保存。[账号额度](../apps/web/quota.ts)

## 实现位置

| 功能 | 实现 |
| --- | --- |
| HTTP 服务、账号与持久化 | [server.ts](../apps/web/server.ts) · [auth.ts](../apps/web/auth.ts) · [storage.ts](../apps/web/storage.ts) |
| 任务队列、预检与容器执行 | [jobs.ts](../apps/web/jobs.ts) · [precheck.ts](../apps/web/precheck.ts) · [runner.ts](../apps/web/runner.ts) · [worker.ts](../apps/web/worker.ts) |
| 研究项目与协作 | [researchApi.ts](../apps/web/researchApi.ts) · [researchProjects.ts](../apps/web/researchProjects.ts) |
| 形式化、讲解与复核包 | [formalizations.ts](../apps/web/formalizations.ts) · [explanations.ts](../apps/web/explanations.ts) · [verificationKit.ts](../apps/web/verificationKit.ts) |
| 界面与交互测试 | [客户端](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/apps/web/client) · [浏览器场景](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/e2e) |

本仓库自有源码采用 AGPL-3.0-only，前端素材及第三方组件按各自的许可分发。GSAP 的版权与许可链接随官网和工作台保存在 `assets/licenses/gsap-NOTICE.txt`。[源码许可](../LICENSE) · [来源说明](../NOTICE) · [产品仓许可](https://github.com/HuggingMath/TheoremOS/blob/main/LICENSE)
