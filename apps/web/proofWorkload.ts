import type { WebRun, WorkerMessage } from './shared';

type Activity = { started: number; lastMessage: number; awaitingApproval?: boolean };
type Sample = { elapsed: number; environment: WebRun['environment'] };
type Pending = { run: WebRun; spareAfter: number };
const awaiting = (run: WebRun, activity: Activity) =>
  activity.awaitingApproval ?? run.observation?.inspection.planApproval?.status === 'pending';
const minute = 60_000;
const historyLimit = 64;

// Resumes and owner approval can span days without consuming a worker for that duration.
function duration(run: WebRun) {
  if (run.status !== 'completed' || run.planApproval || run.lastResume || !run.finishedAt || !run.timings?.preparing)
    return;
  const elapsed = Date.parse(run.finishedAt) - Date.parse(run.timings.preparing);
  if (Number.isFinite(elapsed) && elapsed > 0) return elapsed;
}

/** Track only this attempt's live messages. Never infer a failed proof from elapsed time. */
export class ProofWorkload {
  private readonly active = new Map<WebRun, Activity>();
  private readonly history: Sample[];
  private lastNotice = '';

  constructor(runs: WebRun[]) {
    this.history = runs
      .flatMap(run => {
        const elapsed = duration(run);
        return elapsed === undefined
          ? []
          : [{ end: Date.parse(run.finishedAt!), elapsed, environment: run.environment }];
      })
      .sort((a, b) => a.end - b.end)
      .slice(-historyLimit)
      .map(({ elapsed, environment }) => ({ elapsed, environment }));
  }

  start(run: WebRun) {
    const now = Date.now();
    this.active.set(run, { started: now, lastMessage: now });
  }

  message(run: WebRun, message: WorkerMessage) {
    const active = this.active.get(run);
    if (!active) return;
    active.lastMessage = Date.now();
    if (message.type === 'progress') {
      if (message.event === 'plan_approval_wait_started') active.awaitingApproval = true;
      if (message.event === 'plan_approval_wait_ended') active.awaitingApproval = false;
    }
  }

  finish(run: WebRun) {
    if (!this.active.delete(run)) return;
    const elapsed = duration(run);
    if (elapsed === undefined) return;
    this.history.push({ elapsed, environment: run.environment });
    if (this.history.length > historyLimit) this.history.shift();
  }

  // A running proof has already outlasted shorter samples. Use only comparable remaining times.
  private range(run: WebRun, age = 0) {
    const environment = run.environment ?? 'standard';
    const remaining = this.history
      .filter(s => (s.environment ?? 'standard') === environment && s.elapsed > age)
      .map(s => s.elapsed - age)
      .sort((a, b) => a - b);
    if (remaining.length < 10) return;
    const quantile = (fraction: number) => remaining[Math.ceil(remaining.length * fraction) - 1];
    return { low: quantile(0.25), median: quantile(0.5), high: quantile(0.75) };
  }

  typicallyLong(run: WebRun, minutes: number) {
    return (this.range(run)?.median ?? 0) >= minutes * minute;
  }

  /** Replay the dispatch order with short and long observed durations. Only the short path can borrow a spare. */
  queueWaits(queue: Pending[], slots: number) {
    const waits = new Map<WebRun, { low: number; high: number }>();
    if (!queue.length || slots <= 0 || this.active.size < slots) return waits;
    const now = Date.now(),
      early: number[] = [],
      late: number[] = [];
    for (const [run, activity] of this.active) {
      if (
        run.status !== 'running' ||
        run.result ||
        awaiting(run, activity) ||
        now - activity.lastMessage >= 15 * minute
      )
        return waits;
      const age = now - activity.started;
      if (age < 0) return waits;
      const remaining = this.range(run, age);
      if (!remaining) return waits;
      early.push(remaining.low);
      late.push(remaining.high);
    }
    // Excess workers must drain first when a burst ends or pressure reduces the regular limit.
    const excess = this.active.size - slots;
    let spareFree = excess ? Infinity : 0;
    for (const { run, spareAfter } of queue) {
      early.sort((a, b) => a - b);
      late.sort((a, b) => a - b);
      const spare = Math.max(spareFree, spareAfter);
      const low = Math.min(early[excess], spare);
      const high = late[excess];
      waits.set(run, { low: Math.max(1, Math.floor(low / minute)), high: Math.max(1, Math.ceil(high / minute)) });
      const duration = this.range(run);
      if (!duration || run.planApproval) break;
      if (spare < early[excess]) spareFree = low + duration.low;
      else early[excess] += duration.low;
      late[excess] += duration.high;
    }
    return waits;
  }

  private threshold() {
    if (this.history.length < 10) return 30 * minute;
    const times = this.history.map(item => item.elapsed).sort((a, b) => a - b);
    const p90 = times[Math.ceil(times.length * 0.9) - 1];
    return Math.max(15 * minute, Math.min(60 * minute, p90));
  }

  status() {
    const now = Date.now(),
      threshold = this.threshold();
    let silent = 0,
      slow = 0,
      awaitingApproval = 0,
      pausedForApproval = 0;
    for (const [run, activity] of this.active) {
      if (run.status !== 'running' || run.result) continue;
      // An explicit end wins over a stale pending observation, including during plan revisions.
      if (awaiting(run, activity)) {
        awaitingApproval++;
        if (activity.awaitingApproval && run.planApproval) pausedForApproval++;
      } else if (now - activity.lastMessage >= 15 * minute) silent++;
      else if (now - activity.started >= threshold) slow++;
    }
    return {
      samples: this.history.length,
      slowAfterSeconds: Math.ceil(threshold / 1000),
      silent,
      slow,
      awaitingApproval,
      pausedForApproval,
    };
  }

  report() {
    const { silent, slow, awaitingApproval } = this.status();
    const notice = silent || slow || awaitingApproval ? JSON.stringify({ silent, slow, awaitingApproval }) : '';
    if (notice !== this.lastNotice) console.info('[web_proof_workload]', notice || 'clear');
    this.lastNotice = notice;
  }
}
