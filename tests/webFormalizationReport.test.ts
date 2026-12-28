import { cubeTactic } from './helpers/residueFixture';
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
const ORIGINAL = 'Prove that for every natural number n, n ^ 3 % 6 = n % 6.';
const STATEMENT = 'theorem cube_mod_six (n : Nat) : n ^ 3 % 6 = n % 6 := by sorry\n';
const PROOF = `theorem helper (n : Nat) : n ^ 3 % 6 = n % 6 := by ${cubeTactic}\n\ntheorem cube_mod_six (n : Nat) : n ^ 3 % 6 = n % 6 := by\n  ${cubeTactic}\n`;
const evidence = (fragments: readonly string[]) =>
  ({
    request: { statement: ORIGINAL },
    review: {
      correspondences: fragments.map(candidateFragment => ({
        aspect: 'conclusions',
        relation: 'direct',
        originalFragment: 'n ^ 3 % 6 = n % 6',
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
    expect(report.targets.map(target => target.name)).toEqual(['cube_mod_six']);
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
    expect(place('theorem cube_mod_six (n : Nat) : n ^ 3 % 6 = n % 6 := by sorry')).toEqual([
      { line: 3, start: 0, end: 50 },
    ]);
    expect(place('n ^ 3 % 6 = n % 6 :=\n  sorry')).toEqual([{ line: 3, start: 33, end: 50 }]);
    expect(place('n ^ 3 % 6 = n % 6')).toEqual([{ line: 3, start: 33, end: 50 }]);
  });

  it('marks every copy of a fragment written more than once, but none inside a name', () => {
    // The binder and both sides contain standalone occurrences of 'n'.
    expect(place('n')).toEqual([22, 33, 45].map(start => ({ line: 3, start, end: start + 1 })));
    expect(place('Nat')).toEqual([{ line: 3, start: 26, end: 29 }]);
    expect(place('ube_mod_six')).toEqual([]);
  });

  it('quotes an original fragment written twice where a longer fragment with overlapping Lean is', () => {
    const original = 'The cube of a is congruent to a modulo six, and the cube of b is congruent to b modulo six.';
    const source = 'theorem twice (a b : Nat) : a ^ 3 % 6 = a % 6 ∧ b ^ 3 % 6 = b % 6 := by sorry\n';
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
    const first = original.indexOf('cube'),
      second = original.indexOf('cube', first + 1);
    const conclusion = (letter: string): [string, string, string] => [
      'conclusions',
      `cube of ${letter} is congruent to ${letter} modulo six`,
      `${letter} ^ 3 % 6 = ${letter} % 6`,
    ];
    const definition: [string, string, string] = ['definitions', 'cube', 'b ^ 3 % 6'];
    // a's conclusion is on the same line as `b ^ 3 % 6` but does not overlap it; b's does.
    expect(quoted([conclusion('a'), conclusion('b'), definition])).toEqual([
      `a ^ 3 % 6 = a % 6@${first}`,
      `b ^ 3 % 6 = b % 6@${second}`,
      `b ^ 3 % 6@${second}`,
    ]);
    // A fragment around both copies tells them apart no more than none does: the first is quoted.
    expect(quoted([definition])).toEqual([`b ^ 3 % 6@${first}`]);
    const whole: [string, string, string] = ['conclusions', original, 'a ^ 3 % 6 = a % 6 ∧ b ^ 3 % 6 = b % 6'];
    expect(quoted([whole, definition])).toEqual(['a ^ 3 % 6 = a % 6 ∧ b ^ 3 % 6 = b % 6@0', `b ^ 3 % 6@${first}`]);
    expect(quoted([whole, conclusion('b'), definition])).toEqual([
      'a ^ 3 % 6 = a % 6 ∧ b ^ 3 % 6 = b % 6@0',
      `b ^ 3 % 6 = b % 6@${second}`,
      `b ^ 3 % 6@${second}`,
    ]);
  });

  it('places nothing outside the formalized declaration and keeps a fragment that is only the hole unplaced', () => {
    expect(place('by simp')).toEqual([]);
    expect(place(':= by sorry')).toEqual([]);
    expect(formalizationCorrespondences(evidence(['n ^ 3 % 6 = n % 6 := by sorry']), PROOF, regions)[0]).toMatchObject({
      originalStart: 'Prove that for every natural number n, '.length,
      leanText: 'n ^ 3 % 6 = n % 6 := by sorry',
    });
  });
});
