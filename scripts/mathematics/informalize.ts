#!/usr/bin/env bun
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessonSource, resolveLesson, lessonPassage } from '../../src/math/definitionLesson';
import { parseFlags, required } from './arguments';
import { withWorkflowHarness, workflowHarnessFlags } from './workflowHarness';
import {
  INFORMALIZATION_ALIGNMENT,
  INFORMALIZATION_EXPLANATION_POLICIES,
  INFORMALIZATION_EXPLANATION_POLICY,
  INFORMALIZATION_CALCULATION_POLICY,
  hasIndependentReader,
  INFORMALIZATION_OUTLINE_POLICY,
  INFORMALIZATION_LAYERED_OUTLINE_POLICY,
  informalizationDigest,
  prepareInformalization,
  renderApprovedInformalization,
  readInformalizationArtifact,
  readInformalizationRequest,
  informalizationRequestSchema,
  type InformalizationRequest,
} from '../../src/math/informalization';
import { leanSourceIndex } from '../../src/math/informalizationExtraction';
import { lineEnds } from '../../src/math/informalizationAlignment';
import { readMathBuildManifest } from '../../src/math/mathBuildManifest';
import { mathDigest, readMathText } from '../../src/math/mathRuntimeIo';
import { assertMathCanonicalPath, isMathPathWithin } from '../../src/math/paths';
import { explanationDocument } from '../../apps/web/explanation';
import { writeStaticReport } from '../../apps/web/staticReport';
import { defaultProofId } from '../../apps/web/shared';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const errorText = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));
const configurationFlags = [
  'proof-file',
  'project-root',
  'target',
  'proof-id',
  'environment',
  'statement-file',
  'formalization',
  'alignment',
  'explanation-policy',
  'outline-policy',
  'language',
  'model',
  'effort',
  'profile',
  'codex',
  ...workflowHarnessFlags,
  'auditors',
  'max-rounds-per-batch',
  'max-units-per-batch',
  'max-batch-source-bytes',
  'max-run-seconds',
  'max-turn-seconds',
  'max-compile-seconds',
  'max-total-tokens',
  'build-manifest',
] as const;

function externalDirectory(value: string): string {
  const directory = path.resolve(value);
  assertMathCanonicalPath(directory);
  if (isMathPathWithin(root, directory) || isMathPathWithin(directory, root))
    throw new Error('Keep informalization directories outside the source repository.');
  return directory;
}

function integerFlag(flags: ReadonlyMap<string, string>, name: string, fallback: number): number {
  if (!flags.has(name)) return fallback;
  const value = required(flags, name);
  if (!/^(?:0|[1-9][0-9]*)$/u.test(value) || !Number.isSafeInteger(Number(value)))
    throw new Error(`--${name} must be an integer`);
  return Number(value);
}

function buildManifest(value: string): string {
  const file = path.resolve(value);
  readMathBuildManifest(file, root, path.join(root, 'out/main'));
  return file;
}

/** A formalization run directory (its approved artifact/) or the artifact directory itself. */
function formalizationArtifact(value: string): string {
  const directory = path.resolve(value);
  assertMathCanonicalPath(directory);
  const artifact = fs.existsSync(path.join(directory, 'evidence.json')) ? directory : path.join(directory, 'artifact');
  assertMathCanonicalPath(artifact);
  if (!fs.existsSync(path.join(artifact, 'evidence.json')))
    throw new Error('--formalization must name an approved formalization run or its artifact');
  return artifact;
}

const requestSummary = (request: InformalizationRequest) => ({
  schema: request.schema,
  protocol: request.protocol,
  proofId: request.proofId,
  target: request.target,
  environment: request.environment,
  toolchain: request.toolchain,
  mathlibRevision: request.mathlibRevision,
  rootModule: request.rootModule,
  sources: request.sources.map(item => ({ origin: item.origin, sha256: item.sha256, bytes: item.bytes })),
  statementSha256: request.statementSha256,
  ...(request.formalization ? { formalization: request.formalization } : {}),
  alignment: request.alignment ?? 'none',
  language: request.language,
  writer: request.writer,
  ...(request.explanationPolicy ? { explanationPolicy: request.explanationPolicy } : {}),
  ...(request.outlinePolicy ? { outlinePolicy: request.outlinePolicy } : {}),
  auditors: request.auditors,
  batching: request.batching,
  maxRoundsPerBatch: request.maxRoundsPerBatch,
  maxRunSeconds: request.maxRunSeconds,
  maxTurnSeconds: request.maxTurnSeconds,
  maxCompileSeconds: request.maxCompileSeconds,
  maxTotalTokens: request.maxTotalTokens,
  buildManifestRef: request.buildManifestRef,
  buildDigest: request.buildDigest,
});

