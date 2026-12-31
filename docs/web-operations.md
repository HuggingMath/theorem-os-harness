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
              scripts/web-operations-monitor.ts scripts/web-operations-tunnels.ts \
              scripts/legacyResearchWorkers.ts \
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

定时备份默认每 24 小时到期，每小时检查一次。调度和监控都按快照创建时间计算备份年龄。两者先读验证记录，再按验证时间从新到旧核对可能更新的清单、文件数和 SHA-256。损坏的验证记录会被跳过，重新校验旧快照也会保留其原始创建时间。已有任务或人工维护时顺延。空闲时脚本开启维护、再次排空，并短暂暂停同一容器复制数据。恢复服务后，脚本在隔离目录中恢复副本，核对文件清单、大小、SHA-256、账号和任务记录。校验通过才发布 `scheduled-…/verification.json`，随后清理自动备份目录中满六天的快照。[调度脚本](../scripts/web-operations-scheduled.ts)

启用 `--online-first` 后，调度器用一个只读挂载生产数据卷的临时容器复制数据。该容器只创建、不启动，避免 `docker cp` 长时间占用 Web 容器的管理锁。调度器核对复制前后的文件内容、目录变更和容器标识，并将副本清单与源数据摘要比对。校验成功时 `copyMode` 为 `online-verified`，`pauseSeconds` 为 0。复制期间如有新任务，调度器顺延备份。源目录发生变动且服务仍空闲时，调度器使用独立目录重新执行暂停复制。副本内容比对失败时保留上一份已验证快照。正常结束或中断恢复时，调度器按本次备份标识清理临时容器。

单机部署可在备份服务中同时设置 `--online-first --online-interval-hours 4 --interval-hours 24 --min-free-gib 320`。上次已验证快照满 4 小时后，调度器在下次检查时尝试在线复制。如果源数据变化或在线复制失败，记录 `online_copy_unverified` 并顺延。满 24 小时后，空闲时才允许回退到暂停复制。每次成功备份都会重置两个时间间隔。手动使用 `--force` 会跳过时间判断，允许暂停复制。备份盘可用空间低于起始门槛时，调度器会在复制前报错，巡检记录 `scheduled_backup_failed`。设置门槛时应计入临时复制和隔离恢复所需的空间。按每小时检查一次、4 小时在线备份的配置，可将巡检的 `--max-backup-hours` 设为 8，提前发现连续顺延。

定时备份默认在目标 Web 容器内执行 `status` 和 `wait-drained`。多套部署共用主机且存在无标签的旧研究容器时，用 `bun "$OPS_RELEASE/scripts/web-operations-scheduled.ts" --help` 和 `docker exec CONTAINER bun scripts/web-operations.ts --help` 核对两端是否支持 `--legacy-worker-peer`。若均支持，可在备份服务的 `ExecStart` 中为每个相关的其他工作台追加一次 `--legacy-worker-peer 容器名`。归属不明的活动容器会使备份顺延。

升级前若需用新版脚本检查队列，给 `backup` 追加 `--operations-image sha256:完整镜像ID`，指定已在本机验证的工作台镜像。两次检查都会在该镜像中运行，通过只读挂载访问原容器的数据和 Docker 套接字。套接字可控制宿主机 Docker，请使用与生产工作台同等可信的镜像。维护、暂停、复制、恢复操作仍针对原容器。

`backup-lease.json` 记录维护发起者和容器 ID。进程中断后，备份服务的 `ExecStopPost` 调用 `recover` 恢复原容器，并保留后来人工开启的维护状态。若容器已更换，先检查原容器和租约。`backup-work.json` 指向待清理的临时副本，下次备份或恢复时处理。

### 安装用户定时器

将 [systemd 模板](../ops/systemd)复制到 `~/.config/systemd/user/`。把 `@BUN@`、`@ROOT@` 换成 Bun 和 `OPS_RELEASE` 的绝对路径，`@CONTAINER@`、`@PUBLIC_URL@` 换成实际容器名和外部地址。为下列三个目录填写绝对路径，预先创建并设为 `0700`。

| 占位符             | 用途                             |
| ------------------ | -------------------------------- |
| `@STATE@`          | 运行锁、租约、备份和监控状态     |
| `@BACKUPS@`        | 自动备份、可用空间检查与恢复校验 |
| `@LEGACY_BACKUPS@` | 人工发布快照                     |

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

公网探测分别记录请求次数 `attempts` 和总耗时 `elapsedMs`。首次请求超时（15 秒）或连接失败时，仅对该端点再检查一次，限时 5 秒。复查成功会保留 `firstFailure`，连续失败会触发告警。明确的 HTTP 错误、未就绪状态和无效响应会直接触发告警。

双隧道部署可给宿主机巡检加上 `--tunnel-prefix theoremos-h200`。巡检通过 Linux 的 `/proc` 查找 `theoremos-h200-tunnel.service` 和 `theoremos-h200-tunnel-replica.service` 各自主进程持有的回环监听端口，读取 cloudflared 的 `/ready`。两个服务应在用户级 systemd 中启用。`monitor.json` 的 `tunnels` 记录连接数、连续零连接次数和恢复请求结果。单路连接归零或无法确认时，巡检记录对应异常并以 1 退出。

需要自动恢复时，给同一条命令追加 `--recover-tunnel`，并在命令开头加 `/usr/bin/flock -n -E 0 @STATE@/tunnel-monitor.lock` 保证串行执行。同一进程连续三次返回 HTTP 503 且连接数为 0、另一路有至少两条连接、本地服务和公网检查均通过时，巡检再次核对两端。确认后仅向掉线的一侧发出 `systemctl --user try-restart` 请求，下一轮巡检验证结果。人工停止、维护、备份、探测超时及两侧同时失联时保留现场。两条隧道共用 30 分钟冷却时间，记录在 `tunnel-recovery.time` 中。

