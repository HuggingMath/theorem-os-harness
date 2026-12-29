import { z } from 'zod';
import type { FixedDraftEvidence } from '../../src/math/formalization';
import { assertFormalizationLibraryPack } from '../../src/math/formalizationLibrary';
import {
  formalizationDeclarationLines,
  formalizationHeaderRanges,
  formalizationProofRanges,
} from '../../src/math/formalizationSource';
import type { ImpactProof } from '../../src/math/formalizationImpactProtocol';
import { REFUTATION_AXIOM_ALLOWLIST } from '../../src/math/formalizationRefutation';
import { recordedLeanTaskEnvironment } from '../../src/math/leanTaskEnvironment';
import { mathDigest } from '../../src/math/mathRuntimeIo';
import { proofDependencyPath, refutationCode, type WebFormalization } from './formalizationTypes';
import { proofReason } from './i18n/formalize';
import { zip } from './verificationKit';

export const draftKitOptions = z
  .object({
    language: z.enum(['zh', 'en']).default('zh'),
    note: z.string().max(4000).trim().default(''),
  })
  .strict();
export type DraftKitOptions = z.infer<typeof draftKitOptions>;

type Impact = NonNullable<WebFormalization['draftImpact']>;
type Change = NonNullable<Impact['changes']>[number];

/** Keep the exact fragments even if the source record is later removed. */
export function draftChanges(base: string, draft: string, targets: string[], proof: boolean): Change[] {
  const ranges = proof ? formalizationProofRanges : formalizationHeaderRanges;
  const revised = new Map(ranges(draft).map(range => [range.name, range]));
  const selected = new Set(targets);
  return ranges(base)
    .filter(range => selected.has(range.name))
    .map(({ name, start, end }) => {
      const next = revised.get(name)!;
      return {
        name,
        before: base.slice(start, end),
        after: draft.slice(next.start, next.end),
        ...(proof ? { proof: true as const } : {}),
      };
    });
}

export type DraftRevisionStep = {
  beforeSha256?: string;
  afterSha256: string;
  targets: string[];
  changes: (Change & { reviewReason?: string })[];
  observed: { name: string; before: ImpactProof['status']; after: ImpactProof['status'] }[];
};

export function revisionStep(
  item: WebFormalization,
  beforeSha256?: string,
  previous?: WebFormalization,
): DraftRevisionStep {
  const { targets, repairSha256 } = item.revision!;
  const impact = item.draftImpact;
  const source = previous?.fixedDraft ?? previous?.report?.statement ?? previous?.compiled?.source;
  const fragments = impact?.changes ?? (source ? draftChanges(source, item.fixedDraft!, targets, !!repairSha256) : []);
  const changes = fragments.map(change => {
    // A reviewer explanation belongs here only for an exact, unambiguous edit.
    const reason =
      !change.proof &&
      previous?.draftReview?.issues.find(
        issue =>
          issue.replacement &&
          change.before.split(issue.leanFragment).length === 2 &&
          change.before.replace(issue.leanFragment, () => issue.replacement!) === change.after,
      );
    return reason ? { ...change, reviewReason: reason.explanation } : change;
  });
  const observed = (impact?.rows ?? [])
    .filter(row => row.before.status !== row.after.status)
    .map(({ name, before, after }) => ({ name, before: before.status, after: after.status }));
  return { beforeSha256, afterSha256: mathDigest(item.fixedDraft!), targets, changes, observed };
}

/** Fail the command on incomplete proofs, including an indirect dependency on sorryAx. */
function checkSource(declarations: string[]) {
  return `import Lean
import Submission

open Lean in
run_cmd do
  let names : Array String := #${JSON.stringify(declarations)}
  let allowed : Array String := #${JSON.stringify(REFUTATION_AXIOM_ALLOWLIST)}
  let env ← getEnv
  for name in names do
    let n := name.toName
    let origin := (env.getModuleIdxFor? n).map fun i => env.header.moduleNames[i.toNat]!
    unless origin == some "Submission".toName do
      throwError m!"Missing declaration in Submission.lean: {name}"
    let axs ← Lean.Elab.Command.liftCoreM <| Lean.collectAxioms n
    let unexpected := (axs.map Name.toString).filter fun ax => !allowed.contains ax
    if !unexpected.isEmpty then
      logError m!"{name} depends on disallowed axioms: {unexpected}"
    else
      logInfo m!"{name} passed. Axioms: {axs}"
`;
}

