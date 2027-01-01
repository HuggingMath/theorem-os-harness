import type { ResearchModulePlan, ResearchModuleSlot } from '../../src/solver/modules/policy';
import type { ProofAttemptReview } from '../../src/math/readableMath';
import type { WebObservation, WebArchive, WebLibraryRestart, WebPlanApproval } from './collaboration';
import type {
  AnnotationCheck,
  AnnotationResponse,
  GapResolution,
  ProofAnnotation,
  ProofCheck,
  ProofExchange,
  ProofInboxRoute,
  ProofReview,
  PremiseIssue,
  ProofStep,
  ProofUpdate,
} from './communityTypes';
import type { WebFormalizationBackgroundReview } from './formalizationTypes';
import type { ResearchLibraryProposalOrigin } from './researchLibraryProposalOrigin';
import { cantorExample, cauchyExample } from './problemExamples';
import { webTaskEnvironment } from './environment';
import {
  readHuggingMathProblem,
  type HuggingMathLeanOrigin,
  type HuggingMathLeanSource,
  type HuggingMathProblemSource,
} from './huggingMathProblem';

export type WebEffort = 'none' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type WebCoordination = 'cooperative' | 'independent';
export type WebResearchMode = 'legacy' | 'skill';
export const retiredResearchCoordinationCode = 'math_legacy_collaboration_retired';
export const retiredResearchCoordinationMessage =
  '旧协作任务请使用对应的历史版本继续。新建多人研究使用 Codex 原生团队。';
export const retiredPortfolioMessage = '旧版独立路线探索已停用；新研究可由 Codex 原生团队探索路线。';
export type WebSkillLoading = 'native' | 'file';
export type WebTeamProfile = { id: string; name: string; kind: 'work' | 'domain'; nameZh?: string; alias?: string };
export type WebRunStatus = 'queued' | 'running' | 'completed' | 'cancelled' | 'error';
export type WebEnvironment = 'standard' | 'mathlib';
export type WebLeanProject = {
  target: string;
  dependencies: { file: string; source: string }[];
  toolchain?: string;
  lakefile?: string;
  manifest?: string;
};
export const projectLimits = {
  modules: 512,
  moduleBytes: 4 * 1024 * 1024,
  bytes: 16 * 1024 * 1024,
  metadataBytes: 256 * 1024,
} as const;
export function projectTargetPath(file: string) {
  return projectSourcePath(file) && !file.slice(0, -5).includes('.');
}
export function projectSourcePath(file: string) {
  return (
    file.length <= 512 &&
    !file.endsWith('/lakefile.lean') &&
    file !== 'lakefile.lean' &&
    /^(?:[\p{L}\p{N}_][\p{L}\p{M}\p{N}_'!? .-]*\/)*[\p{L}\p{N}_][\p{L}\p{M}\p{N}_'!? .-]*\.lean$/u.test(file) &&
    !/^(?:Init|Lean|Std|Lake|Mathlib|Batteries|Qq|Aesop|ProofWidgets|Plausible|LeanSearchClient|ImportGraph|Cli)(?:\/|\.lean$)/u.test(
      file,
    )
  );
}
/** What one web run may ask for; the server enforces these, and the workbench reads them to know when a limit is already at its highest. */
/** `maxRuns` is how many run records one owner may keep; the composer warns before the server refuses the next one. */
export const webLimits = Object.freeze({
  maxTurns: 20,
  maxRunSeconds: 900,
  maxWorkers: 4,
  maxTotalTokens: 100_000_000,
  maxSourceBytes: 128 * 1024,
  maxTaskBytes: 8_000,
  maxRuns: 40,
});
/** Standalone proof readings have a separate allowance from solver input. */
export const proofReadingMaxBytes = 2 * 1024 * 1024;
/** Limits for compiling a saved paper snapshot in an isolated TeX container. */
export const webPaperLimits = Object.freeze({
  maxConcurrent: 2,
  maxRunSeconds: 120,
  maxSourceBytes: 512 * 1024,
  maxPdfBytes: 16 * 1024 * 1024,
  maxLogBytes: 64 * 1024,
});
/** How long a run may spend preparing its proof environment; this is separate from the solve budget, which starts after it. */
export const webPreparationSeconds: Readonly<Record<WebEnvironment, number>> = { standard: 120, mathlib: 600 };
/** Why a run stopped without an accepted proof. Categories carry no provider text. */
export const webFailureKinds = [
  'authentication',
  'rate_limit',
  'network',
  'budget',
  'time_limit',
  'environment',
  'source',
  'protocol',
  'interrupted',
  'unknown',
] as const;
export type WebFailureKind = (typeof webFailureKinds)[number];
export type WebFailure = { kind: WebFailureKind; reason?: string };
export const webFailureReason = /^(?:math|lean_task)_[a-z0-9_]{1,80}$/u;
/** Accept a failure only in the shape the worker produces. */
export function parseWebFailure(value: unknown): WebFailure | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { kind, reason, ...rest } = value as Record<string, unknown>;
  if (Object.keys(rest).length || typeof kind !== 'string' || !(webFailureKinds as readonly string[]).includes(kind))
    return;
  if (reason !== undefined && (typeof reason !== 'string' || !webFailureReason.test(reason))) return;
  return { kind: kind as WebFailureKind, ...(typeof reason === 'string' ? { reason } : {}) };
}
export type WebQueuePosition = {
  position: number;
  ahead: number;
  running: number;
  slots: number;
  waitingForOwner?: boolean;
  waitMinutes?: { low: number; high: number };
};
export type WebFrozenModuleConfiguration = {
  registryVersion: 'theorem-os.web-module-registry.v1';
  id: string;
  versions: Record<string, string>;
  methodDigest: string;
  coordination: WebCoordination;
  workers: number;
  selection: {
    scheduler: ResearchModulePlan['scheduler'];
    context: ResearchModulePlan['context'];
    implementations: { slot: string; id: string; version: string }[];
  };
};

export type WebHarness = 'codex' | 'claude-code' | 'opencode' | 'cli';
export type WebProvider = {
  id: string;
  name: string;
  baseUrl: string;
  harness?: WebHarness;
  efforts?: WebEffort[];
  custom?: boolean;
};
export type WebExplainTurn = { question: string; answer: string };
export type WebExplainUsage = { inputTokens?: number; outputTokens?: number; totalTokens?: number };
export type WebExplainAnswer = { answer: string; truncated?: true; usage?: WebExplainUsage };
/** Operator-owned launch settings. Public provider responses omit these fields. */
export type WebWorkerProvider = WebProvider & {
  execution?: { executable?: string };
};
export type WebEnvironmentOption = {
  id: WebEnvironment;
  name: string;
  description: string;
  toolchain: string;
  mathlibRevision?: string;
};
export type WebTemplate = { id: string; name: string; environment: WebEnvironment; source: string; task: string };
export type WebSavedKey = { providerId: string; ending: string };
/** A login identity is either a verified email or a locally provisioned username. */
export type WebAccountIdentity = { email: string; username?: never } | { email?: never; username: string };
export const accountLogin = (account: WebAccountIdentity): string => account.username ?? account.email;

type ReviewRecord = Omit<ProofReview, 'mine' | 'canWithdraw'>;

export function reviewCursor(review: ReviewRecord) {
  return review.exchange?.at(-1)?.id ?? review.reviewId ?? review.createdAt;
}

export type BulletinEdition = { id: string; createdAt: string };
export type BulletinArchive = BulletinEdition & { steps: ProofStep[] };

export function bulletinSource(steps: ProofStep[], rootId: string): ProofStep[] | undefined {
  const roots = new Map<string, string>();
  const byId = new Map(steps.map(step => [step.id, step]));
  const children = new Map<string, ProofStep[]>();
  const selected = new Set<string>();
  for (const step of steps) {
    const parent = step.originalId ?? step.parentId;
    const root = (parent && roots.get(parent)) || step.id;
    roots.set(step.id, root);
    if (!step.body || step.supersededBy) continue;
    if (root === rootId) selected.add(step.id);
    if (step.parentId) {
      const list = children.get(step.parentId) ?? [];
      list.push(step);
      children.set(step.parentId, list);
    }
  }
  if (![...selected].some(id => byId.get(id)?.kind === 'approach')) return;
  for (const id of selected) {
    const step = byId.get(id)!;
    for (const premise of step.dependsOn ?? []) {
      const cited = byId.get(premise);
      if (cited?.body && !cited.supersededBy) selected.add(premise);
    }
    for (const child of children.get(id) ?? []) {
      if (child.kind === 'gap' || step.kind === 'gap') selected.add(child.id);
    }
  }
  for (const id of selected) {
    const step = byId.get(id)!;
    for (const key of [step.originalId, step.parentId, step.adopts?.stepId, step.respondsTo?.stepId]) {
      if (key && byId.has(key)) selected.add(key);
    }
  }
  return steps
    .filter(step => selected.has(step.id))
    .map(step => {
      const { check, reviews, annotations } = step;
      return {
        ...step,
        mine: false,
        canWithdraw: false,
        canReview: false,
        helpful: 0,
        endorsed: false,
        check: check && { ...check, participants: [], claimed: false, canClaim: false, canClose: false },
        premiseChecks: step.premiseChecks?.map(note => ({
          ...note,
          replies: note.replies?.map(reply => ({ ...reply, mine: false, canWithdraw: false })),
        })),
        reviews: reviews?.map(review => ({ ...review, mine: false, canWithdraw: false })),
        annotations: annotations?.map(note => ({ ...note, mine: false, canWithdraw: false })),
      } satisfies ProofStep;
    });
}

