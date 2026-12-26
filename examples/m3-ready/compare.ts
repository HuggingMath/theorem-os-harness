import assert from 'node:assert/strict';
import type { SolverRunState } from '../../src/solver/archive';
import { makeM3, type Task } from './search';

// The default selector reads only turns. This fixture cannot run a solver.
const state = { turns: 0 } as SolverRunState;
const budget = { aborted: false, remainingMs: 1000, maxTurns: 4 };
const tasks: Task[] = [
  { id: 'side', dependsOn: [] },
  { id: 'key', dependsOn: [] },
  { id: 'left', dependsOn: ['key'] },
  { id: 'right', dependsOn: ['key'] },
];

for (const policy of ['fifo', 'unlock'] as const) {
  const done = new Set<string>();
  while (done.size < tasks.length) {
    const m3 = makeM3(tasks, done, policy);
    const action = m3.select({ ...state, turns: done.size }, ['direct'], budget);
    assert('taskId' in action && action.operation === 'direct');
    assert(!done.has(action.taskId));
    done.add(action.taskId); // Simulate one successful turn, never a proof receipt.
  }
  const first = policy === 'fifo' ? ['side', 'key'] : ['key', 'side'];
  assert.deepEqual([...done], [...first, 'left', 'right']);
  console.log(policy, [...done].join(' -> '));
}
