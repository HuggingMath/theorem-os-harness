import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it, vi } from 'vitest';
import { readWebConfig } from '../apps/web/config';
import { arxivPdf, readingPrompt, readingQuestion } from '../apps/web/reading';
import { createWebService } from '../apps/web/server';
import type { WebSession } from '../apps/web/shared';

const question = {
  kind: 'question',
  language: 'zh',
  source: '[L. 9] Let x be real.',
  question: 'why?',
  history: [],
} as const;
describe('reading without a solver run', () => {
  it('isolates transcription from the problem and keeps previous reviews out of independent audits', () => {
    const history = [{ question: 'private question', answer: 'previous suggestion' }];
    const photo = 'data:image/jpeg;base64,YWJj';
    const copy = readingPrompt(readingQuestion.parse({ ...question, photo, history, kind: 'transcribe' }));
    expect(copy.instructions).toContain('one mathematical step per line');
    expect(copy.instructions).not.toContain('@box');
    const located = readingPrompt(readingQuestion.parse({ ...question, photo, kind: 'transcribe', locateSteps: true }));
    expect(located.instructions).toContain('@box(left,top,right,bottom)');
    expect(copy.instructions).toContain('[?]');
    expect(JSON.stringify(copy.input)).not.toMatch(/private question|previous suggestion|Let x be real/u);
    expect(JSON.stringify(copy.input)).toContain(photo);
    expect(() => readingPrompt(readingQuestion.parse({ ...question, kind: 'transcribe' }))).toThrow();
    const audit = readingPrompt(readingQuestion.parse({ ...question, history, kind: 'audit' }));
    expect(audit.input).toHaveLength(1);
    expect(audit.instructions).toContain('independently from scratch');
    expect(audit.instructions).toContain('Never claim Lean acceptance');
  });
  it.each([
    ['conditions', 'hypothesis'],
    ['compare', 'novelty'],
    ['explore', 'counterexample'],
    ['complete', 'missing argument'],
    ['explain', 'chosen lines'],
    ['solve', 'complete proposed solution'],
  ])('keeps %s scoped', (kind, marker) => {
    expect(readingPrompt(readingQuestion.parse({ ...question, kind })).instructions).toContain(marker);
  });
  it('requests cited results and hypotheses for the outline and limits hints', () => {
    const outline = readingPrompt(readingQuestion.parse({ ...question, kind: 'outline' }));
    expect(outline.instructions).toContain('exact assumptions');
    expect(outline.instructions).toContain('source marker');
    const hint = readingPrompt(readingQuestion.parse({ ...question, kind: 'hint' }));
    expect(hint.instructions).toContain('Do not give the answer');
    expect(hint.instructions).toContain('Never claim Lean acceptance');
    expect(readingQuestion.safeParse({ ...question, photo: 'https://example.com/photo.png' }).success).toBe(false);
    expect(readingQuestion.safeParse({ ...question, source: 'x'.repeat(100001) }).success).toBe(false);
  });
  it('binds reconsideration to one step and the selected evidence without previous conversation', () => {
    const appeal = { step: 3, reference: 'step:1', prior: 'No strict increase assumption.' };
    const query = {
      ...question,
      kind: 'review',
      question: 'The first line states strict increase.',
      appeal,
      history: [{ question: 'later conclusion', answer: 'private' }],
    };
    const review = readingPrompt(readingQuestion.parse(query));
    expect(review.instructions).toContain('@recheck(3,STATUS)\n@source step:1');
    expect(review.instructions).toContain('A new assumption is not an original premise');
    expect(review.input).toHaveLength(1);
    expect(JSON.stringify(review.input)).not.toMatch(/later conclusion|private/u);
    expect(JSON.stringify(review.input)).toContain(appeal.prior);
    expect(() =>
      readingPrompt(readingQuestion.parse({ ...query, appeal: { ...appeal, reference: 'step:3' } })),
    ).toThrow();
    expect(() => readingPrompt(readingQuestion.parse({ ...query, kind: 'solve' }))).toThrow();
    expect(
      readingQuestion.safeParse({ ...query, appeal: { ...appeal, reference: 'step:1\n@source S2' } }).success,
    ).toBe(false);
  });
  it('fetches only an arXiv identifier and rejects non-PDF content', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('not found'))
      .mockResolvedValueOnce(new Response('%PDF-1.7'));
    try {
      const signal = new AbortController().signal;
      await expect(arxivPdf({ id: 'https://example.com' }, signal)).rejects.toMatchObject({ status: 400 });
      expect(request).not.toHaveBeenCalled();
      const paper = { id: 'math/0211159' };
      await expect(arxivPdf(paper, signal)).rejects.toMatchObject({ status: 502 });
      expect((await arxivPdf(paper, signal)).toString()).toBe('%PDF-1.7');
      expect(request).toHaveBeenCalledWith(
        'https://arxiv.org/pdf/math/0211159',
        expect.objectContaining({ redirect: 'error' }),
      );
    } finally {
      request.mockRestore();
    }
  });
  it('serves discussion and handwritten review through the Responses API with no proof task', async () => {
    const run = vi.fn(async () => {
      throw new Error('Unexpected run');
    });
    const seen: unknown[] = [];
    const provider = createServer(async (req, res) => {
      let data = '';
      for await (const chunk of req) data += chunk;
      seen.push(JSON.parse(data));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'test feedback' }] }] }),
      );
    });
    await new Promise<void>(resolve => provider.listen(0, '127.0.0.1', resolve));
    const reservation = createServer();
    await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = (reservation.address() as AddressInfo).port;
    await new Promise<void>(resolve => reservation.close(() => resolve()));
    const config = readWebConfig({
      THEOREMOS_WEB_PORT: String(port),
      THEOREMOS_WEB_PUBLIC_URL: 'http://127.0.0.1:' + port,
    });
    config.providers = [
      {
        id: 'fixture',
        name: 'Fixture',
        baseUrl: 'http://127.0.0.1:' + (provider.address() as AddressInfo).port + '/v1',
      },
    ];
    const service = createWebService(
      config,
      { run, readiness: async () => ({ ready: true, message: 'fixture' }) },
      { sample: null },
    );
    try {
      await new Promise<void>(resolve => service.server.listen(port, '127.0.0.1', resolve));
      const base = 'http://127.0.0.1:' + (service.server.address() as AddressInfo).port;
      const init = await fetch(base + '/api/session');
      expect(init.status).toBe(200);
      const session = (await init.json()) as WebSession;
      const headers = {
        'Content-Type': 'application/json',
        Cookie: init.headers.get('set-cookie')!.split(';')[0]!,
        'X-CSRF-Token': session.csrfToken,
      };
      const post = (extra: Record<string, unknown>) =>
        fetch(base + '/api/reading/ask', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            ...question,
            providerId: 'fixture',
            model: 'fixture',
            apiKey: 'sk-local-test-only',
            ...extra,
          }),
        });
      expect((await post({ photo: 'invalid' })).status).toBe(400);
      const chat = await post({ source: '' });
      expect(await chat.json()).toMatchObject({ answer: 'test feedback' });
      const photo = 'data:image/jpeg;base64,YWJj';
      const review = await post({ kind: 'review', photo, history: [{ question: 'first', answer: 'previous' }] });
      expect(await review.json()).toMatchObject({ answer: 'test feedback' });
      expect(seen).toHaveLength(2);
      expect(seen[1]).toMatchObject({
        instructions: expect.stringContaining('first incorrect assertion'),
        input: [
          { role: 'user', content: 'first' },
          { role: 'assistant', content: 'previous' },
          {
            role: 'user',
            content: [
              { type: 'input_text', text: expect.stringContaining(question.source) },
              { type: 'input_image', image_url: photo },
            ],
          },
        ],
      });
      const history = [{ question: 'old question', answer: 'old answer' }];
      const transcript = await post({ kind: 'transcribe', history, photo, source: '', question: 'Transcribe.' });
      expect(await transcript.json()).toMatchObject({ answer: 'test feedback' });
      expect(seen[2]).toMatchObject({
        input: [
          {
            role: 'user',
            content: [
              { type: 'input_text', text: 'Transcribe this page.' },
              { type: 'input_image', image_url: photo, detail: 'high' },
            ],
          },
        ],
      });
      for (const kind of ['hint', 'conditions', 'compare', 'explore', 'audit']) {
        const response = await post({ kind, history: kind === 'audit' ? history : [], question: 'Focus on line 2.' });
        expect(await response.json()).toMatchObject({ answer: 'test feedback' });
        expect(seen.at(-1)).toMatchObject({
          input: [{ role: 'user', content: expect.stringContaining('Focus on line 2.') }],
        });
        expect(JSON.stringify(seen.at(-1))).not.toMatch(/old answer|input_image/u);
      }
      expect(JSON.stringify(seen[1])).not.toContain('@step(');
      const steps = await post({ kind: 'review', stepReview: true, question: 'Focus exclusively on lines 1–2.' });
      expect(await steps.json()).toMatchObject({ answer: 'test feedback' });
      expect(seen.at(-1)).toMatchObject({ instructions: expect.stringContaining('@step(N,verdict)') });
      expect(JSON.stringify(seen.at(-1))).toContain('Do not use a later conclusion as evidence');
      expect(JSON.stringify(seen.at(-1))).not.toContain('@uses');
      expect(JSON.stringify(seen.at(-1))).not.toContain('[citation]');
      const whole = await post({ kind: 'review', stepReview: true, wholeReview: true, history });
      expect(await whole.json()).toMatchObject({ answer: 'test feedback' });
      expect(seen.at(-1)).toMatchObject({
        instructions: expect.stringContaining('Never substitute another proof'),
        input: [{ role: 'user', content: expect.stringContaining(question.source) }],
      });
      expect(JSON.stringify(seen.at(-1))).toContain('@uses');
      expect(JSON.stringify(seen.at(-1))).toContain('use sound and begin @next with the literal [citation]');
      expect(seen.at(-1)).toMatchObject({ instructions: expect.stringContaining('lost equality cases') });
      expect(seen.at(-1)).toMatchObject({ instructions: expect.stringContaining('independent later arguments') });
      const recheck = await post({
        kind: 'review',
        appeal: { step: 2, reference: 'problem', prior: 'Missing hypothesis' },
        history,
      });
      expect(recheck.status).toBe(200);
      expect(seen.at(-1)).toMatchObject({ instructions: expect.stringContaining('@recheck(2,STATUS)') });
      expect(JSON.stringify(seen.at(-1))).not.toContain('old answer');
      expect(run).not.toHaveBeenCalled();
    } finally {
      await service.close();
      provider.closeAllConnections();
      await new Promise<void>(resolve => provider.close(() => resolve()));
    }
  });
});
