import { workerLimit, type GenerationBurst, type WorkerCapacity } from './workerCapacity';
import {
  draftChanges,
  draftVerificationKit,
  revisionStep,
  type DraftKitOptions,
  type DraftRevisionStep,
} from './draftVerificationKit';
import { queueCounts } from './queueCounts';
import { OwnerSlots } from './ownerSlots';
import {
  draftDiagnosisSchema,
  draftImpactSchema,
  type DraftDiagnosis,
  type DraftImpact,
  type ImpactProof,
} from '../../src/math/formalizationImpactProtocol';
import { draftSearchSchema, type DraftSearch, type WorkerFormalizationAuditInput } from './formalizationAuditTypes';
import { sanityProbes } from './statementSanity';
import crypto from 'node:crypto';
import {
  assertFormalizationCompiledCandidate,
  assertFormalizationEvidence,
  formalizationCompiledCandidate,
  formalizationCompiledCandidateDigest,
  formalizationCompiledCandidateSchema,
  formalizationDigest,
  formalizationEvidenceSchema,
  fixedDraftEvidenceSchema,
  type FormalizationCompiledCandidate,
  type FormalizationEvidence,
  type FormalizationRequest,
} from '../../src/math/formalization';
import { assertFormalizationAuditResult, type FormalizationAuditResult } from '../../src/math/formalizationAudit';
import { localProofRepair } from '../../src/math/formalizationRepair';
import { formalizationDeclarationLines, formalizationHeaderRanges } from '../../src/math/formalizationSource';
import { reportedTotalTokens } from '../../src/solver/usageBudget';
import { getLeanTaskEnvironment, recordedLeanTaskEnvironment } from '../../src/math/leanTaskEnvironment';
import { canonicalMathJson, mathDigest } from '../../src/math/mathRuntimeIo';
import { LEAN_STATEMENT_CONTEXT_PROTOCOL } from '../../src/math/leanStatementSemantic';
import { webLimits } from './config';
import { draftAssessment, formalizationReport } from './formalizationReport';
import {
  webFormalizationActivityLimits,
  webFormalizationDefaults,
  webFormalizationLimits,
  webFormalizationReason,
  webFormalizationTokenBudgets,
  type WebFormalization,
  type WebFormalizationActivity,
  type WebFormalizationProgress,
  type WebFormalizationRequest,
  type WorkerFormalizationInput,
  type WorkerFormalizationMessage,
  type WorkerFormalizationAuditMessage,
} from './formalizationTypes';
import type { WebRunner } from './runner';
import type { WebProvider } from './shared';
import { WebStorage, WebStorageError, type WebCreation } from './storage';

// Time phases at the supervisor boundary. Token reports do not restart the clock.
function recordProgress(item: WebFormalization, progress: WebFormalizationProgress) {
  const previous = item.progress;
  const now = new Date().toISOString();
  const changed = previous?.phase !== progress.phase;
  const elapsedMs = { ...previous?.elapsedMs };
  if (previous?.startedAt && changed) {
    const duration = Math.max(0, Date.parse(now) - Date.parse(previous.startedAt));
    elapsedMs[previous.phase] = (elapsedMs[previous.phase] ?? 0) + duration;
  }
  item.progress = {
    ...progress,
    startedAt: changed ? now : (previous?.startedAt ?? now),
    elapsedMs,
    updatedAt: now,
  };
  item.updatedAt = now;
  return changed;
}

type DraftAudit = {
  evidence: unknown;
  result: FormalizationAuditResult;
  search?: DraftSearch;
  diagnosis?: DraftDiagnosis;
  impact?: DraftImpact;
  changes?: NonNullable<WebFormalization['draftImpact']>['changes'];
};
type Record = {
  owner: string;
  formalization: WebFormalization;
  evidenceSha256?: string;
  draftAuditSha256?: string;
  revisionBaseSha256?: string;
  provider?: WebProvider;
  creation?: WebCreation;
};
type Job = { record: Record; input: WorkerFormalizationInput; controller: AbortController; persistedAt: number };
type AuditJob = {
  record: Record;
  input: WorkerFormalizationAuditInput;
  controller: AbortController;
  deadline?: number;
};
type StartResearch = (
  owner: string,
  formalization: WebFormalization,
  evidence: FormalizationEvidence,
  input: WorkerFormalizationInput,
) => string;
type BackgroundResearch = {
  start(
    owner: string,
    formalization: WebFormalization,
    compiled: FormalizationCompiledCandidate,
    input: WorkerFormalizationInput,
  ): string;
  update(
    owner: string,
    runId: string,
    digest: string,
    confirmation: 'automatic' | 'rejected' | 'interrupted' | 'superseded',
    approved?: {
      evidenceSha256: string;
      confirmedAt: string;
      sourceSha256: string;
      environment: WebFormalization['environment'];
    },
  ): void;
};
const active = (value: WebFormalization) => value.status === 'queued' || value.status === 'running';
const reviewing = (value: WebFormalization) =>
  value.backgroundReview?.status === 'queued' || value.backgroundReview?.status === 'running';
const readableContextProtocols: readonly string[] = ['kernel-v2', LEAN_STATEMENT_CONTEXT_PROTOCOL];
const reasonOf = (error: unknown) => {
  if (!(error instanceof Error)) return 'formalization_failed';
  if (error.message.startsWith('formalization_coverage_invalid:')) return 'formalization_coverage_invalid';
  return webFormalizationReason.test(error.message) ? error.message : 'formalization_failed';
};
const directory = (owner: string) => ['owners', mathDigest(owner), 'formalizations'];
const recordPath = (owner: string, id: string) => {
  if (!/^[a-f0-9-]{36}$/u.test(id)) throw new WebStorageError(404, '形式化任务不存在。');
  return [...directory(owner), id];
};

/** Bound evidence is checked on generation, reading, confirmation and handoff to research.
 * Saved evidence is read in the environment its request recorded; `current` requires today's pins (new work and handoff). */
