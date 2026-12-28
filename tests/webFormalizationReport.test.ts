import { describe, expect, it } from 'vitest';
import {
  declarationNames,
  declarationRegions,
  formalizationCorrespondences,
  formalizationReport,
} from '../apps/web/formalizationReport';
import type { FormalizationEvidence } from '../src/math/formalization';
import type { WorkerFormalizationInput } from '../apps/web/formalizationTypes';
import {
  webDirectFormalizationEvidence,
  webReviewedFormalizationEvidence,
  webFormalizationStatement,
} from './helpers/webFormalizationFixture';

// Reviewer correspondences placed in a proof of the formalized statement, as the explanation page's 「原题」 card does.
const ORIGINAL = 'Prove that for every natural number n, n ^ 0 = 1.';
const STATEMENT = 'theorem power_id (n : Nat) : n ^ 0 = 1 := by sorry\n';
const PROOF =
  'theorem helper (n : Nat) : n ^ 0 = 1 := by simp\n\ntheorem power_id (n : Nat) : n ^ 0 = 1 := by\n  simp\n';
const evidence = (fragments: readonly string[]) =>
  ({
    request: { statement: ORIGINAL },
    review: {
      correspondences: fragments.map(candidateFragment => ({
        aspect: 'conclusions',
        relation: 'direct',
        originalFragment: 'n ^ 0 = 1',
        candidateFragment,
        explanation: '',
      })),
    },
  }) as unknown as FormalizationEvidence;

describe('direct and reviewed formalization reports', () => {
  const input: WorkerFormalizationInput = {
    id: '11111111-1111-4111-8111-111111111111',
    original: webFormalizationStatement,
    environment: 'standard',
    model: 'gpt-6.1-sol',
    effort: 'max',
    apiKey: 'sk-disposable-fixture',
    provider: { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
    reviewMode: 'direct',
    maxRunSeconds: 0,
    maxTotalTokens: 0,
    maxRounds: 0,
    maxPlanningRounds: 0,
    reviewers: 2,
  };

  it('preserves direct coverage and source without inventing a translation or independent approval', () => {
    const receipt = webDirectFormalizationEvidence(input),
      report = formalizationReport(receipt);
    expect(report).toMatchObject({
      original: input.original,
      statement: receipt.candidate.source,
      semanticReview: 'not-performed',
      backtranslation: null,
      reviews: [],
      correspondences: [],
    });
    expect(report.targets.map(target => target.name)).toEqual(['addition']);
    expect(report.coverage).toHaveLength(1);
    expect(report).not.toHaveProperty('plan');
  });

  it('continues presenting the actual independent review and translation on old evidence', () => {
    const report = formalizationReport(webReviewedFormalizationEvidence({ ...input, reviewMode: undefined }));
    expect(report).not.toHaveProperty('semanticReview');
    expect(report.backtranslation?.mathematics).toBe(input.original);
    expect(report.reviews).toHaveLength(2);
    expect(report.correspondences.length).toBeGreaterThan(0);
  });
});

describe('formalization correspondences in a proof', () => {
  const regions = declarationRegions(PROOF, declarationNames(STATEMENT));
  const place = (fragment: string) => formalizationCorrespondences(evidence([fragment]), PROOF, regions)[0]!.lean;

  it('finds a fragment that ends in the proof hole by the header before it', () => {
    expect(place('theorem power_id (n : Nat) : n ^ 0 = 1 := by sorry')).toEqual([{ line: 3, start: 0, end: 38 }]);
    expect(place('n ^ 0 = 1 :=\n  sorry')).toEqual([{ line: 3, start: 29, end: 38 }]);
    expect(place('n ^ 0 = 1')).toEqual([{ line: 3, start: 29, end: 38 }]);
  });

  it('marks every copy of a fragment written more than once, but none inside a name', () => {
    // Only the binder and the base are standalone occurrences of 'n'.
    expect(place('n')).toEqual([18, 29].map(start => ({ line: 3, start, end: start + 1 })));
    expect(place('Nat')).toEqual([{ line: 3, start: 22, end: 25 }]);
    expect(place('ower_id')).toEqual([]);
  });

  it('quotes an original fragment written twice where a longer fragment with overlapping Lean is', () => {
    const original = 'The zeroth power of a is one, and the zeroth power of b is one.';
    const source = 'theorem twice (a b : Nat) : a ^ 0 = 1 ∧ b ^ 0 = 1 := by sorry\n';
    const pairs = (items: readonly [string, string, string][]) =>
      ({
        request: { statement: original },
        review: {
          correspondences: items.map(([aspect, originalFragment, candidateFragment]) => ({
            aspect,
            relation: 'direct',
            originalFragment,
            candidateFragment,
            explanation: '',
          })),
        },
      }) as unknown as FormalizationEvidence;
    const quoted = (items: readonly [string, string, string][]) =>
      formalizationCorrespondences(pairs(items), source, [{ start: 0, end: source.length }]).map(
        item => `${item.leanText}@${item.originalStart}`,
      );
    const first = original.indexOf('zeroth power'),
      second = original.indexOf('zeroth power', first + 1);
    const conclusion = (letter: string): [string, string, string] => [
      'conclusions',
      `zeroth power of ${letter} is one`,
      `${letter} ^ 0 = 1`,
    ];
    const definition: [string, string, string] = ['definitions', 'zeroth power', 'b ^ 0'];
    // a's conclusion is on the same line as `b ^ 0` but does not overlap it; b's does.
    expect(quoted([conclusion('a'), conclusion('b'), definition])).toEqual([
      `a ^ 0 = 1@${first}`,
      `b ^ 0 = 1@${second}`,
      `b ^ 0@${second}`,
    ]);
    // A fragment around both copies tells them apart no more than none does: the first is quoted.
    expect(quoted([definition])).toEqual([`b ^ 0@${first}`]);
    const whole: [string, string, string] = ['conclusions', original, 'a ^ 0 = 1 ∧ b ^ 0 = 1'];
    expect(quoted([whole, definition])).toEqual(['a ^ 0 = 1 ∧ b ^ 0 = 1@0', `b ^ 0@${first}`]);
    expect(quoted([whole, conclusion('b'), definition])).toEqual([
      'a ^ 0 = 1 ∧ b ^ 0 = 1@0',
      `b ^ 0 = 1@${second}`,
      `b ^ 0@${second}`,
    ]);
  });

  it('places nothing outside the formalized declaration and keeps a fragment that is only the hole unplaced', () => {
    expect(place('by simp')).toEqual([]);
    expect(place(':= by sorry')).toEqual([]);
    expect(formalizationCorrespondences(evidence(['n ^ 0 = 1 := by sorry']), PROOF, regions)[0]).toMatchObject({
      originalStart: 'Prove that for every natural number n, '.length,
      leanText: 'n ^ 0 = 1 := by sorry',
    });
  });
});