/** Export a display-safe subset of verified receipts. Worker requests contain private runtime paths. */
function buildReport(
  item: WebFormalization,
  evidence: FixedDraftEvidence,
  history: DraftRevisionStep[],
  historyComplete: boolean,
  options: DraftKitOptions,
) {
  const { request, draft } = evidence;
  const environment = recordedLeanTaskEnvironment(request.environment, request.environmentDigest);
  if (!environment) throw new Error('unknown_draft_environment');
  const pack = assertFormalizationLibraryPack(
    request.library,
    evidence.candidate.source,
    evidence.compilation.diagnostics.libraryPack,
  );
  const declarations = formalizationDeclarationLines(draft);
  // The compiled copy normalizes equation-style proofs to :=. Keep the original draft for replay.
  const sourceLines = draft.split(/\r?\n/u);
  const statements = evidence.candidate.source;
  const headers = formalizationHeaderRanges(statements);
  const inspection = item.draftDiagnosis ?? item.draftImpact;
  const proofs = new Map<string, ImpactProof>();
  for (const row of inspection?.rows ?? []) proofs.set(row.name, 'proof' in row ? row.proof : row.after);
  const search = item.draftSearch;
  const targets = headers.map(({ name, start, end }) => ({
    name,
    header: statements.slice(start, end),
    proof: proofs.get(name),
  }));
  const report = {
    schema: 'theorem-os.draft-verification.v1',
    originalSha256: mathDigest(item.original),
    draftSha256: mathDigest(draft),
    toolchain: environment.toolchain,
    mathlibRevision: environment.mathlibRevision,
    environmentDigest: environment.dependencyDigest,
    library: pack?.modules.map(module => ({ file: module.file, sha256: mathDigest(module.source) })),
    note: options.note || undefined,
    targets,
    review: item.draftReview!,
    proofCheck: inspection?.status ?? ('not_run' as const),
    declarations: declarations.map(({ name, kind, line }) => {
      const proof = proofs.get(name);
      const at = proof?.error ?? proof?.placeholder;
      return { name, kind, line, proof, sourceLine: at && sourceLines[at.line - 1] };
    }),
    search: search && { status: search.status, targets: search.targets, refutations: search.refutations },
    historyComplete,
    history,
  };
  return { report, environment, pack };
}

export function draftVerificationKit(
  item: WebFormalization,
  evidence: FixedDraftEvidence,
  history: DraftRevisionStep[],
  historyComplete: boolean,
  options: DraftKitOptions,
) {
  const { report, environment, pack } = buildReport(item, evidence, history, historyComplete, options);
  const search = item.draftSearch;
  const files = [
    ...Object.entries(environment.files).map(([name, content]) => ({ name, content })),
    ...(pack?.modules ?? []).map(module => ({ name: module.file, content: module.source })),
    { name: 'Original.txt', content: item.original },
    { name: 'Submission.lean', content: evidence.draft },
    { name: 'Check.lean', content: checkSource(report.declarations.map(d => d.name)) },
    { name: 'report.json', content: JSON.stringify(report, null, 2) + '\n' },
    { name: 'README.md', content: reviewMarkdown(report, item.original, options.language) },
  ];
  if (search?.refutations.length) {
    const proofs = search.refutations.map((hit, index) => refutationCode(hit, search.snapshotDigest, index));
    files.push({ name: 'Counterexamples.lean', content: [evidence.candidate.source, ...proofs].join('\n\n') + '\n' });
  }
  const sums = files.map(file => mathDigest(file.content) + '  ' + file.name + '\n').join('');
  files.push({ name: 'SHA256SUMS', content: sums });
  const root = 'theoremos-draft-' + item.id.slice(0, 8);
  const entries = files.map(file => ({ name: root + '/' + file.name, content: file.content }));
  return { filename: root + '-verify.zip', content: zip(entries, new Date(item.createdAt)) };
}

type Report = ReturnType<typeof buildReport>['report'];

