import { z } from 'zod';

export const huggingMathOrigin = 'https://huggingmath.com';

const problemId = /^res_[a-f0-9]{24}$/u;
const maxVersion = 2_147_483_647;
export type HuggingMathProblemRef = { id: string; version: number; leanVersion?: number };
export const huggingMathProblemSourceSchema = z
  .object({
    id: z.string().regex(problemId),
    version: z.number().int().min(1).max(maxVersion),
    contentSha256: z.string().regex(/^[a-f0-9]{64}$/u),
  })
  .strict();
export type HuggingMathProblemSource = z.infer<typeof huggingMathProblemSourceSchema>;

export const huggingMathLeanSourceSchema = huggingMathProblemSourceSchema.extend({
  leanVersion: z.number().int().min(1).max(maxVersion),
  leanSha256: z.string().regex(/^[a-f0-9]{64}$/u),
});
export type HuggingMathLeanSource = Required<z.infer<typeof huggingMathLeanSourceSchema>>;
export type HuggingMathLeanOrigin = HuggingMathLeanSource & { original: string };

export function huggingMathStatementUrl(problem: HuggingMathProblemRef) {
  const url = new URL(`/api/v1/problems/${problem.id}/versions/${problem.version}`, huggingMathOrigin);
  if (problem.leanVersion !== undefined) url.searchParams.set('lean', String(problem.leanVersion));
  return url.href;
}

export function huggingMathDiscussionUrl(problem: HuggingMathProblemRef): string {
  return `${huggingMathOrigin}/problems/${problem.id}/community?version=${problem.version}`;
}

/** The workbench address names a public revision, never an arbitrary URL or text. */
export function readHuggingMathProblem(params: URLSearchParams): HuggingMathProblemRef | undefined {
  const id = params.get('communityProblem'),
    version = params.get('communityVersion');
  if (!id || !problemId.test(id) || !version || !/^[1-9]\d{0,9}$/u.test(version)) return;
  const number = Number(version);
  if (number > maxVersion) return;
  const lean = params.get('communityLean');
  if (lean !== null && (!/^[1-9]\d{0,9}$/u.test(lean) || Number(lean) > maxVersion)) return;
  return { id, version: number, ...(lean === null ? {} : { leanVersion: Number(lean) }) };
}
