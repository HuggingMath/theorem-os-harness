import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebJobs } from '../apps/web/jobs';
import { askProvider, type WebExplainAnswer } from '../apps/web/explain';
import type { WebRunner } from '../apps/web/runner';
import type { WebRunInput } from '../apps/web/shared';
import { WebStorage } from '../apps/web/storage';
import { proofRecap } from '../apps/web/researchRecap';
import { readRecap } from '../apps/web/recapAnalysis';

const provider = { id: 'fixture', name: 'Fixture', baseUrl: 'https://example.invalid/v1' };
const input: WebRunInput = {
  providerId: provider.id,
  apiKey: 'sk-fixture-secret',
  model: 'gpt-6-luna',
  effort: 'high',
  source: 'theorem demo : True := by sorry',
  task: 'test statement',
  workers: 1,
  coordination: 'independent',
  maxRunSeconds: 30,
  maxTurns: 2,
  researchMode: 'skill',
  autoRecap: true,
};
const notes = { progress: '基例成立', attempts: '试过归纳', blocker: '缺少界', next: '证明辅助引理' };
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
const queues: WebJobs[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(queues.splice(0).map(j => j.close()));
});

function setup(analyzeFailure: WebRunner['analyzeFailure'], status = 'limit_reached', storage = new WebStorage()) {
  const runner: WebRunner = {
    async readiness() {
      return { ready: true, message: 'mock' };
    },
    analyzeFailure,
    async run(_, send) {
      const action = { itemId: 'item', workerId: 'solver', phase: 'completed', status: 'done' } as const;
      send({ type: 'action', action: { ...action, kind: 'reasoning', text: 'private reasoning' } });
      send({
        type: 'action',
        action: {
          ...action,
          kind: 'command',
          output: 'private log',
          lean: { passed: false, messages: [{ severity: 'error', text: 'unsolved goals', goalText: 'target-goal' }] },
        },
      });
      send({
        type: 'result',
        result: { status, proof: 'candidate-source', report: { turns: 1, usage: { totalTokens: 50 } } },
      });
    },
  };
  const jobs = new WebJobs(runner, { concurrency: 1, queueLimit: 5 }, { storage });
  queues.push(jobs);
  return jobs;
}

