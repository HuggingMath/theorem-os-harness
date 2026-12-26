import { describe, expect, it, vi } from 'vitest';
import { WebPrechecker } from '../apps/web/precheck';
import { checkedRefutations, prepareSanityQuery, sanityProbes, statementRisks } from '../apps/web/statementSanity';

const source = 'namespace Test\ntheorem positive (n : Nat) : 0 < n := by sorry\nend Test\n';
const warning = JSON.stringify({
  severity: 'warning',
  data: 'declaration uses sorry',
  kind: 'hasSorry',
  pos: { line: 2, column: 8 },
});

describe('review of a submitted Lean statement', () => {
  it('finds a time derivative in a reachable weak form and distinguishes the continuous solution', () => {
    const problem = [
      'namespace Example',
      'def Weak (P : ℝ → Fin 1 → Polynomial ℝ) : Prop :=',
      '  ∀ x j t, deriv (fun s : ℝ => Polynomial.eval x (P s j)) t = 0',
      'def Discrete P : Prop := Weak P',
      'def Exact (u : ℝ → ℝ) : Prop := ContDiff ℝ 1 u',
      'def Unused (v : ℝ → ℝ) := deriv v 0',
      'theorem bound (u P) (hu : Exact u) (hp : Discrete P) : deriv u 1 = 0 := by sorry',
      'end Example',
    ].join('\n');
    expect(statementRisks(problem)).toEqual([
      { kind: 'timeDerivative', symbol: 'P', name: 'Example.Weak', line: 3, column: 11 },
    ]);
    const repaired = problem.replace(
      ':= Weak P',
      ':= (∀ x j, Differentiable ℝ (fun s => Polynomial.eval x (P s j))) ∧ Weak P',
    );
    expect(statementRisks(repaired)).toEqual([]);
  });

  it('looks only in statements and reachable definitions, ignoring proofs, strings and comments', () => {
    const guarded = [
      'theorem safe (x : ℝ) (f : ℝ → ℝ) (hn : 0 < x) (hd : Differentiable ℝ f)',
      '    (hi : Integrable f) : x / x = 1 ∧ deriv f 0 = ∫ t, f t := by',
      '  -- deriv fake 2',
      '  have y := x / unguarded',
      '  let msg := "∫ t, g t"',
      '  sorry',
    ].join('\n');
    expect(statementRisks(guarded)).toEqual([]);
    const bare = 'theorem bare (x : ℝ) (f : ℝ → ℝ) : /- x ≠ 0 -/ x / x = ∫ t, f t := by sorry';
    expect(
      statementRisks(bare)
        .map(r => r.kind)
        .sort(),
    ).toEqual(['denominator', 'integral']);
    expect(statementRisks('theorem lim (f : ℝ → ℝ) : Filter.Tendsto f (𝓝 0) (𝓝 (f 0)) := by sorry')).toMatchObject([
      { kind: 'continuity', symbol: 'f' },
    ]);
  });

  it('checks full named targets, includes supplied proofs and widens the search after a stall', () => {
    const withProof =
      source + 'theorem objection : ¬ type_of% @Test.positive := by intro h; exact Nat.lt_irrefl 0 (h 0)';
    const probes = sanityProbes(withProof, 'standard', 'initial');
    expect(probes[0]).toMatchObject({
      target: 'Test.positive',
      line: 2,
      proof: 'by exact objection',
      evidence: { name: 'objection', line: 4 },
    });
    expect(sanityProbes('theorem ok : True := by trivial -- sorry', 'standard', 'initial')).toEqual([]);
    expect(
      sanityProbes('theorem f (g : ℝ → ℝ) (h : ∀ x, deriv g x = 0) : g 0 = g 1 := by sorry', 'mathlib', 'initial')[0]
        .witness,
    ).toContain('if x < 1');
    const pair = 'theorem pair (x y : Nat) : x = y := by sorry';
    expect(sanityProbes(pair, 'standard', 'initial').some(p => p.witness === '1 0')).toBe(false);
    expect(sanityProbes(pair, 'standard', 'stalled').some(p => p.witness === '1 0')).toBe(true);
    expect(prepareSanityQuery('Invalid-Module', probes)).toBeUndefined();
    expect(prepareSanityQuery('Lib.Task', probes)?.query).toContain('import Lib.Task');
  });

  it('proposes a zero-function converse test by structure, independent of the theorem name', () => {
    const source =
      'namespace Q\ntheorem bound (f : ℝ → ℝ) (hf : ContDiffOn ℝ 2 f s) : P ↔ trapezoidal_error f 1 0 1 = 0 := by sorry\nend Q';
    const proposals = sanityProbes(source, 'mathlib', 'initial');
    expect(proposals[0]).toMatchObject({ target: 'Q.bound', kind: 'zero_error_converse' });
    expect(
      sanityProbes(source.replace('↔', '→'), 'mathlib', 'initial').some(p => p.kind === 'zero_error_converse'),
    ).toBe(false);
  });

  it('requires an authenticated sentinel, matching index and allowed transitive axioms for each probe', () => {
    const probes = sanityProbes(source, 'standard', 'initial');
    const { nonce } = prepareSanityQuery('Submission', probes)!;
    const report = (index: string, axioms: string[] = []) => JSON.stringify({ nonce, index, axioms });
    const marker = 'THEOREMOS_REVIEW_' + nonce + ' ';
    const reports = [
      report('sentinel'),
      report('1'),
      report('1', ['sorryAx']),
      report('2', ['Other.dependency']),
      null,
    ];
    const parse = () => checkedRefutations(marker + JSON.stringify(reports), nonce, probes);
    expect(parse()).toEqual([]);
    reports[2] = report('1', ['propext']);
    reports[3] = report('2');
    expect(parse()).toEqual([{ ...probes[1], axioms: ['propext'] }]);
    reports[0] = report('sentinel', ['propext']);
    expect(parse()).toBeUndefined();
    reports[0] = JSON.stringify({ nonce: 'wrong', index: 'sentinel', axioms: [] });
    expect(parse()).toBeUndefined();
    expect(checkedRefutations(marker + '{', nonce, probes)).toBeUndefined();
  });

  it('remembers a verified stalled refutation only for the same statement and dependency set', async () => {
    const runner = vi.fn(async ({ probes }: { probes?: ReturnType<typeof sanityProbes> }) => {
      const witness = probes?.find(p => p.witness === '1 0');
      return {
        output: warning,
        exitCode: 0,
        timedOut: false,
        refutations: witness ? [{ ...witness, axioms: [] }] : [],
      };
    });
    const checker = new WebPrechecker(runner);
    const problem = { source: 'theorem test (a b : Nat) : a = b := by sorry', environment: 'standard' as const };
    const check = (input: Parameters<WebPrechecker['check']>[1]) =>
      checker.check('owner', input, new AbortController().signal);
    expect((await check(problem)).sanity?.search).toBe('inconclusive');
    expect((await check({ ...problem, review: 'stalled' })).sanity?.search).toBe('refuted');
    expect(await check(problem)).toMatchObject({ cached: true, sanity: { search: 'refuted' } });
    expect((await check({ ...problem, environment: 'mathlib' })).sanity?.search).toBe('inconclusive');
    expect((await check({ ...problem, source: problem.source.replace('a = b', 'a = a') })).sanity?.search).toBe(
      'inconclusive',
    );
    expect(runner).toHaveBeenCalledTimes(4);
  });

  it('keeps compile, query health and proof acceptance separate, including projects and cache hits', async () => {
    let attempts = 0;
    const runner = vi.fn(async () => ({
      output: warning,
      exitCode: 0,
      timedOut: false,
      refutations: ++attempts === 1 ? null : [],
    }));
    const checker = new WebPrechecker(runner);
    const input = { source, environment: 'mathlib' as const, project: { target: 'Test.lean', dependencies: [] } };
    const check = () => checker.check('owner', input, new AbortController().signal);
    expect(await check()).toMatchObject({ status: 'ready', sanity: { search: 'unavailable' } });
    expect(await check()).toMatchObject({ status: 'ready', sanity: { phase: 'initial', search: 'inconclusive' } });
    expect((await check()).cached).toBe(true);
    const more = await checker.check('owner', { ...input, review: 'stalled' }, new AbortController().signal);
    expect(more.sanity).toMatchObject({ phase: 'stalled', search: 'inconclusive' });
    expect(runner).toHaveBeenCalledTimes(3);
    expect(runner).toHaveBeenCalledWith(
      expect.objectContaining({ sourceFile: 'Test.lean', projectCheck: true, probes: expect.any(Array) }),
      expect.any(AbortSignal),
    );
  });
});
