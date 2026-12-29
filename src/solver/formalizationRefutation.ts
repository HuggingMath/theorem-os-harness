import crypto from 'node:crypto';
import path from 'node:path';
import { eraseFormalizationProofs } from '../math/formalizationSource';
import {
  refutationQuery,
  refutationSentinelHealthy,
  refutationVerdict,
  type FormalizationRefutationProbe,
  type RefutationVerdict,
} from '../math/formalizationRefutation';
import type { LeanTaskEnvironment } from '../math/leanTaskEnvironment';
import { canonicalMathJson, mathDigest, writeMathFrozen } from '../math/mathRuntimeIo';
import { runFormalizationQuery, type FormalizationQueryOptions } from './formalizationQuery';

export type FormalizationRefutationCheck = {
  schema: 'theorem-os.formalization-refutation-check.v1';
  status: 'checked' | 'unavailable';
  sourceSha256: string;
  probes: (FormalizationRefutationProbe & RefutationVerdict)[];
  timedOut: boolean;
};

const frozenJson = (file: string, value: unknown) => writeMathFrozen(file, canonicalMathJson(value) + '\n');

/**
 * Elaborate refuter proofs against the erased candidate in a fresh project. The result
 * can only reject a candidate; `unavailable` (timeout before the harness ran) rejects nothing.
 */
export async function checkFormalizationRefutations(
  directory: string,
  source: string,
  environment: LeanTaskEnvironment,
  probes: readonly FormalizationRefutationProbe[],
  options: FormalizationQueryOptions & { nonce?: string },
): Promise<FormalizationRefutationCheck> {
  options.signal?.throwIfAborted();
  source = eraseFormalizationProofs(source);
  const nonce = options.nonce ?? crypto.randomBytes(16).toString('hex');
  const { query, sentinelFile, resultFiles } = refutationQuery('Formalization', probes, nonce);
  const queryFile = 'FormalizationRefutation.lean';
  const { diagnostics, read } = await runFormalizationQuery(
    directory,
    environment,
    { 'Formalization.lean': source, [queryFile]: query },
    queryFile,
    options,
  );
  const sentinel = read(sentinelFile);
  const timedOut = Boolean(diagnostics.timedOut);
  if (!refutationSentinelHealthy(sentinel, nonce)) {
    // A timeout can end Lean before it reaches the harness; anything else means the harness is broken.
    if (sentinel === undefined && timedOut) {
      const result: FormalizationRefutationCheck = {
        schema: 'theorem-os.formalization-refutation-check.v1',
        status: 'unavailable',
        sourceSha256: mathDigest(source),
        probes: probes.map(probe => ({ ...probe, status: 'not-refuted', reason: 'timed out' })),
        timedOut,
      };
      frozenJson(path.join(directory, 'refutation.json'), result);
      return result;
    }
    throw new Error(
      'formalization_refutation_harness_failed: sentinel probe ' +
        (sentinel === undefined ? 'missing' : 'invalid') +
        '\nRefutation diagnostics: ' +
        directory,
    );
  }
  const result: FormalizationRefutationCheck = {
    schema: 'theorem-os.formalization-refutation-check.v1',
    status: 'checked',
    sourceSha256: mathDigest(source),
    timedOut,
    probes: probes.map((probe, index) => ({
      ...probe,
      ...refutationVerdict(read(resultFiles[index]!), nonce, String(index)),
    })),
  };
  frozenJson(path.join(directory, 'refutation.json'), result);
  return result;
}
