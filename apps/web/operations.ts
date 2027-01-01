import fs from 'node:fs';
import type { WebStorage } from './storage';
import type { WebConfig } from './config';

export type WorkerDiskLimits = Pick<
  WebConfig,
  'workerScratchRoot' | 'workerRecoveryRoot' | 'minRootFreeGiB' | 'minScratchFreeGiB'
>;

type DiskReserve = {
  volume: 'root' | 'scratch' | 'recovery' | 'data';
  minimumGiB: number;
  availableGiB: number | null;
  ratio: number;
};

function diskUsage(directory: string) {
  const stats = fs.statfsSync(directory);
  return { availableBytes: stats.bavail * stats.bsize, totalBytes: stats.blocks * stats.bsize };
}

/** Admission and queue dispatch share the tightest reserve, measured against each volume's own minimum. */
export function workerDiskReserve(limits: WorkerDiskLimits, dataRoot?: string): DiskReserve | undefined {
  const { workerScratchRoot, workerRecoveryRoot, minRootFreeGiB, minScratchFreeGiB } = limits;
  const volumes = [
    ['root', minRootFreeGiB ? '/' : undefined, minRootFreeGiB],
    ['scratch', workerScratchRoot, minScratchFreeGiB],
    ['recovery', workerRecoveryRoot, minScratchFreeGiB],
    ['data', dataRoot, 1],
  ] as const;
  let tightest: DiskReserve | undefined;
  for (const [volume, directory, minimumGiB = 0] of volumes) {
    if (!directory) continue;
    try {
      if (volume !== 'root') fs.accessSync(directory, fs.constants.W_OK);
      if (!minimumGiB) continue;
      const availableGiB = diskUsage(directory).availableBytes / 1024 ** 3;
      const ratio = availableGiB / minimumGiB;
      if (!tightest || ratio < tightest.ratio) tightest = { volume, minimumGiB, availableGiB, ratio };
    } catch {
      return { volume, minimumGiB, availableGiB: null, ratio: 0 };
    }
  }
  return tightest;
}

const maintenanceFile = ['operations', 'maintenance.json'];
/** Shared with the host operations CLI so maintenance does not require impersonating a user's login. */
export class WebOperations {
  private smtp = 0;
  private lastSmtpFailureAt?: string;
  constructor(
    private readonly storage: WebStorage,
    private readonly dataRoot?: string,
    private readonly limits: WorkerDiskLimits = {},
  ) {}
  get maintenance() {
    return this.storage.getRecord<{ enabled: boolean }>(maintenanceFile)?.enabled === true;
  }
  setMaintenance(enabled: boolean) {
    this.storage.saveRecord(maintenanceFile, { enabled, updatedAt: new Date().toISOString() });
  }
  mailFailed() {
    this.smtp++;
    this.lastSmtpFailureAt = new Date().toISOString();
  }
  failures() {
    return { smtp: this.smtp, ...(this.lastSmtpFailureAt ? { lastSmtpFailureAt: this.lastSmtpFailureAt } : {}) };
  }
  disk() {
    if (!this.dataRoot) return;
    fs.accessSync(this.dataRoot, fs.constants.W_OK);
    return diskUsage(this.dataRoot);
  }
  writable() {
    const disk = workerDiskReserve(this.limits, this.dataRoot);
    return !disk || disk.ratio >= 1;
  }
}