export function bulletinSourceText(steps: ProofStep[]) {
  return JSON.stringify(steps, (_key, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, value[key]]),
    );
  });
}

export function openObjection(review: ReviewRecord) {
  return review.verdict !== 'sound' && review.verdict !== 'resolved' && review.exchange?.at(-1)?.outcome !== 'resolved';
}

export function premiseIssues(step: ProofStep, byId: ReadonlyMap<string, ProofStep>) {
  const issues: PremiseIssue[] = [];
  const visited = new Set([step.id]);
  for (const current of visited) {
    const argument = byId.get(current);
    if (!argument?.body) continue;
    for (const id of argument.dependsOn ?? []) {
      if (visited.has(id)) continue;
      visited.add(id);
      const direct = current === step.id;
      const cited = byId.get(id);
      if (!cited?.body) {
        issues.push({ id, direct, state: cited ? 'withdrawn' : 'unavailable' });
        continue;
      }
      const latest = cited.supersededBy;
      const objections = cited.reviews?.filter(openObjection).map(reviewCursor).sort();
      if (latest || objections?.length) {
        issues.push({
          id,
          direct,
          state: latest ? 'outdated' : 'disputed',
          ...(latest && byId.get(latest)?.body && { latest }),
          ...(objections?.length && { objections }),
        });
      }
    }
  }
  return issues;
}

function premiseKey(issues: PremiseIssue[]) {
  return issues.map(item => [item.id, item.direct, item.state, item.latest, item.objections]);
}

export function premiseCheckSource(step: ProofStep, issues: PremiseIssue[]) {
  return JSON.stringify([step.id, step.premiseChecks?.at(-1)?.id, premiseKey(issues)]);
}

export function currentPremiseCheck(step: ProofStep, issues: PremiseIssue[]) {
  const latest = step.premiseChecks?.at(-1);
  if (latest && issues.length && JSON.stringify(premiseKey(latest.issues)) === JSON.stringify(premiseKey(issues)))
    return latest;
}

export function revisionObjections<Review extends ReviewRecord>(
  step: Pick<ProofStep, 'respondsTo'>,
  previous?: { id: string; reviews?: Review[] },
): Review[] {
  const links = step.respondsTo;
  if (!links || !previous || previous.id !== links.stepId) return [];
  const cursors = new Map(links.objections.map(ref => [ref.authorId, ref.after]));
  return (previous.reviews ?? []).filter(
    review => openObjection(review) && cursors.get(review.author.id) === reviewCursor(review),
  );
}

export function proofQuote(text: string, { start, end }: Pick<ProofAnnotation, 'start' | 'end'>) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > text.length || start >= end) return;
  const quote = text.slice(start, end);
  if (quote.trim() && !/\p{Cs}|\r?\n[^\S\r\n]*\r?\n/u.test(quote)) return quote;
}

export function proofRecords<
  Step extends { id: string; createdAt: string; adopts?: ProofStep['adopts']; gapResolution?: GapResolution },
  Review extends ReviewRecord,
  Check extends Pick<ProofCheck, 'id' | 'createdAt'>,
  Annotation extends Pick<ProofAnnotation, 'id' | 'createdAt' | 'response'>,
>(step: Step, reviews?: Review[], check?: Check, annotations?: Annotation[]) {
  const entries: {
    key: string;
    record: Step | Review | ProofExchange | Check | Annotation | AnnotationResponse | AnnotationCheck | GapResolution;
    type: 'contribution' | 'review' | 'request' | 'annotation' | 'gapResolution';
    review?: Review;
  }[] = [{ key: step.id, record: step, type: 'contribution' }];
  for (const review of reviews ?? []) {
    entries.push({ key: `${step.id}:${review.author.id}`, record: review, type: 'review', review });
    for (const entry of review.exchange ?? []) {
      entries.push({ key: entry.id, record: entry, type: 'review', review });
    }
  }
  if (check) entries.push({ key: check.id, record: check, type: 'request' });
  if (step.gapResolution)
    entries.push({ key: step.gapResolution.id, record: step.gapResolution, type: 'gapResolution' });
  for (const note of annotations ?? []) {
    entries.push({ key: note.id, record: note, type: 'annotation' });
    if (note.response) entries.push({ key: note.response.id, record: note.response, type: 'annotation' });
  }
  for (const item of step.adopts?.checks ?? []) {
    entries.push({ key: item.id, record: item, type: 'annotation' });
  }
  return entries;
}

export function proofStamps(step: {
  id: string;
  createdAt: string;
  gapResolution?: GapResolution;
  adopts?: ProofStep['adopts'];
  reviews?: ReviewRecord[];
  check?: Pick<ProofCheck, 'id' | 'createdAt'>;
  annotations?: Pick<ProofAnnotation, 'id' | 'createdAt' | 'response'>[];
}) {
  return proofRecords(step, step.reviews, step.check, step.annotations).map(
    ({ key, record }) => `${key}@${record.createdAt}`,
  );
}

function updateKind(
  record:
    | ProofStep
    | ProofReview
    | ProofCheck
    | ProofExchange
    | ProofAnnotation
    | AnnotationResponse
    | AnnotationCheck
    | GapResolution,
): ProofUpdate['kind'] {
  if ('replyId' in record) return 'gapResolution';
  if ('decision' in record) return record.decision === 'resolved' ? 'annotationResolved' : 'annotationUpheld';
  if ('annotationId' in record) return 'annotationResponse';
  if ('intent' in record) return 'annotation';
  if ('outcome' in record) return record.outcome;
  if ('rechecked' in record && record.rechecked && record.verdict !== 'resolved') return 'upheld';
  if ('verdict' in record) return record.verdict === 'counterexample' ? 'challenge' : record.verdict;
  if ('kind' in record) return record.originalId ? 'revision' : record.kind;
  return 'request';
}

