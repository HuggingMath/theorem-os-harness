import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { receiptFixture } from './helpers/formalizationFidelityFixture';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MathAgentOptions, MathAgentSession } from '../src/runtime/codexSession';
import {
  formalizationEvaluationInputDigest,
  formalizationEvaluationLeanSource,
  prepareFormalizationEvaluation,
  readFormalizationEvaluationBundle,
  type FormalizationEvaluationReviewerInput,
} from '../src/math/formalizationEvaluation';
import {
  assertFormalizationReferenceResult,
  type FormalizationReferenceInput,
} from '../src/math/formalizationReference';
import type { FormalizationFidelity } from '../src/math/formalizationFidelity';
import { getLeanTaskEnvironment } from '../src/math/leanTaskEnvironment';
import { mathDigest } from '../src/math/mathRuntimeIo';
import {
  resolveReviewEnvironment,
  structuredReviewDigest,
  type ReviewStatementObservation,
  type ReviewStatementSnapshot,
  type StructuredReviewInput,
} from '../src/math/formalizationReviewV2';
import { runStructuredFormalizationReview } from '../src/solver/formalizationReviewV2';
import { fixtureStatement, semanticReviewFixture, syntheticElaboration } from './helpers/formalizationFixture';

const forbidden = vi.hoisted(() => ({ model: vi.fn(), lean: vi.fn(), comparison: vi.fn() }));
vi.mock('../src/runtime/codexSession', () => ({ createCodexMathSession: forbidden.model }));
vi.mock('../src/solver/formalizationElaboration', () => ({ elaborateFormalization: forbidden.lean }));
vi.mock('../src/solver/formalizationReference', () => ({ compareFormalizationReference: forbidden.comparison }));

const roots: string[] = [];
beforeEach(() => {
  for (const adapter of Object.values(forbidden))
    adapter.mockReset().mockImplementation(() => {
      throw new Error('test_forbids_native_execution');
    });
});
afterEach(() => {
  try {
    for (const adapter of Object.values(forbidden)) expect(adapter).not.toHaveBeenCalled();
  } finally {
    for (const directory of roots.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
  }
});
const read = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));

function comparisons() {
  const saved = receiptFixture(),
    calls: FormalizationReferenceInput[] = [];
  assertFormalizationReferenceResult(saved.input, saved.positive);
  assertFormalizationReferenceResult(saved.negativeInput, saved.negative);
  const compare: NonNullable<Parameters<typeof runStructuredFormalizationReview>[3]>['compareReference'] = async (
    _directory,
    current,
  ) => {
    // Bind each saved result to its entire original request; never adapt a receipt.
    const negative = current.referenceSource === saved.negativeInput.referenceSource;
    expect(current).toEqual(negative ? saved.negativeInput : saved.input);
    calls.push(current);
    return structuredClone(negative ? saved.negative : saved.positive);
  };
  return { compare, calls, saved };
}

