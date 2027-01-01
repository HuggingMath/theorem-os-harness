import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { WorkerCapacity, WorkerCapacityBusy } from '../apps/web/workerCapacity';
import { bootstrapLeanTask, LEAN_TASK_DECLARATIONS_MAX } from '../src/math/leanTask';
import { getLeanTaskEnvironment } from '../src/math/leanTaskEnvironment';
import { createWebService } from '../apps/web/server';
import { readWebConfig } from '../apps/web/config';
import type { WebRunner } from '../apps/web/runner';
import { projectLimits, webLimits, type WebSession } from '../apps/web/shared';
import {
  inspectStatement,
  leanDiagnosticStream,
  leanDiagnostics,
  precheckResult,
  PrecheckSuperseded,
  WebPrechecker,
  type WebPrecheckOutput,
} from '../apps/web/precheck';

// Captured from `lean --json` 4.33 in theorem-os-worker:local.
const leanOutput = [
  '{"caption":"","data":"declaration uses `sorry`","endPos":{"column":9,"line":1},"fileName":"/tmp/S.lean","isSilent":false,"keepFullRange":false,"kind":"hasSorry","pos":{"column":8,"line":1},"severity":"warning"}',
  '{"caption":"","data":"Unknown identifier `foo`","endPos":{"column":11,"line":3},"fileName":"/tmp/S.lean","isSilent":false,"keepFullRange":false,"kind":"lean.unknownIdentifier._namedError","pos":{"column":8,"line":3},"severity":"error"}',
  '{"caption":"","data":"1","endPos":{"column":5,"line":5},"fileName":"/tmp/S.lean","isSilent":false,"keepFullRange":false,"kind":"[anonymous]","pos":{"column":0,"line":5},"severity":"information"}',
  '{"caption":"","data":"Variable name `h` is not explicitly referenced.","endPos":{"column":12,"line":8},"fileName":"/tmp/S.lean","isSilent":false,"keepFullRange":false,"kind":"linter.unusedVariables","pos":{"column":11,"line":8},"severity":"warning"}',
].join('\n');
const ok = (output = '', exitCode: number | null = 0): WebPrecheckOutput => ({ output, exitCode, timedOut: false });
const sorry =
  '{"data":"declaration uses `sorry`","kind":"hasSorry","pos":{"column":8,"line":1},"severity":"warning"}\n';
const never = new AbortController().signal;

describe('statement structure, as bootstrapLeanTask sees it', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-precheck-'));
  afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
  // An existing directory makes bootstrapLeanTask stop right after its input checks, without writing anything.
  const bootstrapCode = (source: string) => {
    try {
      bootstrapLeanTask(root, { source, task: 'Prove it.' });
      return 'passed';
    } catch (error) {
      // A target name conflict appends the qualified name (`lean_task_target_name_ambiguous: X.a`); the editor shows the code.
      const text = (error as Error).message;
      return /^lean_task_/u.test(text) ? text.split(':')[0] : 'passed';
    }
  };
  const cases = [
    'theorem a : True := by sorry',
    '@[simp] private theorem a : True := trivial\nprotected lemma b : True := by sorry',
    'def a := 1',
    'example : True := trivial',
    'theorem a : True := trivial\nnamespace X\ntheorem a : True := by sorry\nend X',
    'theorem a : True := trivial\ntheorem a : True := by sorry',
    'def a := 1\nnamespace X\ntheorem a : True := by sorry\nend X',
    'def a := 1\nnamespace X\ndef a := 2\nend X\ntheorem b : True := by sorry',
    'theorem a : True := by\n  have lemma := 1\n  trivial',
    'theorem «a b» : True := trivial',
    'theorem a : True := by sorry\n-- lemma in a comment\n/- theorem -/',
    'theorem a : True := by\x07 sorry',
    'theorem a : True := by sorry -- \ud800',
    Array.from({ length: 257 }, (_, index) => `theorem t${index} : True := trivial`).join('\n'),
    Array.from({ length: LEAN_TASK_DECLARATIONS_MAX + 1 }, (_, index) => `theorem t${index} : True := trivial`).join(
      '\n',
    ),
  ];
  it.each(cases)('reports the same first code for %j', source => {
    const found = inspectStatement(source);
    expect(found[0]?.code ?? 'passed').toBe(bootstrapCode(source));
  });

  it('points at the offending declaration in Lean coordinates', () => {
    expect(inspectStatement('theorem a : True := trivial\nnamespace X\n  theorem a : True := by sorry\nend X')).toEqual(
      [
        { severity: 'error', code: 'lean_task_target_name_ambiguous', line: 1, column: 0, name: 'a' },
        { severity: 'error', code: 'lean_task_target_name_ambiguous', line: 3, column: 2, name: 'X.a' },
      ],
    );
    expect(inspectStatement('theorem a : True := trivial\n  theorem a : True := by sorry')).toEqual([
      { severity: 'error', code: 'lean_task_declaration_names_ambiguous', line: 2, column: 2, name: 'a' },
    ]);
    // Columns count code points, so the astral character before the control character counts once.
    expect(inspectStatement('theorem a : True := by sorry\n-- 𝔽\x07')[0]).toMatchObject({ line: 2, column: 4 });
  });
});