export function proofInboxRoutes(problemId: string, steps: ProofStep[], reading: Map<string, Set<string>>) {
  const roots = new Map<string, { rootId: string; number: number }>();
  const byId = new Map(steps.map(step => [step.id, step]));
  const routes = new Map<string, ProofInboxRoute>();
  const replies = new Map<string, ProofStep>();
  for (const step of steps) {
    if (!step.body || step.supersededBy || step.kind === 'gap' || !step.parentId) continue;
    const parent = byId.get(step.parentId);
    if (parent?.kind === 'gap' && parent.mine && !parent.gapResolution) replies.set(parent.id, step);
  }
  steps.forEach((step, index) => {
    const origin = step.originalId ?? step.parentId;
    const root = (origin && roots.get(origin)) || { rootId: step.id, number: index + 1 };
    roots.set(step.id, root);
    const seen = reading.get(root.rootId);
    if (!seen || !step.body) return;
    const pending =
      step.respondsTo && !step.supersededBy && !step.reviews?.some(item => item.mine)
        ? revisionObjections(step, byId.get(step.respondsTo.stepId)).find(item => item.mine)
        : undefined;
    for (const { key, record, review } of proofRecords(step, step.reviews, step.check, step.annotations)) {
      const text = record === step ? step.changeSummary || step.body : record.body;
      const update: ProofUpdate = {
        stepId: step.id,
        number: index + 1,
        author: record.author.name,
        createdAt: record.createdAt,
        kind: updateKind(record),
        ...('intent' in record && { annotationId: record.id }),
        ...('annotationId' in record && { annotationId: record.annotationId }),
        reviewerId: review?.author.id ?? (record === step ? pending?.author.id : undefined),
        excerpt: text.length <= 240 ? text : undefined,
      };
      const route: ProofInboxRoute = routes.get(root.rootId) ?? {
        ...root,
        problemId,
        latest: update,
        unread: 0,
        objections: [],
      };
      if (step.kind === 'approach' && !step.supersededBy) route.title = step.title;
      if (update.createdAt >= route.latest.createdAt) route.latest = update;
      if (!seen.has(`${key}@${record.createdAt}`)) {
        route.unread++;
        if (!route.latestUnread || update.createdAt >= route.latestUnread.createdAt) route.latestUnread = update;
      }
      if (review && !step.supersededBy && openObjection(review) && record === (review.exchange?.at(-1) ?? review)) {
        if (update.kind === 'response' ? review.mine : step.mine && !review.mine) route.objections.push(update);
      }
      if (record === step && pending) route.objections.push(update);
      const reply = record === step && replies.get(step.id);
      if (reply) {
        route.objections.push({
          ...update,
          kind: 'gapFollowUp',
          author: reply.author.name,
          createdAt: reply.createdAt,
          excerpt: reply.body.length <= 240 ? reply.body : undefined,
        });
      }
      if (record === step && step.adopts && !step.supersededBy) {
        const { stepId, annotationIds, checks } = step.adopts;
        for (const note of byId.get(stepId)?.annotations ?? []) {
          if (!note.mine || !annotationIds.includes(note.id) || checks?.some(item => item.annotationId === note.id))
            continue;
          route.objections.push({ ...update, reviewerId: undefined, annotationId: note.id });
        }
      }
      if (update.kind === 'annotationUpheld' && step.mine && !step.supersededBy) route.objections.push(update);
      routes.set(root.rootId, route);
    }
  });
  return [...routes.values()];
}
/** Omitted budgets normalize to 0 (unlimited); `saveKey` stays with this account and never reaches the run. */
export type WebRunRequest = Omit<WebRunInput, 'maxTurns' | 'maxRunSeconds' | 'workers' | 'coordination'> & {
  maxTurns?: number;
  maxRunSeconds?: number;
  workers?: WebRunInput['workers'];
  coordination?: WebRunInput['coordination'];
  saveKey?: boolean;
  requestId?: string;
};
/** A private attempt prepared against a project's budget. This reference grants no project access or sharing. */
export type WebProjectBudgetOrigin = { runId: string; projectId: string };
export type WebRunInput = {
  providerId: string;
  apiKey: string;
  model: string;
  effort: WebEffort;
  environment?: WebEnvironment;
  source: string;
  task: string;
  maxTurns: number;
  maxRunSeconds: number;
  /** Provider-reported token cap for the whole run; absent or 0 means unlimited, as for the time and turn caps. */
  maxTotalTokens?: number;
  workers: number;
  coordination: WebCoordination;
  /** Generate audited explanations after acceptance; omitted means enabled for new runs. */
  autoExplain?: boolean;
  /** Explicitly request one separate model call outside the solver budget after an unfinished proof. */
  autoRecap?: boolean;
  explanationLanguage?: WebExplanationLanguage;
  /** Omitted on older runs: retain the existing research engine. */
  researchMode?: WebResearchMode;
  skillLoading?: WebSkillLoading;
  /** Optional bounded scouting stage before ordinary proof dispatch. */
  portfolioExploration?: boolean;
  portfolioSeconds?: number;
  /** AgentResearchTeam capacity includes Lead. New teams use native Codex tools. */
  nativeTeamCapacity?: number;
  /** Advisory Skill profile IDs requested before starting; actual assignments belong to Lead. */
  nativeTeamPreferredProfiles?: string[];
  /** Hold every Agent after the first plan until the person who started the run approves it. */
  planApproval?: boolean;
  modulePlan?: ResearchModulePlan;
  /** Omitted: choose the owner's latest reusable catalog; null: explicitly use no history. */
  knowledgeDigest?: string | null;
  continueFrom?: WebContinuation;
  /** Owned verified evidence, accepted manually or through an explicitly requested automatic solve workflow. */
  formalizationId?: string;
  communityLean?: HuggingMathLeanSource;
  /** References only. The server resolves and freezes all contents before starting work. */
  researchSelection?: import('./researchAssetTypes').ResearchConfigurationSelection;
  budgetOrigin?: WebProjectBudgetOrigin;
  libraryProposalOrigin?: ResearchLibraryProposalOrigin;
};
/**
 * A version recorded in one of the account's runs that a new run starts from: its code reaches every Agent as an
 * advisory attachment, never as the problem or as evidence. `label` names it for people (「no_injection · 第 2 次」).
 */
export type WebContinuation = {
  runId: string;
  taskId: string;
  commit: string;
  label: string;
  /** Frozen by the web host from the source actually selected for this continuation. Legacy runs may lack them. */
  taskVersion?: string;
  sourceDigest?: string;
  environmentDigest?: string;
  file?: string;
};
export const webContinuationLabelMax = 200;
export type WebModuleId = 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'S3';
export type WebEventDetails = {
  workerId?: string;
  turn?: number;
  passed?: boolean;
  conditional?: boolean;
  reused?: boolean;
  operation?: 'direct' | 'decompose' | 'bridge' | 'prove-lemma' | 'integrate-lemma';
  usedBytes?: number;
  maxBytes?: number;
  status?: string;
  taskId?: string;
  taskDigest?: string;
  commit?: string;
  role?: 'lead' | 'researcher' | 'prover' | 'engineer' | 'reviewer';
  moduleId?: string;
  slot?: ResearchModuleSlot;
  mode?: 'append' | 'replace';
  /** A runtime reason code such as math_delivery_invalid or no-durable-progress, never provider or Lean text. */
  reason?: string;
};
export type WebEvent = { sequence: number; at: string; type: string; message: string; details?: WebEventDetails };
export const webRunEventLimit = 200;
export type WebModuleSnapshot = { eventCount: number; firstAt: string; lastEvent: WebEvent; activeWorkers: string[] };
export const webArtifactMaxBytes = 128 * 1024;
export type WebArtifact = {
  source: string;
  workerId: string;
  capturedAt: string;
  status: 'candidate';
};
export type WebResult = {
  status: string;
  proof: string;
  report: Record<string, unknown>;
};
export type RecapFailure =
  | 'http'
  | 'provider'
  | 'network'
  | 'timeout'
  | 'response'
  | 'empty'
  | 'truncated'
  | 'format'
  | 'unsafe'
  | 'storage'
  | 'queue'
  | 'unknown';
