import { ProofWorkload } from '../apps/web/proofWorkload';
import type { WebRun } from '../apps/web/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkerCapacity } from '../apps/web/workerCapacity';
import { readWebConfig } from '../apps/web/config';
import { WebPrechecker, type WebPrecheckOutput } from '../apps/web/precheck';

describe('host pressure and worker dispatch', () => {
  let memory: number, cpu: number;
  let capacity: WorkerCapacity;
  const tick = (samples = 1) => vi.advanceTimersByTime(samples * 2000);
  beforeEach(() => {
    vi.useFakeTimers();
    memory = 120;
    cpu = 1;
    capacity = new WorkerCapacity({ minAvailableGiB: 64, maxCpuPressure: 80 }, file =>
      file === '/proc/meminfo'
        ? 'MemAvailable:   ' + memory * 1024 ** 2 + ' kB'
        : 'some avg10=' + cpu.toFixed(2) + ' avg60=0.0 avg300=0.0 total=0',
    );
    capacity.start();
  });
  afterEach(() => {
    capacity.close();
    vi.useRealTimers();
  });

  it('requires a continuous minute of fresh headroom on both sensors before lending', () => {
    capacity.close();
    memory = 150;
    capacity = new WorkerCapacity({ minAvailableGiB: 64, maxCpuPressure: 80, proofSpareSlot: true }, file =>
      file === '/proc/meminfo' ? 'MemAvailable: ' + memory * 1024 ** 2 + ' kB' : 'some avg10=' + cpu + ' avg60=0.0',
    );
    capacity.start();
    tick(29);
    expect(capacity.spareReady).toBe(false);
    cpu = 40;
    tick();
    cpu = 1;
    tick(30);
    expect(capacity.spareReady).toBe(false);
    tick();
    expect(capacity.spareReady).toBe(true);
    memory = 127;
    tick();
    expect(capacity.spareReady).toBe(false);
    memory = 150;
    tick(31);
    expect(capacity.spareReady).toBe(true);
    vi.setSystemTime(Date.now() + 12_000);
    expect(capacity.spareReady).toBe(false);
    tick();
    expect(capacity.spareReady).toBe(false);
    cpu = NaN;
    tick(40);
    expect(capacity.spareReady).toBe(false);
    expect(readWebConfig({})).toMatchObject({ proofSpareSlot: false, ownerWorkerLimit: 0 });
    expect(() => readWebConfig({ THEOREMOS_WEB_PROOF_SPARE_SLOT: '2' })).toThrow('THEOREMOS_WEB_PROOF_SPARE_SLOT');
    expect(() => readWebConfig({ THEOREMOS_WEB_OWNER_WORKER_LIMIT: '-1' })).toThrow('THEOREMOS_WEB_OWNER_WORKER_LIMIT');
  });

  it('learns bounded P90 from recent complete attempts and distinguishes silence from approval and slow work', () => {
    const completed = (minutes: number, i = 0) =>
      ({
        status: 'completed',
        timings: { preparing: new Date(i + 3600_000 - minutes * 60_000).toISOString() },
        finishedAt: new Date(i + 3600_000).toISOString(),
      }) as WebRun;
    const examples = Array.from({ length: 10 }, (_, i) => completed(15 + i, i));
    const load = new ProofWorkload([
      ...examples,
      { ...completed(50), planApproval: true },
      { ...completed(40), lastResume: 'previous' },
      { ...completed(55), status: 'cancelled' },
      { ...completed(60), timings: {} },
      completed(-1),
    ]);
    expect(load.status()).toMatchObject({ samples: 10, slowAfterSeconds: 23 * 60 });
    const running: WebRun = { ...examples[0], status: 'running' };
    load.start(running);
    tick(450);
    expect(load.status()).toMatchObject({ silent: 1, slow: 0, awaitingApproval: 0 });
    const progress = (event: string) => load.message(running, { type: 'progress', event, message: 'live' });
    progress('plan_approval_wait_started');
    tick(900);
    expect(load.status()).toMatchObject({ silent: 0, slow: 0, awaitingApproval: 1 });
    progress('plan_approval_wait_ended');
    expect(load.status()).toMatchObject({ silent: 0, slow: 1, awaitingApproval: 0 });
    load.finish(running);
    expect(load.status()).toMatchObject({ samples: 10, slow: 0 });
    expect(new ProofWorkload(examples.slice(1)).status().slowAfterSeconds).toBe(1800);
    expect(new ProofWorkload(Array.from({ length: 12 }, () => completed(250))).status().slowAfterSeconds).toBe(3600);
    const newest = Array.from({ length: 64 }, (_, i) => completed(3, 100 + i));
    expect(new ProofWorkload([...newest, ...examples]).status()).toMatchObject({ samples: 64, slowAfterSeconds: 900 });
  });

  it('reduces immediately and resumes in two steps after sustained relief', () => {
    expect(capacity.limit(4)).toBe(4);
    expect(capacity.limit(4, true)).toBe(Infinity);
    memory = 95;
    tick();
    expect(capacity.limit(4)).toBe(2);
    expect(capacity.limit(3)).toBe(2);
    memory = 63;
    tick();
    expect(capacity.limit(4, true)).toBe(0);
    memory = 128;
    tick(2);
    expect(capacity.paused).toBe(true);
    cpu = 80;
    tick();
    cpu = 0;
    tick(2);
    expect(capacity.paused).toBe(true);
    tick();
    expect(capacity.limit(4)).toBe(2);
    tick(3);
    expect(capacity.limit(4)).toBe(4);
    cpu = 60;
    tick();
    expect(capacity.limit(4)).toBe(2);
    cpu = 81;
    tick();
    expect(capacity.limit(4)).toBe(0);
    expect(capacity.status()).toEqual({ mode: 'paused', availableGiB: 128, cpuPressure: 81 });
  });
  it('uses bounded reduced slots with missing metrics and lets valid pressure override them', () => {
    cpu = NaN;
    tick();
    expect(capacity.limit(4)).toBe(2);
    memory = 50;
    tick();
    expect(capacity.limit(4)).toBe(0);
    const missing = new WorkerCapacity({ minAvailableGiB: 64 }, () => {
      throw new Error('no proc');
    });
    missing.start();
    expect(missing.limit(4)).toBe(2);
    missing.close();
  });
  it('leaves disabled deployments alone, validates bounds and stops sampling on close', () => {
    const read = vi.fn(() => '');
    const disabled = new WorkerCapacity(readWebConfig({}), read);
    disabled.start();
    tick();
    expect(read).not.toHaveBeenCalled();
    disabled.close();
    expect(() => readWebConfig({ THEOREMOS_WEB_MAX_CPU_PRESSURE: '101' })).toThrow('THEOREMOS_WEB_MAX_CPU_PRESSURE');
    expect(() => readWebConfig({ THEOREMOS_WEB_MIN_AVAILABLE_GIB: '-1' })).toThrow('THEOREMOS_WEB_MIN_AVAILABLE_GIB');
    capacity.close();
    cpu = 100;
    tick();
    expect(capacity.limit(4)).toBe(4);
  });
  it('returns busy to queued editors, still shares live checks and reuses their results', async () => {
    const releases: ((result: WebPrecheckOutput) => void)[] = [];
    const checker = new WebPrechecker(async () => new Promise<WebPrecheckOutput>(resolve => releases.push(resolve)), {
      concurrency: 1,
      capacity,
    });
    const check = (owner: string, name: string) =>
      checker.check(
        owner,
        { environment: 'standard', source: 'theorem ' + name + ' : True := by trivial' },
        new AbortController().signal,
      );
    const running = check('one', 'a'),
      queued = check('two', 'b');
    expect(checker.counts()).toMatchObject({ running: 1, queued: 1 });
    cpu = 92;
    tick();
    expect((await queued).status).toBe('busy');
    const joined = check('three', 'a');
    expect((await check('four', 'c')).status).toBe('busy');
    expect(checker.counts()).toMatchObject({ running: 1, queued: 0 });
    expect(releases).toHaveLength(1);
    releases[0]({ output: '', exitCode: 0, timedOut: false });
    expect((await running).status).toBe('complete');
    expect((await joined).status).toBe('complete');
    expect((await check('four', 'a')).cached).toBe(true);
    expect(checker.counts()).toEqual({ running: 0, queued: 0 });
    checker.close();
  });
});