export function verifyWebFormalizationEvidence(
  value: unknown,
  formalization: WebFormalization,
  current = true,
): FormalizationEvidence {
  const evidence = formalizationEvidenceSchema.parse(value);
  if (Buffer.byteLength(evidence.candidate.source) > webLimits.maxSourceBytes)
    throw new Error('formalization_source_too_large');
  assertFormalizationEvidence(evidence);
  verifyWebFormalizationRequest(evidence.request, formalization, current);
  if (
    evidence.execution !== 'model' ||
    !evidence.modelInvoked ||
    (formalization.reviewMode === 'direct') !== (evidence.schema === 'theorem-os.formalization-evidence.v4')
  )
    throw new Error('formalization_binding_mismatch');
  return evidence;
}
export function verifyWebCompiledCandidate(
  value: unknown,
  formalization: WebFormalization,
  current = true,
): FormalizationCompiledCandidate {
  const compiled = formalizationCompiledCandidateSchema.parse(value);
  if (Buffer.byteLength(compiled.candidate.source) > webLimits.maxSourceBytes)
    throw new Error('formalization_source_too_large');
  assertFormalizationCompiledCandidate(compiled);
  verifyWebFormalizationRequest(compiled.request, formalization, current);
  return compiled;
}
function verifyWebFormalizationRequest(
  request: FormalizationRequest,
  formalization: WebFormalization,
  current: boolean,
): void {
  const workflow = request.workflow;
  const contextProtocol = formalization.contextProtocol ?? 'kernel-v2';
  if (
    request.schema !== 'theorem-os.formalization-request.v3' ||
    request.contextProtocol !== contextProtocol ||
    !readableContextProtocols.includes(contextProtocol) ||
    request.reviewMode !== formalization.reviewMode ||
    request.problemId !== formalization.id ||
    request.statement !== formalization.original ||
    request.statementSha256 !== mathDigest(formalization.original) ||
    request.environment !== formalization.environment ||
    (current
      ? request.environmentDigest !== getLeanTaskEnvironment(formalization.environment).dependencyDigest
      : !recordedLeanTaskEnvironment(formalization.environment, request.environmentDigest)) ||
    request.model !== formalization.model ||
    request.effort !== formalization.effort ||
    request.execution !== 'model' ||
    request.maxRounds !== (formalization.maxRounds ?? 3) ||
    request.maxRunSeconds !== (formalization.maxRunSeconds ?? 1800) ||
    (formalization.maxTotalTokens === undefined
      ? !webFormalizationTokenBudgets.includes(request.maxTotalTokens)
      : request.maxTotalTokens !== formalization.maxTotalTokens)
  )
    throw new Error('formalization_binding_mismatch');
  if (
    formalization.reviewMode !== 'direct' &&
    (request.fidelityPolicy !== 'task-preserving-v2' ||
      !workflow ||
      workflow.maxPlanningRounds !== (formalization.maxPlanningRounds ?? 2) ||
      workflow.reviewers.length !== webFormalizationLimits.reviewers ||
      [workflow.planner, workflow.backtranslator, ...workflow.reviewers].some(
        role =>
          role.model !== request.model ||
          role.effort !== request.effort ||
          role.profile !== request.profile ||
          role.executable !== request.executable,
      ))
  )
    throw new Error('formalization_binding_mismatch');
}

function verifyPositions(source: string, rows: { name: string; kind: string }[], proofs: ImpactProof[]) {
  const declarations = formalizationDeclarationLines(source);
  const lines = source.split(/\r?\n/u);
  if (declarations.length !== rows.length || proofs.length !== rows.length)
    throw new Error('formalization_impact_target_mismatch');
  for (const [index, d] of declarations.entries()) {
    const row = rows[index]!;
    const { line, error, placeholder } = proofs[index]!;
    if (row.name !== d.name || row.kind !== d.kind || line !== d.line)
      throw new Error('formalization_impact_target_mismatch');
    if (
      error &&
      (error.line < d.line ||
        error.line > d.endLine ||
        (error.endColumn ?? error.column) > Array.from(lines[error.line - 1] ?? '').length + 1)
    )
      throw new Error('formalization_impact_position_mismatch');
    if (placeholder && (placeholder.line !== d.placeholder?.line || placeholder.column !== d.placeholder.column))
      throw new Error('formalization_impact_placeholder_mismatch');
  }
}

function verifyDraftAudit(record: Record, receipt: DraftAudit, current: boolean, baseSource?: string) {
  const item = record.formalization;
  const evidence = fixedDraftEvidenceSchema.parse(receipt.evidence);
  verifyWebFormalizationRequest(evidence.request, item, current);
  const result = receipt.result;
  if (
    evidence.draft !== item.fixedDraft ||
    result.model !== item.model ||
    result.effort !== item.effort ||
    !('questions' in result.review)
  )
    throw new Error('formalization_audit_binding_mismatch');
  assertFormalizationAuditResult(evidence, result);
  if (receipt.diagnosis) {
    const diagnosis = draftDiagnosisSchema.parse(receipt.diagnosis);
    if (
      item.revision ||
      receipt.impact ||
      diagnosis.draftSha256 !== mathDigest(evidence.draft) ||
      diagnosis.snapshotDigest !== evidence.snapshotDigest
    )
      throw new Error('formalization_diagnosis_binding_mismatch');
    if (current && diagnosis.status === 'checked')
      verifyPositions(
        evidence.draft,
        diagnosis.rows,
        diagnosis.rows.map(row => row.proof),
      );
  }
  if (receipt.impact) {
    const impact = draftImpactSchema.parse(receipt.impact);
    if (
      !item.revision ||
      impact.baseId !== item.revision.baseId ||
      impact.baseSha256 !== record.revisionBaseSha256 ||
      impact.draftSha256 !== mathDigest(evidence.draft) ||
      impact.snapshotDigest !== evidence.snapshotDigest ||
      canonicalMathJson(impact.targets) !== canonicalMathJson(item.revision.targets)
    )
      throw new Error('formalization_impact_binding_mismatch');
    if (current && impact.status === 'checked') {
      if (!baseSource) throw new Error('formalization_impact_base_missing');
      verifyPositions(
        baseSource,
        impact.rows,
        impact.rows.map(row => row.before),
      );
      verifyPositions(
        evidence.draft,
        impact.rows,
        impact.rows.map(row => row.after),
      );
      if (impact.repair) {
        const { proofs, ...edit } = impact.repair;
        const candidate = localProofRepair(evidence.draft, impact.rows);
        if (!candidate || canonicalMathJson(edit) !== canonicalMathJson(candidate.edit))
          throw new Error('formalization_repair_binding_mismatch');
        verifyPositions(candidate.source, impact.rows, proofs);
      }
    }
  }
  if (receipt.search) {
    const search = draftSearchSchema.parse(receipt.search);
    const targets = new Set(search.targets);
    const found = new Set(search.refutations.map(proof => proof.target));
    if (
      search.sourceSha256 !== evidence.sourceSha256 ||
      search.snapshotDigest !== evidence.snapshotDigest ||
      search.targets.length !== targets.size ||
      search.refutations.length !== found.size ||
      (search.status === 'unavailable' && found.size) ||
      (search.status === 'checked' && !targets.size) ||
      search.targets.some(name => !evidence.targets.some(target => target.name === name)) ||
      search.refutations.some(proof => !targets.has(proof.target))
    )
      throw new Error('formalization_refutation_binding_mismatch');
    // Check the worker's proposals on admission. Historical receipts survive changes to search heuristics.
    if (current && search.status !== 'unavailable') {
      const probes = sanityProbes(evidence.candidate.source, item.environment, 'initial');
      if (
        canonicalMathJson(search.targets) !== canonicalMathJson([...new Set(probes.map(p => p.target))]) ||
        search.refutations.some(
          proof =>
            !probes.some(
              probe =>
                probe.target === proof.target &&
                probe.proof === proof.proof &&
                probe.kind === proof.kind &&
                probe.witness === proof.witness &&
                canonicalMathJson(probe.opens) === canonicalMathJson(proof.opens),
            ),
        )
      )
        throw new Error('formalization_refutation_probe_mismatch');
    }
  }
  return {
    evidence,
    draftReview: result.review,
    ...(receipt.diagnosis ? { draftDiagnosis: receipt.diagnosis } : {}),
    ...(receipt.impact ? { draftImpact: { ...receipt.impact, changes: receipt.changes } } : {}),
    ...(receipt.search
      ? {
          draftSearch: {
            ...receipt.search,
            ...(receipt.search.refutations.length ? { statement: evidence.candidate.source } : {}),
          },
        }
      : {}),
  };
}

