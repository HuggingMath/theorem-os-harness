# 组装数学工具配置

`make-profile.ts` 将宿主机上已安装的工具组装成新目录，生成 `manifest.json`、`bin/` 和 `activate.sh`。按问题查找命令和样例见[使用数学工具](../../docs/math-tools/README.md)。

在 GNU/Linux 上准备 Bun、仓库依赖和 GNU Coreutils (`mv`)。按下表准备组装所需的目录和命令。

| 输入 | 目录或命令要求 |
| --- | --- |
| `base` | 基础环境的 `manifest.json` 和 `bin/` 须通过宿主检查。扩展命令会加载 `base/env.sh`，确保它可读，并将缓存等可写状态放在当前 worker 的临时目录。 |
| `components` | 命令放在 `compute/bin/`、`real/bin/`、`cert/bin/`、`julia/bin/`、`visual/bin/`。每个入口名及其所属目录见 [profile-tools.tsv](profile-tools.tsv) 的第一列和第四列。入口本身可由软件安装程序、包装脚本或符号链接提供。 |
| `PATH` | 组装进程能找到指定版本的 `visualproof` 和 Graphviz `dot`。先用 `command -v` 核对选中的程序。 |
| `profile` | 要新建的目录。其父目录必须已存在，且运行 worker 的账号须能访问基础环境、各组件和该目录。 |

将以下路径换成本机路径，在仓库根目录运行。

```bash
base=/opt/theoremos/math-tools/base
components=/opt/theoremos/math-tools/components
profile=/opt/theoremos/math-tools/profiles/extended-v1
mkdir -p "$(dirname "$profile")"
bun scripts/math-tools/make-profile.ts "$base" "$components" "$profile"
. "$profile/activate.sh"
bun -e 'import { readMathTools } from "./src/math/mathTools";
  const { tools, digest } = readMathTools(process.env.DEEPSCIENTIST_MATH_TOOLS_ROOT);
  console.log(digest, tools.flatMap(tool => tool.commands));'
printf '%s\n' 'Q[x,y]{x+y,x-y}' | "$profile/bin/gfan_buchberger"
```

核对清单摘要与命令列表，确认 Gfan 返回生成元 `y` 和 `x`。`activate.sh` 将 `bin/` 追加到 `PATH` 末尾。启动新求解任务的进程需要继承脚本导出的 `DEEPSCIENTIST_MATH_TOOLS_ROOT` 和 `DEEPSCIENTIST_MATH_TOOLS_SHA256`。

[profile-tools.tsv](profile-tools.tsv) 的五列依次是组件目录（`path` 表示在 `PATH` 中查找）、组名、参考版本、空格分隔的命令、用途。脚本按表追加 21 组、29 个命令。最终数量取决于基础环境。脚本检查命令能否执行，版本由安装者核对。

合并后的 `manifest.json` 最大 64,000 字节，包含 1–48 组，每组 1–24 个命令。组名和命令名各自全局唯一，`bin/` 中的可执行文件与清单一一对应。`lean`、`git`、`python3` 等保留名由宿主提供。[清单校验和保留名](../../src/math/mathTools.ts)

以下命令根据 [Julia 项目锁](locks/julia/Manifest.toml)和[可视化 Python 包列表](locks/visual-python.txt)安装依赖，分别使用 Julia 1.12.7 和新的 Python 虚拟环境。

```bash
julia --project=scripts/math-tools/locks/julia -e 'using Pkg; Pkg.instantiate()'
# 激活可视化 Python 虚拟环境后执行
python -m pip install -r scripts/math-tools/locks/visual-python.txt
```

生成的入口引用本机安装的绝对路径。迁移或升级时，在新位置重新组装并测试。宿主对 `manifest.json` 计算 SHA-256，与启用配置时导出的摘要不一致会报 `math_tools_identity_changed`。恢复运行时，请使用原配置，另行核对程序和依赖版本。[宿主校验](../../src/solver/environment.ts)
