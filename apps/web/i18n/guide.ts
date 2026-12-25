/** The usage guide (guide.html) and the links that open it. */
export const guide: Record<string, string> = {
  使用说明: 'Guide',
  完整使用说明: 'Full usage guide',
  'guide help manual how 使用 说明 教程 帮助': 'guide help manual how tutorial',
  '使用说明 · TheoremOS': 'Guide · TheoremOS',
  跳到正文: 'Skip to content',
  打开工作台: 'Open the workbench',
  本页目录: 'On this page',
  '选择你想做的事，直接进入工作台。': 'Choose a task to open it in the workbench.',
  解题: 'Solve',
  '有一道题想证明？写下条件和结论，让 TheoremOS 尝试证明并用 Lean 检查结果。':
    'Have a statement to prove? Enter the assumptions and conclusion. TheoremOS tries to prove it and checks the result with Lean.',
  读证明: 'Read proofs',
  '已有完整的 Lean 4 证明？导入代码，逐步对照讲解，理解每一步为什么成立。':
    'Have a complete Lean 4 proof? Import it to see how the proof works and why each key step follows.',
  读论文: 'Read papers',
  '上传论文、输入 arXiv 链接或粘贴原文。选中难懂的段落，点击「追问选段」。':
    'Upload a paper, enter an arXiv link or paste the text. Highlight a passage and click “Ask about selection”.',
  讨论: 'Discuss',
  '写下你的思路和卡住的那一步，和模型一起推敲下一步。':
    'Share your reasoning and where you got stuck to explore the next step with the model.',
  '讲解已有的 Lean 证明': 'Explain an existing Lean proof',
  提交一道数学题: 'Submit a math problem',
  运行时看什么: 'What to watch during a run',
  'Lean 与自然语言': 'Lean and natural language',
  '原意与 Lean 对照': 'Compare intent and Lean',
  指导与知识: 'Guidance and knowledge',
  草稿: 'Draft',
  看懂结果: 'Reading the result',
  运行结束以后: 'After a run',
  快捷键: 'Keyboard shortcuts',
  数据与费用: 'Data and cost',
  载入示例或导入代码: 'Load an example or import your code',
  '在「读证明」里点击「载入示例」，试读「前 n 个正奇数的和等于 n²」的证明。用自己的证明时，直接粘贴代码，或点击「上传文件」选择 .lean 文件。':
    'Open Read proofs and click “Load example” to try the proof that the first n positive odd numbers sum to n². For your own proof, paste the code or click “Upload file” and choose a .lean file.',
  选中要读的定理: 'Choose the theorem',
  '在「要讲解的定理」里选一条定理或引理。示例已选中 Counting.sum_odds。列表较长时，可以按名称、命名空间或行号（如 L120）搜索。点「定位源码」核对所选证明。':
    'Choose a theorem or lemma under “Theorem to explain”. The example selects Counting.sum_odds for you. In long lists, search by name, namespace or line number such as L120. Click “Show source” to check your selection.',
  '选择语言，点击「生成讲解」': 'Choose a language and click “Explain proof”',
  '确认 Lean 环境和讲解语言，按提示填写 API Key。载入示例只会填入代码。提交后，Lean 先检查证明，通过后模型才会撰写并复核讲解。':
    'Check the Lean environment and explanation language. Enter your API key if prompted. Loading the example only fills in the code. When you submit, Lean checks the proof first. If it passes, the model writes and reviews the explanation.',
  对照源码读讲解: 'Read the explanation alongside the code',
  '在结果页先读证明思路，再打开「Lean 对照」查看关键推导对应的代码。你可以下载 Markdown，或从「我的证明」重新打开讲解。':
    'Start with the proof idea on the result page. Open “Compare with Lean” to see the code behind each key step. Download the Markdown or return to the explanation later under “My proofs”.',
  奇数求和的归纳步骤: 'The induction step for the sum of odd numbers',
  '假设前 n 个正奇数的和是 n²。再加上下一个奇数 2n + 1，就得到 n² + 2n + 1 = (n + 1)²。代码里的 rw 用归纳假设替换前 n 项的和，ring 验证最后的等式。':
    'Suppose the first n positive odd numbers sum to n². Adding the next odd number, 2n + 1, gives n² + 2n + 1 = (n + 1)². In Lean, rw uses the induction hypothesis to replace the sum of the first n terms, and ring checks the final identity.',
  导入多个文件: 'Import several files',
  '点「导入项目」选择文件夹，或上传 ZIP。选择包含目标定理的文件，在预览里选中定理，点「导入源码」。Lean 源码合计最多 2 MiB。':
    'Click “Import project” to select a folder, or upload a ZIP. Choose the file that declares your theorem, select the theorem in the preview and click “Import source”. Lean source files can total up to 2 MiB.',
  '从 GitHub 导入': 'Import from GitHub',
  '在公开仓库打开 .lean 文件，按 Y，复制地址栏中的永久链接。回到「读证明」，点击「GitHub」，粘贴链接后点「预览」。确认定理，再点「导入源码」。':
    'Open a .lean file in a public repository, press Y and copy the permalink from the address bar. In Read proofs, click “GitHub”, paste the link and click “Preview”. Check the theorem, then click “Import source”.',
  '练习证明「自然数加零」': 'Try the exercise on adding zero',
  证明还没写完: 'Incomplete proofs',
  '含有 sorry 或 admit 的证明需要先补全，或改选其他定理。要让 TheoremOS 尝试补全，打开「解题」，点输入框下方的「研究配置」，选择「已有 Lean 代码？打开编辑器」。粘贴代码，用 sorry 标出待证部分。':
    'If the proof contains sorry or admit, complete it or choose another theorem. To ask TheoremOS to finish it, open Solve, click “Research settings” below the input and choose “Have Lean code? Open the editor”. Paste your code and mark the missing proof with sorry.',
  '打开「读证明」': 'Open Read proofs',
  '打开「解题」': 'Open Solve',
  '在「解题」输入框里用自然语言或 TeX 写清研究对象、已知条件和要证明的结论。也可以展开「试试例题」，从「选择一个题目」中选一道题填入输入框。':
    'In Solve, use plain language or TeX to describe the objects, assumptions and conclusion. To fill in a sample problem, expand “Try an example” and pick one under “Choose a problem”.',
  '点击输入框下方的模型名称或「配置模型」，选择服务商和模型。需要密钥时，点「填写 Key」输入服务商提供的 API Key，再点「检查 Key 与模型」。切换服务商会清空尚未保存的 Key。':
    'Click the model name or “Configure model” below the input and choose a provider and model. If a key is required, click “Enter key”, enter your provider’s API key and click “Check key and model”. Switching providers clears an unsaved key.',
  '确认预算，点击「开始解题」': 'Check your budget and click “Start solving”',
  '在「研究配置」里展开「环境与预算」，设置时间和 Token 上限。如果选了「先审路线再开工」，请点「开始核对题目」，确认题意后再审批证明计划。':
    'Open “Environment and limits” under “Research settings” to set time and token limits. If you chose “Review the route before proving”, click “Start statement review”, confirm the statement and review the proof plan.',
  查看证明进度和结果: 'Follow progress and check the result',
  '在对话里核对 Lean 陈述是否符合原意，再到「结果」里看证明是否通过 Lean 验收。复杂题目可能需要数小时，可以关闭页面，稍后从「历史」回到这次解题。':
    'In the conversation, check whether the Lean statement matches your intent. Open “Result” to see if Lean accepted the proof. Hard problems can take hours. You can close the page and return through “History”.',
  '这道练习无需 API Key。工作台提供完整示例时，也可以展开「试试例题」，点击「查看完整示例」。':
    'This exercise needs no API key. If your workbench includes a sample run, expand “Try an example” and click “View a complete example”.',
  '顶栏「历史」可展开研究记录。打开一次运行后，对话主栏直接展示题意确认、研究计划、实时进展与验收结果；展开右侧「研究与证明」分栏可进一步查看结果、路线图、协作、源码和活动五个视图。运行中随时可点「取消运行」停下。':
    'Open History in the top bar to see your research runs. Once you open a run, the main conversation shows statement confirmation, the research plan, live progress and acceptance results. Expand the Research and proof pane on the right for five views: Result, Roadmap, Collaboration, Source and Activity. Stop a run at any time with Cancel run.',
  '谁在做哪个子任务、在等什么。从分区导航查看任务、原意与 Lean、Agent、指导和知识；详细视图还包含任务合同、交付、变更和归档记录。':
    'Who is working on which subtask and what they are waiting for. Use the section navigation to find tasks, Intent and Lean, Agents, guidance and knowledge. The detailed view also includes task contracts, deliveries, changes and archives.',
  '结论和下一步、目标清单、验收证明、Agent 路线图和验收报告。运行中这里显示最新进展。':
    'The verdict and what to do next, the goal list, the accepted proof, the Agent route map and the acceptance report. While a run is going, its latest progress shows here.',
  '查看原题、引理、任务依赖和当前进展。点开节点可查看具体命题、尝试和 Lean 反馈，打开某一步的代码，或从保留的版本继续研究。运行中的记录会随观察更新。':
    "See the original problem, lemmas, task dependencies and current progress. Open a node for its statement, attempts and Lean feedback, then read a step's code or continue from a saved version. Records update as new observations arrive during a run.",
  '原始题目和当前证明，可以切换查看与原题的差异。':
    'The original problem and the current proof, with a view of the differences from the original.',
  '按时间查看已保存的事件；下载运行档案可查看记录的覆盖范围。':
    'View saved events in time order. Download the run archive to see its coverage.',
  '在「结果」里开启「结束时通知我」后，页面保持打开时可收到研究结束或计划待批准的浏览器提醒。关闭页面后研究仍会在服务器继续；已启用账号邮件的用户会收到邮件，也可以回来查看研究记录。手机上用顶部的「编写 / 预览」切换输入框和 Lean 工作区。':
    'Turn on "Notify me when done" in Result to receive browser alerts while the page stays open, when research ends or a plan awaits approval. Research continues on the server after you close the page; accounts with email notifications enabled receive email, or you can return to the run history. On a phone, use Compose / Preview at the top to switch between the input and the Lean workspace.',
  '在「协作」的「原意与 Lean」分区选择一份声明审阅，查看数学原意、Lean 形式声明、独立回译和审阅结论。研究进行中就能查看已记录的审阅；没有记录时会显示空态。声明审阅通过后，完整证明仍需独立验收。':
    'Under Collaboration, open Intent and Lean and choose a statement review to read the mathematical intent, formal Lean statement, independent back-translation and review outcome. Recorded reviews are available while research is running; an empty state appears if none exist. A reviewed statement still needs a complete proof that passes independent acceptance.',
  解题后的证明讲解: 'Explanations after solving',
  '解题时，原题含义审核和证明验收都通过后，系统会自动生成讲解。你可以在对话里看进度和解答，也可以在「结果」或「源码」中点「Lean → 自然语言」，切换定理和语言、对照代码或下载审核通过的讲解。自动生成中断时，在讲解页查看原因并重试。':
    'Once the statement review and proof checks both pass, TheoremOS generates an explanation. Follow progress and read the solution in the conversation. Open “Lean → Natural language” in Result or Source to switch the theorem or language, compare steps with code, or download the reviewed explanation. If generation stops, open the explanation page to see why and retry.',
  '自然语言 → Lean': 'Natural language → Lean',
  '首页发送原题后，系统生成 Lean 陈述，并独立回译、审核。选择「先审路线再开工」后，你可以先核对原题与 Lean，修改题目或确认题意。确认后，原生团队会拟定路线并等你批准。「完整审核」保留每次模型审核的结论。':
    'Send a problem from the home page to generate a Lean statement with independent back-translation and review. Choose Review the route before starting to compare the problem with Lean first, then edit or confirm the statement. After you confirm, the native team drafts the route and waits for your approval. Full review preserves each model’s verdict.',
  '解题记录中的自动讲解需要使用 Sub2API 的 deepseek-flash，且服务已启用讲解功能。「查看完整示例」里的运行记录仅供阅读。':
    'Automatic explanations for solver runs require deepseek-flash through Sub2API and a service with proof explanations enabled. The run in “View a complete example” is read-only.',
  '已有自己的 Lean 证明？': 'Already have a Lean proof?',
  查看导入和讲解步骤: 'See how to import and explain it',
  '服务商按模型用量计费。将题目写成 Lean 陈述和尝试证明各有一份预算。达到上限时，已经发出的请求仍可能产生费用。':
    'Your provider bills you for model usage. Translating the problem into Lean and proving it have separate budgets. Requests already in progress can incur charges beyond your budget.',
  审阅研究计划: 'Review the research plan',
  '使用 Codex 时，可在自然语言研究设置或 Lean 的执行配置中开启「先审路线再开工」。初始路线显示在对话中，核对后点击批准即可开始证明。拟定路线计入证明预算，等待批准期间暂停证明计时。关闭页面后，可以从历史记录返回同一次运行并批准。':
    'On Codex, enable Review the route before starting in the natural-language research settings or the Lean execution settings. The initial route appears in the conversation. Review it and approve it to start proving. Drafting uses the proof budget, and the proof timer pauses while waiting for approval. If you close the page, you can return to the same run from History and approve it there.',
  '用「讨论思路」交流想法，讨论与当前运行分开。采用旧调度器的历史运行会按原配置显示「指导 Agent」、任务编辑和相应记录。':
    'Use Discuss ideas to explore the problem separately from the active run. Historical runs using the previous scheduler show Guide the Agents, task editing, and the associated records according to their saved configuration.',
  归档与知识: 'Archives and knowledge',
  '协作区可归档研究证据、下载归档包，并在「知识」中搜索历史定理、引理与路线发现。引用知识时会带上来源和记录环境；历史检查通过不代表当前题目通过，使用前仍需重新检查。':
    'In Collaboration, archive research evidence, download an archive and search historical theorems, lemmas and route findings under Knowledge. References include their source and recorded environment. A historical check does not establish the current problem; reused work must be checked again.',
  '所有冻结的 Lean 目标都通过了独立验收。自然语言输入还会单独显示陈述是由模型审核，还是由你确认；Lean 验收本身不验证翻译是否忠实。':
    'All frozen Lean targets passed independent acceptance. Natural-language tasks separately show whether the statement was reviewed by models or confirmed by you; Lean acceptance itself does not check translation fidelity.',
  'Agent 交出了候选证明，但独立验收没有通过。报告会写明是哪项检查失败。':
    'The Agents submitted a candidate proof, but independent acceptance rejected it. The report says which check failed.',
  '到达轮次、时间或用量上限时还没有完成证明，标签会写明原因，例如「解题时间用完」。已检查的成果保留在报告里，可以提高预算后重新运行。':
    'The turn, time or usage limit was reached before the proof was complete, and the badge names it, such as "Solve time used up". Checked work stays in the report, and you can rerun with a larger budget.',
  'Key 无效、服务商限流或环境故障等原因让运行无法继续。对话里会给出对应的处理按钮，例如「更换 API Key」或「减少团队人数」。':
    'Something such as an invalid key, provider rate limits or an environment fault stopped the run. The chat offers a matching action, such as "Change API key" or "Use a smaller team".',
  '你主动停止了这次运行。': 'You stopped this run.',
  '「候选证明」和「有条件结果」都不算完成：前者还没经过验收，后者依赖一条尚未证明的引理。':
    'Neither a candidate proof nor a conditional result counts as done: the first has not been accepted yet, and the second depends on a lemma that is still unproved.',
  本地复核: 'Check it locally',
  '在「结果」的验收报告里下载本地复核包，按里面的说明在自己的电脑上用 Lean 重新检查证明。':
    'Download the verification kit from the acceptance report in Result and follow its instructions to recheck the proof with Lean on your own computer.',
  分享: 'Share',
  '验收通过的运行可以创建只读分享链接，公开 Lean 原题、证明和验收结论，以及自然语言原题、确认方式、形式化回译和对应关系（如有），以及已记录的推导、任务依赖与版本和已有的审核讲解。链接不包含 API Key、邮箱、服务地址、运行日志和 Agent 对话，可以随时停止分享。':
    'An accepted run can get a read-only share link showing the Lean problem, proof and acceptance result, plus the natural-language problem, confirmation method, back-translation and formalization correspondences when available, together with recorded derivations, task dependencies and versions, and existing approved explanations. It excludes API keys, email, provider addresses, run logs and Agent conversations. You can stop sharing at any time.',
  继续研究: 'Keep researching',
  '形式化已完成、证明队列未能接收时，点「继续证明」使用已有陈述，不重新生成形式化。已有运行可用「复用任务配置」新建草稿；「从这一版继续」以所选保存版本的源码与摘要新建研究，保留冻结原题。新运行仍需 Lean 检查与独立验收。':
    'If formalization finished but the proof queue could not accept it, choose “Continue proof” to reuse the statement without formalizing again. “Reuse task settings” creates a new draft. “Continue from this version” starts a new run from the selected saved source and digest while retaining the frozen original problem. The new run needs Lean checks and independent acceptance.',
  保存与搬运: 'Save and move work',
  '「新建研究」右上角可导出任务草稿，或导入草稿和运行档案 JSON；导入档案只提取原题与配置，不恢复服务器上的历史运行。「更多操作」默认下载已保存的完整运行档案，含事件、观察、动作、源码、检查、命令与覆盖范围说明；存储上限或旧版本缺失的记录会明确列出。草稿和档案不携带 API Key，使用前请确认模型连接。':
    'At the top right of New research, export a draft or import a draft or run archive JSON. Importing extracts only the problem and settings, without restoring historical server runs. More actions downloads the full saved archive by default: events, observations, actions, sources, checks, commands and coverage. Storage limits and records absent from older versions are stated explicitly. Drafts and archives contain no API key, so check the model connection before use.',
  '左栏列出全部运行，可以搜索、按状态筛选；不需要的记录在运行详情的「更多操作」里删除。':
    'The left column lists every run, where you can search and filter by status; delete a record you no longer need from More actions in its details.',
  'Mac 上用 ⌘ 代替 Ctrl。编辑器快捷键在源码编辑器里使用。':
    'On a Mac use ⌘ instead of Ctrl. Editor shortcuts work inside the source editor.',
  '打开命令面板：跳转到运行或标签页，切换语言和外观。':
    'Open the command palette: jump to a run or tab, switch language and appearance.',
  '在源码编辑器里查找；Enter / Shift+Enter 切换下一个 / 上一个匹配。':
    'Find in the source editor; Enter / Shift+Enter moves to the next / previous match.',
  '在源码编辑器里替换。': 'Replace in the source editor.',
  '跳转到指定行号。': 'Go to a line number.',
  '减少 / 增加缩进。': 'Decrease / increase indentation.',
  '关闭当前弹窗或查找栏。': 'Close the current dialog or find bar.',
  '服务器用 Key 访问你选择的服务商，费用计入你的 API 账户。新填 Key 默认临时使用，刷新后清空。启用账号保存时，需在自然语言「配置模型」主动点击「保存到我的账号」，或在 Lean「模型连接」勾选默认不选中的同名保存框后提交，才会加密保存或替换。已保存 Key 只显示末四位，可在设置中删除，不进入草稿、运行档案或分享链接。':
    'The server uses your key with the selected provider, which bills your API account. Newly entered keys are temporary by default and clear on refresh. When account storage is enabled, explicitly click Save to my account under Configure model in natural-language mode or select the unchecked checkbox in Lean Model connection before submitting to save or replace an encrypted key. Saved keys show only their last four characters and can be deleted in Settings. Keys never enter drafts, run archives or share links.',
  账号登录: 'Account sign-in',
  '可用管理员分配的用户名和密码登录，也可用已获准邮箱的验证码登录。用户名账号忘记密码时请联系管理员；没有邮箱的账号不接收邮件提醒。':
    "Sign in with an assigned username and password, or a code sent to an approved email address. Contact an administrator if you forget a username account's password. Accounts without an email address do not receive email notifications.",
  '登录后记录归属你的账号，可以在账号页删除账号和全部记录；未启用登录时，记录只属于当前浏览器会话。':
    'When you sign in, records belong to your account, and the account page can delete the account with all its records. Without sign-in, records belong only to the current browser session.',
  '任务草稿保存在当前浏览器，可导出后换设备使用。节点指导、批注、回复和评审输入会保留在本机，也可主动保存为账号草稿。已提交的账号草稿版本会归档，其他尚未提交的修改继续保留；在「我的研究 → 账号草稿」中可恢复或丢弃。':
    'Task drafts stay in this browser and can be exported to another device. Guidance, annotations, replies and review inputs are retained locally and can also be explicitly saved as account drafts. Submitted account-draft versions are archived while other unfinished edits remain. Restore or discard them in My research → Account drafts.',
  '需要启用 JavaScript 才能切换语言。': 'JavaScript is needed to switch the language.',
  版本与服务状态: 'Version and service status',
};
