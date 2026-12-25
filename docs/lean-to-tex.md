# 从已验收的 Lean 证明生成 LaTeX 论文初稿

在工作台打开已通过独立验收的运行，进入「论文初稿」，选择目标定理和「生成初稿」。页面生成英文正文。直接调用 `/api/runs/{id}/paper` 时可指定 `language` 为 `en`（默认）或 `zh`，省略 `target` 时取第一个已验收目标。[请求参数](../apps/web/server.ts)

生成时可选支持 Responses API 的服务商和模型。默认优先使用这份初稿上次的配置，其次使用原运行的兼容配置。沿用原运行的 Codex 服务商和模型时，推理强度也沿用原设置。[服务商配置](web-workbench.md#配置兼容-responses-api-的服务)

## 写作与审阅流程

写作会话接收目标声明的名称与类型、已验收的 Lean 源码、正文语言和模板。工作台按运行、目标和语言保存任务，记录源码的 SHA-256 和模板版本。[初稿任务](../apps/web/paperDrafts.ts)

1. 模型生成 `main.tex`。正文用非空的 `theorem`、`lemma`、`proposition` 或 `corollary` 环境陈述目标，用非空的 `proof` 环境给出论证。
2. 宿主先检查环境配对、重复标签、未定义引用和误放的导言命令。结构通过后再检查陈述与证明是否齐全，并请模型对照 Lean 复核量词、假设、关键推理和引用条件。审阅意见使用英文，可附正文行号。
3. 发现问题时，模型根据意见修订一次。修订后结构仍有误，任务报 `paper_draft_invalid_structure`。结构通过后重新审阅，有待处理意见时标为 `pending`，没有待处理意见时标为 `reviewed`。

`reviewed` 表示自动审阅完成。Lean 验收覆盖原形式证明。发表前由作者逐项核对命题、推导、引理条件，以及标题和摘要的结论范围。[正文检查](../src/math/paperDraft.ts) · [修订逻辑](../src/solver/paperDraft.ts)

## 模板和正文

选择「下载 LaTeX 源稿」可取得 ZIP。编译入口是 `template.tex`，其中定义文档类、宏包和定理环境，通过 `\input{main}` 载入正文。编辑 `main.tex` 时保留正文片段的形式，若有摘要则放在 `\maketitle` 前。

## 导出 PDF

「导出 PDF」将同一版源文件交给 `THEOREMOS_WEB_TEX_IMAGE` 指定的一次性容器，使用 `latexmk` 和 XeLaTeX 编译 `template.tex`。容器以非 root 用户运行，关闭网络和 shell escape，使用只读根文件系统和限额临时目录。[构建镜像](../apps/web/Dockerfile) · [编译入口](../apps/web/runner.ts)

服务端限制并发数、编译时间和文件大小。编译失败时仍可下载源稿，根据日志中的文件名和行号排查。导出待审稿后请继续处理审阅意见。[导出限制](../apps/web/paperPdf.ts) · [回归测试](../tests/webPaperRunner.test.ts)
