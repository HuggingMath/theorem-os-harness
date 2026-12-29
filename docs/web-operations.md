# 网页服务的发布与日常运行

本文适用于独立 Linux 宿主机上的 Compose 部署。执行前替换路径、域名、容器名和镜像标识。`scripts/web-operations.ts` 输出 JSON 摘要。容量演练使用本地测试数据。首次使用验收中的 `--allow-model` 会发起真实模型请求。

长时间求证时，若 Docker 输出流断开，宿主会等待 worker 停止，再从磁盘读取最新候选和终验回执。

直接调用 worker 镜像做离线实验时，将输入 JSON 的 `observationSourceRefs` 设为 `true`，由采集器按内容哈希复用重复的 Lean 源码。为每次运行使用独立的命名卷挂载到 `/var/theoremos-proof`，并设置 `THEOREMOS_WORKER_JOURNAL=/var/theoremos-proof`。如需保留求证检查点和工作树，再将另一个命名卷挂载到 `/work`，取代该路径的 tmpfs。保留容器直到读回日志卷中的 `terminal.json` 和 `artifact.json`，可对停止的容器使用 `docker cp`。结果以匹配运行 ID 的终验回执为准。

## 本机 DeepSeek 网关

在单用户工作台中，设置 `THEOREMOS_WEB_LOCAL_GATEWAY_KEY_FILE` 指向仓库外的网关凭据文件。本机浏览器会话可在 `sub2api` 的 API Key 栏留空。服务启动时读取凭据，轮换后重启工作台。

工作台须监听 `127.0.0.1` 或 `::1`，公开地址须为回环地址，认证模式须为 `none`。将 `THEOREMOS_WEB_PROVIDERS` 中 `sub2api` 的 `baseUrl` 设为 `http://host.docker.internal:8080/v1` 或 `http://172.17.0.1:8080/v1`，工作台与 worker 都需能访问该地址。

## 发布镜像

[验证工作流](../.github/workflows/verify.yml)检查 TypeScript、构建、单测、Lean 4.34.1、4.36.0 和 4.37.1 求解器回归与浏览器流程。手动运行 `gh workflow run verify.yml --ref 分支名` 可执行完整浏览器回归。推送 `v*` 标签或手动运行 `gh workflow run images.yml --ref main` 时，[发布工作流](../.github/workflows/images.yml)先在同一提交上完整验证，再发布 web、worker、tex。三者发布成功后，`image-release-<SHA>` 内的 `image-release.json` 记录 Harness 提交和三个镜像的仓库摘要。

三个镜像使用 Harness 的完整提交号作为 GHCR 标签和 OCI revision。Web、worker 容器的 `THEOREMOS_SOURCE_COMMIT` 也使用该提交号。前端 `build-info.json` 中的 `commit` 标识 Harness，`frontendCommit` 标识构建所用的产品仓提交。发布工作流从 `frontend-revision` 读取产品仓版本。[构建入口](../scripts/frontend.ts) · [构建信息](../scripts/workbench-assets.ts)

安装相应的 Lean 工具链后，可在本地运行无模型回归。

```bash
THEOREMOS_TEST_LEAN_VERSION=4.34.1 bun run test:solver-reliability
THEOREMOS_TEST_LEAN_VERSION=4.36.0 bun run test:solver-reliability
THEOREMOS_TEST_LEAN_VERSION=4.37.1 bun run test:solver-reliability
```

在 GitHub Actions 确认整个工作流成功，下载对应的发布记录，再按同一提交的完整 SHA 拉取三个镜像。

```bash
export THEOREMOS_IMAGE_TAG='<完整的40位提交SHA>'
docker compose -f apps/web/compose.yml -f apps/web/compose.ghcr.yml pull worker web tex
bun scripts/web-operations.ts images --commit "$THEOREMOS_IMAGE_TAG"
```

