import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { mathDigest, readMathText, withMathRuntimeLease, writeMathJsonDurable } from '../math/mathRuntimeIo';
import type { ContextSection } from './contextCompiler';
import { readRunInspection } from './inspection';
import { isAllowedMathProofSource } from '../math/mathProofSourcePolicy';
import { repositoryRelativePath } from '../math/paths';

const identity = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/u);
const taskRef = z.object({ id: identity, version: z.string().min(1).max(128) }).strict();
const hash = z.string().regex(/^[a-f0-9]{64}$/u);
const candidateSchema = z
  .object({
    source: z
      .string()
      .min(1)
      .max(128 * 1024)
      .refine(
        value =>
          !value.includes('\0') &&
          Buffer.byteLength(value) <= 128 * 1024 &&
          Buffer.from(value, 'utf8').toString('utf8') === value,
      ),
    file: z
      .string()
      .min(1)
      .max(512)
      .refine(
        value =>
          repositoryRelativePath(value) === value &&
          !/[\u0000-\u001f\u007f]/u.test(value) &&
          isAllowedMathProofSource(value),
      ),
    sourceDigest: hash,
    baseCommit: z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u),
    baseSourceDigest: hash,
    environmentDigest: hash,
    taskRef,
  })
  .strict()
  .refine(
    value => mathDigest(value.source) === value.sourceDigest,
    'Candidate source digest does not match its UTF-8 bytes.',
  );
const scopeSchema = z
  .object({ taskRef: taskRef.optional(), planVersion: z.string().min(1).max(128).optional() })
  .strict();
const evidenceRefSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('edit'), id: identity }).strict(),
  z.object({ kind: z.literal('task'), ...taskRef.shape }).strict(),
  z.object({ kind: z.literal('plan'), version: z.string().min(1).max(128) }).strict(),
]);
const decisionRecordSchema = z
  .object({
    guidanceId: identity,
    status: z.enum(['accepted', 'declined', 'needs-info']),
    reason: z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .refine(value => !value.includes('\0')),
    evidenceRefs: z.array(evidenceRefSchema).max(32).default([]),
    workerId: identity,
    decidedAt: z.string().datetime(),
    sourceTaskRef: taskRef.optional(),
    sourcePlanVersion: z.string().min(1).max(128).optional(),
  })
  .strict();
const recordSchema = z
  .object({
    id: identity,
    recipient: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('lead'), id: identity.optional() }).strict(),
      z.object({ kind: z.literal('task'), id: identity }).strict(),
      z.object({ kind: z.literal('worker'), id: identity }).strict(),
    ]),
    taskRef: taskRef.optional(),
    candidate: candidateSchema.optional(),
    text: z
      .string()
      .min(1)
      .max(8_000)
      .refine(value => Boolean(value.trim()) && !value.includes('\0') && Buffer.byteLength(value) <= 16_000),
    observationRef: z
      .object({ sequence: z.number().int().nonnegative(), stateDigest: z.string().regex(/^[a-f0-9]{64}$/u) })
      .strict(),
    status: z.enum(['queued', 'delivered', 'deferred', 'failed']),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    deliveredTo: z.array(identity).optional(),
    reason: z.string().max(2_000).optional(),
    deliveredScope: scopeSchema.optional(),
    decision: decisionRecordSchema.optional(),
  })
  .strict();
type HumanGuidanceCandidate = {
  source: string;
  file: string;
  sourceDigest: string;
  baseCommit: string;
  baseSourceDigest: string;
  environmentDigest: string;
  taskRef: { id: string; version: string };
};
type HumanGuidanceScope = { taskRef?: { id: string; version: string }; planVersion?: string };
type HumanGuidanceDecisionInput = {
  guidanceId: string;
  status: 'accepted' | 'declined' | 'needs-info';
  reason: string;
  evidenceRefs: (
    { kind: 'edit'; id: string } | { kind: 'task'; id: string; version: string } | { kind: 'plan'; version: string }
  )[];
};
type HumanGuidanceDecision = HumanGuidanceDecisionInput & {
  workerId: string;
  decidedAt: string;
  sourceTaskRef?: { id: string; version: string };
  sourcePlanVersion?: string;
};
type HumanGuidanceInput = {
  id: string;
  recipient: { kind: 'lead'; id?: string } | { kind: 'task' | 'worker'; id: string };
  taskRef?: { id: string; version: string };
  text: string;
  candidate?: HumanGuidanceCandidate;
  observationRef: { sequence: number; stateDigest: string };
};
export type HumanGuidanceRecord = HumanGuidanceInput & {
  status: 'queued' | 'delivered' | 'deferred' | 'failed';
  createdAt: string;
  updatedAt: string;
  deliveredTo?: string[];
  reason?: string;
  deliveredScope?: HumanGuidanceScope;
  decision?: HumanGuidanceDecision;
};
const storeSchema = z
  .object({
    schema: z.literal('theorem-os.human-guidance.v1'),
    runId: z.string().min(1),
    records: z.array(recordSchema).max(512),
  })
  .strict();
const guidanceFile = (stateFile: string) => path.join(path.dirname(stateFile), 'human-guidance.json');
const maxBytes = 12 * 1024 * 1024;

