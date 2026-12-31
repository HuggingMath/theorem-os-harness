import fs from 'node:fs';
import type { WebStorage } from './storage';
import type { WebConfig } from './config';

function hasSpace(directory: string, minimumGiB: number) {
  const stats = fs.statfsSync(directory);
  return stats.bavail * stats.bsize >= minimumGiB * 1024 ** 3;
}

const maintenanceFile = ['operations', 'maintenance.json'];
/** Shared with the host operations CLI so maintenance does not require impersonating a user's login. */
export class WebOperations {
  private smtp = 0;
  private lastSmtpFailureAt?: string;
  constructor(
    private readonly storage: WebStorage,
    private readonly dataRoot?: string,
    private readonly limits: Pick<
      WebConfig,
      'workerScratchRoot' | 'workerRecoveryRoot' | 'minRootFreeGiB' | 'minScratchFreeGiB'
    > = {},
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
    const stats = fs.statfsSync(this.dataRoot);
    return { availableBytes: stats.bavail * stats.bsize, totalBytes: stats.blocks * stats.bsize };
  }
  writable() {
    try {
      const { workerScratchRoot, workerRecoveryRoot, minRootFreeGiB, minScratchFreeGiB } = this.limits;
      if (minRootFreeGiB && !hasSpace('/', minRootFreeGiB)) return false;
      for (const directory of [workerScratchRoot, workerRecoveryRoot]) {
        if (!directory) continue;
        fs.accessSync(directory, fs.constants.W_OK);
        if (minScratchFreeGiB && !hasSpace(directory, minScratchFreeGiB)) return false;
      }
      const disk = this.disk();
      return !disk || disk.availableBytes >= 1024 ** 3;
    } catch {
      return false;
    }
  }
}
