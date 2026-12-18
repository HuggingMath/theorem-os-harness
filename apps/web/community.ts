import {
  branchCitationLimit,
  branchSources,
  checkMatrix,
  impactNetwork,
  jointSourceCurrent,
  independentReader,
  assembledText,
  proofAuthors,
  replaceProofStep,
  currentRouteRound,
  citationObjectionLimit,
  citationReviewer,
  openCitationObjection,
  pendingCitations,
  routeClarification,
  routeRoundLimit,
  routeSteps,
  wroteLemma,
  paperTurn,
  researchDirections,
  sameLemmaUse,
} from './communityTypes';
import crypto from 'node:crypto';
import { z } from 'zod';
import { mathDigest } from '../../src/math/mathRuntimeIo';
import { maskLeanCommentsAndStrings } from '../../src/math/leanSyntax';
import { inspectScopedLeanDeclarations } from '../../src/math/leanSource';
import { mathConstructionImports } from '../../src/math/mathConstructionSources';
import { leanDiagnostics, type WebPrecheckRunner } from './precheck';
import { WebStorage, WebStorageError } from './storage';
import {
  bulletinSource,
  bulletinSourceText,
  type BulletinArchive,
  type BulletinEdition,
  currentPremiseCheck,
  premiseCheckSource,
  premiseIssues,
  proofInboxRoutes,
  proofQuote,
  proofStamps,
  reviewCursor,
  revisionObjections,
  type WebEnvironment,
} from './shared';
import { methodMentions, type MethodRecord, practiceCalibrationRules, practiceDifficulties } from './communityTypes';

/**
 * Community open solving: an administrator publishes a frozen Lean goal, signed-in people (or their agents, with a
 * personal token) claim it and submit a proof of `theorem solution : TheoremOSCommunity.T<n>.Goal`. A sandboxed Lean
 * check plus the host axiom query decides acceptance; the first accepted proof takes the points locked at submit time.
 */
export type CommunityActor = { key: string; admin?: boolean; account?: boolean };
import type {
  CommunityActivity,
  CommunityBoardRow,
  CommunityFollowing,
  GapPeer,
  GapPeerEvidence,
  TeamLemma,
  LemmaAlert,
  LemmaImpactNode,
  LemmaOrigin,
  LemmaUse,
  GroupSummary,
  ProofCheck,
  ProofReading,
  ProofReadingAction,
  ProofReview,
  ProofAnnotation,
  ProofStep,
  PublicProof,
  ReportSelection,
  ResearchReport,
  ResearchDesk,
  ResearchPlacement,
  JointManuscript,
  LemmaBoard,
  ExternalReview,
  ExternalInvitation,
  ExternalPacket,
  TeamPaper,
  ResearchQuestion,
  ResearchSummary,
  CollaborationBoard,
  CollaborationItem,
  StudyGroup,
  PublicResearcher,
  ResearchRecord,
  CommunityMember,
  CommunityOverview,
  CommunityPublicTask,
  CommunitySubmission,
  CommunityTask,
  ContestDetail,
  ContestSummary,
  PracticeActivity,
  PracticeAttempt,
  PracticeCalibration,
  PracticeDraft,
  PracticeFields,
  PracticeHome,
  PracticeInsights,
  PracticeInbox,
  PracticeLibrary,
  PracticeList,
  PracticeNotification,
  PracticeOverview,
  PracticePlan,
  PracticePlanItem,
  PracticePost,
  PracticeProblem,
  PracticeReport,
  PracticeReview,
  PracticeReviewItem,
  PracticeStandings,
  PracticeThread,
  PracticeTraining,
  RatingChange,
  RatingEvent,
  RatingPlayer,
  RatingProfile,
} from './communityTypes';
export type {
  CommunityBoardRow,
  CommunityOverview,
  CommunityPublicTask,
  CommunitySubmission,
  CommunitySubmissionStatus,
  CommunityTask,
  CommunityTaskStatus,
} from './communityTypes';
type Activity = CommunityActivity;
type Profile = {
  handle: string;
  createdAt: string;
  tokenDigest?: string;
  tokenCreatedAt?: string;
  showSolved?: boolean;
};
type Claim = { owner: string; claimedAt: string; expiresAt: string };

export { default as communityLimits } from './community-limits.json';
import communityLimits from './community-limits.json';
export const communityTokenPattern = /^tosc_[a-f0-9]{64}$/u;
const fail = (status: number, text: string): never => {
  throw new WebStorageError(status, text);
};
const parse = <T extends z.ZodTypeAny>(schema: T, value: unknown, text = '社区请求格式无效。'): z.output<T> => {
  const result = schema.safeParse(value);
  return result.success ? result.data : fail(400, text);
};
const taskId = z.string().regex(/^[TL][1-9][0-9]{0,5}$/u),
  submissionId = z.string().regex(/^s[0-9a-z]{8,40}$/u);
const label = z
  .string()
  .trim()
  .max(64)
  .regex(/^[^\x00-\x1f\x7f<>]*$/u);
const handle = z
  .string()
  .trim()
  .regex(/^[\p{L}\p{N}_-]{2,24}$/u);
const handlePath = (value: string) => [
  'community',
  'handles',
  `${mathDigest(value.normalize('NFKC').toLowerCase())}.json`,
];
const bytes = (text: string) => Buffer.byteLength(text, 'utf8');

/** Commands that would run code while Lean elaborates, change parsing for the host query, or weaken checking. */
const forbidden =
  /(?<![\p{L}\p{M}\p{N}_'.?!])(#[a-z_]+|run_cmd|run_elab|run_meta|run_tac|elab|elab_rules|macro|macro_rules|syntax|declare_syntax_cat|notation|infix|infixl|infixr|prefix|postfix|initialize|builtin_initialize|unsafe|implemented_by|extern|axiom|native_decide|ofReduceBool|ofNat_native)(?![\p{L}\p{M}\p{N}_'!?])/gu;
const allowedOption =
  /^(?:maxHeartbeats|maxRecDepth|synthInstance\.maxHeartbeats|synthInstance\.maxSize|autoImplicit|relaxedAutoImplicit|linter\.[A-Za-z.]+|exponentiation\.threshold)$/u;

/** Static checks for untrusted Lean text; `allowNamespace` lets the host-built task module open its own namespace. */
export function communityLeanGuard(
  source: string,
  options: { allowedImports: (name: string) => boolean; allowNamespace?: string },
): string | undefined {
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(source)) return '源码含有不允许的控制字符。';
  const masked = maskLeanCommentsAndStrings(source);
  for (const match of masked.matchAll(forbidden)) {
    return `社区提交不允许使用 ${match[1]}。`;
  }
  if (
    !options.allowNamespace &&
    (/(?<![\p{L}\p{N}_'.])(?:namespace|section)\s+(?:_root_\.)?TheoremOSCommunity/u.test(masked) ||
      inspectScopedLeanDeclarations(source).some(item => item.qualifiedName.split('.').includes('TheoremOSCommunity')))
  )
    return '提交不能声明或进入 TheoremOSCommunity 命名空间；请在顶层写 theorem solution。';
  for (const match of masked.matchAll(/(?<![\p{L}\p{N}_'.])set_option\s+([^\s]+)/gu))
    if (!allowedOption.test(match[1]!)) return `社区提交不允许 set_option ${match[1]}。`;
  for (const name of mathConstructionImports(source))
    if (!options.allowedImports(name)) return `社区提交不允许导入 ${name}。`;
  return undefined;
}
const mathlibImport = (name: string) => name === 'Mathlib' || name.startsWith('Mathlib.');

/** The frozen module a submission imports. The goal is a `Prop` definition so the expected type is one closed constant. */
export function communityTaskModule(id: string, environment: WebEnvironment, prelude: string, statement: string) {
  const module = `TheoremOSCommunity.${id}`;
  const source = [
    ...(environment === 'mathlib' ? ['import Mathlib', ''] : []),
    `namespace ${module}`,
    '',
    ...(prelude.trim() ? [prelude.trim(), ''] : []),
    'def Goal : Prop :=',
    `  ${statement.trim().split('\n').join('\n  ')}`,
    '',
    `end ${module}`,
    '',
  ].join('\n');
  return { module, file: `TheoremOSCommunity/${id}.lean`, source };
}

/** What a submission must look like before it is worth a sandbox run. */
export function communitySubmissionReason(
  task: Pick<CommunityTask, 'module' | 'environment'>,
  source: string,
): string | undefined {
  if (!source.trim()) return '提交内容为空。';
  if (bytes(source) > communityLimits.sourceBytes) return `提交超过 ${communityLimits.sourceBytes / 1024} KiB。`;
  const guard = communityLeanGuard(source, {
    allowedImports: name => name === task.module || (task.environment === 'mathlib' && mathlibImport(name)),
  });
  if (guard) return guard;
  if (!mathConstructionImports(source).includes(task.module)) return `提交必须 import ${task.module}。`;
  const target = inspectScopedLeanDeclarations(source).filter(item => item.qualifiedName === 'solution');
  if (target.length !== 1 || target[0]!.kind !== 'theorem') return '提交必须在顶层恰好声明一个 theorem solution。';
  return undefined;
}

const goldbachPrelude = `def Prime (p : Nat) : Prop :=
  2 ≤ p ∧ ∀ d : Nat, d ∣ p → d = 1 ∨ d = p

def Pair (n : Nat) : Prop := ∃ p q : Nat, Prime p ∧ Prime q ∧ p + q = n
def Semi (m : Nat) : Prop := ∃ a b : Nat, Prime a ∧ Prime b ∧ a * b = m

noncomputable def count (n : Nat) (test : Nat → Prop) : Nat := by
  classical
  exact ((List.range (n + 1)).filter (fun p => decide (Prime p ∧ test (n - p)))).length

def Positivity : Prop := ∀ n : Nat, 0 < count n Prime ↔ Pair n
def Small : Prop := ∀ n : Nat, 4 ≤ n → n < 4096 → 2 ∣ n → Pair n
def LowerBound : Prop := ∀ n : Nat, 4096 ≤ n → 2 ∣ n →
  n ≤ (Nat.log2 n + 1)^2 * count n Prime
def Split : Prop := ∀ n : Nat,
  count n (fun m => Prime m ∨ Semi m) = count n Prime + count n Semi
def Separation : Prop := ∀ n : Nat, 4 ≤ n → 2 ∣ n →
  count n Semi < count n (fun m => Prime m ∨ Semi m)
def Goldbach : Prop := ∀ n : Nat, 4 ≤ n → 2 ∣ n → Pair n`;

const goldbachLemmas = new Map<string, CommunityTask>();
function goldbachLemma(
  id: string,
  route: [string, string],
  title: [string, string],
  description: [string, string],
  statement: string,
  dependsOn: string[] = [],
) {
  goldbachLemmas.set(id, {
    id,
    title: title[0],
    description: description[0],
    statement,
    prelude: goldbachPrelude,
    environment: 'standard',
    ...communityTaskModule(id, 'standard', goldbachPrelude, statement),
    research: {
      problemId: 'goldbach',
      route: route[0],
      dependsOn,
      english: { route: route[1], title: title[1], description: description[1] },
    },
    status: 'open',
    tags: [],
    basePoints: 0,
    submissions: 0,
    openedAt: '2026-12-15T00:00:00+08:00',
  });
}
const correlation: [string, string] = ['二元素数相关', 'Binary prime correlations'];
const sieve: [string, string] = ['筛法与奇偶障碍', 'Sieve and parity'];
goldbachLemma(
  'L101',
  correlation,
  ['表示数与素数对', 'Representations and prime pairs'],
  [
    '令 $R(n)$ 为满足 $p\\le n$ 且 $p,n-p$ 均为素数的 $p$ 的个数。证明 $R(n)>0$ 与存在素数对等价。两条路线共用这一步。',
    'Let $R(n)$ count primes $p\\le n$ with $n-p$ prime. Prove that $R(n)>0$ is equivalent to a prime representation. Both routes use this equivalence.',
  ],
  'Positivity',
);
goldbachLemma(
  'L102',
  correlation,
  ['小区间的逐点见证', 'Witnesses below 4096'],
  [
    '为 $4\\le n<4096$ 内的每个偶数构造一对素数。这里要给出可核验的有限证明，范围外仍需独立论证。',
    'Construct prime witnesses for every even $4\\le n<4096$. This finite proof gives no conclusion beyond its range.',
  ],
  'Small',
);
goldbachLemma(
  'L103',
  correlation,
  ['大偶数的逐点下界', 'A pointwise lower bound'],
  [
    '尝试对每个偶数 $n\\ge4096$ 证明 $n\\le (\\lfloor\\log_2 n\\rfloor+1)^2 R(n)$。这是待检验的加强目标，平均估计不足以推出它。',
    'For every even $n\\ge4096$, seek $n\\le (\\lfloor\\log_2 n\\rfloor+1)^2 R(n)$. This proposed stronger target needs a pointwise estimate, not a mean bound.',
  ],
  'LowerBound',
);
goldbachLemma(
  'L104',
  correlation,
  ['合并两个区间（条件归约）', 'Join the ranges (conditional)'],
  [
    '在表示数等价、小区间见证和大偶数下界三个前提下推出猜想。核验此蕴含不证明三个前提。',
    'Deduce the conjecture assuming positivity equivalence, small witnesses and the lower bound. A proof of this implication does not establish its premises.',
  ],
  'Positivity → Small → LowerBound → Goldbach',
  ['L101', 'L102', 'L103'],
);
goldbachLemma(
  'L105',
  sieve,
  ['分离素数与半素数', 'Separate primes and semiprimes'],
  [
    '在 $n-p$ 中分别计数素数和恰为两个素数乘积的数（允许平方）。证明两类不相交，故并集的计数可相加。',
    'For prime $p$, count prime and semiprime values of $n-p$ separately, allowing squares. Prove disjointness and additivity of the counts.',
  ],
  'Split',
);
goldbachLemma(
  'L106',
  sieve,
  ['排除全部落在半素数上的情形', 'Rule out saturation by semiprimes'],
  [
    '对每个偶数 $n\\ge4$，证明素数或半素数的计数严格大于半素数计数。这是该路线的核心障碍；陈氏定理本身不给出严格差。',
    'For each even $n\\ge4$, show that the combined count strictly exceeds the semiprime count. This is the main obstruction; Chen’s theorem alone does not give the strict gap.',
  ],
  'Separation',
);
goldbachLemma(
  'L107',
  sieve,
  ['从严格差推出表示（条件归约）', 'From a strict gap to a pair (conditional)'],
  [
    '假设计数分解与严格差成立，结合共用的表示数等价推出猜想。仍须分别核验各前提。',
    'Use the count split, strict gap and shared positivity equivalence to deduce Goldbach. All three premises need independent proofs.',
  ],
  'Positivity → Split → Separation → Goldbach',
  ['L101', 'L105', 'L106'],
);

const createTaskInput = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().max(4_000).default(''),
    environment: z.enum(['standard', 'mathlib']),
    prelude: z.string().max(communityLimits.statementBytes).default(''),
    statement: z.string().min(1).max(communityLimits.statementBytes),
    basePoints: z.number().int().min(1).max(1_000).default(10),
    research: z
      .object({
        problemId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u),
        route: label.min(1),
        dependsOn: z.array(taskId).max(12),
      })
      .strict()
      .optional(),
    tags: z
      .array(label.pipe(z.string().min(1)))
      .max(6)
      .default([]),
  })
  .strict();
const submitInput = z
  .object({
    taskId,
    source: z.string().max(communityLimits.sourceBytes * 2),
    model: label.default(''),
    harness: label.default(''),
  })
  .strict();

const practiceId = z.string().regex(/^P\d{3,6}$/u);
const practiceInput = z
  .object({
    taskId: practiceId,
    digest: z.string().min(1).max(128),
    proof: z
      .string()
      .max(communityLimits.sourceBytes)
      .refine(value => Boolean(value.trim())),
  })
  .strict();

const revision = z.number().int().positive();
const practiceDifficulty = z.number().refine(value => practiceDifficulties.includes(value));
const planInput = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
    revision: z.number().int().nonnegative(),
    target: practiceDifficulty,
    daily: z.number().int().min(1).max(3),
  })
  .strict();
const planPath = (key: string) => ['community', 'people', key, 'practice-plan.json'];
type StoredPlan = Pick<PracticePlan, 'revision' | 'target' | 'daily'> & {
  week: string;
  items: (Pick<PracticePlanItem, 'taskId' | 'kind'> & { date: string; digest: string; since: number })[];
};
const listId = z.string().regex(/^L[a-f0-9]{16}$/u);
const listInput = z
  .object({
    title: label.min(1),
    description: z.string().trim().max(600),
    published: z.boolean(),
    items: z.array(z.object({ id: practiceId, digest: z.string().min(1).max(128) }).strict()).max(50),
  })
  .strict();
const listUpdate = listInput.extend({ revision });
const listRevision = z.object({ revision }).strict();
const listBookmark = z.object({ enabled: z.boolean() }).strict();
const listBookmarksPath = (key: string) => ['community', 'people', key, 'list-bookmarks.json'];
const listBookmarkLimit = 100;
const listsPath = ['community', 'practice-lists'];
const listPath = (id: string) => [...listsPath, `${id}.json`];
type StoredList = Omit<PracticeList, 'author' | 'mine' | 'bookmarked'> & { owner: string };
const postId = z.string().regex(/^d[a-f0-9]{24}$/u);
const postTarget = { digest: z.string().min(1).max(128) };
const discussionInput = z.discriminatedUnion('action', [
  z
    .object({
      ...postTarget,
      action: z.literal('post'),
      kind: z.enum(['discussion', 'solution']),
      parentId: postId.optional(),
      body: z.string().trim().min(1).max(6000),
    })
    .strict(),
  z.object({ ...postTarget, action: z.literal('bookmark'), enabled: z.boolean() }).strict(),
  z.object({ ...postTarget, action: z.literal('like'), id: postId, enabled: z.boolean() }).strict(),
  z.object({ ...postTarget, action: z.literal('report'), id: postId }).strict(),
  z.object({ ...postTarget, action: z.literal('delete'), id: postId }).strict(),
]);
type StoredPost = Pick<PracticePost, 'id' | 'kind' | 'body' | 'parentId' | 'createdAt'> & {
  owner: string;
  likes: string[];
  reports: string[];
};
const discussionPath = (exercise: ReturnType<typeof buildExercise>) => [
  'community',
  'discussions',
  exercise.problem.id,
  exercise.digest,
];
const bookmarksPath = (key: string) => ['community', 'people', key, 'bookmarks'];
const inboxPath = (key: string) => ['community', 'people', key, 'notifications.json'];
const inboxLimit = 100;
const markReadInput = z
  .object({
    ids: z
      .array(z.string().regex(/^n[a-f0-9]{24}$/u))
      .min(1)
      .max(inboxLimit),
  })
  .strict();
type StoredNotification = Omit<PracticeNotification, 'author' | 'postKind'> & { sender: string; digest: string };
const contestInput = z
  .object({
    title: z.string().trim().min(1).max(100),
    startsAt: z.string().datetime(),
    minutes: z.number().int().min(15).max(180),
    rated: z.boolean().default(false),
    problems: z
      .array(z.object({ id: practiceId, revision }).strict())
      .min(1)
      .max(6),
    acknowledged: z.literal(true),
  })
  .strict();
const hostedInput = contestInput
  .omit({ rated: true, problems: true })
  .extend({
    visibility: z.enum(['public', 'private']),
    invitees: z.array(handle).max(50),
    problems: z
      .array(z.object({ id: practiceId, digest: practiceInput.shape.digest }).strict())
      .min(1)
      .max(6),
  })
  .strict();
const groupPath = ['community', 'study-groups'];
const groupMemberId = z.string().regex(/^[a-f0-9]{24}$/u);
const sheetId = z.string().regex(/^S[a-f0-9]{16}$/u);
const groupCreate = z
  .object({
    name: label.min(1),
    research: z.literal(true).optional(),
    offer: z
      .object({
        problemId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u),
        stepId: z.string().regex(/^s[a-f0-9]{16}$/u),
        evidenceId: z.string().regex(/^s[a-f0-9]{16}$/u),
        cross: z
          .object({ problemId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u), review: z.boolean() })
          .strict()
          .optional(),
        recipientId: groupMemberId,
        checkId: z
          .string()
          .regex(/^c[a-f0-9]{16}$/u)
          .optional(),
        message: z.string().trim().min(1).max(8000),
      })
      .strict()
      .optional(),
  })
  .strict();
const questionPath = (groupId: string) => ['community', 'research-questions', groupId];
const questionId = z.string().regex(/^Q[a-f0-9]{16}$/u);
const researchText = z.object({
  body: z.string().trim().min(1).max(8000),
  reference: z.string().trim().max(1000).optional(),
});
const proofStepId = z.string().regex(/^s[a-f0-9]{16}$/u);
const lemmaAlertId = z.string().regex(/^[a-f0-9]{32}$/u);
const lemmaAlertAction = z.discriminatedUnion('action', [
  z.object({ action: z.literal('read'), id: lemmaAlertId }).strict(),
  z
    .object({
      action: z.literal('requestCheck'),
      id: lemmaAlertId,
      problemId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u),
      stepId: proofStepId,
      body: z.string().trim().min(1).max(800),
    })
    .strict(),
]);
const annotationId = z.string().regex(/^n[a-f0-9]{16}$/u);
const proofCheckId = z.string().regex(/^c[a-f0-9]{16}$/u);
const proofCheckAction = z.object({ id: proofStepId, checkId: proofCheckId });
const premiseTarget = z.object({ id: proofStepId, checkId: z.string().regex(/^p[a-f0-9]{16}$/u) });
const lemmaUseSchema = z
  .object({
    problemId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u),
    stepId: proofStepId,
    conditions: z
      .array(
        z
          .object({
            assumption: z.string().trim().min(1).max(300),
            basis: z.string().trim().min(1).max(800),
            checked: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(6),
  })
  .strict();
const checkOpinions = z
  .array(
    z.object({ verdict: z.enum(['supports', 'objects', 'open']), reason: z.string().trim().min(1).max(800) }).strict(),
  )
  .min(1)
  .max(6)
  .optional();
const proofArgument = researchText.extend({
  dependsOn: z.array(proofStepId).max(12).optional(),
  lemmaUse: lemmaUseSchema.nullable().optional(),
});
const objectionRef = z.object({ authorId: groupMemberId, after: z.string().min(1).max(64) }).strict();
const reviewAction = researchText.extend({ id: proofStepId, body: z.string().trim().min(1).max(2000) });
const proofReads = z.array(z.string().min(1).max(96)).max(2500);
const proofAction = z.discriminatedUnion('action', [
  z.object({ action: z.literal('followRoutes'), ids: z.array(proofStepId).min(1).max(500), seen: proofReads }).strict(),
  z.object({ action: z.literal('unfollowRoute'), id: proofStepId }).strict(),
  z.object({ action: z.literal('markRead'), seen: proofReads }).strict(),
  z
    .object({
      action: z.literal('checkPremises'),
      id: proofStepId,
      source: z.string().regex(/^[a-f0-9]{16}$/u),
      body: z.string().trim().min(1).max(2000),
    })
    .strict(),
  premiseTarget.extend({ action: z.literal('withdrawPremiseCheck') }).strict(),
  proofCheckAction
    .extend({
      action: z.literal('createReviewBranch'),
      condition: z.number().int().min(0).max(5),
      direction: z.enum(researchDirections),
      findingId: proofStepId,
      title: z.string().trim().min(1).max(160),
      ...researchText.shape,
    })
    .strict(),
  premiseTarget
    .extend({
      action: z.literal('createSubproblem'),
      replyId: z.string().regex(/^f[a-f0-9]{16}$/u),
      title: z.string().trim().min(1).max(160),
      ...researchText.shape,
    })
    .strict(),
  premiseTarget
    .extend({
      action: z.literal('replyPremiseCheck'),
      premiseId: proofStepId,
      verdict: z.enum(['agree', 'concern']),
      condition: z.string().trim().min(1).max(160).optional(),
      body: z.string().trim().min(1).max(2000),
    })
    .strict(),
  premiseTarget
    .extend({ action: z.literal('withdrawPremiseReply'), replyId: z.string().regex(/^f[a-f0-9]{16}$/u) })
    .strict(),
  z
    .object({
      action: z.literal('resolveGap'),
      id: proofStepId,
      replyId: proofStepId,
      body: z.string().trim().min(1).max(2000),
    })
    .strict(),
  z
    .object({ action: z.literal('reopenGap'), id: proofStepId, resolutionId: z.string().regex(/^g[a-f0-9]{16}$/u) })
    .strict(),
  z.object({ action: z.literal('requestCheck'), id: proofStepId, body: z.string().trim().min(1).max(800) }).strict(),
  proofCheckAction.extend({ action: z.literal('claimCheck') }).strict(),
  proofCheckAction.extend({ action: z.literal('leaveCheck') }).strict(),
  proofCheckAction.extend({ action: z.literal('closeCheck') }).strict(),
  proofArgument
    .extend({ action: z.literal('approach'), title: z.string().trim().min(1).max(160), taskId: taskId.optional() })
    .strict(),
  proofArgument
    .extend({
      action: z.literal('reply'),
      parentId: proofStepId,
      checkId: proofCheckId.optional(),
      checkOpinions,
      kind: z.enum(['step', 'lemma', 'gap', 'counterexample', 'reference']),
    })
    .strict(),
  z.object({ action: z.literal('helpful'), id: proofStepId, enabled: z.boolean() }).strict(),
  proofArgument
    .extend({
      action: z.literal('revise'),
      id: proofStepId,
      checkOpinions,
      summary: z.string().trim().min(1).max(400),
      objections: z.array(objectionRef).max(500).optional(),
      annotationIds: z.array(annotationId).max(50).optional(),
      branchCitations: z.array(proofStepId).min(1).max(branchCitationLimit).optional(),
    })
    .strict(),
  reviewAction
    .extend({
      action: z.literal('review'),
      verdict: z.enum(['sound', 'missing', 'counterexample']),
    })
    .strict(),
  reviewAction
    .extend({ action: z.literal('recheckRevision'), ...objectionRef.shape, outcome: z.enum(['upheld', 'resolved']) })
    .strict(),
  reviewAction
    .extend({
      action: z.literal('reviewExchange'),
      ...objectionRef.shape,
      outcome: z.enum(['response', 'upheld', 'resolved']),
    })
    .strict(),
  z.object({ action: z.literal('withdrawReview'), id: proofStepId, authorId: groupMemberId }).strict(),
  reviewAction
    .extend({
      action: z.literal('annotate'),
      intent: z.enum(['question', 'derivation', 'suggestion']),
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
      quote: z.string().min(1).max(8000),
    })
    .strict(),
  reviewAction.extend({ action: z.literal('respondAnnotation'), annotationId }).strict(),
  reviewAction
    .extend({ action: z.literal('recheckAnnotation'), annotationId, decision: z.enum(['resolved', 'upheld']) })
    .strict(),
  z
    .object({
      action: z.literal('withdrawAnnotationCheck'),
      id: proofStepId,
      annotationId,
      checkId: z.string().regex(/^v[a-f0-9]{16}$/u),
    })
    .strict(),
  z
    .object({
      action: z.literal('withdrawAnnotationResponse'),
      id: proofStepId,
      annotationId,
      responseId: z.string().regex(/^a[a-f0-9]{16}$/u),
    })
    .strict(),
  z.object({ action: z.literal('withdrawAnnotation'), id: proofStepId, annotationId }).strict(),
  z.object({ action: z.literal('withdraw'), id: proofStepId }).strict(),
]);
type StoredProofStep = Omit<
  ProofStep,
  | 'mine'
  | 'helpful'
  | 'endorsed'
  | 'canWithdraw'
  | 'reviews'
  | 'canReview'
  | 'supersededBy'
  | 'check'
  | 'annotations'
  | 'lemmaOrigin'
> & {
  supporters: string[];
  annotations?: Omit<ProofAnnotation, 'canWithdraw' | 'mine'>[];
  check?: Omit<ProofCheck, 'claimed' | 'canClaim' | 'canClose'>;
  reviews?: Omit<ProofReview, 'mine' | 'canWithdraw'>[];
};
function proofAuthor(step: Pick<ProofStep, 'author' | 'joint'>, viewer: string | undefined) {
  return !!viewer && (step.author.id === viewer || step.joint?.coauthor.id === viewer);
}
function canClaimCheck(step: Pick<StoredProofStep, 'author' | 'joint' | 'check'>, viewer: string) {
  return !proofAuthor(step, viewer) && step.check?.author.id !== viewer;
}
const reviewable = (step: StoredProofStep) => !!step.body && step.kind !== 'gap' && step.kind !== 'reference';
function currentProofSteps(records: StoredProofStep[]) {
  const current = new Map<string, string>();
  for (const step of records) {
    if (step.body) current.set(step.originalId ?? step.id, step.id);
  }
  return current;
}
function proofPremises(records: StoredProofStep[], ids: string[], previous?: StoredProofStep) {
  if (!ids.length) return;
  if (new Set(ids).size !== ids.length) fail(400, '请勿重复选择同一步推导。');
  const current = currentProofSteps(records);
  const blocked = new Set<string>();
  const origin = previous?.originalId ?? previous?.id;
  const available = new Map<string, StoredProofStep>();
  for (const step of records) {
    if (origin && ((step.originalId ?? step.id) === origin || step.dependsOn?.some(id => blocked.has(id)))) {
      blocked.add(step.id);
    }
    if (reviewable(step) && current.get(step.originalId ?? step.id) === step.id) available.set(step.id, step);
  }
  for (const id of ids) {
    if (blocked.has(id)) fail(400, '修订不能直接或间接依赖自身。');
    if (!available.has(id)) fail(409, '请从本题仍有效的最新推导中选择前提。');
  }
  return ids;
}
const proofPath = (id: string) => {
  if (!/^[a-z0-9][a-z0-9-]{0,95}$/u.test(id)) fail(404, '未找到研究问题。');
  return ['community', 'public-proofs', `problem-${id}.json`];
};
const reportPicks = z
  .array(
    z
      .object({ rootId: proofStepId, sectionId: proofStepId })
      .strict()
      .transform(({ rootId, sectionId }) => ({ rootId, sectionId })),
  )
  .min(1)
  .max(12);
const reportText = z.string().trim().min(1).max(2000);
const reportTarget = z.object({
  reportId: z.string().regex(/^r[a-f0-9]{16}$/u),
  editionId: z.string().regex(/^v[a-f0-9]{16}$/u),
});
const reportReviewTarget = reportTarget.extend({ feedbackId: z.string().regex(/^f[a-f0-9]{16}$/u) });
const reportAction = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('publishReport'),
      title: z.string().trim().min(1).max(120),
      body: reportText,
      picks: reportPicks,
    })
    .strict(),
  reportTarget
    .extend({ action: z.literal('reviewReport'), kind: z.enum(['objection', 'suggestion']), body: reportText })
    .strict(),
  reportTarget.extend({ action: z.literal('proposeReport'), body: reportText, picks: reportPicks }).strict(),
  reportReviewTarget.extend({ action: z.literal('decideReport'), decision: z.enum(['accepted', 'declined']) }).strict(),
  reportReviewTarget.extend({ action: z.literal('withdrawReportFeedback') }).strict(),
]);

function validateReportSelection(records: StoredProofStep[], picks: ReportSelection[]) {
  const roots = new Map<string, string>();
  const available = new Set<string>();
  for (const step of records) {
    const origin = step.originalId ?? step.parentId;
    const root = origin ? roots.get(origin) : step.kind === 'approach' ? step.id : undefined;
    if (!root) continue;
    roots.set(step.id, root);
    if (step.body && ['lemma', 'step', 'counterexample'].includes(step.kind)) available.add(step.id);
  }
  for (const { rootId, sectionId } of picks) {
    if (roots.get(sectionId) !== rootId || !available.delete(sectionId)) fail(409, '篇目重复、已撤回或不属于本路线。');
  }
}

const archiveBulletin = z
  .object({ action: z.literal('archiveBulletin'), source: z.string().regex(/^[a-f0-9]{16}$/u) })
  .strict();
const bulletinPath = (problem: string, root: string) => {
  proofPath(problem);
  if (!proofStepId.safeParse(root).success) fail(404, '未找到研究路线。');
  return ['community', 'public-bulletins', `problem-${problem}`, root];
};
function visibleBulletin(archived: ProofStep[], current: ProofStep[]) {
  const live = new Map(current.map(step => [step.id, step]));
  return archived.every(step => {
    const now = live.get(step.id);
    if (!now || (step.body && !now.body)) return false;
    for (const check of step.premiseChecks ?? []) {
      const visible = now.premiseChecks?.find(item => item.id === check.id);
      if (!visible || check.replies?.some(reply => !visible.replies?.some(item => item.id === reply.id))) return false;
    }
    if (step.reviews?.some(review => !now.reviews?.some(item => item.author.id === review.author.id))) return false;
    if (
      step.annotations?.some(
        note =>
          !now.annotations?.some(
            item => item.id === note.id && (!note.response || item.response?.id === note.response.id),
          ),
      )
    )
      return false;
    if (step.adopts?.checks?.some(check => !now.adopts?.checks?.some(item => item.id === check.id))) return false;
    return true;
  });
}

const reportsPath = (id: string) => ['community', 'public-reports', `problem-${id}.json`];

const readingDirectory = (actor: CommunityActor) => ['community', 'people', actor.key, 'proof-reads'];
const readingPath = (actor: CommunityActor, id: string) => [...readingDirectory(actor), `problem-${id}.json`];

type ReadingInput = Extract<z.infer<typeof proofAction>, { action?: ProofReadingAction['action'] }>;

function updateProofReading(records: StoredProofStep[], reading: ProofReading, input: ReadingInput) {
  const roots = new Map<string, string>();
  const available = new Map<string, string[]>();
  for (const step of records) {
    const origin = step.originalId ?? step.parentId;
    const root = (origin && roots.get(origin)) || step.id;
    roots.set(step.id, root);
    if (!step.body) continue;
    const stamps = available.get(root) ?? [];
    stamps.push(...proofStamps(step));
    available.set(root, stamps);
  }
  const added = new Set(input.action === 'followRoutes' ? input.ids : []);
  for (const root of added) {
    if (!available.has(root)) fail(409, '该路线已撤回或不存在。');
  }
  const seen = new Set(input.action === 'unfollowRoute' ? [] : input.seen);
  const next: ProofReading = {};
  for (const [root, stamps] of available) {
    if (input.action === 'unfollowRoute' && input.id === root) continue;
    const previous = reading[root];
    if (!previous && !added.has(root)) continue;
    const keep = new Set(previous);
    const merge = !previous || input.action === 'markRead';
    next[root] = stamps.filter(stamp => keep.has(stamp) || (merge && seen.has(stamp)));
  }
  return next;
}
function reviewedLemmas(board?: LemmaBoard) {
  const ready = new Set<number>();
  return (board?.lemmas ?? []).filter(lemma => {
    const review = lemma.versions.at(-1)?.reviews.at(-1);
    if (review?.verdict !== 'confirmed' || review.superseded || !lemma.dependsOn.every(number => ready.has(number)))
      return false;
    ready.add(lemma.number);
    return true;
  });
}
const paperMessage = z.string().trim().min(1).max(2000);
const paperThreadNumber = z.number().int().min(1).max(100);
const paperAction = z
  .object({
    action: z.literal('paper'),
    questionId,
    generation: z.number().int().nonnegative(),
    boardGeneration: z.number().int().nonnegative(),
    change: z.discriminatedUnion('kind', [
      z
        .object({
          kind: z.literal('edit'),
          section: z.number().int().min(-1).max(40),
          body: z.string().trim().max(6000),
        })
        .strict(),
      z.object({ kind: z.literal('sign'), contribution: z.string().trim().min(1).max(320) }).strict(),
      z.object({ kind: z.literal('unsign') }).strict(),
      z
        .object({
          kind: z.literal('ask'),
          target: z.enum(['proof', 'note', 'lemma']),
          section: z.number().int().min(-1).max(40),
          version: z.number().int().positive(),
          start: z.number().int().nonnegative(),
          end: z.number().int().positive(),
          quote: z.string().min(1).max(1000),
          body: paperMessage,
        })
        .strict(),
      z.object({ kind: z.literal('answer'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('followup'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('resolve'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('consult'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('support'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('dispute'), number: paperThreadNumber, body: paperMessage }).strict(),
      z.object({ kind: z.literal('withdraw'), number: paperThreadNumber, body: paperMessage }).strict(),
    ]),
  })
  .strict();
const lemmaNumber = z.number().int().min(1).max(40);
const gapProblemId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/u);
const crossPeerQuery = z
  .object({
    problemId: gapProblemId,
    stepId: proofStepId,
    expertise: z.string().trim().max(100),
    related: z.array(gapProblemId).max(500),
    problems: z.array(gapProblemId).min(1).max(500),
  })
  .strict();
const gapPeerQuery = z
  .object({
    questionId,
    number: lemmaNumber,
    intent: z.enum(['collaborate', 'review']).optional(),
    focusStep: z.number().int().positive().optional(),
    expertise: z.string().trim().max(100),
    source: gapProblemId.optional(),
    related: z.array(gapProblemId).max(500),
    problems: z.array(gapProblemId).min(1).max(500),
  })
  .strict();
const externalReviewId = z.string().regex(/^R[a-f0-9]{24}$/u);
const lemmaAction = z
  .object({
    action: z.literal('lemma'),
    questionId,
    generation: z.number().int().nonnegative(),
    change: z.discriminatedUnion('kind', [
      z
        .object({
          kind: z.literal('add'),
          title: z.string().trim().min(1).max(120),
          statement: z.string().trim().min(1).max(2000),
          dependsOn: z.array(lemmaNumber).max(8),
          assignee: groupMemberId.optional(),
        })
        .strict(),
      z.object({ kind: z.literal('assign'), number: lemmaNumber, assignee: groupMemberId.nullable() }).strict(),
      z
        .object({
          kind: z.literal('assignCorrection'),
          number: lemmaNumber,
          reviewId: externalReviewId,
          editor: groupMemberId,
          step: z.number().int().positive(),
        })
        .strict(),
      z
        .object({
          kind: z.literal('draftCorrection'),
          number: lemmaNumber,
          reviewId: externalReviewId,
          body: researchText.shape.body,
        })
        .strict(),
      z.object({ kind: z.literal('applyCorrection'), number: lemmaNumber, reviewId: externalReviewId }).strict(),
      z
        .object({
          kind: z.literal('saveAssembly'),
          number: lemmaNumber,
          blocks: z
            .array(
              z
                .object({
                  route: lemmaNumber,
                  step: z.number().int().positive(),
                  body: researchText.shape.body,
                  clarifications: z.array(z.number().int().min(1).max(20)).max(20).optional(),
                })
                .strict(),
            )
            .min(1)
            .max(32),
        })
        .strict(),
      z
        .object({
          kind: z.literal('checkCitation'),
          number: lemmaNumber,
          route: lemmaNumber,
          step: z.number().int().positive(),
          challenge: z.number().int().min(1).max(20),
        })
        .strict(),
      z
        .object({
          kind: z.literal('objectCitation'),
          number: lemmaNumber,
          route: lemmaNumber,
          step: z.number().int().positive(),
          challenge: z.number().int().min(1).max(20),
          body: paperMessage,
        })
        .strict(),
      z.object({ kind: z.literal('submitAssembly'), number: lemmaNumber }).strict(),
      z
        .object({
          kind: z.literal('compareRoutes'),
          number: lemmaNumber,
          left: lemmaNumber,
          right: lemmaNumber,
          leftStep: z.number().int().positive(),
          rightStep: z.number().int().positive(),
          relation: z.enum(['shared', 'divergence', 'missing', 'bridge']),
          body: paperMessage,
        })
        .strict(),
      z
        .object({
          kind: z.literal('propose'),
          number: lemmaNumber,
          continuation: z
            .object({ route: lemmaNumber, summary: z.string().trim().min(1).max(300) })
            .strict()
            .optional(),
          title: z.string().trim().min(1).max(100),
          body: researchText.shape.body,
        })
        .strict(),
      z
        .object({
          kind: z.literal('challenge'),
          number: lemmaNumber,
          route: lemmaNumber,
          step: z.number().int().positive().optional(),
          sourceStep: z.number().int().positive().optional(),
          comparison: z.number().int().min(1).max(120).optional(),
          body: paperMessage,
        })
        .strict(),
      z
        .object({
          kind: z.literal('answerRoute'),
          number: lemmaNumber,
          route: lemmaNumber,
          challenge: lemmaNumber,
          body: paperMessage,
        })
        .strict(),
      z
        .object({
          kind: z.literal('followUpRoute'),
          number: lemmaNumber,
          route: lemmaNumber,
          challenge: lemmaNumber,
          body: paperMessage,
        })
        .strict(),
      z
        .object({ kind: z.literal('resolveRoute'), number: lemmaNumber, route: lemmaNumber, challenge: lemmaNumber })
        .strict(),
      z
        .object({
          kind: z.literal('submit'),
          number: lemmaNumber,
          body: researchText.shape.body,
          routes: z.array(lemmaNumber).min(1).max(8).optional(),
        })
        .strict(),
      z
        .object({
          kind: z.literal('review'),
          number: lemmaNumber,
          verdict: z.enum(['confirmed', 'changes']),
          body: z.string().trim().min(1).max(2000),
        })
        .strict(),
    ]),
  })
  .strict();
const manuscriptAction = z
  .object({
    action: z.literal('manuscript'),
    questionId,
    generation: z.number().int().nonnegative(),
    change: z.discriminatedUnion('kind', [
      z
        .object({
          kind: z.literal('edit'),
          body: researchText.shape.body,
          sources: z
            .array(
              z.object({ number: z.number().int().min(1).max(40), version: z.number().int().min(1).max(20) }).strict(),
            )
            .max(40)
            .optional(),
        })
        .strict(),
      z.object({ kind: z.literal('sign'), contribution: z.string().trim().min(1).max(320) }).strict(),
      z.object({ kind: z.literal('unsign') }).strict(),
      z.object({ kind: z.literal('publish') }).strict(),
    ]),
  })
  .strict();
const externalRequest = z
  .object({
    action: z.literal('requestExternal'),
    recheckOf: externalReviewId.optional(),
    questionId,
    number: lemmaNumber,
    version: z.number().int().min(1).max(20),
    handle,
    recipientId: groupMemberId.optional(),
    focusStep: z.number().int().positive().optional(),
    prompt: z.string().trim().min(1).max(800),
  })
  .strict();
const externalResponse = z.discriminatedUnion('action', [
  z.object({ action: z.literal('decline') }).strict(),
  z
    .object({
      action: z.literal('review'),
      verdict: z.enum(['support', 'dispute']),
      body: z.string().trim().min(1).max(3000),
    })
    .strict(),
]);
type StoredReview = ExternalReview & { questionId: string };
const groupAction = z.discriminatedUnion('action', [
  externalRequest,
  z.object({ action: z.literal('withdrawExternal'), reviewId: externalReviewId }).strict(),
  paperAction,
  lemmaAction,
  manuscriptAction,
  researchText.extend({ action: z.literal('question'), title: z.string().trim().min(1).max(160) }).strict(),
  researchText
    .extend({
      action: z.literal('note'),
      questionId,
      kind: z.enum(['approach', 'lemma', 'gap', 'counterexample', 'reference']),
    })
    .strict(),
  z
    .object({
      action: z.literal('invite'),
      handle,
      gap: z
        .object({
          recipientId: groupMemberId.optional(),
          questionId,
          number: lemmaNumber,
          generation: z.number().int().nonnegative(),
          paperGeneration: z.number().int().nonnegative(),
          expertise: z.string().trim().min(1).max(100),
          progress: z.string().trim().min(1).max(800),
          obstacle: z.string().trim().min(1).max(800),
        })
        .strict()
        .optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('respond'),
      accept: z.boolean(),
      invitationId: z
        .string()
        .regex(/^n[a-f0-9]{24}$/u)
        .optional(),
    })
    .strict(),
  z.object({ action: z.literal('withdrawGap'), invitationId: z.string().regex(/^n[a-f0-9]{24}$/u) }).strict(),
  z.object({ action: z.literal('proposeTerms'), terms: z.string().trim().min(1).max(1200) }).strict(),
  z.object({ action: z.literal('acceptTerms'), terms: z.string().trim().min(1).max(1200) }).strict(),
  z.object({ action: z.literal('leave') }).strict(),
  z.object({ action: z.literal('remove'), member: groupMemberId }).strict(),
  z.object({ action: z.literal('sharing'), enabled: z.boolean() }).strict(),
  z.object({ action: z.literal('sheet'), title: label.min(1), problems: hostedInput.shape.problems }).strict(),
  z.object({ action: z.literal('deleteSheet'), sheetId }).strict(),
  hostedInput
    .pick({ title: true, startsAt: true, minutes: true, acknowledged: true })
    .extend({
      action: z.literal('match'),
      sheetId,
      A: z.array(groupMemberId).min(1).max(25),
      B: z.array(groupMemberId).min(1).max(25),
    })
    .strict(),
]);
type StoredGroup = {
  externalReviews?: StoredReview[];
  offer?: GroupSummary['offer'];
  research?: true;
  id: string;
  name: string;
  owner: string;
  members: { key: string; sharing: boolean }[];
  invitations: { key: string; id: string; createdAt: string; gap?: GroupSummary['gapInvitation'] }[];
  sheets: { id: string; title: string; problems: { id: string; digest: string }[] }[];
};
function groupParticipants(group: StoredGroup) {
  return new Set([...group.members, ...group.invitations].map(person => ratingPlayerId(person.key)));
}
function reviewExclusions(group: StoredGroup, questionId: string, lemma: TeamLemma) {
  const involved = groupParticipants(group);
  for (const version of lemma.versions) for (const writer of proofAuthors(lemma, version)) involved.add(writer.id);
  const invited = new Set<string>();
  for (const review of group.externalReviews ?? []) {
    if (
      !review.closed &&
      review.questionId === questionId &&
      review.number === lemma.number &&
      review.version === lemma.versions.length
    )
      invited.add(review.reviewer.id);
  }
  return { involved, invited };
}
function peerFocus(
  question: ResearchQuestion,
  lemma: TeamLemma,
  expertise: string,
  intent: 'review' | 'collaborate',
  focusStep?: number,
) {
  const proof = lemma.versions.at(-1);
  if (focusStep && intent === 'review') {
    const passage = proof && routeSteps(proof.body)[focusStep - 1];
    if (!passage) return fail(400, '请核对正式证明中的复核段落。');
    const methods = methodMentions((expertise || passage).normalize('NFKC')).map(item => item.id);
    if (methods.length) return { intent, target: new Set(methods), unresolved: new Set<(typeof methods)[number]>() };
  }
  const feedback = proof?.reviews.at(-1);
  const issues: string[] = [];
  if (feedback?.verdict === 'changes' && !feedback.superseded) issues.push(feedback.body);
  for (const thread of question.paper?.threads ?? []) {
    if (
      thread.target !== 'lemma' ||
      thread.section !== lemma.number ||
      paperTurn(thread, lemma.versions.length) === 'closed'
    )
      continue;
    issues.push(thread.body);
    const reply = thread.replies.at(-1);
    if (reply?.version === lemma.versions.length && (reply.kind === 'followup' || reply.kind === 'dispute'))
      issues.push(reply.body);
  }
  const methods = (parts: string[]) => new Set(methodMentions(parts.join('\n').normalize('NFKC')).map(item => item.id));
  const unresolved = methods(expertise ? [] : issues);
  const target = expertise ? methods([expertise]) : methods([lemma.title, lemma.statement, proof?.body ?? '']);
  return { intent, target, unresolved };
}
type RankedEvidence = { evidence: GapPeerEvidence; priority: number; weight: number; date: string };
function compareEvidence(left: RankedEvidence, right: RankedEvidence) {
  return right.priority - left.priority || right.weight - left.weight || right.date.localeCompare(left.date);
}
type GroupTeams = { groupId: string; A: string[]; B: string[] };
const hostedChange = z.discriminatedUnion('action', [
  hostedInput
    .pick({ title: true, startsAt: true, minutes: true })
    .extend({ action: z.literal('edit'), revision })
    .strict(),
  z.object({ action: z.literal('cancel'), revision, confirmed: z.literal(true) }).strict(),
  z.object({ action: z.literal('register'), revision, registered: z.boolean() }).strict(),
]);
const hostedStart = (startsAt: string, now: number) => {
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start) || start <= now || start > now + 30 * 86400000) fail(400, '请在未来 30 天内开赛。');
  return start;
};
type Contest = Pick<ContestSummary, 'id' | 'title' | 'startsAt' | 'endsAt'> & {
  owner: string;
  teams?: GroupTeams;
  hosted?: {
    visibility: 'public' | 'private';
    invitees: string[];
    revision?: number;
    updatedAt?: string;
    cancelled?: boolean;
    registrations?: { owner: string; revision: number }[];
  };
  ratingVersion?: 1;
  problems: { id: string; digest: string }[];
};
const contestPath = ['community', 'contests'];
type VirtualRun = Pick<Contest, 'startsAt' | 'endsAt'>;
const virtualPath = (key: string, id: string) => ['community', 'people', key, 'virtual-contests', `${id}.json`];
const startVirtualInput = z.object({ confirmed: z.literal(true) }).strict();
const contestSummary = (
  { id, title, startsAt, endsAt, problems, ratingVersion }: Contest,
  now: number,
): ContestSummary => ({
  id,
  title,
  rated: ratingVersion === 1,
  startsAt,
  endsAt,
  problemCount: problems.length,
  phase: now < Date.parse(startsAt) ? 'upcoming' : now < Date.parse(endsAt) ? 'live' : 'ended',
});
const draftInput = z
  .object({
    id: practiceId.optional(),
    revision: revision.optional(),
    title: z.string().trim().max(120),
    description: z.string().trim().max(4000),
    topic: label,
    difficulty: practiceDifficulty,
    hint: z.string().trim().max(1000),
    source: z.string().trim().max(300),
    environment: z.enum(['standard', 'mathlib']),
    prelude: z.string().trim().max(communityLimits.statementBytes),
    statement: z.string().trim().max(communityLimits.statementBytes),
    proof: z.string().max(communityLimits.sourceBytes),
  })
  .strict();
type Contribution = Omit<PracticeDraft, 'check'> & {
  owner: string;
  checkId?: string;
  publishedAt?: string;
  featured?: boolean;
};
const contributionPath = (id: string) => ['community', 'contributions', `${id}.json`];
const reportPath = (id: string) => ['community', 'reports', id];
const attemptSummary = ({
  id,
  taskId,
  submittedAt,
  status,
  reason,
  practice,
}: CommunitySubmission): PracticeAttempt => ({
  id,
  taskId,
  submittedAt,
  status,
  reason,
  line: practice?.line,
  interrupted: practice?.interrupted,
});
const problemText = (value: string) => ({ zh: value, en: value });
const practiceProblem = (record: Contribution): PracticeProblem => ({
  id: record.id,
  title: problemText(record.title),
  description: problemText(record.description),
  topic: problemText(record.topic),
  hint: problemText(record.hint),
  difficulty: record.difficulty,
  environment: record.environment,
  statement: record.statement,
  prelude: record.prelude,
});

const algebra = { zh: '代数', en: 'Algebra' };
const numberTheory = { zh: '数论', en: 'Number theory' };
const combinatorics = { zh: '组合数学', en: 'Combinatorics' };
const pascalPrelude = `def choose : Nat → Nat → Nat
  | _, 0 => 1
  | 0, _ + 1 => 0
  | n + 1, k + 1 => choose n k + choose n (k + 1)`;
const lessons: PracticeProblem[] = [
  {
    id: 'P001',
    difficulty: 800,
    title: { zh: '从合取推出左项', en: 'Left projection' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: { zh: '已知命题 P 和 Q 同时成立。证明 P 成立。', en: 'Assume that both P and Q hold. Prove P.' },
    statement: '∀ P Q : Prop, P ∧ Q → P',
    hint: {
      zh: '用 intro P Q pair 引入假设。pair.left 和 pair.right 分别是什么？',
      en: 'Start with intro P Q pair. What are the types of pair.left and pair.right?',
    },
  },
  {
    id: 'P002',
    difficulty: 800,
    title: { zh: '交换合取的两项', en: 'Swapping a conjunction' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: '已知 P 和 Q 同时成立。按相反顺序构造 Q 与 P 的合取。',
      en: 'Given P and Q together, construct a conjunction with Q first and P second.',
    },
    statement: '∀ P Q : Prop, P ∧ Q → Q ∧ P',
    hint: {
      zh: '引入 P、Q 和合取假设后，用 constructor 把目标分成两项。',
      en: 'Introduce P, Q and the hypothesis, then use constructor to split the goal.',
    },
  },
  {
    id: 'P003',
    difficulty: 1000,
    title: { zh: '串联两个蕴含', en: 'Chaining implications' },
    topic: { zh: '函数应用', en: 'Function application' },
    description: {
      zh: '若 P 可以推出 Q，且 Q 可以推出 R，证明 P 可以推出 R。',
      en: 'If P implies Q and Q implies R, prove that P implies R.',
    },
    statement: '∀ P Q R : Prop, (P → Q) → (Q → R) → P → R',
    hint: {
      zh: '把两个蕴含看成函数。先构造一个 Q 的证明，再用它构造 R 的证明。',
      en: 'Treat each implication as a function. Build a proof of Q, then use it to prove R.',
    },
  },
  {
    id: 'P004',
    difficulty: 800,
    title: { zh: '等式换向', en: 'Reversing an equality' },
    topic: { zh: '等式', en: 'Equality' },
    description: {
      zh: '两个自然数相等。交换等号两边，证明等式依然成立。',
      en: 'Given an equality of natural numbers, prove it in the opposite direction.',
    },
    statement: '∀ a b : Nat, a = b → b = a',
    hint: { zh: '等式证明 h 有一个方法 h.symm。', en: 'Inspect the type of h.symm for an equality h.' },
  },
  {
    id: 'P005',
    difficulty: 800,
    title: { zh: '构造合取', en: 'Building a conjunction' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: '分别给出 P 和 Q 的证明，把它们组合成一个证明。',
      en: 'Combine separate proofs of P and Q into one proof of their conjunction.',
    },
    statement: '∀ P Q : Prop, P → Q → P ∧ Q',
    hint: { zh: '用 ⟨左项, 右项⟩ 构造合取。', en: 'Use ⟨left, right⟩ to construct a conjunction.' },
  },
  {
    id: 'P006',
    difficulty: 800,
    title: { zh: '任选其一', en: 'One side is enough' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: { zh: '只知道 Q 成立，证明 P 或 Q 成立。', en: 'Knowing only Q, prove that P or Q holds.' },
    statement: '∀ P Q : Prop, Q → P ∨ Q',
    hint: { zh: 'Or.inl 和 Or.inr 分别接受哪一项的证明？', en: 'Which side does each of Or.inl and Or.inr expect?' },
  },
  {
    id: 'P007',
    difficulty: 800,
    title: { zh: '寻找后继', en: 'A successor witness' },
    topic: { zh: '自然数', en: 'Natural numbers' },
    description: {
      zh: '对每个自然数 n，找出一个等于 n + 1 的自然数。',
      en: 'For each natural number n, exhibit a natural number equal to n + 1.',
    },
    statement: '∀ n : Nat, ∃ m : Nat, m = n + 1',
    hint: { zh: '给出具体的 m 后，看看等式能否用 rfl 解决。', en: 'After choosing m, try rfl on the equality.' },
  },
  {
    id: 'P008',
    difficulty: 1000,
    title: { zh: '传递等式', en: 'An equality chain' },
    topic: { zh: '等式', en: 'Equality' },
    description: { zh: '已知 a 和 c 都等于 b，证明 a 等于 c。', en: 'Both a and c equal b. Prove that a equals c.' },
    statement: '∀ a b c : Nat, a = b → c = b → a = c',
    hint: {
      zh: '把两个等式改写到同一边，或先反转第二个等式。',
      en: 'Rewrite both sides, or reverse the second equality before using transitivity.',
    },
  },
  {
    id: 'P009',
    difficulty: 1000,
    title: { zh: '函数保持相等', en: 'Equal inputs, equal outputs' },
    topic: { zh: '函数应用', en: 'Function application' },
    description: {
      zh: '把相等的自然数输入同一个函数，证明输出相等。',
      en: 'Show that a function produces equal outputs for equal natural number inputs.',
    },
    statement: '∀ (f : Nat → Nat) (a b : Nat), a = b → f a = f b',
    hint: { zh: 'rw 可以改写函数参数。', en: 'Use rw to rewrite an argument under a function.' },
  },
  {
    id: 'P010',
    difficulty: 1000,
    title: { zh: '逆否命题', en: 'Contraposition' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: '若 P 蕴含 Q，而 Q 不成立，证明 P 也不成立。',
      en: 'Given that P implies Q and Q is false, prove that P is false.',
    },
    statement: '∀ P Q : Prop, (P → Q) → ¬ Q → ¬ P',
    hint: { zh: '把 ¬ P 看成 P → False。', en: 'Read ¬ P as P → False.' },
  },
  {
    id: 'P011',
    difficulty: 1000,
    title: { zh: '交换前两个加数', en: 'Exchanging two summands' },
    topic: { zh: '自然数', en: 'Natural numbers' },
    description: {
      zh: '三个自然数相加时，交换前两个加数不改变和。',
      en: 'Swap the first two terms in a right-associated sum of three natural numbers.',
    },
    statement: '∀ a b c : Nat, a + (b + c) = b + (a + c)',
    hint: {
      zh: '反向使用 Nat.add_assoc，把要交换的两项放到一起。',
      en: 'Use Nat.add_assoc backwards to group the first two terms.',
    },
  },
  {
    id: 'P012',
    difficulty: 1000,
    title: { zh: '两次作用还原输入', en: 'Undoing a function twice' },
    topic: { zh: '函数应用', en: 'Function application' },
    description: {
      zh: '函数 f 连用两次会还原输入。证明它在相等的输出上必有相等的输入。',
      en: 'Applying f twice restores every input. Show that equal outputs imply equal inputs.',
    },
    statement: '∀ f : Nat → Nat, (∀ x, f (f x) = x) → ∀ a b, f a = f b → a = b',
    hint: { zh: '对已知等式两边再作用一次 f，然后化简。', en: 'Apply f to both sides with congrArg and simplify.' },
  },
  {
    id: 'P013',
    difficulty: 1200,
    title: { zh: '分情况推出结论', en: 'A common conclusion' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: 'P 和 Q 各自都能推出 R，且至少一个成立。证明 R。',
      en: 'Each of P and Q implies R, and at least one holds. Prove R.',
    },
    statement: '∀ P Q R : Prop, (P → R) → (Q → R) → P ∨ Q → R',
    hint: {
      zh: '用 cases 拆开析取，两个分支各用一个蕴含。',
      en: 'Split the disjunction with cases. Use one implication per branch.',
    },
  },
  {
    id: 'P014',
    difficulty: 1200,
    title: { zh: '拼接后的长度', en: 'Length after appending' },
    topic: { zh: '列表', en: 'Lists' },
    description: {
      zh: '把两个自然数列表首尾拼接，证明结果的长度是原来两个长度之和。',
      en: 'Prove that appending two lists of natural numbers adds their lengths.',
    },
    statement: '∀ xs ys : List Nat, (xs ++ ys).length = xs.length + ys.length',
    hint: {
      zh: '对第一个列表归纳，非空时用 Nat.succ_add。',
      en: 'Induct on the first list and use Nat.succ_add in the cons case.',
    },
  },
  {
    id: 'P015',
    difficulty: 1200,
    title: { zh: '运送一个见证', en: 'Transporting a witness' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: '每个满足 P 的自然数都满足 Q。若有数满足 P，证明有数满足 Q。',
      en: 'Every natural number satisfying P also satisfies Q. Transport an existence proof from P to Q.',
    },
    statement: '∀ P Q : Nat → Prop, (∀ n, P n → Q n) → (∃ n, P n) → ∃ n, Q n',
    hint: {
      zh: '用 obtain ⟨n, hn⟩ := h 拆开存在量词，再复用同一个 n。',
      en: 'Unpack the existential with obtain ⟨n, hn⟩ := h and reuse n.',
    },
  },
  {
    id: 'P016',
    difficulty: 1200,
    title: { zh: '重复加二', en: 'Adding two repeatedly' },
    topic: { zh: '归纳', en: 'Induction' },
    description: {
      zh: '从零开始，每一步加二。证明走 n 步后的结果是 n + n。',
      en: 'Start at zero and add two at each step. Prove that n steps give n + n.',
    },
    prelude: 'def steps : Nat → Nat\n  | 0 => 0\n  | n + 1 => steps n + 2',
    statement: '∀ n : Nat, steps n = n + n',
    hint: {
      zh: '对 n 归纳，展开 steps 后改写归纳假设。',
      en: 'Induct on n, unfold steps and rewrite using the induction hypothesis.',
    },
  },
  {
    id: 'P017',
    difficulty: 1200,
    title: { zh: '映射与拼接', en: 'Mapping a concatenation' },
    topic: { zh: '列表', en: 'Lists' },
    description: {
      zh: '先拼接再逐项应用 f，与先分别应用 f 再拼接，得到相同列表。',
      en: 'Mapping f after concatenation gives the same list as concatenating the two mapped lists.',
    },
    statement: '∀ (f : Nat → Nat) (xs ys : List Nat), (xs ++ ys).map f = xs.map f ++ ys.map f',
    hint: {
      zh: '选择会使 ++ 归约的那个列表作为归纳变量。',
      en: 'Induct on the list whose constructors make ++ reduce.',
    },
  },
  {
    id: 'P018',
    difficulty: 1400,
    title: { zh: '反转两次', en: 'Reversing twice' },
    topic: { zh: '列表', en: 'Lists' },
    description: {
      zh: '用给出的翻转函数反转一个列表两次，证明得到原列表。',
      en: 'Prove that applying the given reversal function twice restores any list.',
    },
    prelude: 'def flipList : List Nat → List Nat\n  | [] => []\n  | x :: xs => flipList xs ++ [x]',
    statement: '∀ xs : List Nat, flipList (flipList xs) = xs',
    hint: {
      zh: '先归纳证明 flipList (xs ++ [x]) = x :: flipList xs。',
      en: 'First prove by induction that flipList (xs ++ [x]) = x :: flipList xs.',
    },
  },
  {
    id: 'P019',
    difficulty: 1400,
    title: { zh: '复合倍数', en: 'Composing multiples' },
    topic: { zh: '自然数', en: 'Natural numbers' },
    description: {
      zh: 'b 是 a 的倍数，c 是 b 的倍数。显式构造一个乘数说明 c 是 a 的倍数。',
      en: 'Given b as a multiple of a and c as a multiple of b, construct the multiplier from a to c.',
    },
    statement: '∀ a b c : Nat, (∃ k, b = a * k) → (∃ m, c = b * m) → ∃ t, c = a * t',
    hint: {
      zh: '拆出两个乘数，把它们的乘积作为见证。',
      en: 'Unpack both multipliers and use their product as the witness.',
    },
  },
  {
    id: 'P020',
    difficulty: 1400,
    title: { zh: '交与并的分配律', en: 'Intersection distributes over union' },
    topic: { zh: '命题逻辑', en: 'Logic' },
    description: {
      zh: '用谓词表示集合。逐点证明 A 与 B、C 的并集相交，等价于两个交集再取并集。',
      en: 'Represent sets by predicates. Prove the distributive law for intersection over union at each point.',
    },
    statement: '∀ (A B C : Nat → Prop) (x : Nat), A x ∧ (B x ∨ C x) ↔ (A x ∧ B x) ∨ (A x ∧ C x)',
    hint: {
      zh: '用 constructor 分成两个方向，每个方向各拆一次析取。',
      en: 'Split the equivalence with constructor, then handle a disjunction in each direction.',
    },
  },
  {
    id: 'P021',
    difficulty: 1400,
    title: { zh: '带累加器的求和', en: 'An accumulator for sums' },
    topic: { zh: '归纳', en: 'Induction' },
    description: {
      zh: '证明带初始值的列表求和，等于初始值加上从零开始求得的和。',
      en: 'Show that summing with an initial value equals that value plus the sum starting at zero.',
    },
    prelude: 'def accumulate : List Nat → Nat → Nat\n  | [], acc => acc\n  | x :: xs, acc => accumulate xs (acc + x)',
    statement: '∀ (xs : List Nat) (acc : Nat), accumulate xs acc = acc + accumulate xs 0',
    hint: {
      zh: '归纳时让累加器保持任意，这样可以对不同的初值使用归纳假设。',
      en: 'Keep the accumulator general so you can use the induction hypothesis at different initial values.',
    },
  },
  {
    id: 'P022',
    difficulty: 1600,
    title: { zh: '相邻自然数的乘积', en: 'A product of neighbors' },
    topic: { zh: '自然数', en: 'Natural numbers' },
    description: {
      zh: '证明任意两个连续自然数的乘积是偶数，给出它一半的存在性证明。',
      en: 'Prove that the product of consecutive natural numbers is even by exhibiting its half.',
    },
    statement: '∀ n : Nat, ∃ k : Nat, n * (n + 1) = k + k',
    hint: {
      zh: '考虑从 n 到 n + 1 时乘积增加了多少。用分配律展开共同的因子。',
      en: 'How much does the product increase at each step? Expand around the common factor.',
    },
  },
  {
    id: 'P023',
    difficulty: 1600,
    title: { zh: '严格递增的下界', en: 'A lower bound on growth' },
    topic: { zh: '归纳', en: 'Induction' },
    description: {
      zh: '函数 f 每前进一步都严格增加。证明从任意起点 n 前进 k 步，函数值至少增加 k。',
      en: 'A function increases strictly at every step. Starting at any n, show that k steps increase its value by at least k.',
    },
    statement: '∀ f : Nat → Nat, (∀ n, f n < f (n + 1)) → ∀ n k, f n + k ≤ f (n + k)',
    hint: {
      zh: '对步数 k 归纳，把一步严格增长写成后继的非严格不等式。',
      en: 'Induct on the number of steps. Interpret strict growth as a weak bound on a successor.',
    },
  },
  {
    id: 'P024',
    difficulty: 1600,
    title: { zh: '三角数恒等式', en: 'The triangular number identity' },
    topic: { zh: '归纳', en: 'Induction' },
    description: {
      zh: '从 1 加到 n，把和翻倍。证明它等于 n 与其后继的乘积，包含 n = 0 的情形。',
      en: 'Double the sum from 1 to n. Show that it equals n times its successor, including the empty sum.',
    },
    prelude: 'def triangle : Nat → Nat\n  | 0 => 0\n  | n + 1 => triangle n + (n + 1)',
    statement: '∀ n : Nat, 2 * triangle n = n * (n + 1)',
    hint: {
      zh: '展开递推，用 Nat.mul_add 分配左边的 2，再在右边找出归纳假设中的乘积。',
      en: 'Expand the recurrence and distribute 2 using Nat.mul_add. Locate the previous product on the right.',
    },
  },
  {
    id: 'P025',
    difficulty: 1000,
    topic: algebra,
    title: { zh: '提取公因子', en: 'Factoring a common term' },
    description: {
      zh: '两个乘积中，公共因子分别在左边和右边。把它们的和写成一个乘积。',
      en: 'The common factor appears on opposite sides in two products. Write their sum as one product.',
    },
    statement: '∀ a b c : Nat, a * b + c * a = a * (b + c)',
    hint: {
      zh: '先用 Nat.mul_comm 调整第二项，再反向使用分配律。',
      en: 'Reorder the second product with Nat.mul_comm before factoring.',
    },
  },
  {
    id: 'P026',
    difficulty: 1000,
    topic: algebra,
    title: { zh: '消去共同偏移量', en: 'Cancelling an offset' },
    description: {
      zh: '等式两边加上了同一个常数，位置不同。证明原来的两个数相等。',
      en: 'The same offset was added on different sides of two numbers. Recover their equality.',
    },
    statement: '∀ x y c : Nat, c + x = y + c → x = y',
    hint: {
      zh: '把偏移量都移到左侧，再用 Nat.add_left_cancel。',
      en: 'Put both offsets on the left, then use Nat.add_left_cancel.',
    },
  },
  {
    id: 'P027',
    difficulty: 1200,
    topic: algebra,
    title: { zh: '相同的正比例缩放', en: 'Equal positive scalings' },
    description: {
      zh: '两组数的和乘上同一个正整数后相等。证明这两组数的和相等。',
      en: 'Two sums agree after scaling each term by the same positive integer. Show the sums agree.',
    },
    statement: '∀ a b c d k : Nat, 0 < k → k * a + k * b = k * c + k * d → a + b = c + d',
    hint: {
      zh: 'Nat.eq_of_mul_eq_mul_left 需要正性条件。先看它把目标变成什么。',
      en: 'Nat.eq_of_mul_eq_mul_left needs positivity. Inspect the resulting scaled equation.',
    },
  },
  {
    id: 'P028',
    difficulty: 1200,
    topic: algebra,
    title: { zh: '复合两次仿射变换', en: 'Composing affine maps' },
    description: {
      zh: '先计算 c·x+d，再对结果做变换 y ↦ a·y+b。求出复合变换的系数和常数项。',
      en: 'Apply y ↦ a·y+b to c·x+d. Identify the coefficient and the constant of the composition.',
    },
    statement: '∀ a b c d x : Nat, a * (c * x + d) + b = (a * c) * x + (a * d + b)',
    hint: {
      zh: '先展开外层乘法，再分别调整乘法和加法的括号。',
      en: 'Distribute the outer product, then reassociate multiplication and addition.',
    },
  },
  {
    id: 'P029',
    difficulty: 1400,
    topic: algebra,
    title: { zh: '完全平方公式', en: 'Square of a sum' },
    description: {
      zh: '展开两个自然数之和的平方，合并两个交叉项。',
      en: 'Expand the square of a sum of two natural numbers and collect the cross terms.',
    },
    statement: '∀ a b : Nat, (a + b) * (a + b) = a * a + 2 * (a * b) + b * b',
    hint: {
      zh: '分别用 Nat.add_mul 和 Nat.mul_add 展开。把 b * a 改写成 a * b。',
      en: 'Expand with Nat.add_mul and Nat.mul_add. Rewrite b * a as a * b.',
    },
  },
  {
    id: 'P030',
    difficulty: 1400,
    topic: algebra,
    title: { zh: '加性函数由一点决定', en: 'An additive map is determined at one' },
    description: {
      zh: '从自然数到自然数的函数保持加法。证明只需知道 f(1) 就能确定所有函数值。',
      en: 'A map on natural numbers preserves addition. Prove that its value at one determines every value.',
    },
    statement: '∀ f : Nat → Nat, (∀ a b, f (a + b) = f a + f b) → ∀ n, f n = n * f 1',
    hint: {
      zh: '先把加性条件用于 0 + 0，确定 f 0。再对 n 归纳。',
      en: 'Apply additivity to 0 + 0 to determine f 0. Then induct on n.',
    },
  },
  {
    id: 'P031',
    difficulty: 1600,
    topic: algebra,
    title: { zh: '分段计算连乘', en: 'Splitting a repeated product' },
    description: {
      zh: '从 1 开始反复乘以同一个数。证明可以把总步数拆成两段，分别计算后相乘。',
      en: 'Multiply by the same number repeatedly, starting from one. Split the steps into two blocks and multiply their results.',
    },
    prelude: 'def repeatMul (base : Nat) : Nat → Nat\n  | 0 => 1\n  | n + 1 => repeatMul base n * base',
    statement: '∀ base m n : Nat, repeatMul base (m + n) = repeatMul base m * repeatMul base n',
    hint: {
      zh: '对第二段的长度归纳，使 m + (n + 1) 与递推定义匹配。',
      en: 'Induct on the second length so m + (n + 1) matches the recurrence.',
    },
  },
  {
    id: 'P032',
    difficulty: 1600,
    topic: algebra,
    title: { zh: '奇数层铺正方形', en: 'Building squares in odd layers' },
    description: {
      zh: '第 n+1 层增加 2n+1 个格子。证明前 n 层共有 n² 个格子。',
      en: 'Layer n+1 contributes 2n+1 cells. Prove that the first n layers contain n² cells.',
    },
    prelude: 'def layers : Nat → Nat\n  | 0 => 0\n  | n + 1 => layers n + (2 * n + 1)',
    statement: '∀ n : Nat, layers n = n * n',
    hint: {
      zh: '在归纳步把 (n+1)·(n+1) 按两个因子依次展开，找出 n·n。',
      en: 'Expand both successor factors of (n+1)·(n+1) to recover n·n in the induction step.',
    },
  },
  {
    id: 'P033',
    difficulty: 1800,
    topic: algebra,
    title: { zh: '等比和的错位相消', en: 'Telescoping a geometric sum' },
    description: {
      zh: '令 S 为从 1 到 q 的 n−1 次幂之和，空和为零。证明 q·S+1=S+qⁿ，包含 q 为 0 或 1 的情况。',
      en: 'Let S be the sum of the first n powers of q, starting at exponent zero. Show q·S+1=S+qⁿ, even for q=0 or q=1.',
    },
    prelude: 'def geometric (q : Nat) : Nat → Nat\n  | 0 => 0\n  | n + 1 => geometric q n + q ^ n',
    statement: '∀ q n : Nat, q * geometric q n + 1 = geometric q n + q ^ n',
    hint: {
      zh: '展开新加的一项，用 Nat.pow_succ 匹配 q 的下一次幂。无需除以 q−1。',
      en: 'Expand the last summand and match the next power using Nat.pow_succ. No division by q−1 is needed.',
    },
  },
  {
    id: 'P034',
    difficulty: 1800,
    topic: algebra,
    title: { zh: '平方和的下界', en: 'Bounding twice a product' },
    description: {
      zh: '证明两个自然数的平方和不小于它们乘积的两倍，不使用整数减法。',
      en: 'Prove that the sum of two squares is at least twice the product, without integer subtraction.',
    },
    statement: '∀ a b : Nat, 2 * (a * b) ≤ a * a + b * b',
    hint: {
      zh: '先证明较小的数为 x、较大的数为 x+d 时的不等式。多出的项是 d·d。',
      en: 'First treat the ordered pair x, x+d. The extra term on the right is d·d.',
    },
  },
  {
    id: 'P035',
    difficulty: 2000,
    topic: algebra,
    title: { zh: '反复翻倍再平移', en: 'Repeated doubling and shifting' },
    description: {
      zh: '从 x 开始，每步翻倍再加 c。证明执行 n 步后，再加一次 c，得到 2ⁿ·(x+c)。',
      en: 'Start at x, doubling and adding c at each step. Prove that adding c once more after n steps gives 2ⁿ·(x+c).',
    },
    prelude: 'def transform (c : Nat) : Nat → Nat → Nat\n  | 0, x => x\n  | n + 1, x => transform c n (2 * x + c)',
    statement: '∀ c n x : Nat, transform c n x + c = 2 ^ n * (x + c)',
    hint: {
      zh: '对步数归纳时保留任意起点。把新起点再加 c 后提取因子 2。',
      en: 'Keep the starting point general when inducting on the step count. Factor out two after shifting the new start.',
    },
  },
  {
    id: 'P036',
    difficulty: 2000,
    topic: algebra,
    title: { zh: '斐波那契加法公式', en: 'Fibonacci addition formula' },
    description: {
      zh: '将第 m+n+1 项用 m、n 附近的四个斐波那契数表示。',
      en: 'Express the Fibonacci term at m+n+1 in terms of four values near m and n.',
    },
    prelude: 'def fib : Nat → Nat\n  | 0 => 0\n  | 1 => 1\n  | n + 2 => fib n + fib (n + 1)',
    statement: '∀ m n : Nat, fib (m + n + 1) = fib m * fib n + fib (m + 1) * fib (n + 1)',
    hint: {
      zh: '对 n 归纳，并同时维护等式在 n 和 n+1 两处成立。下一项是前两项之和。',
      en: 'Induct on n with a pair of identities, at n and n+1. Add the two equalities to advance.',
    },
  },
  {
    id: 'P037',
    difficulty: 1000,
    topic: numberTheory,
    title: { zh: '公因数整除和', en: 'A common divisor divides the sum' },
    description: {
      zh: '一个自然数同时整除两个数。证明它也整除这两个数的和。',
      en: 'A natural number divides each of two numbers. Show that it divides their sum.',
    },
    statement: '∀ d a b : Nat, d ∣ a → d ∣ b → d ∣ a + b',
    hint: {
      zh: '可以使用 Nat.dvd_add，也可以把两个商相加构造新商。',
      en: 'Use Nat.dvd_add, or add the two quotients to construct a witness.',
    },
  },
  {
    id: 'P038',
    difficulty: 1000,
    topic: numberTheory,
    title: { zh: '三个余数', en: 'Three possible remainders' },
    description: {
      zh: '一个自然数除以 3，余数只能是 0、1 或 2。',
      en: 'Show that the remainder on division by three must be zero, one or two.',
    },
    statement: '∀ n : Nat, n % 3 = 0 ∨ n % 3 = 1 ∨ n % 3 = 2',
    hint: {
      zh: '用 Nat.mod_lt 限制余数，再用 omega 处理整数范围。',
      en: 'Bound the remainder with Nat.mod_lt, then use omega for the small range.',
    },
  },
  {
    id: 'P039',
    difficulty: 1200,
    topic: numberTheory,
    title: { zh: '还原被除数', en: 'Reconstructing the dividend' },
    description: {
      zh: '把 n 写成商乘除数再加余数，乘积中的商放在左边。Lean 中除数为零时等式也成立。',
      en: 'Recover n as quotient times divisor plus remainder, in that order. The identity also holds for zero divisor in Lean.',
    },
    statement: '∀ n d : Nat, n / d * d + n % d = n',
    hint: {
      zh: '查看 Nat.mod_add_div 中两个加数和乘数的顺序。',
      en: 'Compare the order of the summands and factors with Nat.mod_add_div.',
    },
  },
  {
    id: 'P040',
    difficulty: 1200,
    topic: numberTheory,
    title: { zh: '公因数与线性组合', en: 'Divisors of a linear combination' },
    description: {
      zh: '若 d 是 a 和 b 的公因数，证明任意非负整数系数的线性组合也是 d 的倍数。',
      en: 'If d divides a and b, prove it divides every linear combination of them with natural coefficients.',
    },
    statement: '∀ d a b x y : Nat, d ∣ a → d ∣ b → d ∣ x * a + y * b',
    hint: {
      zh: '分别把整除关系提升到两个乘积上，再合并。',
      en: 'Lift each divisibility fact to a product before adding them.',
    },
  },
  {
    id: 'P041',
    difficulty: 1400,
    topic: numberTheory,
    title: { zh: '奇数相乘', en: 'Multiplying odd numbers' },
    description: {
      zh: '给定两个奇数的显式表示，为它们的乘积构造一个奇数表示。',
      en: 'Given explicit forms for two odd numbers, exhibit the odd form of their product.',
    },
    statement: '∀ a b : Nat, ∃ k : Nat, (2 * a + 1) * (2 * b + 1) = 2 * k + 1',
    hint: {
      zh: '只展开第一个括号，保留第二个因子作为整体。',
      en: 'Distribute just the first parenthesis, keeping the second factor intact.',
    },
  },
  {
    id: 'P042',
    difficulty: 1400,
    topic: numberTheory,
    title: { zh: '最大公因数的对称性', en: 'Symmetry of the greatest common divisor' },
    description: {
      zh: '证明交换两个自然数不会改变最大公因数。尝试只用整除关系说明两个方向。',
      en: 'Show that swapping two numbers preserves their greatest common divisor. Try proving divisibility in both directions.',
    },
    statement: '∀ a b : Nat, Nat.gcd a b = Nat.gcd b a',
    hint: {
      zh: '结合 Nat.dvd_antisymm、Nat.dvd_gcd 和最大公因数的两个整除性质。',
      en: 'Combine Nat.dvd_antisymm and Nat.dvd_gcd with the two divisibility properties of gcd.',
    },
  },
  {
    id: 'P043',
    difficulty: 1600,
    topic: numberTheory,
    title: { zh: '平方模三', en: 'Squares modulo three' },
    description: {
      zh: '证明一个自然数的平方除以 3 不可能余 2。',
      en: 'Show that a perfect square cannot leave remainder two on division by three.',
    },
    statement: '∀ n : Nat, (n * n) % 3 = 0 ∨ (n * n) % 3 = 1',
    hint: {
      zh: '用 Nat.mul_mod 将问题化为 n 的余数，再按余数分类。',
      en: 'Use Nat.mul_mod to reduce to cases on the remainder of n.',
    },
  },
  {
    id: 'P044',
    difficulty: 1600,
    topic: numberTheory,
    title: { zh: '四的幂减一', en: 'One less than a power of four' },
    description: {
      zh: '证明 4 的任意自然数次幂减 1 都是 3 的倍数。',
      en: 'Show that subtracting one from any natural power of four gives a multiple of three.',
    },
    statement: '∀ n : Nat, 3 ∣ 4 ^ n - 1',
    hint: {
      zh: '先归纳证明 4ⁿ 除以 3 余 1，再把整除改写成余数为零。',
      en: 'First show by induction that 4ⁿ has remainder one modulo three. Then express divisibility via a zero remainder.',
    },
  },
  {
    id: 'P045',
    difficulty: 1800,
    topic: numberTheory,
    title: { zh: '奇数的平方模八', en: 'Odd squares modulo eight' },
    description: {
      zh: '证明任意奇数的平方除以 8 都余 1。',
      en: 'Show that squaring any odd natural number gives remainder one modulo eight.',
    },
    statement: '∀ n : Nat, n % 2 = 1 → (n * n) % 8 = 1',
    hint: {
      zh: '奇数模 8 只可能有四种余数。先给出这四种可能，再计算平方。',
      en: 'There are only four possible residues of an odd number modulo eight. Find them before squaring.',
    },
  },
  {
    id: 'P046',
    difficulty: 1800,
    topic: numberTheory,
    title: { zh: '相邻立方数与六', en: 'Cubes and divisibility by six' },
    description: {
      zh: '证明任意自然数的立方与它本身之差是 6 的倍数。',
      en: 'Prove that the difference between a natural number cubed and the number itself is divisible by six.',
    },
    statement: '∀ n : Nat, 6 ∣ n ^ 3 - n',
    hint: {
      zh: '先证明 n³ 和 n 模 6 同余。注意自然数减法在结果为负时截断为零。',
      en: 'First prove n³ and n agree modulo six. Remember that natural subtraction truncates at zero.',
    },
  },
  {
    id: 'P047',
    difficulty: 2000,
    topic: numberTheory,
    title: { zh: '阶乘加一的因数', en: 'Divisors of a factorial plus one' },
    description: {
      zh: '证明从 2 到 n 的所有自然数都不能整除 n!+1。',
      en: 'Show that no natural number from two through n divides n!+1.',
    },
    prelude: 'def factorial : Nat → Nat\n  | 0 => 1\n  | n + 1 => (n + 1) * factorial n',
    statement: '∀ n d : Nat, 2 ≤ d → d ≤ n → ¬ d ∣ factorial n + 1',
    hint: {
      zh: '先对 n 归纳证明 d 整除 n!。若它也整除 n!+1，就必须整除 1。',
      en: 'First induct on n to show d divides n!. If it divides n!+1 too, it must divide one.',
    },
  },
  {
    id: 'P048',
    difficulty: 2000,
    topic: numberTheory,
    title: { zh: '两条互素的数列', en: 'Coprime linear sequences' },
    description: {
      zh: '证明无论 n 取何值，2n+1 与 3n+2 的最大公因数都是 1。',
      en: 'Prove that 2n+1 and 3n+2 have greatest common divisor one for every natural number n.',
    },
    statement: '∀ n : Nat, Nat.gcd (2 * n + 1) (3 * n + 2) = 1',
    hint: {
      zh: '比较第一项的三倍与第二项的两倍。它们相差多少？',
      en: 'Compare three times the first term with twice the second. How far apart are they?',
    },
  },
  {
    id: 'P049',
    difficulty: 1000,
    topic: combinatorics,
    title: { zh: '两种标签', en: 'Two labels per entry' },
    description: {
      zh: '给列表中每个位置分别加上真、假两种标签，拼接两份结果。证明总长度翻倍。',
      en: 'Label each list entry once with true and once with false. Prove the combined list has twice the length.',
    },
    statement: '∀ xs : List Nat, (xs.map (fun x => (x, true)) ++ xs.map (fun x => (x, false))).length = 2 * xs.length',
    hint: {
      zh: '映射不改变长度。用 simp 化简长度，再处理系数 2。',
      en: 'Mapping preserves length. Simplify the lengths with simp, then handle the factor of two.',
    },
  },
  {
    id: 'P050',
    difficulty: 1000,
    topic: combinatorics,
    title: { zh: '二进制串的末位', en: 'The last bit' },
    description: {
      zh: '按末位是 0 还是 1，将长度为 n+1 的二进制串总数写成两个相等的部分。',
      en: 'Split the count of binary strings of length n+1 into two equal parts according to their last bit.',
    },
    statement: '∀ n : Nat, 2 ^ (n + 1) = 2 ^ n + 2 ^ n',
    hint: { zh: '用 Nat.pow_succ 拆出最后一个因子。', en: 'Separate the last factor with Nat.pow_succ.' },
  },
  {
    id: 'P051',
    difficulty: 1200,
    topic: combinatorics,
    title: { zh: '选出一个元素', en: 'Choosing one element' },
    description: {
      zh: '用杨辉三角的递推定义，证明从 n 个元素中选出一个共有 n 种方法。',
      en: 'Using the Pascal recurrence, prove there are n ways to choose one of n elements.',
    },
    prelude: pascalPrelude,
    statement: '∀ n : Nat, choose n 1 = n',
    hint: {
      zh: '对 n 归纳。每次添加一个元素时，新增的选择数是 choose n 0。',
      en: 'Induct on n. Adding an element contributes choose n 0 new choices.',
    },
  },
  {
    id: 'P052',
    difficulty: 1200,
    topic: combinatorics,
    title: { zh: '成对搭配', en: 'Counting pairs' },
    description: {
      zh: '对第一个列表中的每一项，依次配上第二个列表的所有项。证明搭配总数等于两个列表的长度之积，重复项按位置计数。',
      en: 'Pair each entry of the first list with every entry of the second. Count pairs by position, including repeats.',
    },
    statement: '∀ xs ys : List Nat, (xs.flatMap (fun x => ys.map (fun y => (x, y)))).length = xs.length * ys.length',
    hint: {
      zh: '对第一个列表归纳，拆出第一组搭配，比较 Nat.succ_mul。',
      en: 'Induct on the first list, split off the first group, and compare with Nat.succ_mul.',
    },
  },
  {
    id: 'P053',
    difficulty: 1400,
    topic: combinatorics,
    title: { zh: '越界的组合数', en: 'Beyond the Pascal triangle' },
    description: {
      zh: '证明从 n 个不同元素中选出超过 n 个元素的方法数为零。',
      en: 'Prove that there is no way to choose more than n elements from n distinct elements.',
    },
    prelude: pascalPrelude,
    statement: '∀ n k : Nat, n < k → choose n k = 0',
    hint: {
      zh: '对 n 归纳时不要固定 k。递推式会用到上一行的两个位置。',
      en: 'Keep k general when inducting on n. The recurrence needs two entries of the previous row.',
    },
  },
  {
    id: 'P054',
    difficulty: 1400,
    topic: combinatorics,
    title: { zh: '枚举所有子序列', en: 'Enumerating subsequences' },
    description: {
      zh: '对每个位置选择保留或跳过。证明递归枚举得到 2ⁿ 个子序列，值相同但位置不同的结果分别计数。',
      en: 'Keep or skip each position. Show that recursive enumeration produces 2ⁿ subsequences, counting choices at distinct positions separately.',
    },
    prelude:
      'def selections : List Nat → List (List Nat)\n  | [] => [[]]\n  | x :: xs => selections xs ++ (selections xs).map (fun ys => x :: ys)',
    statement: '∀ xs : List Nat, (selections xs).length = 2 ^ xs.length',
    hint: {
      zh: '对列表归纳。比较拼接前两组子序列的长度。',
      en: 'Induct on the list. Compare the lengths of the two groups before concatenation.',
    },
  },
  {
    id: 'P055',
    difficulty: 1600,
    topic: combinatorics,
    title: { zh: '握手次数', en: 'Counting handshakes' },
    description: {
      zh: 'n+1 个人两两握手一次。用组合数递推证明握手总数的两倍是 n(n+1)。',
      en: 'Each pair among n+1 people shakes hands once. Use the Pascal recurrence to show that twice the number of handshakes is n(n+1).',
    },
    prelude: pascalPrelude,
    statement: '∀ n : Nat, 2 * choose (n + 1) 2 = n * (n + 1)',
    hint: {
      zh: '先证明 choose m 1 = m。新来一人会与之前的每个人握手一次。',
      en: 'First prove choose m 1 = m. A newcomer shakes hands with everyone already present.',
    },
  },
  {
    id: 'P056',
    difficulty: 1600,
    topic: combinatorics,
    title: { zh: '按条件分组计数', en: 'Counting complementary filters' },
    description: {
      zh: '用任意布尔条件将列表分成满足与不满足条件的两组。证明两组长度之和等于原长度。',
      en: 'Partition a list into entries passing and failing a Boolean test. Prove that the two lengths add up to the original length.',
    },
    statement:
      '∀ (test : Nat → Bool) (xs : List Nat), (xs.filter test).length + (xs.filter (fun x => !(test x))).length = xs.length',
    hint: {
      zh: '拆出表头后，对 test 的结果分类。每种情况下只有一个列表增长。',
      en: 'After exposing the head, split on the test result. Exactly one list grows in each case.',
    },
  },
  {
    id: 'P057',
    difficulty: 1800,
    topic: combinatorics,
    title: { zh: '杨辉三角的斜线和', en: 'The hockey-stick identity' },
    description: {
      zh: '将第 0 行至第 n−1 行的第 k 个组合数相加。证明它等于第 n 行的第 k+1 个组合数，下标从零开始。',
      en: 'Sum entries at index k over rows zero through n−1. Prove this equals entry k+1 of row n, using zero-based indices.',
    },
    prelude: `${pascalPrelude}\n\ndef diagonal (k : Nat) : Nat → Nat\n  | 0 => 0\n  | n + 1 => diagonal k n + choose n k`,
    statement: '∀ k n : Nat, diagonal k n = choose n (k + 1)',
    hint: {
      zh: '比较对角线和新增加的那一项与杨辉三角递推式的两项。',
      en: 'Compare the extended diagonal with the two summands in the Pascal recurrence.',
    },
  },
  {
    id: 'P058',
    difficulty: 1800,
    topic: combinatorics,
    title: { zh: '切开没有相邻 1 的串', en: 'Splitting strings without adjacent ones' },
    description: {
      zh: '用递推数列表示没有相邻 1 的二进制串数。证明切成两段分别计数再相乘，是原计数的上界。',
      en: 'The recurrence counts binary strings without adjacent ones. Prove that counting two blocks independently gives an upper bound.',
    },
    prelude: 'def strings : Nat → Nat\n  | 0 => 1\n  | 1 => 2\n  | n + 2 => strings n + strings (n + 1)',
    statement: '∀ m n : Nat, strings (m + n) ≤ strings m * strings n',
    hint: {
      zh: '先证明每多一位，计数至多翻倍。再同时归纳相邻两个长度的不等式。',
      en: 'First show that one extra bit at most doubles the count. Then induct on a pair of bounds at adjacent lengths.',
    },
  },
  {
    id: 'P059',
    difficulty: 2000,
    topic: combinatorics,
    title: { zh: '选取与取补', en: 'Choosing a complement' },
    description: {
      zh: '从 m+n 个元素中选 m 个，与选出余下的 n 个，方法数相同。用递推定义证明。',
      en: 'Choosing m of m+n elements is equivalent in count to choosing the remaining n. Prove this from the recurrence.',
    },
    prelude: pascalPrelude,
    statement: '∀ m n : Nat, choose (m + n) m = choose (m + n) n',
    hint: {
      zh: '先处理三角形的两条边，再对 m 和 n 做嵌套归纳。内部两项分别来自两个归纳假设。',
      en: 'Handle the two edges first, then use nested induction on m and n. Each term inside uses a different induction hypothesis.',
    },
  },
  {
    id: 'P060',
    difficulty: 2000,
    topic: combinatorics,
    title: { zh: '杨辉三角的行和', en: 'Row sums of the Pascal triangle' },
    description: {
      zh: '第 n 行从第 0 项到第 n 项共 n+1 项。证明它们的和是 2ⁿ。',
      en: 'Row n contains n+1 entries indexed from zero through n. Prove that their sum is 2ⁿ.',
    },
    prelude: `${pascalPrelude}\n\ndef rowSum (n : Nat) : Nat → Nat\n  | 0 => 0\n  | k + 1 => rowSum n k + choose n k`,
    statement: '∀ n : Nat, rowSum n (n + 1) = 2 ^ n',
    hint: {
      zh: '先证明下一行的前 k+1 项之和，等于当前行的前 k 项之和加前 k+1 项之和。再处理超出边界的零项。',
      en: 'Express a prefix of length k+1 in the next row as two current prefixes of lengths k and k+1. Then handle the zero beyond the edge.',
    },
  },
];
function buildExercise(problem: PracticeProblem, owner?: string) {
  const environment = problem.environment ?? 'standard';
  const goal = communityTaskModule(problem.id, environment, problem.prelude ?? '', problem.statement);
  return {
    problem,
    owner,
    goal: { ...goal, environment },
    digest: mathDigest(`${environment}\n${goal.source}`),
    header: `import ${goal.module}\n${problem.prelude ? `open ${goal.module}\n` : ''}\ntheorem solution : ${goal.module}.Goal := by\n  unfold ${goal.module}.Goal\n`,
  };
}
const exercises = lessons.map(problem => buildExercise(problem));
type FirstAttempts = {
  accounts: Map<string, { order: string; passed: boolean }>;
  firstPasses: number;
};
function calibratedDifficulty(exercise: ReturnType<typeof buildExercise>, attempts?: FirstAttempts) {
  const baseline = exercise.problem.difficulty;
  const calibration: PracticeCalibration = { baseline };
  const author = exercise.owner && attempts?.accounts.get(exercise.owner);
  const participants = (attempts?.accounts.size ?? 0) - (author ? 1 : 0);
  const { minimum, raiseAt, lowerAt } = practiceCalibrationRules;
  if (!attempts || participants < minimum) return { difficulty: baseline, calibration };
  const firstPasses = attempts.firstPasses - (author && author.passed ? 1 : 0);
  calibration.sample = { participants, firstPasses };
  const shift = firstPasses * 100 <= participants * raiseAt ? 1 : firstPasses * 100 >= participants * lowerAt ? -1 : 0;
  const difficulty = practiceDifficulties[practiceDifficulties.indexOf(baseline) + shift] ?? baseline;
  return { difficulty, calibration };
}
const trainingTracks: PracticeTraining['tracks'] = [
  { id: 'logic', taskIds: ['P001', 'P002', 'P005', 'P006', 'P010', 'P013', 'P015', 'P020'] },
  { id: 'equality', taskIds: ['P004', 'P008'] },
  { id: 'functions', taskIds: ['P003', 'P009', 'P012'] },
  { id: 'naturals', taskIds: ['P007', 'P011', 'P019', 'P022'] },
  { id: 'lists', taskIds: ['P014', 'P017', 'P018'] },
  { id: 'induction', taskIds: ['P016', 'P021', 'P023', 'P024'] },
  { id: 'algebra', taskIds: lessons.filter(problem => problem.topic === algebra).map(problem => problem.id) },
  { id: 'numbertheory', taskIds: lessons.filter(problem => problem.topic === numberTheory).map(problem => problem.id) },
  {
    id: 'combinatorics',
    taskIds: lessons.filter(problem => problem.topic === combinatorics).map(problem => problem.id),
  },
];
const trainingDay = (time: number) => Math.floor((time + 8 * 3_600_000) / 86_400_000);
const trainingDate = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
function practiceProgress(
  problems: PracticeOverview['problems'],
  attempts: CommunitySubmission[],
  now: number,
  signed: boolean,
  stored?: StoredPlan,
): Pick<PracticeOverview, 'training' | 'review' | 'insights' | 'plan'> {
  const today = trainingDay(now);
  const daily = lessons[(today * 7) % lessons.length]!.id;
  const catalog = new Map(problems.filter(problem => !problem.contribution).map(problem => [problem.id, problem]));
  const tracks = trainingTracks.map(({ id, taskIds }) => ({
    id,
    taskIds: [...taskIds].sort((left, right) => catalog.get(left)!.difficulty - catalog.get(right)!.difficulty),
  }));
  const result: PracticeTraining = { tracks, date: trainingDate(today), daily };
  const solvedByDay = new Map<number, Set<string>>();
  const firstSolves = new Map<string, number>();
  const lastSolves = new Map<string, number>();
  const pending = new Set<string>();
  const failed = new Map<string, string>();
  let latest: CommunitySubmission | undefined;
  for (const item of attempts) {
    const problem = catalog.get(item.taskId);
    if (!problem || item.practice?.digest !== problem.digest || item.practice.interrupted) continue;
    if (item.status === 'queued' || item.status === 'checking') pending.add(problem.id);
    if (item.status === 'rejected' && !failed.has(problem.id)) failed.set(problem.id, item.submittedAt);
    if (item.status !== 'accepted') continue;
    const submitted = Date.parse(item.submittedAt);
    const day = trainingDay(submitted);
    lastSolves.set(problem.id, Math.max(lastSolves.get(problem.id) ?? submitted, submitted));
    firstSolves.set(problem.id, Math.min(firstSolves.get(problem.id) ?? day, day));
    const solves = solvedByDay.get(day) ?? new Set<string>();
    solves.add(problem.id);
    solvedByDay.set(day, solves);
    if (!latest || latest.submittedAt < item.submittedAt) latest = item;
  }
  if (signed) {
    const lastDay = solvedByDay.has(today) ? today : today - 1;
    let streak = 0;
    while (solvedByDay.has(lastDay - streak)) streak++;
    result.stats = {
      dailyCompleted: !!solvedByDay.get(today)?.has(daily),
      streak,
      days: Array.from({ length: 7 }, (_, index) => {
        const day = today - 6 + index;
        return { date: trainingDate(day), solved: solvedByDay.get(day)?.size ?? 0 };
      }),
    };
  }
  const remaining = [...catalog.values()]
    .filter(problem => !problem.solved && !pending.has(problem.id))
    .sort((left, right) => left.difficulty - right.difficulty || left.id.localeCompare(right.id));
  const retry = remaining
    .filter(problem => failed.has(problem.id))
    .sort((left, right) => failed.get(right.id)!.localeCompare(failed.get(left.id)!))[0];
  const previous = latest && catalog.get(latest.taskId);
  const topic = previous && tracks.find(track => track.taskIds.includes(previous.id));
  const related =
    previous &&
    remaining.find(problem => topic?.taskIds.includes(problem.id) && problem.difficulty <= previous.difficulty + 200);
  const easiest = remaining[0];
  if (retry) result.next = { taskId: retry.id, reason: 'resume' };
  else if (related) result.next = { taskId: related.id, reason: 'topic' };
  else if (easiest) result.next = { taskId: easiest.id, reason: 'level' };
  const review = practiceReview(problems, attempts, now);
  if (!signed) return { training: result, review };
  const insights = practiceInsights(result, catalog, review, pending, firstSolves, today);
  const monday = today - ((today + 3) % 7);
  const days: PracticePlan['days'] = Array.from({ length: 7 }, (_, index) => ({
    date: trainingDate(monday + index),
    items: [],
  }));
  const active = stored?.week === days[0]!.date;
  if (stored && active) {
    for (const { taskId, digest, date, since, kind } of stored.items) {
      const day = days.find(entry => entry.date === date);
      if (!day || catalog.get(taskId)?.digest !== digest) continue;
      const state =
        (lastSolves.get(taskId) ?? 0) >= since
          ? 'done'
          : pending.has(taskId)
            ? 'pending'
            : since > now
              ? 'locked'
              : 'open';
      day.items.push({ taskId, kind, state });
    }
  }
  const peak = Math.max(...insights.tracks.map(track => track.peak ?? 0));
  const plan: PracticePlan = {
    date: result.date,
    days,
    active,
    revision: stored?.revision ?? 0,
    target: stored?.target ?? (peak ? Math.min(practiceDifficulties.at(-1)!, peak + 200) : 1200),
    daily: stored?.daily ?? 2,
  };
  return { training: result, review, insights, plan };
}
const reviewIntervals = [1, 3, 7];
function practiceReview(
  problems: PracticeOverview['problems'],
  attempts: CommunitySubmission[],
  now: number,
): PracticeReview {
  const date = trainingDate(trainingDay(now));
  const catalog = new Map(
    problems.filter(problem => !problem.contribution?.mine).map(problem => [problem.id, problem]),
  );
  const records = new Map<string, PracticeReviewItem>();
  const events = attempts
    .filter(item => {
      const problem = catalog.get(item.taskId);
      return (
        problem &&
        item.practice?.digest === problem.digest &&
        !item.practice.interrupted &&
        (item.status === 'accepted' || item.status === 'rejected')
      );
    })
    .sort(
      (left, right) =>
        left.submittedAt.localeCompare(right.submittedAt) ||
        Number(left.status === 'accepted') - Number(right.status === 'accepted'),
    );
  for (const event of events) {
    const record = records.get(event.taskId);
    if (event.status === 'rejected') {
      records.set(event.taskId, {
        lastFailure: attemptSummary(event),
        failures: (record?.failures ?? 0) + 1,
        state: 'retry',
        completed: 0,
      });
      continue;
    }
    if (!record || record.state === 'mastered') continue;
    const day = trainingDay(Date.parse(event.submittedAt));
    if (record.nextDate) {
      if (trainingDate(day) < record.nextDate) continue;
      record.completed++;
    }
    const interval = reviewIntervals[record.completed];
    record.nextDate = interval ? trainingDate(day + interval) : undefined;
    record.state = !record.nextDate ? 'mastered' : record.nextDate <= date ? 'due' : 'scheduled';
  }
  const priority = { retry: 0, due: 1, scheduled: 2, mastered: 3 };
  const items = [...records.values()].sort((left, right) => {
    const first = catalog.get(left.lastFailure.taskId)!;
    const second = catalog.get(right.lastFailure.taskId)!;
    return (
      priority[left.state] - priority[right.state] ||
      (left.nextDate ?? '').localeCompare(right.nextDate ?? '') ||
      right.failures - left.failures ||
      first.difficulty - second.difficulty ||
      left.lastFailure.submittedAt.localeCompare(right.lastFailure.submittedAt) ||
      first.id.localeCompare(second.id)
    );
  });
  return { date, items };
}
function practiceInsights(
  training: PracticeTraining,
  catalog: Map<string, PracticeOverview['problems'][number]>,
  review: PracticeReview,
  pending: Set<string>,
  firstSolves: Map<string, number>,
  today: number,
): PracticeInsights {
  const records = new Map(review.items.map(item => [item.lastFailure.taskId, item]));
  const progress = (tasks: PracticeOverview['problems']) => ({
    total: tasks.length,
    attempted: tasks.filter(task => task.solved || records.has(task.id)).length,
    solved: tasks.filter(task => task.solved).length,
  });
  const tracks = training.tracks.map(({ id, taskIds }) => {
    const tasks = taskIds.map(taskId => catalog.get(taskId)!);
    const reviews = taskIds.map(taskId => records.get(taskId)).filter(item => !!item);
    const solved = tasks.filter(task => task.solved);
    return {
      id,
      topic: tasks[0]!.topic,
      ...progress(tasks),
      peak: solved.at(-1)?.difficulty,
      failures: reviews.reduce((total, item) => total + item.failures, 0),
      reviewing: reviews.filter(item => item.state !== 'mastered').length,
      due: reviews.filter(item => item.state === 'retry' || item.state === 'due').length,
    };
  });
  const tasks = [...catalog.values()];
  const levels = [...new Set(tasks.map(task => task.difficulty))]
    .sort((left, right) => left - right)
    .map(difficulty => ({ difficulty, ...progress(tasks.filter(task => task.difficulty === difficulty)) }));
  const firstDays = [...firstSolves.values()];
  const days = Array.from({ length: 30 }, (_, index) => {
    const day = today - 29 + index;
    return {
      date: trainingDate(day),
      added: firstDays.filter(first => first === day).length,
      solved: firstDays.filter(first => first <= day).length,
    };
  });
  const result: PracticeInsights = { tracks, levels, days, next: training.next };
  for (const item of review.items) {
    const taskId = item.lastFailure.taskId;
    if (!catalog.has(taskId) || pending.has(taskId)) continue;
    if (item.state === 'retry' || item.state === 'due') {
      result.next = { taskId, reason: item.state };
      return result;
    }
  }
  const focus = tracks
    .filter(track => track.reviewing && track.peak)
    .sort((left, right) => right.reviewing - left.reviewing);
  for (const track of focus) {
    const topic = training.tracks.find(item => item.id === track.id)!;
    const taskId = topic.taskIds.find(id => {
      const task = catalog.get(id)!;
      return !task.solved && !pending.has(id) && task.difficulty <= track.peak! + 200;
    });
    if (taskId) {
      result.next = { taskId, reason: 'reinforce' };
      break;
    }
  }
  return result;
}
function schedulePlan(
  data: PracticeOverview,
  previous: StoredPlan | undefined,
  input: z.infer<typeof planInput>,
  now: number,
): StoredPlan {
  const { target, daily, revision, date } = input;
  const plan = data.plan!;
  const week = plan.days[0]!.date;
  const keep = new Set(
    plan.days.flatMap(day =>
      day.items
        .filter(item => day.date < date || item.state === 'done' || item.state === 'pending')
        .map(item => item.taskId),
    ),
  );
  const items = previous?.items.filter(item => keep.has(item.taskId)) ?? [];
  const pending = new Set(
    data.attempts.filter(item => item.status === 'queued' || item.status === 'checking').map(item => item.taskId),
  );
  const available = data.problems.filter(
    problem =>
      !problem.contribution && problem.difficulty <= target && !keep.has(problem.id) && !pending.has(problem.id),
  );
  const queue: StoredPlan['items'] = [];
  const reserved = new Set<string>();
  for (const review of data.review!.items) {
    if (review.state === 'mastered') continue;
    const task = available.find(problem => problem.id === review.lastFailure.taskId);
    if (!task) continue;
    reserved.add(task.id);
    const due = review.nextDate ? Date.parse(`${review.nextDate}T00:00:00+08:00`) : now;
    queue.push({
      taskId: task.id,
      digest: task.digest,
      kind: review.state === 'retry' ? 'retry' : 'review',
      since: Math.max(now, due),
      date: '',
    });
  }
  const focus = new Map<string, number>();
  for (const track of data.insights!.tracks) {
    if (!track.peak || !track.reviewing) continue;
    const ids = data.training!.tracks.find(topic => topic.id === track.id)!.taskIds;
    for (const task of available) {
      if (ids.includes(task.id) && task.difficulty <= track.peak + 200) focus.set(task.id, track.reviewing);
    }
  }
  const fresh = available
    .filter(task => !task.solved && !reserved.has(task.id))
    .sort(
      (left, right) =>
        (focus.get(right.id) ?? 0) - (focus.get(left.id) ?? 0) ||
        left.difficulty - right.difficulty ||
        left.id.localeCompare(right.id),
    );
  for (const task of fresh)
    queue.push({
      taskId: task.id,
      digest: task.digest,
      kind: focus.has(task.id) ? 'focus' : 'learn',
      since: now,
      date: '',
    });
  for (const day of plan.days) {
    if (day.date < date) continue;
    const room = daily - items.filter(item => item.date === day.date).length;
    for (let slot = 0; slot < room; slot++) {
      const index = queue.findIndex(item => trainingDate(trainingDay(item.since)) <= day.date);
      if (index < 0) break;
      const task = queue.splice(index, 1)[0]!;
      items.push({ ...task, date: day.date });
    }
  }
  return { week, revision: revision + 1, daily, target, items };
}
function wrapProof(exercise: ReturnType<typeof buildExercise>, proof: string) {
  const source =
    exercise.header +
    proof
      .replace(/\r\n?/gu, '\n')
      .split('\n')
      .map(line => `  ${line}`)
      .join('\n') +
    '\n';
  const reason = communitySubmissionReason(exercise.goal, source);
  if (reason) fail(400, reason);
  return source;
}
const solvedPath = (exercise: (typeof exercises)[number]) => [
  'community',
  'practice',
  exercise.problem.id,
  exercise.digest,
  'solves',
];

function contestResults(
  contest: Contest,
  submissions: CommunitySubmission[],
  handleOf: (key: string) => string,
  actor?: CommunityActor,
) {
  const side = (key: string) =>
    contest.teams ? (contest.teams.A.includes(key) ? 'A' : contest.teams.B.includes(key) ? 'B' : undefined) : key;
  const viewer = actor && side(actor.key);
  const scores = new Map<string, { solved: Set<string>; wrong: Map<string, number>; penalty: number }>();
  const counts = new Map<string, number>();
  const attemptsByTask = new Map<string, { participants: Set<string>; attempts: number; firstMinute?: number }>();
  let pending = 0;
  const ordered = submissions.sort(
    (left, right) =>
      left.submittedAt.localeCompare(right.submittedAt) ||
      (left.practice?.contestOrder ?? 0) - (right.practice?.contestOrder ?? 0) ||
      left.id.localeCompare(right.id),
  );
  for (const item of ordered) {
    const participant = side(item.owner);
    if (!participant) continue;
    const score = scores.get(participant) ?? {
      solved: new Set<string>(),
      wrong: new Map<string, number>(),
      penalty: 0,
    };
    scores.set(participant, score);
    if (item.status === 'checking' || item.status === 'queued') pending++;
    if (contest.hosted && !item.practice?.interrupted && (item.status === 'accepted' || item.status === 'rejected')) {
      const group = attemptsByTask.get(item.taskId) ?? { participants: new Set<string>(), attempts: 0 };
      group.participants.add(participant);
      group.attempts++;
      if (item.status === 'accepted')
        group.firstMinute ??= Math.floor((Date.parse(item.submittedAt) - Date.parse(contest.startsAt)) / 60000);
      attemptsByTask.set(item.taskId, group);
    }
    if (score.solved.has(item.taskId) || item.practice?.interrupted) continue;
    const wrong = score.wrong.get(item.taskId) ?? 0;
    if (item.status === 'rejected') score.wrong.set(item.taskId, wrong + 1);
    if (item.status !== 'accepted') continue;
    score.solved.add(item.taskId);
    counts.set(item.taskId, (counts.get(item.taskId) ?? 0) + 1);
    score.penalty += Math.floor((Date.parse(item.submittedAt) - Date.parse(contest.startsAt)) / 60000) + wrong * 20;
  }
  let rank = 0;
  const standings = [...scores]
    .map(([key, score]) => ({
      key,
      solved: score.solved.size,
      penalty: score.penalty,
      name: contest.teams ? key : handleOf(key),
      mine: viewer === key,
    }))
    .sort(
      (left, right) =>
        right.solved - left.solved || left.penalty - right.penalty || left.name.localeCompare(right.name),
    )
    .map((row, index, rows) => {
      const previous = rows[index - 1];
      if (previous?.solved !== row.solved || previous.penalty !== row.penalty) rank = index + 1;
      return { ...row, rank };
    });
  const attempts = ordered
    .filter(item => item.owner === actor?.key)
    .reverse()
    .map(attemptSummary);
  const statistics =
    contest.hosted && !pending
      ? contest.problems.map(({ id: taskId }) => {
          const group = attemptsByTask.get(taskId);
          return {
            taskId,
            attempts: group?.attempts ?? 0,
            participants: group?.participants.size ?? 0,
            solved: counts.get(taskId) ?? 0,
            firstMinute: group?.firstMinute,
          };
        })
      : undefined;
  return { standings, attempts, pending, counts, statistics, solved: viewer ? scores.get(viewer)?.solved : undefined };
}

const ratingPlayerId = (key: string) =>
  crypto.createHash('sha256').update(`community-rating:${key}`).digest('hex').slice(0, 24);
type RatedResult = { state: 'settled' | 'insufficient'; changes: Map<string, RatingChange> };

function rateContest(
  contest: Contest,
  submissions: CommunitySubmission[],
  histories: Map<string, RatingEvent[]>,
): RatedResult | undefined {
  if (submissions.some(item => item.status === 'queued' || item.status === 'checking')) return;
  const valid = submissions.filter(
    item => !item.practice?.interrupted && (item.status === 'accepted' || item.status === 'rejected'),
  );
  const { standings } = contestResults(contest, valid, key => key);
  const changes = new Map<string, RatingChange>();
  if (standings.length < 2 || !standings[0]?.solved) return { state: 'insufficient', changes };
  const field = standings.map(row => ({ ...row, before: histories.get(row.key)?.at(-1)?.after ?? 1200 }));
  for (const player of field) {
    let difference = 0;
    for (const rival of field) {
      if (player.key === rival.key) continue;
      const actual = player.rank === rival.rank ? 0.5 : player.rank < rival.rank ? 1 : 0;
      const expected = 1 / (1 + 10 ** ((rival.before - player.before) / 400));
      difference += actual - expected;
    }
    const raw = (64 * difference) / (field.length - 1);
    const after = Math.max(0, player.before + Math.sign(raw) * Math.round(Math.abs(raw)));
    const change = { before: player.before, after, delta: after - player.before };
    changes.set(player.key, change);
    const history = histories.get(player.key) ?? [];
    history.push({
      ...change,
      id: contest.id,
      title: contest.title,
      endsAt: contest.endsAt,
      rank: player.rank,
      participants: field.length,
      solved: player.solved,
    });
    histories.set(player.key, history);
  }
  return { state: 'settled', changes };
}

export class WebCommunity {
  private readonly groups = new Map<string, StoredGroup>();
  private readonly memberKeys = new Map<string, string>();
  private readonly practiceSamples = new Map<string, FirstAttempts>();
  private readonly ratingHistories = new Map<string, RatingEvent[]>();
  private readonly ratingRounds = new Map<string, RatedResult>();
  private readonly contests = new Map<string, Contest>();
  private readonly reserved = new Map<string, Contest>();
  private readonly contestSubmissions = new Map<string, string[]>();
  private readonly queue: string[] = [];
  private readonly checking = new Set<string>();
  private sequence = 0;
  private readonly controller = new AbortController();
  private readonly idle = new Set<() => void>();
  constructor(
    private readonly storage: WebStorage,
    private readonly runner?: WebPrecheckRunner,
    private readonly options: { concurrency?: number; now?: () => number } = {},
  ) {
    for (const file of this.storage.listRecords(['community', 'profiles'])) {
      if (!file.endsWith('.json')) continue;
      const key = file.slice(0, -5);
      this.memberKeys.set(ratingPlayerId(key), key);
    }
    for (const file of this.storage.listRecords(groupPath)) {
      const group = this.storage.getRecord<StoredGroup>([...groupPath, file]);
      if (group) this.groups.set(group.id, group);
    }
    for (const file of this.storage.listRecords(contestPath)) {
      const contest = this.storage.getRecord<Contest>([...contestPath, file]);
      if (contest) this.indexContest(contest);
    }
    // A restart re-checks what was waiting; a check cut off mid-run is simply run again.
    for (const file of this.storage.listRecords(['community', 'submissions'])) {
      const item = this.storage.getRecord<CommunitySubmission>(['community', 'submissions', file]);
      if (item) this.indexPracticeAttempt(item);
      if (item?.practice?.contestId) this.contestSubmissions.get(item.practice.contestId)?.push(item.id);
      if (item && (item.status === 'queued' || item.status === 'checking')) this.queue.push(item.id);
    }
    this.queue.sort();
    this.pump();
  }
  private now() {
    return this.options.now?.() ?? Date.now();
  }
  private indexPracticeAttempt(item: CommunitySubmission) {
    const practice = item.practice;
    if (
      !practice ||
      practice.interrupted ||
      practice.reference ||
      practice.contestId ||
      practice.virtualContestId ||
      (item.status !== 'accepted' && item.status !== 'rejected')
    )
      return;
    const key = `${item.taskId}:${practice.digest}`;
    let sample = this.practiceSamples.get(key);
    if (!sample) {
      sample = { accounts: new Map(), firstPasses: 0 };
      this.practiceSamples.set(key, sample);
    }
    const previous = sample.accounts.get(item.owner);
    const order = `${item.submittedAt}:${String(practice.attemptOrder ?? 0).padStart(12, '0')}:${item.id}`;
    if (previous && previous.order <= order) return;
    const passed = item.status === 'accepted';
    sample.firstPasses += Number(passed) - Number(previous?.passed ?? false);
    sample.accounts.set(item.owner, { order, passed });
  }
  private iso() {
    return new Date(this.now()).toISOString();
  }
  private profile(key: string) {
    return this.storage.getRecord<Profile>(['community', 'profiles', `${key}.json`]);
  }
  private who(key?: string) {
    return key ? (this.profile(key)?.handle ?? '匿名') : undefined;
  }
  private requireProfile(actor: CommunityActor) {
    return this.profile(actor.key) ?? fail(409, '请先设置社区公开名称，排行榜和动态只显示公开名称。');
  }
  private taskPath(id: string) {
    return ['community', 'tasks', id, 'task.json'];
  }
  private readTask(id: string): CommunityTask {
    parse(taskId, id, '题目编号无效。');
    return (
      this.storage.getRecord<CommunityTask>(this.taskPath(id)) ??
      goldbachLemmas.get(id) ??
      fail(404, '社区题目不存在。')
    );
  }
  private tasks(): CommunityTask[] {
    const stored = this.storage
      .listRecords(['community', 'tasks'])
      .filter(id => taskId.safeParse(id).success)
      .map(id => this.storage.getRecord<CommunityTask>(this.taskPath(id)))
      .filter((item): item is CommunityTask => Boolean(item))
      .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
    const ids = new Set(stored.map(task => task.id));
    return [...stored, ...[...goldbachLemmas.values()].filter(task => !ids.has(task.id))];
  }
  private claims(id: string): Claim[] {
    const now = this.now();
    return this.storage
      .listRecords(['community', 'tasks', id, 'claims'])
      .map(file => this.storage.getRecord<Claim>(['community', 'tasks', id, 'claims', file]))
      .filter((item): item is Claim => Boolean(item && Date.parse(item.expiresAt) > now));
  }
  private submissionRecord(id: string) {
    return (
      this.storage.getRecord<CommunitySubmission>(['community', 'submissions', `${id}.json`]) ??
      fail(404, '提交不存在。')
    );
  }
  private ownSubmissions(key: string): CommunitySubmission[] {
    return this.storage
      .listRecords(['community', 'people', key, 'submissions'])
      .map(file => this.storage.getRecord<CommunitySubmission>(['community', 'submissions', file]))
      .filter((item): item is CommunitySubmission => Boolean(item))
      .sort((a, b) => b.id.localeCompare(a.id));
  }
  private activityFile() {
    return `${String(this.now()).padStart(15, '0')}-${String(this.sequence++).padStart(8, '0')}-${crypto.randomBytes(4).toString('hex')}.json`;
  }
  private log(entry: Omit<Activity, 'at'>) {
    this.storage.saveRecord(['community', 'activity', this.activityFile()], {
      at: this.iso(),
      ...entry,
    } satisfies Activity);
    const files = this.storage.listRecords(['community', 'activity']);
    for (const file of files.slice(0, Math.max(0, files.length - communityLimits.activityKept)))
      this.storage.deleteRecord(['community', 'activity', file]);
  }
  /** Points grow while a task stays open; a submission locks the value it would earn at the moment it was sent. */
  points(task: Pick<CommunityTask, 'basePoints' | 'openedAt'>, at = this.now()) {
    if (task.basePoints === 0) return 0;
    return (
      task.basePoints +
      Math.floor(Math.max(0, at - Date.parse(task.openedAt)) / 1000 / communityLimits.pointsIntervalSeconds)
    );
  }
  private publicTask(task: CommunityTask): CommunityPublicTask {
    const { solvedBy, solution, ...rest } = task;
    return {
      ...rest,
      currentPoints: task.status === 'open' ? this.points(task) : (task.points ?? 0),
      claims: this.claims(task.id).length,
      ...(solvedBy ? { solver: this.who(solvedBy) } : {}),
      ...(solution ? { solutionId: solution } : {}),
    };
  }
  private recentActivity(ids: Set<string>) {
    return this.storage
      .listRecords(['community', 'activity'])
      .reverse()
      .map(file => this.storage.getRecord<Activity>(['community', 'activity', file]))
      .filter((item): item is Activity => !!item && ids.has(item.taskId))
      .slice(0, communityLimits.activityShown)
      .map(({ owner, ...item }) => ({ ...item, ...(owner ? { who: this.who(owner) } : {}) }));
  }
  researchDesk(problemId: string, actor?: CommunityActor): ResearchDesk {
    proofPath(problemId);
    const tasks = this.tasks()
      .filter(
        (task): task is CommunityTask & { research: ResearchPlacement } =>
          task.research?.problemId === problemId && task.status !== 'withdrawn',
      )
      .map(task => ({
        ...this.publicTask(task),
        research: task.research,
        workers: this.claims(task.id).map(claim => ({
          name: this.who(claim.owner)!,
          expiresAt: claim.expiresAt,
          mine: claim.owner === actor?.key,
        })),
      }));
    return {
      tasks,
      activity: this.recentActivity(new Set(tasks.map(task => task.id))).slice(0, 30),
      checker: !!this.runner,
      admin: !!actor?.admin,
      handle: actor && this.profile(actor.key)?.handle,
    };
  }
  overview(): CommunityOverview {
    const tasks = this.tasks().filter(task => !task.research),
      solved = tasks.filter(task => task.status === 'solved');
    const weekStart = this.now() - 7 * 86_400_000,
      week = solved.filter(task => task.solvedAt && Date.parse(task.solvedAt) > weekStart);
    const board = (pick: (task: CommunityTask) => string | undefined, from = solved) => {
      const rows = new Map<string, CommunityBoardRow>();
      for (const task of from) {
        const picked = pick(task) ?? ''; // the blank key keeps a self-reported name that reads like the placeholder in its own row
        const row =
          rows.get(picked) ??
          (picked
            ? { name: picked, points: 0, solved: 0 }
            : { name: '未填写', points: 0, solved: 0, unnamed: true as const });
        row.points += task.points ?? 0;
        row.solved++;
        rows.set(picked, row);
      }
      return [...rows.values()]
        .sort((a, b) => b.points - a.points || b.solved - a.solved || a.name.localeCompare(b.name))
        .slice(0, 50);
    };
    const working = new Set(
      tasks.filter(task => task.status === 'open').flatMap(task => this.claims(task.id).map(claim => claim.owner)),
    ).size;
    const activity = this.recentActivity(new Set(tasks.map(task => task.id)));
    return {
      tasks: tasks.filter(task => task.status !== 'withdrawn').map(task => this.publicTask(task)),
      people: board(task => this.who(task.solvedBy)),
      models: board(task => task.model),
      harnesses: board(task => task.harness),
      activity,
      week: {
        people: board(task => this.who(task.solvedBy), week),
        models: board(task => task.model, week),
        harnesses: board(task => task.harness, week),
      },
      totals: {
        tasks: tasks.filter(task => task.status !== 'withdrawn').length,
        open: tasks.filter(task => task.status === 'open').length,
        solved: solved.length,
        submissions: tasks.reduce((sum, task) => sum + task.submissions, 0),
        people: new Set(solved.map(task => task.solvedBy)).size,
        working,
      },
      checker: Boolean(this.runner),
      practice: true,
      researchGroups: true,
      publicProofs: true,
      researchDesk: true,
    };
  }
  task(id: string) {
    const task = this.readTask(id);
    if (task.status === 'withdrawn') fail(404, '社区题目不存在。');
    const submissions = this.storage
      .listRecords(['community', 'tasks', id, 'submissions'])
      .map(file => this.storage.getRecord<CommunitySubmission>(['community', 'submissions', file]))
      .filter((item): item is CommunitySubmission => Boolean(item))
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, 100)
      .map(({ owner, source: _source, ...item }) => ({ ...item, who: this.who(owner) }));
    const solution = task.solution ? this.submissionRecord(task.solution) : undefined;
    return {
      task: this.publicTask(task),
      claimants: this.claims(id).map(claim => ({
        who: this.who(claim.owner),
        claimedAt: claim.claimedAt,
        expiresAt: claim.expiresAt,
      })),
      submissions,
      ...(solution
        ? {
            solution: {
              id: solution.id,
              who: this.who(solution.owner),
              source: solution.source,
              model: solution.model,
              harness: solution.harness,
            },
          }
        : {}),
    };
  }
  submission(actor: CommunityActor | undefined, id: string, viaToken = false) {
    parse(submissionId, id, '提交编号无效。');
    const item = this.submissionRecord(id),
      mine = actor?.key === item.owner;
    if (viaToken && (item.practice?.virtualContestId || item.practice?.contestId?.startsWith('H')))
      fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
    if (!mine && (item.practice || item.status !== 'accepted')) fail(404, '提交不存在。');
    const { owner, ...rest } = item;
    return { submission: { ...rest, who: this.who(owner), mine } };
  }
  me(actor: CommunityActor) {
    const profile = this.profile(actor.key),
      now = this.now();
    const claims = this.tasks().flatMap(task =>
      this.claims(task.id)
        .filter(claim => claim.owner === actor.key)
        .map(claim => ({ taskId: task.id, title: task.title, claimedAt: claim.claimedAt, expiresAt: claim.expiresAt })),
    );
    const mine = this.ownSubmissions(actor.key);
    const recent = mine.filter(item => Date.parse(item.submittedAt) > now - 3_600_000).length;
    return {
      profile: profile
        ? {
            handle: profile.handle,
            token: Boolean(profile.tokenDigest),
            ...(profile.tokenCreatedAt ? { tokenCreatedAt: profile.tokenCreatedAt } : {}),
          }
        : null,
      admin: Boolean(actor.admin),
      claims,
      submissions: mine
        .filter(item => !item.practice)
        .slice(0, 50)
        .map(({ owner: _owner, ...item }) => item),
      limits: { ...communityLimits, submissionsLeft: Math.max(0, communityLimits.submissionsPerHour - recent) },
    };
  }
  setProfile(actor: CommunityActor, raw: unknown) {
    const name = parse(z.object({ handle }).strict(), raw, '名称需为 2–24 个字母、数字、下划线或连字符。').handle;
    const previous = this.profile(actor.key);
    if (previous?.handle === name) return this.me(actor);
    if (!this.storage.createRecord(handlePath(name), { owner: actor.key })) {
      if (this.storage.getRecord<{ owner: string }>(handlePath(name))?.owner !== actor.key)
        fail(409, '这个名称已被使用。');
    }
    if (previous && handlePath(previous.handle)[2] !== handlePath(name)[2])
      this.storage.deleteRecord(handlePath(previous.handle));
    this.storage.saveRecord(['community', 'profiles', `${actor.key}.json`], {
      ...previous,
      handle: name,
      createdAt: previous?.createdAt ?? this.iso(),
    } satisfies Profile);
    this.memberKeys.set(ratingPlayerId(actor.key), actor.key);
    return this.me(actor);
  }
  /** A personal agent token, shown once. Only its digest is stored; issuing a new one revokes the previous. */
  issueToken(actor: CommunityActor) {
    const profile = this.requireProfile(actor),
      token = `tosc_${crypto.randomBytes(32).toString('hex')}`,
      digest = mathDigest(token);
    if (profile.tokenDigest) this.storage.deleteRecord(['community', 'tokens', `${profile.tokenDigest}.json`]);
    this.storage.saveRecord(['community', 'tokens', `${digest}.json`], { owner: actor.key });
    this.storage.saveRecord(['community', 'profiles', `${actor.key}.json`], {
      ...profile,
      tokenDigest: digest,
      tokenCreatedAt: this.iso(),
    } satisfies Profile);
    return { token };
  }
  revokeToken(actor: CommunityActor) {
    const profile = this.requireProfile(actor);
    if (profile.tokenDigest) this.storage.deleteRecord(['community', 'tokens', `${profile.tokenDigest}.json`]);
    const { tokenDigest: _digest, tokenCreatedAt: _created, ...rest } = profile;
    this.storage.saveRecord(['community', 'profiles', `${actor.key}.json`], rest satisfies Profile);
    return this.me(actor);
  }
  actorForToken(token: string): CommunityActor | undefined {
    if (!communityTokenPattern.test(token)) return undefined;
    const digest = mathDigest(token),
      saved = this.storage.getRecord<{ owner: string }>(['community', 'tokens', `${digest}.json`]);
    return saved && this.profile(saved.owner)?.tokenDigest === digest ? { key: saved.owner } : undefined;
  }
  private guardProblemText(prelude: string, statement: string) {
    for (const part of [prelude, statement]) {
      const reason =
        communityLeanGuard(part, { allowedImports: () => false, allowNamespace: 'task' }) ??
        (mathConstructionImports(part).length ||
        /(?<![\p{L}\p{N}_'.])(?:import|namespace|end)\s/u.test(maskLeanCommentsAndStrings(part))
          ? '前置定义和陈述里不能写 import、namespace 或 end。'
          : undefined);
      if (reason) fail(400, reason);
    }
  }
  private async reviewTask(id: string, environment: WebEnvironment, prelude: string, statement: string) {
    this.guardProblemText(prelude, statement);
    const built = communityTaskModule(id, environment, prelude, statement);
    if (this.runner) {
      const result = await this.runner(
        { environment, source: built.source, sourceFile: built.file },
        this.controller.signal,
      );
      const diagnostics = leanDiagnostics(result.output);
      if (result.timedOut || result.exitCode !== 0 || diagnostics.errors || diagnostics.sorries)
        fail(
          400,
          `题目模块没有通过编译：${diagnostics.diagnostics.find(item => item.severity === 'error')?.message ?? (result.timedOut ? '编译超时。' : '含 sorry 或编译失败。')}`,
        );
    }
    return built;
  }
  /** Publishing compiles the frozen module once, so a task that cannot even state its goal never opens. */
  async createTask(actor: CommunityActor, raw: unknown) {
    if (!actor.admin) fail(403, '只有管理员可以发布社区题目。');
    const input = parse(createTaskInput, raw, '题目字段无效。');
    const validatePlacement = () => {
      const placement = input.research;
      if (!placement) return;
      if (!this.runner) fail(503, '证明校验服务暂不可用。');
      if (
        new Set(placement.dependsOn).size !== placement.dependsOn.length ||
        placement.dependsOn.some(dependency => {
          const prior = this.readTask(dependency);
          return prior.research?.problemId !== placement.problemId || prior.status === 'withdrawn';
        })
      )
        fail(400, '只能依赖本研究问题中不同的有效引理。');
    };
    validatePlacement();
    const id = `T${
      this.storage
        .listRecords(['community', 'tasks'])
        .reduce(
          (max, id) => (id.startsWith('T') && taskId.safeParse(id).success ? Math.max(max, Number(id.slice(1))) : max),
          0,
        ) + 1
    }`;
    const built = await this.reviewTask(id, input.environment, input.prelude, input.statement);
    validatePlacement();
    const task: CommunityTask = {
      id,
      title: input.title,
      description: input.description,
      environment: input.environment,
      prelude: input.prelude,
      statement: input.statement,
      ...built,
      basePoints: input.research ? 0 : input.basePoints,
      ...(input.research
        ? {
            research: {
              problemId: input.research.problemId,
              route: input.research.route,
              dependsOn: input.research.dependsOn,
            },
          }
        : {}),
      openedAt: this.iso(),
      status: 'open',
      tags: input.tags,
      submissions: 0,
    };
    if (!this.storage.createRecord(this.taskPath(id), task)) fail(409, '题目编号冲突，请重试。');
    this.log({ kind: 'published', taskId: id });
    return { task: this.publicTask(task) };
  }
  withdrawTask(actor: CommunityActor, id: string) {
    if (!actor.admin) fail(403, '只有管理员可以撤下社区题目。');
    const task = this.readTask(id);
    if (task.status !== 'open') fail(409, '只能撤下仍在开放的题目。');
    if (
      task.research &&
      this.tasks().some(item => item.status !== 'withdrawn' && item.research?.dependsOn.includes(id))
    )
      fail(409, '该引理仍被其他研究命题依赖。');
    this.storage.saveRecord(this.taskPath(id), { ...task, status: 'withdrawn' } satisfies CommunityTask);
    return { ok: true };
  }
  /** Claims are not exclusive: they tell others who is working, expire on their own and can be renewed. */
  claim(actor: CommunityActor, id: string) {
    this.requireProfile(actor);
    const task = this.readTask(id);
    if (task.status !== 'open') fail(409, '这道题已经关闭。');
    const held = this.tasks().filter(
      item => item.id !== id && this.claims(item.id).some(claim => claim.owner === actor.key),
    ).length;
    if (held >= communityLimits.claimsPerPerson)
      fail(429, `最多同时认领 ${communityLimits.claimsPerPerson} 道题，请先放弃或完成一道。`);
    const path = ['community', 'tasks', id, 'claims', `${actor.key}.json`],
      renewed = this.storage.getRecord<Claim>(path);
    const claim: Claim = {
      owner: actor.key,
      claimedAt: renewed && Date.parse(renewed.expiresAt) > this.now() ? renewed.claimedAt : this.iso(),
      expiresAt: new Date(this.now() + communityLimits.claimHours * 3_600_000).toISOString(),
    };
    this.storage.saveRecord(path, claim);
    if (!renewed || Date.parse(renewed.expiresAt) <= this.now())
      this.log({ kind: 'claimed', owner: actor.key, taskId: id });
    return this.task(id);
  }
  release(actor: CommunityActor, id: string) {
    this.readTask(id);
    const path = ['community', 'tasks', id, 'claims', `${actor.key}.json`];
    if (this.storage.getRecord(path)) {
      this.storage.deleteRecord(path);
      this.log({ kind: 'released', owner: actor.key, taskId: id });
    }
    return this.task(id);
  }
  private indexContest(contest: Contest) {
    this.contests.set(contest.id, contest);
    this.contestSubmissions.set(contest.id, []);
    if (contest.hosted) return;
    for (const problem of contest.problems) this.reserved.set(problem.id, contest);
  }
  private releasedContribution(record: Contribution): Contribution {
    const contest = this.reserved.get(record.id);
    if (!contest || record.status !== 'draft') return record;
    if (this.now() < Date.parse(contest.endsAt)) return { ...record, contestId: contest.id };
    return {
      ...record,
      status: 'published',
      publishedAt: contest.endsAt,
      updatedAt: contest.endsAt,
      revision: record.revision + 1,
    };
  }
  private contribution(id: string) {
    parse(practiceId, id, '题目编号无效。');
    const record = this.storage.getRecord<Contribution>(contributionPath(id));
    return record && this.releasedContribution(record);
  }
  private contributions() {
    return this.storage
      .listRecords(['community', 'contributions'])
      .map(file => this.storage.getRecord<Contribution>(['community', 'contributions', file]))
      .filter((record): record is Contribution => Boolean(record))
      .map(record => this.releasedContribution(record));
  }
  private owned(actor: CommunityActor, id: string, version: number) {
    const record = this.contribution(id);
    if (!record || record.owner !== actor.key) return fail(404, '社区题目不存在。');
    if (record.contestId) fail(409, '赛题已锁定。');
    if (record.revision !== version) fail(409, '题目版本已更新，请刷新后重新提交。');
    return record;
  }
  private privateDraft(record: Contribution): PracticeDraft {
    const { owner: _owner, checkId, publishedAt: _published, featured: _featured, ...draft } = record;
    return { ...draft, check: checkId ? attemptSummary(this.submissionRecord(checkId)) : undefined };
  }
  drafts(actor: CommunityActor) {
    return {
      drafts: this.contributions()
        .filter(record => record.owner === actor.key)
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .map(record => this.privateDraft(record)),
    };
  }
  saveDraft(actor: CommunityActor, raw: unknown) {
    const {
      id,
      revision: version,
      title,
      description,
      topic,
      difficulty,
      hint,
      source,
      environment,
      prelude,
      statement,
      proof,
    } = parse(draftInput, raw, '题目字段无效。');
    const fields: PracticeFields = {
      title,
      description,
      topic,
      difficulty,
      hint,
      source,
      environment,
      prelude,
      statement,
      proof,
    };
    const updatedAt = this.iso();
    if (id) {
      const old = this.owned(actor, id, version ?? 0);
      if (old.status === 'withdrawn') fail(409, '这道题已经关闭。');
      if (old.status === 'published') {
        if (
          fields.environment !== old.environment ||
          fields.prelude !== old.prelude ||
          fields.statement !== old.statement ||
          fields.proof !== old.proof ||
          fields.difficulty !== old.difficulty ||
          fields.source !== old.source
        )
          fail(409, '已发布的目标、环境、来源、难度和证明不能修改。');
        this.requireFields(fields);
      }
      const record: Contribution = {
        ...old,
        ...fields,
        revision: old.revision + 1,
        updatedAt,
        checkId: old.status === 'draft' ? undefined : old.checkId,
      };
      this.storage.saveRecord(contributionPath(id), record);
      return { draft: this.privateDraft(record) };
    }
    const existing = this.contributions();
    if (existing.filter(record => record.owner === actor.key && record.status === 'draft').length >= 20)
      fail(429, '最多保留 20 份草稿。');
    const next = existing.reduce((highest, record) => Math.max(highest, Number(record.id.slice(1))), 1000) + 1;
    const record: Contribution = {
      ...fields,
      id: `P${next}`,
      revision: 1,
      status: 'draft',
      owner: actor.key,
      updatedAt,
    };
    if (next > 999999 || !this.storage.createRecord(contributionPath(record.id), record))
      fail(409, '题目编号冲突，请重试。');
    return { draft: this.privateDraft(record) };
  }
  private requireFields(fields: PracticeFields) {
    if (
      ![fields.title, fields.description, fields.source, fields.topic, fields.statement, fields.proof].every(value =>
        value.trim(),
      )
    )
      fail(400, '请补全标题、题意、主题、来源、目标和参考证明。');
    this.guardProblemText(fields.prelude, fields.statement);
  }
  checkDraft(actor: CommunityActor, id: string, raw: unknown) {
    const input = parse(z.object({ revision }).strict(), raw);
    const record = this.owned(actor, id, input.revision);
    if (record.status !== 'draft') fail(409, '这道题已经关闭。');
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    if (record.checkId && ['queued', 'checking'].includes(this.submissionRecord(record.checkId).status))
      return { draft: this.privateDraft(record) };
    this.requireFields(record);
    const exercise = buildExercise(practiceProblem(record), actor.key);
    const item = this.practiceSubmission(actor, exercise, record.proof, { reference: record.revision });
    const checking = { ...record, checkId: item.id };
    this.storage.saveRecord(contributionPath(id), checking);
    this.enqueue(actor, item);
    return { draft: this.privateDraft(checking) };
  }
  private checkedDraft(actor: CommunityActor, id: string, version: number) {
    this.requireProfile(actor);
    const record = this.owned(actor, id, version);
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    this.requireFields(record);
    const candidate = buildExercise(practiceProblem(record), actor.key);
    const check = record.checkId && this.submissionRecord(record.checkId);
    if (
      record.status !== 'draft' ||
      !check ||
      check.status !== 'accepted' ||
      check.owner !== actor.key ||
      check.taskId !== id ||
      check.practice?.reference !== record.revision ||
      check.practice.digest !== candidate.digest ||
      check.source !== wrapProof(candidate, record.proof)
    )
      fail(409, '请先通过当前版本的参考证明校验。');
    return { record, digest: candidate.digest };
  }
  publishDraft(actor: CommunityActor, id: string, raw: unknown) {
    const input = parse(z.object({ revision, acknowledged: z.literal(true) }).strict(), raw, '请确认有权发布这道题。');
    const { record } = this.checkedDraft(actor, id, input.revision);
    if (
      this.contributions().filter(
        entry =>
          entry.owner === actor.key &&
          !this.reserved.has(entry.id) &&
          entry.publishedAt &&
          Date.parse(entry.publishedAt) > this.now() - 86_400_000,
      ).length >= 3
    )
      fail(429, '每 24 小时最多发布 3 道社区练习题。');
    const now = this.iso();
    const published: Contribution = {
      ...record,
      status: 'published',
      publishedAt: now,
      updatedAt: now,
      revision: record.revision + 1,
    };
    this.storage.saveRecord(contributionPath(id), published);
    return { id };
  }
  scheduleContest(actor: CommunityActor, raw: unknown) {
    if (!actor.admin) fail(403, '只有管理员可以安排周赛。');
    const input = parse(contestInput, raw, '周赛设置无效。');
    const start = Date.parse(input.startsAt);
    const end = start + input.minutes * 60000;
    if (!Number.isFinite(start) || start <= this.now() || end > 253402300799999)
      fail(400, '开赛时间必须晚于当前时间。');
    const identity = (problem: { prelude?: string; statement: string }) =>
      `${problem.prelude ?? ''}\n${problem.statement}`.trim().replace(/\s+/gu, ' ');
    const used = new Set([
      ...lessons.map(identity),
      ...this.tasks().map(identity),
      ...this.contributions()
        .filter(record => record.status !== 'draft' || record.contestId)
        .map(identity),
    ]);
    const problems = input.problems.map(({ id, revision: version }) => {
      const { record, digest } = this.checkedDraft(actor, id, version);
      const key = identity(record);
      if (used.has(key)) fail(409, '请选择未公开且不重复的新题。');
      used.add(key);
      return { id, digest };
    });
    const id = `C${[...this.contests.values()].filter(contest => !contest.hosted).length + 1}`;
    const contest: Contest = {
      id,
      title: input.title,
      ratingVersion: input.rated ? 1 : undefined,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      owner: actor.key,
      problems,
    };
    return this.storeContest(contest);
  }
  private groupSummary(group: StoredGroup, actor: CommunityActor): GroupSummary | undefined {
    const invitation = group.invitations.find(entry => entry.key === actor.key);
    const role =
      group.owner === actor.key
        ? 'owner'
        : group.members.some(entry => entry.key === actor.key)
          ? 'member'
          : invitation
            ? 'invited'
            : undefined;
    if (role)
      return {
        id: group.id,
        name: group.name,
        host: this.who(group.owner)!,
        role,
        ...(role === 'invited' && invitation?.gap && { gapInvitation: invitation.gap }),
        ...(group.offer && { offer: group.offer }),
        ...(group.research ? { research: true as const } : {}),
      };
  }
  private reviewSource(group: StoredGroup, review: StoredReview) {
    if (
      review.response ||
      review.closed ||
      group.members.some(member => ratingPlayerId(member.key) === review.reviewer.id)
    )
      return;
    const question = this.researchQuestion(group, review.questionId);
    const lemma = question.board?.lemmas[review.number - 1];
    if (!lemma || lemma.versions.length !== review.version || question.manuscript?.publication) return;
    return lemma;
  }
  private reviewInvitation(group: StoredGroup, review: StoredReview, title: string): ExternalInvitation {
    return {
      groupId: group.id,
      host: this.who(group.owner)!,
      id: review.id,
      title,
      number: review.number,
      version: review.version,
    };
  }
  externalPacket(actor: CommunityActor, id: string, reviewId: string): ExternalPacket {
    const group = this.groups.get(id) ?? fail(404, '外审邀请已失效。');
    const review = group.externalReviews?.find(
      item => item.id === reviewId && item.reviewer.id === ratingPlayerId(actor.key),
    );
    if (!review) return fail(404, '外审邀请已失效。');
    const lemma = this.reviewSource(group, review) ?? fail(409, '外审邀请已失效。');
    let previous: ExternalPacket['previous'];
    if (review.recheckOf) {
      const source = group.externalReviews?.find(
        item =>
          item.id === review.recheckOf &&
          item.reviewer.id === review.reviewer.id &&
          item.questionId === review.questionId &&
          item.number === review.number &&
          item.version === review.version - 1,
      );
      const body = review.focusStep && routeSteps(lemma.versions[review.version - 2]!.body)[review.focusStep - 1];
      if (!source?.response || !review.focusStep || !body) return fail(409, '复查材料已失效。');
      previous = { version: source.version, step: review.focusStep, body, opinion: source.response.body };
    }
    return {
      ...this.reviewInvitation(group, review, lemma.title),
      ...(previous && { previous }),
      ...(review.focusStep && { focusStep: review.focusStep }),
      prompt: review.prompt,
      statement: lemma.statement,
      proof: lemma.versions.at(-1)!.body,
    };
  }
  respondExternal(actor: CommunityActor, id: string, reviewId: string, raw: unknown) {
    this.externalPacket(actor, id, reviewId);
    const input = parse(externalResponse, raw, '外审意见无效。');
    const group = structuredClone(this.groups.get(id)!);
    const review = group.externalReviews!.find(item => item.id === reviewId)!;
    if (input.action === 'decline') review.closed = 'declined';
    else {
      review.reviewer.name = this.requireProfile(actor).handle;
      review.response = { verdict: input.verdict, body: input.body, createdAt: this.iso() };
    }
    this.saveGroup(group);
    return { id: reviewId };
  }
  private requestExternal(group: StoredGroup, input: z.infer<typeof externalRequest>) {
    const question = this.researchQuestion(group, input.questionId);
    const lemma = question.board?.lemmas[input.number - 1];
    if (!lemma || lemma.versions.length !== input.version || question.manuscript?.publication)
      return fail(409, '引理有更新，请核对最新内容后重试。');
    if (input.focusStep && !routeSteps(lemma.versions[input.version - 1]!.body)[input.focusStep - 1])
      return fail(400, '请核对正式证明中的复核段落。');
    const key =
      this.storage.getRecord<{ owner: string }>(handlePath(input.handle))?.owner ??
      fail(404, '未找到受邀成员，请核对公开名称。');
    const reviewer = { id: ratingPlayerId(key), name: this.who(key)! };
    if (input.recipientId && input.recipientId !== reviewer.id) return fail(409, '邀请已失效。');
    if (input.recheckOf) {
      const correction = lemma.versions.at(-1)?.correction;
      const source = group.externalReviews?.find(item => item.id === input.recheckOf);
      if (
        !correction ||
        correction.reviewId !== input.recheckOf ||
        input.focusStep !== correction.step ||
        source?.response?.verdict !== 'dispute' ||
        source.reviewer.id !== reviewer.id ||
        source.questionId !== input.questionId ||
        source.number !== input.number ||
        source.version !== input.version - 1
      )
        return fail(409, '请核对原外审人和修订版本。');
    }
    const { involved, invited } = reviewExclusions(group, input.questionId, lemma);
    if (involved.has(reviewer.id)) return fail(409, '请选择未参与撰写的组外研究者。');
    const reviews = (group.externalReviews ??= []);
    if (reviews.length >= 200) return fail(409, '本组外审记录已满。');
    if (invited.has(reviewer.id)) return fail(409, '该研究者已受邀复核这个版本。');
    reviews.push({
      id: 'R' + crypto.randomBytes(12).toString('hex'),
      questionId: input.questionId,
      number: input.number,
      version: input.version,
      ...(input.recheckOf && { recheckOf: input.recheckOf }),
      ...(input.focusStep && { focusStep: input.focusStep }),
      prompt: input.prompt,
      createdAt: this.iso(),
      reviewer,
    });
  }
  private saveGroup(group: StoredGroup) {
    this.storage.saveRecord([...groupPath, group.id + '.json'], group);
    this.groups.set(group.id, group);
  }
  studyGroups(actor: CommunityActor) {
    const groups: GroupSummary[] = [];
    const externalInvitations: ExternalInvitation[] = [];
    const viewer = ratingPlayerId(actor.key);
    for (const group of this.groups.values()) {
      const summary = this.groupSummary(group, actor);
      if (summary) groups.push(summary);
      for (const review of group.externalReviews ?? []) {
        if (review.reviewer.id !== viewer) continue;
        const lemma = this.reviewSource(group, review);
        if (lemma) externalInvitations.push(this.reviewInvitation(group, review, lemma.title));
      }
    }
    return {
      groups,
      handle: this.profile(actor.key)?.handle,
      ...(externalInvitations.length && { externalInvitations }),
    };
  }
  private availablePeer(steps: ProofStep[], target: ProofStep, recipientId: string, checkId?: string) {
    if (proofAuthor(target, recipientId) || target.check?.id !== checkId) return false;
    if (!target.check) return true;
    return (
      canClaimCheck(target, recipientId) &&
      !target.check.participants.some(person => person.id === recipientId) &&
      !steps.some(
        step => step.body && step.author.id === recipientId && step.parentId === target.id && step.checkId === checkId,
      )
    );
  }
  private publicEvidence(source: NonNullable<NonNullable<GroupSummary['offer']>['source']>, recipientId: string) {
    const steps = this.storage.getRecord<StoredProofStep[]>(proofPath(source.problemId)) ?? [];
    const step = steps.find(item => item.id === source.stepId);
    if (!step || !reviewable(step) || currentProofSteps(steps).get(step.originalId ?? step.id) !== step.id)
      return false;
    return source.review
      ? step.reviews?.some(review => review.author.id === recipientId && review.body.trim())
      : proofAuthor(step, recipientId);
  }
  private prepareOffer(actor: CommunityActor, input: NonNullable<z.infer<typeof groupCreate>['offer']>) {
    const { problemId, stepId, evidenceId, recipientId, checkId, message, cross } = input;
    const { steps } = this.publicProof(problemId);
    const current = (id: string) => steps.find(item => item.id === id && item.body && !item.supersededBy);
    const target = current(stepId);
    const source = cross && { problemId: cross.problemId, review: cross.review, stepId: evidenceId, checkId };
    const key = this.memberKeys.get(recipientId);
    if (
      !key ||
      key === actor.key ||
      !target ||
      !this.availablePeer(steps, target, recipientId, checkId) ||
      (source
        ? source.problemId === problemId || !this.publicEvidence(source, recipientId)
        : current(evidenceId)?.author.id !== recipientId)
    ) {
      return fail(409, '邀请已失效。');
    }
    for (const group of this.groups.values()) {
      if (
        group.offer?.problemId === problemId &&
        group.offer.stepId === stepId &&
        group.owner === actor.key &&
        group.offer.recipientId === recipientId &&
        group.offer.status !== 'withdrawn'
      ) {
        return fail(409, '成员已加入或已受邀。');
      }
    }
    const offer: NonNullable<GroupSummary['offer']> = {
      problemId,
      stepId,
      ...(source && { source }),
      message,
      number: steps.indexOf(target) + 1,
      recipient: this.who(key)!,
      recipientId,
      status: 'pending',
    };
    return { offer, invitations: [{ key, createdAt: this.iso(), id: 'n' + crypto.randomBytes(12).toString('hex') }] };
  }
  createGroup(actor: CommunityActor, raw: unknown) {
    this.requireProfile(actor);
    const { name, research, offer } = parse(groupCreate, raw, '小组设置无效。');
    if (offer && !research) fail(400, '小组设置无效。');
    if (
      [...this.groups.values()].filter(
        group => group.owner === actor.key && group.offer?.status !== 'withdrawn' && group.offer?.status !== 'declined',
      ).length >= 10
    )
      fail(409, '最多创建 10 个小组。');
    const id = `G${crypto.randomBytes(8).toString('hex')}`;
    const group: StoredGroup = {
      research,
      id,
      name,
      owner: actor.key,
      members: [{ key: actor.key, sharing: false }],
      invitations: [],
      sheets: [],
      ...(offer && this.prepareOffer(actor, offer)),
    };
    if (!this.storage.createRecord([...groupPath, `${id}.json`], group)) fail(409, '小组设置无效。');
    this.groups.set(id, group);
    return { id };
  }
  researchInbox(actor: CommunityActor) {
    if (!actor.account) fail(401, '请先登录。');
    return this.storage.listRecords(readingDirectory(actor)).flatMap(file => {
      const id = /^problem-([a-z0-9][a-z0-9-]{0,95})\.json$/u.exec(file)?.[1];
      if (!id) return [];
      const proof = this.publicProof(id, actor);
      const reading = new Map(Object.entries(proof.reading ?? {}).map(([root, seen]) => [root, new Set(seen)]));
      return proofInboxRoutes(id, proof.steps, reading);
    });
  }
  private lemmaResolver(viewer?: string) {
    const cache = new Map<string, { steps: StoredProofStep[]; latest: Map<string, string> }>();
    return ({ problemId, stepId }: LemmaUse): LemmaOrigin => {
      let entry = cache.get(problemId);
      if (!entry) {
        const steps = this.storage.getRecord<StoredProofStep[]>(proofPath(problemId)) ?? [];
        entry = { steps, latest: currentProofSteps(steps) };
        cache.set(problemId, entry);
      }
      const index = entry.steps.findIndex(item => item.id === stepId);
      const step = entry.steps[index];
      if (!step?.body || step.kind !== 'lemma') return { status: 'withdrawn' };
      const latestId = entry.latest.get(step.originalId ?? step.id);
      return {
        status: latestId === stepId ? 'current' : 'revised',
        latestId,
        number: index + 1,
        author: step.author,
        mine: proofAuthor(step, viewer),
      };
    };
  }
  private *publicProofRecords() {
    for (const file of this.storage.listRecords(['community', 'public-proofs'])) {
      const problemId = /^problem-([a-z0-9][a-z0-9-]{0,95})\.json$/u.exec(file)?.[1];
      if (!problemId) continue;
      const steps = this.storage.getRecord<StoredProofStep[]>(proofPath(problemId)) ?? [];
      yield { problemId, steps, current: currentProofSteps(steps) };
    }
  }
  lemmaIndex() {
    const result: { problemId: string; count: number }[] = [];
    for (const { problemId, steps, current } of this.publicProofRecords()) {
      const count = steps.filter(
        step => step.body && step.kind === 'lemma' && current.get(step.originalId ?? step.id) === step.id,
      ).length;
      if (count) result.push({ problemId, count });
    }
    return result;
  }
  private alertNetwork?: { until: number; graph: ReturnType<typeof impactNetwork> };
  lemmaAlerts(actor: CommunityActor, raw?: unknown): LemmaAlert[] {
    if (!actor.account) fail(401, '请先登录。');
    const input = raw === undefined ? undefined : parse(lemmaAlertAction, raw, '请选择有效的引理变更。');
    const viewer = ratingPlayerId(actor.key);
    const path = ['community', 'people', actor.key, 'lemma-alert-reads.json'];
    const seen = new Set(this.storage.getRecord<string[]>(path) ?? []);
    if (input || !this.alertNetwork || this.alertNetwork.until <= this.now()) {
      this.alertNetwork = { until: this.now() + 20000, graph: impactNetwork(this.lemmaImpact()) };
    }
    const { graph } = this.alertNetwork;
    const notices: LemmaAlert[] = [];
    for (const origin of graph.origins) {
      if (origin.status === 'current') continue;
      const { problemId, stepId, number, status, latestId } = origin;
      const id = crypto
        .createHash('sha256')
        .update([problemId, stepId, status, latestId].join(':'))
        .digest('hex')
        .slice(0, 32);
      const view = graph.trace(origin);
      const targets: LemmaAlert['targets'] = [];
      for (const step of view.targets) {
        const role = step.authors.some(person => person.id === viewer)
          ? 'author'
          : step.checkers?.some(person => person.id === viewer)
            ? 'checker'
            : step.reviewers?.some(person => person.id === viewer)
              ? 'reviewer'
              : undefined;
        if (!role) continue;
        const chain = view.pathTo(step);
        const first = chain[1]!;
        targets.push({
          problemId: step.problemId,
          stepId: step.stepId,
          number: step.number,
          excerpt: step.excerpt,
          checkers: step.checkers,
          role,
          distance: chain.length - 1,
          direct: { problemId: first.problemId, stepId: first.stepId, number: first.number },
          assumption: first.citation?.pending,
        });
      }
      if (targets.length)
        notices.push({ id, source: { problemId, stepId, number, status, latestId }, targets, read: seen.has(id) });
    }
    if (input) {
      const notice = notices.find(item => item.id === input.id) ?? fail(409, '引用关系已变化，请刷新后再试。');
      if (input.action === 'requestCheck') {
        const target =
          notice.targets.find(item => item.stepId === input.stepId && item.problemId === input.problemId) ??
          fail(409, '这条推导已不在受影响的范围。');
        if (target.checkers) fail(409, '这一步已有复核邀请。');
        this.changeProof(actor, target.problemId, { action: 'requestCheck', id: target.stepId, body: input.body });
        target.checkers = [];
      }
      notice.read = true;
      this.storage.saveRecord(
        path,
        notices.filter(item => item.read).map(item => item.id),
      );
    }
    return notices.sort((left, right) => Number(left.read) - Number(right.read));
  }
  lemmaImpact(): LemmaImpactNode[] {
    const records = new Map<
      string,
      { problemId: string; step: StoredProofStep; number: number; latestId?: string; completed: Set<string> }
    >();
    const next = new Map<string, string[]>();
    const included = new Set<string>();
    for (const { problemId, steps, current } of this.publicProofRecords()) {
      const completed = new Set<string>();
      for (const [index, step] of steps.entries()) {
        const key = problemId + '/' + step.id;
        const latestId = current.get(step.originalId ?? step.id);
        records.set(key, { problemId, step, number: index + 1, latestId, completed });
        if (!step.body || latestId !== step.id) continue;
        if (step.checkId) completed.add(step.checkId + '/' + step.author.id);
        if (step.lemmaUse) {
          included.add(step.lemmaUse.problemId + '/' + step.lemmaUse.stepId);
          included.add(key);
        }
        for (const id of step.dependsOn ?? []) {
          const parent = problemId + '/' + id;
          const children = next.get(parent) ?? [];
          children.push(key);
          next.set(parent, children);
        }
      }
    }
    const result: LemmaImpactNode[] = [];
    for (const key of included) {
      const record = records.get(key);
      if (!record) continue;
      const { problemId, step, number, latestId, completed } = record;
      const status = !step.body ? 'withdrawn' : latestId === step.id ? 'current' : 'revised';
      const node: LemmaImpactNode = { problemId, stepId: step.id, number, status, authors: [], excerpt: '' };
      result.push(node);
      if (status === 'withdrawn') continue;
      node.authors = step.joint ? [step.author, step.joint.coauthor] : [step.author];
      node.excerpt = (step.title || step.body).slice(0, 320);
      if (status === 'revised') {
        node.latestId = latestId;
        continue;
      }
      for (const child of next.get(key) ?? []) included.add(child);
      if (step.check) {
        const checkId = step.check.id;
        node.checkers = step.check.participants.filter(person => !completed.has(checkId + '/' + person.id));
      }
      if (step.reviews?.length) node.reviewers = step.reviews.map(review => review.author);
      if (step.dependsOn) node.dependsOn = step.dependsOn;
      if (step.lemmaUse) {
        const { problemId: source, stepId, conditions } = step.lemmaUse;
        node.citation = {
          problemId: source,
          stepId,
          total: conditions.length,
          checked: conditions.filter(item => item.checked).length,
          pending: conditions.find(item => !item.checked)?.assumption,
        };
      }
    }
    return result;
  }
  publicProof(id: string, actor?: CommunityActor): PublicProof {
    const records = this.storage.getRecord<StoredProofStep[]>(proofPath(id)) ?? [];
    const current = currentProofSteps(records);
    const viewer = actor && ratingPlayerId(actor.key);
    const resolveLemma = this.lemmaResolver(viewer);
    const reports = this.storage.getRecord<ResearchReport[]>(reportsPath(id));
    return {
      ...(reports?.length && { reports, ...(actor?.account && { viewerId: viewer }) }),
      ...(actor?.account && { reading: this.storage.getRecord<ProofReading>(readingPath(actor, id)) ?? {} }),
      handle: actor && this.profile(actor.key)?.handle,
      steps: records.map(record => {
        const { supporters, reviews, check, annotations, ...step } = record;
        const mine = !!step.body && proofAuthor(step, viewer);
        const latest = current.get(step.originalId ?? step.id);
        const claimed = !!check?.participants.some(person => person.id === viewer);
        return {
          ...step,
          ...(step.lemmaUse && { lemmaOrigin: resolveLemma(step.lemmaUse) }),
          check: check && {
            ...check,
            claimed,
            canClaim: !!viewer && !claimed && latest === step.id && canClaimCheck(record, viewer),
            canClose: viewer === check.author.id || !!actor?.admin,
          },
          supersededBy: latest === step.id ? undefined : latest,
          premiseChecks: step.premiseChecks?.map(note => ({
            ...note,
            replies: note.replies?.map(reply => ({
              ...reply,
              mine: viewer === reply.author.id,
              canWithdraw: viewer === reply.author.id || !!actor?.admin,
            })),
          })),
          mine,
          canReview: !!actor && !mine && latest === step.id && reviewable(record),
          annotations: annotations?.map(note => ({
            ...note,
            mine: viewer === note.author.id,
            canWithdraw: viewer === note.author.id || !!actor?.admin,
          })),
          reviews: reviews?.map(review => ({
            ...review,
            mine: viewer === review.author.id,
            canWithdraw: viewer === review.author.id || !!actor?.admin,
          })),
          canWithdraw: !!step.body && (mine || !!actor?.admin),
          helpful: supporters.length,
          endorsed: !!viewer && supporters.includes(viewer),
        };
      }),
    };
  }
  bulletinEditions(problem: string, root: string): BulletinEdition[] {
    const directory = bulletinPath(problem, root);
    return this.storage
      .listRecords(directory)
      .flatMap(file => {
        const match = /^(\d{13})-([a-f0-9]{16})\.json$/u.exec(file);
        return match ? [{ id: match[2]!, createdAt: new Date(Number(match[1])).toISOString() }] : [];
      })
      .reverse();
  }

  readBulletin(problem: string, root: string, id: string): BulletinArchive {
    const stamp = this.bulletinEditions(problem, root).find(item => item.id === id) ?? fail(404, '未找到这期公报。');
    const path = [...bulletinPath(problem, root), `${Date.parse(stamp.createdAt)}-${stamp.id}.json`];
    const steps = this.storage.getRecord<ProofStep[]>(path);
    if (!steps || !visibleBulletin(steps, this.publicProof(problem).steps))
      return fail(410, '这期公报涉及已撤回的内容，无法查看。');
    return { ...stamp, steps };
  }

  archiveBulletin(actor: CommunityActor, problem: string, root: string, raw: unknown): BulletinEdition {
    if (!actor.account) fail(401, '请先登录。');
    const input = parse(archiveBulletin, raw, '公报版本无效。');
    const directory = bulletinPath(problem, root);
    const steps = bulletinSource(this.publicProof(problem).steps, root) ?? fail(404, '未找到有效的研究路线。');
    const source = bulletinSourceText(steps);
    const id = crypto.createHash('sha256').update(source).digest('hex').slice(0, 16);
    if (input.source !== id) fail(409, '讨论已有变化，请刷新公报后再归档。');
    const editions = this.bulletinEditions(problem, root);
    const existing = editions.find(item => item.id === id);
    if (existing) return existing;
    if (editions.length >= 100 || Buffer.byteLength(source) > 2000000) fail(409, '这条路线的公报已达归档上限。');
    this.reserveProofPost(actor);
    const timestamp = Math.max(this.now(), editions.length ? Date.parse(editions[0]!.createdAt) + 1 : 0);
    this.storage.saveRecord([...directory, `${timestamp}-${id}.json`], steps, true);
    return { id, createdAt: new Date(timestamp).toISOString() };
  }

  private reserveProofPost(actor: CommunityActor) {
    const quota = ['community', 'people', actor.key, 'public-proof-window.json'];
    const now = this.now();
    const recent = (this.storage.getRecord<number[]>(quota) ?? []).filter(at => at > now - 3600000);
    if (recent.length >= 20) fail(429, '每小时最多发布 20 条共证记录。');
    this.storage.saveRecord(quota, [...recent, now]);
  }

  private changeReport(actor: CommunityActor, id: string, raw: unknown): PublicProof {
    if (!actor.account) fail(401, '请先登录。');
    const parsed = reportAction.safeParse(raw);
    if (!parsed.success) return fail(400, '报告或评阅内容无效。');
    const input = parsed.data;
    const records = this.storage.getRecord<StoredProofStep[]>(proofPath(id)) ?? [];
    const path = reportsPath(id);
    const reports = this.storage.getRecord<ResearchReport[]>(path) ?? [];
    const author = { id: ratingPlayerId(actor.key), name: this.requireProfile(actor).handle };
    const createdAt = this.iso();
    const identifier = (prefix: string) => prefix + crypto.randomBytes(8).toString('hex');
    const reserve = () => {
      const count = reports.reduce(
        (total, report) => total + report.editions.reduce((size, edition) => size + 1 + edition.feedback.length, 0),
        0,
      );
      if (count >= 250) fail(409, '本题报告与评阅记录已达上限。');
      this.reserveProofPost(actor);
    };
    if (input.action === 'publishReport') {
      validateReportSelection(records, input.picks);
      reserve();
      reports.push({
        id: identifier('r'),
        title: input.title,
        editor: author,
        editions: [{ id: identifier('v'), author, createdAt, body: input.body, picks: input.picks, feedback: [] }],
      });
    } else {
      const report = reports.find(item => item.id === input.reportId) ?? fail(404, '报告不存在。');
      const edition = report.editions.find(item => item.id === input.editionId) ?? fail(404, '报告版本不存在。');
      const editor = report.editor.id === author.id;
      if (input.action !== 'withdrawReportFeedback' && edition !== report.editions.at(-1)) {
        fail(409, '报告已有新版，请在最新版本上评阅。');
      }
      if (input.action === 'reviewReport' || input.action === 'proposeReport') {
        if (editor) fail(403, '编者不能评阅自己的报告。');
        if (input.action === 'proposeReport') {
          validateReportSelection(records, input.picks);
          if (
            input.picks.length === edition.picks.length &&
            input.picks.every((pick, index) => pick.sectionId === edition.picks[index]?.sectionId)
          ) {
            fail(400, '请先修改篇目或顺序。');
          }
          if (
            edition.feedback.some(item => item.author.id === author.id && item.kind === 'revision' && !item.decision)
          ) {
            fail(409, '本版已有你的待处理修订。');
          }
        }
        reserve();
        edition.feedback.push({
          id: identifier('f'),
          author,
          createdAt,
          body: input.body,
          ...(input.action === 'proposeReport'
            ? { kind: 'revision' as const, picks: input.picks }
            : { kind: input.kind }),
        });
      } else {
        const item = edition.feedback.find(entry => entry.id === input.feedbackId) ?? fail(404, '评阅记录不存在。');
        if (item.decision) fail(409, '修订已经处理。');
        if (input.action === 'withdrawReportFeedback') {
          if (item.author.id !== author.id && !actor.admin) fail(403, '无权撤回这条评阅。');
          edition.feedback = edition.feedback.filter(entry => entry !== item);
        } else {
          if (!editor) fail(403, '只有报告编者可以处理修订。');
          if (!item.picks || item.kind !== 'revision') return fail(400, '请选择修订提议。');
          if (input.decision === 'accepted') {
            validateReportSelection(records, item.picks);
            reserve();
            report.editions.push({
              id: identifier('v'),
              author: item.author,
              createdAt,
              body: item.body,
              picks: item.picks,
              feedback: [],
              proposalId: item.id,
            });
          }
          item.decision = input.decision;
        }
      }
    }
    this.storage.saveRecord(path, reports);
    return this.publicProof(id, actor);
  }

  changeProof(actor: CommunityActor, id: string, raw: unknown): PublicProof {
    if (
      raw &&
      typeof raw === 'object' &&
      'action' in raw &&
      typeof raw.action === 'string' &&
      raw.action.includes('Report')
    ) {
      return this.changeReport(actor, id, raw);
    }
    const input = parse(proofAction, raw, '共证内容或操作无效。');
    const path = proofPath(id);
    const records = this.storage.getRecord<StoredProofStep[]>(path) ?? [];
    if (input.action === 'followRoutes' || input.action === 'unfollowRoute' || input.action === 'markRead') {
      if (!actor.account) fail(401, '请先登录。');
      const target = readingPath(actor, id);
      const previous = this.storage.getRecord<ProofReading>(target) ?? {};
      const next = updateProofReading(records, previous, input);
      if (Object.keys(next).length) this.storage.saveRecord(target, next);
      else if (Object.keys(previous).length) this.storage.deleteRecord(target);
      return this.publicProof(id, actor);
    }
    const requireCurrent = (step: StoredProofStep) => {
      if (currentProofSteps(records).get(step.originalId ?? step.id) !== step.id) {
        fail(409, '这一步已有新版，请先查看最新推导。');
      }
    };
    const viewer = ratingPlayerId(actor.key);
    const findStep = (stepId: string) =>
      records.find(step => step.id === stepId && step.body) ?? fail(404, '该步骤不存在或已撤回。');
    const unlinkObjections = (stepId: string, authorId?: string) => {
      for (const step of records) {
        const links = step.respondsTo;
        if (links?.stepId !== stepId) continue;
        links.objections = links.objections.filter(ref => authorId && ref.authorId !== authorId);
        if (!links.objections.length) delete step.respondsTo;
      }
    };
    const unlinkAnnotations = (stepId: string, noteId?: string) => {
      for (const step of records) {
        const adoption = step.adopts;
        if (adoption?.stepId !== stepId) continue;
        adoption.annotationIds = adoption.annotationIds.filter(id => noteId && id !== noteId);
        if (adoption.checks) {
          adoption.checks = adoption.checks.filter(item => item.annotationId !== noteId);
          if (!adoption.checks.length) delete adoption.checks;
        }
        if (!adoption.annotationIds.length) delete step.adopts;
      }
    };
    const findCheck = (step: StoredProofStep, checkId: string) => {
      requireCurrent(step);
      if (step.check?.id !== checkId) return fail(409, '复核邀请已变更，请刷新后再试。');
      return step.check;
    };
    const reservePost = () => this.reserveProofPost(actor);
    const unlinkGapReply = (reply: StoredProofStep) => {
      const parent = reply.parentId && records.find(item => item.id === reply.parentId);
      if (parent && parent.gapResolution?.replyId === reply.id) delete parent.gapResolution;
    };
    if (input.action === 'checkPremises') {
      const step = findStep(input.id);
      requireCurrent(step);
      if (!proofAuthor(step, viewer)) fail(403, '只有推导作者可以发布前提复核说明。');
      const live = this.publicProof(id).steps;
      const byId = new Map(live.map(item => [item.id, item]));
      const argument = byId.get(step.id)!;
      const issues = premiseIssues(argument, byId);
      const source = crypto
        .createHash('sha256')
        .update(premiseCheckSource(argument, issues))
        .digest('hex')
        .slice(0, 16);
      if (!issues.length || source !== input.source || currentPremiseCheck(argument, issues)) {
        fail(409, '前提或复核记录已变更，请刷新后再试。');
      }
      if ((step.premiseChecks?.length ?? 0) >= 20) fail(409, '本步复核说明已达上限，请修订推导。');
      const { handle } = this.requireProfile(actor);
      reservePost();
      (step.premiseChecks ??= []).push({
        id: `p${crypto.randomBytes(8).toString('hex')}`,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        body: input.body,
        issues,
      });
    } else if (input.action === 'createSubproblem' || input.action === 'createReviewBranch') {
      const parent = findStep(input.id);
      requireCurrent(parent);
      const steps = this.publicProof(id).steps;
      const byId = new Map(steps.map(item => [item.id, item]));
      const live = byId.get(parent.id)!;
      let origin: Pick<ProofStep, 'subproblem' | 'reviewBranch'>;
      if (input.action === 'createReviewBranch') {
        const { checkId, condition, direction, findingId } = input;
        findCheck(parent, checkId);
        const row = checkMatrix(live, steps).rows[condition];
        if (!row?.entries.some(({ result, opinion }) => result.id === findingId && opinion.verdict !== 'supports')) {
          fail(409, '复核意见已变化，请重新核对这项条件。');
        }
        if (
          records.some(
            item =>
              item.body &&
              item.parentId === parent.id &&
              item.reviewBranch?.checkId === checkId &&
              item.reviewBranch.condition === condition &&
              item.reviewBranch.direction === direction,
          )
        ) {
          fail(409, '这个方向已有研究分支，请刷新后加入讨论。');
        }
        origin = { reviewBranch: { checkId, condition, direction, findingId } };
      } else {
        const note = currentPremiseCheck(live, premiseIssues(live, byId));
        const reply = note?.replies?.find(item => item.id === input.replyId);
        if (!note || note.id !== input.checkId || reply?.verdict !== 'concern' || !reply.condition) {
          return fail(409, '这条分歧已变更，请重新核对原推导。');
        }
        if (records.some(item => item.body && item.subproblem?.replyId === reply.id)) {
          fail(409, '这条分歧已有研究子问题，请刷新后查看。');
        }
        origin = { subproblem: { checkId: note.id, replyId: reply.id, premiseId: reply.premiseId } };
      }
      if (records.length >= 500) fail(409, '本题共证记录已达上限。');
      const { handle } = this.requireProfile(actor);
      reservePost();
      records.push({
        id: `s${crypto.randomBytes(8).toString('hex')}`,
        kind: 'gap',
        parentId: parent.id,
        taskId: parent.taskId,
        ...origin,
        title: input.title,
        body: input.body,
        reference: input.reference || undefined,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        supporters: [],
      });
    } else if (input.action === 'replyPremiseCheck' || input.action === 'withdrawPremiseReply') {
      const step = findStep(input.id);
      const note = step.premiseChecks?.find(item => item.id === input.checkId);
      if (!note) return fail(409, '前提或复核记录已变更，请刷新后再试。');
      if (input.action === 'withdrawPremiseReply') {
        const reply = note.replies?.find(item => item.id === input.replyId);
        if (!reply) return fail(409, '这条同行回应已撤回。');
        if (!actor.admin && reply.author.id !== viewer) fail(403, '无权删除这条内容。');
        note.replies = note.replies!.filter(item => item.id !== reply.id);
        if (!note.replies.length) delete note.replies;
      } else {
        requireCurrent(step);
        if (proofAuthor(step, viewer)) fail(403, '不能回应自己的复核说明。');
        const byId = new Map(this.publicProof(id).steps.map(item => [item.id, item]));
        const live = byId.get(step.id)!;
        const current = currentPremiseCheck(live, premiseIssues(live, byId));
        if (current?.id !== note.id || !note.issues.some(issue => issue.id === input.premiseId)) {
          fail(409, '前提或复核记录已变更，请刷新后再试。');
        }
        if ((input.verdict === 'concern') !== !!input.condition) fail(400, '请为仍有分歧的前提写明条件。');
        if (note.replies?.some(reply => reply.premiseId === input.premiseId && reply.author.id === viewer)) {
          fail(409, '你已回应这个前提，请先撤回原回应。');
        }
        if ((note.replies?.length ?? 0) >= 100) fail(409, '这条复核说明的回应已达上限。');
        const { handle } = this.requireProfile(actor);
        reservePost();
        (note.replies ??= []).push({
          id: `f${crypto.randomBytes(8).toString('hex')}`,
          author: { id: viewer, name: handle },
          createdAt: this.iso(),
          premiseId: input.premiseId,
          verdict: input.verdict,
          condition: input.condition,
          body: input.body,
        });
      }
    } else if (input.action === 'withdrawPremiseCheck') {
      const step = findStep(input.id);
      if (!actor.admin && step.author.id !== viewer) fail(403, '无权删除这条内容。');
      if (!step.premiseChecks?.some(item => item.id === input.checkId)) {
        fail(409, '前提或复核记录已变更，请刷新后再试。');
      }
      step.premiseChecks = step.premiseChecks!.filter(item => item.id !== input.checkId);
      if (!step.premiseChecks.length) delete step.premiseChecks;
    } else if (input.action === 'resolveGap' || input.action === 'reopenGap') {
      const gap = findStep(input.id);
      if (gap.kind !== 'gap') fail(400, '请选择论证缺口。');
      if (input.action === 'reopenGap') {
        if (!actor.admin && gap.author.id !== viewer) fail(403, '无权删除这条内容。');
        if (gap.gapResolution?.id !== input.resolutionId) fail(409, '缺口确认已变更，请刷新后再试。');
        delete gap.gapResolution;
      } else {
        if (gap.author.id !== viewer) fail(403, '只有缺口提出者可以确认回应。');
        if (gap.gapResolution) fail(409, '缺口确认已变更，请刷新后再试。');
        const reply = findStep(input.replyId);
        if (reply.parentId !== gap.id || reply.kind === 'gap')
          fail(400, '请选择本缺口下的直接回应，不能选择另一条缺口。');
        requireCurrent(reply);
        const { handle } = this.requireProfile(actor);
        reservePost();
        gap.gapResolution = {
          id: `g${crypto.randomBytes(8).toString('hex')}`,
          author: { id: viewer, name: handle },
          createdAt: this.iso(),
          replyId: reply.id,
          body: input.body,
        };
      }
    } else if (input.action === 'withdraw') {
      const step = findStep(input.id);
      if (!actor.admin && !proofAuthor(step, viewer)) fail(403, '无权删除这条内容。');
      unlinkGapReply(step);
      delete step.gapResolution;
      step.body = '';
      delete step.joint;
      delete step.subproblem;
      delete step.reviewBranch;
      delete step.branchCitations;
      delete step.premiseChecks;
      delete step.annotations;
      delete step.adopts;
      unlinkAnnotations(step.id);
      delete step.check;
      delete step.checkId;
      delete step.checkOpinions;
      delete step.reviews;
      delete step.respondsTo;
      unlinkObjections(step.id);
      delete step.changeSummary;
      delete step.dependsOn;
      delete step.lemmaUse;
      delete step.reference;
      delete step.title;
      step.author = { id: '', name: '' };
      step.supporters = [];
    } else if (input.action === 'annotate') {
      const { handle } = this.requireProfile(actor);
      const step = findStep(input.id);
      requireCurrent(step);
      const { start, end } = input;
      if (step.kind === 'gap' || proofQuote(step.body, { start, end }) !== input.quote) {
        fail(400, '请在同一段手稿中重新选取原文。');
      }
      if (
        (step.annotations?.length ?? 0) >= 50 ||
        records.reduce((total, item) => total + (item.annotations?.length ?? 0), 0) >= 1000
      ) {
        fail(409, '手稿批注已达上限。');
      }
      reservePost();
      (step.annotations ??= []).push({
        id: `n${crypto.randomBytes(8).toString('hex')}`,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        start,
        end,
        intent: input.intent,
        body: input.body,
        reference: input.reference || undefined,
      });
    } else if (input.action === 'recheckAnnotation' || input.action === 'withdrawAnnotationCheck') {
      const revision = findStep(input.id);
      const adoption = revision.adopts;
      if (!adoption?.annotationIds.includes(input.annotationId)) return fail(409, '该版本未采纳这条批注。');
      const previous = findStep(adoption.stepId);
      const note = previous.annotations?.find(item => item.id === input.annotationId);
      if (!note) return fail(404, '批注不存在或已撤回。');
      const existing = adoption.checks?.find(item => item.annotationId === note.id);
      if (input.action === 'withdrawAnnotationCheck') {
        if (existing?.id !== input.checkId) fail(409, '批注复核已变更，请刷新后再试。');
        if (!actor.admin && note.author.id !== viewer) fail(403, '无权删除这条内容。');
        adoption.checks = adoption.checks?.filter(item => item !== existing);
        if (!adoption.checks?.length) delete adoption.checks;
      } else {
        requireCurrent(revision);
        if (note.author.id !== viewer) fail(403, '只有原批注者可以复核这条批注。');
        if (existing) fail(409, '批注复核已变更，请刷新后再试。');
        const { handle } = this.requireProfile(actor);
        reservePost();
        (adoption.checks ??= []).push({
          id: `v${crypto.randomBytes(8).toString('hex')}`,
          annotationId: note.id,
          decision: input.decision,
          body: input.body,
          reference: input.reference || undefined,
          createdAt: this.iso(),
          author: { id: viewer, name: handle },
        });
      }
    } else if (
      input.action === 'withdrawAnnotation' ||
      input.action === 'respondAnnotation' ||
      input.action === 'withdrawAnnotationResponse'
    ) {
      const step = findStep(input.id);
      const note = step.annotations?.find(item => item.id === input.annotationId);
      if (!note) return fail(404, '批注不存在或已撤回。');
      if (input.action === 'withdrawAnnotation') {
        if (!actor.admin && note.author.id !== viewer) fail(403, '无权删除这条内容。');
        step.annotations = step.annotations?.filter(item => item !== note);
        unlinkAnnotations(step.id, note.id);
      } else if (input.action === 'withdrawAnnotationResponse') {
        if (note.response?.id !== input.responseId) fail(409, '批注回应已变更，请刷新后再试。');
        if (!actor.admin && step.author.id !== viewer) fail(403, '无权删除这条内容。');
        delete note.response;
      } else {
        if (!proofAuthor(step, viewer)) fail(403, '只有本段作者可以回应批注。');
        requireCurrent(step);
        if (note.response) fail(409, '批注回应已变更，请刷新后再试。');
        const { handle } = this.requireProfile(actor);
        reservePost();
        note.response = {
          id: `a${crypto.randomBytes(8).toString('hex')}`,
          annotationId: note.id,
          author: { id: viewer, name: handle },
          createdAt: this.iso(),
          body: input.body,
          reference: input.reference || undefined,
        };
      }
    } else if (input.action === 'requestCheck') {
      const { handle } = this.requireProfile(actor);
      const step = findStep(input.id);
      requireCurrent(step);
      if (step.kind === 'reference') fail(400, '请针对推导或缺口发起复核。');
      if (step.check) fail(409, '这一步已有复核邀请。');
      reservePost();
      step.check = {
        id: `c${crypto.randomBytes(8).toString('hex')}`,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        body: input.body,
        participants: [],
      };
    } else if (input.action === 'claimCheck' || input.action === 'leaveCheck' || input.action === 'closeCheck') {
      const step = findStep(input.id);
      const check = findCheck(step, input.checkId);
      if (input.action === 'closeCheck') {
        if (!actor.admin && check.author.id !== viewer) fail(403, '只有发起人可以结束复核邀请。');
        delete step.check;
      } else if (input.action === 'leaveCheck') {
        check.participants = check.participants.filter(person => person.id !== viewer);
      } else {
        const { handle } = this.requireProfile(actor);
        if (!canClaimCheck(step, viewer)) fail(403, '请由原作者与发起人以外的研究者独立复核。');
        if (!check.participants.some(person => person.id === viewer)) {
          if (check.participants.length >= 20) fail(409, '本次复核已有 20 人认领。');
          reservePost();
          check.participants.push({ id: viewer, name: handle });
        }
      }
    } else if (input.action === 'helpful') {
      const step = findStep(input.id);
      if (proofAuthor(step, viewer)) fail(403, '不能给自己的内容点赞或举报。');
      const supporters = new Set(step.supporters);
      if (input.enabled) supporters.add(viewer);
      else supporters.delete(viewer);
      step.supporters = [...supporters];
    } else if (input.action === 'reviewExchange') {
      const step = findStep(input.id);
      requireCurrent(step);
      const review = step.reviews?.find(item => item.author.id === input.authorId);
      if (!review || review.verdict === 'sound' || review.verdict === 'resolved')
        return fail(409, '该质疑已撤回或变更。');
      const answering = input.outcome === 'response';
      if (answering ? !proofAuthor(step, viewer) : viewer !== review.author.id)
        fail(403, '只有推导作者和原评议人可参与这轮复核。');
      const last = review.exchange?.at(-1);
      if (
        reviewCursor(review) !== input.after ||
        last?.outcome === 'resolved' ||
        answering === (last?.outcome === 'response')
      ) {
        fail(409, '评议进度已变更，请刷新后再试。');
      }
      const count = records.reduce(
        (total, item) => total + (item.reviews?.reduce((sum, entry) => sum + (entry.exchange?.length ?? 0), 0) ?? 0),
        0,
      );
      if (count >= 1000) fail(409, '本题评议讨论已达上限。');
      const { handle } = this.requireProfile(actor);
      reservePost();
      (review.exchange ??= []).push({
        id: `e${crypto.randomBytes(8).toString('hex')}`,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        outcome: input.outcome,
        body: input.body,
        reference: input.reference || undefined,
      });
    } else if (input.action === 'review' || input.action === 'recheckRevision') {
      const { handle } = this.requireProfile(actor);
      const step = findStep(input.id);
      if (proofAuthor(step, viewer)) fail(403, '不能评议自己的推导。');
      if (!reviewable(step)) fail(400, '请评议具体推导、引理或候选反例。');
      requireCurrent(step);
      const own = step.reviews?.find(review => review.author.id === viewer);
      let verdict: ProofReview['verdict'];
      if (input.action === 'recheckRevision') {
        if (viewer !== input.authorId) fail(403, '只有原评议人可以复核这条质疑。');
        const previous = step.respondsTo && findStep(step.respondsTo.stepId);
        const source = revisionObjections(step, previous).find(review => review.author.id === viewer);
        if (own || !source || reviewCursor(source) !== input.after) return fail(409, '评议进度已变更，请刷新后再试。');
        verdict = input.outcome === 'resolved' ? 'resolved' : source.verdict;
      } else {
        verdict = input.verdict;
      }
      if (own?.exchange?.length || own?.rechecked) {
        fail(409, '已有回应的评议不能直接改写。');
      }
      const others = (step.reviews ?? []).filter(review => review.author.id !== viewer);
      if (!own) {
        const count = records.reduce((total, item) => total + (item.reviews?.length ?? 0), 0);
        if (count >= 500) fail(409, '本题评议已达上限。');
      }
      reservePost();
      step.reviews = [
        ...others,
        {
          reviewId: `r${crypto.randomBytes(8).toString('hex')}`,
          author: { id: viewer, name: handle },
          createdAt: this.iso(),
          verdict,
          rechecked: input.action === 'recheckRevision' ? true : undefined,
          body: input.body,
          reference: input.reference || undefined,
        },
      ];
    } else if (input.action === 'withdrawReview') {
      const step = findStep(input.id);
      if (!actor.admin && input.authorId !== viewer) fail(403, '无权删除这条内容。');
      step.reviews = step.reviews?.filter(review => review.author.id !== input.authorId);
      unlinkObjections(step.id, input.authorId);
    } else {
      const { handle } = this.requireProfile(actor);
      const previous = input.action === 'revise' ? findStep(input.id) : undefined;
      let respondsTo: ProofStep['respondsTo'];
      let adopts: ProofStep['adopts'];
      if (previous) {
        if (previous.joint) fail(409, '联合手稿不能由单人修订。');
        if (previous.author.id !== viewer) fail(403, '只有原作者可以修订推导。');
        if (!reviewable(previous)) fail(400, '只能修订推导、引理或候选反例。');
        requireCurrent(previous);
        if (input.action === 'revise' && input.branchCitations) {
          const steps = this.publicProof(id).steps;
          const source = steps.find(item => item.id === previous.id)!;
          const eligible = new Set(branchSources(source, steps).map(item => item.reply.id));
          if (new Set(input.branchCitations).size !== input.branchCitations.length)
            fail(400, '同一份分支回应只能引用一次。');
          if (input.branchCitations.some(replyId => !eligible.has(replyId))) {
            fail(409, '分支回应已变更或不属于这条推导，请刷新后重新选择。');
          }
        }
        if (input.action === 'revise' && input.annotationIds?.length) {
          const selected = new Set(input.annotationIds);
          const notes = previous.annotations?.filter(note => selected.has(note.id)) ?? [];
          if (notes.length !== input.annotationIds.length) fail(409, '请选择上一版仍有效且不重复的批注。');
          adopts = { stepId: previous.id, annotationIds: notes.map(note => note.id) };
        }
        if (input.action === 'revise' && input.objections?.length) {
          const objections = input.objections.map(({ authorId, after }) => ({ authorId, after }));
          respondsTo = { stepId: previous.id, objections };
          if (revisionObjections({ respondsTo }, previous).length !== input.objections.length) {
            fail(409, '请选择上一版仍有效且不重复的质疑。');
          }
        }
      }
      const premises = input.dependsOn ?? previous?.dependsOn ?? [];
      const citation = input.lemmaUse === undefined ? previous?.lemmaUse : input.lemmaUse;
      const lemmaUse: LemmaUse | undefined = citation
        ? {
            problemId: citation.problemId,
            stepId: citation.stepId,
            conditions: citation.conditions.map(({ assumption, basis, checked }) => ({ assumption, basis, checked })),
          }
        : undefined;
      if (lemmaUse) {
        const kind = input.action === 'reply' ? input.kind : previous?.kind;
        if (lemmaUse.problemId === id || kind === 'gap' || kind === 'reference')
          fail(400, '请在推导中引用其他问题的候选引理。');
        if (this.lemmaResolver()(lemmaUse).status !== 'current') fail(409, '引用的引理已变更，请重新选择并核对条件。');
      }
      if (premises.length && input.action === 'reply' && (input.kind === 'gap' || input.kind === 'reference')) {
        fail(400, '缺口与文献不能声明推导前提。');
      }
      const dependsOn = proofPremises(records, premises, previous);
      const opinions =
        input.action === 'approach'
          ? undefined
          : input.checkOpinions?.map(({ verdict, reason }) => ({ verdict, reason }));
      if (opinions) {
        const parentId = input.action === 'reply' ? input.parentId : previous?.parentId;
        const round = input.action === 'reply' ? input.checkId : previous?.checkId;
        if (!parentId || !round) return fail(400, '请在独立复核中提交逐项判断。');
        const checked = findStep(parentId);
        findCheck(checked, round);
        if (opinions.length !== (checked.lemmaUse?.conditions.length ?? 1))
          fail(400, '请对本次复核的每项条件分别给出判断和理由。');
      }
      if (input.action === 'reply' && input.checkId) {
        const check = findCheck(findStep(input.parentId), input.checkId);
        if (!check.participants.some(person => person.id === viewer)) fail(403, '请先认领本次复核。');
        if (input.kind === 'gap' || input.kind === 'reference') fail(400, '请提交独立推导、引理或候选反例。');
        check.participants = check.participants.filter(person => person.id !== viewer);
      }
      if (
        previous &&
        previous.body === input.body &&
        (!opinions ||
          (opinions.length === previous.checkOpinions?.length &&
            opinions.every(
              (item, index) =>
                item.verdict === previous.checkOpinions?.[index]?.verdict &&
                item.reason === previous.checkOpinions?.[index]?.reason,
            ))) &&
        sameLemmaUse(lemmaUse, previous.lemmaUse) &&
        premises.length === (previous.dependsOn?.length ?? 0) &&
        premises.every(id => previous.dependsOn?.includes(id))
      ) {
        fail(400, '请修改推导正文或前提后再发布新版。');
      }
      const related =
        input.action === 'reply'
          ? findStep(input.parentId).taskId
          : input.action === 'approach'
            ? input.taskId
            : previous?.taskId;
      if (related && input.action === 'approach') {
        const task = this.readTask(related);
        if (task.research?.problemId !== id || task.status === 'withdrawn') fail(404, '未找到研究问题。');
      }
      if (records.length >= 500) fail(409, '本题共证记录已达上限。');
      reservePost();
      if (previous) {
        unlinkGapReply(previous);
        delete previous.check;
      }
      records.push({
        id: `s${crypto.randomBytes(8).toString('hex')}`,
        checkId: input.action === 'reply' ? input.checkId : previous?.checkId,
        ...(opinions && { checkOpinions: opinions }),
        taskId: related,
        author: { id: viewer, name: handle },
        createdAt: this.iso(),
        ...(input.action === 'approach'
          ? { kind: 'approach', title: input.title }
          : input.action === 'reply'
            ? { kind: input.kind, parentId: input.parentId }
            : {
                kind: previous!.kind,
                title: previous!.title,
                parentId: previous!.parentId,
                originalId: previous!.originalId ?? previous!.id,
                previousId: previous!.id,
                changeSummary: input.summary,
                ...(input.branchCitations && { branchCitations: input.branchCitations }),
                respondsTo,
                adopts,
              }),
        body: input.body,
        reference: input.reference || undefined,
        dependsOn,
        ...(lemmaUse && { lemmaUse }),
        supporters: [],
      });
    }
    this.storage.saveRecord(path, records);
    this.alertNetwork = undefined;
    return this.publicProof(id, actor);
  }
  private changePaper(actor: CommunityActor, group: StoredGroup, input: z.infer<typeof paperAction>) {
    if (!group.research || !group.members.some(member => member.key === actor.key))
      return fail(403, '请在普通研究组中协作引理。');
    const question = this.researchQuestion(group, input.questionId);
    const paper: TeamPaper = question.paper ?? { generation: 0, updatedAt: this.iso(), edits: [], signatures: [] };
    const { change } = input;
    if (group.offer) {
      const target =
        change.kind === 'ask'
          ? change.target
          : 'number' in change
            ? paper.threads?.[change.number - 1]?.target
            : undefined;
      if (
        target !== 'lemma' ||
        group.offer.status !== 'accepted' ||
        group.members.length !== 2 ||
        question.manuscript?.publication
      )
        return fail(403, '双人研究组只可评议当前的引理证明。');
    }
    if (input.generation !== paper.generation || input.boardGeneration !== (question.board?.generation ?? 0))
      return fail(409, '论文或引理已更新，请先核对最新版本。');
    const author = { id: ratingPlayerId(actor.key), name: this.requireProfile(actor).handle };
    const signed = paper.signatures.some(signature => signature.author.id === author.id);
    const included = reviewedLemmas(question.board);
    const now = this.iso();
    if (change.kind === 'edit') {
      const lemma = included.find(item => item.number === change.section);
      if (change.section > 0 && !lemma) return fail(409, '仅可编排已复核且前提有效的引理。');
      if (paper.edits.length >= 200) return fail(409, '每个研究问题最多保留 200 条记录。');
      const previous = [...paper.edits].reverse().find(entry => entry.section === change.section);
      if ((previous?.body ?? '') === change.body && previous?.proofVersion === lemma?.versions.length)
        return fail(400, '请修改正文后再保存新版本。');
      if (!change.body && !previous?.body) return fail(400, '请修改正文后再保存新版本。');
      paper.edits.push({
        section: change.section,
        editor: author,
        body: change.body,
        createdAt: now,
        proofVersion: lemma?.versions.length,
      });
      paper.signatures = [];
    } else if (change.kind === 'sign') {
      if (signed) return fail(409, '论文或引理已更新，请先核对最新版本。');
      if (!included.length) return fail(409, '仅可编排已复核且前提有效的引理。');
      if (
        included.some(lemma => {
          const edit = [...paper.edits].reverse().find(item => item.section === lemma.number);
          return edit?.body && edit.proofVersion !== lemma.versions.length;
        })
      )
        return fail(409, '请先核对新版证明对应的章节说明。');
      paper.signatures.push({ author, contribution: change.contribution });
    } else if (change.kind === 'unsign') {
      if (!signed) return fail(409, '论文或引理已更新，请先核对最新版本。');
      paper.signatures = paper.signatures.filter(item => item.author.id !== author.id);
    } else {
      const threads = (paper.threads ??= []);
      const thread = change.kind === 'ask' ? undefined : threads[change.number - 1];
      const anchor = change.kind === 'ask' ? change : thread;
      if (!anchor) return fail(409, '评议已更新，请核对当前版本。');
      const sourceLemmas = anchor.target === 'lemma' ? question.board?.lemmas : included;
      const lemma = sourceLemmas?.find(item => item.number === anchor.section);
      if ((anchor.section > 0 || anchor.target !== 'note') && !lemma)
        return fail(409, '仅可编排已复核且前提有效的引理。');
      const edits = paper.edits.filter(edit => edit.section === anchor.section);
      const edit = edits.at(-1);
      const proof = lemma?.versions.at(-1);
      const version = anchor.target === 'note' ? edits.length : lemma!.versions.length;
      const writer = anchor.target === 'note' ? edit?.editor : proof?.author;
      const source = anchor.target === 'note' ? edit?.body : proof?.body;
      if (!writer || !source || (anchor.target === 'note' && edit?.proofVersion !== lemma?.versions.length))
        return fail(409, '评议已更新，请核对当前版本。');
      const entry = { author, body: change.body, createdAt: now, version };
      if (change.kind === 'ask') {
        if (author.id === writer.id) return fail(403, '请由其他组员评议这段论证。');
        const { target, section, start, end, quote } = change;
        if (change.version !== version || proofQuote(source, { start, end }) !== quote)
          return fail(409, '选段与当前原文不符，请重新选取。');
        if (threads.length >= 100) return fail(409, '评议或回复已达上限。');
        threads.push({ ...entry, number: threads.length + 1, target, section, start, end, quote, replies: [] });
      } else {
        if (!thread) return fail(409, '评议已更新，请核对当前版本。');
        const turn = paperTurn(thread, version);
        const opinion = change.kind === 'support' || change.kind === 'dispute';
        const required =
          change.kind === 'answer' ? 'answer' : opinion || change.kind === 'withdraw' ? 'independent' : 'verify';
        if (turn !== required) return fail(409, '评议已更新，请核对当前版本。');
        if (change.kind === 'answer') {
          if (author.id !== writer.id) return fail(403, '请由当前版本的作者回应。');
        } else if (opinion) {
          if (!lemma || !independentReader(thread, lemma, author.id))
            return fail(403, '请由未参与撰写且未提出此批注的组员复核。');
        } else if (author.id !== thread.author.id || author.id === writer.id) {
          return fail(403, '请由提出问题的组员独立复核。');
        }
        if (change.kind === 'consult') {
          if (
            !lemma ||
            thread.replies.at(-1)?.kind !== 'answer' ||
            !group.members.some(member => independentReader(thread, lemma, ratingPlayerId(member.key)))
          )
            return fail(409, '当前没有可独立复核的组员。');
        }
        const slots = change.kind === 'consult' || change.kind === 'followup' ? 2 : 1;
        if (thread.replies.length + slots > 20 && change.kind !== 'resolve') return fail(409, '评议或回复已达上限。');
        thread.replies.push({ ...entry, kind: change.kind });
      }
    }
    paper.generation++;
    paper.updatedAt = now;
    this.storage.saveRecord([...questionPath(group.id), question.id + '.json'], { ...question, paper });
    return { id: group.id, questionId: question.id };
  }
  private changeLemma(actor: CommunityActor, group: StoredGroup, input: z.infer<typeof lemmaAction>) {
    if (!group.research || (group.offer && (group.offer.status !== 'accepted' || group.members.length !== 2)))
      return fail(403, '仅合作中的成员可以修改引理。');
    const question = this.researchQuestion(group, input.questionId);
    if (question.manuscript?.publication) return fail(409, '手稿已发布，引理记录已归档。');
    const board: LemmaBoard = question.board ?? { generation: 0, updatedAt: this.iso(), lemmas: [] };
    const manuscript = question.manuscript;
    const sources = manuscript?.editions.at(-1)?.sources ?? [];
    const wasCurrent = sources.every(source => jointSourceCurrent(board, source));
    const contents = () =>
      reviewedLemmas(board)
        .map(item => item.number + ':' + item.versions.length)
        .join(',');
    const previousContents = contents();
    if (input.generation !== board.generation) return fail(409, '引理有更新，请核对最新内容后重试。');
    const { change } = input;
    const { lemmas } = board;
    const owner = actor.key === group.owner;
    const member = (id: string) => group.members.find(entry => ratingPlayerId(entry.key) === id);
    const person = (id: string) => {
      const entry = member(id) ?? fail(403, '只能选择本组当前成员。');
      return { id, name: this.who(entry.key)! };
    };
    const author = person(ratingPlayerId(actor.key));
    const assigned = (id: string) => {
      if (!owner && id !== author.id) return fail(403, '只有组长可以给其他成员分配引理。');
      return person(id);
    };
    const now = this.iso();
    if (change.kind === 'add') {
      if (lemmas.length >= 40) return fail(409, '每个问题最多拆分 40 条引理。');
      if (
        new Set(change.dependsOn).size !== change.dependsOn.length ||
        change.dependsOn.some(number => number > lemmas.length)
      )
        return fail(400, '请选择本题已有且不重复的引理作为前提。');
      lemmas.push({
        number: lemmas.length + 1,
        updatedAt: now,
        title: change.title,
        statement: change.statement,
        dependsOn: change.dependsOn,
        proposer: author,
        assignee: change.assignee ? assigned(change.assignee) : undefined,
        versions: [],
      });
    } else {
      const lemma = lemmas[change.number - 1] ?? fail(409, '引理有更新，请核对最新内容后重试。');
      const last = lemma.versions.at(-1);
      const responsible = lemma.assignee?.id === author.id;
      const report =
        'reviewId' in change
          ? group.externalReviews?.find(
              item =>
                item.id === change.reviewId &&
                item.questionId === input.questionId &&
                item.number === lemma.number &&
                item.version === lemma.versions.length &&
                !item.closed &&
                item.response?.verdict === 'dispute',
            )
          : undefined;
      if ('reviewId' in change && (!report || !last || group.offer)) return fail(409, '该外审意见不适用于当前版本。');
      const correction = report && lemma.corrections?.find(item => item.reviewId === report.id);
      if (change.kind === 'assign') {
        if (group.offer && last) return fail(409, '双人组已有证明后，请保留另一位作者独立复核。');
        if (!owner && !responsible && (!change.assignee || (lemma.assignee && member(lemma.assignee.id))))
          return fail(403, '引理已由其他成员负责。');
        lemma.assignee = change.assignee ? assigned(change.assignee) : undefined;
        lemma.updatedAt = now;
      } else if (change.kind === 'assignCorrection') {
        if (!owner) return fail(403, '请由组长指派修订。');
        if ((report!.focusStep && report!.focusStep !== change.step) || !routeSteps(last!.body)[change.step - 1])
          return fail(400, '请核对原审段落。');
        if (correction?.body) return fail(409, '已有改稿，请先核对。');
        const task = { reviewId: change.reviewId, step: change.step, editor: person(change.editor) };
        if (correction) Object.assign(correction, task);
        else (lemma.corrections ??= []).push(task);
      } else if (change.kind === 'draftCorrection') {
        if (!correction || correction.editor.id !== author.id) return fail(403, '请由指定组员修订。');
        if (
          routeSteps(change.body).length !== 1 ||
          routeSteps(last!.body)[correction.step - 1] === change.body ||
          replaceProofStep(last!.body, correction.step, change.body).length > 8000
        )
          return fail(400, '请修订一个段落，完整证明不得超过 8000 字。');
        correction.body = change.body;
      } else if (change.kind === 'propose') {
        if (group.offer) return fail(403, '双人组请保留另一位作者独立复核。');
        const routes = (lemma.routes ??= []);
        if (routes.length >= 40 || lemma.versions.length >= 20) return fail(409, '引理的路线或版本已达上限。');
        if (routes.some(route => route.base === lemma.versions.length && route.body === change.body))
          return fail(409, '这条推导已经提交。');
        const { continuation } = change;
        if (continuation) {
          const source = routes[continuation.route - 1];
          const decision = source && lemma.versions[source.base];
          if (!source || !decision || decision.routes?.includes(source.number))
            return fail(409, '只能接续旧版未采用的路线。');
          if (source.challenges.some(issue => !issue.resolvedAt)) return fail(409, '原路线仍有未解决的质疑。');
          if (source.body.replace(/\s+/gu, ' ') === change.body.replace(/\s+/gu, ' '))
            return fail(400, '请在原推导上作出修订后再发布。');
        }
        routes.push({
          number: routes.length + 1,
          base: lemma.versions.length,
          ...(continuation ? { continuation: { route: continuation.route, summary: continuation.summary } } : {}),
          author,
          title: change.title,
          body: change.body,
          createdAt: now,
          challenges: [],
        });
      } else if (change.kind === 'compareRoutes') {
        if (group.offer) return fail(403, '仅研究组可标注路线。');
        const { left, right, leftStep, rightStep, relation, body } = change;
        const first = lemma.routes?.[left - 1];
        const second = lemma.routes?.[right - 1];
        if (
          left === right ||
          !first ||
          !second ||
          first.base !== lemma.versions.length ||
          second.base !== lemma.versions.length
        )
          return fail(409, '请选择本版两条不同的路线。');
        if (!routeSteps(first.body)[leftStep - 1] || !routeSteps(second.body)[rightStep - 1])
          return fail(400, '请选择有效的原文段落。');
        const comparisons = (lemma.comparisons ??= []);
        if (comparisons.length >= 120) return fail(409, '本引理的对照标注已达上限。');
        if (
          comparisons.some(
            item =>
              item.author.id === author.id &&
              item.body === body &&
              item.relation === relation &&
              ((item.left === left &&
                item.right === right &&
                item.leftStep === leftStep &&
                item.rightStep === rightStep) ||
                (item.left === right &&
                  item.right === left &&
                  item.leftStep === rightStep &&
                  item.rightStep === leftStep)),
          )
        )
          return fail(409, '这条对照标注已发布。');
        comparisons.push({ left, right, leftStep, rightStep, relation, body, author, createdAt: now });
      } else if (
        change.kind === 'challenge' ||
        change.kind === 'answerRoute' ||
        change.kind === 'followUpRoute' ||
        change.kind === 'resolveRoute'
      ) {
        const route = lemma.routes?.[change.route - 1];
        if (!route || route.base !== lemma.versions.length) return fail(409, '请选择当前版本的证明路线。');
        if (change.kind === 'challenge') {
          if (route.author.id === author.id) return fail(403, '请由其他组员提出质疑。');
          if (route.challenges.length >= 20) return fail(409, '这条路线的质疑已达上限。');
          const { step, sourceStep, comparison } = change;
          if (sourceStep !== undefined) {
            const source = route.continuation && lemma.routes?.[route.continuation.route - 1];
            if (
              !source ||
              source.base >= route.base ||
              step !== undefined ||
              comparison !== undefined ||
              !routeSteps(source.body)[sourceStep - 1]
            )
              return fail(400, '请选择这条接续路线对应的原文段落。');
          }
          if (step !== undefined && !routeSteps(route.body)[step - 1]) return fail(400, '请选择有效的原文段落。');
          if (comparison !== undefined) {
            const note = lemma.comparisons?.[comparison - 1];
            if (
              !note ||
              !(
                (note.left === route.number && note.leftStep === step) ||
                (note.right === route.number && note.rightStep === step)
              )
            )
              return fail(400, '标注与所选段落不一致。');
          }
          route.challenges.push({ author, body: change.body, createdAt: now, step, sourceStep, comparison });
        } else {
          const issue = route.challenges[change.challenge - 1];
          if (!issue || issue.resolvedAt) return fail(409, '这条质疑已更新。');
          const round = currentRouteRound(issue);
          if (change.kind === 'answerRoute') {
            if (route.author.id !== author.id || round.answer) return fail(403, '请由路线作者回应尚未答复的质疑。');
            round.answer = { body: change.body, createdAt: now };
          } else if (change.kind === 'followUpRoute') {
            if (issue.author.id !== author.id || !round.answer) return fail(403, '仅提问人可在收到答复后继续追问。');
            if ((issue.followUps?.length ?? 0) + 1 >= routeRoundLimit) return fail(409, '这条质疑已达轮次上限。');
            (issue.followUps ??= []).push({ body: change.body, createdAt: now });
          } else {
            if (issue.author.id !== author.id || !round.answer) return fail(403, '仅提问人可在收到答复后确认释疑。');
            issue.resolvedAt = now;
          }
        }
      } else if (change.kind === 'saveAssembly') {
        if (group.offer) return fail(403, '仅研究组可以编辑合稿。');
        const submitted = change.blocks.map(({ route, step, body, clarifications }) => ({
          route,
          step,
          body,
          clarifications,
        }));
        if (
          lemma.versions.length >= 20 ||
          assembledText(submitted).length > 8000 ||
          new Set(submitted.map(block => block.route)).size > 8
        )
          return fail(400, '合稿最多采用 8 条路线、8000 字，请检查版本上限。');
        const previous = lemma.assembly?.base === lemma.versions.length ? lemma.assembly.blocks : [];
        const used = new Set<string>();
        const blocks = submitted.map(block => {
          const route = lemma.routes?.[block.route - 1];
          if (!route || route.base !== lemma.versions.length) return fail(409, '合稿只能选用本版路线。');
          const original = routeSteps(route.body)[block.step - 1];
          const source = block.route + ':' + block.step;
          if (!original || used.has(source)) return fail(400, '段落不存在或重复引用。');
          used.add(source);
          const prior = previous.find(item => item.route === block.route && item.step === block.step);
          const refs = block.clarifications ?? prior?.clarifications ?? [];
          if (new Set(refs).size !== refs.length || refs.some(number => !routeClarification(route, block.step, number)))
            return fail(400, '请引用本路线中与该段相关且已确认的释疑。');
          const unchanged = prior?.body === block.body;
          if (unchanged && JSON.stringify(prior.clarifications ?? []) === JSON.stringify(refs)) return prior;
          const citationChecks = refs.map(number => {
            const check = prior?.citationChecks?.find(item => item.number === number);
            return check ?? { number, basis: prior?.clarifications?.includes(number) ? prior.body : block.body };
          });
          const next = {
            ...block,
            clarifications: refs.length ? refs : undefined,
            citationChecks: citationChecks.length ? citationChecks : undefined,
            revision: citationChecks.length ? (unchanged ? prior.revision : { author, createdAt: now }) : undefined,
          };
          if (original === block.body) return next;
          const editors = [...(prior?.editors ?? [])];
          if (!unchanged && !editors.some(person => person.id === author.id)) editors.push(author);
          return { ...next, editors };
        });
        if (previous.length === blocks.length && blocks.every((block, index) => previous[index] === block))
          return fail(400, '合稿没有变化。');
        lemma.assembly = { base: lemma.versions.length, editor: author, updatedAt: now, blocks };
      } else if (change.kind === 'checkCitation' || change.kind === 'objectCitation') {
        const draft = lemma.assembly;
        if (group.offer || !draft || draft.base !== lemma.versions.length) return fail(409, '请核对最新合稿。');
        const block = draft.blocks.find(item => item.route === change.route && item.step === change.step);
        const check = block && pendingCitations(block).find(item => item.number === change.challenge);
        if (!block || !check) return fail(409, '这条引用已更新，请重新核对。');
        if (!block.revision || block.revision.author.id === author.id) return fail(403, '请由改稿人以外的组员核对。');
        const objection = openCitationObjection(check, block.body);
        if (objection?.passage === block.body) return fail(409, '请先修订存在异议的段落。');
        const reviewer = citationReviewer(block, check, id => !!member(id));
        if (reviewer && reviewer.id !== author.id) return fail(403, '请由提出异议的组员复查本次修订。');
        if (change.kind === 'objectCitation') {
          if ((check.objections?.length ?? 0) >= citationObjectionLimit) return fail(409, '该引用的异议记录已达上限。');
          (check.objections ??= []).push({ author, body: change.body, createdAt: now, passage: block.body });
        } else {
          check.basis = block.body;
          check.reviewer = author;
          check.checkedAt = now;
          for (const item of check.objections ?? []) item.clearedBy ??= author;
        }
      } else if (change.kind === 'submit' || change.kind === 'submitAssembly' || change.kind === 'applyCorrection') {
        if (change.kind === 'applyCorrection' && (!correction?.body || !member(correction.editor.id)))
          return fail(409, '请核对修订人和改稿。');
        const draft = lemma.assembly;
        if (change.kind === 'submitAssembly' && (!draft || draft.base !== lemma.versions.length))
          return fail(409, '请核对最新合稿。');
        const blocks = change.kind === 'submitAssembly' ? draft!.blocks : undefined;
        if (blocks?.some(block => pendingCitations(block).length)) return fail(409, '请先核对修订段落的释疑引用。');
        const body =
          change.kind === 'applyCorrection'
            ? replaceProofStep(last!.body, correction!.step, correction!.body!)
            : change.kind === 'submit'
              ? change.body
              : assembledText(blocks!);
        const sourcesUsed =
          change.kind === 'submit'
            ? change.routes
            : blocks
              ? [...new Set(blocks.map(block => block.route))]
              : undefined;
        if (!responsible) return fail(403, '请由当前负责人提交证明。');
        if (last?.body === body) return fail(400, '请修改证明后再提交。');
        if (lemma.versions.length >= 20) return fail(409, '引理的版本或复核记录已达上限。');
        const proof: TeamLemma['versions'][number] = { author, body: body, createdAt: now, reviews: [] };
        if (sourcesUsed) {
          if (group.offer || new Set(sourcesUsed).size !== sourcesUsed.length)
            return fail(400, '请选择不重复的证明路线。');
          for (const number of sourcesUsed) {
            const route = lemma.routes?.[number - 1];
            if (!route || route.base !== lemma.versions.length) return fail(409, '请选择当前版本的证明路线。');
            if (route.challenges.some(issue => !issue.resolvedAt)) return fail(409, '所选路线仍有未解决的质疑。');
          }
          proof.routes = sourcesUsed;
        }
        if (blocks) {
          proof.blocks = blocks;
          delete lemma.assembly;
        }
        if (change.kind === 'applyCorrection')
          proof.correction = {
            reviewId: change.reviewId,
            editor: correction!.editor,
            step: correction!.step,
            contributors: proofAuthors(lemma, last!),
          };
        lemma.versions.push(proof);
        const affected = new Set([lemma.number]);
        for (const downstream of lemmas) {
          if (!downstream.dependsOn.some(number => affected.has(number))) continue;
          affected.add(downstream.number);
          const review = downstream.versions.at(-1)?.reviews.at(-1);
          if (review?.verdict === 'confirmed' && !review.superseded) {
            review.superseded = true;
            downstream.updatedAt = now;
          }
        }
      } else {
        const review = last?.reviews.at(-1);
        if (!last || (review && !review.superseded)) return fail(409, '引理有更新，请核对最新内容后重试。');
        if (responsible || wroteLemma(lemma, author.id)) return fail(403, '请由未撰写本引理证明的其他组员复核。');
        if (
          change.verdict === 'confirmed' &&
          lemma.dependsOn.some(number => {
            const prior = lemmas[number - 1]?.versions.at(-1)?.reviews.at(-1);
            return prior?.verdict !== 'confirmed' || prior.superseded;
          })
        )
          return fail(409, '请先完成前提引理的复核。');
        if (last.reviews.length >= 40) return fail(409, '引理的版本或复核记录已达上限。');
        last.reviews.push({ author, createdAt: now, verdict: change.verdict, body: change.body });
      }
      lemma.updatedAt = now;
    }
    if (manuscript && wasCurrent && sources.some(source => !jointSourceCurrent(board, source))) {
      manuscript.signatures = [];
      manuscript.generation++;
      manuscript.updatedAt = now;
    }
    if (question.paper && previousContents !== contents()) {
      question.paper.signatures = [];
      question.paper.generation++;
      question.paper.updatedAt = now;
    }
    board.generation++;
    board.updatedAt = now;
    this.storage.saveRecord([...questionPath(group.id), question.id + '.json'], { ...question, board });
    return { id: group.id, questionId: question.id };
  }
  private changeManuscript(actor: CommunityActor, group: StoredGroup, input: z.infer<typeof manuscriptAction>) {
    const offer = group.offer;
    if (
      !offer ||
      offer.status !== 'accepted' ||
      group.members.length !== 2 ||
      !group.members.some(member => member.key === actor.key)
    )
      return fail(403, '仅合作中的两位作者可以修改手稿。');
    const question = this.researchQuestion(group, input.questionId);
    const manuscript: JointManuscript = question.manuscript ?? { generation: 0, editions: [], signatures: [] };
    const { change } = input;
    const identity = { id: ratingPlayerId(actor.key), name: this.requireProfile(actor).handle };
    const current = manuscript.editions.at(-1);
    const signed = manuscript.signatures.some(entry => entry.author.id === identity.id);
    if (manuscript.publication || input.generation !== manuscript.generation)
      return fail(409, '手稿或署名已更新，请刷新后核对。');
    const previous = current?.sources ?? [];
    const sources =
      change.kind === 'edit' && change.sources
        ? change.sources.map(({ number, version }) => ({ number, version }))
        : previous;
    if (
      change.kind !== 'unsign' &&
      (new Set(sources.map(source => source.number)).size !== sources.length ||
        sources.some(source => !jointSourceCurrent(question.board, source)))
    )
      return fail(409, '请核对引用的引理版本与复核状态。');
    if (change.kind === 'edit') {
      if (
        current?.body === change.body &&
        previous.length === sources.length &&
        previous.every(item => sources.some(source => source.number === item.number && source.version === item.version))
      )
        return fail(400, '请修改正文或引理引用后再保存新版本。');
      if (manuscript.editions.length >= 50) return fail(409, '每份手稿最多保留 50 个版本。');
      manuscript.editions.push({
        editor: identity,
        createdAt: this.iso(),
        body: change.body,
        ...(sources.length && { sources }),
      });
      manuscript.signatures = [];
    } else if (!current) return fail(409, '请先保存手稿。');
    else if (change.kind === 'sign') {
      if (signed) return fail(409, '手稿或署名已更新，请刷新后核对。');
      manuscript.signatures.push({ author: identity, contribution: change.contribution });
    } else if (change.kind === 'unsign') {
      if (!signed) return fail(409, '手稿或署名已更新，请刷新后核对。');
      manuscript.signatures = manuscript.signatures.filter(entry => entry.author.id !== identity.id);
    } else {
      const [first, second] = group.members.map(member =>
        manuscript.signatures.find(entry => entry.author.id === ratingPlayerId(member.key)),
      );
      if (!first || !second) return fail(409, '请两位作者确认当前版本后再发布。');
      const path = proofPath(offer.problemId);
      const steps = this.storage.getRecord<StoredProofStep[]>(path) ?? [];
      const parent = steps.find(step => step.id === offer.stepId && step.body);
      if (!parent) return fail(404, '该步骤不存在或已撤回。');
      if (currentProofSteps(steps).get(parent.originalId ?? parent.id) !== parent.id)
        return fail(409, '这一步已有新版，请先查看最新推导。');
      if (steps.length >= 500) return fail(409, '本题共证记录已达上限。');
      const publicId =
        's' +
        crypto
          .createHash('sha256')
          .update('manuscript:' + group.id + ':' + question.id)
          .digest('hex')
          .slice(0, 16);
      if (!steps.some(step => step.id === publicId)) {
        this.reserveProofPost(actor);
        steps.push({
          id: publicId,
          kind: 'step',
          author: first.author,
          joint: { coauthor: second.author, contributions: [first.contribution, second.contribution] },
          parentId: parent.id,
          taskId: parent.taskId,
          body: current.body,
          createdAt: this.iso(),
          supporters: [],
        });
        this.storage.saveRecord(path, steps);
        this.alertNetwork = undefined;
      }
      manuscript.publication = publicId;
    }
    manuscript.generation++;
    manuscript.updatedAt = this.iso();
    this.storage.saveRecord([...questionPath(group.id), question.id + '.json'], { ...question, manuscript });
    return { id: group.id, questionId: question.id };
  }
  private researchQuestion(group: StoredGroup, rawId: string) {
    if (!group.research || !questionId.safeParse(rawId).success) return fail(404, '未找到研究问题。');
    return (
      this.storage.getRecord<ResearchQuestion>([...questionPath(group.id), `${rawId}.json`]) ??
      fail(404, '未找到研究问题。')
    );
  }
  gapPeers(actor: CommunityActor, id: string, raw: unknown): GapPeer[] {
    const group = this.groups.get(id);
    if (!group?.research || group.offer || group.owner !== actor.key) return fail(404, '未找到研究组。');
    const { questionId, number, expertise, source, related, problems, intent, focusStep } = parse(gapPeerQuery, raw);
    const question = this.researchQuestion(group, questionId);
    const lemma = question.board?.lemmas[number - 1] ?? fail(404, '未找到引理。');
    const focus = intent && peerFocus(question, lemma, expertise, intent, focusStep);
    let excluded: Set<string>;
    if (intent === 'review') {
      if (!lemma.versions.length || question.manuscript?.publication || (group.externalReviews?.length ?? 0) >= 200)
        return [];
      const { involved, invited } = reviewExclusions(group, questionId, lemma);
      excluded = new Set([...involved, ...invited]);
    } else excluded = groupParticipants(group);
    return this.publicPeers({ problems, related, expertise, source, title: lemma.title, excluded, focus });
  }
  crossPeers(actor: CommunityActor | undefined, raw: unknown): GapPeer[] {
    const { problemId, stepId, expertise, related, problems } = parse(crossPeerQuery, raw);
    const { steps } = this.publicProof(problemId);
    const target =
      steps.find(step => step.id === stepId && step.body && !step.supersededBy) ?? fail(404, '未找到这一步推导。');
    const excluded = new Set<string>();
    if (actor) {
      excluded.add(ratingPlayerId(actor.key));
      for (const group of this.groups.values()) {
        const offer = group.offer;
        if (
          group.owner === actor.key &&
          offer?.problemId === problemId &&
          offer.stepId === stepId &&
          offer.status !== 'withdrawn'
        )
          excluded.add(offer.recipientId);
      }
    }
    for (const person of [
      target.author,
      target.joint?.coauthor,
      target.check?.author,
      ...(target.check?.participants ?? []),
    ]) {
      if (person) excluded.add(person.id);
    }
    if (target.check)
      for (const result of steps) {
        if (result.body && result.parentId === stepId && result.checkId === target.check.id)
          excluded.add(result.author.id);
      }
    return this.publicPeers({
      excluded,
      expertise,
      title: '',
      related: expertise ? [] : related,
      problems: problems.filter(item => item !== problemId),
    });
  }
  private publicPeers({
    problems,
    related,
    expertise,
    source,
    title,
    excluded,
    focus,
  }: {
    problems: string[];
    related: string[];
    expertise: string;
    source?: string;
    title: string;
    excluded: Set<string>;
    focus?: ReturnType<typeof peerFocus>;
  }): GapPeer[] {
    const keywords = (value: string) =>
      value
        .normalize('NFKC')
        .split(/[、,;·|/。:()]+/u)
        .map(part => part.trim())
        .filter(part => part.length >= 2 && !/^(?:证明|引理|估计|复核|分析|proof|lemma|estimate|review)$/iu.test(part));
    const phrases = keywords(expertise || title);
    const topics = new Set(related);
    if (!phrases.length && !source && !topics.size && !focus?.target.size && !focus?.unresolved.size) return [];
    const candidates = new Map<string, RankedEvidence[]>();
    const available = new Set(this.storage.listRecords(['community', 'public-proofs']));
    for (const problemId of new Set(problems)) {
      if (!available.has('problem-' + problemId + '.json')) continue;
      const steps = this.storage.getRecord<StoredProofStep[]>(proofPath(problemId)) ?? [];
      const current = currentProofSteps(steps);
      const same = problemId === source;
      const field = topics.has(problemId);
      for (const step of steps) {
        if (!reviewable(step) || current.get(step.originalId ?? step.id) !== step.id) continue;
        const consider = (author: ProofStep['author'], kind: GapPeer['kind'], text: string, date: string) => {
          if (excluded.has(author.id) || !this.memberKeys.has(author.id)) return;
          const content = text.normalize('NFKC').replace(/\s+/gu, ' ').trim();
          const normalized = content.toLowerCase();
          const phrase = phrases.find(part => normalized.includes(part.toLowerCase()));
          const mentions =
            focus && (focus.target.size || focus.unresolved.size)
              ? methodMentions(content).filter(item => focus.target.has(item.id) || focus.unresolved.has(item.id))
              : [];
          const gap = mentions.find(item => focus?.unresolved.has(item.id));
          const term = gap?.term ?? phrase ?? mentions[0]?.term;
          if (!term && !field && (expertise || !same)) return;
          const reason = gap ? 'gap' : term ? (expertise ? 'expertise' : 'lemma') : same ? 'problem' : 'field';
          const preferred = focus
            ? (kind === 'review') === (focus.intent === 'review')
            : kind === 'lemma' || kind === 'review';
          const priority = focus ? (gap ? 3 : term ? 2 : same ? 1 : 0) : 0;
          const weight = focus
            ? Number(preferred) * 8 + Math.min(mentions.length, 3) * 2 + Number(same)
            : (term ? 8 : 0) + (same ? 4 : 0) + (field ? 2 : 0) + Number(preferred);
          const start = term ? Math.max(0, normalized.indexOf(term.toLowerCase()) - 32) : 0;
          const excerpt =
            (start ? '…' : '') + content.slice(start, start + 128) + (content.length > start + 128 ? '…' : '');
          const evidence: GapPeerEvidence = { problemId, stepId: step.id, kind, reason, term, excerpt };
          if (mentions.length) evidence.methods = mentions.map(item => item.id);
          const records = candidates.get(author.id) ?? [];
          const entry = { evidence, priority, weight, date };
          const duplicate = records.findIndex(
            item =>
              (item.evidence.problemId === problemId && item.evidence.stepId === step.id) ||
              item.evidence.excerpt === excerpt,
          );
          if (duplicate >= 0) {
            if (compareEvidence(records[duplicate]!, entry) <= 0) return;
            records.splice(duplicate, 1);
          }
          records.push(entry);
          records.sort(compareEvidence);
          candidates.set(author.id, records.slice(0, focus ? 3 : 1));
        };
        const argument = step.title ? step.title + ' · ' + step.body : step.body;
        consider(step.author, step.kind, argument, step.createdAt);
        if (step.joint) consider(step.joint.coauthor, step.kind, argument, step.createdAt);
        for (const review of step.reviews ?? [])
          if (review.body.trim()) consider(review.author, 'review', review.body, review.createdAt);
      }
    }
    const matches: GapPeer[] = [];
    for (const [id, records] of [...candidates].sort(
      ([leftId, left], [rightId, right]) => compareEvidence(left[0]!, right[0]!) || leftId.localeCompare(rightId),
    )) {
      const name = this.profile(this.memberKeys.get(id)!)?.handle;
      if (!name) continue;
      const best = records[0]!;
      const additional = records
        .slice(1)
        .filter(item => item.priority >= Math.min(2, best.priority))
        .map(item => item.evidence);
      matches.push({ id, name, ...best.evidence, ...(additional.length && { additional }) });
      if (matches.length === 3) break;
    }
    return matches;
  }
  collaborationDesk(actor: CommunityActor, readIds: string[] = []) {
    const viewer = ratingPlayerId(actor.key);
    const boards: CollaborationBoard[] = [];
    const items: (Omit<CollaborationItem, 'id' | 'read'> & { cycle?: number })[] = [];
    for (const group of this.groups.values()) {
      if (!group.research || !group.members.some(member => member.key === actor.key)) continue;
      if (group.offer && (group.offer.status !== 'accepted' || group.members.length !== 2)) continue;
      const members = new Set(group.members.map(member => ratingPlayerId(member.key)));
      for (const file of this.storage.listRecords(questionPath(group.id))) {
        if (!/^Q[a-f0-9]{16}\.json$/u.test(file)) continue;
        const question = this.researchQuestion(group, file.slice(0, -5));
        const { board, paper, manuscript } = question;
        if (!board && !paper && !group.offer) continue;
        const ready = new Set(reviewedLemmas(board).map(lemma => lemma.number));
        const base = {
          groupId: group.id,
          groupName: group.name,
          questionId: question.id,
          questionTitle: question.title,
        };
        if (group.offer) {
          const edition = manuscript?.editions.at(-1);
          if (manuscript && edition) {
            const signed = manuscript.signatures.some(signature => signature.author.id === viewer);
            const peer = manuscript.signatures.find(signature => signature.author.id !== viewer);
            const stale = edition.sources?.some(source => !jointSourceCurrent(board, source));
            const kind = manuscript.publication
              ? 'published'
              : stale
                ? 'sources'
                : signed && peer
                  ? 'publish'
                  : !signed && (peer || edition.editor.id !== viewer)
                    ? 'sign'
                    : undefined;
            if (kind)
              items.push({
                ...base,
                kind,
                target: 'manuscript',
                number: manuscript.editions.length,
                section: 0,
                version: manuscript.editions.length,
                author: peer?.author.name ?? edition.editor.name,
                cycle: manuscript.generation,
                updatedAt: manuscript.updatedAt ?? edition.createdAt,
              });
            if (manuscript.publication) continue;
          }
          const note = question.notes.findLast(entry => entry.author.id !== viewer);
          if (note)
            items.push({
              ...base,
              kind: 'progress',
              target: 'progress',
              number: question.notes.indexOf(note) + 1,
              section: 0,
              author: note.author.name,
              version: 1,
              updatedAt: note.createdAt,
            });
        }
        const lemmas = board?.lemmas ?? [];
        const reports = group.externalReviews?.filter(item => item.questionId === question.id) ?? [];
        const threads = paper?.threads ?? [];
        const notes = new Map<number, NonNullable<ResearchQuestion['paper']>['edits']>();
        for (const edit of paper?.edits ?? []) {
          const history = notes.get(edit.section) ?? [];
          history.push(edit);
          notes.set(edit.section, history);
        }
        const firstItem = items.length;
        for (const lemma of lemmas) {
          const proof = lemma.versions.at(-1);
          const assigned = lemma.assignee && members.has(lemma.assignee.id) ? lemma.assignee : undefined;
          const prerequisites = lemma.dependsOn.every(number => ready.has(number));
          const entry = {
            ...base,
            number: lemma.number,
            section: lemma.number,
            lemmaTitle: lemma.title,
            version: lemma.versions.length,
          };
          if (!group.offer) {
            if (lemma.assembly?.base === entry.version) {
              for (const block of lemma.assembly.blocks) {
                if (!block.revision) continue;
                for (const check of pendingCitations(block)) {
                  const objection = openCitationObjection(check, block.body);
                  const revise = objection?.passage === block.body;
                  const reviewer = citationReviewer(block, check, id => members.has(id));
                  if (revise) {
                    if (members.has(block.revision.author.id) && block.revision.author.id !== viewer) continue;
                  } else if (block.revision.author.id === viewer || (reviewer && reviewer.id !== viewer)) continue;
                  items.push({
                    ...entry,
                    kind: revise ? 'reviseCitation' : 'checkCitation',
                    target: 'routes',
                    route: block.route,
                    step: block.step,
                    challenge: check.number,
                    cycle: block.step + (check.objections?.length ?? 0) * 10000,
                    author: revise ? objection.author.name : block.revision.author.name,
                    updatedAt: revise ? objection.createdAt : block.revision.createdAt,
                  });
                }
              }
            }
            for (const route of lemma.routes ?? []) {
              if (route.base !== entry.version) continue;
              for (const [index, issue] of route.challenges.entries()) {
                const round = currentRouteRound(issue);
                if (issue.resolvedAt || (round.answer ? issue.author : route.author).id !== viewer) continue;
                items.push({
                  ...entry,
                  kind: round.answer ? 'verifyRoute' : 'replyRoute',
                  target: 'routes',
                  route: route.number,
                  challenge: index + 1,
                  challengeRound: issue.followUps?.length ? issue.followUps.length + 1 : undefined,
                  cycle: issue.followUps?.length,
                  step: issue.step,
                  sourcePassage:
                    issue.sourceStep && route.continuation
                      ? { route: route.continuation.route, step: issue.sourceStep }
                      : undefined,
                  author: round.answer ? route.author.name : issue.author.name,
                  updatedAt: round.answer?.createdAt ?? round.createdAt,
                });
              }
            }
            for (const report of reports) {
              if (
                !proof ||
                report.number !== lemma.number ||
                report.version !== entry.version ||
                report.closed ||
                report.response?.verdict !== 'dispute'
              )
                continue;
              const task = lemma.corrections?.find(item => item.reviewId === report.id);
              const kind = task?.body
                ? assigned?.id === viewer && 'applyCorrection'
                : task && members.has(task.editor.id)
                  ? task.editor.id === viewer && 'draftCorrection'
                  : group.owner === actor.key && 'assignCorrection';
              if (!kind) continue;
              items.push({
                ...entry,
                kind,
                target: 'routes',
                reviewId: report.id,
                step: task?.step ?? report.focusStep,
                author: task?.body ? task.editor.name : report.reviewer.name,
                updatedAt: task ? (lemma.updatedAt ?? report.response.createdAt) : report.response.createdAt,
              });
            }
          }
          if (!proof) {
            if (prerequisites && (assigned?.id === viewer || (!group.offer && !assigned))) {
              items.push({
                ...entry,
                kind: assigned ? 'prove' : 'claim',
                target: 'lemma',
                author: lemma.proposer.name,
                updatedAt: lemma.updatedAt ?? board!.updatedAt,
              });
            }
            continue;
          }
          const verdict = proof.reviews.at(-1);
          const wrote = wroteLemma(lemma, viewer);
          const pending = !verdict || verdict.superseded;
          const eligible = !wrote && assigned?.id !== viewer && prerequisites;
          const item = {
            ...entry,
            target: 'lemma' as const,
            author: proof.author.name,
            updatedAt: proof.createdAt,
          };
          if (
            !group.offer &&
            !pending &&
            verdict.verdict === 'changes' &&
            prerequisites &&
            (!assigned || assigned.id === viewer)
          ) {
            items.push({
              ...item,
              kind: assigned ? 'changes' : 'claim',
              author: verdict.author.name,
              updatedAt: verdict.createdAt,
              cycle: proof.reviews.length,
            });
          } else if (group.offer && verdict && !pending && proof.author.id === viewer && verdict.author.id !== viewer) {
            items.push({
              ...item,
              kind: verdict.verdict,
              author: verdict.author.name,
              updatedAt: verdict.createdAt,
              cycle: proof.reviews.length,
            });
          } else if (pending && eligible) {
            items.push({
              ...item,
              kind: verdict?.superseded ? 'recheck' : 'review',
              cycle: proof.reviews.length,
              updatedAt: verdict?.superseded ? (lemma.updatedAt ?? proof.createdAt) : proof.createdAt,
            });
          } else if (
            !group.offer &&
            lemma.versions.length > 1 &&
            proof.author.id !== viewer &&
            (wrote ||
              lemma.proposer.id === viewer ||
              lemma.versions
                .slice(0, -1)
                .some(version => version.reviews.some(review => review.author.id === viewer)) ||
              threads.some(
                thread =>
                  thread.target !== 'note' &&
                  thread.section === lemma.number &&
                  thread.author.id === viewer &&
                  thread.version < lemma.versions.length,
              ))
          ) {
            items.push({ ...item, kind: 'revision' });
          }
        }
        for (const [section, history] of notes) {
          const latest = history.at(-1)!;
          if (history.length < 2 || latest.editor.id === viewer || (section > 0 && !ready.has(section))) continue;
          if (
            !history.some(edit => edit.editor.id === viewer) &&
            !threads.some(
              thread =>
                thread.target === 'note' &&
                thread.section === section &&
                thread.author.id === viewer &&
                thread.version < history.length,
            )
          )
            continue;
          items.push({
            ...base,
            kind: 'revision',
            target: 'note',
            number: section,
            section,
            lemmaTitle: lemmas[section - 1]?.title,
            author: latest.editor.name,
            version: history.length,
            updatedAt: latest.createdAt,
          });
        }
        for (const thread of threads) {
          const last = thread.replies.at(-1);
          if (last?.kind === 'resolve') continue;
          if (thread.target !== 'lemma' && thread.section > 0 && !ready.has(thread.section)) continue;
          const lemma = lemmas[thread.section - 1];
          const history = notes.get(thread.section);
          const edit = history?.at(-1);
          if (thread.target === 'note' && (!edit?.body || edit.proofVersion !== lemma?.versions.length)) continue;
          const source = thread.target === 'note' ? edit : lemma?.versions.at(-1);
          if (!source) continue;
          const writer = 'editor' in source ? source.editor : source.author;
          const version = (thread.target === 'note' ? history?.length : lemma?.versions.length)!;
          const turn = paperTurn(thread, version);
          if (turn === 'closed' || writer.id === thread.author.id) continue;
          if (turn === 'independent') {
            if (!lemma || !independentReader(thread, lemma, viewer)) continue;
          } else if ((turn === 'verify' ? thread.author.id : writer.id) !== viewer) continue;
          items.push({
            ...base,
            kind: turn,
            cycle: thread.replies.length,
            target: thread.target === 'lemma' ? 'annotation' : 'thread',
            number: thread.number,
            section: thread.section,
            lemmaTitle: lemma?.title,
            author: turn === 'verify' ? (last?.author.name ?? writer.name) : thread.author.name,
            version,
            updatedAt: [source.createdAt, last?.createdAt ?? thread.createdAt].sort().at(-1)!,
          });
        }
        if (!group.offer && items.length > firstItem && lemmas.length) {
          boards.push({
            groupId: group.id,
            questionId: question.id,
            lemmas: lemmas.map(({ number, title, dependsOn }) => ({ number, title, dependsOn })),
          });
        }
      }
    }
    items.sort(
      (first, second) =>
        second.updatedAt.localeCompare(first.updatedAt) ||
        first.groupId.localeCompare(second.groupId) ||
        first.questionId.localeCompare(second.questionId) ||
        first.number - second.number,
    );
    const readPath = ['community', 'people', actor.key, 'desk-read.json'];
    const seen = new Set(this.storage.getRecord<string[]>(readPath) ?? []);
    const requested = new Set(readIds);
    const entries = items.map(({ cycle, ...item }) => {
      const id = crypto
        .createHash('sha256')
        .update(
          JSON.stringify([
            item.groupId,
            item.questionId,
            item.target,
            item.number,
            item.kind,
            item.version,
            item.updatedAt,
            cycle,
            ...(item.target === 'routes' ? [item.route, item.challenge, item.reviewId] : []),
          ]),
        )
        .digest('hex')
        .slice(0, 32);
      return { ...item, id, read: seen.has(id) || requested.has(id) };
    });
    if (requested.size)
      this.storage.saveRecord(
        readPath,
        entries.filter(item => item.read).map(item => item.id),
      );
    return { items: entries, boards };
  }
  studyGroup(actor: CommunityActor, id: string, threadId?: string): StudyGroup {
    const group = this.groups.get(id) ?? fail(404, '未找到小组。');
    if (group.offer && group.offer.status !== 'accepted') fail(404, '未找到小组。');
    const me = group.members.find(member => member.key === actor.key) ?? fail(404, '未找到小组。');
    const identity = (key: string) => ({ id: ratingPlayerId(key), name: this.who(key)! });
    const members = group.members.map(({ key }) => ({
      ...identity(key),
      mine: key === actor.key,
      owner: key === group.owner,
    }));
    const base = {
      ...this.groupSummary(group, actor)!,
      members,
      ...(actor.key === group.owner
        ? {
            invitations: group.invitations.map(entry => ({
              ...identity(entry.key),
              ...(entry.gap && { gapInvitation: entry.gap }),
            })),
          }
        : {}),
    };
    if (threadId || group.research) {
      const result = { ...base, sheets: [], contests: [], board: [], sharing: false, total: 0 };
      if (threadId) {
        const externalReviews = group.externalReviews
          ?.filter(item => item.questionId === threadId)
          .map(({ questionId, ...review }) => review);
        return {
          ...result,
          question: this.researchQuestion(group, threadId),
          ...(externalReviews?.length && { externalReviews }),
        };
      }
      const questions: ResearchSummary[] = [];
      for (const file of this.storage.listRecords(questionPath(id))) {
        if (!/^Q[a-f0-9]{16}\.json$/u.test(file)) continue;
        const question = this.researchQuestion(group, file.slice(0, -5));
        questions.push({
          id: question.id,
          title: question.title,
          author: question.author,
          count: question.notes.length,
          ...(question.board && { lemmaCount: question.board.lemmas.length }),
          updatedAt: [
            question.board?.updatedAt ?? '',
            question.paper?.updatedAt ?? '',
            question.notes.at(-1)?.createdAt ?? question.createdAt,
            question.manuscript?.editions.at(-1)?.createdAt ?? '',
          ]
            .sort()
            .at(-1)!,
          ...(question.manuscript && {
            edition: question.manuscript.editions.length,
            signed: question.manuscript.signatures.length,
            published: !!question.manuscript.publication,
          }),
        });
      }
      questions.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
      return { ...result, questions };
    }
    const current = new Map<string, ReturnType<typeof buildExercise>>();
    const sheets = group.sheets.map(sheet => {
      const tasks: string[] = [];
      for (const task of sheet.problems) {
        const exercise = current.get(task.id) ?? this.findExercise(task.id);
        if (!exercise || exercise.digest !== task.digest) continue;
        current.set(task.id, exercise);
        tasks.push(task.id);
      }
      return { id: sheet.id, title: sheet.title, tasks, originalCount: sheet.problems.length };
    });
    const totals = new Map(group.members.filter(member => member.sharing).map(member => [member.key, 0]));
    for (const exercise of current.values()) {
      for (const file of this.storage.listRecords(solvedPath(exercise))) {
        const key = file.slice(0, -5);
        if (totals.has(key)) totals.set(key, totals.get(key)! + 1);
      }
    }
    let rank = 0;
    const board = [...totals]
      .map(([key, solved]) => ({ ...identity(key), mine: key === actor.key, solved }))
      .sort((left, right) => right.solved - left.solved || left.name.localeCompare(right.name))
      .map((row, index, rows) => {
        if (rows[index - 1]?.solved !== row.solved) rank = index + 1;
        return { ...row, rank };
      });
    const contests = this.listContests(actor, true).contests.filter(contest => contest.team?.groupId === id);
    return {
      ...base,
      sheets,
      contests,
      board,
      sharing: me.sharing,
      total: current.size,
    };
  }
  changeGroup(actor: CommunityActor, id: string, raw: unknown) {
    const stored = this.groups.get(id) ?? fail(404, '未找到小组。');
    const summary = this.groupSummary(stored, actor) ?? fail(404, '未找到小组。');
    const input = parse(groupAction, raw, '小组设置无效。');
    const group = structuredClone(stored);
    if (input.action === 'respond' && input.invitationId !== summary.gapInvitation?.invitationId)
      return fail(409, '邀请已失效。');
    if (group.offer && group.offer.status !== 'accepted') {
      const offer = group.offer;
      if (offer.status !== 'pending' && offer.status !== 'proposed') return fail(409, '邀请已失效。');
      const guest = group.invitations[0] ?? fail(409, '邀请已失效。');
      if (!(input.action === 'respond' && !input.accept)) {
        const { steps } = this.publicProof(offer.problemId);
        const target = steps.find(step => step.id === offer.stepId && step.body && !step.supersededBy);
        if (
          !target ||
          (offer.source &&
            (!this.availablePeer(steps, target, offer.recipientId, offer.source.checkId) ||
              !this.publicEvidence(offer.source, offer.recipientId)))
        )
          return fail(409, '邀请已失效。');
      }
      if (input.action === 'proposeTerms' && summary.role === 'invited' && offer.status === 'pending') {
        offer.terms = input.terms;
        offer.status = 'proposed';
      } else if (input.action === 'respond' && !input.accept) {
        offer.status = summary.role === 'owner' ? 'withdrawn' : 'declined';
        group.invitations = [];
      } else if (
        (input.action === 'respond' && input.accept && offer.status === 'pending' && summary.role === 'invited') ||
        (input.action === 'acceptTerms' &&
          offer.status === 'proposed' &&
          summary.role === 'owner' &&
          input.terms === offer.terms)
      ) {
        group.members.push({ key: guest.key, sharing: false });
        group.invitations = [];
        offer.status = 'accepted';
      } else return fail(409, '邀请已失效。');
    } else if (
      input.action === 'proposeTerms' ||
      input.action === 'acceptTerms' ||
      (group.offer && (input.action === 'invite' || input.action === 'remove'))
    ) {
      return fail(400, '小组设置无效。');
    } else if (input.action === 'respond') {
      if (summary.role !== 'invited') fail(409, '邀请已失效。');
      group.invitations = group.invitations.filter(entry => entry.key !== actor.key);
      if (input.accept) {
        for (const item of group.externalReviews ?? []) {
          if (item.reviewer.id === ratingPlayerId(actor.key) && !item.response && !item.closed)
            item.closed = 'withdrawn';
        }
        group.members.push({ key: actor.key, sharing: false });
      }
    } else if (summary.role === 'invited') return fail(404, '未找到小组。');
    else if (input.action === 'requestExternal' || input.action === 'withdrawExternal') {
      if (group.owner !== actor.key || group.offer || !group.research) return fail(403, '只有研究组组长可以管理外审。');
      if (input.action === 'requestExternal') this.requestExternal(group, input);
      else {
        const review = group.externalReviews?.find(entry => entry.id === input.reviewId);
        if (!review || review.response || review.closed) return fail(409, '外审邀请已失效。');
        review.closed = 'withdrawn';
      }
    } else if (input.action === 'paper') return this.changePaper(actor, group, input);
    else if (input.action === 'lemma') return this.changeLemma(actor, group, input);
    else if (input.action === 'manuscript') return this.changeManuscript(actor, group, input);
    else if (input.action === 'question' || input.action === 'note') {
      if (!group.research) fail(404, '未找到研究问题。');
      const path = questionPath(id);
      const entry = {
        author: { id: ratingPlayerId(actor.key), name: this.who(actor.key)! },
        createdAt: this.iso(),
        body: input.body,
        reference: input.reference || undefined,
      };
      if (input.action === 'question') {
        if (this.storage.listRecords(path).length >= 100) fail(409, '每个研究组最多保留 100 个问题。');
        const threadId = `Q${crypto.randomBytes(8).toString('hex')}`;
        const question: ResearchQuestion = { ...entry, id: threadId, title: input.title, notes: [] };
        if (!this.storage.createRecord([...path, `${threadId}.json`], question)) fail(409, '题目编号冲突，请重试。');
        return { id, questionId: threadId };
      }
      const question = this.researchQuestion(group, input.questionId);
      if (question.notes.length >= 200) fail(409, '每个研究问题最多保留 200 条记录。');
      const note = { ...entry, id: `N${crypto.randomBytes(8).toString('hex')}`, kind: input.kind };
      this.storage.saveRecord([...path, `${question.id}.json`], { ...question, notes: [...question.notes, note] });
      return { id, questionId: question.id };
    } else if (group.research && !['invite', 'remove', 'leave', 'withdrawGap'].includes(input.action))
      fail(400, '小组设置无效。');
    else if (input.action === 'sharing') {
      group.members.find(entry => entry.key === actor.key)!.sharing = input.enabled;
    } else if (input.action === 'leave') {
      if (summary.role === 'owner') fail(409, '组长不能退出自己创建的小组。');
      group.members = group.members.filter(entry => entry.key !== actor.key);
    } else {
      if (summary.role !== 'owner') fail(403, '只有组长可以管理小组。');
      if (input.action === 'withdrawGap') {
        const index = group.invitations.findIndex(entry => entry.gap && entry.id === input.invitationId);
        if (index < 0) return fail(409, '邀请已失效。');
        group.invitations.splice(index, 1);
      } else if (input.action === 'invite') {
        const key =
          this.storage.getRecord<{ owner: string }>(handlePath(input.handle))?.owner ??
          fail(404, '未找到受邀成员，请核对公开名称。');
        if (group.members.some(entry => entry.key === key) || group.invitations.some(entry => entry.key === key))
          fail(409, '成员已加入或已受邀。');
        if (group.members.length + group.invitations.length >= 51) fail(409, '组员和待确认邀请合计最多 50 人。');
        const invitationId = 'n' + crypto.randomBytes(12).toString('hex');
        let gap: GroupSummary['gapInvitation'];
        if (input.gap) {
          if (!group.research || group.offer) return fail(400, '小组设置无效。');
          if (input.gap.recipientId && input.gap.recipientId !== ratingPlayerId(key)) return fail(409, '邀请已失效。');
          const { questionId, number, generation, paperGeneration, expertise, progress, obstacle } = input.gap;
          const question = this.researchQuestion(group, questionId);
          const lemma = question.board?.lemmas[number - 1];
          if (
            !lemma ||
            question.board?.generation !== generation ||
            (question.paper?.generation ?? 0) !== paperGeneration
          )
            return fail(409, '论文或引理已更新，请先核对最新版本。');
          const review = lemma.versions.at(-1)?.reviews.at(-1);
          const open = question.paper?.threads?.some(
            thread =>
              thread.target === 'lemma' && thread.section === number && thread.replies.at(-1)?.kind !== 'resolve',
          );
          if (review?.verdict === 'confirmed' && !review.superseded && !open)
            return fail(409, '引理有更新，请核对最新内容后重试。');
          gap = {
            invitationId,
            questionId,
            number,
            title: lemma.title,
            version: lemma.versions.length,
            expertise,
            progress,
            obstacle,
          };
        }
        group.invitations.push({ key, createdAt: this.iso(), id: invitationId, ...(gap && { gap }) });
      } else if (input.action === 'remove') {
        const key = this.memberKeys.get(input.member);
        if (!key || key === group.owner) fail(400, '小组设置无效。');
        if (group.invitations.some(entry => entry.key === key && entry.gap)) return fail(409, '邀请已失效。');
        group.members = group.members.filter(entry => entry.key !== key);
        group.invitations = group.invitations.filter(entry => entry.key !== key);
      } else if (input.action === 'sheet') {
        if (group.sheets.length >= 20) fail(409, '每个小组最多保留 20 份题单。');
        if (new Set(input.problems.map(task => task.id)).size !== input.problems.length)
          fail(400, '题单中不能有重复题目。');
        if (input.problems.some(task => this.findExercise(task.id)?.digest !== task.digest))
          fail(409, '请选择当前公开的题目版本。');
        group.sheets.unshift({
          id: `S${crypto.randomBytes(8).toString('hex')}`,
          title: input.title,
          problems: input.problems.map(({ id, digest }) => ({ id, digest })),
        });
      } else if (input.action === 'deleteSheet') {
        group.sheets = group.sheets.filter(sheet => sheet.id !== input.sheetId);
      } else {
        const sheet = group.sheets.find(entry => entry.id === input.sheetId) ?? fail(404, '小组题单不存在。');
        const eligible = new Map(
          group.members.filter(entry => entry.key !== group.owner).map(entry => [ratingPlayerId(entry.key), entry.key]),
        );
        const resolve = (member: string) => eligible.get(member) ?? fail(400, '请选择不同的已加入组员组成两队。');
        const players = [...input.A, ...input.B];
        if (new Set(players).size !== players.length) fail(400, '请选择不同的已加入组员组成两队。');
        const teams = { groupId: id, A: input.A.map(resolve), B: input.B.map(resolve) };
        return this.createHosted(
          actor,
          {
            title: input.title,
            startsAt: input.startsAt,
            minutes: input.minutes,
            acknowledged: true,
            visibility: 'private',
            invitees: players.map(member => this.who(resolve(member))!),
            problems: sheet.problems,
          },
          teams,
        );
      }
    }
    this.saveGroup(group);
    return { id };
  }
  scheduleHosted(actor: CommunityActor, raw: unknown) {
    return this.createHosted(actor, raw);
  }
  private createHosted(actor: CommunityActor, raw: unknown, teams?: GroupTeams) {
    this.requireProfile(actor);
    const input = parse(hostedInput, raw, '自办赛设置无效。');
    const now = this.now();
    const start = hostedStart(input.startsAt, now);
    const active = [...this.contests.values()].filter(
      contest =>
        contest.hosted && !contest.hosted.cancelled && contest.owner === actor.key && Date.parse(contest.endsAt) > now,
    );
    if (active.length >= 5) fail(409, '同时最多安排 5 场未结束的自办赛。');
    if (new Set(input.problems.map(problem => problem.id)).size !== input.problems.length)
      fail(400, '自办赛不能重复选题。');
    for (const problem of input.problems) {
      if (this.findExercise(problem.id)?.digest !== problem.digest) fail(409, '请选择当前公开的题目版本。');
    }
    if ((input.visibility === 'private') !== input.invitees.length > 0)
      fail(400, '私人赛需要邀请 1 至 50 位成员，公开赛无需邀请。');
    const invitees = new Set<string>();
    for (const name of input.invitees) {
      const member =
        this.storage.getRecord<{ owner: string }>(handlePath(name)) ?? fail(404, '未找到受邀成员，请核对公开名称。');
      if (member.owner === actor.key) fail(400, '不能邀请自己参赛。');
      invitees.add(member.owner);
    }
    return this.storeContest({
      id: `H${crypto.randomBytes(8).toString('hex')}`,
      owner: actor.key,
      title: input.title,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + input.minutes * 60000).toISOString(),
      problems: input.problems.map(({ id, digest }) => ({ id, digest })),
      teams,
      hosted: { visibility: input.visibility, invitees: [...invitees], revision: 1, updatedAt: this.iso() },
    });
  }
  changeHosted(actor: CommunityActor, id: string, raw: unknown) {
    const contest = this.contestFor(id, actor);
    const hosted = contest.hosted ?? fail(404, '自办赛不存在或未受邀。');
    const input = parse(hostedChange, raw, '自办赛设置无效。');
    const now = this.now();
    if (input.action !== 'register' && contest.owner !== actor.key) fail(403, '只有主办人可以管理这场比赛。');
    if (hosted.cancelled || now >= Date.parse(contest.startsAt)) fail(409, '比赛已取消或已开赛，无法再修改。');
    if ((hosted.revision ?? 1) !== input.revision) fail(409, '赛程已更新，请刷新后重试。');
    const next = { ...contest, hosted: { ...hosted } };
    if (input.action === 'register') {
      if (contest.owner === actor.key) fail(403, '主办人只能观赛。');
      this.requireProfile(actor);
      const registrations = hosted.registrations ?? [];
      if (registrations.some(entry => entry.owner === actor.key) === input.registered) return this.contest(id, actor);
      next.hosted.registrations = input.registered
        ? [...registrations, { owner: actor.key, revision: input.revision }]
        : registrations.filter(entry => entry.owner !== actor.key);
    } else {
      if (input.action === 'cancel') next.hosted.cancelled = true;
      else {
        const start = hostedStart(input.startsAt, now);
        next.title = input.title;
        next.startsAt = new Date(start).toISOString();
        next.endsAt = new Date(start + input.minutes * 60000).toISOString();
        if (next.title === contest.title && next.startsAt === contest.startsAt && next.endsAt === contest.endsAt)
          return this.contest(id, actor);
      }
      next.hosted.revision = input.revision + 1;
      next.hosted.updatedAt = this.iso();
    }
    this.storage.saveRecord([...contestPath, `${id}.json`], next);
    this.contests.set(id, next);
    return this.contest(id, actor);
  }
  private storeContest(contest: Contest) {
    const { id } = contest;
    if (!this.storage.createRecord([...contestPath, `${id}.json`], contest)) fail(409, '题目编号冲突，请重试。');
    this.indexContest(contest);
    return { id };
  }
  private settleRatings(now: number) {
    const ended = [...this.contests.values()]
      .filter(
        contest =>
          contest.ratingVersion === 1 && Date.parse(contest.endsAt) <= now && !this.ratingRounds.has(contest.id),
      )
      .sort(
        (left, right) =>
          left.endsAt.localeCompare(right.endsAt) || Number(left.id.slice(1)) - Number(right.id.slice(1)),
      );
    for (const contest of ended) {
      const submissions = this.contestSubmissions.get(contest.id)!.map(id => this.submissionRecord(id));
      const result = rateContest(contest, submissions, this.ratingHistories);
      if (!result) break;
      this.ratingRounds.set(contest.id, result);
    }
  }
  ratings(actor?: CommunityActor): { players: RatingPlayer[] } {
    return this.rankedPlayers(actor);
  }
  private rankedPlayers(actor?: CommunityActor, owners?: ReadonlySet<string>): { players: RatingPlayer[] } {
    this.settleRatings(this.now());
    let rank = 0;
    const players = [...this.ratingHistories]
      .filter(([key]) => !owners || owners.has(key))
      .map(([key, history]) => {
        const last = history.at(-1)!;
        return {
          id: ratingPlayerId(key),
          name: this.who(key)!,
          mine: key === actor?.key,
          rating: last.after,
          delta: last.delta,
          games: history.length,
          peak: history.reduce((peak, event) => Math.max(peak, event.after), 0),
        };
      })
      .sort((left, right) => right.rating - left.rating || left.name.localeCompare(right.name))
      .map((player, index, rows) => {
        if (rows[index - 1]?.rating !== player.rating) rank = index + 1;
        return { ...player, rank };
      });
    return { players };
  }
  ratingProfile(id: string, actor?: CommunityActor): RatingProfile {
    const player = this.ratings(actor).players.find(row => row.id === id) ?? fail(404, '未找到选手的等级分记录。');
    const key = [...this.ratingHistories.keys()].find(owner => ratingPlayerId(owner) === id)!;
    return { player, history: this.ratingHistories.get(key)!, contributions: this.contributionSummary(key).counts };
  }
  methodRecords(): MethodRecord[] {
    const groups = new Map<string, MethodRecord[]>();
    const names = new Map<string, string>();
    const identity = (author: ProofStep['author']) => {
      const owner = this.memberKeys.get(author.id);
      const name = names.get(author.id) ?? (owner && this.profile(owner)?.handle) ?? author.name;
      names.set(author.id, name);
      return { id: author.id, name };
    };
    for (const file of this.storage.listRecords(['community', 'public-proofs'])) {
      const problemId = /^problem-([a-z0-9][a-z0-9-]{0,95})\.json$/u.exec(file)?.[1];
      if (!problemId) continue;
      const records = this.storage.getRecord<StoredProofStep[]>(proofPath(problemId)) ?? [];
      const current = currentProofSteps(records);
      for (const step of records) {
        if (
          !step.body ||
          current.get(step.originalId ?? step.id) !== step.id ||
          step.kind === 'reference' ||
          step.gapResolution
        )
          continue;
        const add = (kind: MethodRecord['kind'], authors: ProofStep['author'][], text: string, createdAt: string) => {
          for (const { id: method, index } of methodMentions(text)) {
            const start = index > 160 ? index - 96 : 0;
            const excerpt =
              (start ? '…' : '') + text.slice(start, start + 300) + (text.length > start + 300 ? '…' : '');
            const key = method + ':' + problemId;
            const bucket = groups.get(key) ?? [];
            bucket.push({
              method,
              problemId,
              stepId: step.id,
              kind,
              authors: authors.map(identity),
              excerpt,
              createdAt,
            });
            bucket.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
            if (bucket.length > 8) bucket.pop();
            groups.set(key, bucket);
          }
        };
        add(
          step.joint ? 'joint' : step.checkId ? 'check' : step.kind,
          step.joint ? [step.author, step.joint.coauthor] : [step.author],
          step.title ? step.title + ' · ' + step.body : step.body,
          step.createdAt,
        );
        for (const review of step.reviews ?? [])
          if (review.body.trim()) add('review', [review.author], review.body, review.createdAt);
      }
    }
    return [...groups.values()].flat();
  }
  researchProfile(id: string): PublicResearcher {
    const key = this.memberKeys.get(id) ?? fail(404, '未找到社区成员。');
    const profile = this.profile(key) ?? fail(404, '未找到社区成员。');
    const records: ResearchRecord[] = [];
    const names = new Map<string, string>();
    const colleague = (person: ProofStep['author'], role: ResearchRecord['colleagues'][number]['role']) => {
      const owner = this.memberKeys.get(person.id);
      if (!owner || person.id === id) return [];
      const name = names.get(person.id) ?? this.profile(owner)?.handle;
      if (!name) return [];
      names.set(person.id, name);
      return [{ id: person.id, name, role }];
    };
    const excerpt = (body: string) => (body.length <= 360 ? body : body.slice(0, 360) + '…');
    for (const file of this.storage.listRecords(['community', 'public-proofs'])) {
      const problemId = /^problem-([a-z0-9][a-z0-9-]{0,95})\.json$/u.exec(file)?.[1];
      if (!problemId) continue;
      const steps = this.storage.getRecord<StoredProofStep[]>(proofPath(problemId)) ?? [];
      const current = currentProofSteps(steps);
      const live = steps.filter(step => step.body && current.get(step.originalId ?? step.id) === step.id);
      const byId = new Map(live.map(step => [step.id, step]));
      const checkers = new Map<string, Map<string, ProofStep['author']>>();
      for (const result of live) {
        if (!result.checkId || !result.parentId) continue;
        const parent = byId.get(result.parentId);
        if (!parent || !proofAuthor(parent, id)) continue;
        const people = checkers.get(parent.id) ?? new Map<string, ProofStep['author']>();
        people.set(result.author.id, result.author);
        checkers.set(parent.id, people);
      }
      for (const step of live) {
        const own = step.author.id === id;
        const reviews = (step.reviews ?? []).filter(review => review.body.trim());
        if (own || step.joint?.coauthor.id === id) {
          const colleagues: ResearchRecord['colleagues'] = [];
          if (step.joint) colleagues.push(...colleague(own ? step.joint.coauthor : step.author, 'coauthor'));
          const parent = step.checkId && step.parentId ? byId.get(step.parentId) : undefined;
          if (parent) {
            colleagues.push(...colleague(parent.author, 'reviewed'));
            if (parent.joint) colleagues.push(...colleague(parent.joint.coauthor, 'reviewed'));
          }
          const reviewers = new Map(checkers.get(step.id));
          for (const review of reviews) reviewers.set(review.author.id, review.author);
          for (const person of reviewers.values()) colleagues.push(...colleague(person, 'reviewer'));
          records.push({
            problemId,
            stepId: step.id,
            createdAt: step.createdAt,
            kind: step.joint ? 'joint' : step.checkId ? 'check' : step.kind,
            title: step.title,
            excerpt: excerpt(step.body),
            contribution: step.joint?.contributions[own ? 0 : 1],
            colleagues,
          });
        }
        for (const review of reviews) {
          if (review.author.id !== id || proofAuthor(step, id)) continue;
          const colleagues = colleague(step.author, 'reviewed');
          if (step.joint) colleagues.push(...colleague(step.joint.coauthor, 'reviewed'));
          records.push({
            problemId,
            stepId: step.id,
            createdAt: review.createdAt,
            kind: 'review',
            title: step.title,
            excerpt: excerpt(review.body),
            colleagues,
          });
        }
      }
    }
    records.sort(
      (left, right) => right.createdAt.localeCompare(left.createdAt) || left.stepId.localeCompare(right.stepId),
    );
    return { id, name: profile.handle, records };
  }
  memberProfile(id: string, actor?: CommunityActor): CommunityMember {
    const key = this.memberKeys.get(id) ?? fail(404, '未找到社区成员。');
    const profile = this.profile(key) ?? fail(404, '未找到社区成员。');
    const catalog = this.publicExercises();
    const player = this.ratings(actor).players.find(row => row.id === id);
    const result: CommunityMember = {
      id,
      name: profile.handle,
      mine: key === actor?.key,
      contributions: this.contributionSummary(key, catalog).counts,
      published: catalog.filter(entry => entry.owner === key).map(entry => entry.problem.id),
    };
    if (actor && !result.mine) result.following = this.followedIds(actor).includes(id);
    if (player) result.rating = { player, history: this.ratingHistories.get(key)! };
    if (profile.showSolved) {
      result.solved = exercises
        .filter(exercise => this.storage.getRecord([...solvedPath(exercise), `${key}.json`]))
        .map(exercise => exercise.problem.id);
    }
    return result;
  }
  setMemberVisibility(actor: CommunityActor, id: string, raw: unknown) {
    if (id !== ratingPlayerId(actor.key)) fail(403, '只能修改自己主页的公开设置。');
    const profile = this.requireProfile(actor);
    const { showSolved } = parse(z.object({ showSolved: z.boolean() }).strict(), raw, '主页公开设置无效。');
    this.storage.saveRecord(['community', 'profiles', `${actor.key}.json`], {
      ...profile,
      showSolved,
    } satisfies Profile);
    return this.memberProfile(id, actor);
  }
  private followedIds(actor: CommunityActor) {
    return this.storage.getRecord<string[]>(['community', 'people', actor.key, 'following.json']) ?? [];
  }
  setFollowing(actor: CommunityActor, id: string, raw: unknown) {
    const { following } = parse(z.object({ following: z.boolean() }).strict(), raw, '关注设置无效。');
    if (id === ratingPlayerId(actor.key)) fail(400, '不能关注自己。');
    if (!this.memberKeys.has(id)) fail(404, '未找到社区成员。');
    const ids = this.followedIds(actor);
    if (ids.includes(id) !== following) {
      if (following && ids.length >= 200) fail(409, '最多可关注 200 位成员。');
      this.storage.saveRecord(
        ['community', 'people', actor.key, 'following.json'],
        following ? [id, ...ids] : ids.filter(current => current !== id),
      );
    }
    return { following };
  }
  following(actor: CommunityActor): CommunityFollowing {
    const members: CommunityFollowing['members'] = [];
    const authors = new Map<string, string>();
    for (const id of this.followedIds(actor)) {
      const key = this.memberKeys.get(id);
      if (!key || key === actor.key) continue;
      const profile = this.profile(key);
      if (!profile) continue;
      members.push({ id, name: profile.handle });
      authors.set(key, id);
    }
    const { players } = this.rankedPlayers(actor, new Set([actor.key, ...authors.keys()]));
    const activity: CommunityFollowing['activity'] = [];
    if (!authors.size) return { members, players, activity };
    const limit = 30;
    for (const [key, authorId] of authors) {
      for (const event of this.ratingHistories.get(key)?.slice(-limit) ?? []) {
        const { id, title, rank, participants, after, delta, endsAt } = event;
        activity.push({
          kind: 'contest',
          authorId,
          createdAt: endsAt,
          contest: { id, title, rank, participants, after, delta },
        });
      }
    }
    for (const exercise of this.publicExercises()) {
      const { id: taskId, contribution } = exercise.problem;
      const authorId = exercise.owner && authors.get(exercise.owner);
      if (authorId && contribution) {
        activity.push({ kind: 'problem', authorId, taskId, createdAt: contribution.publishedAt });
      }
      for (const post of this.threadRecords(exercise)) {
        if (post.kind !== 'solution' || post.parentId || !post.body) continue;
        const writer = authors.get(post.owner);
        if (writer)
          activity.push({ kind: 'solution', authorId: writer, taskId, postId: post.id, createdAt: post.createdAt });
      }
    }
    const eventId = (item: CommunityFollowing['activity'][number]) =>
      item.kind === 'contest' ? item.contest.id : item.kind === 'solution' ? item.postId : item.taskId;
    activity.sort(
      (left, right) =>
        right.createdAt.localeCompare(left.createdAt) ||
        eventId(left).localeCompare(eventId(right)) ||
        left.authorId.localeCompare(right.authorId),
    );
    return { members, players, activity: activity.slice(0, limit) };
  }
  private virtualRun(actor: CommunityActor, contest: Contest) {
    return this.storage.getRecord<VirtualRun>(virtualPath(actor.key, contest.id));
  }
  private virtualAttempts(actor: CommunityActor, id: string) {
    return this.ownSubmissions(actor.key).filter(item => item.practice?.virtualContestId === id);
  }
  private replayPhase(contest: Contest, now: number, actor?: CommunityActor): ContestSummary['replay'] {
    if (!actor || now < Date.parse(contest.endsAt)) return;
    const run = this.virtualRun(actor, contest);
    if (run) return now < Date.parse(run.endsAt) ? 'live' : 'ended';
  }
  private visibleContest(contest: Contest, actor?: CommunityActor) {
    if (contest.teams && !this.groups.get(contest.teams.groupId)?.members.some(entry => entry.key === actor?.key))
      return false;
    return (
      contest.hosted?.visibility !== 'private' ||
      (!!actor && (actor.key === contest.owner || contest.hosted.invitees.includes(actor.key)))
    );
  }
  private contestFor(id: string, actor?: CommunityActor) {
    const contest = this.contests.get(id);
    if (!contest || !this.visibleContest(contest, actor))
      return fail(404, id.startsWith('H') ? '自办赛不存在或未受邀。' : '周赛不存在。');
    return contest;
  }
  private contestInfo(contest: Contest, now: number, actor?: CommunityActor): ContestSummary {
    const summary = contestSummary(contest, now);
    if (contest.teams && actor)
      summary.team = {
        groupId: contest.teams.groupId,
        side: contest.teams.A.includes(actor.key) ? 'A' : contest.teams.B.includes(actor.key) ? 'B' : undefined,
      };
    if (contest.hosted) {
      if (contest.hosted.cancelled) summary.phase = 'ended';
      summary.hosted = {
        visibility: contest.hosted.visibility,
        host: this.who(contest.owner)!,
        mine: actor?.key === contest.owner,
        revision: contest.hosted.revision ?? 1,
        cancelled: !!contest.hosted.cancelled,
        registered: !!actor && !!contest.hosted.registrations?.some(entry => entry.owner === actor.key),
        registrationCount: contest.hosted.registrations?.length ?? 0,
      };
    } else summary.replay = this.replayPhase(contest, now, actor);
    return summary;
  }
  listContests(actor?: CommunityActor, hosted = false) {
    const now = this.now();
    return {
      contests: [...this.contests.values()]
        .filter(contest => !!contest.hosted === hosted && this.visibleContest(contest, actor))
        .map(contest => this.contestInfo(contest, now, actor))
        .sort((left, right) => {
          if (left.phase === 'ended' && right.phase === 'ended') return right.startsAt.localeCompare(left.startsAt);
          if (left.phase === 'ended') return 1;
          if (right.phase === 'ended') return -1;
          return left.startsAt.localeCompare(right.startsAt);
        }),
    };
  }
  private officialResults(contest: Contest, actor?: CommunityActor) {
    const submissions = this.contestSubmissions.get(contest.id)!.map(key => this.submissionRecord(key));
    return contestResults(contest, submissions, key => this.who(key)!, actor);
  }
  contest(id: string, actor?: CommunityActor, viaToken = false): ContestDetail {
    const viewer = viaToken ? undefined : actor;
    const contest = this.contestFor(id, viewer);
    const now = this.now();
    const summary = this.contestInfo(contest, now, viewer);
    const results = this.officialResults(contest, contest.hosted ? viewer : actor);
    const finalHosted = summary.hosted && !summary.hosted.cancelled && summary.phase === 'ended' && !results.pending;
    if (summary.rated && summary.phase === 'ended') this.settleRatings(now);
    const round = this.ratingRounds.get(id);
    const standings = results.standings
      .filter(row => row.rank <= 50 || row.mine || (finalHosted && summary.hosted?.mine))
      .map(({ key, ...row }) => {
        const change = round?.changes.get(key);
        return change ? { ...row, playerId: ratingPlayerId(key), change } : row;
      });
    return {
      ...summary,
      ...(summary.hosted?.mine && contest.hosted?.visibility === 'private'
        ? { invitees: contest.hosted.invitees.map(key => this.who(key)!) }
        : {}),
      ...(summary.hosted?.mine
        ? { registrants: (contest.hosted?.registrations ?? []).map(entry => this.who(entry.owner)!) }
        : {}),
      ...(finalHosted ? { statistics: results.statistics } : {}),
      ...(contest.teams
        ? { rosters: { A: contest.teams.A.map(key => this.who(key)!), B: contest.teams.B.map(key => this.who(key)!) } }
        : {}),
      serverTime: new Date(now).toISOString(),
      organizer: contest.hosted ? !!summary.hosted?.mine : !!actor?.admin || actor?.key === contest.owner,
      ratingState: summary.rated && summary.phase === 'ended' ? (round?.state ?? 'waiting') : undefined,
      problems: summary.hosted?.cancelled ? [] : this.contestProblems(contest, summary.phase, results),
      attempts: results.attempts,
      standings,
      pending: results.pending,
    };
  }
  private contestProblems(
    contest: Contest,
    phase: ContestSummary['phase'],
    results: ReturnType<typeof contestResults>,
  ) {
    if (phase === 'upcoming') return [];
    return contest.problems.flatMap(problem => {
      const exercise = this.findExercise(problem.id, { contestId: contest.id });
      if (!exercise || exercise.digest !== problem.digest) return [];
      return [
        {
          ...exercise.problem,
          digest: problem.digest,
          hint: phase === 'ended' ? exercise.problem.hint : problemText(''),
          solved: !!results.solved?.has(problem.id),
          solvers: results.counts.get(problem.id) ?? 0,
          lastAttemptAt: results.attempts.find(item => item.taskId === problem.id)?.submittedAt,
        },
      ];
    });
  }
  private virtualProblemsReady(contest: Contest) {
    return contest.problems.every(problem => this.findExercise(problem.id)?.digest === problem.digest);
  }
  startVirtual(actor: CommunityActor, id: string, raw: unknown) {
    parse(startVirtualInput, raw, '请先确认开始虚拟赛。');
    if (id.startsWith('H')) fail(404, '周赛不存在。');
    const contest = this.contests.get(id) ?? fail(404, '周赛不存在。');
    if (actor.admin || actor.key === contest.owner) fail(403, '出题人和管理员不能参赛。');
    const now = this.now();
    if (now < Date.parse(contest.endsAt)) fail(409, '原赛尚未结束或仍有提交在校验。');
    if (this.virtualRun(actor, contest)) return this.virtualContest(actor, id);
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    if (this.officialResults(contest).pending) fail(409, '原赛尚未结束或仍有提交在校验。');
    if (!this.virtualProblemsReady(contest)) fail(409, '赛题已撤下或版本已更新，虚拟赛不可用。');
    const duration = Date.parse(contest.endsAt) - Date.parse(contest.startsAt);
    this.storage.createRecord(virtualPath(actor.key, contest.id), {
      startsAt: new Date(now).toISOString(),
      endsAt: new Date(now + duration).toISOString(),
    } satisfies VirtualRun);
    return this.virtualContest(actor, id);
  }
  virtualContest(actor: CommunityActor, id: string): ContestDetail {
    const contest = this.contests.get(id) ?? fail(404, '周赛不存在。');
    const run = this.virtualRun(actor, contest) ?? fail(404, '你还没有开始这场虚拟赛。');
    const now = this.now();
    const session = { ...contest, ...run, ratingVersion: undefined };
    const summary = contestSummary(session, now);
    const submissions = this.virtualAttempts(actor, id);
    const results = contestResults(session, submissions, key => this.who(key)!, actor);
    const mine = results.standings[0];
    const incomplete = !this.virtualProblemsReady(contest);
    const virtual: NonNullable<ContestDetail['virtual']> = {
      solved: mine?.solved ?? 0,
      penalty: mine?.penalty ?? 0,
      incomplete,
    };
    let standings: ContestDetail['standings'] = [];
    if (summary.phase === 'ended' && !results.pending && !incomplete) {
      const history = this.officialResults(contest, actor).standings;
      virtual.field = history.length;
      if (
        history.length &&
        submissions.some(
          item => !item.practice?.interrupted && (item.status === 'accepted' || item.status === 'rejected'),
        )
      ) {
        virtual.rank =
          1 +
          history.filter(
            row => row.solved > virtual.solved || (row.solved === virtual.solved && row.penalty < virtual.penalty),
          ).length;
      }
      standings = history.filter(row => row.rank <= 50 || row.mine).map(({ key: _key, ...row }) => row);
    }
    return {
      ...summary,
      virtual,
      serverTime: new Date(now).toISOString(),
      organizer: false,
      problems: incomplete ? [] : this.contestProblems(contest, summary.phase, results),
      attempts: results.attempts,
      standings,
      pending: results.pending,
    };
  }
  submitVirtual(actor: CommunityActor, id: string, raw: unknown) {
    const contest = this.contests.get(id) ?? fail(404, '周赛不存在。');
    if (actor.admin || actor.key === contest.owner) fail(403, '出题人和管理员不能参赛。');
    const run = this.virtualRun(actor, contest) ?? fail(404, '你还没有开始这场虚拟赛。');
    const now = this.now();
    if (now < Date.parse(run.startsAt) || now >= Date.parse(run.endsAt)) fail(409, '不在比赛时间内。');
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    if (!this.virtualProblemsReady(contest)) fail(409, '赛题已撤下或版本已更新，虚拟赛不可用。');
    const input = parse(practiceInput, raw, '提交字段无效。');
    const exercise = this.findExercise(input.taskId, { virtualContestId: id }) ?? fail(404, '社区题目不存在。');
    if (input.digest !== exercise.digest) fail(409, '题目版本已更新，请刷新后重新提交。');
    return this.enqueue(actor, this.practiceSubmission(actor, exercise, input.proof, { virtualContestId: id }, now));
  }
  submitContest(actor: CommunityActor, id: string, raw: unknown) {
    const contest = this.contestFor(id, actor);
    if (contest.hosted?.cancelled) fail(409, '比赛已取消。');
    if (contest.hosted && actor.key === contest.owner) fail(403, '主办人只能观赛。');
    if (!contest.hosted && (actor.admin || actor.key === contest.owner)) fail(403, '出题人和管理员不能参赛。');
    const now = this.now();
    if (contestSummary(contest, now).phase !== 'live') fail(409, '不在比赛时间内。');
    this.requireProfile(actor);
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    const input = parse(practiceInput, raw, '提交字段无效。');
    const exercise = this.findExercise(input.taskId, { contestId: id }) ?? fail(404, '社区题目不存在。');
    if (input.digest !== exercise.digest) fail(409, '题目版本已更新，请刷新后重新提交。');
    return this.enqueue(actor, this.practiceSubmission(actor, exercise, input.proof, { contestId: id }, now));
  }
  moderate(actor: CommunityActor, id: string, action: string, raw: unknown) {
    const record = this.contribution(id);
    if (!record || record.status !== 'published') return fail(404, '社区题目不存在。');
    if (action === 'report') {
      const { reason } = parse(
        z.object({ reason: z.enum(['statement', 'duplicate', 'rights', 'other']) }).strict(),
        raw,
      );
      this.storage.saveRecord([...reportPath(id), `${actor.key}.json`], { reason, at: this.iso() });
    } else {
      if (!actor.admin && !(action === 'withdraw' && record.owner === actor.key)) fail(403, '无权管理这道练习题。');
      const update =
        action === 'withdraw'
          ? { status: 'withdrawn' as const, featured: false }
          : parse(z.object({ featured: z.boolean() }).strict(), raw);
      this.storage.saveRecord(contributionPath(id), {
        ...record,
        ...update,
        revision: record.revision + 1,
        updatedAt: this.iso(),
      } satisfies Contribution);
    }
    return { ok: true };
  }
  private findExercise(
    id: string,
    {
      reference,
      contestId,
      virtualContestId,
    }: { reference?: number; contestId?: string; virtualContestId?: string } = {},
    checkId?: string,
  ): ReturnType<typeof buildExercise> | undefined {
    if (contestId?.startsWith('H')) {
      const problem = this.contests.get(contestId)?.problems.find(entry => entry.id === id);
      if (!problem) return;
      const current = this.findExercise(id);
      return current?.digest === problem.digest ? current : undefined;
    }
    if (contestId || virtualContestId) {
      const contest = this.reserved.get(id);
      if (!contest || contest.id !== (contestId ?? virtualContestId)) return;
      const record = this.contribution(id);
      if (!record || record.status === 'withdrawn' || (virtualContestId && record.status !== 'published')) return;
      const exercise = buildExercise(practiceProblem(record), record.owner);
      return contest.problems.some(problem => problem.id === id && problem.digest === exercise.digest)
        ? exercise
        : undefined;
    }
    const lesson = exercises.find(entry => entry.problem.id === id);
    if (lesson) return lesson;
    const record = this.contribution(id);
    if (
      !record ||
      (reference
        ? record.status !== 'draft' || record.revision !== reference || record.checkId !== checkId
        : record.status !== 'published')
    )
      return;
    return buildExercise(practiceProblem(record), record.owner);
  }
  private publicExercises(actor?: CommunityActor) {
    const community = this.contributions()
      .filter(record => record.status === 'published')
      .sort((left, right) => right.publishedAt!.localeCompare(left.publishedAt!))
      .map(record => {
        const reports = reportPath(record.id);
        const problem = practiceProblem(record);
        problem.contribution = {
          author: this.who(record.owner)!,
          authorId: ratingPlayerId(record.owner),
          source: record.source,
          publishedAt: record.publishedAt!,
          featured: !!record.featured,
          mine: record.owner === actor?.key,
          reported: !!actor && !!this.storage.getRecord([...reports, `${actor.key}.json`]),
          reports: actor?.admin
            ? this.storage
                .listRecords(reports)
                .map(file => this.storage.getRecord<{ reason: PracticeReport }>([...reports, file])!.reason)
            : undefined,
        };
        return buildExercise(problem, record.owner);
      });
    return [...exercises, ...community];
  }
  private threadRecords(exercise: ReturnType<typeof buildExercise>) {
    const path = discussionPath(exercise);
    return this.storage
      .listRecords(path)
      .map(file => this.storage.getRecord<StoredPost>([...path, file]))
      .filter((item): item is StoredPost => !!item);
  }
  home(): PracticeHome {
    const now = this.now();
    const since = now - 7 * 86_400_000;
    const recent = (at: string) => {
      const time = Date.parse(at);
      return time >= since && time <= now;
    };
    const hot: PracticeHome['hot'] = [];
    const activity: PracticeActivity[] = [];
    const authors = new Map<string, { name: string; tasks: Set<string> }>();
    const credit = (key: string, taskId: string) => {
      let author = authors.get(key);
      if (!author) {
        author = { name: this.who(key)!, tasks: new Set() };
        authors.set(key, author);
      }
      author.tasks.add(taskId);
      return author.name;
    };
    for (const exercise of this.publicExercises()) {
      const { id: taskId, contribution } = exercise.problem;
      if (contribution && exercise.owner && recent(contribution.publishedAt)) {
        activity.push({
          taskId,
          kind: 'problem',
          author: credit(exercise.owner, taskId),
          createdAt: contribution.publishedAt,
        });
      }
      for (const post of this.threadRecords(exercise)) {
        if (!post.body || !recent(post.createdAt)) continue;
        activity.push({
          taskId,
          kind: post.kind,
          postId: post.id,
          reply: !!post.parentId,
          author: credit(post.owner, taskId),
          createdAt: post.createdAt,
        });
      }
      const path = solvedPath(exercise);
      let solvers = 0;
      for (const file of this.storage.listRecords(path)) {
        if (file === `${exercise.owner}.json`) continue;
        const solve = this.storage.getRecord<{ checkedAt: string }>([...path, file]);
        if (solve && recent(solve.checkedAt)) solvers++;
      }
      if (solvers) hot.push({ taskId, solvers });
    }
    const eventId = (item: PracticeActivity) => (item.kind === 'problem' ? item.taskId : item.postId);
    activity.sort(
      (left, right) => right.createdAt.localeCompare(left.createdAt) || eventId(left).localeCompare(eventId(right)),
    );
    const counts = { problem: 0, discussion: 0, solution: 0 };
    return {
      activity: activity.filter(item => ++counts[item.kind] <= 10),
      hot: hot
        .sort((left, right) => right.solvers - left.solvers || left.taskId.localeCompare(right.taskId))
        .slice(0, 5),
      contributors: [...authors.values()]
        .map(({ name, tasks }) => ({ name, problems: tasks.size }))
        .sort((left, right) => right.problems - left.problems || left.name.localeCompare(right.name))
        .slice(0, 5),
      contests: this.listContests().contests.slice(0, 3),
    };
  }
  private canExplain(exercise: ReturnType<typeof buildExercise>, actor?: CommunityActor) {
    return (
      !!actor &&
      (exercise.owner === actor.key || !!this.storage.getRecord([...solvedPath(exercise), `${actor.key}.json`]))
    );
  }
  private storedLists() {
    return this.storage
      .listRecords(listsPath)
      .map(file => this.storage.getRecord<StoredList>([...listsPath, file]))
      .filter(record => !!record);
  }
  private visibleList(
    record: StoredList,
    actor: CommunityActor | undefined,
    versions: Map<string, string | undefined>,
    saved?: ReadonlySet<string>,
  ): PracticeList | undefined {
    const { owner, ...list } = record;
    const mine = owner === actor?.key;
    if (!mine && !list.published) return;
    const items = list.items.filter(item => {
      if (!versions.has(item.id)) versions.set(item.id, this.findExercise(item.id)?.digest);
      return versions.get(item.id) === item.digest;
    });
    if (!mine && !items.length) return;
    const result: PracticeList = { ...list, items, mine, author: this.profile(owner)?.handle };
    if (list.published && items.length && saved?.has(list.id)) result.bookmarked = true;
    return result;
  }
  private savedListIds(actor?: CommunityActor) {
    return new Set(actor ? this.storage.getRecord<string[]>(listBookmarksPath(actor.key)) : undefined);
  }
  private savedLists(actor: CommunityActor) {
    const saved = this.savedListIds(actor);
    const versions = new Map<string, string | undefined>();
    const lists: PracticeList[] = [];
    for (const id of saved) {
      const record = this.storage.getRecord<StoredList>(listPath(id));
      if (!record?.published) continue;
      const list = this.visibleList(record, actor, versions, saved);
      if (list?.items.length) lists.push(list);
    }
    return lists;
  }
  practiceLists(actor?: CommunityActor) {
    const versions = new Map<string, string | undefined>();
    const saved = this.savedListIds(actor);
    const lists = this.storedLists()
      .map(record => this.visibleList(record, actor, versions, saved))
      .filter(list => !!list)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id));
    return { lists };
  }
  practiceList(id: string, actor?: CommunityActor) {
    const record = this.storage.getRecord<StoredList>(listPath(parse(listId, id)));
    const list = record && this.visibleList(record, actor, new Map(), this.savedListIds(actor));
    return list ?? fail(404, '题单不存在或未公开。');
  }
  bookmarkList(actor: CommunityActor, id: string, raw: unknown) {
    parse(listId, id);
    const { enabled } = parse(listBookmark, raw);
    const saved = this.savedListIds(actor);
    if (enabled) this.practiceList(id);
    if (saved.has(id) === enabled) return { bookmarked: enabled };
    saved.delete(id);
    let ids = [...saved];
    if (enabled) {
      if (ids.length >= listBookmarkLimit) ids = this.savedLists(actor).map(list => list.id);
      if (ids.length >= listBookmarkLimit) fail(429, '最多收藏 100 份题单。');
      ids.unshift(id);
    }
    this.storage.saveRecord(listBookmarksPath(actor.key), ids);
    return { bookmarked: enabled };
  }
  copyList(actor: CommunityActor, id: string, raw: unknown) {
    const input = parse(listRevision, raw);
    const source = this.practiceList(id);
    if (source.revision !== input.revision) fail(409, '题单已更新，请刷新后重试。');
    return this.saveList(actor, { title: source.title, description: '', items: source.items, published: false });
  }
  private ownedList(actor: CommunityActor, id: string, version: number) {
    const record = this.storage.getRecord<StoredList>(listPath(parse(listId, id)));
    if (!record || record.owner !== actor.key) return fail(404, '题单不存在或未公开。');
    if (record.revision !== version) fail(409, '题单已更新，请刷新后重试。');
    return record;
  }
  saveList(actor: CommunityActor, raw: unknown, id?: string) {
    const input =
      id === undefined
        ? { ...parse(listInput, raw, '题单内容无效。'), revision: 0 }
        : parse(listUpdate, raw, '题单内容无效。');
    const previous = id === undefined ? undefined : this.ownedList(actor, id, input.revision);
    if (input.published) {
      this.requireProfile(actor);
      if (!input.items.length) fail(400, '公开题单至少需要一道题。');
    }
    if (new Set(input.items.map(item => item.id)).size !== input.items.length) fail(400, '题单中不能有重复题目。');
    if (input.items.some(item => this.findExercise(item.id)?.digest !== item.digest))
      fail(409, '题单中有题目已下架、未公开或版本已更新。');
    if (!previous && this.storedLists().filter(list => list.owner === actor.key).length >= 20)
      fail(429, '每人最多创建 20 份题单。');
    const record: StoredList = {
      title: input.title,
      description: input.description,
      published: input.published,
      items: input.items.map(({ id, digest }) => ({ id, digest })),
      id: previous?.id ?? `L${crypto.randomBytes(8).toString('hex')}`,
      owner: actor.key,
      revision: (previous?.revision ?? 0) + 1,
      updatedAt: this.iso(),
    };
    if (previous) this.storage.saveRecord(listPath(record.id), record);
    else if (!this.storage.createRecord(listPath(record.id), record)) fail(409, '题单已更新，请刷新后重试。');
    return { id: record.id, revision: record.revision };
  }
  deleteList(actor: CommunityActor, id: string, raw: unknown) {
    const input = parse(listRevision, raw);
    const record = this.ownedList(actor, id, input.revision);
    this.storage.deleteRecord(listPath(record.id));
    return { ok: true };
  }
  private bookmarks(key: string) {
    const path = bookmarksPath(key);
    return this.storage
      .listRecords(path)
      .map(file => this.storage.getRecord<{ id: string; digest: string; at: string }>([...path, file]))
      .filter(entry => !!entry)
      .sort((left, right) => right.at.localeCompare(left.at));
  }
  private contributionSummary(
    key: string,
    exercises = this.publicExercises(),
  ): Pick<PracticeLibrary, 'counts' | 'posts'> {
    const counts = { published: 0, discussions: 0, solutions: 0, likes: 0 };
    const posts: PracticeLibrary['posts'] = [];
    for (const exercise of exercises) {
      if (exercise.owner === key) counts.published++;
      for (const item of this.threadRecords(exercise)) {
        if (!item.body || item.owner !== key) continue;
        const { id, kind, parentId, body, createdAt, likes } = item;
        if (kind === 'solution' && !parentId) counts.solutions++;
        else counts.discussions++;
        counts.likes += likes.length;
        posts.push({ taskId: exercise.problem.id, id, kind, parentId, body, createdAt, likes: likes.length });
      }
    }
    return { counts, posts: posts.sort((left, right) => right.createdAt.localeCompare(left.createdAt)) };
  }
  library(actor: CommunityActor): PracticeLibrary {
    const exercises = this.publicExercises();
    const versions = new Map(exercises.map(entry => [entry.problem.id, entry.digest]));
    const bookmarks = this.bookmarks(actor.key)
      .filter(entry => versions.get(entry.id) === entry.digest)
      .map(entry => entry.id);
    return { ...this.contributionSummary(actor.key, exercises), bookmarks, savedLists: this.savedLists(actor) };
  }
  private notify(
    recipient: string,
    sender: string,
    exercise: ReturnType<typeof buildExercise>,
    postId: string,
    kind: PracticeNotification['kind'],
  ) {
    if (sender === recipient) return;
    const path = inboxPath(recipient);
    const items = this.storage.getRecord<StoredNotification[]>(path) ?? [];
    if (
      kind === 'like' &&
      items.some(entry => entry.kind === kind && entry.sender === sender && entry.postId === postId)
    )
      return;
    items.unshift({
      id: `n${crypto.randomBytes(12).toString('hex')}`,
      taskId: exercise.problem.id,
      digest: exercise.digest,
      postId,
      sender,
      kind,
      createdAt: this.iso(),
      read: false,
    });
    this.storage.saveRecord(path, items.slice(0, inboxLimit));
  }
  notifications(actor: CommunityActor, readIds: string[] = []): PracticeInbox {
    const path = inboxPath(actor.key);
    const records = this.storage.getRecord<StoredNotification[]>(path) ?? [];
    const exercises = new Map<string, ReturnType<typeof buildExercise> | undefined>();
    const items: PracticeInbox['items'] = [];
    let changed = false;
    for (const entry of records) {
      const { id, taskId, digest, postId, sender, kind, createdAt } = entry;
      if (!exercises.has(taskId)) exercises.set(taskId, this.findExercise(taskId));
      const exercise = exercises.get(taskId);
      if (!exercise || exercise.digest !== digest) continue;
      const thread = discussionPath(exercise);
      const post = this.storage.getRecord<StoredPost>([...thread, `${postId}.json`]);
      if (!post?.body) continue;
      if (kind === 'reply') {
        if (!post.parentId || post.owner !== sender) continue;
        const parent = this.storage.getRecord<StoredPost>([...thread, `${post.parentId}.json`]);
        if (!parent?.body || parent.owner !== actor.key) continue;
      } else if (post.owner !== actor.key || !post.likes.includes(sender)) continue;
      if (!entry.read && readIds.includes(id)) {
        entry.read = true;
        changed = true;
      }
      items.push({
        id,
        taskId,
        postId,
        postKind: post.kind,
        kind,
        createdAt,
        author: this.profile(sender)?.handle,
        read: entry.read,
      });
    }
    if (changed) this.storage.saveRecord(path, records);
    const readPath = ['community', 'people', actor.key, 'contest-reads.json'];
    const seen = new Set(this.storage.getRecord<string[]>(readPath) ?? []);
    let updated = false;
    for (const group of this.groups.values()) {
      const invitation = group.invitations.find(entry => entry.key === actor.key);
      if (!invitation) continue;
      const { id, createdAt } = invitation;
      if (readIds.includes(id) && !seen.has(id)) {
        seen.add(id);
        updated = true;
      }
      items.push({
        id,
        kind: 'group',
        ...(group.research ? { research: true as const } : {}),
        groupId: group.id,
        title: group.name,
        author: this.who(group.owner),
        createdAt,
        read: seen.has(id),
      });
    }
    for (const contest of this.contests.values()) {
      const hosted = contest.hosted;
      if (!hosted?.updatedAt || contest.owner === actor.key || !this.visibleContest(contest, actor)) continue;
      const version = hosted.revision ?? 1;
      if (
        hosted.visibility === 'public' &&
        !hosted.registrations?.some(entry => entry.owner === actor.key && entry.revision < version)
      )
        continue;
      const id = `n${mathDigest(`${contest.id}:${version}`).slice(0, 24)}`;
      if (readIds.includes(id) && !seen.has(id)) {
        seen.add(id);
        updated = true;
      }
      items.push({
        id,
        kind: 'contest',
        contestId: contest.id,
        title: contest.title,
        author: this.who(contest.owner),
        action: hosted.cancelled ? 'cancelled' : version === 1 ? 'invited' : 'changed',
        createdAt: hosted.updatedAt,
        read: seen.has(id),
      });
    }
    items.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    if (updated)
      this.storage.saveRecord(
        readPath,
        items.filter(item => (item.kind === 'contest' || item.kind === 'group') && item.read).map(item => item.id),
      );
    const recent = items.slice(0, inboxLimit);
    return { items: recent, unread: recent.filter(item => !item.read).length };
  }
  discussion(id: string, actor?: CommunityActor): PracticeThread {
    const exercise = this.findExercise(id) ?? fail(404, '社区题目不存在。');
    const records = this.threadRecords(exercise);
    const parents = new Set(records.filter(item => item.body).map(item => item.parentId));
    const posts = records
      .filter(item => item.body || parents.has(item.id))
      .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id))
      .map(({ id, kind, parentId, body, createdAt, owner, likes, reports }) => ({
        id,
        kind,
        parentId,
        body,
        createdAt,
        author: body ? this.who(owner)! : '',
        mine: !!body && actor?.key === owner,
        likes: likes.length,
        liked: !!actor && likes.includes(actor.key),
        reported: !!actor && reports.includes(actor.key),
        reports: actor?.admin ? reports.length : undefined,
      }));
    const bookmark = actor && this.storage.getRecord<{ digest: string }>([...bookmarksPath(actor.key), `${id}.json`]);
    return { posts, bookmarked: bookmark?.digest === exercise.digest, canExplain: this.canExplain(exercise, actor) };
  }
  interact(actor: CommunityActor, id: string, raw: unknown) {
    const exercise = this.findExercise(id) ?? fail(404, '社区题目不存在。');
    const input = parse(discussionInput, raw, '讨论内容或操作无效。');
    if (input.digest !== exercise.digest) fail(409, '题目版本已更新，请刷新后重新提交。');
    const path = discussionPath(exercise);
    const readPost = (key: string) => {
      const entry = this.storage.getRecord<StoredPost>([...path, `${key}.json`]);
      return entry?.body ? entry : fail(404, '帖子不存在或已删除。');
    };
    if (input.action === 'bookmark') {
      const bookmark = [...bookmarksPath(actor.key), `${id}.json`];
      if (input.enabled) {
        if (this.storage.getRecord<{ digest: string }>(bookmark)?.digest !== input.digest)
          this.storage.saveRecord(bookmark, { id, digest: input.digest, at: this.iso() });
      } else if (this.storage.getRecord(bookmark)) this.storage.deleteRecord(bookmark);
    } else if (input.action === 'post') {
      this.requireProfile(actor);
      const parent = input.parentId ? readPost(input.parentId) : undefined;
      if (parent) {
        if (parent.parentId || input.kind !== parent.kind) fail(400, '请在原帖下回复。');
      } else if (input.kind === 'solution' && !this.canExplain(exercise, actor))
        fail(403, '仅出题人和已通过本题的用户可以发布题解。');
      const quota = ['community', 'people', actor.key, 'discussion-window.json'];
      const now = this.now();
      const recent = (this.storage.getRecord<number[]>(quota) ?? []).filter(at => at > now - 3600000);
      if (recent.length >= 20) fail(429, '每小时最多发布 20 条讨论、题解和回复。');
      const item: StoredPost = {
        id: `d${crypto.randomBytes(12).toString('hex')}`,
        kind: input.kind,
        body: input.body,
        parentId: input.parentId,
        createdAt: this.iso(),
        owner: actor.key,
        likes: [],
        reports: [],
      };
      this.storage.saveRecord([...path, `${item.id}.json`], item);
      this.storage.saveRecord(quota, [...recent, now]);
      if (parent) this.notify(parent.owner, actor.key, exercise, item.id, 'reply');
    } else {
      const item = readPost(input.id);
      const newLike = input.action === 'like' && input.enabled && !item.likes.includes(actor.key);
      if (input.action === 'delete') {
        if (!actor.admin && actor.key !== item.owner) fail(403, '无权删除这条内容。');
        item.body = '';
        item.likes = [];
        item.reports = [];
      } else {
        if (actor.key === item.owner) fail(403, '不能给自己的内容点赞或举报。');
        if (input.action === 'like') {
          const likes = new Set(item.likes);
          if (input.enabled) likes.add(actor.key);
          else likes.delete(actor.key);
          item.likes = [...likes];
        } else if (!item.reports.includes(actor.key)) item.reports.push(actor.key);
      }
      this.storage.saveRecord([...path, `${item.id}.json`], item);
      if (newLike) this.notify(item.owner, actor.key, exercise, item.id, 'like');
    }
    return this.discussion(id, actor);
  }
  standings(actor?: CommunityActor): PracticeStandings {
    const totals = new Map<string, { playerId: string; name: string; all: number; week: number; mine: boolean }>();
    const since = this.now() - 7 * 86_400_000;
    for (const exercise of this.publicExercises()) {
      if (exercise.problem.contribution && !exercise.problem.contribution.featured) continue;
      const path = solvedPath(exercise);
      for (const file of this.storage.listRecords(path)) {
        const owner = file.slice(0, -5);
        if (owner === exercise.owner) continue;
        const name = this.profile(owner)?.handle;
        if (!name) continue;
        const solve = this.storage.getRecord<{ checkedAt: string }>([...path, file]);
        if (!solve) continue;
        const row = totals.get(owner) ?? {
          playerId: ratingPlayerId(owner),
          name,
          all: 0,
          week: 0,
          mine: owner === actor?.key,
        };
        row.all++;
        if (Date.parse(solve.checkedAt) >= since) row.week++;
        totals.set(owner, row);
      }
    }
    const rank = (period: 'all' | 'week') => {
      let place = 0;
      return [...totals.values()]
        .filter(row => row[period] > 0)
        .sort((left, right) => right[period] - left[period] || left.name.localeCompare(right.name))
        .map((row, index, rows) => {
          if (rows[index - 1]?.[period] !== row[period]) place = index + 1;
          return { playerId: row.playerId, name: row.name, solved: row[period], mine: row.mine, rank: place };
        })
        .filter(row => row.rank <= 50 || row.mine);
    };
    return { all: rank('all'), week: rank('week') };
  }
  savePlan(actor: CommunityActor, raw: unknown) {
    const input = parse(planInput, raw, '训练计划设置无效。');
    const path = planPath(actor.key);
    const previous = this.storage.getRecord<StoredPlan>(path);
    const now = this.now();
    if (input.revision !== (previous?.revision ?? 0) || input.date !== trainingDate(trainingDay(now)))
      fail(409, '训练计划或日期已更新，请刷新后重试。');
    const data = this.practice(actor);
    const record = schedulePlan(data, previous, input, now);
    this.storage.saveRecord(path, record);
    return this.practice(actor).plan!;
  }
  practice(actor?: CommunityActor, includeTraining = true): PracticeOverview {
    const attempts = actor
      ? this.ownSubmissions(actor.key).filter(item => {
          if (!item.practice || item.practice.reference || item.practice.virtualContestId) return false;
          if (!item.practice.contestId) return true;
          const contest = this.contests.get(item.practice.contestId);
          return contest && !contest.hosted && this.now() >= Date.parse(contest.endsAt);
        })
      : [];
    const problems = this.publicExercises(actor).map(exercise => {
      const solves = this.storage.listRecords(solvedPath(exercise));
      return {
        ...exercise.problem,
        ...calibratedDifficulty(exercise, this.practiceSamples.get(`${exercise.problem.id}:${exercise.digest}`)),
        digest: exercise.digest,
        solvers: solves.length,
        solved: Boolean(actor && solves.includes(`${actor.key}.json`)),
        lastAttemptAt: attempts.find(
          item => item.taskId === exercise.problem.id && item.practice?.digest === exercise.digest,
        )?.submittedAt,
      };
    });
    const now = this.now();
    const handle = actor && this.profile(actor.key)?.handle;
    return {
      members: true,
      following: true,
      hostedContests: true,
      studyGroups: true,
      memberId: actor && handle ? ratingPlayerId(actor.key) : undefined,
      lists: true,
      listActions: true,
      virtualContests: true,
      ...(includeTraining &&
        practiceProgress(
          problems,
          attempts,
          now,
          !!actor,
          actor && this.storage.getRecord<StoredPlan>(planPath(actor.key)),
        )),
      home: true,
      contributions: true,
      contests: true,
      ratings: true,
      social: true,
      handle,
      admin: !!actor?.admin,
      problems,
      attempts: attempts
        .filter((item, index) => index < 50 || item.status === 'queued' || item.status === 'checking')
        .map(attemptSummary),
    };
  }
  private checkCapacity(actor: CommunityActor, now: number) {
    const mine = this.ownSubmissions(actor.key);
    if (
      mine.filter(item => item.status === 'queued' || item.status === 'checking').length >=
      communityLimits.pendingPerPerson
    )
      fail(429, `你已有 ${communityLimits.pendingPerPerson} 份提交在等待校验，请等它们出结果。`);
    if (
      mine.filter(item => Date.parse(item.submittedAt) > now - 3_600_000).length >= communityLimits.submissionsPerHour
    )
      fail(429, `每小时最多提交 ${communityLimits.submissionsPerHour} 次。`);
    return mine;
  }
  private recordSubmission(item: CommunitySubmission) {
    this.save(item);
    if (item.practice?.contestId) this.contestSubmissions.get(item.practice.contestId)!.push(item.id);
    this.storage.saveRecord(['community', 'people', item.owner, 'submissions', `${item.id}.json`], { id: item.id });
  }
  private enqueue(actor: CommunityActor, item: CommunitySubmission) {
    this.queue.push(item.id);
    this.pump();
    return this.submission(actor, item.id);
  }
  private nextSubmissionId(now: number) {
    return `s${now.toString(36).padStart(9, '0')}${crypto.randomBytes(6).toString('hex')}`;
  }
  submitPractice(actor: CommunityActor, raw: unknown) {
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    const input = parse(practiceInput, raw, '提交字段无效。');
    const exercise = this.findExercise(input.taskId) ?? fail(404, '社区题目不存在。');
    if (input.digest !== exercise.digest) fail(409, '题目版本已更新，请刷新后重新提交。');
    return this.enqueue(actor, this.practiceSubmission(actor, exercise, input.proof));
  }
  private practiceSubmission(
    actor: CommunityActor,
    exercise: ReturnType<typeof buildExercise>,
    proof: string,
    options: { reference?: number; contestId?: string; virtualContestId?: string } = {},
    now = this.now(),
  ) {
    const mine = this.checkCapacity(actor, now);
    const source = wrapProof(exercise, proof);
    const item: CommunitySubmission = {
      id: this.nextSubmissionId(now),
      taskId: exercise.problem.id,
      owner: actor.key,
      practice: {
        digest: exercise.digest,
        ...options,
        attemptOrder: mine.length,
        contestOrder: options.virtualContestId
          ? mine.filter(entry => entry.practice?.virtualContestId === options.virtualContestId).length
          : options.contestId
            ? this.contestSubmissions.get(options.contestId)!.length
            : undefined,
      },
      source,
      submittedAt: new Date(now).toISOString(),
      status: 'queued',
      model: '',
      harness: '',
      points: 0,
    };
    this.recordSubmission(item);
    return item;
  }
  submit(actor: CommunityActor, raw: unknown) {
    this.requireProfile(actor);
    if (!this.runner) fail(503, '证明校验服务暂不可用。');
    const input = parse(submitInput, raw, '提交字段无效。'),
      task = this.readTask(input.taskId);
    if (task.status !== 'open') fail(409, task.status === 'solved' ? '这道题已经有人先解出。' : '这道题已经关闭。');
    const now = this.now();
    this.checkCapacity(actor, now);
    const reason = communitySubmissionReason(task, input.source);
    if (reason) fail(400, reason);
    const id = this.nextSubmissionId(now);
    const item: CommunitySubmission = {
      id,
      taskId: task.id,
      owner: actor.key,
      model: input.model,
      harness: input.harness,
      source: input.source,
      submittedAt: this.iso(),
      points: this.points(task, now),
      status: 'queued',
    };
    this.recordSubmission(item);
    this.storage.saveRecord(['community', 'tasks', task.id, 'submissions', `${id}.json`], { id });
    this.storage.saveRecord(this.taskPath(task.id), {
      ...task,
      submissions: task.submissions + 1,
    } satisfies CommunityTask);
    this.log({
      kind: 'submitted',
      owner: actor.key,
      taskId: task.id,
      submissionId: id,
      model: item.model || undefined,
      harness: item.harness || undefined,
    });
    return this.enqueue(actor, item);
  }
  private pump() {
    while (
      this.runner &&
      !this.controller.signal.aborted &&
      this.checking.size < Math.max(1, this.options.concurrency ?? 1) &&
      this.queue.length
    ) {
      const id = this.queue.shift()!;
      this.checking.add(id);
      void this.verify(id)
        .catch(error => console.error('[community_check_failed]', id, error instanceof Error ? error.message : error))
        .finally(() => {
          this.checking.delete(id);
          this.pump();
          if (!this.checking.size && !this.queue.length) for (const done of this.idle) done();
        });
    }
  }
  private save(item: CommunitySubmission) {
    this.storage.saveRecord(['community', 'submissions', `${item.id}.json`], item);
    this.indexPracticeAttempt(item);
  }
  private async checkProof(
    before: Pick<CommunityTask, 'module' | 'environment' | 'file' | 'source'>,
    item: CommunitySubmission,
  ) {
    // The static rules are re-applied so a rule tightened after submission still holds for queued work.
    let reason = communitySubmissionReason(before, item.source);
    const result = reason
      ? undefined
      : await this.runner!(
          {
            environment: before.environment,
            source: item.source,
            sourceFile: 'Submission.lean',
            dependencySources: [{ file: before.file, source: before.source }],
            candidateTarget: { name: 'solution', expectedType: `${before.module}.Goal` },
          },
          this.controller.signal,
        ).catch(error => {
          if (this.controller.signal.aborted) throw error;
          reason = '校验服务出错，请稍后重新提交。';
          return undefined;
        });
    const diagnostics = result && leanDiagnostics(result.output);
    const passed = Boolean(
      result &&
      !reason &&
      result.exitCode === 0 &&
      !result.timedOut &&
      !diagnostics!.errors &&
      !diagnostics!.sorries &&
      result.checkedTarget === 'solution',
    );
    const diagnostic = diagnostics?.diagnostics.find(entry => entry.severity === 'error');
    reason ??= passed
      ? undefined
      : result?.timedOut
        ? '校验超时。'
        : diagnostics?.sorries
          ? '证明仍含 sorry。'
          : (diagnostic?.message ?? '证明没有通过独立校验（类型不符或依赖了不允许的公理）。');
    return {
      passed,
      reason: reason?.slice(0, 1500),
      interrupted: !result || result.timedOut || result.exitCode === null,
      line: reason === diagnostic?.message ? diagnostic?.line : undefined,
    };
  }
  private async verify(id: string) {
    const item = this.submissionRecord(id);
    if (item.status !== 'queued' && item.status !== 'checking') return;
    if (item.practice) {
      const exercise = this.findExercise(item.taskId, item.practice, id);
      if (!exercise || exercise.digest !== item.practice.digest) {
        this.save({ ...item, status: 'rejected', checkedAt: this.iso(), reason: '题目版本已更新，请刷新后重新提交。' });
        return;
      }
      this.save({ ...item, status: 'checking' });
      const { passed, reason, interrupted, line } = await this.checkProof(exercise.goal, item);
      const checkedAt = this.iso();
      const current = this.findExercise(item.taskId, item.practice, id);
      if (!current || current.digest !== exercise.digest) {
        this.save({
          ...item,
          status: 'rejected',
          checkedAt,
          reason: '题目已撤下或草稿已修改。',
          practice: { ...item.practice, interrupted: true },
        });
        return;
      }
      if (
        passed &&
        !item.practice.reference &&
        !item.practice.virtualContestId &&
        !item.practice.contestId?.startsWith('H') &&
        item.owner !== exercise.owner
      )
        this.storage.createRecord([...solvedPath(exercise), `${item.owner}.json`], { id, checkedAt });
      const offset = exercise.header.split('\n').length - 1;
      this.save({
        ...item,
        status: passed ? 'accepted' : 'rejected',
        checkedAt,
        reason,
        practice: {
          ...item.practice,
          interrupted,
          line: line && line > offset && line < item.source.split('\n').length ? line - offset : undefined,
        },
      });
      return;
    }
    const before = this.readTask(item.taskId);
    if (before.status !== 'open') {
      this.save({ ...item, status: 'late', reason: '校验前这道题已被先解出或关闭。', checkedAt: this.iso() });
      this.log({ kind: 'late', owner: item.owner, taskId: item.taskId, submissionId: id });
      return;
    }
    this.save({ ...item, status: 'checking' });
    const { passed, reason } = await this.checkProof(before, item);
    const task = this.readTask(item.taskId),
      checkedAt = this.iso();
    if (!passed) {
      this.save({ ...item, status: 'rejected', reason: reason!.slice(0, 1_500), checkedAt });
      this.log({ kind: 'rejected', owner: item.owner, taskId: item.taskId, submissionId: id });
      return;
    }
    if (task.status !== 'open') {
      this.save({ ...item, status: 'late', reason: '证明通过，但这道题已被先解出。', checkedAt });
      this.log({ kind: 'late', owner: item.owner, taskId: item.taskId, submissionId: id });
      return;
    }
    this.save({ ...item, status: 'accepted', checkedAt });
    this.storage.saveRecord(this.taskPath(task.id), {
      ...task,
      status: 'solved',
      solvedBy: item.owner,
      solvedAt: checkedAt,
      solution: id,
      points: item.points,
      ...(item.model ? { model: item.model } : {}),
      ...(item.harness ? { harness: item.harness } : {}),
    } satisfies CommunityTask);
    for (const file of this.storage.listRecords(['community', 'tasks', task.id, 'claims']))
      this.storage.deleteRecord(['community', 'tasks', task.id, 'claims', file]);
    this.log({
      kind: 'accepted',
      owner: item.owner,
      taskId: item.taskId,
      submissionId: id,
      points: item.points,
      model: item.model || undefined,
      harness: item.harness || undefined,
    });
  }
  /** Resolves once nothing is queued or running; tests and shutdown use it. */
  settled(): Promise<void> {
    if (!this.checking.size && !this.queue.length) return Promise.resolve();
    return new Promise(resolve => {
      const done = () => {
        this.idle.delete(done);
        resolve();
      };
      this.idle.add(done);
    });
  }
  async close() {
    this.queue.length = 0;
    this.controller.abort();
    await this.settled();
  }
}

export type CommunityRouteContext = {
  method: string;
  path: string;
  actor?: CommunityActor;
  viaToken?: boolean;
  body: () => Promise<unknown>;
  writable: boolean;
};
/** `/api/community/*`. Reads are public; writes need a signed-in actor, and an agent token only reaches claim/submit/status. */
export async function handleCommunityRequest(
  community: WebCommunity,
  context: CommunityRouteContext,
): Promise<{ status: number; body: unknown }> {
  const { method, path, actor } = context,
    match = (pattern: RegExp) => pattern.exec(path);
  const signed = () => actor ?? fail(401, '请先登录。');
  const write = () => {
    if (!context.writable) fail(503, '服务正在维护，社区暂不接收修改。');
    return signed();
  };
  const browser = (readOnly = false) => {
    if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
    return readOnly ? signed() : write();
  };
  let found: RegExpExecArray | null;
  if (method === 'GET' && (found = match(/^\/api\/community\/members\/([a-f0-9]{24})\/research$/u)))
    return { status: 200, body: community.researchProfile(found[1]!) };
  if (method === 'GET' && (found = match(/^\/api\/community\/members\/([a-f0-9]{24})$/u)))
    return { status: 200, body: community.memberProfile(found[1]!, context.viaToken ? undefined : actor) };
  if (method === 'POST' && (found = match(/^\/api\/community\/members\/([a-f0-9]{24})\/visibility$/u)))
    return { status: 200, body: community.setMemberVisibility(browser(), found[1]!, await context.body()) };
  if (method === 'GET' && path === '/api/community/following')
    return { status: 200, body: community.following(browser(true)) };
  if (method === 'POST' && (found = match(/^\/api\/community\/members\/([a-f0-9]{24})\/follow$/u)))
    return { status: 200, body: community.setFollowing(browser(), found[1]!, await context.body()) };
  if (method === 'GET' && path === '/api/community/ratings') return { status: 200, body: community.ratings(actor) };
  if (method === 'GET' && (found = match(/^\/api\/community\/ratings\/([a-f0-9]{24})$/u)))
    return { status: 200, body: community.ratingProfile(found[1]!, actor) };
  if (method === 'GET' && path === '/api/community/contests')
    return { status: 200, body: community.listContests(context.viaToken ? undefined : actor) };
  if (method === 'GET' && (found = match(/^\/api\/community\/groups\/(G[a-f0-9]{16})\/questions\/(Q[a-f0-9]{16})$/u)))
    return { status: 200, body: community.studyGroup(browser(true), found[1]!, found[2]!) };
  if ((found = match(/^\/api\/community\/groups\/(G[a-f0-9]{16})\/external-reviews\/(R[a-f0-9]{24})$/u))) {
    if (method === 'GET') return { status: 200, body: community.externalPacket(browser(true), found[1]!, found[2]!) };
    if (method === 'POST')
      return { status: 200, body: community.respondExternal(browser(), found[1]!, found[2]!, await context.body()) };
  }
  if (method === 'POST' && (found = match(/^\/api\/community\/groups\/(G[a-f0-9]{16})\/gap-peers$/u)))
    return { status: 200, body: community.gapPeers(browser(true), found[1]!, await context.body()) };
  if (path === '/api/community/research/lemma-alerts') {
    if (method === 'GET') return { status: 200, body: community.lemmaAlerts(browser(true)) };
    if (method === 'POST') return { status: 200, body: community.lemmaAlerts(browser(), await context.body()) };
  }
  if (method === 'GET' && path === '/api/community/research/lemma-impact')
    return { status: 200, body: community.lemmaImpact() };
  if (method === 'GET' && path === '/api/community/research/lemmas')
    return { status: 200, body: community.lemmaIndex() };
  if (method === 'GET' && path === '/api/community/research/methods')
    return { status: 200, body: community.methodRecords() };
  if (method === 'POST' && path === '/api/community/research/peers') {
    if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
    return { status: 200, body: community.crossPeers(actor, await context.body()) };
  }
  if (method === 'GET' && path === '/api/community/groups/desk')
    return { status: 200, body: community.collaborationDesk(browser(true)) };
  if (method === 'POST' && path === '/api/community/groups/desk') {
    const viewer = browser();
    const { ids } = parse(
      z
        .object({
          ids: z
            .array(z.string().regex(/^[a-f0-9]{32}$/u))
            .min(1)
            .max(100),
        })
        .strict(),
      await context.body(),
    );
    return { status: 200, body: community.collaborationDesk(viewer, ids) };
  }
  if ((found = match(/^\/api\/community\/groups(?:\/(G[a-f0-9]{16}))?$/u))) {
    const id = found[1];
    if (method === 'GET')
      return { status: 200, body: id ? community.studyGroup(browser(true), id) : community.studyGroups(browser(true)) };
    if (method === 'POST')
      return id
        ? { status: 200, body: community.changeGroup(browser(), id, await context.body()) }
        : { status: 201, body: community.createGroup(browser(), await context.body()) };
  }
  if (method === 'GET' && path === '/api/community/hosted-contests')
    return { status: 200, body: community.listContests(context.viaToken ? undefined : actor, true) };
  if (method === 'POST' && path === '/api/community/hosted-contests')
    return { status: 201, body: community.scheduleHosted(browser(), await context.body()) };
  if (method === 'POST' && (found = match(/^\/api\/community\/hosted-contests\/(H[a-f0-9]{16})$/u)))
    return { status: 200, body: community.changeHosted(browser(), found[1]!, await context.body()) };
  if (method === 'POST' && path === '/api/community/contests') {
    const who = browser();
    return { status: 201, body: community.scheduleContest(who, await context.body()) };
  }
  if (method === 'GET' && (found = match(/^\/api\/community\/contests\/(C[1-9]\d*|H[a-f0-9]{16})$/u)))
    return { status: 200, body: community.contest(found[1]!, actor, context.viaToken) };
  if ((found = match(/^\/api\/community\/contests\/(C[1-9]\d*)\/virtual(\/submissions)?$/u))) {
    const id = found[1]!;
    if (method === 'GET' && !found[2]) {
      if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
      return { status: 200, body: community.virtualContest(signed(), id) };
    }
    if (method === 'POST') {
      const who = browser();
      const body = await context.body();
      return found[2]
        ? { status: 202, body: community.submitVirtual(who, id, body) }
        : { status: 200, body: community.startVirtual(who, id, body) };
    }
  }
  if (method === 'POST' && (found = match(/^\/api\/community\/contests\/(C[1-9]\d*|H[a-f0-9]{16})\/submissions$/u))) {
    const who = browser();
    return { status: 202, body: community.submitContest(who, found[1]!, await context.body()) };
  }
  if (method === 'GET' && path === '/api/community/overview') return { status: 200, body: community.overview() };
  if (method === 'GET' && path === '/api/community/research/inbox')
    return { status: 200, body: community.researchInbox(browser(true)) };
  if (method === 'GET' && (found = match(/^\/api\/community\/research\/([a-z0-9-]+)\/desk$/u)))
    return { status: 200, body: community.researchDesk(found[1]!, context.viaToken ? undefined : actor) };
  if ((found = match(/^\/api\/community\/research\/([a-z0-9-]+)\/bulletins\/(s[a-f0-9]{16})(?:\/([a-f0-9]{16}))?$/u))) {
    const [, problem, root, edition] = found;
    if (method === 'GET')
      return {
        status: 200,
        body: edition ? community.readBulletin(problem!, root!, edition) : community.bulletinEditions(problem!, root!),
      };
    if (method === 'POST' && !edition)
      return { status: 200, body: community.archiveBulletin(browser(), problem!, root!, await context.body()) };
  }
  if ((found = match(/^\/api\/community\/research\/([a-z0-9-]+)\/proof$/u))) {
    const id = found[1]!;
    if (method === 'GET') return { status: 200, body: community.publicProof(id, context.viaToken ? undefined : actor) };
    if (method === 'POST') return { status: 200, body: community.changeProof(browser(), id, await context.body()) };
  }
  if (method === 'GET' && path === '/api/community/practice')
    return { status: 200, body: community.practice(actor, !context.viaToken) };
  if (method === 'POST' && path === '/api/community/practice/plan')
    return { status: 200, body: community.savePlan(browser(), await context.body()) };
  if (method === 'GET' && path === '/api/community/practice/home') return { status: 200, body: community.home() };
  if ((found = match(/^\/api\/community\/practice\/lists(?:\/(L[a-f0-9]{16})(?:\/(delete|bookmark|copy))?)?$/u))) {
    const id = found[1];
    if (method === 'GET' && !found[2]) {
      const viewer = context.viaToken ? undefined : actor;
      return { status: 200, body: id ? community.practiceList(id, viewer) : community.practiceLists(viewer) };
    }
    if (method === 'POST') {
      const who = browser();
      const body = await context.body();
      if (id && found[2] === 'bookmark') return { status: 200, body: community.bookmarkList(who, id, body) };
      if (id && found[2] === 'copy') return { status: 201, body: community.copyList(who, id, body) };
      if (id && found[2] === 'delete') return { status: 200, body: community.deleteList(who, id, body) };
      return { status: id ? 200 : 201, body: community.saveList(who, body, id) };
    }
  }
  if (path === '/api/community/practice/notifications') {
    if (method === 'GET') {
      if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
      return { status: 200, body: community.notifications(signed()) };
    }
    if (method === 'POST') {
      const who = browser();
      const { ids } = parse(markReadInput, await context.body());
      return { status: 200, body: community.notifications(who, ids) };
    }
  }
  if (method === 'GET' && path === '/api/community/practice/library') {
    if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
    return { status: 200, body: community.library(signed()) };
  }
  if ((found = match(/^\/api\/community\/practice\/(P\d{3,6})\/discussion$/u))) {
    const id = found[1]!;
    if (method === 'GET') return { status: 200, body: community.discussion(id, context.viaToken ? undefined : actor) };
    if (method === 'POST') {
      const who = browser();
      return { status: 200, body: community.interact(who, id, await context.body()) };
    }
  }
  if (method === 'GET' && path === '/api/community/practice/standings')
    return { status: 200, body: community.standings(actor) };
  if (method === 'GET' && path === '/api/community/practice/drafts') {
    if (context.viaToken) fail(403, 'Agent 令牌不能执行这个操作，请在网页上完成。');
    return { status: 200, body: community.drafts(signed()) };
  }
  if (method === 'POST' && path === '/api/community/practice/drafts') {
    const who = browser();
    return { status: 200, body: community.saveDraft(who, await context.body()) };
  }
  if (
    method === 'POST' &&
    (found = match(/^\/api\/community\/practice\/(P\d{3,6})\/(check|publish|withdraw|report|feature)$/u))
  ) {
    const who = browser(),
      id = found[1]!,
      action = found[2]!,
      body = await context.body();
    if (action === 'check') return { status: 202, body: community.checkDraft(who, id, body) };
    if (action === 'publish') return { status: 201, body: community.publishDraft(who, id, body) };
    return { status: 200, body: community.moderate(who, id, action, body) };
  }
  if (method === 'POST' && path === '/api/community/practice/submissions') {
    const who = write();
    return { status: 202, body: community.submitPractice(who, await context.body()) };
  }
  if (method === 'GET' && (found = match(/^\/api\/community\/tasks\/([^/]+)$/u)))
    return { status: 200, body: community.task(found[1]!) };
  if (method === 'GET' && (found = match(/^\/api\/community\/submissions\/([^/]+)$/u)))
    return { status: 200, body: community.submission(actor, found[1]!, context.viaToken) };
  if (method === 'GET' && path === '/api/community/me') return { status: 200, body: community.me(signed()) };
  if (method === 'POST' && path === '/api/community/profile') {
    const who = browser();
    return { status: 200, body: community.setProfile(who, await context.body()) };
  }
  if (method === 'POST' && path === '/api/community/token') {
    const who = browser();
    await context.body();
    return { status: 200, body: community.issueToken(who) };
  }
  if (method === 'POST' && path === '/api/community/token/revoke') {
    const who = browser();
    await context.body();
    return { status: 200, body: community.revokeToken(who) };
  }
  if (method === 'POST' && path === '/api/community/tasks') {
    const who = browser();
    return { status: 201, body: await community.createTask(who, await context.body()) };
  }
  if (method === 'POST' && (found = match(/^\/api\/community\/tasks\/([^/]+)\/(claim|release|withdraw)$/u))) {
    const who = found[2] === 'withdraw' ? browser() : write();
    await context.body();
    return {
      status: 200,
      body:
        found[2] === 'claim'
          ? community.claim(who, found[1]!)
          : found[2] === 'release'
            ? community.release(who, found[1]!)
            : community.withdrawTask(who, found[1]!),
    };
  }
  if (method === 'POST' && path === '/api/community/submissions') {
    const who = write();
    return { status: 202, body: community.submit(who, await context.body()) };
  }
  return fail(path.startsWith('/api/community/') && ['GET', 'POST'].includes(method) ? 404 : 405, '社区接口不存在。');
}
