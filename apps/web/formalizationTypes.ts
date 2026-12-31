import {
  webAgentActionLimits,
  type StatementSanity,
  type WebAgentActionBody,
  type WebAgentLeanCheck,
  type WebEnvironment,
  type WebFormalizationReport,
  type WebProvider,
  type WebWorkerProvider,
} from './shared';
import type { DraftDiagnosis, DraftImpact, ImpactProof } from '../../src/math/formalizationImpactProtocol';
import type { HuggingMathProblemSource } from './huggingMathProblem';
import type { LeanStatementContextProtocol } from '../../src/math/leanStatementSemantic';
import type { FormalizationAuditResult, FixedDraftReview } from '../../src/math/formalizationAuditProtocol';

export const webFormalizationLimits = Object.freeze({
  maxOriginalBytes: 32_768,
  maxRunSeconds: 1800,
  maxTotalTokens: 2_000_000,
  maxRounds: 3,
  maxPlanningRounds: 2,
  reviewers: 2,
  concurrency: 1,
  queueLimit: 8,
  perOwner: 2,
});
/** Each 0 means unlimited. Execution time includes planning/revisions and excludes human approval waits. */
export type WebResearchBudget = { maxRunSeconds: number; maxTurns: number; maxTotalTokens: number };
export const webFormalizationDefaults = Object.freeze({
  maxRunSeconds: 0,
  maxTotalTokens: 0,
  research: Object.freeze({ maxRunSeconds: 0, maxTurns: 0, maxTotalTokens: 0 }),
});
export const webFormalizationPhases = [
  'queued',
  'preparing',
  'planning',
  'generating',
  'compiling',
  'translating',
  'reviewing',
  'finishing',
] as const;
export type WebFormalizationProgress = {
  phase: (typeof webFormalizationPhases)[number];
  /** Start of the current visit and accumulated time for earlier visits, recorded by the host. */
  startedAt?: string;
  elapsedMs?: Partial<Record<(typeof webFormalizationPhases)[number], number>>;
  round?: number;
  tokens?: number;
  updatedAt?: string;
};
export type WebFormalizationBackgroundReview = {
  status: 'queued' | 'running' | 'approved' | 'changes_requested' | 'unknown' | 'error' | 'cancelled' | 'interrupted';
  evidenceSha256: string;
  sourceSha256: string;
  queuedAt: string;
  startedAt?: string;
  finishedAt?: string;
  tokens?: number;
  reason?: string;
  result?: FormalizationAuditResult;
};
export type DraftSearch = {
  sourceSha256: string;
  snapshotDigest: string;
  status: 'checked' | 'unavailable' | 'timed_out';
  targets: string[];
  refutations: (Pick<StatementSanity['refutations'][number], 'target' | 'proof' | 'opens' | 'witness' | 'axioms'> & {
    kind?: 'zero_error_converse' | 'unit_subdivision';
  })[];
};
/** Recheck the exact negated declaration and print its transitive axiom dependencies. */
export function refutationCode(hit: DraftSearch['refutations'][number], snapshot: string, index: number) {
  const name = 'TheoremOSCounterexample.check_' + snapshot.slice(0, 12) + '_' + index;
  const opens = hit.opens.length ? 'open ' + hit.opens.join(' ') + ' in\n' : '';
  return opens + 'theorem ' + name + ' : ¬ type_of% @' + hit.target + ' := ' + hit.proof + '\n\n#print axioms ' + name;
}

/** Follow a verified blocking dependency back to the first unresolved declaration. */
export function proofDependencyPath(
  rows: { name: string; proof?: ImpactProof }[],
  row: { name: string; proof?: ImpactProof },
) {
  const path = [row.name];
  let next = row.proof?.blockedBy;
  while (next !== undefined && rows[next] && path.length < rows.length) {
    const parent = rows[next]!;
    path.push(parent.name);
    next = parent.proof?.blockedBy;
  }
  return path.reverse();
}