describe('Lean diagnostics', () => {
  it('turns sorry warnings into a count and drops output and silent messages', () => {
    const { diagnostics, sorries, errors } = leanDiagnostics(
      `${leanOutput}\nnot json\n{"severity":"error","isSilent":true,"data":"x","pos":{"line":1,"column":0}}`,
    );
    expect({ sorries, errors }).toEqual({ sorries: 1, errors: 1 });
    expect(diagnostics).toEqual([
      { severity: 'error', line: 3, column: 8, endLine: 3, endColumn: 11, message: 'Unknown identifier `foo`' },
      {
        severity: 'warning',
        line: 8,
        column: 11,
        endLine: 8,
        endColumn: 12,
        message: 'Variable name `h` is not explicitly referenced.',
      },
    ]);
  });
  it('caps message length and count', () => {
    const long = JSON.stringify({ severity: 'error', data: 'x'.repeat(5_000), pos: { line: 1, column: 0 } });
    const { diagnostics, errors } = leanDiagnostics(Array(60).fill(long).join('\n'));
    expect(errors).toBe(60);
    expect(diagnostics).toHaveLength(40);
    expect(diagnostics[0].message!.length).toBe(1_501);
  });
  it('retains late errors and sorry counts across split records, discarded output and a final unterminated line', () => {
    const stream = leanDiagnosticStream(new Set(['Demo/中.lean']));
    const warning = JSON.stringify({ severity: 'warning', pos: { line: 2, column: 1 }, data: 'unused' });
    const error = JSON.stringify({
      severity: 'error',
      fileName: '/tmp/Demo/中.lean',
      pos: { line: 3, column: 4 },
      data: '类型不匹配',
    });
    stream.write((warning + '\n').repeat(80));
    stream.write('not a diagnostic\n' + sorry.slice(0, 15));
    stream.write(sorry.slice(15) + sorry + error.slice(0, 10));
    stream.write(error.slice(10, 23));
    stream.write(error.slice(23));
    const result = stream.finish();
    expect(result).toMatchObject({ errors: 1, sorries: 2 });
    expect(result.diagnostics).toHaveLength(40);
    expect(result.diagnostics[0]).toMatchObject({ file: 'Demo/中.lean', line: 3, column: 4, message: '类型不匹配' });
  });
  it('names the status from the compile', () => {
    expect(precheckResult('standard', ok(leanOutput, 1), 2).status).toBe('errors');
    expect(precheckResult('standard', ok(sorry), 1)).toMatchObject({ status: 'ready', sorries: 1, targets: 1 });
    expect(precheckResult('standard', ok(''), 1).status).toBe('complete');
    // A crash with nothing to show (out of memory, a missing image) says nothing about the statement.
    expect(precheckResult('mathlib', ok('', 137), 1).status).toBe('unavailable');
    expect(precheckResult('mathlib', { output: '', exitCode: null, timedOut: true }, 1).status).toBe('timeout');
  });
  it('keeps project sorry locations ahead of noisy warnings but never displaces errors', () => {
    const fileName = '/tmp/Lib/Common.lean';
    const record = { fileName, severity: 'warning', pos: { line: 12, column: 8 } };
    const warning = JSON.stringify({ ...record, data: 'unused variable' });
    const hole = JSON.stringify({ ...record, data: 'declaration uses `sorry`', kind: 'hasSorry' });
    const error = JSON.stringify({ ...record, data: 'type mismatch', severity: 'error' });
    const output = `${warning}\n`.repeat(50) + `${hole}\n`.repeat(45) + error;
    const result = leanDiagnostics(output, new Set(['Lib/Common.lean']));
    expect(result.sorries).toBe(45);
    expect(result.diagnostics).toHaveLength(40);
    expect(result.diagnostics[0]).toMatchObject({ severity: 'error', message: 'type mismatch' });
    expect(result.diagnostics[1]).toMatchObject({
      file: 'Lib/Common.lean',
      line: 12,
      column: 8,
      message: 'declaration uses `sorry`',
    });
    expect(leanDiagnostics(hole)).toEqual({ diagnostics: [], errors: 0, sorries: 1 });
  });
});

