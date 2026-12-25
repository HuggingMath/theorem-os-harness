# 工作台审查与回归测试

2026 年 11 月的审查涉及账号切换后的草稿归属、并发预检和网络中断后重复提交。原始问题、复现环境与修复结果见[审查记录](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/theoremos-review/web-main-review.md)和[修复验收记录](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/docs/web-review-fixes.md)。

在当前版本中，先按[工作台指南](web-workbench.md#无模型费用的验证)准备测试环境，再运行 `bun run test:web-review-regressions`。[测试脚本](https://github.com/HuggingMath/TheoremOS/blob/main/frontend/scripts/e2e/test-web-review-regressions.ts)