/** Read historical guidance receipts for the workbench. */
export function readHumanGuidance(stateFile: string, runId: string): HumanGuidanceRecord[] {
  return readRecords(guidanceFile(stateFile), runId);
}

function readRecords(file: string, runId: string): HumanGuidanceRecord[] {
  if (!fs.existsSync(file)) return [];
  const parsed = storeSchema.safeParse(JSON.parse(readMathText(file, maxBytes)));
  if (!parsed.success || parsed.data.runId !== runId) throw new Error('math_guidance_store_invalid');
  if (new Set(parsed.data.records.map(record => record.id)).size !== parsed.data.records.length)
    throw new Error('math_guidance_store_invalid');
  return parsed.data.records as HumanGuidanceRecord[];
}

export const leadGuidanceSchema = z
  .object({
    id: identity,
    solverRunId: z.string().min(1).max(128),
    text: z
      .string()
      .trim()
      .min(1)
      .max(2_000)
      .refine(value => !value.includes('\0')),
  })
  .strict();
export const leadGuidanceCommandSchema = leadGuidanceSchema.extend({
  observationRef: recordSchema.shape.observationRef,
});

const queueFile = (directory: string) => path.join(directory, 'lead-guidance.json');
const receiptsFile = (directory: string) => path.join(directory, 'lead-guidance-receipts.json');
const store = (runId: string, records: HumanGuidanceRecord[]) => ({
  schema: 'theorem-os.human-guidance.v1',
  runId,
  records,
});

export function readLeadGuidance(directory: string, runId: string): HumanGuidanceRecord[] {
  const queued = readRecords(queueFile(directory), runId);
  if (!queued.length) return [];
  const receipts = new Map(readRecords(receiptsFile(directory), runId).map(item => [item.id, item]));
  return queued.map(item => receipts.get(item.id) ?? item);
}

export async function queueLeadGuidance(output: string, input: z.infer<typeof leadGuidanceCommandSchema>) {
  const { id, solverRunId, text, observationRef } = input;
  const directory = path.dirname(readRunInspection(output).stateFile);
  const reject = (reason: string) => ({ id, status: 'rejected', reason });
  return withMathRuntimeLease(
    { lockPath: path.join(directory, 'lead-guidance.lock'), flockExecutable: '/usr/bin/flock', waitMs: 5_000 },
    async lease => {
      const { state, stateFile } = readRunInspection(output);
      if (solverRunId !== state.runId || state.researchMode !== 'skill')
        return reject('求解轮次已变化，请刷新后再试。');
      const records = readRecords(queueFile(directory), solverRunId);
      const previous = records.find(item => item.id === id);
      if (previous) {
        if (previous.text !== text) return reject('该指导 ID 已用于其他内容。');
        const guidance = readLeadGuidance(directory, solverRunId).find(item => item.id === id)!;
        return { id, status: guidance.status, guidance };
      }
      if (state.phase === 'finished' || state.phase === 'evaluating') return reject('本轮求解已结束。');
      if (readHumanGuidance(stateFile, solverRunId).some(item => item.id === id)) return reject('该指导 ID 已存在。');
      if (records.length >= 512) return reject('本轮指导记录已满。');
      const createdAt = new Date().toISOString();
      const guidance: HumanGuidanceRecord = {
        id,
        text,
        observationRef: { sequence: observationRef.sequence, stateDigest: observationRef.stateDigest },
        recipient: { kind: 'lead' },
        status: 'queued',
        createdAt,
        updatedAt: createdAt,
      };
      lease.assertHeld();
      writeMathJsonDurable(queueFile(directory), store(solverRunId, [...records, guidance]));
      return { id, status: guidance.status, guidance };
    },
  );
}

export function pendingLeadGuidance(directory: string, runId: string) {
  const records = readLeadGuidance(directory, runId);
  const pending = records.filter(record => record.status === 'queued');
  if (!pending.length) return;
  const sections: ContextSection[] = pending.map(({ id, text }) => ({
    id: `lead-guidance:${id}`,
    kind: 'feedback',
    priority: 0,
    text:
      'Run owner suggestion for the Lead. Consider it as advice, verify claims independently, and keep the frozen problem and acceptance rules unchanged.\n' +
      JSON.stringify({ id, text }),
  }));
  const receipts = records.filter(record => record.status !== 'queued');
  return {
    sections,
    prepare(included: readonly { id: string }[]) {
      const selected = new Set(included.map(item => item.id));
      const sending = pending.filter(item => selected.has(`lead-guidance:${item.id}`));
      if (!sending.length) return;
      const save = (status: 'deferred' | 'delivered') => {
        const updatedAt = new Date().toISOString();
        const batch = sending.map(record => ({
          ...record,
          status,
          updatedAt,
          ...(status === 'delivered' ? { deliveredTo: ['lead'] } : { reason: '等待 Lead 确认本轮已开始。' }),
        }));
        writeMathJsonDurable(receiptsFile(directory), store(runId, [...receipts, ...batch]));
      };
      save('deferred');
      return () => save('delivered');
    },
  };
}
