import fs from 'node:fs';
import { workerDiskReserve, type WorkerDiskLimits } from './operations';
import { OwnerBudget } from './ownerSlots';
import type { WebConfig } from './config';

export class WorkerCapacityBusy extends Error {}

type Mode = 'normal' | 'reduced' | 'paused';
type Limits = WorkerDiskLimits &
  Pick<
    WebConfig,
    | 'dataRoot'
    | 'minAvailableGiB'
    | 'maxCpuPressure'
    | 'maxIoPressure'
    | 'maxMemoryPressure'
    | 'proofSpareSlot'
    | 'proofApprovalSpare'
    | 'precheckBurstConcurrency'
    | 'generationBurstSlots'
    | 'ownerWorkerLimit'
    | 'unlimitedJobSlots'
  >;

type GenerationQueue = { borrowed: () => number; wake: () => void };
export type GenerationBurst = { limit: () => number; released: () => void };

/** All worker queues use the same host sample. Only future dispatches are constrained. */
export class WorkerCapacity {
  private mode: Mode = 'normal';
  readonly owners?: OwnerBudget;
  private readonly generationQueues = new Set<GenerationQueue>();
  private spareSince?: number;
  private sampledAt = 0;
  private betterSamples = 0;
  private readonly listeners: (() => void)[] = [];
  private readonly spareListeners: (() => void)[] = [];
  private timer?: ReturnType<typeof setInterval>;
  private availableGiB?: number;
  private cpuPressure?: number;
  private ioPressure?: number;
  private memoryPressure?: number;
  private disk?: ReturnType<typeof workerDiskReserve>;

  private get diskEnabled() {
    return this.limits.minRootFreeGiB || this.limits.minScratchFreeGiB;
  }

  constructor(
    private readonly limits: Limits,
    private readonly read = (file: string) => fs.readFileSync(file, 'utf8'),
  ) {
    if (limits.ownerWorkerLimit && !limits.unlimitedJobSlots) this.owners = new OwnerBudget(limits.ownerWorkerLimit);
  }

  // A temporary slot needs fresh evidence from all enabled sensors throughout a full minute.
  private get headroomReady() {
    const now = Date.now();
    return (
      this.mode === 'normal' &&
      this.spareSince !== undefined &&
      this.sampledAt - this.spareSince >= 60_000 &&
      now >= this.sampledAt &&
      now - this.sampledAt < 5_000
    );
  }

  get spareReady() {
    return !!this.limits.proofSpareSlot && this.headroomReady;
  }

  get proofSpareLimit() {
    if (!this.spareReady) return 0;
    return this.limits.proofApprovalSpare ? 2 : 1;
  }

  get precheckBurstLimit() {
    if (!this.limits.precheckBurstConcurrency) return;
    return this.headroomReady ? this.limits.precheckBurstConcurrency : 0;
  }

  private borrowedSlots(except?: GenerationQueue) {
    let total = 0;
    for (const queue of this.generationQueues) if (queue !== except) total += queue.borrowed();
    return total;
  }

  /** Formalization generation and explanation share only the extra slots. Count workers until they exit. */
  shareGenerationSlots(base: number, running: () => number, wake: () => void): GenerationBurst | undefined {
    const slots = this.limits.generationBurstSlots;
    if (!slots || this.limits.unlimitedJobSlots || base <= 0 || base >= 8) return;
    const queue = { borrowed: () => Math.max(0, running() - base), wake };
    this.generationQueues.add(queue);
    return {
      limit: () => {
        if (!this.headroomReady) return this.limit(base);
        return Math.min(8, base + slots - this.borrowedSlots(queue));
      },
      released: () => {
        // Called after decrementing the live count. Give the other queue first use of a returned slot.
        if (running() < base || !this.headroomReady) return;
        for (const other of this.generationQueues) if (other !== queue) queueMicrotask(other.wake);
      },
    };
  }

  private recordHeadroom(now: number, lowPressure: boolean) {
    const { minAvailableGiB: memory, maxCpuPressure: cpu } = this.limits;
    if (now < this.sampledAt || now - this.sampledAt >= 5_000) this.spareSince = undefined;
    this.sampledAt = now;
    if (memory && cpu && this.availableGiB !== undefined && this.availableGiB >= 2 * memory && lowPressure) {
      this.spareSince ??= now;
    } else this.spareSince = undefined;
  }

  get paused() {
    return this.mode === 'paused';
  }

  status() {
    const { mode, availableGiB, cpuPressure, ioPressure, memoryPressure, disk } = this;
    const generationBurst = this.generationQueues.size
      ? { slots: this.headroomReady ? this.limits.generationBurstSlots : 0, inUse: this.borrowedSlots() }
      : undefined;
    return {
      mode,
      availableGiB,
      cpuPressure,
      ioPressure,
      memoryPressure,
      ...(disk && { disk }),
      ...(generationBurst && { generationBurst }),
    };
  }

