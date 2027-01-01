/** Reserve an owner's slot until its worker actually exits, even after cancellation. */
export class OwnerSlots {
  private readonly active = new Map<string, number>();
  private turns = new Set<string>();
  private last?: string;

  constructor(
    private readonly limit?: number,
    private readonly shared?: OwnerBudget,
    private readonly retry?: () => void,
  ) {}

  available(owner: string) {
    return this.limit === undefined || (this.active.get(owner) ?? 0) < this.limit;
  }

  start(owner: string) {
    this.shared?.start(owner);
    if (this.limit === undefined) return;
    this.active.set(owner, (this.active.get(owner) ?? 0) + 1);
    this.turns.delete(owner);
    this.last = owner;
  }

  finish(owner: string) {
    this.shared?.finish(owner);
    const remaining = (this.active.get(owner) ?? 0) - 1;
    if (remaining > 0) this.active.set(owner, remaining);
    else this.active.delete(owner);
  }

  next<T>(pending: T[], ownerOf: (job: T) => string, eligible?: (job: T) => boolean) {
    const ordered = this.order(pending, ownerOf);
    const next = ordered.find(job => {
      const owner = ownerOf(job);
      if (!this.available(owner) || (eligible && !eligible(job))) return false;
      return !this.shared || !this.retry || this.shared.available(owner, this.retry);
    });
    if (next && this.limit !== undefined) this.turns = new Set(ordered.map(ownerOf));
    return next;
  }

  /** Each waiting owner gets one turn per round. Keep FIFO within an owner's queue. */
  order<T>(pending: T[], ownerOf: (job: T) => string): T[] {
    if (this.limit === undefined) return pending;
    const groups = new Map<string, T[]>();
    for (const job of pending) {
      const owner = ownerOf(job);
      const group = groups.get(owner);
      if (group) group.push(job);
      else groups.set(owner, [job]);
    }
    // Drop departed owners and append new arrivals before the most recent dispatcher.
    const turns = new Set([...this.turns].filter(owner => groups.has(owner)));
    for (const owner of groups.keys()) if (owner !== this.last) turns.add(owner);
    if (this.last && groups.has(this.last)) turns.add(this.last);
    const rounds: T[][] = [];
    for (const owner of turns) {
      const offset = this.active.get(owner) ?? 0;
      groups.get(owner)!.forEach((job, i) => (rounds[offset + i] ??= []).push(job));
    }
    return rounds.flat();
  }
}

/** Only the heavy user-facing queues share this budget. Wake blocked queues before refilling the releasing queue. */
export class OwnerBudget {
  private readonly slots: OwnerSlots;
  private readonly blocked = new Map<string, Set<() => void>>();

  constructor(limit: number) {
    this.slots = new OwnerSlots(limit);
  }

  available(owner: string, retry?: () => void) {
    if (this.slots.available(owner)) return true;
    // Forecasting and backlog checks must not register dispatch callbacks.
    if (!retry) return false;
    const waiting = this.blocked.get(owner) ?? new Set<() => void>();
    waiting.add(retry);
    this.blocked.set(owner, waiting);
    return false;
  }

  start(owner: string) {
    this.slots.start(owner);
  }

  finish(owner: string) {
    this.slots.finish(owner);
    const waiting = this.blocked.get(owner);
    this.blocked.delete(owner);
    if (waiting) for (const retry of waiting) queueMicrotask(retry);
  }
}