function prepare(flags: ReadonlyMap<string, string>, directory: string) {
  if (fs.existsSync(directory)) throw new Error('informalization_directory_exists');
  const proofFile = path.resolve(required(flags, 'proof-file'));
  const target = required(flags, 'target');
  const selectedEnvironment = informalizationRequestSchema.shape.environment.safeParse(
    flags.get('environment') ?? 'mathlib',
  );
  if (!selectedEnvironment.success) throw new Error('--environment must be a pinned Lean task environment');
  const environment = selectedEnvironment.data;
  const language = flags.get('language') ?? 'zh';
  if (language !== 'zh' && language !== 'en') throw new Error('--language must be zh or en');
  let statement: string | null = null;
  if (flags.has('statement-file') && flags.has('formalization'))
    throw new Error(
      "--statement-file and --formalization are exclusive: the formalization's original problem is the statement",
    );
  if (flags.has('statement-file')) {
    const file = path.resolve(required(flags, 'statement-file'));
    assertMathCanonicalPath(file);
    statement = readMathText(file, 256 * 1024);
  }
  const alignment = flags.get('alignment') ?? INFORMALIZATION_ALIGNMENT;
  if (alignment !== INFORMALIZATION_ALIGNMENT && alignment !== 'none')
    throw new Error(`--alignment must be ${INFORMALIZATION_ALIGNMENT} or none`);
  const defaultPolicy =
    flags.get('phase') === 'explain' ? INFORMALIZATION_CALCULATION_POLICY : INFORMALIZATION_EXPLANATION_POLICY;
  const policyFlag = flags.get('explanation-policy') ?? defaultPolicy;
  const policy = informalizationRequestSchema.shape.explanationPolicy.safeParse(
    policyFlag === 'none' ? undefined : policyFlag,
  );
  if (!policy.success || (policy.data && !INFORMALIZATION_EXPLANATION_POLICIES.some(item => item === policy.data)))
    throw new Error('--explanation-policy must be ' + [...INFORMALIZATION_EXPLANATION_POLICIES, 'none'].join(', '));
  const explanationPolicy = policy.data;
  const defaultOutline = hasIndependentReader(explanationPolicy)
    ? INFORMALIZATION_LAYERED_OUTLINE_POLICY
    : INFORMALIZATION_OUTLINE_POLICY;
  const outlinePolicy = flags.get('outline-policy') ?? defaultOutline;
  if (
    outlinePolicy !== INFORMALIZATION_OUTLINE_POLICY &&
    outlinePolicy !== INFORMALIZATION_LAYERED_OUTLINE_POLICY &&
    outlinePolicy !== 'none'
  )
    throw new Error('--outline-policy must be proof-outline-v1, proof-outline-v2 or none');
  const writer = withWorkflowHarness(
    flags,
    {
      model: flags.has('model') ? required(flags, 'model') : 'deepseek-flash',
      effort: flags.has('effort') ? required(flags, 'effort') : 'max',
      profile: path.resolve(
        flags.has('profile')
          ? required(flags, 'profile')
          : process.env.CODEX_HOME || path.join(os.homedir(), '.config/deepscientist/math-sol-codex'),
      ),
      executable: flags.has('codex')
        ? required(flags, 'codex')
        : process.env.DEEPSCIENTIST_MATH_CODEX_EXECUTABLE || 'codex',
    },
    { environment },
  );
  const auditorCount = integerFlag(flags, 'auditors', hasIndependentReader(explanationPolicy) ? 1 : 2);
  if (auditorCount < 1 || auditorCount > 5) throw new Error('--auditors must be between 1 and 5');
  const request = prepareInformalization(directory, {
    proofId: flags.get('proof-id') ?? defaultProofId(target),
    proofFile,
    projectRoot: path.resolve(flags.get('project-root') ?? path.dirname(proofFile)),
    target,
    environment,
    statement,
    language,
    writer,
    autoMainline: flags.get('phase') === 'explain' && !flags.has('explanation-policy'),
    ...(explanationPolicy ? { explanationPolicy } : {}),
    ...(outlinePolicy === 'none' ? {} : { outlinePolicy }),
    ...(flags.has('formalization')
      ? { formalizationArtifact: formalizationArtifact(required(flags, 'formalization')) }
      : {}),
    ...(alignment === 'none' ? {} : { alignment }),
    auditors: Array.from({ length: auditorCount }, (_, index) => ({ ...writer, id: `auditor-${index + 1}` })),
    batching: {
      maxUnits: integerFlag(flags, 'max-units-per-batch', 12),
      maxSourceBytes: integerFlag(flags, 'max-batch-source-bytes', 60_000),
    },
    maxRoundsPerBatch: integerFlag(flags, 'max-rounds-per-batch', 6),
    maxRunSeconds: integerFlag(flags, 'max-run-seconds', 0),
    maxTurnSeconds: integerFlag(flags, 'max-turn-seconds', 0),
    maxCompileSeconds: integerFlag(flags, 'max-compile-seconds', 0),
    maxTotalTokens: integerFlag(flags, 'max-total-tokens', 0),
    buildManifestRef: buildManifest(required(flags, 'build-manifest')),
  });
  return {
    schema: 'theorem-os.informalization-cli.v1',
    phase: 'prepare',
    status: 'prepared',
    directory,
    modelInvoked: false,
    requestDigest: informalizationDigest(request),
    request: requestSummary(request),
  };
}
function inspect(directory: string) {
  const { request } = readInformalizationRequest(directory),
    requestDigest = informalizationDigest(request);
  const stateFile = path.join(directory, 'state.json');
  let state: Record<string, unknown> = { present: false };
  assertMathCanonicalPath(stateFile);
  if (fs.existsSync(stateFile)) {
    const stored: unknown = JSON.parse(readMathText(stateFile, 64_000_000));
    if (
      !stored ||
      typeof stored !== 'object' ||
      Array.isArray(stored) ||
      (stored as Record<string, unknown>).requestDigest !== requestDigest
    )
      throw new Error('informalization_state_request_mismatch');
    const record = stored as Record<string, unknown>,
      batches = Array.isArray(record.batches) ? (record.batches as Record<string, unknown>[]) : [];
    state = {
      present: true,
      ...Object.fromEntries(
        ['status', 'elapsedMs', 'error'].flatMap(key =>
          typeof record[key] === 'string' || typeof record[key] === 'number' ? [[key, record[key]]] : [],
        ),
      ),
      batches: batches.map(batch => ({
        index: batch.index,
        status: batch.status,
        rounds: batch.rounds,
        ...(batch.reused ? { reused: batch.reused } : {}),
        declarations: Array.isArray(batch.declarations) ? batch.declarations.length : 0,
      })),
      sessionCount: Array.isArray(record.sessions) ? record.sessions.length : 0,
    };
  }
  const artifactDirectory = path.join(directory, 'artifact');
  assertMathCanonicalPath(artifactDirectory);
  let artifact: Record<string, unknown> = { status: 'missing', valid: false };
  if (fs.existsSync(artifactDirectory)) {
    try {
      const evidence = readInformalizationArtifact(artifactDirectory);
      if (evidence.requestDigest !== requestDigest) throw new Error('informalization_artifact_request_mismatch');
      artifact = {
        status: 'approved',
        valid: true,
        directory: artifactDirectory,
        proof: path.join(artifactDirectory, 'proof.md'),
        authority: evidence.authority,
        humanReviewed: evidence.humanReviewed,
        proofCompiledByHost: evidence.proofCompiledByHost,
        target: evidence.target,
        axioms: evidence.outline.axioms,
        metrics: evidence.metrics,
        proofMarkdownSha256: evidence.proofMarkdownSha256,
      };
    } catch (cause) {
      artifact = { status: 'invalid', valid: false, error: errorText(cause) };
    }
  }
  return {
    schema: 'theorem-os.informalization-cli.v1',
    phase: 'inspect',
    directory,
    modelInvoked: false,
    requestDigest,
    request: requestSummary(request),
    state,
    artifact,
  };
}

