import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { paperEvidence } from '../scripts/mathematics/paperEvidence';

const frozenSha = 'a'.repeat(64);
const contract = JSON.stringify({
  model: 'fixture',
  effort: 'high',
  deadlineSeconds: 60,
  attemptsPerArm: 1,
  cases: ['first', 'second'].map(id => ({ id, files: { 'Submission.lean': frozenSha } })),
});
const contractSha256 = createHash('sha256').update(contract).digest('hex');
function attempt(id: string, arm: string, throughVerdictSeconds: number) {
  return {
    case: id,
    arm,
    frozenSha,
    lean: 'Lean 4',
    passed: true,
    modelEditConfirmed: true,
    requests: 2,
    receipts: 2,
    usageComplete: true,
    usageKnown: { total: 15 },
    throughVerdictSeconds,
  };
}
const rows = [
  attempt('second', 'native', 3),
  attempt('first', 'theoremos', 1.123),
  attempt('first', 'native', 3.123),
  { ...attempt('second', 'theoremos', 9), passed: false, receipts: 1, usageComplete: false },
];
const render = (attempts: typeof rows) =>
  paperEvidence(contract, JSON.stringify({ contractSha256, attempts, summary: { theoremos: { passed: 99 } } }));

it('recomputes paired results, retains failures and does not compare missing tokens', () => {
  const report = render(rows);
  expect(report).toContain('TheoremOS | 1/2 | 10.123 | 3/4 | at least 30');
  expect(report).toContain('Both passed: 1/2. Among these, TheoremOS was faster on 1, tied on 0, slower on 0');
  expect(report).toContain('Total delta: 4.000 s');
  expect(report).toContain('second (6.000 s); all other cases combined: -2.000 s');
  expect(report).toContain('do not infer token savings');
});

it('rejects missing, duplicated or incompatible observations', () => {
  expect(() => render(rows.slice(1))).toThrow('Incomplete pair');
  expect(() => render([...rows, rows[0]])).toThrow('Duplicate attempt');
  expect(() => render([{ ...rows[0], frozenSha: 'b'.repeat(64) }, ...rows.slice(1)])).toThrow('changed source');
  expect(() => render([{ ...rows[0], lean: 'other' }, ...rows.slice(1)])).toThrow('Lean mismatch');
  expect(() => render([{ ...rows[0], receipts: 1 }, ...rows.slice(1)])).toThrow('Inconsistent usage');
  expect(() => paperEvidence(contract + '\n', JSON.stringify({ contractSha256, attempts: rows }))).toThrow('digest');
});