在容器内执行单次检查可查看队列与资源状态。

```bash
docker exec theorem-os-web-1 bun scripts/web-operations.ts monitor \
  --data-root /var/lib/theorem-os --container theorem-os-web-1 \
  --base-url https://workbench.example.org --min-free-gib 30 --max-queue-seconds 1800
```

`monitor` 汇总队列、磁盘和近 15 分钟 SMTP 失败计数。`--log-file FILE` 可改用仓库外已按时间截取的日志。管理员 API 模式读取服务端的汇总计数与最近失败时间。

宿主机定时监控支持 `--min-root-free-gib 60` 和 `--max-proof-idle-seconds 7200`，分别在根分区可用空间低于 60 GiB 或运行中的证明记录超过两小时无更新时告警。部署已为所有新 Worker 加上数据目录标签且旧任务均已结束时，可启用 `--owned-workers-only`，只统计本实例的容器。备份排空检查仍会核对旧容器。

就绪失败、磁盘不足、排队超时或最近发送邮件失败会使 `monitor` 以 `1` 退出。单次检查在维护期间忽略预期的未就绪状态。定时监控还检查公网访问和备份，仅在确认本次备份短暂停机时豁免相应告警。将退出码和 JSON 接入已授权的通知渠道，另用运营者邮箱验收 SPF、DKIM 和实际收件。

## 容量验收

### Lean 预检查复用

同一编辑页重复提交相同输入时，新请求接管正在执行或排队的预检查。旧请求收到替代通知，最后一个读者离开时终止编译。重试仍计入账号限流。计算缓存键时按文件路径排列依赖，实际编译仍遵循 Lean 导入关系。只改变文件枚举顺序时可复用已有结果。目标文件、源码、依赖内容、环境、工具链或项目配置变化都会重新检查。初次检查和停滞复查分别记录，已核实的反例可跨阶段复用。

每次新编译使用独立的只读容器和临时文件系统。Web 服务在 Lean 成功退出后即可返回结果，同时后台删除容器。后台删除数量上限等于预检查并发配置。取消、超时、非零退出或清理已满时，同步等待删除。服务关闭时等待所有预检查及清理结束。

### 多用户负载保护

Linux 上可设置 `THEOREMOS_WEB_MIN_AVAILABLE_GIB=64` 和 `THEOREMOS_WEB_MAX_CPU_PRESSURE=80`。服务每 2 秒读取宿主机的 `MemAvailable` 和 `/proc/pressure/cpu` 中的 `some avg10`，后者表示最近 10 秒内有可运行任务等待 CPU 的时间比例。两项默认为 0，分别表示关闭对应检查。阈值按宿主机资源选择。

以上述配置为例，可用内存低于 96 GiB 或 CPU 等待比例达到 60% 时，证明、形式化、后台审核、讲解和 Lean 预检查的并发上限减半，向上取整。可用内存低于 64 GiB 或 CPU 等待比例达到 80% 时，暂停从这些队列启动新工作。已运行的任务继续执行。等待中的编辑器检查返回 `busy`，仍可复用缓存和正在执行的相同检查。新计算请求收到 HTTP 503、`worker_capacity_busy` 和 `Retry-After: 15`，重试已创建的任务时沿用相同请求标识。历史、下载和取消入口保持可用。

压力下降后，每连续 3 次采样确认好转，恢复一级并唤醒队列。已启用的指标无法读取时，按减半上限调度。管理员可在 `/api/admin/operations` 的 `capacity` 字段查看当前模式与采样值，运行日志按 `[web_worker_capacity]` 查找模式变化。

### 单机慢任务与账号隔离

设置 `THEOREMOS_WEB_OWNER_WORKER_LIMIT=2` 后，同一账号在证明、形式化生成和讲解三个队列中合计最多占用两个 Worker。建议同时开启公平队列，各队列内仍按账号轮转。取消任务后，名额在 Worker 退出时释放，等待的其他队列会自动重试。后台审核与编辑器预检查沿用各自的队列限制。

管理员可在 `/api/admin/operations` 的 `proofWorkload` 查看无消息、慢任务和等待审批的数量。服务每分钟检查一次。连续 15 分钟没有收到 Worker 消息的证明计入 `silent`。仍在回报、耗时达到慢任务阈值的证明计入 `slow`。等待用户审批的证明单独计数。阈值取最近 64 条计时完整的已完成证明从准备到结束耗时的第 90 百分位，排除续跑和启用审批的记录，范围为 15 至 60 分钟。有效样本少于 10 条时取 30 分钟。

开启公平队列、两种压力采样和 `THEOREMOS_WEB_PROOF_SPARE_SLOT=1` 后，证明名额已满且存在上述任一情况时，可为另一名已等待至少 60 秒的用户临时增加一个名额，证明总并发最多为 8。以 64 GiB 与 80% 的压力阈值为例，过去一分钟内每次采样的可用内存都要达到 128 GiB，CPU 等待比例都要低于 40%。压力升高后，已启动的任务继续执行，后续派发遵循新的限额。两个新增选项默认为 0，无限并发模式下关闭。

启用 `THEOREMOS_WEB_UNLIMITED_JOB_SLOTS=1` 后，证明研究和讲解不设固定名额。此时 `capacity` 只能估算给定并发的示例负载，不代表服务上限。每个同时执行的研究或讲解仍会启动独立 worker，实际容量取决于主机资源和模型网关。

```bash
bun scripts/web-operations.ts capacity --research-concurrency 1
bun scripts/web-operations.ts capacity --research-concurrency 4 --formalization-concurrency 2 --explanation-concurrency 2 --precheck-concurrency 4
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