/**
 * Validate each range in its frozen module before projecting it onto a single read-only source pane.
 * Root first keeps the original-problem links at their original positions.
 */
function writeReport(directory: string, output: string, lessonFile?: string) {
  const { request, sources, formalization } = readInformalizationRequest(directory),
    requestDigest = informalizationDigest(request);
  const artifactDirectory = path.join(directory, 'artifact');
  assertMathCanonicalPath(artifactDirectory);
  if (!fs.existsSync(artifactDirectory)) throw new Error('informalization_artifact_missing');
  const evidence = readInformalizationArtifact(artifactDirectory);
  if (evidence.requestDigest !== requestDigest) throw new Error('informalization_artifact_request_mismatch');
  const environment = request.environment;
  if (environment !== 'standard' && environment !== 'mathlib')
    throw new Error('informalization_report_environment_unsupported');
  const rootSource = sources.at(-1)!;
  let proof = rootSource.text;
  const files = new Map(
    sources.map(source => [
      source.module,
      {
        file: source.file,
        slice: leanSourceIndex(source.text),
        offset: 0,
      },
    ]),
  );
  let nextLine = lineEnds(proof).split('\n').length;
  for (const source of sources.slice(0, -1)) {
    const header = '\n-- ' + source.file + '\n';
    files.get(source.module)!.offset = nextLine + 1;
    proof += header + source.text;
    nextLine += 1 + lineEnds(source.text).split('\n').length;
  }
  const units = evidence.outline.units.map(unit => {
    const file = files.get(unit.module);
    if (!file || unit.file !== file.file || lineEnds(file.slice(unit.range)) !== lineEnds(unit.source))
      throw new Error('informalization_artifact_changed');
    if (!file.offset) return unit;
    const shift = (range: typeof unit.range) => ({
      ...range,
      line: range.line + file.offset,
      endLine: range.endLine + file.offset,
    });
    const goals = unit.goals && {
      ...unit.goals,
      tactics: unit.goals.tactics.map(tactic => ({ ...tactic, range: shift(tactic.range) })),
    };
    const localProofs = unit.localProofs && {
      ...unit.localProofs,
      blocks: unit.localProofs.blocks.map(block => ({ ...block, range: shift(block.range) })),
    };
    return { ...unit, range: shift(unit.range), ...(goals ? { goals } : {}), ...(localProofs ? { localProofs } : {}) };
  });
  let revision: ReturnType<typeof resolveLesson> = {};
  if (lessonFile) {
    try {
      revision = resolveLesson(lessonSource(evidence), JSON.parse(readMathText(path.resolve(lessonFile), 32_000_000)));
    } catch (error) {
      revision = { failure: errorText(error) };
    }
  }
  const addition = revision.addition && lessonPassage(revision.addition);
  const document = explanationDocument(
    { ...evidence, outline: { ...evidence.outline, units } },
    proof,
    formalization,
    addition,
  );
  if (sources.length > 1)
    document.sourceFiles = [...files.values()]
      .map(({ file, offset }) => ({ file, offset }))
      .sort((a, b) => a.offset - b.offset);
  const markdown = addition
    ? renderApprovedInformalization(evidence, addition)
    : readMathText(path.join(artifactDirectory, 'proof.md'), 32_000_000);
  const file = writeStaticReport(root, output, {
    page: 'explain',
    data: {
      schema: 'theorem-os.web-explanation-report.v1',
      title: request.proofId,
      environment,
      proof,
      document,
      markdown,
      filename: path.basename(output).replace(/\.html$/u, '.md'),
    },
  });
  return {
    schema: 'theorem-os.informalization-cli.v1',
    phase: 'report',
    ...(lessonFile
      ? {
          definitionLesson: addition?.lessonDigest ?? null,
          fallback: revision.failure,
          markdownDigest: mathDigest(markdown),
        }
      : {}),
    directory,
    modelInvoked: false,
    requestDigest,
    output: file,
    bytes: fs.statSync(file).size,
    alignment: request.alignment ?? 'none',
    ...(formalization ? { formalization: request.formalization } : {}),
  };
}