export type WebRun = {
  id: string;
  title: string;
  status: WebRunStatus;
  phase: string;
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  timings?: { preparing?: string; solving?: string; evaluating?: string };
  /** When a Lean check last passed or a checked result was integrated; kept after the activity log rotates. */
  progressAt?: string;
  /** Independent review of the submitted statement. Never a proof acceptance receipt. */
  sanity?: StatementSanity;
  providerId: string;
  model: string;
  effort: WebEffort;
  environment: WebEnvironment;
  source: string;
  task: string;
  maxTurns: number;
  maxRunSeconds: number;
  /** Provider-reported token cap for the whole run; absent means unlimited. */
  maxTotalTokens?: number;
  workers: number;
  coordination: WebCoordination;
  autoExplain?: boolean;
  autoRecap?: boolean;
  explanationLanguage?: WebExplanationLanguage;
  researchMode?: WebResearchMode;
  skillLoading?: WebSkillLoading;
  portfolioExploration?: boolean;
  portfolioSeconds?: number;
  researchSkill?: { name: string; digest: string; loading: WebSkillLoading };
  nativeTeamCapacity?: number;
  nativeTeamPreferredProfiles?: string[];
  /** Frozen server-selected execution backend; old runs without a value used Codex. */
  harness?: WebHarness;
  harnessConfigurationDigest?: string;
  agentHarness?: NonNullable<WebObservation['inspection']['configuration']['agentHarness']>;
  planApproval?: boolean;
  modulePlan?: ResearchModulePlan;
  /** Frozen catalog digest, or null when the researcher explicitly chose no history. */
  knowledgeDigest?: string | null;
  continueFrom?: WebContinuation;
  formalizationId?: string;
  communityLean?: HuggingMathLeanOrigin;
  formalization?: {
    id: string;
    evidenceSha256?: string;
    original: string;
    communitySource?: HuggingMathProblemSource;
    confirmedAt?: string;
    candidateDigest?: string;
    confirmation?: 'automatic' | 'manual' | 'pending' | 'rejected' | 'interrupted' | 'superseded';
    reviewMode?: 'direct';
  };
  /** Host-declared solver attempt; observation sequences continue across library restarts. */
  solverAttempt?: { solverRunId: string; round: number; sequence: number };
  recoveryPoint?: WebRecoveryPoint;
  lastResume?: string;
  /** Approval recorded by the first solver, retained when the Web run installs a library and continues. */
  initialPlanApproval?: { solverRunId: string; receipt: WebPlanApproval };
  observation?: WebObservation;
  archives?: WebArchive[];
  knowledgeCatalogDigest?: string;
  moduleConfiguration?: WebFrozenModuleConfiguration;
  researchConfiguration?: import('./researchAssetTypes').FrozenResearchConfiguration;
  budgetOrigin?: WebProjectBudgetOrigin;
  libraryProposalOrigin?: ResearchLibraryProposalOrigin;
  events: WebEvent[];
  /** How many Agent actions are stored (read them from /actions) and how many arrived past the per-run limit. */
  actions?: { count: number; dropped?: number; partial?: boolean };
  modules?: Partial<Record<WebModuleId, WebModuleSnapshot>>;
  moduleApplications?: Record<string, WebModuleSnapshot>;
  artifact?: WebArtifact;
  result?: WebResult;
  /** Independent post-run analysis. Never a solver verdict or part of its token budget. */
  recapAnalysis?: {
    status: 'pending' | 'completed' | 'failed' | 'interrupted';
    reason?: RecapFailure;
    httpStatus?: number;
    partial?: boolean;
    usage?: { inputTokens?: number; outputTokens?: number; totalTokens?: number };
  };
  error?: string;
  failure?: WebFailure;
  /** Present while queued; recomputed by the job queue, never restored. */
  queue?: WebQueuePosition;
};
export type WebSession = {
  /** Stable opaque owner identity for account-bound browser recovery. */
  draftOwner?: string;
  csrfToken: string;
  /** `email` means the workbench needs a login; `account` is set once this session has one. */
  auth: 'none' | 'email';
  /** Local workbenches can supply the gateway credential for this provider. */
  localGateway?: string;
  /** `open` means anyone with a working inbox may register; absent means only allowlisted addresses sign in. */
  signup?: 'open';
  /** Terms shown by the login page, and whether an existing account must accept that version before continuing. */
  termsVersion?: string;
  termsRequired?: boolean;
  maintenance?: boolean;
  /** What this account has used in the current window of its per-account allowance; absent without an account. */
  quota?: WebQuotaView;
  /** `admin` accounts may manage the allowlist; they see no other account's runs. */
  /** `completionEmail: false` means the account turned off the mail sent when one of its runs ends; absent means on. */
  /** `serverKeys` lists the providers whose key the server fills in for this admin account when the field is left empty. */
  /** `keyVault` means this account may save its own keys; `savedKeys` names them by provider and last four characters. */
  account?: WebAccountIdentity & {
    admin?: boolean;
    completionEmail?: boolean;
    passwordSet?: boolean;
    passwordResetAllowed?: boolean;
    serverKeys?: string[];
    keyVault?: boolean;
    savedKeys?: WebSavedKey[];
  };
  providers: WebProvider[];
  proofReading?: { providerId: string; model: string };
  customProviders?: boolean;
  environments: WebEnvironmentOption[];
  templates: WebTemplate[];
  defaults: Pick<WebRunInput, 'model' | 'effort' | 'maxTurns' | 'maxRunSeconds' | 'workers' | 'coordination'> & {
    environment: WebEnvironment;
  };
  limits: {
    maxTurns: number;
    maxRunSeconds: number;
    maxWorkers: number;
    maxTotalTokens: number;
    maxSourceBytes: number;
    maxTaskBytes: number;
    maxRuns: number;
  };
  runtime: {
    ready: boolean;
    message: string;
    nativeTeam?: boolean;
    nativeTeamPreferences?: boolean;
    nativeTeamExpertCards?: boolean;
  };
  /** A recorded read-only run that needs no API key; absent when the image ships without one. */
  sample?: { id: string; title: string };
  /** Set when the service can compile a statement before submission (POST /api/precheck). */
  precheck?: boolean;
  /** With `?runs`, the run list and its ETag (as GET /api/runs), so a first load needs one round trip; absent without an owner. */
  runs?: { runs: WebRun[]; version: string };
};
/**
 * One finding from the statement check. `code` marks a structural check (shown in the interface language); otherwise
 * `message` is Lean's own text. Lines count from 1, columns are code points from 0, as Lean reports them.
 */
export type WebPrecheckDiagnostic = {
  file?: string;
  severity: 'error' | 'warning';
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
  code?: string;
  name?: string;
  message?: string;
};
/**
 * `invalid`: a structural check failed, Lean was not started. `errors`: Lean rejected the statement. `ready`: it compiles
 * with visible sorry warnings. `complete`: it compiles without such warnings. Neither certifies a proof.
 * The remaining statuses say nothing about the statement and never block a submission.
 */
export type WebPrecheckStatus = 'invalid' | 'errors' | 'ready' | 'complete' | 'timeout' | 'busy' | 'unavailable';
export type StatementRisk = {
  kind: 'derivative' | 'integral' | 'denominator' | 'continuity' | 'timeDerivative';
  name: string;
  symbol: string;
  line: number;
  column: number;
};
export type StatementSanity = {
  phase: 'initial' | 'stalled';
  risks: StatementRisk[];
  search: 'unavailable' | 'inconclusive' | 'refuted';
  targets: number;
  refutations: {
    target: string;
    line: number;
    column: number;
    proof: string;
    opens: string[];
    witness: string;
    evidence?: { name: string; line: number; column: number };
    axioms: string[];
  }[];
};
export type WebPrecheck = {
  sanity?: StatementSanity;
  modules?: number;
  status: WebPrecheckStatus;
  environment: WebEnvironment;
  targets: number;
  sorries: number;
  diagnostics: WebPrecheckDiagnostic[];
  cached?: boolean;
};
/** A finished proof's declarations: the original targets and what the solver added. `uses` are kernel-recorded,
 * project-local and transitive; without that record (`unrecorded`) nothing is inferred from the text. */
export type WebProofOutlineDeclaration = {
  name: string;
  kind: 'theorem' | 'definition' | 'instance';
  role: 'target' | 'helper';
  type: string;
  typeTruncated?: boolean;
  uses?: string[];
  usedBy?: string[];
  axioms?: string[];
  nonstandardAxioms?: string[];
};
export type WebProofOutline = {
  references: 'recorded' | 'unrecorded';
  declarations: WebProofOutlineDeclaration[];
  omitted: number;
};
/** Catalog payloads are opaque on the Web transport; worker/service consumers validate the full knowledge schema. */
export type WebRecoveryPoint = { digest: string; solverRunId: string; turns: number; sequence: number };

export type WorkerInput = {
  id: string;
  resume?: { point: WebRecoveryPoint; sequence: number };
  input: WebRunInput;
  provider: WebWorkerProvider;
  knowledgeCatalog?: unknown;
  /** The attached runner can resolve source references in observation frames. */
  observationSourceRefs?: true;
  researchConfiguration?: import('./researchAssetTypes').FrozenResearchConfiguration;
  /** Validated server-side artifact; never supplied directly by the browser. */
  formalization?: unknown;
  /** Host-compiled statement; its semantic review may still be running. Never supplied by the browser. */
  compiledFormalization?: unknown;
  /** The saved file of `input.continueFrom`, read by the server from the account's own run. */
  continuation?: WebContinuation & { file: string; source: string };
};
/**
 * One thing an Agent did inside its session, as Codex reported it: a command with the end of its output, a file
 * change with its diff, its reasoning, a message or plan, a search or a tool call. The worker writes these after
 * removing credentials and the host's own paths; `withheld` means a command touched host files, so only the command
 * itself is kept. Lean checks, Mathlib searches and library tools keep bounded reports (`lean`, `found`, `library`)
 * in place of their JSON; a tool report never means the proof applied a declaration or passed acceptance.
 * `sequence` and `at` are the server's, so actions order with the run's events.
 */
