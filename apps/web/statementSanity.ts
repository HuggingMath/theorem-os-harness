import crypto from 'node:crypto';
import { inspectLeanDeclarationRegions, inspectScopedLeanDeclarations } from '../../src/math/leanSource';
import { isSimpleLeanName, maskLeanCommentsAndStrings } from '../../src/math/leanSyntax';
import {
  refutationProofRejection,
  refutationQuery,
  refutationSentinelHealthy,
  refutationVerdict,
} from '../../src/math/formalizationRefutation';
import type { StatementRisk, StatementSanity, WebEnvironment } from './shared';

const symbolPattern = /[\p{L}_][\p{L}\p{M}\p{N}_'?!]*/gu;
const regularity =
  /\b(?:Differentiable(?:At|On|WithinAt)?|ContDiff(?:At|On|WithinAt)?|Has(?:F)?Deriv(?:At|WithinAt))\b/u;
const continuity = /\bContinuous(?:At|On|WithinAt)?\b/u;
const integrability = /\b(?:Integrable(?:On)?|IntervalIntegrable)\b/u;

// Lean counts lines from 1 and columns in code points from 0.
export function statementPosition(source: string, offset: number) {
  const before = source.slice(0, offset);
  return { line: before.split('\n').length, column: [...before.slice(before.lastIndexOf('\n') + 1)].length };
}

function scopedRegions(source: string) {
  const regions = inspectLeanDeclarationRegions(source);
  return inspectScopedLeanDeclarations(source).map((item, index) => ({ ...item, ...regions[index] }));
}

// Inspect the function in the same assumption. Smoothness of u is no guarantee for P.
function guardedSymbols(body: string, guard: RegExp) {
  const symbols = new Set<string>();
  for (const clause of body.split(/∧|∨|→|↔|\)\s*\(|\n\s*∀/u)) {
    const index = clause.search(guard);
    if (index < 0) continue;
    for (const name of clause
      .slice(index)
      .split(/\)\s*:/u)[0]
      .match(symbolPattern) ?? [])
      symbols.add(name);
  }
  return symbols;
}

