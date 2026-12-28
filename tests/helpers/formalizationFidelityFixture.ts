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
  expect(mathDigest(bytes)).toBe('f26a1127f76de0548385a4311e708bcf392a9488357bf83d3d800c7a9dd8c28f');
  return JSON.parse(bytes.toString('utf8')) as {
    input: FormalizationReferenceInput;
    positive: FormalizationReferenceResult;
    negativeInput: FormalizationReferenceInput;
    negative: FormalizationReferenceResult;
  };
}
