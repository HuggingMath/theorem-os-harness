// Record with bun run math example replay --dir NEW_DIR > replay.log
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { translateWebProgress } from '../apps/web/progress';
import { webSampleRunId, webSampleSchema, type WebSampleFile } from '../apps/web/sample';
import type { WebEvent } from '../apps/web/shared';
import { createWebWorkerBridge } from '../apps/web/workerBridge';
import { replayStatement, repairedCandidate, replayTask } from './mathematics/proofReplay';
import { sampleActions } from './web-sample-actions';

const [folder, log] = process.argv.slice(2);
if (!folder || !log || folder === '--help') {
  console.log('Usage: bun scripts/build-web-sample.ts NEW_DIR replay.log');
  process.exit(folder === '--help' ? 0 : 1);
}
const directory = fs.realpathSync(folder);
const output = path.join(directory, 'result.json');
const result = JSON.parse(fs.readFileSync(output, 'utf8'));
assert.equal(result.example?.source, 'preset-replay');
assert.equal(result.example.modelInvoked, false);
assert.equal(result.status, 'evaluated_passed');
const problem = JSON.parse(fs.readFileSync(path.join(directory, 'workspace/active-problem.json'), 'utf8'));
assert.equal(problem.contract.problemId, result.problemId);
assert.equal(problem.environment, 'standard');
assert.match(problem.environmentDigest, /^[a-f0-9]{64}$/u);
const { verification, status, method, official } = result.evaluator;
const batch = verification.verification;
assert.equal(batch.status, 'kernel_verified');
assert.equal(verification.commit, result.solution_commit);
assert.equal(batch.targetCommit, result.solution_commit);
assert.deepEqual(
  batch.results.map((row: { theoremName: string }) => row.theoremName),
  ['no_surjection', 'no_injection'],
);
const events: WebEvent[] = [];
for (const line of fs.readFileSync(log, 'utf8').split('\n')) {
  if (!line.startsWith('{')) continue;
  const step = JSON.parse(line);
  if (!Number.isSafeInteger(step.at)) continue;
  assert.equal(step.runId, result.runId);
  const progress = translateWebProgress(step);
  if (!progress) continue;
  events.push({
    sequence: events.length + 1,
    at: new Date(step.at).toISOString(),
    type: progress.event,
    message: progress.message,
    details: progress.details,
  });
}
const actions = sampleActions(directory, events);
assert.equal(actions.at(-1)?.itemId, result.solution_commit);
const { observation } = await createWebWorkerBridge({ directory, output, webRunId: webSampleRunId }).capture({
  force: true,
});
assert.equal(observation.solverRunId, result.runId);
assert.equal(observation.inspection.problem.formalStatement, replayStatement);
const finishedAt = events.find(event => event.type === 'evaluation_finished')!.at;
// Only the public receipt fields belong in the download. Raw evaluator events include host paths.
const report = {
  runId: result.runId,
  problemId: result.problemId,
  status: result.status,
  solution_commit: result.solution_commit,
  turns: result.turns,
  solveWallMs: result.solveWallMs,
  solver_ready_receipt_valid: result.solver_ready_receipt_valid,
  environment: { id: problem.environment, toolchain: problem.toolchain, dependencyDigest: problem.environmentDigest },
  evaluator: {
    status,
    method,
    official,
    verification: {
      commit: verification.commit,
      passed: verification.passed,
      sourceDigest: verification.sourceDigest,
      verification: {
        schema: batch.schema,
        targetCommit: batch.targetCommit,
        status: batch.status,
        checkedAt: batch.checkedAt,
        results: batch.results,
      },
    },
  },
};
const sample: WebSampleFile = {
  schema: webSampleSchema,
  recordedAt: observation.observedAt,
  run: {
    id: webSampleRunId,
    title: '示例运行：康托尔定理',
    task: replayTask,
    source: replayStatement,
    providerId: 'sample',
    model: '离线预设回放',
    effort: 'high',
    environment: 'standard',
    workers: 1,
    coordination: 'independent',
    maxTurns: 0,
    maxRunSeconds: 0,
    createdAt: events[0]!.at,
    finishedAt,
    updatedAt: finishedAt,
    phase: result.status,
    status: 'completed',
    events,
    observation,
    archives: [],
    actions: { count: actions.length },
    result: { status: result.status, proof: repairedCandidate, report },
  },
  observations: [observation],
  events,
  actions,
};
const text = JSON.stringify(sample);
for (const marker of [
  directory,
  '/home/',
  '/root/',
  '/tmp/',
  '/data/',
  'theorem-os-worker',
  'sha256:',
  '127.0.0.1',
  'host.docker.internal',
  'apiKey',
])
  assert.ok(!text.includes(marker), 'Unexpected host or private data in the sample: ' + marker);
fs.writeFileSync(new URL('../apps/web/sample/run.json', import.meta.url), text + '\n');
