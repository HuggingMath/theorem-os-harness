import { expect, it, vi } from 'vitest';
import { paperExpositionIssues, paperTemplate } from '../src/math/paperDraft';
import { generatePaperDraft, type PaperPrompt, type PaperSource } from '../src/solver/paperDraft';

const source: PaperSource = {
  language: 'en',
  template: paperTemplate,
  target: 'identity',
  statement: 'theorem identity (p : Prop) : p → p',
  proof: 'by intro hp; exact hp',
};
const statement = String.raw`\begin{proposition}For every proposition $P$, $P\to P$.\end{proposition}`;
const proof = String.raw`\begin{proof}Assume $P$. This is the desired conclusion.\end{proof}`;
const clean = JSON.stringify({ findings: [] });

it('does not count comments or empty titled environments as mathematical content', () => {
  expect(paperExpositionIssues(`% ${statement}\n${proof}`)).toHaveLength(1);
  expect(paperExpositionIssues(`${statement}\n% ${proof}`)).toHaveLength(1);
  expect(paperExpositionIssues(String.raw`\begin{lemma}[Result]\end{lemma}\begin{proof} \end{proof}`)).toHaveLength(2);
});

it('combines structural and semantic feedback before reviewing the repaired draft', async () => {
  const model = vi
    .fn<PaperPrompt>()
    .mockResolvedValueOnce(statement)
    .mockResolvedValueOnce(JSON.stringify({ findings: [{ message: 'Define P.', line: 1 }] }))
    .mockResolvedValueOnce(`${statement}\n${proof}`)
    .mockResolvedValueOnce(clean);
  const draft = await generatePaperDraft(source, model, vi.fn());
  expect(model.mock.calls[2][1]).toMatchObject({
    target: source.target,
    findings: [{ message: expect.stringContaining('proof environment') }, { message: 'Define P.', line: 1 }],
  });
  expect(model.mock.calls[3][1].main).toBe(draft.main);
  expect(draft.review).toBe('reviewed');
});

it('keeps an incomplete revision pending even with two clean model reviews', async () => {
  const model = vi
    .fn<PaperPrompt>()
    .mockResolvedValueOnce(statement)
    .mockResolvedValueOnce(clean)
    .mockResolvedValueOnce(statement)
    .mockResolvedValueOnce(clean);
  const draft = await generatePaperDraft(source, model, vi.fn());
  expect(draft.review).toBe('pending');
  expect(draft.findings[0].message).toContain('proof environment');
  expect(model).toHaveBeenCalledTimes(4);
});
