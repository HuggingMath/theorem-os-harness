import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { failedCandidate, repairedCandidate, replayStatement } from './mathematics/proofReplay';
import type { WebAgentAction, WebEvent } from '../apps/web/shared';

/** The offline solver writes each preset directly. Show only its checked changes to Submission.lean. */
export function sampleActions(directory: string, events: WebEvent[]): WebAgentAction[] {
  const cwd = path.join(directory, 'result.json.runtime/worktree');
  const file = 'generated/problem/Submission.lean';
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const checks = events.filter(event => event.type === 'proof_checked');
  const candidates = [replayStatement, failedCandidate, repairedCandidate];
  assert.deepEqual(
    checks.map(check => check.details?.passed),
    [false, true],
  );
  return checks.map((check, index) => {
    const commit = check.details?.commit;
    assert.ok(commit && /^[0-9a-f]{40}$/u.test(commit));
    assert.equal(git('show', commit + '^:' + file), candidates[index]);
    assert.equal(git('show', commit + ':' + file), candidates[index + 1]);
    const diff = git('diff', commit + '^', commit, '--', file);
    return {
      workerId: 'solver',
      itemId: commit,
      sequence: index + 1,
      at: check.at,
      phase: 'completed',
      kind: 'edit',
      status: 'done',
      changes: [{ path: './' + file, change: 'update', diff: diff.slice(diff.indexOf('@@')) }],
    };
  });
}