export type WebDraftRevision = { baseId: string; targets: string[]; repairSha256?: string };
export type WebFormalization = {
  id: string;
  original: string;
  /** Present only for a standalone review of an author's verbatim Lean draft. */
  fixedDraft?: string;
  revision?: WebDraftRevision;
  communitySource?: HuggingMathProblemSource;
  environment: WebEnvironment;
  model: string;
  effort: 'low' | 'high' | 'max';
  status: 'queued' | 'running' | 'review' | 'confirmed' | 'audited' | 'exhausted' | 'cancelled' | 'error';
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  confirmedAt?: string;
  reason?: string;
  progress?: WebFormalizationProgress;
  report?: WebFormalizationReport;
  /** Returned on the record detail only, after validating the saved audit. */
  draftReview?: FixedDraftReview;
  draftDiagnosis?: DraftDiagnosis;
  draftImpact?: DraftImpact & { changes?: { name: string; before: string; after: string; proof?: true }[] };
  draftSearch?: DraftSearch & { statement?: string };
  /** Detail only. Offsets use UTF-16 in fixedDraft or the generated statement. */
  revisionTargets?: { name: string; start: number; end: number }[];
  /** Live waiting position, projected on reads; never persisted as execution authority. */
  queue?: { position: number; ahead: number; running: number; slots: number };
  compiled?: {
    digest: string;
    source: string;
    sourceSha256: string;
    round: number;
    attemptReview?: WebFormalizationReport['attemptReview'];
    attemptReviewStatus?: WebFormalizationReport['attemptReviewStatus'];
  };
  /** How many process records are stored (read them from /activity) and how many arrived past the limit. */
  activity?: { count: number; dropped?: number };
  /** Authorizes proof research after formalization, with an optional manual statement and plan review. */
  workflow?: 'solve';
  humanReview?: boolean;
  confirmation?: 'automatic' | 'manual';
  runId?: string;
  researchError?: string;
  /** Absent on older records; new generations bind the exact submitted budgets and provider. */
  providerId?: string;
  maxRunSeconds?: number;
  maxTotalTokens?: number;
  maxRounds?: number;
  maxPlanningRounds?: number;
  research?: WebResearchBudget;
  /** Frozen proof effort; older records inherit their formalization effort. */
  researchEffort?: 'low' | 'high' | 'max';
  autoExplain?: boolean;
  explanationLanguage?: 'zh' | 'en';
  /** Absent on legacy kernel-v2 records; new generations freeze their context export protocol. */
  contextProtocol?: LeanStatementContextProtocol;
  /** Frozen on new direct generations; absent on independently reviewed legacy records. */
  reviewMode?: 'direct';
  /** Advisory review of the frozen compiled statement; never gates confirmation or proof research. */
  backgroundReview?: WebFormalizationBackgroundReview;
};
export type WebFormalizationCapabilities = {
  available: boolean;
  reason?: 'provider' | 'runtime';
  providerId?: string;
  /** The current worker can run the proof stage after compiling the statement. */
  solveAvailable?: boolean;
  model: string;
  key: 'required' | 'saved' | 'server';
  /** Older servers also report a cap on saved problem records. */
  limits: Omit<typeof webFormalizationLimits, 'concurrency'> & {
    readonly concurrency: number;
    readonly recordsPerOwner?: number;
  };
  providers?: (WebProvider & { defaultModel: string; key: 'required' | 'saved' | 'server'; keyUrl?: string })[];
  defaults?: typeof webFormalizationDefaults;
};
export type WebFormalizationRequest = {
  original: string;
  /** Present only for a standalone review of an author's verbatim Lean draft. */
  fixedDraft?: string;
  revision?: WebDraftRevision;
  communitySource?: HuggingMathProblemSource;
  environment: WebEnvironment;
  apiKey: string;
  effort: 'low' | 'high' | 'max';
  solve?: boolean;
  humanReview?: boolean;
  autoExplain?: boolean;
  explanationLanguage?: 'zh' | 'en';
  requestId?: string;
  providerId?: string;
  model?: string;
  researchEffort?: 'low' | 'high' | 'max';
  maxRunSeconds?: number;
  maxTotalTokens?: number;
  research?: Partial<WebResearchBudget>;
};
export type WorkerFormalizationInput = Omit<
  WebFormalizationRequest,
  | 'communitySource'
  | 'revision'
  | 'solve'
  | 'humanReview'
  | 'requestId'
  | 'providerId'
  | 'research'
  | 'researchEffort'
  | 'autoExplain'
  | 'explanationLanguage'