describe('WebPrechecker', () => {
  const input = (source = 'theorem a : True := by sorry') => ({ environment: 'standard' as const, source });
  type Pending = { source: string; signal: AbortSignal; resolve(output: WebPrecheckOutput): void };
  const controlled = () => {
    const calls: Pending[] = [];
    const runner = (value: { source: string }, signal: AbortSignal) =>
      new Promise<WebPrecheckOutput>((resolve, reject) => {
        calls.push({ source: value.source, signal, resolve });
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    return { calls, runner };
  };

  it('shares Lean slots without reusing editor diagnostics as candidate verification', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, fairQueue: true });
    const candidate = {
      ...input('theorem answer : True := by trivial'),
      candidateTarget: { name: 'answer', expectedType: 'True' },
      dependencySources: [{ file: 'Base.lean', source: 'def base := 1' }],
    };
    const editor = checker.check('editor', candidate, never);
    const first = checker.verify(candidate, never);
    const second = checker.verifyQueued(candidate, never);
    expect(calls).toHaveLength(1);
    expect(checker.counts()).toMatchObject({ running: 1, queued: 2 });
    calls[0].resolve(ok());
    expect((await editor).status).toBe('complete');
    expect((await checker.check('other', candidate, never)).cached).toBe(true);
    expect(calls).toHaveLength(2);
    const receipt = { ...ok(), checkedTarget: 'answer' };
    calls[1].resolve(receipt);
    expect(await first).toEqual(receipt);
    expect(calls).toHaveLength(3);
    calls[2].resolve(ok('invalid', 1));
    expect((await second).exitCode).toBe(1);
    expect(checker.counts()).toEqual({ running: 0, queued: 0 });
  });

  it('bounds interactive checks and lets saved work wait through a pause even with a full queue', async () => {
    vi.useFakeTimers();
    let memory = 128;
    const capacity = new WorkerCapacity({ minAvailableGiB: 64 }, () => 'MemAvailable: ' + memory * 1024 ** 2 + ' kB');
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 2, fairQueue: true, queue: 2, capacity });
    try {
      capacity.start();
      const running = [checker.verify(input(), never), checker.verifyQueued(input(), never)];
      const next = checker.verify(input(), never);
      const editor = checker.check('editor', input(), never);
      await expect(checker.verify(input(), never)).rejects.toBeInstanceOf(WorkerCapacityBusy);
      const saved = checker.verifyQueued(input(), never);
      expect(checker.counts()).toMatchObject({ running: 2, queued: 3 });
      memory = 40;
      vi.advanceTimersByTime(2000);
      await expect(next).rejects.toBeInstanceOf(WorkerCapacityBusy);
      expect((await editor).status).toBe('busy');
      expect(calls.every(call => !call.signal.aborted)).toBe(true);
      calls.forEach(call => call.resolve(ok()));
      await Promise.all(running);
      await expect(checker.verify(input(), never)).rejects.toBeInstanceOf(WorkerCapacityBusy);
      expect(checker.counts()).toMatchObject({ running: 0, queued: 1 });
      memory = 128;
      await vi.advanceTimersByTimeAsync(4000);
      expect(calls).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(2000);
      expect(calls).toHaveLength(3);
      calls[2].resolve(ok());
      await saved;
      expect(checker.counts()).toEqual({ running: 0, queued: 0 });
    } finally {
      checker.close();
      capacity.close();
      vi.useRealTimers();
    }
  });

  it('keeps cancelled workers charged through exit and drops abandoned verification turns', async () => {
    const releases: Array<() => void> = [];
    const checker = new WebPrechecker(
      async () => {
        await new Promise<void>(resolve => releases.push(resolve));
        return ok();
      },
      { concurrency: 1 },
    );
    const active = new AbortController();
    const abandoned = new AbortController();
    const first = checker.verify(input(), active.signal);
    const second = checker.verifyQueued(input(), abandoned.signal);
    const last = checker.check('other', input(), never);
    active.abort();
    abandoned.abort();
    await expect(second).rejects.toBe(abandoned.signal.reason);
    expect(checker.counts()).toMatchObject({ running: 1, queued: 1 });
    expect(releases).toHaveLength(1);
    releases[0]();
    await expect(first).rejects.toBe(active.signal.reason);
    expect(releases).toHaveLength(2);
    const waiting = checker.verifyQueued(input(), never);
    checker.close();
    await expect(waiting).rejects.toMatchObject({ name: 'AbortError' });
    releases[1]();
    await expect(last).rejects.toBeInstanceOf(PrecheckSuperseded);
    expect(checker.counts()).toEqual({ running: 0, queued: 0 });
  });

  it('lets a different account use a free Lean slot while a third tab waits', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 4, fairQueue: true });
    const check = (owner: string, checkScope: string) =>
      checker.check(owner, { ...input('theorem ' + checkScope + ' : True := by sorry'), checkScope }, never);
    const pending = [check('a', 'first'), check('a', 'second'), check('a', 'third'), check('b', 'other')];
    expect(calls).toHaveLength(3);
    expect(calls[2].source).toContain('other');
    calls[0].resolve(ok(sorry));
    await pending[0];
    expect(calls[3].source).toContain('third');
    calls.slice(1).forEach(call => call.resolve(ok(sorry)));
    await Promise.all(pending);
    expect(checker.queueState()).toEqual({ running: 0, waiting: [] });
  });
  const tick = () => new Promise(resolve => setImmediate(resolve));

  it('answers structural failures without starting Lean', async () => {
    const { calls, runner } = controlled();
    const result = await new WebPrechecker(runner).check('a', input('def a := 1'), never);
    expect(result).toMatchObject({ status: 'invalid', targets: 0 });
    expect(calls).toHaveLength(0);
  });
  it('caches finished compiles per environment and source', async () => {
    let runs = 0;
    const checker = new WebPrechecker(async () => {
      runs++;
      return ok(sorry);
    });
    expect((await checker.check('a', input(), never)).cached).toBeUndefined();
    expect(await checker.check('b', input(), never)).toMatchObject({ status: 'ready', cached: true });
    await checker.check('a', { environment: 'mathlib', source: input().source }, never);
    expect(runs).toBe(2);
  });
  it('does not cache a timeout or an unavailable runner', async () => {
    let runs = 0;
    const checker = new WebPrechecker(async () => {
      runs++;
      if (runs === 1) throw new Error('docker missing');
      return { output: '', exitCode: null, timedOut: true };
    });
    expect((await checker.check('a', input(), never)).status).toBe('unavailable');
    expect((await checker.check('a', input(), never)).status).toBe('timeout');
    await checker.check('a', input(), never);
    expect(runs).toBe(3);
  });
  it('hands the same in-flight compile to the latest request in its editor scope', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 0 });
    const older = new AbortController();
    const first = checker.check('one', input(), older.signal);
    const superseded = expect(first).rejects.toBeInstanceOf(PrecheckSuperseded);
    const newer = checker.check('one', input(), never);
    older.abort();
    await superseded;
    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(false);
    calls[0].resolve(ok(sorry));
    expect(await newer).toMatchObject({ status: 'ready', targets: 1 });
    expect(await checker.check('two', input(), never)).toMatchObject({ cached: true, status: 'ready' });
    expect(checker.counts()).toEqual({ running: 0, queued: 0 });
  });
  it('hands off a queued retry without changing its slot and releases it on disconnect', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 1 });
    const active = checker.check('first', input(), never);
    const next = input('theorem next : True := by sorry');
    const first = checker.check('second', next, never);
    const before = checker.queueState();
    const closed = new AbortController();
    const superseded = expect(first).rejects.toBeInstanceOf(PrecheckSuperseded);
    const retry = checker.check('second', next, closed.signal);
    await superseded;
    expect(checker.queueState()).toEqual(before);
    const disconnected = expect(retry).rejects.toThrow('gone');
    closed.abort(new Error('gone'));
    await disconnected;
    expect(checker.counts()).toEqual({ running: 1, queued: 0 });
    calls[0].resolve(ok(sorry));
    await active;
    expect(calls).toHaveLength(1);
  });
  it('charges each retry to its owner and cancels the final reader on a rate-limited replacement', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { perMinute: 1 });
    const first = checker.check('first', input(), never);
    const superseded = expect(first).rejects.toBeInstanceOf(PrecheckSuperseded);
    expect((await checker.check('first', input(), never)).status).toBe('busy');
    await superseded;
    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(true);
  });
  it('lets a newer check from the same owner replace the older one', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner);
    const first = checker.check('a', input('theorem a : True := by sorry'), never);
    await tick();
    const second = checker.check('a', input('theorem b : True := by sorry'), never);
    await expect(first).rejects.toBeInstanceOf(PrecheckSuperseded);
    await tick();
    expect(calls).toHaveLength(2);
    expect(calls[0].signal.aborted).toBe(true);
    calls[1].resolve(ok(sorry));
    expect((await second).status).toBe('ready');
  });
  it('isolates editor scopes while keeping a shared owner rate limit', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 2, queue: 2, perMinute: 2, cache: 10 });
    const a = checker.check('owner', { ...input(), checkScope: 'tab-a' }, never);
    const b = checker.check('owner', { ...input('theorem b : True := by sorry'), checkScope: 'tab-b' }, never);
    expect(calls).toHaveLength(2);
    expect(calls.every(call => !call.signal.aborted)).toBe(true);
    expect(
      (await checker.check('owner', { ...input('theorem c : True := by sorry'), checkScope: 'tab-c' }, never)).status,
    ).toBe('busy');
    calls.forEach(call => call.resolve(ok(sorry)));
    expect((await a).status).toBe('ready');
    expect((await b).status).toBe('ready');
  });
  it('replaces only the same scope, even when the newer statement is structurally invalid', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner);
    const a = checker.check('owner', { ...input(), checkScope: 'tab-a' }, never);
    const b = checker.check('owner', { ...input(), checkScope: 'tab-b' }, never);
    const rejected = expect(a).rejects.toBeInstanceOf(PrecheckSuperseded);
    expect((await checker.check('owner', { ...input('def a := 1'), checkScope: 'tab-a' }, never)).status).toBe(
      'invalid',
    );
    await rejected;
    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(false);
    calls[0].resolve(ok(sorry));
    await b;
  });
  it('shares one check across simultaneous readers, even if the first one disconnects', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 0 });
    const gone = new AbortController();
    const original = checker.check('original', input(), gone.signal);
    const others = Array.from({ length: 100 }, (_, i) => checker.check('reader-' + i, input(), never));
    gone.abort(new Error('closed'));
    await expect(original).rejects.toThrow('closed');
    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(false);
    calls[0].resolve(ok(sorry));
    const results = await Promise.all(others);
    expect(results.every(result => result.status === 'ready')).toBe(true);
    expect(results[0].diagnostics).not.toBe(results[1].diagnostics);
    expect((await checker.check('later', input(), never)).cached).toBe(true);
    expect(checker.queueState()).toEqual({ running: 0, waiting: [] });
  });
  it('retires an abandoned shared queue entry and allows immediate retry of a failed check', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 1 });
    const first = checker.check('one', input(), never);
    const second = input('theorem other : True := by sorry');
    const a = new AbortController(),
      b = new AbortController();
    const queued = Promise.allSettled([
      checker.check('two', second, a.signal),
      checker.check('three', second, b.signal),
    ]);
    a.abort();
    expect(checker.queueState().waiting).toHaveLength(1);
    b.abort();
    expect((await queued).every(result => result.status === 'rejected')).toBe(true);
    expect(checker.queueState().waiting).toHaveLength(0);
    const retry = checker.check('two', second, never);
    calls[0].resolve(ok(sorry));
    await first;
    calls[1].resolve({ output: '', exitCode: null, timedOut: true });
    expect((await retry).status).toBe('timeout');
    const last = checker.check('three', second, never);
    calls[2].resolve(ok(sorry));
    expect((await last).status).toBe('ready');
  });
  it('keeps different phases and environments independent and reserves backlog for other accounts', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { fairQueue: true, concurrency: 1, queue: 3 });
    const work = [
      checker.check('one', input(), never),
      checker.check('one', { ...input(), checkScope: 'mathlib', environment: 'mathlib' }, never),
      checker.check('one', { ...input(), checkScope: 'later', review: 'stalled' }, never),
    ];
    const next = input('theorem waiting : True := by sorry');
    expect((await checker.check('one', { ...next, checkScope: 'four' }, never)).status).toBe('busy');
    work.push(checker.check('two', next, never));
    expect(checker.queueState().waiting).toHaveLength(3);
    const done = Promise.allSettled(work);
    checker.close();
    expect((await done).every(item => item.status === 'rejected')).toBe(true);
    expect(calls[0].signal.aborted).toBe(true);
    expect(checker.queueState()).toEqual({ running: 0, waiting: [] });
  });
  it('queues beyond the concurrency limit and reports busy beyond the queue', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 1, perMinute: 20, cache: 10 });
    const running = checker.check('a', input('theorem a : True := by sorry'), never);
    const queued = checker.check('b', input('theorem b : True := by sorry'), never);
    expect(await checker.check('c', input('theorem c : True := by sorry'), never)).toMatchObject({ status: 'busy' });
    await tick();
    expect(calls).toHaveLength(1);
    calls[0].resolve(ok(sorry));
    await running;
    await tick();
    expect(calls.map(call => call.source)).toEqual(['theorem a : True := by sorry', 'theorem b : True := by sorry']);
    calls[1].resolve(ok(''));
    expect((await queued).status).toBe('complete');
  });
  it('frees the slot when a queued or running check is abandoned', async () => {
    const { calls, runner } = controlled();
    const checker = new WebPrechecker(runner, { concurrency: 1, queue: 2, perMinute: 20, cache: 10 });
    const gone = new AbortController(),
      waiting = new AbortController();
    const running = checker.check('a', input('theorem a : True := by sorry'), gone.signal);
    const queued = checker.check('b', input('theorem b : True := by sorry'), waiting.signal);
    waiting.abort(new Error('tab closed'));
    await expect(queued).rejects.toThrow('tab closed');
    gone.abort(new Error('tab closed'));
    await expect(running).rejects.toThrow('tab closed');
    const next = checker.check('c', input('theorem c : True := by sorry'), never);
    await tick();
    expect(calls.map(call => call.source)).toEqual(['theorem a : True := by sorry', 'theorem c : True := by sorry']);
    calls[1].resolve(ok(sorry));
    expect((await next).status).toBe('ready');
  });
  it('limits compiles per owner per minute, cache hits excluded', async () => {
    const checker = new WebPrechecker(async () => ok(sorry), { concurrency: 2, queue: 2, perMinute: 2, cache: 10 });
    expect((await checker.check('a', input('theorem a : True := by sorry'), never)).status).toBe('ready');
    expect((await checker.check('a', input('theorem b : True := by sorry'), never)).status).toBe('ready');
    expect((await checker.check('a', input('theorem c : True := by sorry'), never)).status).toBe('busy');
    expect((await checker.check('a', input('theorem a : True := by sorry'), never)).cached).toBe(true);
    expect((await checker.check('b', input('theorem c : True := by sorry'), never)).status).toBe('ready');
  });
});