/** Only the detail view exposes coordinates into the immutable submitted source. */
function withRevisionTargets(item: WebFormalization): WebFormalization {
  const source = item.fixedDraft ?? item.report?.statement ?? item.compiled?.source;
  if (!source || active(item)) return item;
  try {
    return { ...item, revisionTargets: formalizationHeaderRanges(source) };
  } catch {
    // An incomplete draft can still be read and corrected in the full editor.
    return item;
  }
}

/** Reparse both files. A different declaration, command, proof or unselected header invalidates the edit. */
export function matchesDraftRevision(base: string, revised: string, names: readonly string[]): boolean {
  if (!names.length || new Set(names).size !== names.length) return false;
  try {
    const before = formalizationHeaderRanges(base);
    const after = formalizationHeaderRanges(revised);
    if (before.length !== after.length) return false;
    const changed = new Set<string>();
    let oldEnd = 0,
      newEnd = 0;
    for (const [index, old] of before.entries()) {
      const next = after[index]!;
      if (next.name !== old.name || base.slice(oldEnd, old.start) !== revised.slice(newEnd, next.start)) return false;
      if (base.slice(old.start, old.end) !== revised.slice(next.start, next.end)) changed.add(old.name);
      oldEnd = old.end;
      newEnd = next.end;
    }
    return (
      base.slice(oldEnd) === revised.slice(newEnd) &&
      changed.size === names.length &&
      names.every(name => changed.has(name))
    );
  } catch {
    return false;
  }
}

