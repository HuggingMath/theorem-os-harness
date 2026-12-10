export const huggingMathOrigin = 'https://huggingmath.com';

export type HuggingMathProblemRef = { id: string; version: number };

/** The workbench address names a public revision, never an arbitrary URL or text. */
export function readHuggingMathProblem(params: URLSearchParams): HuggingMathProblemRef | undefined {
  const id = params.get('communityProblem'),
    version = params.get('communityVersion');
  if (!id || !/^res_[a-f0-9]{24}$/u.test(id) || !version || !/^[1-9]\d{0,9}$/u.test(version)) return;
  const number = Number(version);
  if (number > 2_147_483_647) return;
  return { id, version: number };
}
