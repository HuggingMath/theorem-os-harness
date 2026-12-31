import type { WebRun, WorkerMessage } from './shared';

type Activity = { started: number; lastMessage: number; awaitingApproval: boolean };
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
  private readonly history: number[];
  private lastNotice = '';

  constructor(runs: WebRun[]) {
    this.history = runs
      .flatMap(run => {
        const elapsed = duration(run);
        return elapsed === undefined ? [] : [{ end: Date.parse(run.finishedAt!), elapsed }];
      })
      .sort((a, b) => a.end - b.end)
      .slice(-historyLimit)
      .map(item => item.elapsed);
  }

  start(run: WebRun) {
    const now = Date.now();
    this.active.set(run, { started: now, lastMessage: now, awaitingApproval: false });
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
    this.history.push(elapsed);
    if (this.history.length > historyLimit) this.history.shift();
  }

  private threshold() {
    if (this.history.length < 10) return 30 * minute;
    const times = [...this.history].sort((a, b) => a - b);
    const p90 = times[Math.ceil(times.length * 0.9) - 1];
    return Math.max(15 * minute, Math.min(60 * minute, p90));
  }

  status() {
    const now = Date.now(),
      threshold = this.threshold();
    let silent = 0,
      slow = 0,
      awaitingApproval = 0;
    for (const [run, activity] of this.active) {
      if (run.status !== 'running' || run.result) continue;
      if (activity.awaitingApproval || run.observation?.inspection.planApproval?.status === 'pending')
        awaitingApproval++;
      else if (now - activity.lastMessage >= 15 * minute) silent++;
      else if (now - activity.started >= threshold) slow++;
    }
    return {
      samples: this.history.length,
      slowAfterSeconds: Math.ceil(threshold / 1000),
      silent,
      slow,
      awaitingApproval,
    };
  }

  report() {
    const { silent, slow, awaitingApproval } = this.status();
    const notice = silent || slow || awaitingApproval ? JSON.stringify({ silent, slow, awaitingApproval }) : '';
    if (notice !== this.lastNotice) console.info('[web_proof_workload]', notice || 'clear');
    this.lastNotice = notice;
  }
}
