import fs from 'node:fs';
import { OwnerBudget } from './ownerSlots';
import type { WebConfig } from './config';

type Mode = 'normal' | 'reduced' | 'paused';
type Limits = Pick<
  WebConfig,
  'minAvailableGiB' | 'maxCpuPressure' | 'proofSpareSlot' | 'ownerWorkerLimit' | 'unlimitedJobSlots'
>;

/** All worker queues use the same host sample. Only future dispatches are constrained. */
export class WorkerCapacity {
  private mode: Mode = 'normal';
  readonly owners?: OwnerBudget;
  private spareSince?: number;
  private sampledAt = 0;
  private betterSamples = 0;
  private readonly listeners: (() => void)[] = [];
  private timer?: ReturnType<typeof setInterval>;
  private availableGiB?: number;
  private cpuPressure?: number;

  constructor(
    private readonly limits: Limits,
    private readonly read = (file: string) => fs.readFileSync(file, 'utf8'),
  ) {
    if (limits.ownerWorkerLimit && !limits.unlimitedJobSlots) this.owners = new OwnerBudget(limits.ownerWorkerLimit);
  }

  // A temporary slot needs fresh evidence from both sensors throughout a full minute.
  get spareReady() {
    const now = Date.now();
    return (
      this.mode === 'normal' &&
      this.spareSince !== undefined &&
      now - this.spareSince >= 60_000 &&
      now >= this.sampledAt &&
      now - this.sampledAt < 5_000
    );
  }

  private recordHeadroom(now: number) {
    const { minAvailableGiB: memory, maxCpuPressure: cpu } = this.limits;
    if (now < this.sampledAt || now - this.sampledAt >= 5_000) this.spareSince = undefined;
    this.sampledAt = now;
    if (
      memory &&
      cpu &&
      this.availableGiB !== undefined &&
      this.availableGiB >= 2 * memory &&
      this.cpuPressure !== undefined &&
      this.cpuPressure < cpu / 2
    ) {
      this.spareSince ??= now;
    } else this.spareSince = undefined;
  }

  get paused() {
    return this.mode === 'paused';
  }

  status() {
    return { mode: this.mode, availableGiB: this.availableGiB, cpuPressure: this.cpuPressure };
  }

  limit(concurrency: number, unlimited = false) {
    if (this.paused) return 0;
    if (this.mode === 'reduced') return Math.ceil(concurrency / 2);
    return unlimited ? Infinity : concurrency;
  }

  onChange(dispatch: () => void) {
    this.listeners.push(dispatch);
  }

  private metric(file: string, pattern: RegExp) {
    try {
      const value = Number(pattern.exec(this.read(file))?.[1]);
      if (Number.isFinite(value)) return value;
    } catch {
      // Missing Linux metrics lower concurrency without locking users out indefinitely.
    }
  }

  private sample(): Mode {
    const { minAvailableGiB: memory, maxCpuPressure: cpu } = this.limits;
    if (memory) {
      const kib = this.metric('/proc/meminfo', /^MemAvailable:\s+(\d+)\s+kB$/m);
      this.availableGiB = kib === undefined ? undefined : kib / 1024 ** 2;
    }
    if (cpu) {
      this.cpuPressure = this.metric('/proc/pressure/cpu', /^some avg10=(\d+(?:\.\d+)?)\s/m);
      if (this.cpuPressure !== undefined && this.cpuPressure > 100) this.cpuPressure = undefined;
    }
    if (
      (memory && this.availableGiB !== undefined && this.availableGiB < memory) ||
      (cpu && this.cpuPressure !== undefined && this.cpuPressure >= cpu)
    )
      return 'paused';
    if (
      (memory && (this.availableGiB === undefined || this.availableGiB < memory * 1.5)) ||
      (cpu && (this.cpuPressure === undefined || this.cpuPressure >= cpu * 0.75))
    )
      return 'reduced';
    return 'normal';
  }

  private refresh() {
    const next = this.sample();
    if (this.limits.proofSpareSlot) this.recordHeadroom(Date.now());
    if (next === this.mode) {
      this.betterSamples = 0;
      return;
    }
    const improving = this.paused || next === 'normal';
    if (improving && ++this.betterSamples < 3) return;
    // Shed load immediately. Reopen one level at a time to avoid a burst after a brief lull.
    this.mode = this.paused ? 'reduced' : next;
    this.betterSamples = 0;
    console.info('[web_worker_capacity]', this.mode);
    for (const dispatch of this.listeners) {
      try {
        dispatch();
      } catch {
        console.error('[web_worker_capacity] queue dispatch failed');
      }
    }
  }

  start() {
    if (this.timer || !(this.limits.minAvailableGiB || this.limits.maxCpuPressure)) return;
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 2000).unref();
  }

  close() {
    this.spareSince = undefined;
    clearInterval(this.timer);
    this.listeners.length = 0;
  }
}

export function workerLimit(
  limits: { concurrency: number; unlimitedJobSlots?: boolean; capacity?: WorkerCapacity },
  capacity = limits.capacity,
) {
  if (capacity) return capacity.limit(limits.concurrency, limits.unlimitedJobSlots);
  return limits.unlimitedJobSlots ? Infinity : limits.concurrency;
}
