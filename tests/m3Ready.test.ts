import { expect, it } from 'vitest';
import { makeM3 } from '../examples/m3-ready/search';
import type { SolverRunState } from '../src/solver/archive';

const state = { turns: 0 } as SolverRunState;
const budget = { aborted: false, remainingMs: 100, maxTurns: 1 };
const graph = [
  { id: 'blocked', dependsOn: ['a', 'b'] },
  { id: 'still-blocked', dependsOn: ['a', 'missing'] },
  { id: 'a', dependsOn: [] },
  { id: 'b', dependsOn: [] },
  { id: 'consumer', dependsOn: ['b', 'b'] },
];

it('scores immediate unlocks only and skips completed tasks', () => {
  const done = new Set<string>();
  const pick = () => makeM3(graph, done, 'unlock').select(state, ['direct'], budget);
  expect(makeM3(graph, done, 'fifo').select(state, ['direct'], budget)).toMatchObject({ taskId: 'a' });
  expect(pick()).toMatchObject({ taskId: 'b' });
  done.add('b');
  expect(pick()).toMatchObject({ taskId: 'a' });
  done.add('a');
  expect(pick()).toMatchObject({ taskId: 'blocked' });
});

it('stops on missing dependencies, unavailable actions and exhausted budgets', () => {
  const empty = makeM3([graph[0]], new Set(), 'unlock');
  const m3 = makeM3(graph, new Set(), 'unlock');
  const stop = { operation: 'stop', reason: 'no-operation' };
  expect(empty.select(state, ['direct'], budget)).toEqual(stop);
  expect(m3.select(state, [], budget)).toEqual(stop);
  expect(m3.select(state, ['direct'], { ...budget, aborted: true })).toEqual({
    operation: 'stop',
    reason: 'budget-exhausted',
  });
});
