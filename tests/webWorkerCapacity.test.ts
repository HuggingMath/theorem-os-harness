import fs from 'node:fs';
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
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('uses the smallest disk reserve and reopens each level only after sustained recovery', () => {
    capacity.close();
    const disk = fs.statfsSync('/');
    const free = new Map([
      ['/', 80],
      ['.', 400],
      ['..', 400],
      [process.cwd(), 2],
    ]);
    vi.spyOn(fs, 'statfsSync').mockImplementation(directory => ({
      ...disk,
      bsize: 4096,
      bavail: (free.get(String(directory))! * 1024 ** 3) / 4096,
    }));
    const limits = {
      dataRoot: process.cwd(),
      workerScratchRoot: '.',
      workerRecoveryRoot: '..',
      minRootFreeGiB: 40,
      minScratchFreeGiB: 200,
      minAvailableGiB: 64,
      maxCpuPressure: 80,
      proofSpareSlot: true,
      precheckBurstConcurrency: 8,
      generationBurstSlots: 2,
    };
    capacity = new WorkerCapacity(limits, file =>
      file === '/proc/meminfo' ? 'MemAvailable: 150994944 kB' : 'some avg10=0.00 avg60=0.0',
    );
    const generation = capacity.shareGenerationSlots(2, () => 0, vi.fn())!;
    capacity.start();
    tick(30);
    expect(capacity.spareReady).toBe(true);
    expect(capacity.precheckBurstLimit).toBe(8);
    expect(generation.limit()).toBe(4);
    free.set('..', 300);
    tick();
    expect(capacity.status()).toMatchObject({
      mode: 'normal',
      disk: { volume: 'recovery', minimumGiB: 200, availableGiB: 300 },
    });
    expect(capacity.spareReady).toBe(false);
    expect(capacity.precheckBurstLimit).toBe(0);
    expect(generation.limit()).toBe(2);
    free.set('.', 200);
    tick();
    expect(capacity.limit(4)).toBe(2);
    expect(capacity.status().disk?.volume).toBe('scratch');
    free.set('/', 39.99);
    tick();
    expect(capacity.limit(4, true)).toBe(0);
    expect(capacity.status().disk?.volume).toBe('root');
    free.set('/', 80);
    free.set('.', 400);
    free.set('..', 400);
    tick(2);
    expect(capacity.paused).toBe(true);
    free.set(process.cwd(), 0.99);
    tick();
    expect(capacity.status()).toMatchObject({ mode: 'paused', disk: { volume: 'data', minimumGiB: 1 } });
    free.set(process.cwd(), 2);
    tick(2);
    expect(capacity.limit(4)).toBe(0);
    tick();
    expect(capacity.limit(4)).toBe(2);
    tick(3);
    expect(capacity.limit(4)).toBe(4);
    tick(24);
    expect(capacity.spareReady).toBe(false);
    tick();
    expect(capacity.spareReady).toBe(true);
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
    expect(readWebConfig({}).proofQueueSpareMinutes).toBe(0);
    expect(readWebConfig({ THEOREMOS_WEB_PROOF_QUEUE_SPARE_MINUTES: '5' }).proofQueueSpareMinutes).toBe(5);
    expect(() => readWebConfig({ THEOREMOS_WEB_PROOF_QUEUE_SPARE_MINUTES: '61' })).toThrow(
      'THEOREMOS_WEB_PROOF_QUEUE_SPARE_MINUTES',
    );
    expect(readWebConfig({ THEOREMOS_WEB_PROOF_SPARE_SLOT: '1' })).toMatchObject({
      proofSpareSlot: true,
      proofApprovalSpare: false,
    });
    expect(readWebConfig({ THEOREMOS_WEB_PROOF_SPARE_SLOT: '2' })).toMatchObject({
      proofSpareSlot: true,
      proofApprovalSpare: true,
    });
    expect(() => readWebConfig({ THEOREMOS_WEB_PROOF_SPARE_SLOT: '3' })).toThrow('THEOREMOS_WEB_PROOF_SPARE_SLOT');
    expect(() => readWebConfig({ THEOREMOS_WEB_OWNER_WORKER_LIMIT: '-1' })).toThrow('THEOREMOS_WEB_OWNER_WORKER_LIMIT');
  });

  it.each([
    { resource: 'io', variable: 'THEOREMOS_WEB_MAX_IO_PRESSURE', reading: 'ioPressure', limit: 40 },
    { resource: 'memory', variable: 'THEOREMOS_WEB_MAX_MEMORY_PRESSURE', reading: 'memoryPressure', limit: 20 },
  ])('uses full $resource stalls even when no other guard is enabled', ({ resource, variable, reading, limit }) => {
    capacity.close();
    let full = 0;
    const read = vi.fn((_file: string) => 'some avg10=96.00 avg60=30.00\nfull avg10=' + full + ' avg60=0.00');
    capacity = new WorkerCapacity(readWebConfig({ [variable]: String(limit) }), read);
    capacity.start();
    expect(read.mock.calls).toEqual([['/proc/pressure/' + resource]]);
    expect(capacity.status()).toMatchObject({ mode: 'normal', [reading]: 0 });
    full = limit * 0.75;
    tick();
    expect(capacity.limit(4)).toBe(2);
    full = limit;
    tick();
    expect(capacity.status()).toMatchObject({ mode: 'paused', [reading]: limit });
    full = 0;
    tick(2);
    expect(capacity.paused).toBe(true);
    tick();
    expect(capacity.limit(4)).toBe(2);
    tick(3);
    expect(capacity.limit(4)).toBe(4);
    expect(() => readWebConfig({ [variable]: '101' })).toThrow(variable);
    expect(() => readWebConfig({ [variable]: '-1' })).toThrow(variable);
  });

  it('honors a full stall on either sensor when the other reading is unavailable', () => {
    capacity.close();
    let io = 'some avg10=0.00 avg60=0.00';
    let reclaim = 0;
    capacity = new WorkerCapacity({ maxIoPressure: 40, maxMemoryPressure: 20 }, file =>
      file === '/proc/pressure/io' ? io : 'full avg10=' + reclaim + ' avg60=0.00',
    );
    capacity.start();
    expect(capacity.limit(4)).toBe(2);
    reclaim = 20;
    tick();
    expect(capacity.paused).toBe(true);
    io = 'full avg10=40.00 avg60=0.00';
    reclaim = 101;
    tick(4);
    expect(capacity.paused).toBe(true);
    expect(capacity.status().memoryPressure).toBeUndefined();
    io = 'full avg10=0.00 avg60=0.00';
    tick(6);
    expect(capacity.limit(4)).toBe(2);
  });

  it('resets spare eligibility on moderate I/O and memory stalls without closing ordinary slots', () => {
    capacity.close();
    const samples: Record<string, string> = {
      '/proc/meminfo': 'MemAvailable: ' + 150 * 1024 ** 2 + ' kB',
      '/proc/pressure/cpu': 'some avg10=2.00 avg60=0.00',
      '/proc/pressure/io': 'full avg10=0.00 avg60=0.00',
      '/proc/pressure/memory': 'full avg10=0.00 avg60=0.00',
    };
    capacity = new WorkerCapacity(
      { minAvailableGiB: 64, maxCpuPressure: 80, maxIoPressure: 40, maxMemoryPressure: 20, proofSpareSlot: true },
      file => samples[file],
    );
    capacity.start();
    tick(30);
    expect(capacity.spareReady).toBe(true);
    for (const [resource, value] of [
      ['io', 20],
      ['memory', 10],
    ] as const) {
      const file = '/proc/pressure/' + resource;
      samples[file] = 'full avg10=' + value + ' avg60=0.00';
      tick();
      expect(capacity.limit(4)).toBe(4);
      expect(capacity.spareReady).toBe(false);
      samples[file] = 'full avg10=0.00 avg60=0.00';
      tick(30);
      expect(capacity.spareReady).toBe(false);
      tick();
      expect(capacity.spareReady).toBe(true);
    }
  });

  describe('elastic Lean prechecks', () => {
    const pending: Array<(output: WebPrecheckOutput) => void> = [];
    const done = { output: '', exitCode: 0, timedOut: false };
    const create = (fairQueue = true, queue?: number) =>
      new WebPrechecker(() => new Promise<WebPrecheckOutput>(resolve => pending.push(resolve)), {
        concurrency: 4,
        capacity,
        fairQueue,
        queue,
      });
    const submit = (checker: WebPrechecker, id: number, owner = 'user' + id) =>
      checker.check(
        owner,
        { environment: 'standard', source: 'theorem demo' + id + ' : True := by trivial', checkScope: 'scope' + id },
        new AbortController().signal,
      );
    beforeEach(() => {
      capacity.close();
      pending.length = 0;
      memory = 160;
      capacity = new WorkerCapacity({ minAvailableGiB: 64, maxCpuPressure: 80, precheckBurstConcurrency: 8 }, file =>
        file === '/proc/meminfo' ? 'MemAvailable: ' + memory * 1024 ** 2 + ' kB' : 'some avg10=' + cpu + ' avg60=0.00',
      );
      capacity.start();
    });

    it('wakes queued checks after a minute and drains excess workers before admitting another', async () => {
      const checker = create();
      const checks = Array.from({ length: 10 }, (_, i) => submit(checker, i));
      tick(29);
      expect(checker.counts()).toMatchObject({ running: 4, queued: 6, slots: 4 });
      expect((await submit(checker, 50)).status).toBe('busy');
      tick();
      expect(capacity.spareReady).toBe(false);
      expect(checker.counts()).toMatchObject({ running: 8, queued: 2, slots: 8 });
      for (let i = 10; i < 16; i++) checks.push(submit(checker, i));
      expect((await submit(checker, 16)).status).toBe('busy');
      expect(checker.counts()).toMatchObject({ running: 8, queued: 8 });
      cpu = 40;
      tick();
      expect(checker.counts()).toMatchObject({ running: 8, slots: 4 });
      pending.slice(0, 4).forEach(release => release(done));
      await Promise.all(checks.slice(0, 4));
      expect(pending).toHaveLength(8);
      pending[4](done);
      await checks[4];
      expect(pending).toHaveLength(9);
      cpu = 60;
      tick();
      expect(checker.counts()).toMatchObject({ running: 4, queued: 7, slots: 2 });
      cpu = 80;
      tick();
      expect(checker.counts()).toEqual({ running: 4, queued: 0, slots: 0 });
      pending.slice(5).forEach(release => release(done));
      const results = await Promise.all(checks);
      expect(results.filter(r => r.status === 'complete')).toHaveLength(9);
      expect(results.filter(r => r.status === 'busy')).toHaveLength(7);
      checker.close();
    });

    it('respects fair scheduling, explicit queue caps, and stale samples', async () => {
      tick(30);
      const bounded = create(true, 0);
      const checks = [submit(bounded, 0, 'one'), submit(bounded, 1, 'one')];
      expect((await submit(bounded, 2, 'one')).status).toBe('busy');
      for (let i = 3; i < 9; i++) checks.push(submit(bounded, i));
      expect((await submit(bounded, 9)).status).toBe('busy');
      const plain = create(false, 0);
      for (let i = 10; i < 14; i++) checks.push(submit(plain, i));
      expect((await submit(plain, 14)).status).toBe('busy');
      expect(pending).toHaveLength(12);
      vi.setSystemTime(Date.now() + 5000);
      expect(bounded.counts()).toMatchObject({ slots: 4 });
      pending.forEach(release => release(done));
      await Promise.all(checks);
      bounded.close();
      plain.close();
    });

    it('requires explicit opt-in and both baseline sensors', () => {
      expect(readWebConfig({}).precheckBurstConcurrency).toBe(0);
      expect(readWebConfig({ THEOREMOS_WEB_PRECHECK_BURST_CONCURRENCY: '8' }).precheckBurstConcurrency).toBe(8);
      expect(() => readWebConfig({ THEOREMOS_WEB_PRECHECK_BURST_CONCURRENCY: '9' })).toThrow(
        'THEOREMOS_WEB_PRECHECK_BURST_CONCURRENCY',
      );
      capacity.close();
      capacity = new WorkerCapacity(
        { maxCpuPressure: 80, precheckBurstConcurrency: 8 },
        () => 'some avg10=0.00 avg60=0.00',
      );
      capacity.start();
      tick(35);
      expect(capacity.precheckBurstLimit).toBe(0);
    });
  });

  it('requires explicit generation slots and recent headroom, with a hard cap of eight per queue', () => {
    expect(readWebConfig({}).generationBurstSlots).toBe(0);
    expect(readWebConfig({ THEOREMOS_WEB_GENERATION_BURST_SLOTS: '2' }).generationBurstSlots).toBe(2);
    expect(() => readWebConfig({ THEOREMOS_WEB_GENERATION_BURST_SLOTS: '3' })).toThrow(
      'THEOREMOS_WEB_GENERATION_BURST_SLOTS',
    );
    const wake = vi.fn();
    expect(capacity.shareGenerationSlots(1, () => 0, wake)).toBeUndefined();
    const unlimited = new WorkerCapacity({ generationBurstSlots: 2, unlimitedJobSlots: true });
    expect(unlimited.shareGenerationSlots(1, () => 0, wake)).toBeUndefined();
    capacity.close();
    capacity = new WorkerCapacity({ generationBurstSlots: 2, minAvailableGiB: 64, maxCpuPressure: 80 }, file =>
      file === '/proc/meminfo' ? 'MemAvailable: ' + 150 * 1024 ** 2 + ' kB' : 'some avg10=0.25 avg60=0.0',
    );
    const large = capacity.shareGenerationSlots(7, () => 7, wake)!;
    capacity.start();
    tick(30);
    expect(large.limit()).toBe(8);
    vi.setSystemTime(Date.now() + 5000);
    expect(large.limit()).toBe(7);
    tick();
    expect(large.limit()).toBe(7);
    expect(capacity.spareReady).toBe(false);
  });

  it('forecasts queue ranges from matching complete attempts and stops at unknown service times', () => {
    const completed = (minutes: number) =>
      ({
        status: 'completed',
        environment: 'mathlib',
        timings: { preparing: new Date(0).toISOString() },
        finishedAt: new Date(minutes * 60_000).toISOString(),
      }) as WebRun;
    const samples = Array.from({ length: 12 }, (_, i) => completed(i < 6 ? 6 : 14));
    const running = { ...samples[0], status: 'running' } as WebRun;
    const queue = Array.from({ length: 4 }, () => ({
      run: { ...running, status: 'queued' } as WebRun,
      spareAfter: Infinity,
    }));
    queue[2].run.environment = 'standard';
    const history = new ProofWorkload([
      ...samples,
      ...Array.from({ length: 9 }, () => ({ ...completed(2), environment: 'standard' as const })),
    ]);
    history.start(running);
    history.start({ ...running });
    tick(60);
    const waits = history.queueWaits(queue, 2);
    expect(waits.get(queue[0].run)).toEqual({ low: 4, high: 12 });
    expect(waits.get(queue[1].run)).toEqual({ low: 4, high: 12 });
    expect(waits.get(queue[2].run)).toEqual({ low: 10, high: 26 });
    expect(waits.has(queue[3].run)).toBe(false);
    expect(history.queueWaits(queue, 0).size).toBe(0);
    expect(history.queueWaits(queue, 3).size).toBe(0);
    history.message(running, { type: 'progress', event: 'plan_approval_wait_started', message: 'waiting' });
    expect(history.queueWaits(queue, 2).size).toBe(0);
    history.message(running, { type: 'progress', event: 'plan_approval_wait_ended', message: 'continued' });
    tick(140);
    expect(history.queueWaits(queue, 2).size).toBe(0);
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