`images` 默认检查上面拉取的 GHCR 镜像，要求三个本地镜像的 OCI revision 都等于指定的 40 位提交号，并输出镜像 ID。从源码[本地构建](web-workbench.md#本地启动)后，按实际镜像名传入 `--web-image theorem-os-web:local --worker-image theorem-os-worker:local --tex-image theorem-os-tex:local`。

## 维护与排空

维护模式立即停止接收新的工作，允许已接收的任务执行到结束。状态保存在数据目录的 `operations/maintenance.json`，重启后仍有效。账号查询、历史和取消入口继续可用。

宿主操作员可通过数据卷写维护状态，无需导出任何用户会话：

```bash
docker exec theorem-os-web-1 bun scripts/web-operations.ts maintenance on --data-root /var/lib/theorem-os
docker exec theorem-os-web-1 bun scripts/web-operations.ts wait-drained \
  --data-root /var/lib/theorem-os --container theorem-os-web-1 \
  --base-url https://workbench.example.org --timeout-seconds 28800
```

`wait-drained` 每 5 秒检查证明、形式化及后台审核、讲解、对话和论文初稿队列。`--container` 还会核对预检查和未记入队列的 worker。维护未开启或超时仍有任务时命令以非零状态退出，任务继续执行。默认超时一小时，上例延长到八小时。

多套部署共用主机时，本地检查通过归属标签区分 worker。对于缺少标签的研究容器，可重复指定 `--legacy-worker-peer 其他Web容器名`。脚本核对挂载、运行记录和容器连接，归属不明的容器仍计入本次排空。[归属检查](../scripts/legacyResearchWorkers.ts)

管理员也可用已登录会话访问 API。把 `{ "cookie": "theoremos_session=…", "csrf": "…" }` 写入仓库外、权限为 `0600` 的临时文件，避开日志和备份目录。

```bash
bun scripts/web-operations.ts maintenance on --base-url https://workbench.example.org --session-file /private/theoremos-operator-session.json
bun scripts/web-operations.ts wait-drained --base-url https://workbench.example.org --session-file /private/theoremos-operator-session.json
```

这些命令分别调用 `PUT /api/admin/maintenance` 与 `GET /api/admin/operations`，沿用管理员认证和 CSRF。Cookie 不出现在命令参数中。操作结束后删除该临时会话文件。

## 备份与隔离恢复

数据卷包含账号、密码摘要、会话、加密 Key、任务和证明。备份目录放在仓库外，脚本以 `0700` 创建目录，以 `0600` 保存文件和含逐文件大小、SHA-256 的清单。宿主机上的 SMTP 密码、管理员 Key 和 Key 加密秘密另行保管。

排空后，读请求仍可能更新会话。短暂暂停容器，使任务记录、账号和会话处于同一时间点。

```bash
install -d -m 700 /private/theoremos-backups
snapshot="/private/theoremos-backups/before-release-$(date -u +%Y%m%dT%H%M%SZ)"
(
  set -e
  docker pause theorem-os-web-1
  trap 'docker unpause theorem-os-web-1' EXIT
  bun scripts/web-operations.ts backup --container theorem-os-web-1 --output "$snapshot"
)
```

`backup --container` 要求容器已经暂停或停止。上例的 `trap` 在子 Shell 退出时解除暂停。暂停期间网站短暂不可用。为 `docker cp` 临时副本和目标快照各留出一份数据的空间。

已停写的本地目录可用 `backup --data-root DIR --offline --output NEW_DIR`。脚本会复查源文件摘要，在复制期间发现变化便丢弃未完成的备份。

恢复到新目录。沿用上一步设置的 `$snapshot`，或将它指向要验证的快照。

```bash
bun scripts/web-operations.ts restore --snapshot "$snapshot"
```

默认在系统临时目录隔离恢复，可用 `--output` 指定新路径。目标已存在、路径越界、符号链接、文件多余或缺失、校验和不匹配都会导致恢复失败。演练先核对账号、运行记录和证明文件，在隔离实例中禁止启动旧任务。对外服务前，按备份后的删除请求处理恢复出的数据，确认删除记录完整。

恢复已保存的模型 Key 还需要原来的 `THEOREMOS_WEB_KEY_SECRET`。在断网容器中挂载只读副本，通过标准输入传入秘密。按账号和服务商核对加密记录，只报告解密成功、失败和未关联的数量。没有记录时注明未覆盖。密钥和解密结果仅在内存中处理。

私有快照最多保留七天。`prune` 按直属子目录 `snapshot.json` 的创建时间筛选，跳过符号链接和无标记目录。先核对预览，确认后加 `--apply` 执行清理。定时清理见[安装用户定时器](#安装用户定时器)。

```bash
bun scripts/web-operations.ts prune --backup-root /private/theoremos-backups --retention-days 7
bun scripts/web-operations.ts prune --backup-root /private/theoremos-backups --retention-days 7 --apply
```

## 本机自动备份与监控

宿主机的定时备份和监控脚本都会加载 `web-operations.ts`。安装时从待发布提交的干净检出中复制以下文件，保留相对路径。安装后逐一执行三个入口的 `--help`，确认依赖可加载。`OPS_RELEASE` 指向仓库外以该完整提交 SHA 命名的新目录，systemd 模板的 `@ROOT@` 指向同一目录。

```bash
(
  set -eu
  : "${OPS_RELEASE:?Set OPS_RELEASE to the new absolute release directory}"
  for file in scripts/web-operations.ts scripts/web-operations-scheduled.ts \
              scripts/web-operations-monitor.ts scripts/legacyResearchWorkers.ts \
              apps/web/paperTypes.ts apps/web/workerOwner.ts; do
    install -D -m 0644 "$file" "$OPS_RELEASE/$file"
  done
  cd "$OPS_RELEASE"
  for tool in web-operations web-operations-scheduled web-operations-monitor; do
    bun "scripts/$tool.ts" --help >/dev/null
  done
)
```

```bash
bun scripts/web-operations-scheduled.ts backup --container theorem-os-web-1 \
  --backup-root /private/theoremos-scheduled-backups --state-root /private/theoremos-operations
bun scripts/web-operations-monitor.ts --container theorem-os-web-1 \
  --base-url https://workbench.example.org --backup-root /private/theoremos-scheduled-backups \
  --state-root /private/theoremos-operations
```

定时备份每 24 小时到期，每小时检查一次。已有任务或人工维护时顺延。空闲时脚本开启维护、再次排空，并短暂暂停同一容器复制数据。恢复服务后，脚本在隔离目录中恢复副本，核对文件清单、大小、SHA-256、账号和任务记录。校验通过才发布 `scheduled-…/verification.json`，随后清理自动备份目录中满六天的快照。[调度脚本](../scripts/web-operations-scheduled.ts)

定时备份默认在目标 Web 容器内执行 `status` 和 `wait-drained`。多套部署共用主机且存在无标签的旧研究容器时，用 `bun "$OPS_RELEASE/scripts/web-operations-scheduled.ts" --help` 和 `docker exec CONTAINER bun scripts/web-operations.ts --help` 核对两端是否支持 `--legacy-worker-peer`。若均支持，可在备份服务的 `ExecStart` 中为每个相关的其他工作台追加一次 `--legacy-worker-peer 容器名`。归属不明的活动容器会使备份顺延。

升级前若需用新版脚本检查队列，给 `backup` 追加 `--operations-image sha256:完整镜像ID`，指定已在本机验证的工作台镜像。两次检查都会在该镜像中运行，通过只读挂载访问原容器的数据和 Docker 套接字。套接字可控制宿主机 Docker，请使用与生产工作台同等可信的镜像。维护、暂停、复制、恢复操作仍针对原容器。

`backup-lease.json` 记录维护发起者和容器 ID。进程中断后，备份服务的 `ExecStopPost` 调用 `recover` 恢复原容器，并保留后来人工开启的维护状态。若容器已更换，先检查原容器和租约。`backup-work.json` 指向待清理的临时副本，下次备份或恢复时处理。

### 安装用户定时器

将 [systemd 模板](../ops/systemd)复制到 `~/.config/systemd/user/`。把 `@BUN@`、`@ROOT@` 换成 Bun 和 `OPS_RELEASE` 的绝对路径，`@CONTAINER@`、`@PUBLIC_URL@` 换成实际容器名和外部地址。为下列三个目录填写绝对路径，预先创建并设为 `0700`。

| 占位符 | 用途 |
| --- | --- |
| `@STATE@` | 运行锁、租约、备份和监控状态 |
| `@BACKUPS@` | 自动备份与恢复校验 |
| `@LEGACY_BACKUPS@` | 人工发布快照 |

[清理服务](../ops/systemd/theoremos-release-snapshot-retention.service)依次清理两个快照目录，保留六天，给七天上限留出调度余量。首次安装时，将下面内容保存为同目录下的 `theoremos-release-snapshot-retention.timer`。已有每日清理任务时，让现有定时器调用这份服务，跳过新增清理定时器的步骤。

```ini
[Unit]
Description=Daily TheoremOS snapshot retention

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
```

先在独立数据卷演练，核对两个目录的 `prune` 预览。备份服务使用 `flock` 防止重入，启动超时五分钟，停止清理超时两分钟。手动演练可用 `--force` 再次备份。首次安装完成后启用以下三项，复用清理定时器时将最后一个名称换成已有单元名。

```bash
systemctl --user daemon-reload
systemctl --user start theoremos-backup.service
systemctl --user start theoremos-monitor.service
systemctl --user enable --now theoremos-backup.timer theoremos-monitor.timer \
  theoremos-release-snapshot-retention.timer
systemctl --user list-timers --all
journalctl --user -u theoremos-backup.service -u theoremos-monitor.service \
  -u theoremos-release-snapshot-retention.service --since today
```

核对下一次实际触发和恢复校验结果。用 `loginctl show-user "$USER" -p Linger` 检查退出登录后用户服务能否继续运行。`backup.json` 和 `monitor.json` 记录最近状态，历次结果查用户日志。异地存储需单独配置。

## 健康检查与告警信号

`/healthz` 返回进程存活状态和已配置的提交号。`/readyz` 还检查维护状态、数据目录可写性和 worker 的原生团队能力。每分钟运行的[定时监控](../scripts/web-operations-monitor.ts)检查本地和公网、数据盘与备份盘余量（30 GiB）、排队时长（30 分钟）、近期 SMTP 失败和备份状态。备份失败、缺少已验证快照或快照超过 26 小时都会触发告警。只有租约不足两分钟且容器 ID 匹配时才允许备份暂停窗口。

在容器内执行单次检查可查看队列与资源状态。

```bash
docker exec theorem-os-web-1 bun scripts/web-operations.ts monitor \
  --data-root /var/lib/theorem-os --container theorem-os-web-1 \
  --base-url https://workbench.example.org --min-free-gib 30 --max-queue-seconds 1800
```

`monitor` 汇总队列、磁盘和近 15 分钟 SMTP 失败计数。`--log-file FILE` 可改用仓库外已按时间截取的日志。管理员 API 模式读取服务端的汇总计数与最近失败时间。

就绪失败、磁盘不足、排队超时或最近发送邮件失败会使 `monitor` 以 `1` 退出。单次检查在维护期间忽略预期的未就绪状态。定时监控还检查公网访问和备份，仅在确认本次备份短暂停机时豁免相应告警。将退出码和 JSON 接入已授权的通知渠道，另用运营者邮箱验收 SPF、DKIM 和实际收件。

## 容量验收

启用 `THEOREMOS_WEB_UNLIMITED_JOB_SLOTS=1` 后，证明研究和讲解不设固定名额。此时 `capacity` 只能估算给定并发的示例负载，不代表服务上限。每个同时执行的研究或讲解仍会启动独立 worker，实际容量取决于主机资源和模型网关。

```bash
bun scripts/web-operations.ts capacity --research-concurrency 1
```

默认同时开启一个研究、一个形式化生成、一个后台形式化审核、一个讲解与两个预检查时，容器内存上限合计 **56 GiB**、CPU 上限合计 **12 核**，建议工作盘余量 **120 GiB**。这是配置上限之和，不代表实际使用量或性能承诺。调整研究并发时，必须一起考虑其他队列和模型网关限制。

用本地 worker 镜像验证 Docker 和 Lean，再通过仓库固定的前端运行原生团队浏览器测试。两项测试均使用离线样例。

```bash
bun scripts/e2e/test-web-runtime.ts --case mathlib-valid
bun run build:web
bun run frontend -- bun scripts/e2e/test-web-native-team.ts
```

容量演练使用真实 Docker 和 Lean，同时占用研究、形式化、讲解和两个预检查名额，并验证后续任务排队。研究、形式化和讲解由本地模拟服务响应。演练范围为这五个名额，容量估算还包括独立的后台审核。为本次输出选择新目录。

```bash
bun run frontend -- bun scripts/e2e/test-web-capacity.ts --image theorem-os-worker:local \
  --output /private/theoremos-capacity-fixture
```

演练最多运行八分钟，记录容器资源、队列和预检查结果，结束时清理测试容器、卷与账号数据。

在预期并发工作负载运行期间，另一个终端记录容量与队列信号：

```bash
bun scripts/web-operations.ts capacity --research-concurrency 1 \
  --data-root /path/to/disposable-capacity-data --base-url http://127.0.0.1:8787 \
  --container theorem-os-capacity-web-1 --samples 120 --interval-seconds 5 \
  --min-free-gib 90 --max-memory-percent 90 --max-queue-seconds 1800 \
  > /private/theoremos-capacity.jsonl
```

采样记录主机内存、各 worker 的 CPU/内存、队列和磁盘，并在超过阈值时返回非零。Linux 使用 `MemAvailable`，避免把可回收缓存当成内存压力。采样命令不制造负载；只有实际覆盖了预计同时运行的几种任务，记录才能支撑该并发容量。单次空闲采样或只有一个证明的回放不能代表整个默认容量已验收。

## 首次使用验收

此项会调用付费模型。用同一份源码构建 web 和 worker 镜像，在回环地址启动匿名工作台，使用独立数据目录。脚本为本次测试显式选择 Sub2API 的 `deepseek-flash` 和 `max` 形式化推理强度。[工作台默认配置](web-workbench.md#团队与预算)

```bash
bun scripts/smoke-web-first-use.ts --allow-model \
  --base-url http://127.0.0.1:8797 --problem cantor \
  --credential-profile /absolute/path/to/existing-sub2api-profile \
  --output /private/theoremos-first-use-cantor
```

脚本从浏览器提交自然语言原题，核对直接编译的题面与自动启动的证明一致，检查宿主的 Lean 终验回执、页面上的审核结果和下载的复核包。后台审核独立记录。报告保存阶段用时、用量、截图和复核包，无法归属到本次调用的费用记为 `unknown`。

可将 `--problem cantor` 换成 `--problem-file FILE --environment mathlib`。分别用 `--formalization-minutes`、`--formalization-tokens` 和 `--proof-minutes`、`--proof-tokens`、`--proof-turns` 设置预算。

## 切换版本与回滚

在原版本的干净检出目录中先[记录当前部署](#记录部署版本)。切换到新版本的检出目录，沿用相同的 Compose 项目名、数据卷和服务配置。完成[镜像预检](#发布镜像)、排空和隔离恢复验收后，再启动新版本。以下命令用于 GHCR 部署，`THEOREMOS_IMAGE_TAG` 指向新版本。

```bash
(
  set -eu
  : "${THEOREMOS_WEB_PUBLIC_URL:?Set the service origin}"
  test "$(git rev-parse HEAD)" = "$THEOREMOS_IMAGE_TAG"
  docker compose -f apps/web/compose.yml -f apps/web/compose.ghcr.yml up -d --no-build --wait web
  curl --fail --silent --show-error "$THEOREMOS_WEB_PUBLIC_URL/healthz"
  curl --silent --show-error "$THEOREMOS_WEB_PUBLIC_URL/readyz"
)
```

此时维护模式仍生效，`/readyz` 预期返回 HTTP 503。核对 `commit` 等于新版本、`maintenance` 和 `nativeTeam` 均为 `true`，再解除维护。自定义容器名时替换下例中的 `theorem-os-web-1`。

```bash
docker exec theorem-os-web-1 bun scripts/web-operations.ts maintenance off --data-root /var/lib/theorem-os
curl --fail --silent --show-error "$THEOREMOS_WEB_PUBLIC_URL/readyz"
```

确认 `ready: true` 后在新版本检出目录再次记录部署。上线检查失败时，开启维护并排空队列，回到上次记录对应的检出目录和镜像标签，重新执行镜像预检与切换步骤。切换镜像沿用现有数据卷。需要恢复数据时，先在隔离目录验证兼容性并核对备份后的删除请求。

### 记录部署版本

[记录脚本](../scripts/web-deploy-record.sh)从当前检出目录读取 `commit` 和 `clean`。每次记录都使用与正在运行的版本相符的干净检出目录。`THEOREMOS_WEB_PUBLIC_URL` 是服务配置的外部地址。容器名默认 `theorem-os-web-1`，可用 `THEOREMOS_WEB_CONTAINER` 指定。

```bash
(
  set -eu
  sha=$(git rev-parse HEAD)
  export THEOREMOS_WEB_IMAGE="ghcr.io/huggingmath/theorem-os-web:$sha"
  export THEOREMOS_WEB_WORKER_IMAGE="ghcr.io/huggingmath/theorem-os-worker:$sha"
  export THEOREMOS_WEB_TEX_IMAGE="ghcr.io/huggingmath/theorem-os-tex:$sha"
  scripts/web-deploy-record.sh "$THEOREMOS_WEB_PUBLIC_URL" >> /private/theoremos-deploys.jsonl
)
```

本地构建的默认镜像名为 `theorem-os-{web,worker,tex}:local`，可省去上面的三个 `export`。核对 `clean: true`、三份 `revision` 和 `healthz.commit`。`web.running` 是正在运行的 Web 容器使用的**镜像 ID**，应与 `web.id` 一致。`appJs.served` 和 `appJs.built` 分别是公网与容器内 `app.js` 的 SHA-256，应相同。
