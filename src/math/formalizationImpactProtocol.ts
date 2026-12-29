import { z } from 'zod';

const digest = z.string().regex(/^[a-f0-9]{64}$/u);
const position = z.number().int().positive().max(131073);
const index = z.number().int().min(0).max(255);
// Only short mathematical fragments cross the worker boundary. Keep raw diagnostics local.
const expression = z
  .string()
  .min(1)
  .max(384)
  .refine(
    value => value === value.trim() && !/[\p{Cc}\p{Cf}\\"\x60]|\/(?! )|\b(?:sk-|Bearer |https?:|file:)/iu.test(value),
  );
const location = z.object({ line: position, column: position }).strict();
export const impactErrorKindSchema = z.enum(['mismatch', 'goals', 'rfl', 'rewrite', 'identifier', 'tactic', 'other']);
export const impactErrorSchema = z
  .object({
    line: position,
    column: position,
    kind: impactErrorKindSchema,
    endColumn: position.optional(),
    types: z.object({ actual: expression, expected: expression }).strict().optional(),
    goal: expression.optional(),
  })
  .strict()
  .refine(
    e =>
      (!e.types || e.kind === 'mismatch') &&
      (!e.goal || e.kind === 'goals' || e.kind === 'rfl' || e.kind === 'rewrite') &&
      (e.endColumn === undefined || e.endColumn > e.column),
  );

// Indices refer to declarations in file order. Each version has its own edges.
export const impactProofSchema = z
  .object({
    line: position,
    deps: z.array(index).max(256),
    status: z.enum(['checked', 'failed', 'placeholder', 'blocked', 'unsupported', 'unknown']),
    error: impactErrorSchema.optional(),
    placeholder: location.optional(),
    blockedBy: index.optional(),
    axiom: z.string().min(1).max(512).optional(),
  })
  .strict();
export type ImpactProof = z.infer<typeof impactProofSchema>;
const row = z
  .object({
    name: z.string().min(1),
    kind: z.enum(['theorem', 'definition', 'instance']),
    before: impactProofSchema,
    after: impactProofSchema,
  })
  .strict();
export type ImpactRow = z.infer<typeof row>;

const repairSchema = z
  .object({
    name: z.string().min(1),
    start: z.number().int().nonnegative().max(131072),
    end: position,
    proof: z.string().min(1).max(4096),
    sha256: digest,
    proofs: z.array(impactProofSchema).min(1).max(256),
  })
  .strict();
export type ProofRepair = z.infer<typeof repairSchema>;

function validProofs(proofs: ImpactProof[]) {
  return proofs.every((item, i) => {
    if (item.deps.some(dep => dep >= i) || new Set(item.deps).size !== item.deps.length) return false;
    if (
      (item.status === 'failed') !== !!item.error ||
      (item.placeholder && item.status !== 'placeholder') ||
      (item.status === 'unsupported') !== !!item.axiom ||
      (item.status === 'blocked') !== (item.blockedBy !== undefined)
    )
      return false;
    if (
      item.blockedBy !== undefined &&
      (!item.deps.includes(item.blockedBy) || proofs[item.blockedBy]!.status === 'checked')
    )
      return false;
    return item.status !== 'checked' || item.deps.every(dep => proofs[dep]!.status === 'checked');
  });
}

export function validRepair(rows: ImpactRow[], repair: ProofRepair) {
  const index = rows.findIndex(
    row => row.kind === 'theorem' && row.before.status === 'checked' && row.after.status === 'failed',
  );
  return (
    index >= 0 &&
    rows[index]!.name === repair.name &&
    repair.start < repair.end &&
    repair.proofs.length === rows.length &&
    repair.proofs[index]!.status === 'checked' &&
    validProofs(repair.proofs) &&
    rows.every((row, i) => {
      const status = repair.proofs[i]!.status;
      return status === 'checked' || status === row.after.status;
    })
  );
}

const inspectionStatus = z.enum(['checked', 'unavailable', 'timed_out']);
const diagnosisRow = row.pick({ name: true, kind: true }).extend({ proof: impactProofSchema });
export const draftDiagnosisSchema = z
  .object({
    draftSha256: digest,
    snapshotDigest: digest,
    status: inspectionStatus,
    rows: z.array(diagnosisRow).max(256),
  })
  .strict()
  .refine(({ status, rows }) =>
    status === 'checked' ? rows.length > 0 && validProofs(rows.map(row => row.proof)) : !rows.length,
  );
export type DraftDiagnosis = z.infer<typeof draftDiagnosisSchema>;

export const draftImpactSchema = z
  .object({
    baseId: z.string().uuid(),
    baseSha256: digest,
    draftSha256: digest,
    snapshotDigest: digest,
    targets: z.array(z.string().min(1)).min(1).max(256),
    status: inspectionStatus,
    rows: z.array(row).max(256),
    repair: repairSchema.optional(),
  })
  .strict()
  .refine(({ status, rows, repair }) => {
    if (status !== 'checked') return !rows.length && !repair;
    return (
      rows.length > 0 &&
      validProofs(rows.map(row => row.before)) &&
      validProofs(rows.map(row => row.after)) &&
      (!repair || validRepair(rows, repair))
    );
  });
export type DraftImpact = z.infer<typeof draftImpactSchema>;
