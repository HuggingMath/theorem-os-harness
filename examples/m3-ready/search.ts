import { directSolverModules, type SolverModules } from '../../src/solver/modules';
import type { CooperativeTask } from '../../src/solver/tasks';

export type Task = Pick<CooperativeTask, 'id' | 'dependsOn'>;
const base = directSolverModules.M3;

// One snapshot of a flat dependency graph. The caller supplies all
// candidates and separately records which prerequisites have been satisfied.
export function makeM3(tasks: readonly Task[], done: ReadonlySet<string>, policy: 'fifo' | 'unlock') {
  return {
    ...base,
    version: base.version + '/ready-' + policy + '-v1',
    select(...args: Parameters<typeof base.select>) {
      const action = base.select(...args);
      if (action.operation === 'stop') return action;

      // Count only consumers with exactly one distinct prerequisite left.
      const ready: string[] = [];
      const score = new Map<string, number>();
      for (const task of tasks) {
        if (done.has(task.id)) continue;
        const missing = new Set(task.dependsOn.filter(id => !done.has(id)));
        if (!missing.size) ready.push(task.id);
        if (missing.size === 1) {
          const [id] = missing;
          score.set(id, (score.get(id) ?? 0) + 1);
        }
      }
      if (!ready.length) return { operation: 'stop', reason: 'no-operation' } as const;

      // Strict improvement keeps input order on ties. Only the example driver
      // consumes taskId. The production host reads operation and reason.
      let taskId = ready[0];
      if (policy === 'unlock') {
        for (const id of ready) if ((score.get(id) ?? 0) > (score.get(taskId) ?? 0)) taskId = id;
      }
      return { ...action, taskId };
    },
  } satisfies SolverModules['M3'];
}
