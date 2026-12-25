# TheoremOS Harness 文档

第一次使用时，先在本机回放康托尔定理的证明。回放使用 Lean 标准库和两份预设证明，可以看到 Lean 如何拒绝错误候选、检查修正结果，再由宿主复核原题。[本地回放](../examples/getting-started/README.md)

## 求解与复用

| 任务 | 入口 |
| --- | --- |
| 提交题目、设置预算或恢复运行 | [CLI 指南](usage.md) · [网页工作台](web-workbench.md) · [Codex 配置](codex-skill-runtime.md#codex-configuration) |
| 从自然语言或 TeX 生成 Lean 题面 | [形式化](formalization.md) · [题意核对](formalization-fidelity.md) |
| 阅读证明或提取可复用的定义 | [证明讲解](informalization.md) · [定义提取示例](../examples/definitions/README.zh-CN.md) · [导出论文源稿和 PDF](lean-to-tex.md) |
| 查找引理或继续研究 | [定理知识库](theorem-knowledge.md) · [数学库目录](library-catalog.md) · [研究空间](research-space.md) |
| 复验结果 | [示例与基准](../examples/README.md) · [LeanEval 回执](../accepted/README.md) · [IMO 2026](../examples/imo2026/RESULTS.md) · [OpenAI Math](../research/openai-math/) |

## 开发与部署

| 任务 | 入口 |
| --- | --- |
| 修改求解器 | [模块接口与验收](solver-modules.md) · [研究会话](codex-skill-runtime.md) · [团队协作](../research/PROTOCOL.md) · [解题与会话对照](../research/PROTOCOL.md#同模型解题对照) |
| 配置依赖与工具 | [宿主库配置](LIBRARY-HOST-CONFIG.md) · [数学工具](math-tools/README.md) · [研究用文献检索工具](../scripts/mathematics/reference-search/README.md) |
| 构建和维护服务 | [工作台部署](web-workbench.md#部署到服务器) · [运维与恢复](web-operations.md) · [官网与证明档案](website.md) |
| 提交改动 | [贡献指南](../CONTRIBUTING.zh-CN.md) · [测试与构建](../.github/workflows/verify.yml) |

Rust CLI 的源码、构建和测试见 [migration/rust 分支](https://github.com/HuggingMath/theorem-os-harness/tree/migration/rust)。旧版调度协议、发布记录和研究快照见[历史索引](history/README.md)。