describe('POST /api/precheck', () => {
  const start = async (check?: WebRunner['check']) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-precheck-http-'));
    const reservation = net.createServer();
    await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = (reservation.address() as net.AddressInfo).port;
    await new Promise<void>(resolve => reservation.close(() => resolve()));
    const base = `http://127.0.0.1:${port}`;
    const runner: WebRunner = {
      readiness: async () => ({ ready: true, message: 'ready' }),
      run: async () => {},
      ...(check ? { check } : {}),
    };
    const service = createWebService(
      {
        ...readWebConfig({ THEOREMOS_WEB_PORT: String(port), THEOREMOS_WEB_PUBLIC_URL: base }),
        staticRoot: root,
        dataRoot: path.join(root, 'data'),
      },
      runner,
      { sample: null },
    );
    await new Promise<void>(resolve => service.server.listen(port, '127.0.0.1', resolve));
    const response = await fetch(`${base}/api/session`);
    const session = (await response.json()) as WebSession;
    const cookie = response.headers.get('set-cookie')!.split(';')[0];
    const post = (body: unknown, csrf = session.csrfToken, signal?: AbortSignal) =>
      fetch(`${base}/api/precheck`, {
        method: 'POST',
        signal,
        headers: { Cookie: cookie, 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    return {
      session,
      post,
      close: async () => {
        await service.close();
        fs.rmSync(root, { recursive: true, force: true });
      },
    };
  };
  const body = { environment: 'standard', source: 'theorem a : True := by sorry' };

  it('counts the target at the module and UTF-8 byte limits and never compiles oversized projects', async () => {
    const sizes: number[] = [];
    const service = await start(async input => {
      sizes.push(input.dependencySources!.length + 1);
      return ok();
    });
    try {
      const dependencies = Array.from({ length: projectLimits.modules - 1 }, (_, index) => ({
        file: `Item${index}.lean`,
        source: '',
      }));
      const project = { target: 'Main.lean', dependencies };
      const imports = dependencies.map((_, index) => `import Item${index}`).join('\n');
      const exact = await service.post({ source: imports, project });
      expect((await exact.json()).precheck).toMatchObject({ status: 'complete', modules: projectLimits.modules });
      dependencies.push({ file: 'Extra.lean', source: '' });
      expect((await service.post({ source: `${imports}\nimport Extra`, project })).status).toBe(400);

      const full = '--' + 'λ'.repeat((projectLimits.moduleBytes - 2) / 2);
      const single = { target: 'Main.lean', dependencies: [] };
      const tooLarge = await service.post({ source: full + ' ', project: single });
      expect((await tooLarge.json()).precheck.status).toBe('invalid');
      const modules = ['A', 'B', 'C', 'D'];
      const source = modules.map(name => `import ${name}`).join('\n');
      const remaining = projectLimits.bytes - 3 * projectLimits.moduleBytes - Buffer.byteLength(source);
      project.dependencies = modules.map(name => ({
        file: `${name}.lean`,
        source: name === 'D' ? '--' + ' '.repeat(remaining - 2) : full,
      }));
      expect((await (await service.post({ source, project })).json()).precheck.status).toBe('complete');
      const extraByte = await service.post({ source: source + ' ', project });
      expect((await extraByte.json()).precheck.status).toBe('invalid');
      expect(sizes).toEqual([projectLimits.modules, 5]);
    } finally {
      await service.close();
    }
  });

  it('checks a project with large dependencies and invalidates cached results on transitive edits', async () => {
    const seen: string[] = [];
    const service = await start(async input => {
      seen.push(input.sourceFile!);
      const base = input.dependencySources?.find(item => item.file === 'Demo/Base.lean');
      if (base?.source.startsWith('def')) return ok();
      const diagnostic = (severity: string) =>
        JSON.stringify({
          severity,
          fileName: 'Demo/Base.lean',
          pos: { line: 2, column: 7 },
          data: severity,
        });
      return ok((diagnostic('warning') + '\n').repeat(43) + diagnostic('error'), 1);
    });
    const input = {
      source: 'import Demo.Middle\ndef target := middle',
      project: {
        target: 'Demo/Solution.lean',
        lakefile: '[[require]]\nname = "unrelated-linter"',
        manifest: JSON.stringify({ packages: [{ name: 'unrelated-linter', rev: 'a'.repeat(40) }] }),
        dependencies: [
          { file: 'Demo/Middle.lean', source: 'import Demo.Base\ndef middle := base' },
          { file: 'Demo/Base.lean', source: 'def base := 2\n--' + 'x'.repeat(170_000) },
        ],
      },
    };
    try {
      expect((await (await service.post(input)).json()).precheck).toMatchObject({ status: 'complete', modules: 3 });
      expect((await (await service.post(input)).json()).precheck.cached).toBe(true);
      const reordered = {
        ...input,
        project: { ...input.project, dependencies: [...input.project.dependencies].reverse() },
      };
      expect((await (await service.post(reordered)).json()).precheck.cached).toBe(true);
      const incompatible = { ...reordered, project: { ...reordered.project, toolchain: 'mismatched' } };
      expect((await (await service.post(incompatible)).json()).precheck.status).toBe('invalid');
      expect(seen).toHaveLength(1);
      input.project.dependencies[1].source = '\ndef base := invalid';
      const changed = (await (await service.post(input)).json()).precheck;
      expect(changed.status).toBe('errors');
      expect(changed.diagnostics[0]).toMatchObject({ severity: 'error', file: 'Demo/Base.lean', line: 2 });
      expect(seen).toEqual(['Demo/Solution.lean', 'Demo/Solution.lean']);
    } finally {
      await service.close();
    }
  });

  it('distinguishes quoted dotted imports from nested modules', async () => {
    const service = await start(async () => ok());
    const project = {
      target: 'Main.lean',
      dependencies: [
        { file: 'A.B.lean', source: 'def direct := 1' },
        { file: 'A/B.lean', source: 'def nested := 2' },
      ],
    };
    try {
      const both = await service.post({ source: 'import «A.B»\nimport A.B', project });
      expect((await both.json()).precheck).toMatchObject({ status: 'complete', modules: 3 });
      const onlyNested = await service.post({ source: 'import A.B', project });
      expect((await onlyNested.json()).precheck.status).toBe('invalid');
    } finally {
      await service.close();
    }
  });

  it('rejects incompatible project snapshots, ambiguous paths and cycles before starting Lean', async () => {
    let compiles = 0;
    const service = await start(async () => {
      compiles++;
      return ok();
    });
    const source = 'import Demo.Base\nexample : True := trivial';
    const base = { file: 'Demo/Base.lean', source: 'def base := 2' };
    const project = { target: 'Demo/Main.lean', dependencies: [base] };
    try {
      for (const target of ['../Demo.lean', 'Mathlib/Basic.lean', 'a.b.lean', '.lake/Test.lean', 'lakefile.lean']) {
        expect((await service.post({ source, project: { ...project, target } })).status).toBe(400);
      }
      expect((await service.post({ source, project, environment: 'standard' })).status).toBe(400);
      expect((await service.post({ source, project, candidateTarget: { name: 'untrusted' } })).status).toBe(400);
      for (const change of [
        { dependencies: [base, base] },
        { dependencies: [{ ...base, source: 'import Demo.Main' }] },
        { dependencies: [base, { file: 'Unused.lean', source: '' }] },
        { toolchain: 'leanprover/lean4:v4.8.0' },
        { manifest: JSON.stringify({ packages: [{ name: 'mathlib', rev: 'missing' }] }) },
        { lakefile: '[[require]]\nname = "mathlib"\nrev = "v4.8.0"' },
        {
          lakefile: '[[require]]\nname = "mathlib"\nrev = "other-branch"',
          manifest: getLeanTaskEnvironment('mathlib').files['lake-manifest.json'],
        },
      ]) {
        const result = await service.post({ source, project: { ...project, ...change } });
        expect((await result.json()).precheck).toMatchObject({ status: 'invalid' });
      }
      expect(compiles).toBe(0);
    } finally {
      await service.close();
    }
  });

  it('is off when the runner cannot compile', async () => {
    const service = await start();
    try {
      expect(service.session.precheck).toBeUndefined();
      expect((await service.post(body)).status).toBe(503);
    } finally {
      await service.close();
    }
  });
  it('checks the statement for the session owner', async () => {
    const seen: string[] = [];
    const service = await start(async input => {
      seen.push(input.source);
      return { output: sorry, exitCode: 0, timedOut: false };
    });
    try {
      expect(service.session.precheck).toBe(true);
      expect((await service.post(body, '0'.repeat(64))).status).toBe(403);
      expect((await service.post({ ...body, environment: 'other' })).status).toBe(400);
      expect((await service.post({ ...body, source: 'x'.repeat(webLimits.maxSourceBytes + 1) })).status).toBe(400);
      expect((await service.post({ ...body, extra: true })).status).toBe(400);
      const response = await service.post(body);
      expect(response.status).toBe(200);
      expect((await response.json()).precheck).toMatchObject({
        status: 'ready',
        environment: 'standard',
        sorries: 1,
        targets: 1,
      });
      expect(seen).toEqual([body.source]);
    } finally {
      await service.close();
    }
  });
  it('uses the shared environment when omitted and retains an explicit legacy environment', async () => {
    const environments: string[] = [];
    const service = await start(async input => {
      environments.push(input.environment);
      return ok(sorry);
    });
    try {
      const shared = await service.post({ source: body.source });
      expect(shared.status).toBe(200);
      expect((await shared.json()).precheck).toMatchObject({ environment: 'mathlib', status: 'ready' });
      const legacy = await service.post(body);
      expect(legacy.status).toBe(200);
      expect((await legacy.json()).precheck).toMatchObject({ environment: 'standard', status: 'ready' });
      expect(environments).toEqual(['mathlib', 'standard']);
    } finally {
      await service.close();
    }
  });
  it('answers 409 to a check replaced by a newer one and stops the compile when the client leaves', async () => {
    const signals: AbortSignal[] = [];
    const service = await start(
      (input, signal) =>
        new Promise((resolve, reject) => {
          signals.push(signal);
          signal.addEventListener('abort', () => reject(signal.reason), { once: true });
          if (input.source.includes('fast')) resolve({ output: '', exitCode: 0, timedOut: false });
        }),
    );
    try {
      const first = service.post(body);
      await new Promise(resolve => setTimeout(resolve, 50));
      const second = await service.post({ ...body, source: 'theorem fast : True := trivial' });
      expect((await second.json()).precheck.status).toBe('complete');
      expect((await first).status).toBe(409);
      const leaving = new AbortController();
      const third = service
        .post({ ...body, source: 'theorem slow : True := by sorry' }, undefined, leaving.signal)
        .catch(() => undefined);
      await new Promise(resolve => setTimeout(resolve, 50));
      leaving.abort();
      await third;
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(signals.at(-1)!.aborted).toBe(true);
    } finally {
      await service.close();
    }
  });
});