export const webAgentActionKinds = [
  'command',
  'edit',
  'reasoning',
  'message',
  'plan',
  'search',
  'tool',
  'compaction',
] as const;
export type WebAgentActionKind = (typeof webAgentActionKinds)[number];
export type WebAgentActionIntent = { type: 'read' | 'list' | 'search'; path?: string; query?: string };
export type WebAgentFileChange = {
  path: string;
  change: 'add' | 'delete' | 'update';
  movedTo?: string;
  diff?: string;
  clipped?: boolean;
};
/** What `math check-lean` reported, read from its JSON instead of shown as it. */
export type WebLeanMessage = {
  severity: 'error' | 'warning' | 'info';
  file?: string;
  line?: number;
  column?: number;
  text: string;
  goalText?: string;
};
export const webLeanClassifications = [
  'success',
  'lean',
  'timeout',
  'cancelled',
  'source',
  'infrastructure',
  'tooling',
  'usage',
] as const;
export type WebAgentLeanCheck = {
  passed: boolean;
  timedOut?: boolean;
  messages: WebLeanMessage[];
  omittedMessages?: number;
  firstBlocking?: WebLeanMessage;
  classification?: (typeof webLeanClassifications)[number];
  sourceDigest?: string;
  environmentDigest?: string;
  artifacts?: { path: string; digest: string; sourceDigest: string; environmentDigest: string }[];
  checkedSource?: { file: string; digest: string; text: string; artifact: string };
  candidate?: { ref: string; solverRunId: string; nativeRole?: 'lead' | 'member' };
};
/** What `math search-lean` found, per query: how many matches and the first declaration names. */
export type WebAgentLeanSearch = { query: string; total: number; names: string[] }[];
/** A library tool's own report. Installation and queued requests say nothing about proof applicability or acceptance. */
export type WebAgentLibraryDeclaration = { name: string; installation: 'installed-frozen' | 'not-installed' };
export type WebAgentLibraryAction = { library: { id: string; revision: string; catalogDigest: string } } & (
  | {
      operation: 'search';
      query: string;
      goal?: string;
      hits: WebAgentLibraryDeclaration[];
      namedReferences: WebAgentLibraryDeclaration[];
      omittedHits?: number;
      omittedReferences?: number;
    }
  | {
      operation: 'get';
      declaration: WebAgentLibraryDeclaration;
      source: { offset: number; nextOffset: number | null; complete: boolean };
    }
  | {
      operation: 'request';
      status: 'queued' | 'already-installed';
      declarations: WebAgentLibraryDeclaration[];
      omittedDeclarations?: number;
    }
);
export type WebAgentActionBody = {
  workerId: string;
  itemId: string;
  phase: 'started' | 'completed';
  kind: WebAgentActionKind;
  status: 'running' | 'done' | 'failed' | 'declined';
  command?: string;
  intents?: WebAgentActionIntent[];
  output?: string;
  outputClipped?: boolean;
  withheld?: boolean;
  exitCode?: number;
  durationMs?: number;
  lean?: WebAgentLeanCheck;
  found?: WebAgentLeanSearch;
  library?: WebAgentLibraryAction;
  changes?: WebAgentFileChange[];
  omittedChanges?: number;
  text?: string;
  textClipped?: boolean;
  /** Explicit public provenance; absent on older records and final assistant output. */
  textSource?: 'summary' | 'commentary';
  query?: string;
  url?: string;
  tool?: string;
  arguments?: string;
};
export type WebAgentAction = WebAgentActionBody & { sequence: number; at: string };
/** Per action field and per run; encoded allows JSON's six-character escapes, including long Lean diagnostics and paths. */
export const webAgentActionLimits = Object.freeze({
  perRun: 3_000,
  page: 500,
  command: 8_192,
  output: 32_768,
  outputHead: 8_192,
  diff: 32_768,
  diffs: 65_536,
  changes: 20,
  text: 32_768,
  intents: 8,
  query: 400,
  arguments: 8_192,
  encoded: 1536 * 1024,
  leanMessages: 64,
  leanMessage: 2_000,
  leanSource: 64 * 1024,
  leanArtifacts: 16,
  queries: 8,
  names: 8,
  name: 200,
});
export type WorkerMessage =
  | { type: 'recovery'; point: WebRecoveryPoint }
  | { type: 'progress'; event: string; message: string; details?: WebEventDetails }
  | { type: 'action'; action: WebAgentActionBody }
  | { type: 'artifact'; artifact: WebArtifact }
  | ({ type: 'library_restart' } & WebLibraryRestart)
  | { type: 'observation'; observation: WebObservation }
  | { type: 'catalog'; catalog: unknown }
  | { type: 'result'; result: WebResult }
  | { type: 'error'; message: string; failure?: WebFailure };
/**
 * A natural-language proof of one accepted target (docs/informalization.md), written and audited by models from the
 * Lean proof. Lines count from 1 in the run's proof file; a section covers one declaration, a step the lines it quotes.
 */
export type WebExplanationLanguage = 'zh' | 'en';
export type WebExplanationStatus = 'queued' | 'running' | 'approved' | 'exhausted' | 'cancelled' | 'error';
export const webExplanationPhases = [
  'queued',
  'waiting_review',
  'preparing',
  'extracting',
  'planning',
  'writing',
  'reading',
  'auditing',
  'revising',
  'retrying',
  'finishing',
] as const;
export type WebExplanationPhase = (typeof webExplanationPhases)[number];
export type WebExplanationLines = { start: number; end: number };
/** Where in the proof file a cited name is written: a line and its UTF-16 columns, end exclusive. */
export type WebExplanationSpan = { line: number; start: number; end: number };
/**
 * A cited declaration and where it is written: in the step's own quoted Lean, elsewhere in the declaration, or nowhere,
 * as when notation (`^`, `ℂ`) or automation (simp) uses it. Every cited name is a dependency Lean checked.
 */
export type WebExplanationUse = {
  name: string;
  place: 'step' | 'declaration' | 'implicit';
  spans: WebExplanationSpan[];
};
/**
 * A phrase of the prose (UTF-16 offsets into its text, end exclusive) and where the Lean it translates is written; each
 * pair was checked verbatim on both sides by the host and judged by the auditors (phrase alignment).
 */
export type WebExplanationLink = { start: number; end: number; lean: WebExplanationSpan[] };
/** Auditor explanations of a statement or step; empty ones are left out. */
export type WebExplanationStep = {
  text: string;
  /** Supplemental arguments reviewed with this step. Lines are those of the individual excerpt. */
  details?: { kind: 'why' | 'calculation' | 'motivation'; text: string; lines: WebExplanationLines }[];
  uses: WebExplanationUse[];
  lines: WebExplanationLines[];
  reviews: string[];
  /** Lean's goals around the tactics the step quotes, when the evidence recorded goal states. */ goals?: WebExplanationGoals;
  links?: WebExplanationLink[];
  /** With phrase alignment and goals: how many auditors checked the step against those goals (all found it consistent). */
  goalsChecked?: number;
};
/**
 * Goals before the first and after the last of the outermost tactics a step quotes, as Lean printed them (at most 4 per
 * state; the counts give all). An empty `after` means those tactics closed their goal. `lines` are the tactics' lines.
 */
export type WebExplanationGoals = {
  before: string[];
  beforeCount: number;
  after: string[];
  afterCount: number;
  lines: WebExplanationLines;
};
export type WebLocalProof = {
  kind: 'claim' | 'calculation' | 'split' | 'induction' | 'case' | 'subproof';
  parent: number | null;
  lines: WebExplanationLines;
  status: 'ready' | 'context' | 'oversize';
  note?: { title: string; result: string; reason: string; quote: string };
  goals?: WebExplanationGoals;
};
export type WebExplanationSection = {
  localProofs?: { partial: boolean; blocks: WebLocalProof[] };
  name: string;
  kind: 'theorem' | 'definition' | 'instance' | 'opaque' | 'axiom' | 'inductive' | 'structure' | 'class';
  /** Marks the main theorem, shown first for reader-reviewed expositions. */ target: boolean;
  title: string;
  statement: string;
  lines: WebExplanationLines;
  /** The lines the statement explains: a theorem's signature, or the whole of any other declaration. */ signature: WebExplanationLines;
  /** Proof-body lines with code that no step quotes. */ unexplained: number[];
  statementReviews: string[];
  steps: WebExplanationStep[];
  /** Local theorems in the elaborated proof term, excluding signature-only references. Absent on older reports. */
  lemmaDependencies?: string[];
  statementLinks?: WebExplanationLink[];
  /** One audited sentence on what the declaration establishes; present when the explanation was written with an outline. */
  summary?: string;
  /**
   * Lean's term for this declaration evaluates a decidable proposition: in the kernel (`of_decide_eq_true`, as `decide`
   * leaves) or by compiled code the kernel trusts (`Lean.ofReduceBool`, as `native_decide` leaves).
   */
  computed?: 'kernel' | 'compiled';
};
export const webFormalizationAspects = [
  'domains',
  'assumptions',
  'conclusions',
  'definitions',
  'quantifierScope',
  'instanceCoherence',
] as const;
/** Relations from strongest to weakest; merged or grouped correspondences show the weakest. */
export const webFormalizationRelationRank = { direct: 0, equivalent: 1, unresolved: 2, mismatch: 3 } as const;
/**
 * How a fragment of the original problem corresponds to the Lean statement, as the formalization reviewers recorded it
 * (merged when several quote the same pair). `lean` is where the Lean fragment is written; empty when it was quoted from
 * Lean's elaborated types rather than the source.
 */