/** Credentials live only in queued inputs. Ended records belong to the session/account directory. */
export class WebFormalizations {
  private jobs = new Map<string, Job>();
  private running = 0;
  private auditJobs = new Map<string, AuditJob>();
  private auditsRunning = 0;
  private readonly slots: OwnerSlots;
  private readonly burst?: GenerationBurst;
  private readonly auditSlots: OwnerSlots;
  private closing = false;
  constructor(
    private readonly runner: WebRunner,
    private readonly storage: WebStorage,
    private readonly limits: {
      concurrency: number;
      queueLimit: number;
      perOwner: number;
      fairQueue?: boolean;
      capacity?: WorkerCapacity;
    } = webFormalizationLimits,
    private readonly startResearch?: StartResearch,
    private readonly backgroundResearch?: BackgroundResearch,
  ) {
    this.slots = new OwnerSlots(limits.fairQueue ? 1 : undefined, limits.capacity?.owners, () => this.pump());
    if (limits.fairQueue)
      this.burst = limits.capacity?.shareGenerationSlots(
        limits.concurrency,
        () => this.running,
        () => this.pump(),
      );
    this.auditSlots = new OwnerSlots(limits.fairQueue ? 1 : undefined);
    limits.capacity?.onChange(() => {
      this.pump();
      this.pumpAudits();
    });
    for (const owner of storage.listRecords(['owners']))
      for (const id of storage.listRecords(['owners', owner, 'formalizations'])) {
        const stored = storage.getRecord<Record>(['owners', owner, 'formalizations', id, 'record.json']);
        if (stored && active(stored.formalization)) {
          const now = new Date().toISOString();
          Object.assign(stored.formalization, {
            status: 'error',
            reason: 'formalization_interrupted',
            updatedAt: now,
            finishedAt: now,
          });
          // The count is saved every few seconds; the stored entries are what it counted.
          const saved = storage
            .listRecords(['owners', owner, 'formalizations', id, 'activity'])
            .filter(file => /^\d+\.json$/u.test(file)).length;
          if (saved > (stored.formalization.activity?.count ?? 0))
            stored.formalization.activity = { ...stored.formalization.activity, count: saved };
          this.save(stored);
        }
        if (stored && ['error', 'cancelled', 'exhausted'].includes(stored.formalization.status))
          this.updateResearch(stored, 'interrupted');
        if (
          stored?.formalization.workflow === 'solve' &&
          !stored.formalization.humanReview &&
          stored.formalization.status === 'confirmed' &&
          !stored.formalization.runId &&
          !stored.formalization.researchError
        ) {
          stored.formalization.researchError = 'formalization_research_interrupted';
          this.save(stored);
        }
        if (stored && reviewing(stored.formalization)) {
          Object.assign(stored.formalization.backgroundReview!, {
            status: 'interrupted',
            reason: 'formalization_audit_interrupted',
            finishedAt: new Date().toISOString(),
          });
          this.save(stored);
        }
      }
  }
  list(owner: string): WebFormalization[] {
    // A crash before the first atomic record rename may leave only the task directory and a temporary file.
    return this.storage
      .listRecords(directory(owner))
      .flatMap(id => {
        const record = this.record(owner, id);
        return record ? [this.view(record.formalization)] : [];
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  queueState() {
    const waiting = [
      ...[...this.jobs.values()]
        .filter(job => job.record.formalization.status === 'queued')
        .map(job => job.record.formalization.createdAt),
      ...[...this.auditJobs.values()].flatMap(job => {
        const review = job.record.formalization.backgroundReview;
        return review?.status === 'queued' ? [review.queuedAt] : [];
      }),
    ];
    return { running: this.running + this.auditsRunning, waiting };
  }
  /** The saved association of an owned formalization, without reading or verifying its evidence. */
  link(owner: string, id: string): Pick<WebFormalization, 'id' | 'runId'> | undefined {
    const record = this.record(owner, id);
    if (!record || record.owner !== owner || record.formalization.fixedDraft !== undefined) return undefined;
    const { id: linkedId, runId } = record.formalization;
    return runId ? { id: linkedId, runId } : { id: linkedId };
  }
  counts() {
    return queueCounts(this.queueState());
  }
  private view(value: WebFormalization): WebFormalization {
    if (value.status !== 'queued') return value;
    const waiting = this.slots.order(this.waitingGenerations(), item => item.record.owner);
    const index = waiting.findIndex(job => job.record.formalization.id === value.id);
    return index < 0
      ? value
      : {
          ...value,
          queue: { position: index + 1, ahead: index, running: this.running, slots: this.generationLimit() },
        };
  }
  private record(owner: string, id: string): Record | undefined {
    return (
      this.jobs.get(this.key(owner, id))?.record ??
      this.auditJobs.get(this.key(owner, id))?.record ??
      this.storage.getRecord<Record>([...recordPath(owner, id), 'record.json'])
    );
  }
  private required(owner: string, id: string) {
    const record = this.record(owner, id);
    if (!record || record.owner !== owner) throw new WebStorageError(404, '形式化任务不存在或不属于当前会话。');
    return record;
  }
  /** Reading and confirming accept a recorded older environment; `current` is for handing the evidence to new research. */
  private evidence(record: Record, current = false) {
    try {
      const evidence = verifyWebFormalizationEvidence(
        this.storage.getRecord([...recordPath(record.owner, record.formalization.id), 'evidence.json']),
        record.formalization,
        false,
      );
      if (
        current &&
        evidence.request.environmentDigest !== getLeanTaskEnvironment(evidence.request.environment).dependencyDigest
      )
        throw new WebStorageError(409, '这份形式化来自旧版 Lean 环境，可以查看，但不能用于新的证明，请重新形式化。');
      if (formalizationDigest(evidence) !== record.evidenceSha256) throw new Error('formalization_evidence_changed');
      return evidence;
    } catch (error) {
      if (error instanceof WebStorageError) throw error;
      throw new WebStorageError(409, '形式化证据无效或已改变，请重新生成。');
    }
  }
  read(owner: string, id: string): WebFormalization {
    return withRevisionTargets(this.detail(owner, id));
  }
  private detail(owner: string, id: string): WebFormalization {
    const record = this.required(owner, id),
      value = record.formalization;
    if (value.status === 'audited') return this.auditedDraft(record).item;
    const compiled = value.compiled && this.compiled(record);
    if (value.status === 'review' || value.status === 'confirmed') return this.withReport(record);
    if (value.compiled && compiled) return { ...value, compiled: { ...value.compiled, ...draftAssessment(compiled) } };
    return this.view(value);
  }
  private auditedDraft(record: Record) {
    try {
      const { owner, formalization } = record;
      const receipt = this.storage.getRecord<DraftAudit>([...recordPath(owner, formalization.id), 'draft-audit.json']);
      if (!receipt || formalizationDigest(receipt) !== record.draftAuditSha256)
        throw new Error('formalization_audit_evidence_changed');
      const { evidence, ...review } = verifyDraftAudit(record, receipt, false);
      return { item: { ...formalization, ...review }, evidence };
    } catch {
      throw new WebStorageError(409, '草稿复核记录与提交内容不一致，请重新复核。');
    }
  }
  verificationKit(owner: string, id: string, options: DraftKitOptions) {
    const record = this.required(owner, id);
    if (record.formalization.status !== 'audited') throw new WebStorageError(409, '请等待草稿复核完成后再下载验证包。');
    const { item, evidence } = this.auditedDraft(record);
    const history: DraftRevisionStep[] = [];
    const seen = new Set([id]);
    let current: WebFormalization = item;
    let expected = record.revisionBaseSha256;
    let complete = true;
    while (current.revision) {
      const { baseId } = current.revision;
      const parent = this.record(owner, baseId);
      if (!parent || parent.owner !== owner || seen.has(baseId)) {
        history.push(revisionStep(current, expected));
        complete = false;
        break;
      }
      const previous = this.detail(owner, baseId);
      const source = previous.fixedDraft ?? previous.report?.statement ?? previous.compiled?.source;
      if (
        !source ||
        previous.original !== item.original ||
        previous.environment !== item.environment ||
        (expected
          ? mathDigest(source) !== expected
          : !matchesDraftRevision(source, current.fixedDraft!, current.revision.targets))
      )
        throw new WebStorageError(409, '草稿复核记录与提交内容不一致，请重新复核。');
      seen.add(baseId);
      history.push(revisionStep(current, mathDigest(source), previous));
      current = previous;
      expected = parent.revisionBaseSha256;
    }
    return draftVerificationKit(item, evidence, history.reverse(), complete, options);
  }
  private withReport(record: Record) {
    const evidence = this.evidence(record),
      value = record.formalization;
    let backgroundReview = value.backgroundReview;
    if (backgroundReview?.result) {
      try {
        if (evidence.schema !== 'theorem-os.formalization-evidence.v4')
          throw new Error('formalization_audit_binding_mismatch');
        assertFormalizationAuditResult(evidence, backgroundReview.result);
        if (
          backgroundReview.evidenceSha256 !== record.evidenceSha256 ||
          backgroundReview.sourceSha256 !== evidence.sourceSha256 ||
          backgroundReview.status !== backgroundReview.result.review.verdict ||
          backgroundReview.result.model !== value.model ||
          backgroundReview.result.effort !== value.effort ||
          formalizationDigest(backgroundReview.result) !==
            formalizationDigest(this.storage.getRecord([...recordPath(record.owner, value.id), 'audit.json']))
        )
          throw new Error('formalization_audit_binding_mismatch');
      } catch {
        backgroundReview = { ...backgroundReview, status: 'error', reason: 'formalization_audit_evidence_changed' };
        delete backgroundReview.result;
      }
    }
    return {
      ...value,
      ...(backgroundReview ? { backgroundReview } : {}),
      report: { ...formalizationReport(evidence), ...(backgroundReview ? { backgroundReview } : {}) },
    };
  }
  /** What the formalization did after `after`, oldest first; only its owner reads it. */
  activity(owner: string, id: string, after: number) {
    const record = this.required(owner, id);
    return {
      activity: this.storage.listRecordsAfter<WebFormalizationActivity>(
        [...recordPath(owner, id), 'activity'],
        after,
        webFormalizationActivityLimits.page,
      ),
      count: record.formalization.activity?.count ?? 0,
      dropped: record.formalization.activity?.dropped ?? 0,
    };
  }
  confirm(owner: string, id: string, sha256: string): WebFormalization {
    const record = this.required(owner, id);
    if (!['review', 'confirmed'].includes(record.formalization.status))
      throw new WebStorageError(409, '请等待形式化完成并核对原意。');
    const evidence = this.evidence(record);
    if (sha256 !== formalizationDigest(evidence)) throw new WebStorageError(409, '确认内容已改变，请刷新并重新核对。');
    if (record.formalization.status !== 'confirmed') {
      const now = new Date().toISOString();
      Object.assign(record.formalization, {
        status: 'confirmed',
        confirmation: 'manual',
        confirmedAt: now,
        updatedAt: now,
      });
      this.save(record);
    }
    return this.withReport(record);
  }
  confirmed(owner: string, id: string): { formalization: WebFormalization; evidence: FormalizationEvidence } {
    const record = this.required(owner, id);
    if (record.formalization.status !== 'confirmed')
      throw new WebStorageError(409, '请先确认原题与 Lean 声明的对应关系。');
    const evidence = this.evidence(record, true);
    return { formalization: this.withReport(record), evidence };
  }
  /** Starts or retries research from confirmed frozen evidence; it never calls the formalizer again. */
  retryResearch(owner: string, id: string, provider: WebProvider, apiKey: string): WebFormalization {
    const record = this.required(owner, id),
      item = record.formalization;
    if (item.runId) return this.read(owner, id);
    if (this.closing || !this.startResearch) throw new WebStorageError(503, '自动证明运行环境尚未就绪。');
    if (item.status !== 'confirmed' || item.workflow !== 'solve')
      throw new WebStorageError(409, '请先完成原题形式化。');
    if (
      provider.id !== (item.providerId ?? 'sub2api') ||
      (record.provider && record.provider.baseUrl !== provider.baseUrl)
    )
      throw new WebStorageError(409, '模型服务地址已改变，请创建新任务。');
    const evidence = this.evidence(record, true);
    const input: WorkerFormalizationInput = {
      id,
      original: item.original,
      environment: item.environment,
      model: item.model,
      effort: item.effort,
      apiKey,
      provider,
      maxRunSeconds: item.maxRunSeconds ?? 1800,
      contextProtocol: evidence.request.contextProtocol,
      ...(item.reviewMode ? { reviewMode: item.reviewMode } : {}),
      maxTotalTokens: item.maxTotalTokens ?? evidence.request.maxTotalTokens,
      maxRounds: item.maxRounds ?? evidence.request.maxRounds,
      maxPlanningRounds: item.maxPlanningRounds ?? evidence.request.workflow?.maxPlanningRounds ?? 0,
      reviewers: webFormalizationLimits.reviewers,
    };
    try {
      item.runId = this.startResearch(owner, item, evidence, input);
      delete item.researchError;
      item.updatedAt = new Date().toISOString();
      this.save(record);
      return this.read(owner, id);
    } catch (error) {
      if (!item.runId) {
        item.researchError = 'formalization_research_queue_failed';
        this.save(record);
      }
      throw error;
    } finally {
      input.apiKey = '';
    }
  }
  private creation(request: WebFormalizationRequest, provider: WebProvider, model: string): WebCreation | undefined {
    if (!request.requestId) return;
    if (!/^[A-Za-z0-9_-]{1,128}$/u.test(request.requestId)) throw new WebStorageError(400, '提交请求标识无效。');
    return {
      schema: 'theorem-os.web-creation.v1',
      requestId: request.requestId,
      digest: mathDigest(
        canonicalMathJson({
          original: request.original,
          ...(request.fixedDraft !== undefined ? { fixedDraft: request.fixedDraft } : {}),
          ...(request.revision ? { revision: request.revision } : {}),
          ...(request.communitySource ? { communitySource: request.communitySource } : {}),
          environment: request.environment,
          effort: request.effort,
          model,
          ...(request.researchEffort && request.researchEffort !== request.effort
            ? { researchEffort: request.researchEffort }
            : {}),
          ...(request.autoExplain !== undefined ? { autoExplain: request.autoExplain } : {}),
          ...(request.explanationLanguage ? { explanationLanguage: request.explanationLanguage } : {}),
          provider: { id: provider.id, baseUrl: provider.baseUrl },
          solve: Boolean(request.solve),
          humanReview: Boolean(request.humanReview),
          maxRunSeconds: request.maxRunSeconds ?? webFormalizationDefaults.maxRunSeconds,
          maxTotalTokens: request.maxTotalTokens ?? webFormalizationDefaults.maxTotalTokens,
          research: { ...webFormalizationDefaults.research, ...request.research },
        }),
      ),
    };
  }
  /** A receipt can be recovered before readiness, credentials, queue or quota admission. */
  replay(
    owner: string,
    request: WebFormalizationRequest,
    provider: WebProvider,
    model: string,
  ): WebFormalization | undefined {
    const expected = this.creation(request, provider, model);
    if (!expected) return;
    const record = this.storage
      .listRecords(directory(owner))
      .map(id => this.record(owner, id))
      .find(item => item?.owner === owner && item.creation?.requestId === expected.requestId);
    const previous =
      record?.creation ??
      this.storage.getRecord<WebCreation>([
        'owners',
        mathDigest(owner),
        'deleted-formalization-requests',
        `${mathDigest(expected.requestId)}.json`,
      ]);
    if (!previous) return;
    if (previous.digest !== expected.digest) throw new WebStorageError(409, '同一提交请求不能使用不同的题目或配置。');
    if (!record) throw new WebStorageError(410, '这次提交对应的形式化已删除，请发起新研究。');
    return this.read(owner, record.formalization.id);
  }
  create(owner: string, request: WebFormalizationRequest, provider: WebProvider, model: string): WebFormalization {
    const previous = this.replay(owner, request, provider, model);
    if (previous) return previous;
    if (this.closing) throw new WebStorageError(503, '服务正在停止，请稍后重试。');
    if (request.fixedDraft !== undefined && (request.solve || request.humanReview))
      throw new WebStorageError(400, '固定草稿复核只能单独运行。');
    let revisionBase: WorkerFormalizationInput['revisionBase'];
    if (request.revision) {
      const { baseId, targets } = request.revision;
      const base = this.detail(owner, baseId);
      const source = base.fixedDraft ?? base.report?.statement ?? base.compiled?.source;
      if (
        active(base) ||
        !source ||
        !request.fixedDraft ||
        base.original !== request.original ||
        base.environment !== request.environment
      )
        throw new WebStorageError(409, '修订范围与原稿不符。请重新载入原稿。');
      if (request.revision.repairSha256) {
        // Only the exact proposal from this owner's immutable, verified receipt is selectable.
        const repair = base.draftImpact?.repair;
        if (
          !repair ||
          targets.length !== 1 ||
          targets[0] !== repair.name ||
          request.revision.repairSha256 !== repair.sha256 ||
          mathDigest(request.fixedDraft) !== repair.sha256 ||
          request.fixedDraft !== source.slice(0, repair.start) + repair.proof + source.slice(repair.end)
        )
          throw new WebStorageError(409, '证明修复与已核验的版本不符。请重新载入原稿。');
      } else if (!matchesDraftRevision(source, request.fixedDraft, targets))
        throw new WebStorageError(409, '修订范围与原稿不符。请只修改选中定理的陈述，并保留名称、证明和其他内容。');
      revisionBase = { baseId, targets, source };
    }
    if (request.humanReview && !request.solve) throw new WebStorageError(400, '人工审核模式需要启用证明研究。');
    if (request.solve && !this.startResearch) throw new WebStorageError(503, '自动证明运行环境尚未就绪。');
    if (this.jobs.size >= this.limits.queueLimit) throw new WebStorageError(429, '形式化队列已满，请稍后重试。');
    if ([...this.jobs.values()].filter(job => job.record.owner === owner).length >= this.limits.perOwner)
      throw new WebStorageError(429, '当前账号的形式化队列已满，请等待已有任务结束。');
    const now = new Date().toISOString(),
      id = crypto.randomUUID();
    const formalization: WebFormalization = {
      id,
      original: request.original,
      ...(request.fixedDraft !== undefined ? { fixedDraft: request.fixedDraft } : {}),
      ...(request.communitySource ? { communitySource: request.communitySource } : {}),
      ...(request.revision ? { revision: request.revision } : {}),
      environment: request.environment,
      model,
      providerId: provider.id,
      contextProtocol: LEAN_STATEMENT_CONTEXT_PROTOCOL,
      reviewMode: 'direct',
      maxRunSeconds: request.maxRunSeconds ?? webFormalizationDefaults.maxRunSeconds,
      maxTotalTokens: request.maxTotalTokens ?? webFormalizationDefaults.maxTotalTokens,
      maxRounds: 0,
      maxPlanningRounds: 0,
      research: { ...webFormalizationDefaults.research, ...request.research },
      researchEffort: request.researchEffort ?? request.effort,
      autoExplain: request.autoExplain ?? true,
      explanationLanguage: request.explanationLanguage ?? 'zh',
      effort: request.effort,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
      progress: { phase: 'queued', startedAt: now, updatedAt: now },
      ...(request.solve ? { workflow: 'solve' } : {}),
      ...(request.humanReview ? { humanReview: true } : {}),
    };
    const input: WorkerFormalizationInput = {
      ...(revisionBase ? { revisionBase } : {}),
      original: request.original,
      ...(request.fixedDraft !== undefined ? { fixedDraft: request.fixedDraft } : {}),
      environment: request.environment,
      effort: request.effort,
      contextProtocol: formalization.contextProtocol,
      reviewMode: formalization.reviewMode,
      apiKey: request.apiKey,
      id,
      model,
      provider,
      maxRunSeconds: formalization.maxRunSeconds!,
      maxTotalTokens: formalization.maxTotalTokens!,
      maxRounds: formalization.maxRounds!,
      maxPlanningRounds: formalization.maxPlanningRounds!,
      reviewers: webFormalizationLimits.reviewers,
    };
    const creation = this.creation(request, provider, model);
    const job: Job = {
      record: {
        owner,
        formalization,
        provider: { ...provider },
        ...(creation ? { creation } : {}),
        ...(revisionBase ? { revisionBaseSha256: mathDigest(revisionBase.source) } : {}),
      },
      input,
      controller: new AbortController(),
      persistedAt: 0,
    };
    this.jobs.set(this.key(owner, id), job);
    try {
      this.persist(job, true);
    } catch (error) {
      this.release(job);
      throw error;
    }
    queueMicrotask(() => this.pump());
    return this.view(formalization);
  }
  cancel(owner: string, id: string): WebFormalization {
    const record = this.required(owner, id),
      job = this.jobs.get(this.key(owner, id));
    if (job) {
      try {
        this.finish(job, 'cancelled');
      } finally {
        this.release(job);
        job.controller.abort();
        this.pump();
      }
    } else if (active(record.formalization)) {
      // A failed terminal save can leave an active record after its worker has already stopped.
      const now = new Date().toISOString();
      Object.assign(record.formalization, { status: 'cancelled', updatedAt: now, finishedAt: now });
      this.save(record);
    }
    const audit = this.auditJobs.get(this.key(owner, id));
    if (audit) this.stopAudit(audit, 'cancelled');
    return record.formalization;
  }
  remove(owner: string, id: string) {
    const record = this.required(owner, id);
    if (active(record.formalization)) throw new WebStorageError(409, '请先取消进行中的形式化任务。');
    if (record.creation)
      this.storage.saveRecord(
        [
          'owners',
          mathDigest(owner),
          'deleted-formalization-requests',
          `${mathDigest(record.creation.requestId)}.json`,
        ],
        record.creation,
        true,
      );
    const audit = this.auditJobs.get(this.key(owner, id));
    if (audit) this.stopAudit(audit, 'cancelled');
    this.storage.deleteRecord(recordPath(owner, id));
  }
  forget(owner: string) {
    for (const job of [...this.jobs.values()])
      if (job.record.owner === owner) {
        this.release(job);
        job.controller.abort();
      }
    for (const job of [...this.auditJobs.values()]) if (job.record.owner === owner) this.stopAudit(job, 'cancelled');
  }
  async close() {
    this.closing = true;
    let failure: unknown;
    for (const job of [...this.jobs.values()]) {
      try {
        this.finish(job, 'error', 'formalization_interrupted');
      } catch (error) {
        failure ??= error;
      } finally {
        this.release(job);
        job.controller.abort();
      }
    }
    for (const job of [...this.auditJobs.values()]) {
      try {
        this.stopAudit(job, 'interrupted', 'formalization_audit_interrupted');
      } catch (error) {
        failure ??= error;
      }
    }
    while (this.running || this.auditsRunning) await new Promise(resolve => setTimeout(resolve, 25));
    if (failure) throw failure;
  }
  private key(owner: string, id: string) {
    return `${mathDigest(owner)}/${id}`;
  }
  private compiled(record: Record) {
    const metadata = record.formalization.compiled;
    if (!metadata) return;
    const candidate = verifyWebCompiledCandidate(
      this.storage.getRecord([
        ...recordPath(record.owner, record.formalization.id),
        'compiled',
        `${metadata.digest}.json`,
      ]),
      record.formalization,
      false,
    );
    if (
      formalizationCompiledCandidateDigest(candidate) !== metadata.digest ||
      metadata.source !== candidate.candidate.source ||
      metadata.sourceSha256 !== candidate.sourceSha256
    )
      throw new Error('formalization_binding_mismatch');
    return candidate;
  }
  private updateResearch(
    record: Record,
    confirmation: Parameters<BackgroundResearch['update']>[3],
    approved?: Parameters<BackgroundResearch['update']>[4],
  ) {
    const item = record.formalization;
    if (item.runId && item.compiled)
      this.backgroundResearch?.update(record.owner, item.runId, item.compiled.digest, confirmation, approved);
  }
  private publishCompiled(job: Job, value: unknown) {
    const candidate = verifyWebCompiledCandidate(value, job.record.formalization);
    const digest = formalizationCompiledCandidateDigest(candidate),
      item = job.record.formalization;
    if (item.compiled?.digest !== digest) {
      this.updateResearch(job.record, 'superseded');
      delete item.runId;
      delete item.researchError;
      this.storage.saveRecord(
        [...recordPath(job.record.owner, item.id), 'compiled', `${digest}.json`],
        candidate,
        true,
      );
      item.compiled = {
        digest,
        source: candidate.candidate.source,
        sourceSha256: candidate.sourceSha256,
        round: candidate.round,
      };
      this.persist(job, true);
    } else this.compiled(job.record);
    if (item.workflow === 'solve' && !item.humanReview && !item.runId && this.backgroundResearch) {
      try {
        item.runId = this.backgroundResearch.start(job.record.owner, item, candidate, job.input);
        delete item.researchError;
      } catch {
        item.researchError = 'formalization_research_queue_failed';
      }
      this.persist(job, true);
    }
  }
  private current(job: Job) {
    return this.jobs.get(this.key(job.record.owner, job.record.formalization.id)) === job;
  }
  private save(record: Record) {
    this.storage.saveRecord([...recordPath(record.owner, record.formalization.id), 'record.json'], record);
  }
  private release(job: Job) {
    if (this.current(job)) this.jobs.delete(this.key(job.record.owner, job.record.formalization.id));
    job.input.apiKey = '';
  }
  private persist(job: Job, force = false) {
    if (!this.current(job) || (!force && Date.now() - job.persistedAt < 5_000)) return;
    job.persistedAt = Date.now();
    this.save(job.record);
  }
  private finish(job: Job, status: WebFormalization['status'], reason?: string) {
    if (!this.current(job) || !active(job.record.formalization)) return;
    const now = new Date().toISOString();
    Object.assign(job.record.formalization, { status, updatedAt: now, finishedAt: now, ...(reason ? { reason } : {}) });
    this.persist(job, true);
    if (['cancelled', 'error', 'exhausted'].includes(status)) this.updateResearch(job.record, 'interrupted');
  }
  private queueAudit(job: Job, evidence: FormalizationEvidence) {
    if (evidence.schema !== 'theorem-os.formalization-evidence.v4') return;
    const value = job.record.formalization,
      now = new Date().toISOString();
    value.backgroundReview = {
      status: 'queued',
      evidenceSha256: formalizationDigest(evidence),
      sourceSha256: evidence.sourceSha256,
      queuedAt: now,
      tokens: 0,
    };
    const fail = (reason: string) => {
      Object.assign(value.backgroundReview!, { status: 'error', reason, finishedAt: now });
      this.save(job.record);
    };
    if (!this.runner.auditFormalization) {
      fail('formalization_audit_runtime_unavailable');
      return;
    }
    if (this.auditJobs.size >= this.limits.queueLimit) {
      fail('formalization_audit_queue_full');
      return;
    }
    const usage = evidence.sessions.map(session => reportedTotalTokens(session.usage));
    if (job.input.maxTotalTokens > 0 && usage.some(tokens => tokens === null)) {
      fail('formalization_usage_missing');
      return;
    }
    const used = Math.max(
      value.progress?.tokens ?? 0,
      usage.reduce<number>((sum, tokens) => sum + (tokens ?? 0), 0),
    );
    const maxTotalTokens = job.input.maxTotalTokens > 0 ? job.input.maxTotalTokens - used : 0;
    if (job.input.maxTotalTokens > 0 && maxTotalTokens <= 0) {
      fail('formalization_token_limit');
      return;
    }
    const deadline =
      job.input.maxRunSeconds > 0 ? Date.parse(value.createdAt) + job.input.maxRunSeconds * 1_000 : undefined;
    if (deadline !== undefined && deadline <= Date.now()) {
      fail('formalization_time_limit');
      return;
    }
    const input: WorkerFormalizationAuditInput = {
      operation: 'audit',
      id: value.id,
      original: value.original,
      environment: value.environment,
      model: value.model,
      effort: value.effort,
      provider: job.input.provider,
      apiKey: job.input.apiKey,
      evidence,
      maxTotalTokens,
      maxRunSeconds: 0,
    };
    this.auditJobs.set(this.key(job.record.owner, value.id), {
      record: job.record,
      input,
      controller: new AbortController(),
      deadline,
    });
    this.save(job.record);
    queueMicrotask(() => this.pumpAudits());
  }
  private currentAudit(job: AuditJob) {
    return this.auditJobs.get(this.key(job.record.owner, job.record.formalization.id)) === job;
  }
  private releaseAudit(job: AuditJob) {
    if (this.currentAudit(job)) this.auditJobs.delete(this.key(job.record.owner, job.record.formalization.id));
    job.input.apiKey = '';
  }
  private stopAudit(job: AuditJob, status: 'error' | 'cancelled' | 'interrupted', reason?: string) {
    if (!this.currentAudit(job)) return;
    const now = new Date().toISOString();
    Object.assign(job.record.formalization.backgroundReview!, {
      status,
      finishedAt: now,
      ...(reason ? { reason } : {}),
    });
    job.record.formalization.updatedAt = now;
    try {
      this.save(job.record);
    } finally {
      this.releaseAudit(job);
      job.controller.abort();
      queueMicrotask(() => this.pumpAudits());
    }
  }
  private pumpAudits() {
    // Review has its own slot. It cannot occupy a generation slot or hold up proof handoff.
    while (!this.closing && this.auditsRunning < workerLimit(this.limits)) {
      const queued = [...this.auditJobs.values()].filter(
        value => value.record.formalization.backgroundReview?.status === 'queued',
      );
      const job = this.auditSlots.next(queued, item => item.record.owner);
      if (!job) break;
      if (job.deadline !== undefined && job.deadline <= Date.now()) {
        this.stopAudit(job, 'error', 'formalization_time_limit');
        continue;
      }
      const now = new Date().toISOString();
      Object.assign(job.record.formalization.backgroundReview!, { status: 'running', startedAt: now });
      job.record.formalization.updatedAt = now;
      this.save(job.record);
      this.auditSlots.start(job.record.owner);
      this.auditsRunning++;
      void this.executeAudit(job).finally(() => {
        this.auditSlots.finish(job.record.owner);
        this.auditsRunning--;
        this.pumpAudits();
      });
    }
  }
  private async executeAudit(job: AuditJob) {
    let result: Extract<WorkerFormalizationAuditMessage, { type: 'audit-result' | 'audit-error' }> | undefined;
    const timer =
      job.deadline === undefined
        ? undefined
        : setTimeout(
            () => this.stopAudit(job, 'error', 'formalization_time_limit'),
            Math.max(0, job.deadline - Date.now()),
          );
    if (job.deadline !== undefined)
      job.input.maxRunSeconds = Math.max(1, Math.ceil((job.deadline - Date.now()) / 1_000));
    try {
      await this.runner.auditFormalization!(
        job.input,
        message => {
          if (!this.currentAudit(job)) return;
          if (message.type !== 'audit-progress') {
            result ??= message;
            return;
          }
          job.record.formalization.backgroundReview!.tokens = message.tokens;
          job.record.formalization.updatedAt = new Date().toISOString();
          this.save(job.record);
        },
        job.controller.signal,
      );
      if (!this.currentAudit(job)) return;
      if (!result) throw new Error('formalization_audit_no_result');
      if (result.type === 'audit-error') throw new Error(result.reason);
      // Audit failure never invalidates the compiled artifact or an already running proof.
      const evidence = this.evidence(job.record);
      if (evidence.schema !== 'theorem-os.formalization-evidence.v4')
        throw new Error('formalization_audit_binding_mismatch');
      assertFormalizationAuditResult(evidence, result.result);
      if (result.result.model !== job.input.model || result.result.effort !== job.input.effort)
        throw new Error('formalization_audit_binding_mismatch');
      const now = new Date().toISOString();
      this.storage.saveRecord(
        [...recordPath(job.record.owner, job.record.formalization.id), 'audit.json'],
        result.result,
        true,
      );
      Object.assign(job.record.formalization.backgroundReview!, {
        status: result.result.review.verdict,
        result: result.result,
        finishedAt: now,
      });
      job.record.formalization.updatedAt = now;
      this.save(job.record);
    } catch (error) {
      if (this.currentAudit(job)) this.stopAudit(job, 'error', reasonOf(error));
    } finally {
      clearTimeout(timer);
      this.releaseAudit(job);
    }
  }
  private waitingGenerations() {
    const queued = [...this.jobs.values()].filter(job => job.record.formalization.status === 'queued');
    return queued;
  }
  private generationLimit() {
    return this.burst?.limit() ?? workerLimit(this.limits);
  }
  private pump() {
    while (!this.closing && this.running < this.generationLimit()) {
      const job = this.slots.next(this.waitingGenerations(), item => item.record.owner);
      if (!job) break;
      this.slots.start(job.record.owner);
      this.running++;
      job.record.formalization.status = 'running';
      recordProgress(job.record.formalization, { phase: 'preparing' });
      void this.execute(job).finally(() => {
        this.slots.finish(job.record.owner);
        this.running--;
        this.burst?.released();
        queueMicrotask(() => this.pump());
      });
    }
  }
  private async execute(job: Job) {
    let result: Extract<WorkerFormalizationMessage, { type: 'result' }> | undefined;
    let messageError: unknown;
    try {
      this.persist(job, true);
      if (!this.runner.formalize) throw new Error('formalization_runtime_unavailable');
      await this.runner.formalize(
        job.input,
        message => {
          if (messageError || !this.current(job) || !active(job.record.formalization)) return;
          try {
            if (message.type === 'result') {
              result = message;
              return;
            }
            if (message.type === 'compiled') {
              if (job.input.fixedDraft !== undefined) throw new Error('formalization_fixed_draft_mismatch');
              this.publishCompiled(job, message.candidate);
              return;
            }
            if (message.type === 'activity') {
              if (
                message.activity.type === 'step' &&
                message.activity.step.step === 'revision' &&
                message.activity.step.stage === 'round' &&
                message.activity.step.text.startsWith('formalization_semantic_changes_requested:')
              )
                this.updateResearch(job.record, 'rejected');
              // Past the per-record limit only the count grows, as with a run's actions.
              const tally = (job.record.formalization.activity ??= { count: 0 });
              if (tally.count >= webFormalizationActivityLimits.perRecord) tally.dropped = (tally.dropped ?? 0) + 1;
              else {
                tally.count++;
                this.storage.saveRecord(
                  [...recordPath(job.record.owner, job.record.formalization.id), 'activity', `${tally.count}.json`],
                  {
                    ...message.activity,
                    sequence: tally.count,
                    at: new Date().toISOString(),
                  } satisfies WebFormalizationActivity,
                  true,
                );
              }
              this.persist(job);
              return;
            }
            const changed = recordProgress(job.record.formalization, message.progress);
            this.persist(job, changed);
          } catch (error) {
            messageError = error;
            job.controller.abort();
          }
        },
        job.controller.signal,
      );
      if (messageError) throw messageError;
      if (!this.current(job) || !active(job.record.formalization)) return;
      if (!result) throw new Error('formalization_worker_no_result');
      if (result.status === 'audited') {
        const receipt: DraftAudit = {
          evidence: result.evidence,
          result: result.result,
          ...(result.search ? { search: result.search } : {}),
          ...(result.diagnosis ? { diagnosis: result.diagnosis } : {}),
          ...(result.impact ? { impact: result.impact } : {}),
        };
        const item = job.record.formalization;
        const base = job.input.revisionBase;
        verifyDraftAudit(job.record, receipt, true, base?.source);
        if (base && item.fixedDraft && receipt.impact)
          receipt.changes = draftChanges(base.source, item.fixedDraft, base.targets, !!item.revision?.repairSha256);
        this.storage.saveRecord([...recordPath(job.record.owner, item.id), 'draft-audit.json'], receipt, true);
        job.record.draftAuditSha256 = formalizationDigest(receipt);
        this.finish(job, 'audited');
        return;
      }
      if (result.status !== 'approved') {
        this.finish(
          job,
          result.status,
          webFormalizationReason.test(result.reason) ? result.reason : 'formalization_failed',
        );
        return;
      }
      if (job.input.fixedDraft !== undefined) throw new Error('formalization_fixed_draft_mismatch');
      const evidence = verifyWebFormalizationEvidence(result.evidence, job.record.formalization);
      if (
        job.record.formalization.compiled &&
        formalizationCompiledCandidateDigest(formalizationCompiledCandidate(evidence)) !==
          job.record.formalization.compiled.digest
      )
        throw new Error('formalization_candidate_changed_after_compilation');
      formalizationReport(evidence);
      this.storage.saveRecord(
        [...recordPath(job.record.owner, job.record.formalization.id), 'evidence.json'],
        evidence,
        true,
      );
      job.record.evidenceSha256 = formalizationDigest(evidence);
      if (job.record.formalization.workflow === 'solve' && !job.record.formalization.humanReview) {
        Object.assign(job.record.formalization, { confirmation: 'automatic', confirmedAt: new Date().toISOString() });
        if (job.record.formalization.runId && job.record.formalization.compiled) {
          this.updateResearch(job.record, 'automatic', {
            evidenceSha256: job.record.evidenceSha256,
            confirmedAt: job.record.formalization.confirmedAt!,
            sourceSha256: evidence.sourceSha256,
            environment: evidence.request.environment,
          });
        }
        this.finish(job, 'confirmed');
        try {
          job.record.formalization.runId ??= this.startResearch!(
            job.record.owner,
            job.record.formalization,
            evidence,
            job.input,
          );
          delete job.record.formalization.researchError;
        } catch {
          job.record.formalization.researchError = 'formalization_research_queue_failed';
        }
        this.persist(job, true);
      } else this.finish(job, 'review');
      this.queueAudit(job, evidence);
    } catch (error) {
      try {
        this.finish(job, 'error', reasonOf(messageError ?? error));
      } catch {
        /* A failed final save is interrupted on restart; the worker still releases its slot and key. */
      }
    } finally {
      this.release(job);
    }
  }
}
