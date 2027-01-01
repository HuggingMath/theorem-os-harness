import { WorkerCapacityBusy, workerLimit, type WorkerCapacity } from './workerCapacity';
import { queueCounts } from './queueCounts';
import { OwnerSlots } from './ownerSlots';
import { sanityProbes, statementRisks, statementPosition, type SanityProbe } from './statementSanity';
import crypto from 'node:crypto';
import { inspectScopedLeanDeclarations } from '../../src/math/leanSource';
import { LEAN_TASK_DECLARATIONS_MAX } from '../../src/math/leanTask';
import { localModuleFile, maskLeanCommentsAndStrings, projectImportSpans } from '../../src/math/leanSyntax';
import {
  projectLimits,
  projectSourcePath,
  projectTargetPath,
  type StatementSanity,
  type WebLeanProject,
  type WebEnvironment,
  type WebPrecheck,
  type WebPrecheckDiagnostic,
} from './shared';
import { getLeanTaskEnvironment } from '../../src/math/leanTaskEnvironment';
import { parse as parseToml } from 'smol-toml';
import { z } from 'zod';
import { libraryPackDigest, type LibraryPack } from '../../src/math/libraryPacks';

/** What the runner reports for one compile of the statement; `output` is Lean's `--json` stream. */
export type WebPrecheckOutput = {
  output: string;
  projectDiagnostics?: ReturnType<typeof leanDiagnostics>;
  exitCode: number | null;
  timedOut: boolean;
  /** Set only after the host's isolated query checked this declaration and its transitive axioms. */
  checkedTarget?: string;
  /** null means the independent query failed, including timeouts or a missing sentinel. */
  refutations?: StatementSanity['refutations'] | null;
};
export type WebPrecheckRunner = (
  input: {
    environment: WebEnvironment;
    source: string;
    libraryPack?: LibraryPack;
    projectCheck?: boolean;
    sourceFile?: string;
    dependencySources?: { file: string; source: string }[];
    candidateTarget?: { name: string; expectedType?: string };
    probes?: SanityProbe[];
  },
  signal: AbortSignal,
) => Promise<WebPrecheckOutput>;

const maxDiagnostics = 40,
  maxMessage = 1_500;

/**
 * The checks bootstrapLeanTask makes before a run starts, with a position for each, so the editor can point at the
 * problem without starting Lean. tests/webPrecheck.test.ts keeps the codes in step with src/math/leanTask.ts.
 */
export function inspectStatement(source: string): WebPrecheckDiagnostic[] {
  const found: WebPrecheckDiagnostic[] = [];
  const add = (code: string, offset: number, name?: string) =>
    found.push({ severity: 'error', code, ...statementPosition(source, offset), ...(name ? { name } : {}) });
  // With the u flag a surrogate class only matches unpaired halves, which do not survive UTF-8.
  const invalid = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.exec(source);
  if (invalid) {
    add('lean_task_input_invalid', invalid.index);
    return found;
  }
  const declarations = inspectScopedLeanDeclarations(source);
  if (declarations.length > LEAN_TASK_DECLARATIONS_MAX) {
    add('lean_task_declarations_limit', declarations[LEAN_TASK_DECLARATIONS_MAX].startOffset);
    return found;
  }
  const seen = new Set<string>(),
    repeats = new Set<number>();
  for (const { qualifiedName, startOffset } of declarations) {
    if (seen.has(qualifiedName)) {
      add('lean_task_declaration_names_ambiguous', startOffset, qualifiedName);
      repeats.add(startOffset);
    }
    seen.add(qualifiedName);
  }
  const targets = new Set(declarations.filter(item => item.kind === 'theorem').map(item => item.startOffset));
  if (!targets.size) add('lean_task_targets_missing', 0);
  // Targets are found by their final name component, which a theorem may not share with a differently named declaration.
  const local = (name: string) => name.split('.').at(-1)!,
    full = new Map<string, Set<string>>();
  for (const { name, qualifiedName } of declarations)
    full.set(local(name), (full.get(local(name)) ?? new Set()).add(qualifiedName));
  const shared = new Set(
    declarations
      .filter(item => item.kind === 'theorem' && full.get(local(item.name))!.size > 1)
      .map(item => local(item.name)),
  );
  for (const { name, qualifiedName, startOffset } of declarations)
    if (shared.has(local(name)) && !repeats.has(startOffset))
      add('lean_task_target_name_ambiguous', startOffset, qualifiedName);
  for (const keyword of maskLeanCommentsAndStrings(source).matchAll(
    /(?<![\p{L}\p{M}\p{N}_'.?!])(?:theorem|lemma)(?![\p{L}\p{M}\p{N}_'.?!])/gu,
  ))
    if (!targets.has(keyword.index)) add('lean_task_declaration_invalid', keyword.index);
  return found.slice(0, maxDiagnostics);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));