function observation(input: FormalizationEvaluationReviewerInput): ReviewStatementObservation {
  const environment = resolveReviewEnvironment(
    { sourceToolchain: getLeanTaskEnvironment('standard').toolchain },
    'standard',
  );
  const elaborated = syntheticElaboration(formalizationEvaluationLeanSource(input), 'standard', {
    detailedContext: true,
  });
  return {
    schema: 'theorem-os.formalization-review-observation.v2',
    caseId: input.caseId,
    inputDigest: formalizationEvaluationInputDigest(input),
    sourceSha256: elaborated.sourceSha256,
    environment,
    status: 'elaborated',
    snapshot: elaborated.snapshot,
    snapshotDigest: structuredReviewDigest(elaborated.snapshot),
    diagnostics: '',
  };
}
function fixture() {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fidelity-evaluation-')));
  roots.push(base);
  const bundleDirectory = path.join(base, 'bundle'),
    inputFile = path.join(base, 'fixture.jsonl');
  fs.writeFileSync(
    inputFile,
    JSON.stringify({
      id: 'handwritten-cube_mod_six',
      sourceFamily: 'handwritten-cube_mod_six',
      split: 'test',
      kind: 'synthetic',
      label: 'correct',
      original: fixtureStatement,
      header: '',
      candidate: 'theorem cube_mod_six (n : Nat) : n ^ 3 % 6 = n % 6 := by sorry\n',
      labelProvenance: 'Handwritten synthetic routing label.',
    }) + '\n',
  );
  prepareFormalizationEvaluation({
    directory: bundleDirectory,
    inputFile,
    format: 'normalized',
    provenance: {
      name: 'Handwritten fidelity integration fixture',
      kind: 'synthetic-fixture',
      labelProvenance: 'Disposable routing fixture; no model accuracy measurement.',
      sourceToolchain: getLeanTaskEnvironment('standard').toolchain,
    },
  });
  const prepared = readFormalizationEvaluationBundle(bundleDirectory),
    input = [...prepared.inputs.values()][0];
  const replayFile = path.join(base, 'replay.json');
  fs.writeFileSync(
    replayFile,
    JSON.stringify({
      schema: 'theorem-os.formalization-review-replay.v2',
      bundleDigest: prepared.bundleDigest,
      observations: [observation(input)],
      roles: [],
    }),
  );
  return {
    bundleDirectory,
    runDirectory: path.join(base, 'run'),
    input,
    config: {
      execution: 'replay' as const,
      protocol: 'v2' as const,
      environment: 'standard' as const,
      fidelityPolicy: 'task-preserving-v1' as const,
      replayFile,
    },
  };
}

type ReviewRole = 'primary' | 'recheck';
type TranslationInput = ReviewStatementSnapshot & { snapshotDigest: string };
function fidelity(input: StructuredReviewInput, source: string): FormalizationFidelity {
  return {
    policy: 'task-preserving-v1',
    targets: input.observation.snapshot!.targets.map(target => ({
      targetName: target.name,
      originalFragment: input.original,
      sourceClaim: input.original,
      candidateClaim: 'Every natural number n satisfies n ^ 3 % 6 = n % 6.',
      hypothesisScope: 'There are no hypotheses beyond the natural-number domain.',
      quantifierOrder: 'The natural number n is universally quantified.',
      binderIds: target.context.bindings!.binders.map(binder => binder.id),
      conclusionDependencies: target.context.bindings!.conclusionDependencies,
    })),
    sourceContract: { source, pairs: [{ candidateTarget: 'cube_mod_six', referenceTarget: 'cube_mod_six' }] },
  };
}
function sessions(options: { failedCorrespondence?: ReviewRole; forceRecheck?: boolean } = {}) {
  const seen: {
    role: ReviewRole | 'backtranslate';
    input: StructuredReviewInput | TranslationInput;
    closed: boolean;
  }[] = [];
  const saved = receiptFixture();
  const open = async (config: MathAgentOptions): Promise<MathAgentSession> => {
    const input = read(path.join(config.workspace, 'INPUT.json')) as StructuredReviewInput | TranslationInput;
    const role = input.schema === 'theorem-os.formalization-snapshot.v1' ? 'backtranslate' : input.role;
    const visit = { role, input, closed: false };
    seen.push(visit);
    return {
      threadId: 'fidelity-evaluation-' + randomUUID(),
      interrupt: async () => {},
      close: async () => {
        visit.closed = true;
      },
      run: async (_message, _messageId, workspace, onStarted) => {
        onStarted('fidelity-evaluation-turn-' + randomUUID());
        config.onUsage({ totalTokens: 1 });
        let output: unknown;
        if (role === 'backtranslate') {
          const snapshot = input as TranslationInput;
          output = {
            snapshotDigest: snapshot.snapshotDigest,
            mathematics: fixtureStatement,
            assumptions: [],
            definitions: [],
            targets: snapshot.targets.map(target => ({ name: target.name, mathematics: fixtureStatement })),
          };
        } else {
          const roleInput = input as StructuredReviewInput,
            review = semanticReviewFixture(roleInput);
          review.fidelity = fidelity(
            roleInput,
            role === options.failedCorrespondence ? saved.negativeInput.referenceSource : saved.input.referenceSource,
          );
          if (role === 'primary' && options.forceRecheck) {
            const conclusion = review.correspondences.find(item => item.aspect === 'conclusions')!;
            conclusion.relation = 'equivalent';
            conclusion.forwardArgument = 'Both claims state the same natural-number congruence.';
            conclusion.reverseArgument = 'Reading that same identity gives the reverse direction.';
          }
          output = review;
        }
        fs.writeFileSync(path.join(workspace, 'OUTPUT.json'), JSON.stringify(output));
        config.completedOutput!.validate(output);
        return 'submitted';
      },
    };
  };
  return { open, seen };
}
function caseReceipt(f: ReturnType<typeof fixture>) {
  return path.join(f.runDirectory, 'receipts', f.input.caseId + '.json');
}
function comparisonFile(f: ReturnType<typeof fixture>, role: ReviewRole) {
  return path.join(f.runDirectory, 'fidelity', f.input.caseId, role, 'comparison.json');
}

