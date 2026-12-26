import { z } from 'zod';
import { REFUTATION_AXIOM_ALLOWLIST } from '../../src/math/formalizationRefutation';
import { webLimits } from './shared';
import type { DirectFormalizationEvidence } from '../../src/math/formalization';
import type { WorkerFormalizationInput } from './formalizationTypes';

export const webFixedDraftSchema = z
  .string()
  .min(1)
  .max(webLimits.maxSourceBytes)
  .refine(
    value =>
      value.trim().length > 0 &&
      Buffer.byteLength(value) <= webLimits.maxSourceBytes &&
      Buffer.from(value).toString() === value &&
      !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(value),
  );

const digest = z.string().regex(/^[a-f0-9]{64}$/u);
const target = z.string().min(1).max(240);
export const draftSearchSchema = z
  .object({
    sourceSha256: digest,
    snapshotDigest: digest,
    status: z.enum(['checked', 'timed_out', 'unavailable']),
    targets: z.array(target).max(8),
    refutations: z
      .array(
        z
          .object({
            target,
            proof: z.string().min(1).max(16_000),
            opens: z.array(z.string().max(512)).max(16),
            witness: z.string().max(512),
            kind: z.enum(['zero_error_converse', 'unit_subdivision']).optional(),
            axioms: z.array(z.string().refine(name => REFUTATION_AXIOM_ALLOWLIST.includes(name))).max(3),
          })
          .strict(),
      )
      .max(8),
  })
  .strict();
export type DraftSearch = z.infer<typeof draftSearchSchema>;

/** Server-only input; compiled evidence does not enter the browser's type dependency graph. */
export type WorkerFormalizationAuditInput = Pick<
  WorkerFormalizationInput,
  'id' | 'original' | 'environment' | 'model' | 'effort' | 'apiKey' | 'provider' | 'maxRunSeconds' | 'maxTotalTokens'
> & {
  operation: 'audit';
  evidence: DirectFormalizationEvidence;
};
