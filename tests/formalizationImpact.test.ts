import { describe, expect, it, vi } from 'vitest';
import { mathDigest } from '../src/math/mathRuntimeIo';
import { checkFormalizationDiagnosis, checkFormalizationImpact } from '../src/solver/formalizationImpact';
import { draftDiagnosisSchema, draftImpactSchema } from '../src/math/formalizationImpactProtocol';

const { run } = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock('../src/solver/formalizationQuery', () => ({ runFormalizationQuery: run }));

const base = [
  'namespace Demo',
  'theorem seed (n : Nat) : n = n := by rfl',
  'theorem direct (n : Nat) : n = n := by exact seed n',
  'theorem downstream (n : Nat) : n = n := by exact direct n',
  'theorem separate (seed : Nat) : seed = seed := by rfl -- seed',
  'theorem future : True := by sorry',
  'theorem waiting : True := by exact future',
  'theorem native : True := by native_decide',
  'end Demo',
].join('\r\n');
const draft = base.replace(': n = n', ':\r\n    n + 1 = n + 1');
const check = () => checkFormalizationImpact('/scratch', base, draft, 'standard', { env: {}, timeoutMs: 30_000 });

describe('first-submission proof diagnosis', () => {
  const draft = [
    'theorem claim (n : Nat) : n ^ 0 = 1 := by',
    '  have h : n + 1 = n := Nat.pow_zero n',
    '  exact Nat.pow_zero n',
    'theorem dependent : 0 ^ 0 = 1 := claim 0',
    'theorem partialProof : True ∧ True := by',
    '  constructor',
    '  · trivial',
    'theorem planned : True := by',
    '  /- 🧮 sorry -/ admit',
    'theorem separate : True := by trivial',
  ].join('\r\n');
  const closed = { deps: [], hole: false, axioms: [] };
  const hole = { deps: [], hole: true, axioms: ['sorryAx'] };
  const rows = [hole, { ...closed, deps: [0], axioms: ['sorryAx'] }, hole, hole, closed];
  function inspect(errors: object[]) {
    run.mockImplementationOnce((_, __, files, queryFile) => {
      expect(files['Formalization.lean']).toBe(draft);
      expect(files).not.toHaveProperty('Before.lean');
      expect(files[queryFile]).not.toContain('tryRepair');
      const nonce = /diagnosis-([a-f0-9]{32})/.exec(files[queryFile])![1];
      return { diagnostics: { exitCode: 0 }, read: () => JSON.stringify({ nonce, draft: { rows, errors } }) };
    });
    return checkFormalizationDiagnosis('/scratch', draft, 'standard', { env: {}, timeoutMs: 10000 });
  }
  it('keeps an invalid intermediate step even when the last line supplies a valid proof', async () => {
    const result = await inspect([
      { line: 1, column: 40, kind: 'goals', message: 'unsolved goals\n⊢ n ^ 0 = 1' },
      { line: 3, column: 3, kind: 'other' },
      {
        line: 2,
        column: 25,
        endColumn: 39,
        kind: 'mismatch',
        message: 'Type mismatch\n  Nat.pow_zero n\nhas type\n  n ^ 0 = 1\nbut is expected to have type\n  n + 1 = n',
      },
      {
        line: 5,
        column: 39,
        kind: 'goals',
        message: 'unsolved goals\ncase right\nx : True\n⊢ True\n\ncase next\n⊢ False',
      },
    ]);
    const proofs = result.rows.map(r => r.proof);
    expect(proofs.map(p => p.status)).toEqual(['failed', 'blocked', 'failed', 'placeholder', 'checked']);
    expect(proofs[0]!.error).toEqual({
      line: 2,
      column: 25,
      endColumn: 39,
      kind: 'mismatch',
      types: { actual: 'n ^ 0 = 1', expected: 'n + 1 = n' },
    });
    expect(proofs[1]!.blockedBy).toBe(0);
    expect(proofs[2]!.error?.goal).toBe('True');
    expect(proofs[3]!.placeholder).toEqual({ line: 9, column: Array.from('  /- 🧮 sorry -/ ').length + 1 });
    const receipt = { ...result, draftSha256: mathDigest(draft), snapshotDigest: 'b'.repeat(64) };
    expect(draftDiagnosisSchema.safeParse(receipt).success).toBe(true);
    proofs[1]!.blockedBy = 4;
    expect(draftDiagnosisSchema.safeParse(receipt).success).toBe(false);
  });
  it('retains locations while dropping raw text, paths, oversized goals and unrelated diagnostics', async () => {
    const result = await inspect([
      {
        line: 2,
        column: 25,
        kind: 'mismatch',
        message: 'Type mismatch\n  h\nhas type\n  /private/worker.lean\nbut is expected to have type\n  Nat',
      },
      { line: 5, column: 39, kind: 'goals', message: 'unsolved goals\n⊢ ' + 'x'.repeat(400) },
      { line: 10, column: 1, kind: 'other', message: 'private runtime log' },
    ]);
    expect(result.rows[0]!.proof.error).toEqual({ line: 2, column: 25, kind: 'mismatch' });
    expect(result.rows[2]!.proof.error).toEqual({ line: 5, column: 39, kind: 'goals' });
    expect(JSON.stringify(result)).not.toContain('private');
  });
});