describe('fixed-candidate task fidelity evaluation', () => {
  it('approves a model-approved primary only after its exact Lean correspondence is established', async () => {
    const f = fixture(),
      agent = sessions(),
      comparison = comparisons();
    const result = await runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
      openSession: agent.open,
      compareReference: comparison.compare,
    });
    expect(result).toMatchObject({
      status: 'complete',
      completedCases: 1,
      attempts: 1,
      unknownCases: 0,
      recheckedCases: 0,
      modelInvoked: false,
      compilationObserved: false,
    });
    expect(agent.seen.map(visit => visit.role)).toEqual(['primary']);
    expect(agent.seen[0].closed).toBe(true);
    expect((agent.seen[0].input as StructuredReviewInput).fidelityPolicy).toBe('task-preserving-v1');
    expect(comparison.calls).toEqual([comparison.saved.input]);
    const file = comparisonFile(f, 'primary');
    expect(read(file).status).toBe('established');
    expect(fs.statSync(file).mode & 0o222).toBe(0);
    expect(read(caseReceipt(f))).toMatchObject({
      verdict: 'approved',
      resolution: 'primary',
      fidelityChecks: { primary: mathDigest(fs.readFileSync(file)) },
    });
    expect(read(result.decisionsFile).decisions).toEqual([
      {
        caseId: f.input.caseId,
        inputDigest: formalizationEvaluationInputDigest(f.input),
        verdict: 'approved',
        compileStatus: 'unknown',
      },
    ]);
  });

  it.each(['primary', 'recheck'] as const)(
    'keeps two approved reviews unknown when %s correspondence is not established',
    async role => {
      const f = fixture(),
        agent = sessions({ failedCorrespondence: role, forceRecheck: role === 'recheck' }),
        comparison = comparisons();
      const result = await runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
        openSession: agent.open,
        compareReference: comparison.compare,
      });
      expect(result).toMatchObject({
        status: 'complete',
        completedCases: 1,
        attempts: 3,
        unknownCases: 1,
        recheckedCases: 1,
      });
      expect(agent.seen.map(visit => visit.role)).toEqual(['primary', 'backtranslate', 'recheck']);
      expect(agent.seen.every(visit => visit.closed)).toBe(true);
      expect(comparison.calls).toHaveLength(2);
      for (const reviewer of ['primary', 'recheck'] as const) {
        const roleReceipt = read(path.join(f.runDirectory, 'role-receipts', f.input.caseId + '-' + reviewer + '.json'));
        expect(read(path.join(f.runDirectory, roleReceipt.attempt.workspace, 'OUTPUT.json')).verdict).toBe('approved');
        expect(read(comparisonFile(f, reviewer)).status).toBe(reviewer === role ? 'not-established' : 'established');
      }
      const receipt = read(caseReceipt(f));
      expect(receipt).toMatchObject({
        verdict: 'unknown',
        resolution: 'fidelity-not-established',
        reviewAgreement: { aspectDisagreements: [], sharedMismatches: [] },
      });
      expect(Object.keys(receipt.fidelityChecks).sort()).toEqual(['primary', 'recheck']);
      if (role === 'primary') expect(receipt.reasons).toContain('fidelity-correspondence-not-established');
      expect(read(result.decisionsFile).decisions[0].verdict).toBe('unknown');
    },
  );

  it('restores all completed role and comparison evidence without any new session or Lean work', async () => {
    const f = fixture(),
      agent = sessions({ forceRecheck: true }),
      comparison = comparisons();
    const first = await runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
      openSession: agent.open,
      compareReference: comparison.compare,
    });
    expect(first).toMatchObject({ status: 'complete', completedCases: 1, attempts: 3, unknownCases: 0 });
    const stateBefore = read(path.join(f.runDirectory, 'state.json'));
    const files = [
      caseReceipt(f),
      first.decisionsFile,
      ...(['primary', 'recheck'] as const).map(role => comparisonFile(f, role)),
      ...['primary', 'backtranslate', 'recheck'].map(role =>
        path.join(f.runDirectory, 'role-receipts', f.input.caseId + '-' + role + '.json'),
      ),
    ];
    const hashes = files.map(file => mathDigest(fs.readFileSync(file)));
    const noOpen = vi.fn(async () => {
      throw new Error('resume_must_not_open_session');
    });
    const noCompare = vi.fn(async () => {
      throw new Error('resume_must_not_compare');
    });
    const noObserve = vi.fn(async () => {
      throw new Error('resume_must_not_observe');
    });
    const restored = await runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
      openSession: noOpen,
      compareReference: noCompare,
      observeStatement: noObserve,
    });
    expect(restored).toEqual(first);
    expect(noOpen).not.toHaveBeenCalled();
    expect(noCompare).not.toHaveBeenCalled();
    expect(noObserve).not.toHaveBeenCalled();
    expect(agent.seen).toHaveLength(3);
    expect(comparison.calls).toHaveLength(2);
    expect(read(path.join(f.runDirectory, 'state.json')).attempts).toEqual(stateBefore.attempts);
    expect(files.map(file => mathDigest(fs.readFileSync(file)))).toEqual(hashes);
  });

  it.each(['primary', 'recheck'] as const)(
    'rejects a completed case missing its %s comparison without restarting work',
    async role => {
      const f = fixture(),
        agent = sessions({ forceRecheck: true }),
        comparison = comparisons();
      const first = await runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
        openSession: agent.open,
        compareReference: comparison.compare,
      });
      expect(first.status).toBe('complete');
      const decisions = fs.readFileSync(first.decisionsFile, 'utf8');
      fs.rmSync(comparisonFile(f, role));
      const noOpen = vi.fn(async () => {
        throw new Error('resume_must_not_open_session');
      });
      const noCompare = vi.fn(async () => {
        throw new Error('resume_must_not_compare');
      });
      await expect(
        runStructuredFormalizationReview(f.bundleDirectory, f.runDirectory, f.config, {
          openSession: noOpen,
          compareReference: noCompare,
        }),
      ).rejects.toThrow('formalization_fidelity_evidence_missing');
      expect(noOpen).not.toHaveBeenCalled();
      expect(noCompare).not.toHaveBeenCalled();
      expect(agent.seen).toHaveLength(3);
      expect(comparison.calls).toHaveLength(2);
      expect(fs.existsSync(comparisonFile(f, role))).toBe(false);
      expect(fs.readFileSync(first.decisionsFile, 'utf8')).toBe(decisions);
      expect(read(path.join(f.runDirectory, 'state.json')).caseErrors[f.input.caseId]).toBe(
        'formalization_fidelity_evidence_missing',
      );
    },
  );
});
