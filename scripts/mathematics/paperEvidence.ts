import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const count = z.number().int().nonnegative().safe();
const identifier = z.string().regex(/^[\w.:-]+$/);
const contractSchema = z.object({
  model: identifier,
  effort: identifier,
  deadlineSeconds: count.positive(),
  attemptsPerArm: z.literal(1),
  cases: z.array(z.object({ id: identifier, files: z.object({ 'Submission.lean': hash }) })).nonempty(),
});
const attemptSchema = z.object({
  case: identifier,
  arm: z.enum(['native', 'theoremos']),
  frozenSha: hash,
  lean: z.string().min(1),
  passed: z.boolean(),
  modelEditConfirmed: z.boolean(),
  requests: count,
  receipts: count,
  usageComplete: z.boolean(),
  usageKnown: z.object({ total: count }),
  throughVerdictSeconds: z.number().finite().nonnegative(),
});
type Attempt = z.infer<typeof attemptSchema>;
const millis = (attempt: Attempt) => Math.round(attempt.throughVerdictSeconds * 1000);
const seconds = (milliseconds: number) => (milliseconds / 1000).toFixed(3);

function summarize(name: string, rows: Attempt[]) {
  const sum = (value: (row: Attempt) => number) => rows.reduce((total, row) => total + value(row), 0);
  const tokens = sum(row => row.usageKnown.total);
  const usage = rows.every(row => row.usageComplete) ? tokens : `at least ${tokens}`;
  const receipts = `${sum(row => row.receipts)}/${sum(row => row.requests)}`;
  const passed = rows.filter(row => row.passed).length;
  const edits = rows.filter(row => row.modelEditConfirmed).length;
  return `| ${name} | ${passed}/${rows.length} | ${seconds(sum(millis))} | ${receipts} | ${usage} | ${edits} |`;
}

export function paperEvidence(contractText: string, comparisonText: string) {
  const contract = contractSchema.parse(JSON.parse(contractText));
  const comparison = z
    .object({ contractSha256: hash, attempts: z.array(attemptSchema) })
    .parse(JSON.parse(comparisonText));
  if (digest(contractText) !== comparison.contractSha256) throw new Error('Contract digest mismatch');
  const cases = new Map(contract.cases.map(item => [item.id, item.files['Submission.lean']]));
  if (cases.size !== contract.cases.length) throw new Error('Duplicate contract case');
  const indexed = new Map<string, Attempt>();
  for (const row of comparison.attempts) {
    const key = `${row.case}/${row.arm}`;
    if (indexed.has(key)) throw new Error(`Duplicate attempt: ${key}`);
    if (cases.get(row.case) !== row.frozenSha) throw new Error(`Unexpected case or changed source: ${key}`);
    if (row.lean !== comparison.attempts[0].lean) throw new Error(`Lean mismatch: ${key}`);
    if (row.receipts > row.requests || (row.usageComplete && row.requests !== row.receipts)) {
      throw new Error(`Inconsistent usage: ${key}`);
    }
    indexed.set(key, row);
  }
  const pairs = contract.cases.map(({ id }) => {
    const native = indexed.get(`${id}/native`);
    const system = indexed.get(`${id}/theoremos`);
    if (!native || !system) throw new Error(`Incomplete pair: ${id}`);
    return { id, native, system, delta: millis(system) - millis(native) };
  });
  const both = pairs.filter(pair => pair.native.passed && pair.system.passed);
  const faster = both.filter(pair => pair.delta < 0).length;
  const ties = both.filter(pair => pair.delta === 0).length;
  const total = pairs.reduce((sum, pair) => sum + pair.delta, 0);
  const largest = pairs.reduce((best, pair) => (Math.abs(pair.delta) > Math.abs(best.delta) ? pair : best));
  const cell = (row: Attempt) => `${row.passed ? 'pass' : 'fail'} ${seconds(millis(row))}`;
  return [
    '# Paired harness evidence',
    '',
    `Contract: ${contract.model}, ${contract.effort}, ${contract.deadlineSeconds} s limit, one attempt per arm per case.`,
    'Times include all attempts through verdict, rounded per attempt to milliseconds. Deltas are TheoremOS minus native.',
    '',
    '| Arm | Passed | Total s | Receipts/requests | Tokens | Confirmed model edits (cases) |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    summarize(
      'TheoremOS',
      pairs.map(pair => pair.system),
    ),
    summarize(
      'Native',
      pairs.map(pair => pair.native),
    ),
    '',
    `Both passed: ${both.length}/${pairs.length}. Among these, TheoremOS was faster on ${faster}, tied on ${ties}, slower on ${both.length - faster - ties}.`,
    `Total delta: ${seconds(total)} s. Largest absolute gap: ${largest.id} (${seconds(largest.delta)} s); all other cases combined: ${seconds(total - largest.delta)} s.`,
    ...(comparison.attempts.some(row => !row.usageComplete)
      ? ['Incomplete usage: do not infer token savings from lower bounds.']
      : []),
    'Descriptive only. Recorded verdicts and edit flags are not independently rechecked here.',
    '',
    '| Case | TheoremOS (s) | Native (s) | Delta (s) |',
    '| --- | ---: | ---: | ---: |',
    ...pairs.map(pair => `| ${pair.id} | ${cell(pair.system)} | ${cell(pair.native)} | ${seconds(pair.delta)} |`),
    '',
    `contract.json SHA-256: ${comparison.contractSha256}`,
    '',
    `comparison.json SHA-256: ${digest(comparisonText)}`,
    '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2];
  if (!directory) throw new Error('Usage: bun scripts/mathematics/paperEvidence.ts <paired-run-directory>');
  const read = (name: string) => readFileSync(path.join(directory, name), 'utf8');
  process.stdout.write(paperEvidence(read('contract.json'), read('comparison.json')));
}
