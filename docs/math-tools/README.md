# 使用数学工具

求解时在共享工作树的 `.scratch/theoremos-help.md` 中查看 `math-tools`。宿主按本次运行的 `manifest.json` 列出命令、版本和用途。准备新环境时，先在宿主机上[组装并启用工具配置](../../scripts/math-tools/README.md)。

## 按问题选命令

| 问题 | 清单中可查的入口 | 复核时需要的材料 |
| --- | --- | --- |
| 化简公式、求多项式的基 | `math-python` 中的 SymPy、`sage`、`gfan_buchberger` | 原式、假设、系数域和变量顺序 |
| 求参数范围或找反例 | `redpsl`、`z3`、`cvc5`、`dreal` | 原约束和代回结果。`delta-sat` 给出放宽约束后的模型，需复核原约束 |
| 检查不可满足证书 | `drat-trim`、`carcara check`、`veripb`、`cake_pb` | 原模型、证书与检查器输出。CakePB 确认不可满足时须有整行 `s VERIFIED UNSATISFIABLE` |
| 求根、估计数值误差 | `math-julia`、`gappa`、`coqc` | 初始区间、所有返回区间及各自的状态，或可重放的界证明 |
| 检查几何猜想或采样边界 | `visual-python`、`gmsh`、`pvpython`、`visual-cxx` | 采样网格、坐标、精度与复算脚本 |
| 查看 Lean 状态和依赖 | `visualproof`、`dot` | 项目版本、源码位置和依赖边。`lean-auto-check` 使用独立项目，移植证明时核对原题的导入与公理 |

在研究工作树中，把计算放在 `$TMPDIR` 下的独立目录，设置 `timeout`，每次最多使用 4 个线程。将命令、输入、关键输出和适用条件写进 `RESEARCH.md`。把需要的结论写成 Lean 命题，在原题环境中证明并交给宿主验收。[运行时说明](../../src/math/mathTools.ts) · [原题验收](../../src/solver/evaluation.ts)

## 可直接重跑的例子

在宿主机上启用配置后，从仓库根目录运行。用配置目录里的完整路径可避开 `PATH` 中的同名程序。

```bash
bin="$DEEPSCIENTIST_MATH_TOOLS_ROOT/bin"
# 有理数上的 Gröbner 基应含 y 和 x。
printf '%s\n' 'Q[x,y]{x+y,x-y}' | "$bin/gfan_buchberger"
# 消去实数量词 ∃x, x²=a，预期 a >= 0。
printf '%s\n' 'off nat$' 'load_package redlog$' 'rlset ofsf$' 'rlqe ex(x,x^2=a);' 'quit;' | "$bin/redpsl"

# 同一份 Alethe 证明，原模型预期 valid，缺一个前提的模型预期 invalid。
"$bin/carcara" check docs/math-tools/examples/contradiction.alethe docs/math-tools/examples/contradiction.smt2
"$bin/carcara" check docs/math-tools/examples/contradiction.alethe docs/math-tools/examples/consistent.smt2
```

Carcara 返回 `holey` 表示仍有步骤待检查。上述工具的输入格式与许可见 [Gfan 手册及 GPL 许可](https://users-math.au.dk/~jensen/software/gfan/gfan.html) · [Redlog 消元](https://www.redlog.eu/documentation/service.php?key=rlqe) · [Redlog 许可](https://www.redlog.eu/) · [Carcara 检查状态](https://ufmg-smite.github.io/carcara/checking.html) · [Apache-2.0 许可](https://raw.githubusercontent.com/ufmg-smite/carcara/master/LICENSE)

[求根脚本](examples/roots.jl)检查 x²−2 在 [−2, 2] 内返回两个 `unique` 区间，并逐个代回检查值域包含零。[等值线脚本](examples/contour.py)从网格提取坐标，逐点检查 x+y≈0。

```bash
"$DEEPSCIENTIST_MATH_TOOLS_ROOT/bin/math-julia" --compiled-modules=existing -O1 docs/math-tools/examples/roots.jl
"$DEEPSCIENTIST_MATH_TOOLS_ROOT/bin/visual-python" docs/math-tools/examples/contour.py
```

示例依赖 [IntervalArithmetic.jl](https://juliaintervals.github.io/IntervalArithmetic.jl/stable/) 和 [IntervalRootFinding.jl](https://juliaintervals.github.io/IntervalRootFinding.jl/dev/)（均为 MIT 许可）以及 [ContourPy](https://contourpy.readthedocs.io/)（[BSD-3-Clause](https://raw.githubusercontent.com/contourpy/contourpy/main/LICENSE)）。其他工具的选型、上游资料和测试版本见[历史索引](../history/README.md)。