/** Inspect headers and reachable local definitions only. These are hints, never proofs. */
export function statementRisks(source: string): StatementRisk[] {
  const masked = maskLeanCommentsAndStrings(source);
  const declarations = scopedRegions(source).map(item => {
    const body = masked.slice(item.startOffset, item.kind === 'theorem' ? item.bodyOffset : item.endOffset);
    return { ...item, body, smooth: guardedSymbols(body, regularity) };
  });
  const definitions = new Map(
    declarations.filter(item => item.kind === 'definition').map(item => [item.qualifiedName, item]),
  );
  const pending = declarations
    .filter(
      item => item.kind === 'theorem' && /\b(?:sorry|admit)\b/u.test(masked.slice(item.bodyOffset, item.endOffset)),
    )
    .map(item => ({ item, inherited: new Set<string>() }));
  const seen = new Set<number>();
  const risks: StatementRisk[] = [];
  while (pending.length && risks.length < 10) {
    const { item, inherited } = pending.pop()!;
    if (seen.has(item.startOffset)) continue;
    seen.add(item.startOffset);
    const { body } = item;
    const smooth = new Set([...item.smooth, ...inherited]);
    for (const name of new Set(body.match(/[\p{L}_][\p{L}\p{M}\p{N}_'?!]*(?:\.[\p{L}_][\p{L}\p{M}\p{N}_'?!]*)*/gu))) {
      const definition = definitions.get(item.namespace + '.' + name) ?? definitions.get(name);
      if (!definition) continue;
      // Include regularity supplied by an adjacent predicate applied to the same symbol.
      if (/\bProp\s*:=/u.test(definition.body)) for (const symbol of definition.smooth) smooth.add(symbol);
      if (!seen.has(definition.startOffset)) pending.push({ item: definition, inherited: smooth });
    }
    const add = (kind: StatementRisk['kind'], match: RegExpExecArray, symbol: string) => {
      if (
        risks.length >= 10 ||
        item.qualifiedName.length > 240 ||
        symbol.length > 100 ||
        risks.some(risk => risk.kind === kind && risk.name === item.qualifiedName && risk.symbol === symbol)
      )
        return;
      risks.push({
        kind,
        name: item.qualifiedName,
        symbol,
        ...statementPosition(source, item.startOffset + match.index),
      });
    };
    // A component may occur inside an evaluation, e.g. deriv (fun s => eval x (P s j)) t.
    const derivative =
      /\b(?:deriv|fderiv\s+\S+|iteratedDeriv\s+\S+)\s+(?:\(\s*fun\s+([\p{L}\w']+)[^↦\n]{0,64}?(?:=>|↦)\s*([^\n)]{1,180})|([\p{L}_][\p{L}\p{M}\p{N}_']*))/gu;
    for (const match of body.matchAll(derivative)) {
      const variable = match[1];
      const application = match[2]?.split('(').at(-1)?.match(symbolPattern);
      const symbol = match[3] ?? application?.[0];
      if (!symbol || symbol === variable || smooth.has(symbol)) continue;
      const component = application && application[1] === variable && application.length >= 3;
      add(component ? 'timeDerivative' : 'derivative', match, symbol);
    }
    const integrable = guardedSymbols(body, integrability);
    const integral = /(?:\bintegral\s+(?:\([^\n]{1,150}\)|[\p{L}\w.]+)\s+|∫\s*[^,\n]+,\s*)([\p{L}_][\p{L}\p{N}_']*)/gu;
    for (const match of body.matchAll(integral)) {
      const symbol = match[1];
      if (symbol !== 'fun' && !integrable.has(symbol)) add('integral', match, symbol);
    }
    const nonzero = new Set<string>();
    for (const guard of body.matchAll(
      /(?<![\p{L}\p{M}\p{N}_'.])([\p{L}_][\p{L}\p{M}\p{N}_']*)\s*(?:≠|!=|<|>)\s*0\b(?!\.)|\b0\s*(?:≠|!=|<|>)\s*([\p{L}_][\p{L}\p{M}\p{N}_']*)/gu,
    ))
      nonzero.add(guard[1] ?? guard[2]);
    for (const match of body.matchAll(/\/\s*([\p{L}_][\p{L}\p{M}\p{N}_']*)(?![\p{L}\p{M}\p{N}_'.])/gu)) {
      if (!nonzero.has(match[1])) add('denominator', match, match[1]);
    }
    const continuous = guardedSymbols(body, continuity);
    for (const limit of body.matchAll(/\bTendsto\s+([\p{L}_][\p{L}\p{N}_']*)\s+\(𝓝\s/gu)) {
      if (!continuous.has(limit[1]) && !smooth.has(limit[1])) add('continuity', limit, limit[1]);
    }
  }
  return risks.sort(
    (a, b) => Number(b.kind === 'timeDerivative') - Number(a.kind === 'timeDerivative') || a.line - b.line,
  );
}

export type SanityProbe = Omit<StatementSanity['refutations'][number], 'axioms'> & {
  kind?: 'zero_error_converse' | 'unit_subdivision';
};

// At the jump the derivative is zero by Lean's totalization convention.
const jumpProof = `by
  intro claim
  let jump : ℝ → ℝ := fun x => if x < 1 then 0 else 1
  have zeroDeriv : ∀ t, deriv jump t = 0 := by
    intro t
    rcases lt_trichotomy t 1 with h | h | h
    · have e : jump =ᶠ[𝓝 t] (fun _ => 0) := by
        filter_upwards [gt_mem_nhds h] with x hx using ite_eq_left hx
      rw [e.deriv_eq, deriv_const]
    · subst t
      apply deriv_zero_of_not_differentiableAt
      intro hd
      have left : Filter.Tendsto jump (𝓝[<] (1 : ℝ)) (𝓝 0) := by
        have e : (fun _ : ℝ => (0 : ℝ)) =ᶠ[𝓝[<] (1 : ℝ)] jump := by
          filter_upwards [self_mem_nhdsWithin] with x hx using (ite_eq_left hx).symm
        exact tendsto_const_nhds.congr' e
      have bad := tendsto_nhds_unique left (hd.continuousAt.mono_left nhdsWithin_le_nhds)
      norm_num [jump] at bad
    · have e : jump =ᶠ[𝓝 t] (fun _ => 1) := by
        filter_upwards [lt_mem_nhds h] with x hx using ite_eq_right (not_lt.mpr (le_of_lt hx))
      rw [e.deriv_eq, deriv_const]
  have bad := claim jump zeroDeriv
  norm_num [jump] at bad`;

// The zero function attains zero error at any step. Test the converse of a sufficient step bound.
const zeroErrorProof = `by
  intro claim
  have h := claim 0 1 1 (1 / 48) (by norm_num) (by norm_num) (by norm_num)
    1 le_rfl (fun _ => 0) contDiffOn_const (by intro x _; simp)
  have bound := h.2.mpr (by norm_num [trapezoidal_error])
  have squared := (Real.le_sqrt (by norm_num) (by norm_num)).mp bound
  norm_num at squared`;

// With a misplaced subdivision count the endpoints can coincide even for a positive count.
const unitSubdivisionProof = `by
  intro claim
  have bad := (claim 1 le_rfl 1 (by norm_num)).1
  norm_num [trapezoidal_error, trapezoidal_integral] at bad`;

/** Round-robin across targets. Every probe must close the negation of the full elaborated type. */
export function sanityProbes(
  source: string,
  environment: WebEnvironment,
  phase: StatementSanity['phase'],
): SanityProbe[] {
  const masked = maskLeanCommentsAndStrings(source);
  const theorems = scopedRegions(source).filter(
    item => item.kind === 'theorem' && isSimpleLeanName(item.qualifiedName) && item.qualifiedName.length <= 240,
  );
  const targets = theorems
    .filter(item => /\b(?:sorry|admit)\b/u.test(masked.slice(item.bodyOffset, item.endOffset)))
    .slice(0, 8)
    .map(item => ({
      target: item.qualifiedName,
      header: masked.slice(item.startOffset, item.bodyOffset),
      ...statementPosition(source, item.startOffset),
    }));
  const probes: SanityProbe[] = [];
  // Also admit an independently supplied theorem of type ¬ type_of% @target.
  // Its name only proposes a term. The imported type and all transitive axioms are rechecked.
  for (const item of theorems) {
    const reference = /¬\s*type_of%\s*@?([\p{L}_][\p{L}\p{M}\p{N}_'?!\.]*)/u.exec(
      masked.slice(item.startOffset, item.bodyOffset),
    )?.[1];
    if (!reference) continue;
    const goal = targets.find(({ target }) => target === reference || target.endsWith('.' + reference));
    if (!goal || probes.some(probe => probe.target === goal.target)) continue;
    const proof = 'by exact ' + item.qualifiedName;
    if (refutationProofRejection({ proof, opens: [] })) continue;
    probes.push({
      target: goal.target,
      line: goal.line,
      column: goal.column,
      proof,
      opens: [],
      witness: '',
      evidence: { name: item.qualifiedName, ...statementPosition(source, item.startOffset) },
    });
  }
  const limit = phase === 'stalled' ? 32 : 16;
  const cases =
    phase === 'stalled'
      ? [
          '0 0',
          '1 0',
          '0 1',
          '1 1',
          '3',
          '(fun _ => 0)',
          '(fun _ => 1)',
          '∅',
          '[0]',
          '0',
          '1',
          '2',
          '(-1)',
          '[]',
          'false',
          'true',
          '',
        ]
      : ['', '0', '1', '2', '(-1)', '[]', 'false', 'true'];
  const simplify = environment === 'mathlib' ? 'norm_num at bad' : 'simp at bad';
  for (const { header, ...location } of targets) {
    if (environment === 'mathlib' && header.includes('trapezoidal_error')) {
      if (header.includes('↔') && header.includes('ContDiffOn')) {
        probes.push({
          ...location,
          proof: zeroErrorProof,
          kind: 'zero_error_converse',
          witness: 'a = 0, b = M = N = 1, ε = 1/48, f ≡ 0',
          opens: [],
        });
      } else if (header.includes('^ 2')) {
        probes.push({
          ...location,
          proof: unitSubdivisionProof,
          kind: 'unit_subdivision',
          witness: 'N = 1, ε = 1',
          opens: [],
        });
      }
    }
    if (environment === 'mathlib' && /\bderiv\b/u.test(header) && /ℝ\s*→\s*ℝ/u.test(header)) {
      probes.push({
        ...location,
        proof: jumpProof,
        witness: 'fun x : ℝ => if x < 1 then 0 else 1',
        opens: ['Filter', 'Topology'],
      });
    }
  }
  for (const witness of cases) {
    for (const { header, ...location } of targets) {
      if (probes.length >= limit) return probes;
      if (witness.startsWith('[') && !header.includes('List')) continue;
      if (witness === '∅' && !/Set|Finset/u.test(header)) continue;
      if (witness.startsWith('(fun') && !header.includes('→')) continue;
      if (['true', 'false'].includes(witness) && !header.includes('Bool')) continue;
      if (witness === '(-1)' && !/[ℤℝℚ]|\bInt\b/u.test(header)) continue;
      const proof = witness
        ? 'by\n  intro claim\n  have bad := claim ' + witness + '\n  ' + simplify + ' <;> omega'
        : 'by decide';
      probes.push({ ...location, proof, witness, opens: [] });
    }
  }
  return probes;
}

export function prepareSanityQuery(moduleName: string, probes: SanityProbe[]) {
  if (!probes.length || !isSimpleLeanName(moduleName)) return;
  const nonce = crypto.randomBytes(16).toString('hex');
  const query = refutationQuery(moduleName, probes, nonce);
  return { ...query, nonce, queryFile: 'TheoremOSReview' + nonce + '.lean' };
}

// Runs inside the network-isolated compile container, after the submission has produced an olean.
// Individual failed attempts can leave Lean exit code 1. Only the nonce-bound reports matter.
export const sanityReviewScript = `const r=p.review;
try {
  fs.mkdirSync(".lake",{recursive:true});
  fs.writeFileSync(r.queryFile,r.query);
  const test=Bun.spawnSync(["timeout","-k","1s","16s","lean","-j2","-DElab.async=false",r.queryFile],{stdout:"ignore",stderr:"ignore"});
  if(test.exitCode===0||test.exitCode===1){
    const reports=[r.sentinelFile,...r.resultFiles].map(file=>{
      const stat=fs.lstatSync(file,{throwIfNoEntry:false});
      return stat?.isFile()&&stat.size<4096?fs.readFileSync(file,"utf8"):null;
    });
    console.log("\\nTHEOREMOS_REVIEW_"+r.nonce+" "+JSON.stringify(reports));
  }
} catch {}`;

export function checkedRefutations(
  output: string,
  nonce: string,
  probes: SanityProbe[],
): StatementSanity['refutations'] | undefined {
  const marker = 'THEOREMOS_REVIEW_' + nonce + ' ';
  const line = output.split('\n').find(value => value.startsWith(marker));
  if (!line) return;
  let reports: unknown;
  try {
    reports = JSON.parse(line.slice(marker.length));
  } catch {
    return;
  }
  if (!Array.isArray(reports) || reports.length !== probes.length + 1 || !refutationSentinelHealthy(reports[0], nonce))
    return;
  const found: StatementSanity['refutations'] = [];
  for (const [index, probe] of probes.entries()) {
    if (found.some(item => item.target === probe.target)) continue;
    const verdict = refutationVerdict(reports[index + 1] ?? undefined, nonce, String(index));
    if (verdict.status === 'refuted') found.push({ ...probe, axioms: verdict.axioms! });
  }
  return found;
}
