import { workerLimit, type WorkerCapacity } from './workerCapacity';
import { queueCounts } from './queueCounts';
import { OwnerSlots } from './ownerSlots';
import { ProofWorkload } from './proofWorkload';
import { classifyWebError } from './failure';
import { webProviderExecutionDigest, webHarnessResearchError } from './harness';
import crypto from 'node:crypto';
import type { WebConfig } from './config';
import type { WebRunner } from './runner';
import type { WebPrechecker } from './precheck';
import { webProblemLibrary } from './formalizationSeed';
import { formalizationCompiledCandidateSchema, formalizationEvidenceSchema } from '../../src/math/formalization';
import type {
  StatementSanity,
  WebEvent,
  WebEventDetails,
  WebProvider,
  WebResult,
  WebWorkerProvider,
  WebRun,
  WebRunInput,
  WorkerInput,
  WorkerMessage,
} from './shared';
import { webResearchModeError } from './researchMode';
import { normalizeWebTeamPreferences } from './nativeTeamProfiles';
import { personalExpertCardsDigest } from '../../src/solver/personalExperts';
import { isProgressEvent, parseWebFailure, webAgentActionLimits, webLimits, webRunEventLimit } from './shared';
import { recordWebModuleEvent, sanitizeWebEventDetails } from './moduleTelemetry';
import type { WebCommand, WebCommandResult, WebLeadGuidance, WebLibraryRestart, WebObservation } from './collaboration';
import { canonicalMathJson, mathDigest } from '../../src/math/mathRuntimeIo';
import { currentResearchModulePlan } from '../../src/solver/modules/policy';
import { WebStorage, type WebCreation } from './storage';
import { WebKnowledgeService } from './knowledgeService';
import { freezeModuleConfiguration } from './moduleRegistry';
import { WebStorageError } from './storage';
import { isAcceptedRun, isStatementReviewed, stalledMinutes } from './presentation';
import { projectStoredObservationChecks } from './observationChecks';
import { eligibleForRecap, readRecap, recapRequest } from './recapAnalysis';
import { WebExplainError } from './explain';

type Job = {
  owner: string;
  run: WebRun;
  input: WebRunInput;
  provider: WebWorkerProvider;
  controller: AbortController;
  resume?: WorkerInput['resume'];
  formalization?: WorkerInput['formalization'];
  compiledFormalization?: WorkerInput['compiledFormalization'];
  researchConfiguration?: WorkerInput['researchConfiguration'];
  continuation?: WorkerInput['continuation'];
  requeuedAt?: string;
  warmed?: boolean;
  statementReview?: 'checking' | 'finished';
};
const queuedAt = (job: Job) => job.requeuedAt ?? job.run.createdAt;
const terminal = (run: WebRun) => ['completed', 'cancelled', 'error'].includes(run.status);
const matchingRecovery = (run: WebRun) => {
  const point = run.recoveryPoint,
    attempt = run.solverAttempt;
  if (
    !point ||
    !attempt ||
    attempt.round ||
    attempt.solverRunId !== point.solverRunId ||
    attempt.sequence < point.sequence ||
    (run.observation?.inspection.turns ?? 0) > point.turns
  )
    return;
  return { point, sequence: attempt.sequence };
};
const interruptedProof = (run: WebRun) => {
  if (run.sanity?.search === 'refuted') return false;
  if (run.failure?.reason === 'math_model_turn_unconfirmed') return false;
  if (run.failure?.reason === 'math_model_turn_failed')
    return (
      run.status === 'error' &&
      !!run.recoveryPoint &&
      run.result?.report.turns === run.recoveryPoint.turns &&
      run.observation?.inspection.turns === run.recoveryPoint.turns
    );
  return (
    run.status === 'error' ||
    (run.status === 'completed' &&
      run.result?.status === 'limit_reached' &&
      run.failure?.reason === 'math_host_disconnected')
  );
};
const clean = <T>(value: T, key: string): T =>
  JSON.parse(
    key ? JSON.stringify(value).replaceAll(JSON.stringify(key).slice(1, -1), '[REDACTED]') : JSON.stringify(value),
  );

export class WebJobs {
  private jobs = new Map<string, Job>();
  private creations = new Map<string, WebCreation & { runId: string }>();
  private running = 0;
  // Insertion order belongs to the current attempt, independent of the run archive.
  private readonly waiting = new Set<Job>();
  private readonly slots: OwnerSlots;
  private readonly workload: ProofWorkload;
  private analyzing = 0;
  private readonly reviews = new Map<
    Job,
    { key: string; provider: WebProvider; controller: AbortController; started: boolean }
  >();
  private closing = false;
  private closeError?: unknown;
  private commands = new Map<string, { digest: string; promise: Promise<WebCommandResult> }>();
  private readonly versionId = crypto.randomUUID();
  private revisions = new Map<string, number>();
  private listeners = new Map<string, Set<(version: string) => void>>();
  private pendingNotifications = new Set<string>();
  /** Runs whose action count changed since they were last saved; see actionsChanged. */
  private pendingActions = new Map<string, ReturnType<typeof setTimeout>>();
  readonly storage: WebStorage;
  readonly knowledge: WebKnowledgeService;
  private readonly onAccepted?: (owner: string) => void;
  private readonly onFinished?: (owner: string, run: WebRun) => void;
  private readonly onPlanWaiting?: (owner: string, run: WebRun) => void;
  private readonly onProofAccepted?: (
    owner: string,
    run: WebRun,
    credentials: { apiKey: string; provider: WebProvider },
  ) => void;
  private readonly onStatementReview?: (owner: string, run: WebRun) => void;
  private readonly capacity?: WorkerCapacity;
  private readonly prechecker?: WebPrechecker;
  private warming?: { job: Job; check: ReturnType<WebPrechecker['check']> };
  constructor(
    private readonly runner: WebRunner,
    private readonly config: Pick<
      WebConfig,
      'concurrency' | 'queueLimit' | 'unlimitedJobSlots' | 'fairQueue' | 'proofQueueSpareMinutes'
    >,
    options: {
      storage?: WebStorage;
      knowledge?: WebKnowledgeService;
      capacity?: WorkerCapacity;
      prechecker?: WebPrechecker;
      onAccepted?: (owner: string) => void;
      onFinished?: (owner: string, run: WebRun) => void;
      onPlanWaiting?: (owner: string, run: WebRun) => void;
      onProofAccepted?: WebJobs['onProofAccepted'];
      onStatementReview?: WebJobs['onStatementReview'];
    } = {},
  ) {
    this.slots = new OwnerSlots(
      config.fairQueue && !config.unlimitedJobSlots ? 1 : undefined,
      config.unlimitedJobSlots ? undefined : options.capacity?.owners,
      () => this.pump(),
    );
    this.capacity = options.capacity;
    this.capacity?.onSpareSample(() => {
      if (this.running < this.config.concurrency || !this.waiting.size) return;
      if (this.running < this.proofSchedule().slots) this.pump();
      if (this.waiting.size) void this.warmQueuedStatement();
    });
    this.capacity?.onChange(() => {
      this.pump();
      this.startReviews();
    });
    this.onAccepted = options.onAccepted;
    this.onFinished = options.onFinished;
    this.onPlanWaiting = options.onPlanWaiting;
    this.onProofAccepted = options.onProofAccepted;
    this.onStatementReview = options.onStatementReview;
    this.prechecker = options.prechecker;
    this.storage = options.storage ?? new WebStorage();
    this.knowledge = options.knowledge ?? new WebKnowledgeService(this.storage);
    for (const { owner, run, creation } of this.storage.loadRuns()) {
      if (creation) this.creations.set(JSON.stringify([owner, creation.requestId]), { ...creation, runId: run.id });
      const provider: WebWorkerProvider = { id: run.providerId, name: run.providerId, baseUrl: '' };
      const tail = this.storage.recoverRunTail(owner, run);
      const recoveredObservation = tail.observation && this.applyObservation(run, tail.observation);
      if (tail.actionCount !== undefined) run.actions = { ...run.actions, count: tail.actionCount };
      this.jobs.set(run.id, { owner, run, provider, input: { ...run, apiKey: '' }, controller: new AbortController() });
      // A restarted server no longer holds the one-use credential. Do not replay paid calls.
      if (run.recapAnalysis?.status === 'pending') {
        run.recapAnalysis = { status: 'interrupted' };
        this.persist(run);
      }
      if (run.result && (!terminal(run) || (run.phase === 'interrupted' && run.result.status === 'evaluated_passed'))) {
        if (run.phase === 'interrupted') {
          delete run.error;
          delete run.failure;
          delete run.finishedAt;
        }
        const last = run.events.at(-1);
        this.finishResult(run, run.result, last?.type === 'finished' ? last.at : run.updatedAt);
      } else if (!terminal(run)) {
        this.interrupt(run);
      } else {
        if (run.phase === 'interrupted' && !run.failure) run.failure = { kind: 'interrupted' };
        if (recoveredObservation || tail.actionCount !== undefined) this.persist(run);
      }
    }
    this.workload = new ProofWorkload([...this.jobs.values()].map(job => job.run));
  }

