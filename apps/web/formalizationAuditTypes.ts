import { z } from 'zod';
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

/** Server-only input; compiled evidence does not enter the browser's type dependency graph. */
export type WorkerFormalizationAuditInput = Pick<
  WorkerFormalizationInput,
  'id' | 'original' | 'environment' | 'model' | 'effort' | 'apiKey' | 'provider' | 'maxRunSeconds' | 'maxTotalTokens'
> & {
  operation: 'audit';
  evidence: DirectFormalizationEvidence;
};
