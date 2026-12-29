import { replayStatement, repairedCandidate } from './mathematics/proofReplay';
import { cauchyExample } from '../apps/web/problemExamples';
import { DockerWebRunner } from '../apps/web/runner';
import { WebPrechecker } from '../apps/web/precheck';

/**
 * Opt-in: compiles a few statements with the real worker image (`THEOREMOS_WEB_WORKER_IMAGE`, default
 * theorem-os-worker:local). Starts throwaway containers without network; needs Docker and the built image.
 */
const runner = new DockerWebRunner({
  workerImage: process.env.THEOREMOS_WEB_WORKER_IMAGE || 'theorem-os-worker:local',
});
const checker = new WebPrechecker(runner.check);
const cases = [
  { name: 'standard ready', environment: 'standard', source: replayStatement, status: 'ready' },
  {
    name: 'standard error',
    environment: 'standard',
    source: repairedCandidate.replace('inj q p hq', 'missingProof'),
    status: 'errors',
    line: repairedCandidate.split('inj q p hq')[0]!.split('\n').length,
  },
  { name: 'standard complete', environment: 'standard', source: repairedCandidate, status: 'complete' },
  {
    name: 'standard without Mathlib',
    environment: 'standard',
    source: cauchyExample.source,
    status: 'errors',
    line: 1,
  },
  { name: 'structural', environment: 'standard', source: 'def a := 1\n', status: 'invalid' },
  { name: 'mathlib ready', environment: 'mathlib', source: cauchyExample.source, status: 'ready' },
  {
    name: 'mathlib error',
    environment: 'mathlib',
    source: cauchyExample.source.replace('by sorry', 'by exact missingBound'),
    status: 'errors',
    line: cauchyExample.source.split('by sorry')[0]!.split('\n').length,
  },
] as const;
let failed = 0;
for (const item of cases) {
  const started = Date.now();
  const result = await checker.check(
    'smoke',
    { environment: item.environment, source: item.source },
    new AbortController().signal,
  );
  const ok = result.status === item.status && (!('line' in item) || result.diagnostics[0]?.line === item.line);
  if (!ok) failed++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${item.name}: ${result.status} in ${Date.now() - started}ms`,
    JSON.stringify(result.diagnostics.slice(0, 2)).slice(0, 300),
  );
}
for (const [name, base, expected] of [
  ['shared imports', 'def commonValue := 1', 'complete'],
  ['dependency error', 'def commonValue : Nat := "bad"', 'errors'],
  ['dependency sorry', 'def commonValue : Nat := by sorry', 'ready'],
] as const) {
  const result = await checker.check(
    'smoke-project',
    {
      environment: 'mathlib',
      source: 'import Demo.Left\nimport Demo.Right\ndef total := leftValue + rightValue',
      project: {
        target: 'Main.lean',
        dependencies: [
          { file: 'Demo/Left.lean', source: 'import Demo.«Base»\ndef leftValue := commonValue' },
          { file: 'Demo/Right.lean', source: 'import Demo.Base\ndef rightValue := commonValue' },
          { file: 'Demo/Base.lean', source: base },
        ],
      },
    },
    new AbortController().signal,
  );
  const ok =
    result.status === expected &&
    result.modules === 4 &&
    result.sorries === (expected === 'ready' ? 1 : 0) &&
    (expected === 'complete' || result.diagnostics[0]?.file === 'Demo/Base.lean');
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} project ${name}: ${result.status}`, result.diagnostics[0]?.file ?? '');
}
const aborted = new AbortController();
const pending = checker.check('smoke-abort', { environment: 'mathlib', source: cauchyExample.source }, aborted.signal);
setTimeout(() => aborted.abort(new Error('aborted')), 500);
const abortedOutcome = await pending.then(
  () => 'resolved',
  () => 'rejected',
);
console.log(`${abortedOutcome === 'rejected' ? 'PASS' : 'FAIL'} abort: ${abortedOutcome}`);
if (abortedOutcome !== 'rejected') failed++;
process.exit(failed ? 1 : 0);