describe('existing proof impact', () => {
  it('uses each full file and separates Lean failures, admitted dependencies and unrelated proofs', async () => {
    run.mockImplementationOnce((_, __, files, queryFile) => {
      expect(files['Formalization.lean']).toBe(draft);
      expect(files['Before.lean']).toBe(base);
      const closed = { deps: [], hole: false, axioms: [] };
      const hole = { deps: [], hole: true, axioms: ['sorryAx'] };
      const rows = [
        closed,
        { ...closed, deps: [0] },
        { ...closed, deps: [1] },
        closed,
        hole,
        { deps: [4], hole: false, axioms: ['sorryAx'] },
        { ...closed, axioms: ['Lean.ofReduceBool'] },
      ];
      const after = rows.slice();
      after[1] = hole;
      after[2] = { ...after[2]!, axioms: ['sorryAx'] };
      const nonce = /impact-([a-f0-9]{32})/.exec(files[queryFile])![1];
      return {
        diagnostics: { exitCode: 0 },
        read: () =>
          JSON.stringify({
            nonce,
            before: { rows, errors: [] },
            after: { rows: after, errors: [{ line: 4, column: 35, kind: 'mismatch' }] },
          }),
      };
    });
    const { rows } = await check();
    expect(rows.map(row => row.after.status)).toEqual([
      'checked',
      'failed',
      'blocked',
      'checked',
      'placeholder',
      'blocked',
      'unsupported',
    ]);
    expect(rows[1]).toMatchObject({
      name: 'Demo.direct',
      before: { line: 3, deps: [0] },
      after: { line: 4, deps: [], error: { line: 4 } },
    });
    expect(rows[2]!.after.blockedBy).toBe(1);
    expect(rows[5]!.after.blockedBy).toBe(4);
    const digest = 'a'.repeat(64);
    const receipt = {
      rows,
      targets: ['Demo.seed'],
      baseId: crypto.randomUUID(),
      baseSha256: digest,
      draftSha256: digest,
      snapshotDigest: digest,
      status: 'checked',
    };
    expect(draftImpactSchema.safeParse(receipt).success).toBe(true);
    rows[5]!.after = { status: 'checked', deps: [4], line: 8 };
    expect(draftImpactSchema.safeParse(receipt).success).toBe(false);
  });

  it('offers only the exact kernel-checked proof, retaining Unicode, comments, CRLF and unrelated work', async () => {
    const original = [
      'namespace Demo',
      'def count := 1',
      'def total := count',
      'theorem seed : total = 1 := by rfl',
      '-- 🧮 原注释',
      'lemma direct : total = 1 := /- α -/ by exact seed -- 留下',
      'theorem downstream : total = 1 := by exact direct',
      'theorem unrelated : True := by trivial',
      'end Demo',
    ].join('\r\n');
    const edited = original.replace('seed : total = 1', 'seed : total = total');
    const proof = 'by simp +contextual [Demo.total, Demo.count]';
    const source = edited.replace('by exact seed', proof);
    const observed = (deps: number[] = [], axioms: string[] = []) => ({ deps, axioms, hole: false });
    const rows = [observed(), observed([0]), observed([1]), observed([2, 1]), observed([3]), observed()];
    const after = rows.slice();
    after[3] = observed([1], ['sorryAx']);
    after[4] = observed([3], ['sorryAx']);
    const fixed = rows.slice();
    fixed[3] = observed([1, 0]);
    const runCheck = (file: string, results = fixed, timedOut = false) => {
      run.mockImplementationOnce((_, __, files, queryFile) => {
        const nonce = /impact-([a-f0-9]{32})/.exec(files[queryFile])![1];
        return {
          diagnostics: { exitCode: timedOut ? null : 0, timedOut },
          read: (path: string) =>
            JSON.stringify(
              path.includes('repair-')
                ? { nonce, source: file, fixed: { rows: results, errors: [] } }
                : {
                    nonce,
                    before: { rows, errors: [] },
                    after: { rows: after, errors: [{ line: 6, column: 38, kind: 'mismatch' }] },
                  },
            ),
        };
      });
      return checkFormalizationImpact('/scratch', original, edited, 'standard', { env: {}, timeoutMs: 30_000 });
    };
    const accepted = await runCheck(source);
    const repair = accepted.repair!;
    expect(repair).toMatchObject({ name: 'Demo.direct', proof, sha256: mathDigest(source) });
    expect(edited.slice(repair.start, repair.end)).toBe('by exact seed');
    expect(repair.proofs.map(row => row.status)).toEqual(rows.map(() => 'checked'));
    expect(accepted.rows[4]!.after.status).toBe('blocked');
    const regression = fixed.slice();
    regression[5] = observed([], ['sorryAx']);
    const unsupported = fixed.slice();
    unsupported[3] = observed([], ['Lean.ofReduceBool']);
    for (const result of [
      await runCheck(source.replace('by trivial', 'by sorry')),
      await runCheck(source, regression),
      await runCheck(source, unsupported),
      await runCheck(source, fixed, true),
    ]) {
      expect(result.repair).toBeUndefined();
      expect(result.rows).toEqual(accepted.rows);
    }
  });

  it('discards partial results on timeout or a missing host receipt', async () => {
    run.mockResolvedValueOnce({ diagnostics: { timedOut: true }, read: () => undefined });
    expect(await check()).toEqual({ status: 'timed_out', rows: [] });
    run.mockResolvedValueOnce({ diagnostics: { exitCode: 0 }, read: () => undefined });
    expect(await check()).toEqual({ status: 'unavailable', rows: [] });
  });
});