export type WebFormalizationCorrespondence = {
  aspect: (typeof webFormalizationAspects)[number];
  relation: 'direct' | 'equivalent' | 'mismatch' | 'unresolved';
  original: string;
  /** UTF-16 offsets of the first occurrence in the original problem; null when it does not occur verbatim. */
  originalStart: number | null;
  originalEnd: number | null;
  leanText: string;
  lean: WebExplanationSpan[];
  reviewers: number;
  explanations: string[];
};
/** The original problem a proof was formalized from (formalization evidence bound to the explained proof). */
export type WebExplanationProblem = {
  problemId: string;
  original: string;
  correspondences: WebFormalizationCorrespondence[];
};
/**
 * An approved formalization, for the offline comparison page: the frozen Lean statement beside the original problem, what
 * its reviewers matched, the blind back-translation and the plan. Lines count from 1 in Statement.lean.
 */
export type WebFormalizationReport = {
  schema: 'theorem-os.web-formalization-report.v1';
  problemId: string;
  original: string;
  statement: string;
  environment: WebEnvironment;
  toolchain: string;
  mathlibRevision: string | null;
  targets: { name: string; lines: WebExplanationLines }[];
  correspondences: WebFormalizationCorrespondence[];
  /** Absent on legacy independently reviewed reports. Direct compilation does not assess natural-language meaning. */
  semanticReview?: 'not-performed';
  attemptReview?: ProofAttemptReview;
  attemptReviewStatus?: 'unreviewed';
  backgroundReview?: WebFormalizationBackgroundReview;
  backtranslation: {
    mathematics: string;
    assumptions: string[];
    definitions: string[];
    targets: { name: string; mathematics: string }[];
  } | null;
  coverage: { original: string; originalStart: number | null; targets: string[]; explanation: string }[];
  plan?: {
    taskKind: string;
    conclusions: { mathematics: string; targets: string[]; quotes: string[] }[];
    assumptions: { mathematics: string; quotes: string[] }[];
    definitions: { mathematics: string; names: string[]; quotes: string[] }[];
    unresolved: { description: string; quotes: string[] }[];
  };
  /** One per reviewer; `checks` are the six aspects for a structured review, the four booleans for an older one. */
  reviews: {
    reviewer: string;
    verdict: string;
    summary: string;
    checks: { name: string; value: string }[];
    issues: string[];
    fidelity?: { target: string; original: string; sourceClaim: string; candidateClaim: string }[];
  }[];
  model: string;
  effort: string;
  rounds: number;
  evidenceSha256: string;
  approvedAt: string;
};
export type WebExplanationDocument = {
  schema: 'theorem-os.web-explanation.v1';
  target: string;
  language: WebExplanationLanguage;
  toolchain: string;
  mathlibRevision: string | null;
  overview: string;
  /** Verbatim parts of the overview, identified by a reader who saw just the guide. */
  guide?: { obstacle: string; idea: string };
  readerReviewed?: true;
  /** Earlier paragraphs needed at each step of the main proof, numbered from one. */
  paragraphDependencies?: number[][];
  /** Verbatim conclusions keyed by the one-based paragraph that established them. */
  paragraphResults?: Record<number, string>;
  /** One-based paragraphs in the target that introduce and apply its central idea. */
  motivationParagraphs?: { introduce: number; usedBy: number };
  definitionSites?: { declaration: string; firstMention?: number; paragraph?: number }[];
  definitionLesson?: {
    name: string;
    firstMention: number;
    paragraph: number;
    applicationQuote: string;
    sentences: string[];
    exercise: { question: string; answer: string } | null;
    lessonDigest: string;
    source: string;
  };
  /** References to the published sections and one-based application paragraphs in the target. */
  articleGuide?: {
    definitions: string[];
    lemmas: { declaration: string; paragraph: number; application?: { conditions: string | null; result: string } }[];
  };
  axioms: string[];
  /** Offsets of modules in the concatenated offline source pane. */
  sourceFiles?: { file: string; offset: number }[];
  /** Every reachable Lean declaration, including those with only source evidence. */
  sourceIndex?: { name: string; file: string; lines: WebExplanationLines; dependencies: string[] }[];
  sections: WebExplanationSection[];
  /**
   * proofLines counts theorem body lines with code, explainedLines those some step quotes; ambiguousExcerpts counts
   * excerpts that occur more than once in their declaration (placed in step order).
   */
  metrics: {
    declarations: number;
    steps: number;
    citations: number;
    excerptCoverage: number;
    proofLines: number;
    explainedLines: number;
    ambiguousExcerpts: number;
  };
  /** Writer and auditor configurations, without profiles or executables. */
  model: string;
  effort: string;
  auditors: number;
  rounds: number;
  tokens: number | null;
  /** Present when the explanation used phrase alignment. */ alignment?: string;
  /** Present when the proof was bound to an approved formalization. */ problem?: WebExplanationProblem;
  /** Audited stages from the proof's first results to the target, each with the declarations that carry it out. */
  route?: { claim: string; declarations: string[]; title?: string; reason?: string; startParagraph?: number }[];
  /**
   * Library theorems in the proof's elaborated terms (tactic internals left out) and the sections using each; at most
   * 200, the most used first. Present, possibly empty, whenever the page read Lean's terms; then `computed` is from them too.
   */
  library?: { name: string; usedBy: string[] }[];
};
/** The proof id `informalize` uses when none is given: the target with every other character run as `_`. */
export const defaultProofId = (target: string) => target.replace(/[^A-Za-z0-9_-]+/gu, '_').slice(0, 128);
/** The payload of an offline explanation report (informalize --phase report): the page with nothing to fetch. */
export type WebExplanationReport = {
  schema: 'theorem-os.web-explanation-report.v1';
  title: string;
  environment: WebEnvironment;
  proof: string;
  document: WebExplanationDocument;
  markdown: string;
  filename: string;
};
export type WebExplanationProgress = {
  phase: WebExplanationPhase;
  batches?: number;
  approvedBatches?: number;
  round?: number;
  tokens?: number;
  modelRequestFailures?: number;
  updatedAt: string;
};
export type WebExplanation = {
  id: string;
  runId: string;
  target: string;
  language: WebExplanationLanguage;
  status: WebExplanationStatus;
  /** Created as part of the solve workflow, without a separate generation request. */
  automatic?: boolean;
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  model: string;
  effort: 'low' | 'high' | 'max';
  maxRunSeconds: number;
  maxTotalTokens: number;
  progress?: WebExplanationProgress;
  /** An `explanation_*` or `informalization_*` code, never model or provider text. */ reason?: string;
  /** Present while queued: explanations generating or waiting before this one, from every account. */
  queue?: { position: number; ahead: number };
  /** Derived from the verified evidence each time one approved explanation is read; never stored or listed. */
  document?: WebExplanationDocument;
};
/** What the explanation page reads first: the proof, its targets and what can be generated. */
export type WebExplanationOverview = {
  run: {
    id: string;
    title: string;
    environment: WebEnvironment;
    providerId: string;
    model: string;
    effort: WebEffort;
    proof: string;
  };
  targets: { name: string; declarations: number }[];
  explanations: WebExplanation[];
  generation:
    | {
        available: true;
        model: string;
        effort: 'low' | 'high' | 'max';
        key: 'saved' | 'server' | 'required';
        maxRunSeconds: number;
        maxTotalTokens: number;
        reference: { declarations: number; seconds: number; tokens: number };
      }
    | { available: false; reason: 'sample' | 'not_accepted' | 'provider' | 'model' | 'runtime' };
};
/** Private container protocol data, never part of a WebExplanation. */
export type WorkerExplanationCheckpoint = {
  schema: 'theorem-os.web-explanation-checkpoint.v1';
  state: string;
  outline: string;
  workspaces: Record<
    string,
    { 'INPUT.json': string; 'ROLE.md': string; 'OUTPUT.schema.json': string; 'OUTPUT.json': string }
  >;
};
/** User-supplied Lean is kept separate from accepted solver runs. */
export type WebProofReading = WebExplanationOverview['run'] & { origin: 'upload' };
export type WebProofReadingSummary = Pick<WebProofReading, 'id' | 'environment' | 'title'> & {
  explanations: WebExplanation[];
};
export const proofReadingId = /^lean-[a-f0-9]{64}$/u;
export type WorkerExplanationInput = {
  exposition?: true;
  id: string;
  proof: string;
  target: string;
  language: WebExplanationLanguage;
  environment: WebEnvironment;
  model: string;
  effort: 'low' | 'high' | 'max';
  apiKey: string;
  provider: WebWorkerProvider;
  maxRunSeconds: number;
  maxTotalTokens: number;
  maxRoundsPerBatch: number;
  auditors: number;
  checkpoint?: WorkerExplanationCheckpoint;
};
export type WorkerExplanationMessage =
  | { type: 'progress'; progress: Omit<WebExplanationProgress, 'updatedAt'> }
  | { type: 'result'; status: 'approved'; evidence: unknown }
  | { type: 'result'; status: 'exhausted' | 'error'; reason: string; checkpoint?: WorkerExplanationCheckpoint };
