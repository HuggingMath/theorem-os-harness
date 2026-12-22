import { z } from 'zod';

export const READABLE_MATH_NOTATION =
  'Use ordinary mathematical notation in titles, statements and reasoning. Write a numerical scalar coefficient such as ' +
  '2ABA with ordinary juxtaposition when the scalar field is clear. Explain a change of domain if it matters to the argument. ' +
  'Describe a source hypothesis or intermediate result by its mathematical content, or refer back to a condition already ' +
  'stated in the prose. Avoid implementation casts, Lean tactic names and local proof labels such as h or htrace in the ' +
  'exposition. Mathematical variables may keep their usual names. Lean identifiers belong in source quotations and citations.';

export const proofAttemptInstructions = [
  'When the user supplies a proof attempt, derivation or draft, even without a heading, review their steps in order before giving any correction or independent proof. Distinguish the intended theorem and its hypotheses from claims made in the attempt.',
  'Quote the first incorrect assertion or unsupported inference exactly and explain briefly why it fails under the stated assumptions. Distinguish a false claim from a missing justification. Give a small counterexample to the step or identify a missing condition when helpful.',
  'If the reasoning is sound, explain the decisive step. If the evidence is ambiguous, specify what is uncertain. Never invent an error or infer that the submitted reasoning is valid from a true conclusion, another proof or Lean acceptance.',
].join(' ');

// A review describes the submitted argument. It carries no Lean proof or statement approval.
const reviewText = z
  .string()
  .min(1)
  .max(4000)
  .refine(value => value.trim().length > 0);
export const attemptReviewSchema = z
  .object({
    step: reviewText,
    verdict: z.enum(['incorrect', 'gap', 'sound', 'uncertain']),
    reason: reviewText,
    correction: reviewText.nullable(),
  })
  .strict();
export type ProofAttemptReview = z.infer<typeof attemptReviewSchema>;

// Request a second look at an empty response. These cues do not decide mathematical validity.
export function hasProofAttempt(statement: string): boolean {
  const text = statement.normalize('NFKC').replace(/\*\*|__/gu, '');
  const heading =
    /(?:我的|我给出的)(?:证明|解答|尝试|推导|思路|证法)(?:草稿|过程)?(?:如下|是)?[ :\n]+|(?:证明草稿|证明过程|推导过程|解题过程|尝试|推导):|\b(?:(?:my|our) (?:proof|attempt|argument|solution|derivation|reasoning)(?: draft)?(?: is)?|proof sketch|proof|derivation)\s*[:\n]/iu;
  const label = heading.exec(text);
  const steps = label ? text.slice(label.index + label[0].length).trim() : text;
  if (!steps) return false;

  const goal = /求证|请证明|证明[: ]|\b(?:prove|show that|establish)\b/iu;
  const inference =
    /(?:由|根据|因为).{1,160}(?:得|推出|可知|所以|因此)|(?:所以|因此|故|从而|于是|代入|可得|可知|推出)\s*\S/u;
  const conclusion = /\b(?:therefore|thus|hence|consequently|we obtain|we get|it follows that)\b\s*\S|,\s*so\s+\S/iu;
  const premise = /\b(?:since|because|from|by)\b.{1,160},\s*\S/iu;
  const chain = /[=≤≥<>].{0,100}(?:⇒|=>|⟹|\\implies|\bimplies\b|→).{1,100}/iu;
  for (const clause of steps.split(/[。;!?\n]+|\.\s+/u)) {
    // A conditional in the theorem itself is not evidence of an attempted inference.
    if (goal.test(clause)) continue;
    if (inference.test(clause) || conclusion.test(clause) || premise.test(clause)) return true;
    if (!/^\s*(?:若|如果|假设|设|已知|if\b|let\b|given\b)/iu.test(clause) && chain.test(clause)) return true;
  }
  if (!label) return false;
  // A heading may introduce only a method suggestion.
  const methodOnly =
    /^(?:(?:可以|建议|尝试|试试|考虑|我想|我打算)?(?:用|使用|尝试|试试|考虑|采用|利用)|(?:(?:i|we) (?:would |could |will |suggest |plan to )?)?(?:try|use|using|apply|by)\b)/iu;
  if (methodOnly.test(steps) && !/[=<>≤≥,。;\n].*\S/u.test(steps)) return false;
  return true;
}
