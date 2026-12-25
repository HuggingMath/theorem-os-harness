# 研究空间

从工作台打开社区成员、定理或研究资源。目录链接保留搜索和筛选条件，方便从详情页返回。

## 查找同行并邀请协作

1. 在「社区成员」（`people.html`）按姓名、简介或领域查找公开资料。打开成员主页，查看自己有权访问的研究和贡献。
2. 选择「邀请协作」，选一个你能管理的项目，或先创建项目。成员表单会预填所选的同行。
3. 选择「只读成员」或「协作者」，检查可见范围后保存。对「仅自己」可见的题目，添加成员前需要同意向项目成员开放。

在「我的主页」编辑个人资料并选择公开范围。「我的 Agent 与 Skill」可打开自己创建的研究资源。

## 阅读解答或发起研究

在 `theorems.html` 的「已有解答」中，按题名、数学摘要、声明名或领域查找通过本地验收的 OpenAI Math 题目。选「阅读解答」查看证明步骤或源码。核验时，打开验收记录，逐项核对原题目标、接受的提交和 Lean 回执。[题目与证明来源](../research/openai-math/)

从题目、证明步骤或项目陈述开始研究时，工作台先显示对应版本的原题。新建独立草稿可以单独保存修改。要把材料放进已有输入，选择追加到首页草稿。原题超过输入容量时，展开固定来源查看完整源码。核对模型和预算后再发送。

在「协作空间」发起项目，填写原题和 Lean 陈述，保存为一个版本。将运行绑定到相应版本后，成员可按权限讨论、提交候选并查看检查记录。判断某个版本是否解决时，查看该运行对完整原题的独立验收结果。

## 查找和引用研究资源

在「研究资源」（`library.html`）中打开「数学库」。

- **Lean 库**收录工作台使用的固定版本。可以搜「递推数列求和」或完整 Lean 名称，再按引理或定义筛选。打开声明查看前提、结论、作用域、导入语句和源码。用 `#check @声明名` 核对实际隐式参数。
- 选择「在工作台引用」后，工作台会把包含库版本、模块和声明的参考卡加入原来的草稿。直接从目录进入时，引用加入首页草稿。发送时才随题目提交。实际使用的声明还要在本题环境中通过 Lean 检查。[库的检索与安装](library-catalog.md)
- **共享数学库、Agent 与 Skill** 可以保存草稿并发布固定版本。Agent 定义研究配置与协作规则，Skill 描述具体操作。开始新研究时选择可用的已发布版本。已撤回版本按原权限查阅。

## 更新索引与验证

修改库的双语说明后，运行 `bun scripts/generate-web-library-search.ts` 重建与目录摘要绑定的检索数据。按[工作台指南](web-workbench.md#无模型费用的验证)准备前端环境，再按需运行以下检查。

```bash
bun run build:web
bun run test:web-openai-problems
bun run test:web-research-information
bun run test:web-installed-library
bun run test:web-library-reference
bun run test:web-research-login-navigation
bun run frontend -- bun scripts/e2e/test-web-project-participation.ts
bun run frontend -- bun scripts/e2e/test-web-project-drafts.ts
```