> & {
  /** Looked up by the supervisor after checking the owner and selected ranges. */
  revisionBase?: Pick<WebDraftRevision, 'baseId' | 'targets'> & { source: string };
  id: string;
  model: string;
  provider: WebWorkerProvider;
  maxRunSeconds: number;
  maxTotalTokens: number;
  maxRounds: number;
  maxPlanningRounds: number;
  reviewers: number;
  contextProtocol?: LeanStatementContextProtocol;
  reviewMode?: 'direct';
  outputDelivery?: 'native-schema' | 'file';
};
export type WorkerFormalizationAuditMessage =
  | { type: 'audit-progress'; tokens: number }
  | { type: 'audit-result'; result: FormalizationAuditResult }
  | { type: 'audit-error'; reason: string };
/**
 * The roles of one formalization round (src/solver/formalization.ts): plan reads the problem, generate writes the Lean
 * statement, the host compiles it, backtranslate reads it back blind, and each reviewer compares (compare); refute is an
 * optional falsifier.
 */
export const webFormalizationRoles = ['plan', 'generate', 'backtranslate', 'compare', 'refute'] as const;
export type WebFormalizationRole = (typeof webFormalizationRoles)[number];
/**
 * What a role handed in, cut to what a reader checks: a review's verdict and the discrepancies it named, a plan's
 * conclusions and open questions, a back-translation's reading. Model-written text, masked like Agent actions.
 */
export type WebFormalizationRoleSummary = {
  verdict?: 'approved' | 'changes_requested' | 'unknown';
  taskKind?: string;
  text?: string;
  sections: {
    kind: 'conclusions' | 'assumptions' | 'definitions' | 'unresolved' | 'targets' | 'issues';
    items: string[];
    omitted?: number;
  }[];
};
/**
 * One step of a formalization as its owner may see it. `workerId` names the role's lane (`r1-plan-1`, `r2-compare-reviewer-1`);
 * compile steps carry the erased statement the host compiled and what Lean reported; revision and stop carry the host's
 * feedback, which quotes Lean and the reviewers.
 */
export type WebFormalizationStep = { round: number } & (
  | {
      step: 'role';
      workerId: string;
      role: WebFormalizationRole;
      slot: string;
      state: 'started' | 'finished' | 'failed';
      summary?: WebFormalizationRoleSummary;
      /** Why it failed, a code. */ reason?: string;
    }
  | {
      step: 'compile';
      state: 'started' | 'passed' | 'failed';
      source?: string;
      sourceClipped?: boolean;
      targets?: string[];
      lean?: WebAgentLeanCheck;
      text?: string;
    }
  | { step: 'revision'; stage: 'plan' | 'round'; text: string; textClipped?: boolean }
  | { step: 'approved' }
  | { step: 'stopped'; reason: string; text?: string; textClipped?: boolean }
);
export type WebFormalizationActivityBody =
  { type: 'action'; action: WebAgentActionBody } | { type: 'step'; step: WebFormalizationStep };
/** `sequence` and `at` are the server's; an action reads as a run's (WebAgentAction) with the entry's. */
export type WebFormalizationActivity = WebFormalizationActivityBody & { sequence: number; at: string };
export const webFormalizationActivityLimits = Object.freeze({
  perRecord: 3_000,
  page: 500,
  summaryText: 32_768,
  summaryItems: 12,
  summaryItem: 2_000,
  feedback: 6_000,
  source: 32_768,
  targets: 64,
  encoded: webAgentActionLimits.encoded + 256 * 1024,
});
export type WorkerFormalizationMessage =
  | { type: 'progress'; progress: WebFormalizationProgress }
  | { type: 'compiled'; candidate: unknown }
  | { type: 'activity'; activity: WebFormalizationActivityBody }
  | { type: 'result'; status: 'approved'; evidence: unknown }
  | {
      type: 'result';
      status: 'audited';
      evidence: unknown;
      result: FormalizationAuditResult;
      search?: DraftSearch;
      diagnosis?: DraftDiagnosis;
      impact?: DraftImpact;
    }
  | { type: 'result'; status: 'exhausted' | 'error'; reason: string };
/** Generations before 2026-11-05 ran under a 200,000-token budget; their evidence stays valid. */
export const webFormalizationTokenBudgets: readonly number[] = [0, 200_000];
export const webFormalizationReason = /^(?:formalization|math|lean_task)_[a-z0-9_]{1,100}$/u;