describe('background research recap', () => {
  it('leaves older runs with automatic explanations enabled free of extra recap calls', async () => {
    const analyze = vi.fn(async () => ({ answer: JSON.stringify(notes) }));
    const jobs = setup(analyze);
    const legacy = { ...input, autoExplain: true };
    delete legacy.autoRecap;
    const run = jobs.create('a', legacy, provider);
    await tick();
    expect(run.status).toBe('completed');
    expect(run.recapAnalysis).toBeUndefined();
    expect(analyze).not.toHaveBeenCalled();
    jobs.retryRecap('a', run.id, provider, input.apiKey, run.updatedAt);
    await tick();
    expect(analyze).toHaveBeenCalledOnce();
    expect(run.recapAnalysis?.status).toBe('completed');
  });

  it('sends only selected evidence to the same model, releases the solver, and publishes a durable recap', async () => {
    let finish!: (value: Response) => void;
    const fetch = vi.fn(
      () =>
        new Promise<Response>(resolve => {
          finish = resolve;
        }),
    );
    vi.stubGlobal('fetch', fetch);
    const jobs = setup(askProvider);
    const run = jobs.create('a', input, provider);
    const other = jobs.create('b', { ...input, autoRecap: false }, provider);
    await tick();
    expect(other.status).toBe('completed');
    expect(jobs.queueState().running).toBe(0);
    expect(run.recapAnalysis?.status).toBe('pending');
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(
      provider.baseUrl + '/responses',
      expect.objectContaining({
        body: expect.stringContaining('target-goal'),
      }),
    );
    const body = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toMatchObject({ model: input.model, max_output_tokens: 3000, store: false });
    expect(JSON.stringify(body)).toContain('candidate-source');
    expect(JSON.stringify(body)).not.toMatch(/private|sk-fixture-secret/u);
    const version = jobs.version('a'),
      end = run.finishedAt;
    finish(
      Response.json({
        status: 'completed',
        output: [{ content: [{ type: 'output_text', text: JSON.stringify(notes) }] }],
        usage: { total_tokens: 25 },
      }),
    );
    await vi.waitFor(() => expect(run.recapAnalysis?.status).toBe('completed'));
    expect(run.recapAnalysis?.usage?.totalTokens).toBe(25);
    expect(jobs.version('a')).not.toBe(version);
    expect(run.finishedAt).toBe(end);
    expect(run.result).toMatchObject({
      status: 'limit_reached',
      report: { usage: { totalTokens: 50 }, researchRecap: notes },
    });
    expect(proofRecap(run).map(row => row.text)).toEqual(Object.values(notes));
    expect(JSON.stringify(jobs.storage.loadRuns())).not.toContain(input.apiKey);
    const reopened = setup(askProvider, 'incomplete', jobs.storage);
    expect(reopened.get('a', run.id)?.recapAnalysis?.status).toBe('completed');
    expect(fetch).toHaveBeenCalledOnce();
  });

  it.each(['malformed', 'truncated', 'echo', 'upstream'])('isolates %s responses', async kind => {
    const jobs = setup(async () => {
      if (kind === 'upstream') throw Error(input.apiKey);
      if (kind === 'malformed') return { answer: '{}' };
      if (kind === 'echo') return { answer: JSON.stringify({ ...notes, next: input.apiKey }) };
      return { answer: '{"progress":"unfinished', truncated: true };
    }, 'evaluated_failed');
    const run = jobs.create('a', input, provider);
    await tick();
    const reasons = { malformed: 'format', truncated: 'truncated', echo: 'unsafe', upstream: 'unknown' };
    expect(run.recapAnalysis).toMatchObject({ status: 'failed', reason: reasons[kind as keyof typeof reasons] });
    expect(run.result?.status).toBe('evaluated_failed');
    expect(run.result?.report.researchRecap).toBeUndefined();
    expect(JSON.stringify(run)).not.toContain(input.apiKey);
  });

  it('accepts wrapped JSON, localized headings and complete fields from cut-off responses', () => {
    expect(
      readRecap(
        '复盘如下\n```json\n' + JSON.stringify({ ...notes, attempts: [notes.attempts], extra: 'ignore' }) + '\n```',
      ),
    ).toEqual({ notes, partial: false });
    expect(
      readRecap('### 研究进展\n基例成立\n**尝试方法**：试过归纳\n- Blocker: 缺少界\nNext steps: 证明辅助引理'),
    ).toEqual({ notes, partial: false });
    expect(readRecap('{"研究进展":"基例成立","下一步":"unfinished', true)).toEqual({
      notes: { progress: notes.progress },
      partial: true,
    });
    expect(readRecap('研究进展：基例成立\n下一步：unfinished', true)).toEqual({
      notes: { progress: notes.progress },
      partial: true,
    });
  });

  it('can retry a legacy failure once after restart using the original model and fresh credentials', async () => {
    const jobs = setup(async () => {
      throw Error('upstream');
    });
    const run = jobs.create('a', input, provider);
    await tick();
    run.recapAnalysis = { status: 'failed' };
    jobs.storage.saveRun('a', run);
    const analyze = vi.fn(async () => ({ answer: JSON.stringify(notes) }));
    const restarted = setup(analyze, 'limit_reached', jobs.storage);
    const task = restarted.get('a', run.id)!;
    const version = task.updatedAt;
    const retry = (owner: string) => restarted.retryRecap(owner, run.id, provider, 'new-key', version);
    expect(() => retry('b')).toThrow();
    retry('a');
    retry('a');
    expect(task.recapAnalysis?.status).toBe('pending');
    await tick();
    expect(analyze).toHaveBeenCalledWith(
      expect.objectContaining({ model: input.model, apiKey: 'new-key', baseUrl: provider.baseUrl }),
      expect.anything(),
    );
    expect(task.result?.report.researchRecap).toEqual(notes);
    expect(task.finishedAt).toEqual(run.finishedAt);
    expect(() => retry('a')).toThrow();
    expect(analyze).toHaveBeenCalledOnce();
    expect(JSON.stringify(jobs.storage.loadRuns())).not.toContain('new-key');
  });

  it('keeps the last good recap and only persists safe HTTP diagnostics', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ output_text: JSON.stringify(notes) }))
        .mockResolvedValueOnce(new Response('private provider error', { status: 429 })),
    );
    const jobs = setup(askProvider);
    const run = jobs.create('a', input, provider);
    await tick();
    jobs.retryRecap('a', run.id, provider, input.apiKey, run.updatedAt);
    await tick();
    const saved = setup(askProvider, 'limit_reached', jobs.storage).get('a', run.id)!;
    expect(saved.recapAnalysis).toMatchObject({ status: 'failed', reason: 'http', httpStatus: 429 });
    expect(saved.result?.report.researchRecap).toEqual(notes);
    expect(JSON.stringify(saved)).not.toContain('private provider error');
  });

  it('aborts deleted runs and ignores late responses', async () => {
    let finish!: (value: WebExplainAnswer) => void;
    let active: AbortSignal | undefined;
    const jobs = setup(async (_, signal) => {
      active = signal;
      return new Promise(resolve => {
        finish = resolve;
      });
    });
    const run = jobs.create('a', input, provider);
    await tick();
    expect(jobs.remove('a', run.id)).toBe('deleted');
    expect(active?.aborted).toBe(true);
    finish({ answer: JSON.stringify(notes) });
    await tick();
    expect(jobs.get('a', run.id)).toBeUndefined();
    expect(jobs.storage.loadRuns()).toHaveLength(0);
  });

  it('limits concurrent reviews and never retries interrupted calls on restart', async () => {
    const analyze = vi.fn<NonNullable<WebRunner['analyzeFailure']>>(
      (_, signal) =>
        new Promise((_, reject) =>
          signal!.addEventListener('abort', () => reject(Error('interrupted')), { once: true }),
        ),
    );
    const jobs = setup(analyze, 'incomplete');
    const runs = [jobs.create('a', input, provider), jobs.create('a', input, provider)];
    await tick();
    expect(analyze).toHaveBeenCalledOnce();
    expect(runs.map(run => run.recapAnalysis?.status)).toEqual(['pending', 'pending']);
    const restarted = setup(analyze, 'incomplete', jobs.storage);
    expect(restarted.list('a').map(run => run.recapAnalysis?.status)).toEqual(['interrupted', 'interrupted']);
    await jobs.close();
    expect(runs.map(run => run.recapAnalysis?.status)).toEqual(['interrupted', 'interrupted']);
    expect(analyze).toHaveBeenCalledOnce();
  });

  it('saturates the review queue without blocking proofs or keeping a phantom pending request', async () => {
    const analyze = vi.fn<NonNullable<WebRunner['analyzeFailure']>>(
      (_, signal) =>
        new Promise((_, reject) =>
          signal!.addEventListener('abort', () => reject(Error('interrupted')), { once: true }),
        ),
    );
    const jobs = setup(analyze, 'incomplete');
    for (let i = 0; i < 7; i++) {
      const run = jobs.create('a', input, provider);
      await tick();
      expect(run.status).toBe('completed');
      expect(run.recapAnalysis?.status).toBe(i === 6 ? 'failed' : 'pending');
    }
    expect(analyze).toHaveBeenCalledOnce();
  });

  it('does not analyze accepted proofs or cancelled requests', async () => {
    const analyze = vi.fn();
    const jobs = setup(analyze, 'evaluated_passed');
    jobs.create('a', input, provider);
    const cancel = jobs.create('a', input, provider);
    jobs.cancel('a', cancel.id);
    await tick();
    expect(analyze).not.toHaveBeenCalled();
  });
});