export const webExplanationReason = /^(?:explanation|informalization)_[a-z0-9_]{1,80}$/u;
/** The id of the read-only sample run (apps/web/sample.ts); fixed so links and saved positions never collide with real runs. */
export const webSampleRunId = '00000000-0000-4000-8000-00000000a001';
/** A Lean check that passed afresh, or a checked result joining the main line: what a reader counts as progress. */
export function isProgressEvent(type: string, details?: WebEventDetails): boolean {
  if (type === 'task_integrated') return true;
  if (type === 'task_checked' || type === 'task_recheck_finished') return details?.passed === true;
  return type === 'proof_checked' && details?.passed === true && details.reused !== true;
}

/** One kind of the per-account allowance: how much of it the current window used, and the limit it is used against. */
export type WebQuotaUsage = { used: number; limit: number };
/** The per-account allowance as the account's session shows it, one entry per kind plus the window's end. */
export type WebQuotaView = {
  windowHours: number;
  windowEndsAt: string;
  runs: WebQuotaUsage;
  formalizations: WebQuotaUsage;
  explanations: WebQuotaUsage;
};
/** The admin dialog: who may sign in, which accounts exist with their beta milestones, and the funnel totals. */
/** The per-account allowance as the admin list shows it: the window, and what each account used in it. */
export type WebAdminQuota = {
  windowHours: number;
  limits: { research: number; formalizations: number; explanations: number };
};
export type WebAdminUsage = { research: number; formalizations: number; explanations: number };
export type WebAdminOverview = {
  allowlist: { email: string; source: 'admin' | 'config' | 'file'; account: boolean }[];
  accounts: (WebAccountIdentity & {
    admin: boolean;
    createdAt: string;
    firstRunAt?: string;
    firstAcceptedAt?: string;
    allowed: boolean;
    suspended?: boolean;
    /** Absent without a quota configuration (an anonymous loopback preview). */
    usage?: WebAdminUsage;
  })[];
  funnel: { step: string; count: number; ofPrevious?: number }[];
  /** False when the service has no allowlist file, so only the deployment configuration can change who signs in. */
  editable: boolean;
  signup?: 'open' | 'allowlist';
  /** The allowance every account shares; absent when the service has none. */
  quota?: WebAdminQuota;
};

/** Keep the selected workbench mode or record through sign-in, forwarding only recognized parameters. */
export function workbenchReturn(search: string): string {
  const params = new URLSearchParams(search),
    kept = new URLSearchParams(),
    run = params.get('run'),
    chat = params.get('chat');
  const destination = params.get('returnTo');
  if (destination === 'invite') {
    kept.set('returnTo', 'invite');
    const invite = params.get('invite');
    if (invite && /^[A-Za-z0-9_-]{43}$/u.test(invite)) kept.set('invite', invite);
    const language = params.get('lang');
    if (language === 'zh' || language === 'en') kept.set('lang', language);
    return `?${kept}`;
  }
  if (
    destination === 'problem' ||
    destination === 'library' ||
    destination === 'workspace' ||
    destination === 'theorems'
  ) {
    kept.set('returnTo', destination);
    const retain = (key: string, pattern: RegExp) => {
      const value = params.get(key);
      if (value && pattern.test(value)) kept.set(key, value);
    };
    const identity = /^[A-Za-z0-9_.:-]{1,200}$/u,
      recordId = /^[A-Za-z0-9_-]{1,128}$/u;
    retain('run', /^[a-f0-9-]{1,36}$/u);
    retain('project', recordId);
    retain('task', identity);
    retain('taskVersion', identity);
    retain('commit', /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u);
    retain('accountDraft', recordId);
    retain('draftVersion', recordId);
    retain('annotation', recordId);
    retain('feedback', recordId);
    if (destination === 'problem') {
      retain('tab', /^(?:overview|route|compare|discussion|outcomes|stages|brief)$/u);
      retain('map', /^(?:global|attempt)$/u);
      retain('compare', /^[a-f0-9-]{1,36}$/u);
      retain('decision', identity);
      retain('snapshot', /^[a-f0-9]{64}$/u);
      retain('changeRecord', identity);
      retain('at', /^[1-9]\d{0,12}$/u);
      retain('atState', /^[a-f0-9]{64}$/u);
    } else if (destination === 'library') {
      retain('entry', recordId);
      retain('version', identity);
      retain('trial', recordId);
      retain('action', /^bookmark$/u);
      retain('type', /^(?:mathematics|agent|skill)$/u);
      retain('author', recordId);
      retain('environment', /^(?:all|target|standard|mathlib)$/u);
      retain('mine', /^1$/u);
      for (const [key, limit] of [
        ['q', 128],
        ['area', 200],
      ] as const) {
        const value = params.get(key);
        if (value && value.length <= limit) kept.set(key, value);
      }
    } else if (destination === 'theorems') {
      retain('id', recordId);
      retain('version', recordId);
      retain('revise', recordId);
      retain('reviewComment', recordId);
    } else {
      retain('tab', /^(?:inbox|search|usage|brief|collections|drafts|trials|help)$/u);
      retain('trial', recordId);
      retain('asset', recordId);
      retain('status', /^(?:prepared|checking|passed|failed)$/u);
      retain('inbox', /^(?:all|pending|unread|decision|reply|progress)$/u);
      retain('history', /^[a-f0-9]{64}$/u);
      retain('kind', /^(?:problem|conversation|lemma|route|library|history|decision|stage)$/u);
      const searchQuery = params.get('q');
      if (searchQuery && searchQuery.length <= 128) kept.set('q', searchQuery);
      const searchOffset = params.get('offset');
      if (searchOffset && /^\d{1,6}$/u.test(searchOffset) && Number(searchOffset) <= 100_000)
        kept.set('offset', String(Number(searchOffset)));
    }
    const language = params.get('lang');
    if (language === 'zh' || language === 'en') kept.set('lang', language);
    return `?${kept}`;
  }
  if (run && /^[a-f0-9-]{1,36}$/u.test(run)) {
    kept.set('run', run);
    const view = params.get('view');
    if (view === 'route' || view === 'source') kept.set('view', view);
    const task = params.get('task'),
      version = params.get('taskVersion'),
      commit = params.get('commit');
    if (task && /^[A-Za-z0-9_.:-]{1,200}$/u.test(task)) kept.set('task', task);
    if (version && /^[A-Za-z0-9_.:-]{1,200}$/u.test(version)) kept.set('taskVersion', version);
    if (commit && /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u.test(commit)) kept.set('commit', commit);
    const recovery = params.get('recovery');
    if (
      recovery &&
      /^(?:continue-checked|ask-failed|key|retry|budget|tokens|turns|workers|source|task)$/u.test(recovery)
    )
      kept.set('recovery', recovery);
  } else if (chat && /^[a-f0-9-]{36}$/u.test(chat)) {
    kept.set('chat', chat);
    const message = params.get('message');
    if (message && /^[a-f0-9-]{36}$/u.test(message)) kept.set('message', message);
  } else if (params.has('researchAsset') && params.has('researchVersion')) {
    const asset = params.get('researchAsset')!,
      version = params.get('researchVersion')!;
    if (/^[A-Za-z0-9_-]{1,128}$/u.test(asset) && /^[A-Za-z0-9._-]{1,64}$/u.test(version)) {
      kept.set('researchAsset', asset);
      kept.set('researchVersion', version);
      const pending = params.get('libraryReturn');
      if (pending && /^[a-f0-9-]{36}$/u.test(pending)) kept.set('libraryReturn', pending);
    }
  } else if (params.has('accountDraft')) {
    const draft = params.get('accountDraft')!,
      version = params.get('draftVersion');
    if (/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/u.test(draft)) {
      kept.set('accountDraft', draft);
      if (version && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/u.test(version)) kept.set('draftVersion', version);
    }
  } else if (params.has('sharedDraft')) {
    const id = params.get('sharedDraft')!;
    if (/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/u.test(id)) kept.set('sharedDraft', id);
  } else if (params.has('budgetRun')) {
    const budgetRun = params.get('budgetRun')!,
      tokens = params.get('budgetTokens') ?? '',
      project = params.get('project');
    if (
      /^[a-f0-9-]{1,36}$/u.test(budgetRun) &&
      /^\d{1,13}$/u.test(tokens) &&
      Number(tokens) > 0 &&
      Number(tokens) <= 1e12
    ) {
      kept.set('budgetRun', budgetRun);
      kept.set('budgetTokens', tokens);
      if (project && /^[A-Za-z0-9_-]{1,128}$/u.test(project)) kept.set('project', project);
    }
  } else if (params.has('libraryTrial') && params.has('trialDigest')) {
    const trial = params.get('libraryTrial')!,
      digest = params.get('trialDigest')!;
    if (/^[A-Za-z0-9_-]{1,128}$/u.test(trial) && /^[a-f0-9]{64}$/u.test(digest)) {
      kept.set('libraryTrial', trial);
      kept.set('trialDigest', digest);
    }
  } else if (params.has('libraryProposal') && params.has('project')) {
    const proposal = params.get('libraryProposal')!,
      project = params.get('project')!;
    if (/^[A-Za-z0-9_-]{1,128}$/u.test(proposal) && /^[A-Za-z0-9_-]{1,128}$/u.test(project)) {
      kept.set('libraryProposal', proposal);
      kept.set('project', project);
    }
  } else if (params.has('communityProblem') || params.has('communityVersion')) {
    const problem = readHuggingMathProblem(params);
    if (problem) {
      kept.set('communityProblem', problem.id);
      kept.set('communityVersion', String(problem.version));
      if (problem.leanVersion !== undefined) kept.set('communityLean', String(problem.leanVersion));
    }
  } else if (params.get('entry') === 'statement' || params.get('entry') === 'lean') {
    const entry = params.get('entry')!,
      template = entry === 'statement' ? cantorExample.id : cauchyExample.id,
      environment = webTaskEnvironment;
    if (
      (!params.has('template') || params.get('template') === template) &&
      (!params.has('environment') ||
        params.get('environment') === environment ||
        (entry === 'statement' && params.get('environment') === 'standard'))
    ) {
      kept.set('entry', entry);
      kept.set('template', template);
      kept.set('environment', environment);
    }
  } else {
    const formalization = params.get('formalization');
    if (formalization && /^[a-f0-9-]{36}$/u.test(formalization)) kept.set('formalization', formalization);
  }
  const notebook = params.get('notebook');
  const mode = params.get('mode');
  const canOpenMode = !kept.size && !destination;
  if (canOpenMode && notebook === null && (mode === 'proof' || mode === 'read' || mode === 'discuss')) {
    kept.set('mode', mode);
  } else if (
    canOpenMode &&
    notebook &&
    /^(?:new|[a-f0-9-]{36})$/u.test(notebook) &&
    (mode === 'solve' || mode === 'read' || mode === 'discuss')
  ) {
    kept.set('mode', mode);
    kept.set('notebook', notebook);
    const paper = params.get('paper');
    const section = params.get('section');
    if (mode === 'read' && paper && /^(?:bessel|[a-f0-9-]{36})$/u.test(paper)) {
      kept.set('paper', paper);
      if (section && /^[1-9]\d{0,5}$/u.test(section)) kept.set('section', section);
    }
    if (params.get('from') === 'notebooks') kept.set('from', 'notebooks');
  }
  const classic = params.get('fromClassic');
  if (classic && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/u.test(classic)) kept.set('fromClassic', classic);
  const shareReturn = params.get('shareReturn');
  if (shareReturn && /^[a-f0-9-]{36}$/u.test(shareReturn)) kept.set('shareReturn', shareReturn);
  const lang = params.get('lang');
  if (lang === 'zh' || lang === 'en') kept.set('lang', lang);
  return kept.size ? `?${kept}` : '';
}
/** The login return target is an internal allowlisted page, never a supplied URL. */
export function workbenchDestination(search: string): string {
  const safe = workbenchReturn(search),
    params = new URLSearchParams(safe);
  const target = params.get('returnTo');
  if (!target || !['workspace', 'problem', 'library', 'theorems', 'invite'].includes(target)) return `./${safe}`;
  params.delete('returnTo');
  return `${target}.html${params.size ? `?${params}` : ''}`;
}