  limit(concurrency: number, unlimited = false) {
    if (this.paused) return 0;
    if (this.mode === 'reduced') return Math.ceil(concurrency / 2);
    return unlimited ? Infinity : concurrency;
  }

  onChange(dispatch: () => void) {
    this.listeners.push(dispatch);
  }

  /** Recheck timed proof admissions on fresh samples without waking the other queues. */
  onSpareSample(dispatch: () => void) {
    this.spareListeners.push(dispatch);
  }

  private metric(file: string, pattern: RegExp) {
    try {
      const value = Number(pattern.exec(this.read(file))?.[1]);
      if (Number.isFinite(value)) return value;
    } catch {
      // Missing Linux metrics lower concurrency without locking users out indefinitely.
    }
  }

  private pressure(resource: 'cpu' | 'io' | 'memory', limit?: number) {
    if (!limit) return;
    // CPU contention uses runnable tasks. For I/O and reclaim, require a system-wide stall.
    const pattern = resource === 'cpu' ? /^some avg10=(\d+(?:\.\d+)?)\s/m : /^full avg10=(\d+(?:\.\d+)?)\s/m;
    const value = this.metric('/proc/pressure/' + resource, pattern);
    if (value !== undefined && value <= 100) return value;
  }

  private sample(): Mode {
    const { minAvailableGiB: memory, maxCpuPressure, maxIoPressure, maxMemoryPressure } = this.limits;
    if (memory) {
      const kib = this.metric('/proc/meminfo', /^MemAvailable:\s+(\d+)\s+kB$/m);
      this.availableGiB = kib === undefined ? undefined : kib / 1024 ** 2;
    }
    this.cpuPressure = this.pressure('cpu', maxCpuPressure);
    this.ioPressure = this.pressure('io', maxIoPressure);
    this.memoryPressure = this.pressure('memory', maxMemoryPressure);
    this.disk = this.diskEnabled ? workerDiskReserve(this.limits, this.limits.dataRoot) : undefined;
    const diskRatio = this.disk?.ratio ?? Infinity;
    const pressures = [
      [maxCpuPressure, this.cpuPressure],
      [maxIoPressure, this.ioPressure],
      [maxMemoryPressure, this.memoryPressure],
    ] as const;
    const below = (fraction: number) =>
      pressures.every(([limit, value]) => !limit || (value !== undefined && value < limit * fraction));
    if (this.limits.proofSpareSlot || this.limits.precheckBurstConcurrency || this.generationQueues.size)
      this.recordHeadroom(Date.now(), diskRatio >= 2 && below(0.5));
    if (
      diskRatio < 1 ||
      (memory && this.availableGiB !== undefined && this.availableGiB < memory) ||
      pressures.some(([limit, value]) => limit && value !== undefined && value >= limit)
    )
      return 'paused';
    if (
      diskRatio < 1.5 ||
      (memory && (this.availableGiB === undefined || this.availableGiB < memory * 1.5)) ||
      !below(0.75)
    )
      return 'reduced';
    return 'normal';
  }

  private refresh() {
    const wasReady = this.headroomReady;
    const next = this.sample();
    if (next === this.mode) {
      this.betterSamples = 0;
      // A full minute of headroom can open slots without changing the pressure mode.
      if ((this.limits.precheckBurstConcurrency || this.generationQueues.size) && this.headroomReady !== wasReady)
        this.notify();
      else if (this.spareReady) this.notify(this.spareListeners);
      return;
    }
    const improving = this.paused || next === 'normal';
    if (improving && ++this.betterSamples < 3) return;
    // Shed load immediately. Reopen one level at a time to avoid a burst after a brief lull.
    this.mode = this.paused ? 'reduced' : next;
    this.betterSamples = 0;
    console.info('[web_worker_capacity]', this.mode);
    this.notify();
  }

  private notify(listeners = this.listeners) {
    for (const dispatch of listeners) {
      try {
        dispatch();
      } catch {
        console.error('[web_worker_capacity] queue dispatch failed');
      }
    }
  }

  start() {
    const { minAvailableGiB, maxCpuPressure, maxIoPressure, maxMemoryPressure } = this.limits;
    if (this.timer || !(this.diskEnabled || minAvailableGiB || maxCpuPressure || maxIoPressure || maxMemoryPressure))
      return;
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 2000).unref();
  }

  close() {
    this.spareSince = undefined;
    clearInterval(this.timer);
    this.listeners.length = 0;
    this.spareListeners.length = 0;
    this.generationQueues.clear();
  }
}

export function workerLimit(
  limits: { concurrency: number; unlimitedJobSlots?: boolean; capacity?: WorkerCapacity },
  capacity = limits.capacity,
) {
  if (capacity) return capacity.limit(limits.concurrency, limits.unlimitedJobSlots);
  return limits.unlimitedJobSlots ? Infinity : limits.concurrency;
}
