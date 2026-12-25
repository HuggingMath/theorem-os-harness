import type { TaskRecord } from './tasks';

export type IdlePeerEpisode = { since: number; at: number; count: number };
export type IdlePeerWake = {
  at: number;
  workerIds: string[];
  count?: number;
  episodes?: Record<string, IdlePeerEpisode>;
};

/** What the previous Lead turn saw when it started; a continuation reports changes since then. */
export type LeadInboxBasis = { at: number; planVersion?: string; statuses: Record<string, TaskRecord['status']> };