const appReturnPaths = new Set([
  '/',
  '/index.html',
  '/people.html',
  '/theorems.html',
  '/library.html',
  '/formalize.html',
  '/formalization.html',
  '/explain.html',
  '/workspace.html',
  '/problem.html',
  '/practice.html',
  '/invite.html',
  '/community.html',
]);
/** Only app page paths may receive a login return; query strings and fragments remain exactly as supplied. */
export function safeAppReturn(value: string | null | undefined): string | undefined {
  if (!value || /[\p{Cc}\\]/u.test(value)) return;
  const target = value.startsWith('./') ? value.slice(1) : value.startsWith('/') ? value : `/${value}`;
  const pathname = target.split(/[?#]/u, 1)[0]!;
  if (!appReturnPaths.has(pathname)) return;
  return target;
}
/** A link to login retains intent in the address, without carrying out any action after authentication. */
export function loginHref(returnTo: string): string {
  const target = safeAppReturn(returnTo);
  return target ? `/login.html?${new URLSearchParams({ returnTo: target })}` : '/login.html';
}
/** New app-page returns take precedence; existing run/chat mail links continue to open the same workbench record. */
export function loginReturn(search: string): string {
  return safeAppReturn(new URLSearchParams(search).get('returnTo')) ?? workbenchDestination(search);
}
function researchContext(search: string, origin: 'research' | 'workbench' = 'research'): URLSearchParams {
  const params = new URLSearchParams(search),
    context = new URLSearchParams();
  const chat = params.get('workbenchChat') ?? (origin === 'workbench' ? params.get('chat') : null);
  const run = params.get('workbenchRun') ?? (origin === 'workbench' ? params.get('run') : null);
  const edit = params.get('workbenchEdit') ?? (origin === 'workbench' ? params.get('editProblem') : null);
  if (chat && /^[a-f0-9-]{36}$/u.test(chat)) context.set('workbenchChat', chat);
  if (run && /^[a-f0-9-]{1,36}$/u.test(run)) context.set('workbenchRun', run);
  if (edit && /^[A-Za-z0-9_-]{1,128}$/u.test(edit)) context.set('workbenchEdit', edit);
  return context;
}
/** Add only the explicit workbench source to an app link, keeping its own target, filters and fragment. */
export function researchContextHref(href: string, search: string): string {
  if (href.startsWith('#') || !safeAppReturn(href)) return href;
  const context = researchContext(search);
  if (!context.size) return href;
  const hashAt = href.indexOf('#'),
    fragment = hashAt < 0 ? '' : href.slice(hashAt),
    address = hashAt < 0 ? href : href.slice(0, hashAt);
  const queryAt = address.indexOf('?'),
    pathname = queryAt < 0 ? address : address.slice(0, queryAt);
  const parameters = new URLSearchParams(queryAt < 0 ? '' : address.slice(queryAt + 1));
  for (const [key, value] of context) parameters.set(key, value);
  return `${pathname}?${parameters}${fragment}`;
}
/** Research pages have target run ids of their own; only a workbench converts its chat/run into a return source. */
export function researchNavigation(
  search: string,
  origin: 'research' | 'workbench' = 'research',
): { workbench: string; workspace: string; theorems: string; people: string; library: string } {
  const context = researchContext(search, origin);
  const suffix = context.size ? `?${context}` : '';
  const back = context.has('workbenchChat')
    ? `?${new URLSearchParams({ chat: context.get('workbenchChat')! })}`
    : context.has('workbenchEdit')
      ? `?${new URLSearchParams({ editProblem: context.get('workbenchEdit')! })}`
      : context.has('workbenchRun')
        ? `?${new URLSearchParams({ run: context.get('workbenchRun')! })}`
        : '';
  return {
    workbench: `./${back}`,
    workspace: `workspace.html${suffix}`,
    theorems: `theorems.html${suffix}`,
    people: `people.html${suffix}`,
    library: `library.html${suffix}`,
  };
}
