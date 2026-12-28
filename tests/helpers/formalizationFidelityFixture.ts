import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect } from 'vitest';
import type { FormalizationReferenceInput, FormalizationReferenceResult } from '../../src/math/formalizationReference';
import { mathDigest } from '../../src/math/mathRuntimeIo';

// Generated with the sandboxed Lean 4.37.1 comparator on 2026-12-28. The surrounding
// compilation and role sessions are synthetic.
export function receiptFixture() {
  const bytes = gunzipSync(
    fs.readFileSync(new URL('../fixtures/formalization-fidelity-v1-lean4.37.json.gz', import.meta.url)),
  );
  expect(mathDigest(bytes)).toBe('7e0c9ca1443ea4e7144e84e335cd25e473e97cf7703d4e221a162408e2787a74');
  return JSON.parse(bytes.toString('utf8')) as {
    input: FormalizationReferenceInput;
    positive: FormalizationReferenceResult;
    negativeInput: FormalizationReferenceInput;
    negative: FormalizationReferenceResult;
  };
}