  proofLoad() {
    const spareSlotsInUse = this.config.unlimitedJobSlots ? 0 : Math.max(0, this.running - this.config.concurrency);
    return {
      ...this.workload.status(),
      spareReady: this.capacity?.spareReady ?? false,
      spareInUse: spareSlotsInUse > 0,
      spareSlotsInUse,
    };
  }

  /** Revisit a full queue even if none of its workers has exited. */
  checkWorkload() {
    if (this.closing) return;
    this.workload.report();
    if (this.waiting.size && !this.config.unlimitedJobSlots) this.pump();
  }

  queueState() {
    return { running: this.running, waiting: Array.from(this.waiting, queuedAt) };
  }
  counts() {
    return queueCounts(this.queueState());
  }
  list(owner: string): WebRun[] {
    return [...this.jobs.values()]
      .filter(job => job.owner === owner)
      .map(job => job.run)
      .reverse();
  }
  get(owner: string, id: string): WebRun | undefined {
    const job = this.jobs.get(id);
    return job?.owner === owner ? job.run : undefined;
  }
  version(owner: string): string {
    const identity = `${this.versionId}/${owner}/${this.revisions.get(owner) ?? 0}`;
    return `"${crypto.createHash('sha256').update(identity).digest('hex')}"`;
  }
  subscribe(owner: string, listener: (version: string) => void): () => void {
    let listeners = this.listeners.get(owner);
    if (!listeners) this.listeners.set(owner, (listeners = new Set()));
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size && this.listeners.get(owner) === listeners) this.listeners.delete(owner);
    };
  }
  private creation(input: WebRunInput, provider: WebWorkerProvider, requestId: string): WebCreation {
    const { apiKey: _key, ...visible } = input;
    const providerIdentity = {
      id: provider.id,
      baseUrl: provider.baseUrl,
      ...(provider.harness || provider.execution ? { executionDigest: webProviderExecutionDigest(provider) } : {}),
    };
    return {
      schema: 'theorem-os.web-creation.v1',
      requestId,
      digest: crypto
        .createHash('sha256')
        .update(
          canonicalMathJson({
            input: { ...visible, environment: input.environment ?? 'standard' },
            provider: providerIdentity,
          }),
        )
        .digest('hex'),
    };
  }
  replay(
    owner: string,
    input: WebRunInput,
    provider: WebWorkerProvider,
    requestId?: string,
    legacyEnvironmentOmitted = false,
  ): WebRun | undefined {
    if (!requestId) return;
    if (!/^[A-Za-z0-9_-]{1,128}$/u.test(requestId)) throw new WebStorageError(400, '提交请求标识无效。');
    const stored = this.creations.get(JSON.stringify([owner, requestId]));
    const previous = stored ?? this.storage.deletedCreation(owner, requestId);
    if (!previous) return;
    // New submissions have nothing to compare. Hash the full source only for a saved identity.
    input = normalizeWebTeamPreferences(input);
    const expected = this.creation(input, provider, requestId);
    // Older HTTP clients could omit the environment when its default was standard.
    // Match that frozen identity only on a replay; new submissions keep the current default.
    if (
      previous.digest !== expected.digest &&
      (!legacyEnvironmentOmitted ||
        previous.digest !== this.creation({ ...input, environment: 'standard' }, provider, requestId).digest)
    )
      throw new WebStorageError(409, '同一提交请求不能使用不同的题目或配置。');
    const run = stored && this.get(owner, stored.runId);
    if (!run) throw new WebStorageError(410, '这次提交对应的运行已删除，请发起新研究。');
    return run;
  }
  /** The source goes only to the worker; its exact host-resolved identity stays with the visible run. */
  create(
    owner: string,
    input: WebRunInput,
    provider: WebWorkerProvider,
    continuation?: WorkerInput['continuation'],
    requestId?: string,
    formalization?: { evidence?: unknown; compiled?: unknown; provenance: NonNullable<WebRun['formalization']> },
    researchConfiguration?: WorkerInput['researchConfiguration'],
    creationInput: WebRunInput = input,
    communityLean?: WebRun['communityLean'],
  ): WebRun {
    input = normalizeWebTeamPreferences(input);
    if (input.nativeTeamCapacity !== undefined && input.researchMode === undefined)
      input = { ...input, researchMode: 'skill' };
    const modeError = webResearchModeError(input);
    const harnessError = webHarnessResearchError(provider, input);
    if (harnessError) throw new WebStorageError(400, harnessError);
    if (modeError) throw new WebStorageError(400, modeError);
    const previous = this.replay(owner, creationInput, provider, requestId);
    if (previous) return previous;
    this.assertQueueAvailable(owner);
    if (this.list(owner).length >= webLimits.maxRuns)
      throw new Error(`已达到 ${webLimits.maxRuns} 条运行记录的上限。请先下载需要的档案，删除已结束的记录后重试。`);
    const now = new Date().toISOString();
    const knowledgeDigest =
      input.knowledgeDigest === undefined
        ? continuation
          ? this.get(owner, continuation.runId)?.knowledgeDigest
          : this.knowledge.latestReusableCatalog(owner)?.digest
        : input.knowledgeDigest;
    if (knowledgeDigest && !this.knowledge.getCatalog(owner, knowledgeDigest))
      throw new WebStorageError(404, '所选知识目录不存在或不属于当前会话。');
    const pinnedInput: WebRunInput = {
      ...input,
      environment: input.environment ?? 'standard',
      autoExplain: input.autoExplain ?? true,
      explanationLanguage: input.explanationLanguage ?? 'zh',
    };
    if (researchConfiguration && !input.nativeTeamCapacity) {
      const modulePlan = currentResearchModulePlan(researchConfiguration.modulePlan);
      if (modulePlan !== researchConfiguration.modulePlan) {
        const { digest: _oldDigest, ...configuration } = { ...researchConfiguration, modulePlan };
        researchConfiguration = { ...configuration, digest: mathDigest(canonicalMathJson(configuration)) };
      }
      pinnedInput.modulePlan = structuredClone(modulePlan);
    } else if (pinnedInput.modulePlan) pinnedInput.modulePlan = currentResearchModulePlan(pinnedInput.modulePlan);
    if (input.researchMode === 'skill') pinnedInput.skillLoading ??= 'native';
    if (knowledgeDigest) pinnedInput.knowledgeDigest = knowledgeDigest;
    else delete pinnedInput.knowledgeDigest;
    const {
      apiKey,
      knowledgeDigest: _selectedKnowledgeDigest,
      communityLean: _communityLean,
      ...visible
    } = pinnedInput;
    const environment = input.environment ?? 'standard';
    const fields = {
      ...clean(visible, apiKey),
      ...(knowledgeDigest !== undefined ? { knowledgeDigest } : {}),
      ...(formalization ? { formalization: formalization.provenance } : {}),
      ...(communityLean ? { communityLean } : {}),
      environment,
    };
    const run: WebRun = {
      ...fields,
      id: crypto.randomUUID(),
      title: (formalization?.provenance.original.trim() || fields.task).split('\n')[0].slice(0, 60) || 'Lean 研究',
      status: 'queued',
      phase: 'queued',
      createdAt: now,
      updatedAt: now,
      timings: {},
      events: [],
      modules: {},
    };
    if (input.continueFrom && continuation)
      run.continueFrom = clean(
        {
          ...input.continueFrom,
          ...(continuation.taskVersion ? { taskVersion: continuation.taskVersion } : {}),
          ...(continuation.sourceDigest ? { sourceDigest: continuation.sourceDigest } : {}),
          ...(continuation.environmentDigest ? { environmentDigest: continuation.environmentDigest } : {}),
          file: continuation.file,
        },
        apiKey,
      );
    if (researchConfiguration) run.researchConfiguration = structuredClone(researchConfiguration);
    if (provider.harness || provider.execution) {
      run.harness = 'codex';
      run.harnessConfigurationDigest = webProviderExecutionDigest(provider);
    }
    if (input.researchMode !== 'skill' || input.workers > 1 || input.modulePlan)
      run.moduleConfiguration = freezeModuleConfiguration(run.modulePlan, run.coordination, run.workers);
    const creation = requestId
      ? this.creation(normalizeWebTeamPreferences(creationInput), provider, requestId)
      : undefined;
    this.event(run, 'queued', '任务已进入队列');
    // Persist the identity and initial run atomically before a worker can be queued.
    this.storage.saveRun(owner, run, creation);
    if (creation) this.creations.set(JSON.stringify([owner, requestId]), { ...creation, runId: run.id });
    const job: Job = {
      owner,
      input: pinnedInput,
      provider: structuredClone(provider),
      run,
      controller: new AbortController(),
      ...(researchConfiguration ? { researchConfiguration: structuredClone(researchConfiguration) } : {}),
      ...(formalization ? { formalization: formalization.evidence } : {}),
      ...(formalization?.compiled ? { compiledFormalization: formalization.compiled } : {}),
      ...(continuation ? { continuation } : {}),
    };
    this.jobs.set(run.id, job);
    this.waiting.add(job);
    this.reindex();
    queueMicrotask(() => this.pump());
    return run;
  }
  private assertQueueAvailable(owner: string) {
    if (this.closing) throw new Error('服务正在停止，请稍后重试。');
    if (this.config.unlimitedJobSlots) return;
    const pending = [...this.jobs.values()].filter(job => ['queued', 'running'].includes(job.run.status));
    if (this.config.fairQueue && pending.filter(job => job.owner === owner).length >= 2)
      throw new WebStorageError(429, '每个账号可运行一项证明，另有一项排队。请等待其中一项结束。');
    const active = pending.filter(job => job.run.status === 'running').length;
    const waiting = pending.length - active;
    if (pending.length >= this.config.queueLimit)
      throw new Error(`运行队列已满：${active} 个任务正在运行，${waiting} 个在排队。草稿已保留，请等几分钟后再提交。`);
  }

  private interrupt(run: WebRun) {
    run.status = 'error';
    run.phase = 'interrupted';
    run.finishedAt = new Date().toISOString();
    run.error ??= this.closing
      ? '服务已中断，已保留最后观测与已有证据。'
      : '服务已重启；保留最后观测与已有证据。本次运行未恢复执行。';
    run.failure ??= { kind: 'interrupted' };
    if (!interruptedProof(run) || !matchingRecovery(run)) delete run.recoveryPoint;
    delete run.queue;
    this.event(run, 'interrupted', run.error);
  }

  resume(owner: string, id: string, digest: string, provider: WebWorkerProvider, apiKey: string) {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) throw new WebStorageError(404, '运行不存在或不属于当前会话。');
    const { run } = job;
    if (run.lastResume === digest || (!terminal(run) && job.resume?.point.digest === digest)) return run;
    const resume = matchingRecovery(run);
    if (!apiKey || provider.id !== run.providerId || resume?.point.digest !== digest || !interruptedProof(run))
      throw new WebStorageError(409, '没有匹配的可用恢复点。');
    this.assertQueueAvailable(owner);
    const queued: WebRun = { ...run, status: 'queued', phase: 'queued', events: [...run.events] };
    delete queued.error;
    delete queued.failure;
    delete queued.result;
    delete queued.finishedAt;
    const nextProvider = structuredClone(provider);
    // Persist the queue event before publishing the new attempt to the scheduler.
    this.event(queued, 'queued', '已请求从原任务恢复点续跑');
    Object.assign(job, {
      run: queued,
      input: { ...job.input, apiKey },
      provider: nextProvider,
      researchConfiguration: run.researchConfiguration,
      controller: new AbortController(),
      resume,
    });
    job.requeuedAt = queued.updatedAt;
    this.waiting.add(job);
    this.reindex();
    queueMicrotask(() => this.pump());
    return queued;
  }

  /** Review updates only the Web provenance; the solver's frozen task and Lean receipt never change. */
  reviewFormalization(
    owner: string,
    id: string,
    candidateDigest: string,
    confirmation: NonNullable<WebRun['formalization']>['confirmation'],
    approved?: {
      evidenceSha256: string;
      confirmedAt: string;
      sourceSha256: string;
      environment: WebRun['environment'];
    },
  ) {
    const job = this.jobs.get(id),
      provenance = job?.run.formalization;
    if (!job || job.owner !== owner || !provenance || provenance.candidateDigest !== candidateDigest) return;
    const reviewed = isStatementReviewed(job.run);
    if (confirmation === 'interrupted' && provenance.confirmation !== 'pending') return;
    if (approved && !['automatic', 'manual'].includes(confirmation ?? ''))
      throw new Error('formalization_binding_changed');
    if (
      approved &&
      (crypto.createHash('sha256').update(job.run.source).digest('hex') !== approved.sourceSha256 ||
        job.run.environment !== approved.environment)
    )
      throw new Error('formalization_binding_changed');
    Object.assign(
      provenance,
      { confirmation },
      approved ? { evidenceSha256: approved.evidenceSha256, confirmedAt: approved.confirmedAt } : {},
    );
    try {
      this.onStatementReview?.(owner, job.run);
    } catch {
      /* Explanation failures never change proof acceptance. */
    }
    const message =
      confirmation === 'automatic'
        ? '后台审核通过，已关联同一份固定 Lean 陈述。'
        : confirmation === 'rejected'
          ? '后台审核要求修改陈述，已停止旧候选的证明。'
          : confirmation === 'superseded'
            ? '陈述已更新，旧候选的证明与新版本分开保留。'
            : '原题含义审核已停止；现有代码与 Lean 验收结果保留。';
    this.event(job.run, 'statement_review_updated', message);
    if (!['automatic', 'manual', 'pending'].includes(confirmation ?? '')) this.cancel(owner, id);
    if (approved && !reviewed && isAcceptedRun(job.run)) {
      this.onAccepted?.(owner);
      this.onFinished?.(owner, job.run);
    }
  }
  cancel(owner: string, id: string): WebRun | undefined {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) return undefined;
    if (terminal(job.run) || job.run.result?.status === 'evaluated_passed') return job.run;
    const queued = this.waiting.delete(job);
    try {
      if (this.closing && !job.run.result && !job.run.failure && matchingRecovery(job.run)) {
        this.interrupt(job.run);
        return job.run;
      }
      job.run.status = 'cancelled';
      job.run.phase = 'cancelled';
      job.run.finishedAt = new Date().toISOString();
      delete job.run.queue;
      delete job.run.recoveryPoint;
      this.event(job.run, 'cancelled', '运行已取消');
      if (queued && job.resume) void this.runner.discardRecovery?.(id).catch(() => {});
    } finally {
      job.controller.abort();
      job.input.apiKey = '';
      delete job.continuation;
      delete job.formalization;
      delete job.compiledFormalization;
      if (queued) this.reindex();
    }
    return job.run;
  }
  remove(owner: string, id: string): 'deleted' | 'active' | 'missing' {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) return 'missing';
    if (!terminal(job.run)) return 'active';
    this.storage.deleteRun(owner, id);
    void this.runner.discardRecovery?.(id).catch(() => {});
    this.jobs.delete(id);
    this.stopReview(job);
    this.changed(owner);
    return 'deleted';
  }
  forget(owner: string) {
    let removed = false;
    let failure: unknown;
    for (const [id, job] of this.jobs)
      if (job.owner === owner) {
        // Detach before abort: final worker observations must not write a deleted owner's records.
        this.jobs.delete(id);
        this.waiting.delete(job);
        this.stopReview(job);
        if (!terminal(job.run)) {
          job.run.status = 'cancelled';
          job.run.phase = 'cancelled';
          job.run.finishedAt = new Date().toISOString();
        }
        job.controller.abort();
        job.input.apiKey = '';
        delete job.continuation;
        delete job.formalization;
        delete job.compiledFormalization;
        removed = true;
        try {
          this.storage.deleteRun(owner, id);
          void this.runner.discardRecovery?.(id).catch(() => {});
        } catch (error) {
          failure ??= error;
        }
      }
    if (removed) {
      this.reindex();
      this.changed(owner);
    }
    if (failure) throw failure;
  }
  async close() {
    this.closing = true;
    this.closeError = undefined;
    for (const timer of this.pendingActions.values()) clearTimeout(timer);
    this.pendingActions.clear();
    for (const job of this.reviews.keys()) {
      this.stopReview(job);
      job.run.recapAnalysis = { status: 'interrupted' };
      try {
        this.persist(job.run);
      } catch (error) {
        this.closeError ??= error;
      }
    }
    for (const job of this.jobs.values()) {
      try {
        this.cancel(job.owner, job.run.id);
      } catch (error) {
        this.closeError ??= error;
      }
    }
    while (this.running || this.analyzing) await new Promise(resolve => setTimeout(resolve, 25));
    this.jobs.clear();
    this.listeners.clear();
    if (this.closeError) throw this.closeError;
  }
  private persist(run: WebRun) {
    const job = this.jobs.get(run.id);
    const pending = this.pendingActions.get(run.id);
    if (pending) {
      clearTimeout(pending);
      this.pendingActions.delete(run.id);
    }
    if (job) {
      this.storage.saveRun(job.owner, run);
      this.changed(job.owner);
    }
  }
  /**
   * An Agent acts several times a second, and each save tells every open page to reload its run list; the action
   * itself is already stored, so the run with its new count is saved at most every two seconds, or with its next event.
   */
  private actionsChanged(run: WebRun) {
    if (this.pendingActions.has(run.id)) return;
    const timer = setTimeout(() => {
      this.pendingActions.delete(run.id);
      const job = this.jobs.get(run.id);
      if (job?.run !== run) return;
      try {
        this.persist(run);
      } catch {
        run.error = '运行状态未能保存；服务恢复后请重新查看。';
        this.changed(job.owner);
      }
    }, 2_000);
    timer.unref?.();
    this.pendingActions.set(run.id, timer);
  }
  private changed(owner: string) {
    this.revisions.set(owner, (this.revisions.get(owner) ?? 0) + 1);
    if (!this.listeners.has(owner) || this.pendingNotifications.has(owner)) return;
    this.pendingNotifications.add(owner);
    queueMicrotask(() => {
      this.pendingNotifications.delete(owner);
      const version = this.version(owner);
      for (const listener of this.listeners.get(owner) ?? []) listener(version);
    });
  }
  private libraryRestart(job: Job, message: WebLibraryRestart) {
    const current =
      job.run.solverAttempt ??
      (job.run.observation && {
        solverRunId: job.run.observation.solverRunId,
        round: 0,
        sequence: job.run.observation.sequence,
      });
    if (
      !current ||
      current.solverRunId !== message.previousSolverRunId ||
      message.solverRunId === message.previousSolverRunId ||
      !Number.isSafeInteger(message.round) ||
      message.round <= current.round
    )
      return;
    job.run.solverAttempt = { solverRunId: message.solverRunId, round: message.round, sequence: current.sequence };
    delete job.run.observation;
    this.persist(job.run);
  }
  private observe(job: Job, observation: WebObservation) {
    if (this.applyObservation(job.run, observation)) this.persist(job.run);
  }
  private applyObservation(run: WebRun, observation: WebObservation) {
    const current =
      run.solverAttempt ??
      (run.observation && {
        solverRunId: run.observation.solverRunId,
        round: 0,
        sequence: run.observation.sequence,
      });
    if (
      observation.webRunId !== run.id ||
      observation.snapshot.runId !== observation.solverRunId ||
      (current && (current.solverRunId !== observation.solverRunId || current.sequence >= observation.sequence))
    )
      return;
    const configuration = observation.inspection.configuration;
    const actualHarness = configuration?.agentHarness,
      expectedHarness = run.harness ?? 'codex';
    if (
      (actualHarness && actualHarness.id !== expectedHarness) ||
      (expectedHarness !== 'codex' && !actualHarness) ||
      (run.agentHarness && canonicalMathJson(run.agentHarness) !== canonicalMathJson(actualHarness))
    )
      return;
    if ((configuration?.researchMode ?? 'legacy') !== (run.researchMode ?? 'legacy')) return;
    if (
      (configuration?.researchDelegation?.mode === 'team' ? configuration.researchDelegation.maxAgents : undefined) !==
      run.nativeTeamCapacity
    )
      return;
    if (
      canonicalMathJson(configuration?.researchDelegation?.preferredProfiles ?? []) !==
      canonicalMathJson(run.nativeTeamPreferredProfiles ?? [])
    )
      return;
    const cards = run.researchConfiguration?.personalExperts;
    if (
      configuration?.researchDelegation?.personalExperts?.digest !==
      (cards?.length ? personalExpertCardsDigest(cards) : undefined)
    )
      return;
    if (run.researchMode === 'skill') {
      const skill = configuration?.researchSkill,
        frozen = run.researchSkill;
      if (
        !skill ||
        skill.loading !== (run.skillLoading ?? 'native') ||
        (frozen && (skill.name !== frozen.name || skill.digest !== frozen.digest || skill.loading !== frozen.loading))
      )
        return;
      run.researchSkill = { ...skill };
    }
    if (actualHarness) run.agentHarness = { ...actualHarness };
    const approval = observation.inspection.planApproval;
    if (
      run.nativeTeamCapacity &&
      run.planApproval &&
      !run.initialPlanApproval &&
      (current?.round ?? 0) === 0 &&
      approval?.status === 'approved' &&
      approval.approvedId &&
      approval.approvedVersion &&
      approval.approvedAt !== undefined
    )
      run.initialPlanApproval = { solverRunId: observation.solverRunId, receipt: approval };
    run.solverAttempt = {
      solverRunId: observation.solverRunId,
      round: current?.round ?? 0,
      sequence: observation.sequence,
    };
    run.observation = projectStoredObservationChecks(observation);
    run.updatedAt = observation.observedAt;
    return true;
  }
  guidance(owner: string, runId: string, id: string) {
    const run = this.get(owner, runId);
    return (
      run?.observation?.guidance.find(item => item.id === id) ?? this.storage.getCommand(owner, runId, id)?.guidance
    );
  }
  /** Resolve a saved command against observed host receipts without sending or changing anything. */
  commandReceipt(owner: string, runId: string, id: string): WebCommandResult | undefined {
    const run = this.get(owner, runId);
    if (!run) return;
    const stored = this.storage.getCommand(owner, runId, id);
    if (!stored) return;
    const saved = run.observation ? { ...stored, observation: run.observation } : stored;
    const guidance = run.observation?.guidance.find(item => item.id === id);
    if (guidance) return { ...saved, status: guidance.status, reason: guidance.reason, guidance };
    const edit = run.observation?.inspection.edits.find(item => item.id === id);
    if (edit)
      return {
        ...saved,
        status: edit.status,
        reason: edit.reason,
        baseVersion: edit.baseVersion ?? saved.baseVersion,
        planVersion: edit.planVersion,
        affectedTaskIds: edit.affectedTasks ?? saved.affectedTaskIds,
        edit,
      };
    // An approval is settled once the running solver records it as the approval, or rejects it.
    const approval = run.observation?.inspection.planApproval;
    const approved = [run.initialPlanApproval?.receipt, approval].find(item => item?.approvedId === id);
    if (approved) return { ...saved, status: 'approved', reason: undefined, planVersion: approved.approvedVersion };
    const rejected = approval?.rejections.find(item => item.id === id);
    if (rejected)
      return {
        ...saved,
        status: 'rejected',
        reason: rejected.reason,
        planVersion: rejected.planVersion ?? saved.planVersion,
      };
    return saved;
  }
  async command(
    owner: string,
    runId: string,
    command: Extract<WebCommand, { type: 'plan-approval' }> | { type: 'lead-guidance'; guidance: WebLeadGuidance },
  ): Promise<WebCommandResult> {
    const job = this.jobs.get(runId);
    if (!job || job.owner !== owner) throw new Error('运行不存在或不属于当前会话。');
    if (
      command.type !== 'lead-guidance' &&
      (command.type !== 'plan-approval' || !job.run.nativeTeamCapacity || !job.run.planApproval)
    )
      throw new WebStorageError(409, '此研究安排不支持计划审批。');
    const { id } = command.type === 'lead-guidance' ? command.guidance : command.approval;
    const key = `${runId}/${id}`;
    const digest = crypto.createHash('sha256').update(canonicalMathJson(command)).digest('hex');
    const previous = this.commandReceipt(owner, runId, id);
    if (previous) {
      if (previous.commandDigest !== digest) throw new Error('命令 ID 已用于另一份内容，请使用新的 ID。');
      return previous;
    }
    if (terminal(job.run) || job.run.status !== 'running') throw new Error('仅可向正在执行的运行发送命令。');
    let outbound: WebCommand;
    if (command.type === 'lead-guidance') {
      const observation = job.run.observation;
      if (job.run.researchMode !== 'skill' || !observation || observation.solverRunId !== command.guidance.solverRunId)
        throw new Error('当前求解轮次不可用或已变化，请刷新后再试。');
      outbound = {
        type: 'lead-guidance',
        guidance: {
          ...command.guidance,
          observationRef: { sequence: observation.sequence, stateDigest: observation.snapshot.stateDigest },
        },
      };
    } else outbound = command;
    if (!this.runner.command) throw new Error('当前运行器未提供人工介入通道。');
    const pending = this.commands.get(key);
    if (pending) {
      if (pending.digest !== digest) throw new Error('命令 ID 已用于另一份内容，请使用新的 ID。');
      return pending.promise;
    }
    // The worker clears its input credential on exit, while an already sent command may still be returning.
    const apiKey = job.input.apiKey;
    const run = async (): Promise<WebCommandResult> => {
      try {
        const receipt = clean(await this.runner.command!(runId, outbound), apiKey);
        if (this.jobs.get(runId) !== job) throw new WebStorageError(404, '运行不存在或不属于当前会话。');
        if (receipt.id !== id) throw new Error('命令回执身份不匹配。');
        if (receipt.observation) this.observe(job, receipt.observation);
        if (job.run.observation) receipt.observation = job.run.observation;
        this.storage.saveCommand(owner, runId, id, { ...receipt, commandDigest: digest });
        if (command.type === 'plan-approval' && receipt.status === 'queued') {
          try {
            this.event(
              job.run,
              'plan_approval_queued',
              '计划批准已提交；运行确认后 Agent 才开始工作，未生效会另行记录。',
            );
          } catch {
            job.run.error = '运行状态未能保存；服务恢复后请重新查看。';
            this.changed(owner);
          }
        }
        return this.commandReceipt(owner, runId, id) ?? receipt;
      } catch (error) {
        // Deleted runs/accounts must stay deleted even when a transport fails after removal.
        if (this.jobs.get(runId) !== job) throw new WebStorageError(404, '运行不存在或不属于当前会话。');
        const reason = clean(error instanceof Error ? error.message : '命令回执暂不可用。', apiKey);
        const receipt = {
          id,
          status: 'unknown',
          reason,
          commandDigest: digest,
          ...(job.run.observation ? { observation: job.run.observation } : {}),
        };
        this.storage.saveCommand(owner, runId, id, receipt);
        return this.commandReceipt(owner, runId, id) ?? receipt;
      } finally {
        this.commands.delete(key);
      }
    };
    const promise = run();
    this.commands.set(key, { digest, promise });
    return promise;
  }
  async archive(owner: string, id: string) {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) throw new Error('运行不存在或不属于当前会话。');
    if (!terminal(job.run) && this.runner.command) {
      const apiKey = job.input.apiKey;
      const capture = clean(await this.runner.command(id, { type: 'capture' }), apiKey);
      if (this.jobs.get(id) !== job) throw new WebStorageError(404, '运行不存在或不属于当前会话。');
      if (capture.libraryRestart) this.libraryRestart(job, capture.libraryRestart);
      if (capture.observation) this.observe(job, capture.observation);
      if (capture.catalog) job.run.knowledgeCatalogDigest = this.knowledge.importCatalog(owner, capture.catalog).digest;
    }
    const archive = this.storage.archiveRun(owner, job.run, job.run.knowledgeCatalogDigest);
    job.run.archives ??= [];
    if (!job.run.archives.some(item => item.id === archive.id)) job.run.archives.push(archive);
    this.persist(job.run);
    return archive;
  }
  private event(run: WebRun, type: string, message: string, rawDetails?: WebEventDetails) {
    const sequence = (run.events.at(-1)?.sequence ?? 0) + 1;
    run.updatedAt = new Date().toISOString();
    const timing =
      type === 'preparing'
        ? 'preparing'
        : type === 'solve_started'
          ? 'solving'
          : type === 'evaluation_started'
            ? 'evaluating'
            : undefined;
    // Keep phase boundaries even after the bounded activity log has rotated.
    if (timing) (run.timings ??= {})[timing] ??= run.updatedAt;
    const details = sanitizeWebEventDetails(rawDetails);
    if (isProgressEvent(type, details)) run.progressAt = run.updatedAt;
    const event: WebEvent = {
      sequence,
      at: run.updatedAt,
      type,
      message: message.slice(0, 2_000),
      ...(details ? { details } : {}),
    };
    recordWebModuleEvent(run, event);
    run.events.push(event);
    if (run.events.length > webRunEventLimit) run.events.shift();
    this.persist(run);
  }
  private ownerReady(owner: string) {
    return this.slots.available(owner) && (this.capacity?.owners?.available(owner) ?? true);
  }

  private peakAt(slots: number, waitMinutes: number) {
    const required = Math.max(2, slots);
    if (waitMinutes <= 1 || this.waiting.size < required) return Infinity;
    const seen = new Set<string>();
    let readyAt = 0,
      eligible = 0;
    for (const job of this.waiting) {
      if (seen.has(job.owner)) continue;
      seen.add(job.owner);
      if (!this.ownerReady(job.owner) || !this.workload.typicallyLong(job.run, waitMinutes)) continue;
      readyAt = Math.max(readyAt, Date.parse(queuedAt(job)) + 60_000);
      if (++eligible === required) return readyAt;
    }
    return Infinity;
  }

  private proofSchedule() {
    const slots = workerLimit(this.config, this.capacity);
    const regular = { slots, queuedBy: Infinity, peakAt: Infinity };
    const spares = this.capacity?.proofSpareLimit;
    if (!spares || !this.config.fairQueue || this.config.unlimitedJobSlots || this.running < slots || slots >= 8)
      return regular;
    const { slow, silent, awaitingApproval, pausedForApproval } = this.workload.status();
    const waitMinutes = slow || silent || awaitingApproval ? 1 : this.config.proofQueueSpareMinutes;
    if (!waitMinutes) return regular;
    const now = Date.now();
    const peakAt = this.peakAt(slots, waitMinutes);
    const queuedBy = now - (peakAt <= now ? 1 : waitMinutes) * 60_000;
    // Only a confirmed pair of approval pauses can open a second slot.
    const extra = pausedForApproval >= 2 ? spares : 1;
    for (const job of this.waiting) {
      if (this.slots.available(job.owner) && Date.parse(queuedAt(job)) <= queuedBy)
        return { slots: Math.min(8, slots + extra), queuedBy, peakAt };
    }
    return { slots, queuedBy, peakAt };
  }

  private pump() {
    if (this.closing) return;
    while (!this.closing && this.waiting.size) {
      const { slots, queuedBy } = this.proofSchedule();
      if (this.running >= slots) break;
      const spare = Number.isFinite(queuedBy);
      const job = this.slots.next(
        [...this.waiting],
        job => job.owner,
        spare ? item => Date.parse(queuedAt(item)) <= queuedBy : undefined,
      );
      if (job && spare) console.info('[web_proof_spare] started');
      if (!job) break;
      this.startWorker(job);
    }
    this.reindex();
  }
  private startWorker(job: Job) {
    this.waiting.delete(job);
    this.slots.start(job.owner);
    const run = job.run;
    this.workload.start(run);
    this.running++;
    job.run.status = 'running';
    job.run.phase = 'preparing';
    delete job.run.queue;
    void this.execute(job).finally(() => {
      this.workload.finish(run);
      this.slots.finish(job.owner);
      this.running--;
      queueMicrotask(() => this.pump());
      this.startReviews();
    });
  }

  retryRecap(owner: string, id: string, provider: WebProvider, key: string, updatedAt: string) {
    const job = this.jobs.get(id);
    if (!job || job.owner !== owner) throw new WebStorageError(404, '运行不存在或不属于当前会话。');
    const run = job.run;
    if (!this.runner.analyzeFailure || this.closing) throw new WebStorageError(503, '复盘服务暂不可用。');
    if (!eligibleForRecap(run) || provider.id !== run.providerId || !key)
      throw new WebStorageError(409, '本次运行无法生成复盘。');
    if (this.reviews.has(job) || run.recapAnalysis?.status === 'pending') return;
    if (updatedAt !== run.updatedAt) throw new WebStorageError(409, '运行记录已更新，请刷新后再试。');
    if (this.reviews.size >= this.config.queueLimit + this.config.concurrency)
      throw new WebStorageError(429, '复盘队列已满，请稍后再试。');
    const prior = run.recapAnalysis;
    run.recapAnalysis = { status: 'pending' };
    run.updatedAt = new Date(Math.max(Date.now(), Date.parse(updatedAt) + 1)).toISOString();
    try {
      this.persist(run);
    } catch (error) {
      run.updatedAt = updatedAt;
      run.recapAnalysis = prior;
      throw error;
    }
    this.reviews.set(job, { key, provider, controller: new AbortController(), started: false });
    this.startReviews();
  }

  private stopReview(job: Job) {
    const review = this.reviews.get(job);
    if (!review) return;
    this.reviews.delete(job);
    review.controller.abort();
  }

  private startReviews() {
    if (this.closing) return;
    for (const [job, review] of this.reviews) {
      if (this.analyzing >= (this.capacity?.limit(this.config.concurrency) ?? this.config.concurrency)) break;
      if (review.started) continue;
      review.started = true;
      this.analyzing++;
      void this.analyze(job, review.key, review.provider, review.controller.signal).finally(() => {
        this.reviews.delete(job);
        this.analyzing--;
        this.startReviews();
      });
    }
  }

  private async analyze(job: Job, key: string, provider: WebProvider, signal: AbortSignal) {
    const { run, owner } = job;
    const result = run.result!;
    let httpStatus: number | undefined;
    let usage: NonNullable<WebRun['recapAnalysis']>['usage'];
    const previous = result.report;
    try {
      const actions = this.storage.listActionsAfter(owner, run.id, Math.max(0, (run.actions?.count ?? 0) - 80), 80);
      const response = await this.runner.analyzeFailure!(
        {
          ...recapRequest(run, actions),
          model: run.model,
          apiKey: key,
          baseUrl: provider.baseUrl,
          timeoutMs: 120_000,
          maxOutputTokens: 3000,
          maxAnswer: 4800,
          effort: null,
          onStatus: status => {
            httpStatus = status;
          },
        },
        signal,
      );
      if (signal.aborted || this.jobs.get(run.id) !== job || run.result !== result) return;
      usage = response.usage;
      const recap = readRecap(response.answer, response.truncated);
      if (!recap) throw new WebExplainError(502, 'invalid_recap', response.truncated ? 'truncated' : 'format');
      if (response.answer.includes(key) || Object.values(recap.notes).some(text => text.includes(key)))
        throw new WebExplainError(502, 'invalid_recap', 'unsafe');
      if (recap.partial && previous.researchRecap)
        throw new WebExplainError(502, 'incomplete_recap', response.truncated ? 'truncated' : 'format');
      result.report = { ...previous, researchRecap: recap.notes };
      run.recapAnalysis = {
        status: 'completed',
        usage,
        httpStatus,
        partial: recap.partial,
        ...(response.truncated ? { reason: 'truncated' as const } : {}),
      };
    } catch (error) {
      if (signal.aborted || this.jobs.get(run.id) !== job || run.result !== result) return;
      run.recapAnalysis = {
        status: 'failed',
        reason: error instanceof WebExplainError ? error.reason : 'unknown',
        httpStatus,
        usage,
      };
    }
    run.updatedAt = new Date(Math.max(Date.now(), Date.parse(run.updatedAt) + 1)).toISOString();
    try {
      this.persist(run);
    } catch {
      result.report = previous;
      run.recapAnalysis = { status: 'failed', reason: 'storage', httpStatus, usage };
      this.changed(owner);
    }
  }
  /** Queue positions follow the dispatch order. Shared owner limits are checked without reserving a slot. */
  private reindex() {
    if (this.config.unlimitedJobSlots || !this.waiting.size) return;
    const { slots, queuedBy, peakAt } = this.proofSchedule();
    const now = Date.now();
    const ordered = this.slots.order([...this.waiting], job => job.owner);
    const blocked = new Set<Job>();
    const owners = new Set<string>();
    const eligible: { run: WebRun; spareAfter: number }[] = [];
    for (const job of ordered) {
      if (!this.ownerReady(job.owner) || (this.config.fairQueue && owners.has(job.owner))) {
        blocked.add(job);
        continue;
      }
      owners.add(job.owner);
      const submitted = Date.parse(queuedAt(job));
      // A future peak can shorten the estimate, but cannot dispatch before the full wave has aged.
      const spareAfter = Number.isFinite(queuedBy)
        ? Math.min(submitted - queuedBy, Math.max(peakAt, submitted + 60_000) - now)
        : Infinity;
      eligible.push({ run: job.run, spareAfter });
    }
    const waits = this.workload.queueWaits(eligible, workerLimit(this.config, this.capacity));
    ordered.forEach((job, index) => {
      const waitMinutes = waits.get(job.run);
      const queue = {
        position: index + 1,
        ahead: index,
        running: this.running,
        slots,
        ...(blocked.has(job) ? { waitingForOwner: true } : {}),
        ...(waitMinutes ? { waitMinutes } : {}),
      };
      if (JSON.stringify(job.run.queue) === JSON.stringify(queue)) return;
      job.run.queue = queue;
      this.changed(job.owner);
    });
  }
  private finishResult(run: WebRun, result: WebResult, finishedAt: string, beforeFinished?: () => void) {
    run.status = result.status === 'runtime_error' ? 'error' : 'completed';
    run.phase = result.status;
    run.finishedAt ??= finishedAt;
    delete run.queue;
    beforeFinished?.();
    if (run.events.at(-1)?.type === 'finished') {
      this.persist(run);
      return;
    }
    const acceptance = !run.formalization
      ? '完整原题通过独立 Lean 验收'
      : !isStatementReviewed(run)
        ? '候选 Lean 陈述通过独立验收；原题含义尚未审核通过。'
        : run.formalization.confirmation === 'manual'
          ? 'Lean 陈述通过独立 Lean 验收；原题含义已由你确认。Lean 验收不能替代自然语言原意核对。'
          : run.formalization.confirmation === 'automatic'
            ? 'Lean 陈述通过独立 Lean 验收；原题含义仅经模型审核，未经人工确认。Lean 验收不能替代自然语言原意核对。'
            : 'Lean 陈述通过独立 Lean 验收；原题含义未记录确认方式，请核对 Lean 陈述。Lean 验收不能替代自然语言原意核对。';
    this.event(run, 'finished', result.status === 'evaluated_passed' ? acceptance : '运行结束，请查看验收状态');
  }
  /** One wider search per frozen problem, only while the solver is actually stalled. */
  async reviewStalled(now = Date.now()) {
    if (this.closing || !this.prechecker) return;
    const checks: Promise<void>[] = [];
    for (const job of this.jobs.values()) {
      if (job.resume || job.statementReview || job.run.result || stalledMinutes(job.run, now) === undefined) continue;
      checks.push(this.reviewStatement(job, 'stalled', now));
    }
    await Promise.all(checks);
  }

  /** Only the next wave can use an idle burst slot. Warming never reserves a solver or updates the run. */
  private async warmQueuedStatement() {
    if (
      this.closing ||
      this.warming ||
      !this.config.fairQueue ||
      this.config.unlimitedJobSlots ||
      !this.prechecker?.canWarmStatement
    )
      return;
    const job = this.slots
      .order([...this.waiting], item => item.owner)
      .slice(0, this.config.concurrency)
      .find(
        item => !item.resume && !item.warmed && item.run.environment === 'mathlib' && this.slots.available(item.owner),
      );
    if (!job) return;
    job.warmed = true;
    try {
      const check = this.checkStatement(job, 'initial');
      this.warming = { job, check };
      await check;
    } catch {
      // Failed checks leave no cache entry. Dispatch can retry, but later samples must not loop on this input.
    } finally {
      this.warming = undefined;
    }
  }

  private checkStatement(job: Job, phase: StatementSanity['phase']) {
    const { input, run, controller } = job;
    const evidence = job.compiledFormalization
      ? formalizationCompiledCandidateSchema.parse(job.compiledFormalization)
      : job.formalization
        ? formalizationEvidenceSchema.parse(job.formalization)
        : undefined;
    return this.prechecker!.check(
      job.owner,
      {
        environment: run.environment,
        source: input.source,
        libraryPack: webProblemLibrary(input, job.researchConfiguration?.libraryPack, evidence),
        checkScope: 'run:' + run.id,
        review: phase,
      },
      controller.signal,
    );
  }

  private async reviewStatement(job: Job, phase: StatementSanity['phase'], now = Date.now()) {
    const { input, run, controller } = job;
    if (!this.prechecker || run.source !== input.source || controller.signal.aborted) return;
    const progressAt = run.progressAt;
    job.statementReview = 'checking';
    let sanity: StatementSanity | undefined;
    try {
      // Share a live request without charging the owner twice. Completed checks use the normal exact-input cache.
      const pending = phase === 'initial' && this.warming?.job === job ? this.warming.check : undefined;
      const result = await (pending ?? this.checkStatement(job, phase));
      if (result.status === 'busy') return;
      sanity = result.sanity;
    } catch {
      // Leave the solver running if the statement could not be checked.
    } finally {
      delete job.statementReview;
    }
    if (
      this.closing ||
      controller.signal.aborted ||
      this.jobs.get(run.id) !== job ||
      job.run !== run ||
      run.status !== 'running' ||
      run.result ||
      (phase === 'stalled' && (run.progressAt !== progressAt || stalledMinutes(run, now) === undefined))
    )
      return;
    // Even a timed-out compile counts as an attempt. Do not rerun it on every maintenance tick.
    if (phase === 'stalled') job.statementReview = 'finished';
    if (!sanity) return;
    run.sanity = clean(sanity, input.apiKey);
    if (sanity.search === 'refuted') {
      run.status = 'error';
      run.phase = 'statement_refuted';
      run.failure = { kind: 'source', reason: 'lean_task_statement_refuted' };
      run.error = 'Lean 已验证原题的反例，请修改陈述后重新提交。';
      run.finishedAt = new Date().toISOString();
      controller.abort();
      this.event(run, 'statement_refuted', run.error);
    } else if (phase === 'stalled') {
      this.event(
        run,
        'statement_reviewed',
        sanity.search === 'unavailable' ? '反例复查暂不可用，继续求证。' : '扩大搜索后仍未找到反例，继续求证。',
      );
    } else {
      this.persist(run);
    }
  }

  private async execute(job: Job) {
    const key = job.input.apiKey;
    let messageError: unknown;
    const handle = (raw: WorkerMessage) => {
      if (
        messageError ||
        this.jobs.get(job.run.id) !== job ||
        (terminal(job.run) &&
          raw.type !== 'observation' &&
          raw.type !== 'catalog' &&
          !(job.run.status === 'cancelled' && raw.type === 'library_restart'))
      )
        return;
      try {
        const message = clean(raw, key);
        this.workload.message(job.run, message);
        if (message.type === 'recovery') {
          const attempt = job.run.solverAttempt;
          if (
            attempt &&
            !attempt.round &&
            attempt.solverRunId === message.point.solverRunId &&
            attempt.sequence >= message.point.sequence &&
            job.run.observation?.inspection.turns === message.point.turns &&
            message.point.turns > (job.run.recoveryPoint?.turns ?? job.resume?.point.turns ?? 0)
          ) {
            job.run.recoveryPoint = message.point;
            this.persist(job.run);
          }
        } else if (message.type === 'progress') {
          if (message.event === 'library_continuation_started') delete job.run.artifact;
          job.run.phase = message.event;
          this.event(job.run, message.event, message.message, message.details);
          // The solver asks once per run, when its first plan is accepted; the owner may be away from the page.
          if (message.event === 'plan_approval_requested')
            try {
              this.onPlanWaiting?.(job.owner, job.run);
            } catch {
              /* Telling the owner never changes the run. */
            }
        } else if (message.type === 'action') {
          const tally = (job.run.actions ??= { count: 0 });
          if (tally.count >= webAgentActionLimits.perRun) {
            tally.dropped = (tally.dropped ?? 0) + 1;
            if (job.run.researchMode === 'skill') {
              try {
                this.storage.saveResearchTail(job.owner, job.run.id, {
                  ...message.action,
                  sequence: tally.count + tally.dropped,
                  at: new Date().toISOString(),
                });
              } catch {
                tally.partial = true;
              }
            }
          } else {
            const sequence = tally.count + 1;
            this.storage.saveAction(job.owner, job.run.id, {
              ...message.action,
              sequence,
              at: new Date().toISOString(),
            });
            tally.count = sequence;
          }
          this.actionsChanged(job.run);
        } else if (message.type === 'artifact') {
          if (job.run.result) return;
          job.run.artifact = message.artifact;
          job.run.updatedAt = new Date().toISOString();
          this.persist(job.run);
        } else if (message.type === 'library_restart') {
          this.libraryRestart(job, message);
        } else if (message.type === 'observation') {
          this.observe(job, message.observation);
        } else if (message.type === 'catalog') {
          try {
            job.run.knowledgeCatalogDigest = this.knowledge.importCatalog(job.owner, message.catalog).digest;
            this.persist(job.run);
          } catch {
            this.event(job.run, 'archive_failed', '本次知识材料未能保存；已有证明验收状态不变。');
          }
        } else if (message.type === 'result') {
          job.run.result = message.result;
          const failure = parseWebFailure(message.result.report.failure);
          if (failure) job.run.failure = failure;
          job.run.phase = message.result.status;
          job.run.updatedAt = new Date().toISOString();
          this.persist(job.run);
        } else if (message.type === 'error') {
          job.run.error = '运行未能完成，请检查运行环境和存储服务。';
          job.run.failure = message.failure ?? { kind: 'environment' };
          job.run.updatedAt = new Date().toISOString();
          this.persist(job.run);
        }
      } catch (error) {
        messageError = error;
        job.controller.abort();
      }
    };
    try {
      this.event(job.run, 'preparing', '正在准备独立运行环境');
      if (this.prechecker && !job.resume) {
        await this.reviewStatement(job, 'initial');
        if (this.closing || job.controller.signal.aborted || terminal(job.run)) return;
      }
      // Project provenance remains on the visible run; preserve the input object whose key is cleared on cancellation and completion.
      delete job.input.budgetOrigin;
      delete job.input.libraryProposalOrigin;
      const request: WorkerInput = {
        id: job.run.id,
        input: job.input,
        provider: job.provider,
        ...(job.resume ? { resume: job.resume } : {}),
        ...(job.researchConfiguration ? { researchConfiguration: job.researchConfiguration } : {}),
        ...(job.formalization ? { formalization: job.formalization } : {}),
        ...(job.compiledFormalization ? { compiledFormalization: job.compiledFormalization } : {}),
        ...(job.input.knowledgeDigest
          ? { knowledgeCatalog: this.knowledge.getCatalog(job.owner, job.input.knowledgeDigest) }
          : {}),
        ...(job.continuation ? { continuation: job.continuation } : {}),
      };
      const { run, resume, controller } = job;
      // Keep the checkpoint through queueing and container creation. Record dispatch before any paid work can start.
      const beforeStart =
        resume &&
        (() => {
          controller.signal.throwIfAborted();
          if (run.recoveryPoint?.digest !== resume.point.digest) throw new Error('math_recovery_unavailable');
          const started = { ...run, lastResume: resume.point.digest };
          delete started.recoveryPoint;
          this.persist(started);
          run.lastResume = started.lastResume;
          delete run.recoveryPoint;
        });
      if (this.runner.supportsBeforeStart) await this.runner.run(request, handle, controller.signal, beforeStart);
      else {
        beforeStart?.();
        await this.runner.run(request, handle, controller.signal);
      }
      if (messageError) throw messageError;
      if (!terminal(job.run)) {
        if (!job.run.result) throw new Error(job.run.error || '没有收到运行结果。');
        const accepted = job.run.result.status === 'evaluated_passed';
        this.finishResult(
          job.run,
          job.run.result,
          new Date().toISOString(),
          accepted
            ? () => {
                // The explanation queue receives credentials before the solver releases them.
                try {
                  this.onProofAccepted?.(job.owner, job.run, { apiKey: job.input.apiKey, provider: job.provider });
                } catch {
                  this.event(job.run, 'explanation_queue_failed', '证明已验收，自动讲解未能保存；请稍后重试。');
                }
              }
            : undefined,
        );
        if (accepted && isStatementReviewed(job.run)) this.onAccepted?.(job.owner);
      }
    } catch (error) {
      if (!terminal(job.run)) {
        job.run.status = 'error';
        job.run.phase = 'error';
        const failure = messageError ?? error;
        job.run.error ??= '运行未能完成，请检查运行环境和存储服务。';
        job.run.failure ??= classifyWebError(failure);
        try {
          this.event(job.run, 'error', job.run.error);
        } catch {
          /* The final save retries below, after credentials are released. */
        }
      }
    } finally {
      if (
        !this.closing &&
        this.runner.analyzeFailure &&
        key &&
        this.jobs.get(job.run.id) === job &&
        job.run.autoRecap === true &&
        !job.run.recapAnalysis &&
        eligibleForRecap(job.run)
      ) {
        if (this.reviews.size < this.config.queueLimit + this.config.concurrency) {
          job.run.recapAnalysis = { status: 'pending' };
          this.reviews.set(job, { key, provider: job.provider, controller: new AbortController(), started: false });
        } else job.run.recapAnalysis = { status: 'failed', reason: 'queue' };
      }
      job.input.apiKey = '';
      delete job.continuation;
      delete job.formalization;
      delete job.compiledFormalization;
      job.run.finishedAt ??= new Date().toISOString();
      if (terminal(job.run) && !interruptedProof(job.run)) {
        delete job.run.recoveryPoint;
        if (!['math_model_turn_failed', 'math_model_turn_unconfirmed'].includes(job.run.failure?.reason ?? ''))
          void this.runner.discardRecovery?.(job.run.id).catch(() => {});
      }
      try {
        this.persist(job.run);
      } catch (error) {
        if (this.closing) this.closeError ??= error;
        else {
          job.run.error = '运行状态未能保存；服务恢复后请重新查看。';
          job.run.failure ??= { kind: 'environment' };
        }
      }
      try {
        this.onFinished?.(job.owner, job.run);
      } catch {
        /* Telling the owner never changes the run. */
      }
    }
  }
}
