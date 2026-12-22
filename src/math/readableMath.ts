import { z } from 'zod';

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

export const READABLE_MATH_NOTATION =
  'Use ordinary mathematical notation in titles, statements and reasoning. Write a numerical scalar coefficient such as ' +
  '2ABA with ordinary juxtaposition when the scalar field is clear. Explain a change of domain if it matters to the argument. ' +
  'Describe a source hypothesis or intermediate result by its mathematical content, or refer back to a condition already ' +
  'stated in the prose. Avoid implementation casts, Lean tactic names and local proof labels such as h or htrace in the ' +
  'exposition. Mathematical variables may keep their usual names. Lean identifiers belong in source quotations and citations.';