const place = (value: unknown) =>
  isRecord(value) &&
  Number.isSafeInteger(value.line) &&
  Number(value.line) >= 1 &&
  Number.isSafeInteger(value.column) &&
  Number(value.column) >= 0
    ? { line: Number(value.line), column: Number(value.column) }
    : undefined;

/** Reads `lean --json` lines, counting reported sorry warnings, not proof goals. */
export function leanDiagnostics(output: string, files?: Set<string>) {
  const stream = leanDiagnosticStream(files);
  stream.write(output);
  return stream.finish();
}

export function leanDiagnosticStream(files?: Set<string>) {
  const diagnostics: WebPrecheckDiagnostic[] = [];
  const sorryLocations: WebPrecheckDiagnostic[] = [];
  let sorries = 0,
    errors = 0,
    pending = '';
  function accept(line: string) {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      return;
    }
    if (!isRecord(value) || value.isSilent === true || typeof value.data !== 'string') return;
    const severity = value.severity,
      at = place(value.pos);
    if ((severity !== 'error' && severity !== 'warning') || !at) return;
    const sorry =
      severity === 'warning' && (value.kind === 'hasSorry' || /^declaration uses [`']sorry[`']$/u.test(value.data));
    if (sorry) {
      sorries++;
      if (!files || sorryLocations.length >= maxDiagnostics) return;
    }
    if (severity === 'error') errors++;
    if (!sorry && diagnostics.length >= maxDiagnostics) {
      if (severity !== 'error') return;
      const warning = diagnostics.findLastIndex(item => item.severity === 'warning');
      if (warning < 0) return;
      diagnostics.splice(warning, 1);
    }
    const end = place(value.endPos);
    const file = typeof value.fileName === 'string' ? value.fileName.replace(/^(?:\/tmp\/|\.\/)/u, '') : '';
    const locations = sorry ? sorryLocations : diagnostics;
    locations.push({
      severity,
      ...(files?.has(file) ? { file } : {}),
      ...at,
      ...(end ? { endLine: end.line, endColumn: end.column } : {}),
      message: value.data.length > maxMessage ? `${value.data.slice(0, maxMessage)}…` : value.data,
    });
  }
  return {
    write(chunk: string) {
      const lines = chunk.split('\n');
      if (lines.length === 1) {
        pending += chunk;
        return;
      }
      accept(pending + lines[0]);
      for (let index = 1; index < lines.length - 1; index++) accept(lines[index]);
      pending = lines.at(-1)!;
    },
    finish() {
      if (pending) accept(pending);
      pending = '';
      diagnostics.sort(
        (left, right) =>
          Number(left.severity === 'warning') - Number(right.severity === 'warning') ||
          left.line - right.line ||
          left.column - right.column,
      );
      if (sorryLocations.length) {
        diagnostics.splice(Math.min(errors, maxDiagnostics), 0, ...sorryLocations);
        diagnostics.length = Math.min(diagnostics.length, maxDiagnostics);
      }
      return { diagnostics, sorries, errors };
    },
  };
}

/** Turns one compile into a result. A crash without a diagnostic is the service's problem, not the statement's. */
export function precheckResult(
  environment: WebEnvironment,
  run: WebPrecheckOutput,
  targets: number,
  files?: Set<string>,
): WebPrecheck {
  const { diagnostics, sorries, errors } = run.projectDiagnostics ?? leanDiagnostics(run.output, files);
  const base = { environment, targets, sorries, diagnostics, ...(files ? { modules: files.size } : {}) };
  if (run.timedOut) return { ...base, status: 'timeout' };
  if (errors) return { ...base, status: 'errors' };
  if (run.exitCode !== 0) return { ...base, status: 'unavailable' };
  return { ...base, status: sorries ? 'ready' : 'complete' };
}

export class PrecheckSuperseded extends Error {}

const projectFile = z.string().refine(projectSourcePath);
const metadata = z
  .string()
  .refine(text => Buffer.byteLength(text) <= projectLimits.metadataBytes)
  .optional();
export const projectSchema = z
  .object({
    target: z.string().refine(projectTargetPath),
    dependencies: z
      .array(z.object({ file: projectFile, source: z.string().max(projectLimits.moduleBytes) }).strict())
      .max(projectLimits.modules - 1),
    toolchain: z.string().max(256).optional(),
    lakefile: metadata,
    manifest: metadata,
  })
  .strict();

function checkProjectVersions(project: WebLeanProject): string | undefined {
  const trusted = getLeanTaskEnvironment('mathlib');
  if (project.toolchain !== undefined && project.toolchain.trim() !== trusted.toolchain)
    return `lean-toolchain: expected ${trusted.toolchain}, received ${project.toolchain.trim()}`;
  const installed = new Map<string, string>(
    JSON.parse(trusted.files['lake-manifest.json']).packages.map((pkg: { name: string; rev: string }) => [
      pkg.name,
      pkg.rev,
    ]),
  );
  const lockedInputs = new Map<string, string | undefined>();
  if (project.manifest !== undefined) {
    try {
      const manifest = JSON.parse(project.manifest);
      if (!Array.isArray(manifest.packages)) return 'Invalid lake-manifest.json';
      for (const pkg of manifest.packages) {
        if (typeof pkg.name !== 'string' || typeof pkg.rev !== 'string' || lockedInputs.has(pkg.name))
          return 'Invalid lake-manifest.json package';
        if (installed.has(pkg.name) && installed.get(pkg.name) !== pkg.rev)
          return `lake-manifest.json: ${pkg.name} @ ${pkg.rev} is unavailable in this environment`;
        lockedInputs.set(pkg.name, typeof pkg.inputRev === 'string' ? pkg.inputRev : undefined);
      }
    } catch {
      return 'Invalid lake-manifest.json';
    }
  }
  if (project.lakefile !== undefined) {
    try {
      const config = parseToml(project.lakefile);
      const requirements = config.require ?? [];
      if (!Array.isArray(requirements)) return 'Invalid lakefile.toml requirements';
      for (const pkg of requirements) {
        if (!isRecord(pkg) || typeof pkg.name !== 'string') return 'Invalid lakefile.toml requirement';
        const revision = installed.get(pkg.name);
        if (!revision) continue;
        if (pkg.path !== undefined) return `lakefile.toml: unsupported dependency ${pkg.name}`;
        if (pkg.rev === undefined || pkg.rev === revision) continue;
        if (typeof pkg.rev !== 'string') return `Invalid lakefile.toml revision for ${pkg.name}`;
        const release = pkg.name === 'mathlib' && pkg.rev === trusted.toolchain.split(':').at(-1);
        const pinnedRef = pkg.rev === lockedInputs.get(pkg.name) && !/^[a-f0-9]{40}$/iu.test(pkg.rev);
        if (!release && !pinnedRef) return `lakefile.toml: ${pkg.name} @ ${pkg.rev} does not match ${revision}`;
      }
    } catch {
      return 'Invalid lakefile.toml';
    }
  }
}

function inspectProject(project: WebLeanProject, source: string): WebPrecheckDiagnostic[] {
  const problem = (message: string, file = project.target, line = 1, column = 0): WebPrecheckDiagnostic[] => [
    { severity: 'error', file, line, column, message },
  ];
  const version = checkProjectVersions(project);
  if (version) return problem(version);
  const sources = new Map<string, string>();
  let total = 0;
  for (const item of [{ file: project.target, source }, ...project.dependencies]) {
    if (sources.has(item.file)) return problem(`Duplicate module: ${item.file}`, item.file);
    const size = Buffer.byteLength(item.source);
    total += size;
    if (size > projectLimits.moduleBytes || total > projectLimits.bytes)
      return problem('Project source limit exceeded', item.file);
    if (/[\0\ud800-\udfff]/u.test(item.source)) return problem('Invalid Lean source encoding', item.file);
    sources.set(item.file, item.source);
  }
  const complete = new Set<string>(),
    active = new Set<string>();
  function visit(file: string): WebPrecheckDiagnostic[] | undefined {
    if (complete.has(file)) return;
    active.add(file);
    const text = sources.get(file)!;
    try {
      for (const span of projectImportSpans(text)) {
        const dependency = localModuleFile(span.name);
        if (!sources.has(dependency)) continue;
        if (active.has(dependency)) {
          const at = statementPosition(text, span.start);
          return problem(`Import cycle: ${span.name}`, file, at.line, at.column);
        }
        const error = visit(dependency);
        if (error) return error;
      }
    } catch {
      return problem('Invalid Lean import header', file);
    }
    active.delete(file);
    complete.add(file);
  }
  const errors = visit(project.target);
  if (errors) return errors;
  for (const file of sources.keys()) if (!complete.has(file)) return problem(`Unused project module: ${file}`, file);
  return [];
}

type PrecheckReader = { resolve(value: WebPrecheck): void; reject(reason: unknown): void };

type CheckTurn = { owner: string; saved: boolean; start(): void; busy(): void; createdAt: string };

type PendingCheck = {
  targets: number;
  controller: AbortController;
  readers: Set<PrecheckReader>;
};

/**
 * Compiles statements for the editor. Each editor scope has at most one check in flight (a newer one replaces it), the
 * service runs a few at a time with a short queue, and identical statements come from a small cache.
 */
export class WebPrechecker {
  private readonly cache = new Map<string, WebPrecheck>();
  private readonly inflight = new Map<string, AbortController>();
  private readonly compiling = new Map<string, PendingCheck>();
  private readonly recent = new Map<string, number[]>();
  private readonly stopped = new AbortController();
  private readonly waiting: CheckTurn[] = [];
  private readonly slots: OwnerSlots;
  private readonly limits: {
    concurrency: number;
    queue?: number;
    perMinute: number;
    cache: number;
    capacity?: WorkerCapacity;
  };
  private readonly fairQueue: boolean;
  private running = 0;
  constructor(
    private readonly runner: WebPrecheckRunner,
    limits: Partial<WebPrechecker['limits']> & { fairQueue?: boolean } = {},
  ) {
    this.limits = { concurrency: 2, perMinute: 20, cache: 200, ...limits };
    this.fairQueue = limits.fairQueue === true;
    this.slots = new OwnerSlots(this.fairQueue ? 2 : undefined);
    limits.capacity?.onChange(() => this.pump());
  }

  queueState() {
    return { running: this.running, waiting: this.waiting.map(item => item.createdAt) };
  }
  counts() {
    const counts = queueCounts(this.queueState(), true);
    if (!this.fairQueue || this.limits.capacity?.precheckBurstLimit === undefined) return counts;
    return { ...counts, slots: this.slotLimit() };
  }

  /** Leave all regular slots for interactive work. A warmup may only start on an idle compiler queue. */
  get canWarmStatement() {
    return (
      !this.stopped.signal.aborted &&
      this.running === 0 &&
      !this.waiting.length &&
      this.slotLimit() > this.limits.concurrency
    );
  }

  private slotLimit() {
    const burst = this.fairQueue ? this.limits.capacity?.precheckBurstLimit : undefined;
    return Math.max(workerLimit(this.limits), burst ?? 0);
  }
  async check(
    owner: string,
    input: {
      environment: WebEnvironment;
      source: string;
      checkScope?: string;
      review?: StatementSanity['phase'];
      libraryPack?: LibraryPack;
      project?: WebLeanProject;
    },
    signal: AbortSignal,
  ): Promise<WebPrecheck> {
    this.stopped.signal.throwIfAborted();
    signal.throwIfAborted();
    const scope = JSON.stringify([owner, input.checkScope ?? 'legacy']);
    const previous = this.inflight.get(scope);
    const { project } = input;
    const phase = input.review ?? 'initial';
    // The compiler walks imports from the target. The order in which a client enumerated files
    // has no effect; retain all paths, file contents, and toolchain metadata in the identity.
    const digest = crypto
      .createHash('sha256')
      .update(
        JSON.stringify([
          input.environment,
          input.source,
          input.libraryPack && libraryPackDigest(input.libraryPack),
          project && {
            ...project,
            dependencies: [...project.dependencies].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0)),
          },
        ]),
      )
      .digest('hex');
    // Reuse a checked negation on a new submission of exactly the same problem and dependencies.
    // An inconclusive result applies only to the probes tried during that phase.
    const refuted = this.cache.get(digest)?.sanity?.search === 'refuted';
    const key = phase === 'stalled' && !refuted ? 'stalled:' + digest : digest;
    const cached = this.cache.get(key);
    const existing = this.compiling.get(key);
    if (!existing || cached) previous?.abort(new PrecheckSuperseded());
    if (cached) {
      this.cache.delete(key);
      this.cache.set(key, cached);
      return { ...structuredClone(cached), cached: true };
    }
    // Each entry has already passed structural validation for this exact input.
    let targets = existing?.targets;
    if (targets === undefined) {
      const structural = project ? inspectProject(project, input.source) : inspectStatement(input.source);
      targets = structural.some(item => item.code === 'lean_task_input_invalid')
        ? 0
        : inspectScopedLeanDeclarations(input.source).filter(item => item.kind === 'theorem').length;
      if (structural.length)
        return { status: 'invalid', environment: input.environment, targets, sorries: 0, diagnostics: structural };
    }
    const busy = (): WebPrecheck => ({
      status: 'busy',
      environment: input.environment,
      targets,
      sorries: 0,
      diagnostics: [],
    });
    if (!existing && this.slotLimit() === 0) return busy();
    const now = Date.now(),
      times = (this.recent.get(owner) ?? []).filter(time => now - time < 60_000);
    if (times.length >= this.limits.perMinute) {
      previous?.abort(new PrecheckSuperseded());
      this.recent.set(owner, times);
      return busy();
    }
    // Reserve the owner rate allowance before waiting; distinct scopes share this limit.
    times.push(now);
    this.recent.set(owner, times);
    // All subscribers to a cache key share one queue entry and one isolated Lean process.
    // Each request keeps its own cancellation and rate limit, including the first subscriber.
    const pending: PendingCheck = existing ?? { targets, controller: new AbortController(), readers: new Set() };
    const subscriber = new AbortController();
    this.inflight.set(scope, subscriber);
    const stop = () => subscriber.abort(signal.reason);
    signal.addEventListener('abort', stop, { once: true });
    try {
      return await new Promise<WebPrecheck>((resolve, reject) => {
        const reader = { resolve, reject };
        pending.readers.add(reader);
        subscriber.signal.addEventListener(
          'abort',
          () => {
            if (!pending.readers.delete(reader)) return;
            reject(subscriber.signal.reason);
            if (pending.readers.size === 0 && this.compiling.get(key) === pending) {
              this.compiling.delete(key);
              pending.controller.abort(subscriber.signal.reason);
            }
          },
          { once: true },
        );
        if (existing) {
          // Attach first: a repeat from the sole reader must not abort the shared compile.
          previous?.abort(new PrecheckSuperseded());
          return;
        }
        this.compiling.set(key, pending);
        const finish = (deliver: (item: PrecheckReader) => void) => {
          if (this.compiling.get(key) === pending) this.compiling.delete(key);
          pending.readers.forEach(deliver);
          pending.readers.clear();
        };
        void this.compile('editor:' + owner, input, targets, digest, key, pending.controller.signal, busy).then(
          result => finish(item => item.resolve(structuredClone(result))),
          error => finish(item => item.reject(error)),
        );
      });
    } finally {
      signal.removeEventListener('abort', stop);
      if (this.inflight.get(scope) === subscriber) this.inflight.delete(scope);
    }
  }

  /** Independent receipts always require a fresh compile. Only the execution slots are shared with editors. */
  readonly verify: WebPrecheckRunner = (input, signal) => this.runVerification(input, signal, false);

  // The community and publication queues already bound the number of saved requests they submit here.
  readonly verifyQueued: WebPrecheckRunner = (input, signal) => this.runVerification(input, signal, true);

  private async runVerification(input: Parameters<WebPrecheckRunner>[0], caller: AbortSignal, saved: boolean) {
    const signal = AbortSignal.any([caller, this.stopped.signal]);
    signal.throwIfAborted();
    // Treat independent work as one participant in the fair queue to bound its share.
    const owner = 'verification';
    const waiting = this.reserve(owner, signal, saved);
    if (waiting && !(await waiting)) throw new WorkerCapacityBusy();
    try {
      signal.throwIfAborted();
      const result = await this.runner(input, signal);
      signal.throwIfAborted();
      return result;
    } finally {
      this.release(owner);
    }
  }

  /** Reserve synchronously when possible. A queued turn resolves only after admission or load shedding. */
  private reserve(owner: string, signal: AbortSignal, saved: boolean) {
    const limit = this.slotLimit();
    if (this.running < limit && this.slots.available(owner)) {
      this.slots.start(owner);
      this.running++;
      return;
    }
    if (!saved) {
      // During a burst allow one waiting wave. An explicit queue cap always wins, including zero.
      const backlog = this.limits.queue ?? (limit > this.limits.concurrency ? Math.max(6, limit) : 6);
      const live = this.waiting.filter(turn => !turn.saved);
      if (!limit || live.length >= backlog) return Promise.resolve(false);
      if (this.fairQueue && live.filter(turn => turn.owner === owner).length >= 2) return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve, reject) => {
      const turn = {
        owner,
        saved,
        start: () => {
          this.slots.start(owner);
          signal.removeEventListener('abort', leave);
          resolve(true);
        },
        busy: () => {
          signal.removeEventListener('abort', leave);
          resolve(false);
        },
        createdAt: new Date().toISOString(),
      };
      const leave = () => {
        this.waiting.splice(this.waiting.indexOf(turn), 1);
        reject(signal.reason);
      };
      this.waiting.push(turn);
      signal.addEventListener('abort', leave, { once: true });
    });
  }

  private release(owner: string) {
    this.slots.finish(owner);
    this.running--;
    this.pump();
  }

  private async compile(
    owner: string,
    input: Parameters<WebPrechecker['check']>[1],
    targets: number,
    digest: string,
    key: string,
    signal: AbortSignal,
    busy: () => WebPrecheck,
  ): Promise<WebPrecheck> {
    const { project, review: phase = 'initial' } = input;
    const waiting = this.reserve(owner, signal, false);
    if (waiting && !(await waiting)) return busy();
    try {
      signal.throwIfAborted();
      let output: WebPrecheckOutput | undefined;
      const probes = sanityProbes(input.source, input.environment, phase);
      try {
        output = await this.runner(
          project
            ? {
                environment: input.environment,
                source: input.source,
                sourceFile: project.target,
                dependencySources: project.dependencies,
                projectCheck: true,
                probes,
              }
            : { environment: input.environment, source: input.source, libraryPack: input.libraryPack, probes },
          signal,
        );
      } catch {
        if (signal.aborted) throw signal.reason;
      }
      signal.throwIfAborted();
      if (!output)
        return { status: 'unavailable', environment: input.environment, targets, sorries: 0, diagnostics: [] };
      const files = project && new Set([project.target, ...project.dependencies.map(item => item.file)]);
      const result = precheckResult(input.environment, output, targets, files);
      if ((result.status === 'ready' || result.status === 'complete') && probes.length) {
        const refutations = output.refutations ?? [];
        result.sanity = {
          phase,
          risks: statementRisks(input.source),
          targets: new Set(probes.map(probe => probe.target)).size,
          search: refutations.length ? 'refuted' : output.refutations ? 'inconclusive' : 'unavailable',
          refutations,
        };
      }
      // Only a finished compile describes the statement; timeouts and failures may pass on the next try.
      if (['errors', 'ready', 'complete'].includes(result.status) && output.refutations !== null) {
        const resultKey = result.sanity?.search === 'refuted' ? digest : key;
        if (this.cache.get(resultKey)?.sanity?.search !== 'refuted') this.cache.set(resultKey, result);
        if (this.cache.size > this.limits.cache) this.cache.delete(this.cache.keys().next().value!);
      }
      return result;
    } finally {
      this.release(owner);
    }
  }

  private pump() {
    if (this.stopped.signal.aborted) return;
    const limit = this.slotLimit();
    // Keep saved submissions queued for recovery. A busy response would be recorded as a failed check.
    if (!limit) {
      for (const turn of this.waiting.splice(0)) {
        if (turn.saved) this.waiting.push(turn);
        else turn.busy();
      }
      return;
    }
    while (this.running < limit && this.waiting.length) {
      const next = this.slots.next(this.waiting, turn => turn.owner);
      if (!next) break;
      this.waiting.splice(this.waiting.indexOf(next), 1);
      this.running++;
      next.start();
    }
  }

  prune() {
    const now = Date.now();
    for (const [owner, times] of this.recent) if (times.every(time => now - time >= 60_000)) this.recent.delete(owner);
  }

  close() {
    this.stopped.abort();
    for (const controller of this.inflight.values()) controller.abort(new PrecheckSuperseded());
  }
}