// Indented blocks keep submitted text, Lean comments and reviewer prose literal in Markdown.
const block = (text: string) =>
  text
    .split(/\r\n?|\n/u)
    .map(line => '    ' + line)
    .join('\n');

function reviewMarkdown(report: Report, original: string, language: DraftKitOptions['language']) {
  const tr = (zh: string, en: string) => (language === 'zh' ? zh : en);
  const labels = {
    checked: tr('通过', 'Passed'),
    failed: tr('报错', 'Error'),
    placeholder: tr('含占位证明', 'Placeholder'),
    blocked: tr('依赖受阻', 'Blocked'),
    unsupported: tr('额外公理', 'Extra axiom'),
    unknown: tr('待核验', 'Unknown'),
  };
  const { review, targets, search } = report;
  const passed = targets.filter(target => target.proof?.status === 'checked').length;
  const count = passed + ' / ' + targets.length;
  const status = {
    checked: tr(
      'Lean 已检查完整源码，通过 ' + count + ' 条证明。',
      'Lean checked the full draft. ' + count + ' proofs passed.',
    ),
    timed_out: tr('整稿证明检查超时。', 'Proof checking timed out.'),
    unavailable: tr('整稿证明检查不可用。', 'Proof checking was unavailable.'),
    not_run: tr(
      '本次仅编译陈述。请在本机检查完整证明。',
      'Only the statements were compiled. Check the proofs locally.',
    ),
  };
  const lines = [
    tr('# 数学草稿复查报告', '# Mathematical draft review'),
    status[report.proofCheck],
    tr('## 原题', '## Original problem'),
    block(original),
  ];
  if (report.note) lines.push(tr('## 随包说明（导出时填写）', '## Note supplied at export'), block(report.note));
  lines.push(tr('## 当前定理与证明状态', '## Current theorems and proof status'));
  for (const row of report.declarations) {
    const { name, proof } = row;
    const header = targets.find(target => target.name === name)?.header;
    if (!header && (!proof || proof.status === 'checked')) continue;
    const error = proof?.error;
    const at = error ?? proof?.placeholder;
    const position = at ? ' · ' + at.line + ':' + at.column : '';
    const label = error?.kind === 'goals' ? tr('证明未完成', 'Incomplete proof') : labels[proof?.status ?? 'unknown'];
    lines.push('### ' + name + ' · ' + label + position);
    if (header) lines.push(block(header));
    if (at) lines.push(tr('原稿位置', 'Submitted source') + ' · Submission.lean', block(row.sourceLine ?? ''));
    if (error?.types) {
      lines.push(
        tr('这一步给出', 'This step gives'),
        block(error.types.actual),
        tr('此处需要', 'Required here'),
        block(error.types.expected),
      );
    } else if (error && error.kind !== 'other' && error.kind !== 'goals') lines.push(proofReason(error, language));
    if (error?.goal) lines.push(tr('首个未完成的目标', 'First open goal'), block(error.goal));
    if (proof?.blockedBy !== undefined)
      lines.push(
        tr('依赖受阻', 'Blocked dependency') + ' · ' + proofDependencyPath(report.declarations, row).join(' → '),
      );
    if (proof?.axiom) lines.push(tr('公理依赖', 'Axiom dependency'), block(proof.axiom));
  }
  if (search) {
    const searchStatus = {
      checked: tr('本次搜索范围内未找到反例。', 'No counterexample was found within the search scope.'),
      timed_out: tr(
        '反例搜索超时，部分检查可能尚未完成。',
        'Counterexample search timed out. Coverage may be partial.',
      ),
      unavailable: tr('反例搜索不可用。', 'Counterexample search was unavailable.'),
    };
    if (!search.refutations.length || search.status !== 'checked') {
      lines.push(tr('## 反例搜索', '## Counterexample search'), searchStatus[search.status]);
      if (search.targets.length) lines.push(block(search.targets.join('\n')));
    }
  }
  if (search?.refutations.length) {
    lines.push(tr('## 已验证的反例', '## Checked counterexamples'));
    for (const hit of search.refutations) lines.push('### ' + hit.target, block(hit.witness || hit.proof));
    lines.push(
      tr(
        '单独运行 `lake env lean Counterexamples.lean`。该文件将原定理的证明替换为占位符，请检查每条反证打印的公理。',
        'Run `lake env lean Counterexamples.lean` separately. It uses placeholders for the original theorems. Inspect the axioms printed for each refutation.',
      ),
    );
  }
  if (report.history.length) lines.push(tr('## 修订经过', '## Revision history'));
  if (!report.historyComplete)
    lines.push(
      tr(
        '部分历史记录已不可用。以下仅列出能核对的变动。',
        'Some earlier records are unavailable. The history below is partial.',
      ),
    );
  for (const [index, step] of report.history.entries()) {
    lines.push(
      '### ' + tr('第 ' + (index + 1) + ' 次修订', 'Revision ' + (index + 1)) + ' · ' + step.targets.join(', '),
    );
    for (const edit of step.changes) {
      lines.push(
        '**' + edit.name + '** · ' + (edit.proof ? tr('证明', 'Proof') : tr('陈述', 'Statement')),
        tr('修改前', 'Before'),
        block(edit.before),
        tr('修改后', 'After'),
        block(edit.after),
      );
      if (edit.reviewReason) lines.push(tr('上一版复核意见', 'Previous reviewer’s reason'), block(edit.reviewReason));
      if (edit.proof && edit.after.startsWith('by simp +contextual'))
        lines.push(
          tr(
            '这一步利用上下文中的条件化简目标。括号内列出的定义可直接展开。',
            'This proof simplifies the goal using the local assumptions and any definitions listed in brackets.',
          ),
        );
    }
    if (step.observed.length)
      lines.push(
        step.observed.map(row => '- ' + row.name + ' · ' + labels[row.before] + ' → ' + labels[row.after]).join('\n'),
      );
  }
  const verdict = {
    approved: tr('题意一致', 'Agreement'),
    changes_requested: tr('发现差异', 'Discrepancies'),
    unknown: tr('待确认', 'Uncertain'),
  };
  lines.push(tr('## 题意复核意见', '## Semantic review') + ' · ' + verdict[review.verdict], block(review.summary));
  for (const issue of review.issues)
    lines.push(
      tr('原题片段', 'Original excerpt'),
      block(issue.originalFragment),
      tr('Lean 片段', 'Lean excerpt'),
      block(issue.leanFragment),
      tr('复核意见', 'Reviewer comment'),
      block(issue.explanation),
    );
  if (review.questions.length)
    lines.push(
      tr('## 请作者确认', '## Questions for the author'),
      block(review.questions.map((question, index) => index + 1 + '. ' + question).join('\n')),
    );
  const commands = [
    ...(report.mathlibRevision ? ['lake exe cache get'] : []),
    'lake build Submission',
    'lake env lean Check.lean',
  ];
  lines.push(
    tr('## 本机复查', '## Local verification'),
    report.toolchain + (report.mathlibRevision ? ' · Mathlib `' + report.mathlibRevision + '`' : ''),
    tr(
      '安装 [elan](https://github.com/leanprover/elan)，在解压后的项目目录逐行运行。首次使用需要下载对应版本的依赖，任一步失败请先检查报错。',
      'Install [elan](https://github.com/leanprover/elan) and run these commands in the extracted project. First use downloads pinned dependencies. Check any error before continuing.',
    ),
    block(commands.join('\n')),
    tr(
      '`Check.lean` 对每个具名声明检查公理依赖。两条检查命令都应成功。缺少声明、依赖 `sorryAx` 或使用范围外的公理都会报错。允许的公理为 ',
      '`Check.lean` checks the axioms of every named declaration. Both build and check must succeed. Missing declarations, `sorryAx` and other unexpected axioms fail the check. Allowed axioms are ',
    ) +
      REFUTATION_AXIOM_ALLOWLIST.join(', ') +
      '.',
    tr(
      '用 `sha256sum -c SHA256SUMS` 核对解压文件。`report.json` 记录导出时的结果，依赖编号从 0 开始，对应 declarations 数组。请对照 `Original.txt` 与 `Submission.lean` 判断题意。',
      'Use `sha256sum -c SHA256SUMS` to check the extracted files. In `report.json`, dependency indices refer to the zero-based declarations array. Compare `Original.txt` and `Submission.lean` for mathematical fidelity.',
    ),
  );
  return lines.join('\n\n') + '\n';
}
