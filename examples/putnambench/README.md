# 核对 PutnamBench 报告

在仓库根目录运行以下命令，把示例路径换成仓库外已有的实验目录。该目录应包含 `sample.json` 和各题的 `comparison.json`。保留原始目录结构和路径，命令会核对题目来源、环境、方案摘要和运行配置。

```bash
bun run math sample-putnam --phase report --directory /path/to/sample
bun run math sample-putnam --phase check-report --directory /path/to/sample
```

- `report` 根据已有记录生成各题和整个样本的 `report.json`。各组仅在同一题目、同一重复编号内配对。缺少结果的尝试记作 `missing`，未知用量记作 `null`。
- `check-report` 只读核对已保存的报告。查看 `freshness` 和逐题结果，判断记录是否有更新。两条命令都离线读取实验数据，无需调用模型或重跑 Lean。

原试验从固定版本的 672 题中筛出适配器可导入的 46 题，再按种子抽取 3 题。报告记录本地验收。复现实验需使用原计划固定的调度器、Lean 和 Mathlib 版本。[抽样与校准记录](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/examples/putnambench/README.md) · [原题与许可](https://github.com/trishullab/PutnamBench/blob/13d042960189f55d748048317c24064a0e2215ea/lean4/LICENSE)