export async function informalize(argv: string[]): Promise<number> {
  const flags = parseFlags(argv, ['phase', 'directory', 'output', 'lesson', 'reuse-from', ...configurationFlags]);
  if (flags.has('help')) {
    console.log(
      'Usage: theorem-os informalize --phase explain|prepare|run|inspect|report --directory DIR [options]\n' +
        'explain: prepare and run a new proof with the options below. Defaults to mathematical-exposition-v10 (v11 above 128 KiB of local sources) with one source auditor and a separate prose-only reader. Resume with run.\n' +
        'prepare (offline): --proof-file FILE --target NAME --build-manifest FILE\n' +
        '  [--project-root DIR] (default: the proof file directory; its local imports are frozen too)\n' +
        '  [--proof-id ID] [--environment mathlib|standard] [--statement-file FILE] (writer vocabulary only; auditors never see it)\n' +
        '  [--formalization DIR] (an approved formalization run or its artifact; its original problem becomes the statement and\n' +
        '    the proof must keep its declarations; excludes --statement-file)\n' +
        `  [--alignment ${INFORMALIZATION_ALIGNMENT}|none] (default ${INFORMALIZATION_ALIGNMENT}: phrases paired with Lean, steps checked against goals)\n` +
        '  [--language zh|en] [--model deepseek-flash] [--effort max] [--profile DIR] [--codex FILE] [--harness codex --harness-profile DIR --harness-executable FILE] [--auditors 2] (1–5 source auditors, default 1 with an independent reader, otherwise 2)\n' +
        '  [--explanation-policy mathematical-steps-v1|mathematical-steps-v2|mathematical-exposition-v1|mathematical-exposition-v2|mathematical-exposition-v3|mathematical-exposition-v4|mathematical-exposition-v5|mathematical-exposition-v6|mathematical-exposition-v7|mathematical-exposition-v8|mathematical-exposition-v9|mathematical-exposition-v10|mathematical-exposition-v11|none] (prepare default mathematical-steps-v2: connected reasoning in ordinary mathematical notation)\n' +
        '  [--outline-policy proof-outline-v1|proof-outline-v2|none] (v2 for mathematical-exposition-v2 through v11, v1 otherwise)\n' +
        '  [--max-rounds-per-batch 6] [--max-units-per-batch 12] [--max-batch-source-bytes 60000]\n' +
        '  [--max-run-seconds 0] [--max-turn-seconds 0] [--max-compile-seconds 0] [--max-total-tokens 0] (0 = unlimited)\n' +
        '  [--reuse-from DIR] (explain or run: reuse reviewed sections from a previous approved run after compiling)\n' +
        'run: compile the frozen proof in the pinned environment, extract its declarations, then write and audit the explanation batch by batch.\n' +
        'inspect (offline): read a bounded summary and validate the approved artifact; never starts or resumes a run.\n' +
        'report (offline): --output FILE.html [--lesson FILE]; the approved explanation as one self-contained page (needs bun run build:web).\n' +
        'The artifact is artifact/proof.md with artifact/informalization.json. The prose is model-written and model-audited, not human-reviewed.\n' +
        'All directories must be outside the source repository. See docs/informalization.md.',
    );
    return 0;
  }
  const phase = required(flags, 'phase');
  const phases: Record<string, readonly string[]> = {
    explain: [...configurationFlags, 'reuse-from'],
    prepare: configurationFlags,
    run: ['reuse-from'],
    inspect: [],
    report: ['output', 'lesson'],
  };
  if (!Object.hasOwn(phases, phase)) throw new Error('Unknown informalization phase.');
  for (const name of flags.keys())
    if (!['phase', 'directory', ...phases[phase]!].includes(name))
      throw new Error(`--${name} is not valid for --phase ${phase}`);
  const directory = externalDirectory(required(flags, 'directory'));
  let report: unknown,
    code = 0;
  if (phase === 'prepare') report = prepare(flags, directory);
  else if (phase === 'report') report = writeReport(directory, required(flags, 'output'), flags.get('lesson'));
  else if (phase === 'inspect') {
    const result = inspect(directory);
    report = result;
    if (result.artifact.status === 'invalid') code = 2;
  } else {
    const reuseFrom = flags.has('reuse-from') ? externalDirectory(required(flags, 'reuse-from')) : undefined;
    if (phase === 'explain') prepare(flags, directory);
    const { request } = readInformalizationRequest(directory);
    const manifest = buildManifest(request.buildManifestRef);
    if (mathDigest(readMathText(manifest, 8_000_000)) !== request.buildDigest)
      throw new Error('informalization_build_changed');
    const controller = new AbortController();
    const interrupt = () => controller.abort();
    process.once('SIGINT', interrupt);
    process.once('SIGTERM', interrupt);
    try {
      const { runInformalization } = await import('../../src/solver/informalization');
      const result = await runInformalization(directory, root, { signal: controller.signal, reuseFrom });
      report = result;
      if (result.status !== 'approved') code = 2;
    } finally {
      process.removeListener('SIGINT', interrupt);
      process.removeListener('SIGTERM', interrupt);
    }
  }
  console.log(JSON.stringify(report, null, 2));
  return code;
}

export { informalize as main };

if (import.meta.main)
  informalize(process.argv.slice(2)).then(
    code => {
      process.exitCode = code;
    },
    cause => {
      console.error(errorText(cause));
      process.exitCode = 1;
    },
  );
