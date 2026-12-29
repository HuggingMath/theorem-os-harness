import { formalizationProofRanges, eraseFormalizationProofs } from './formalizationSource';
import type { ImpactRow } from './formalizationImpactProtocol';
import { mathDigest } from './mathRuntimeIo';

/** Reconstruct the sandbox's one permitted edit from the current dependency graph. */
export function localProofRepair(draft: string, rows: ImpactRow[]) {
  const index = rows.findIndex(
    row => row.kind === 'theorem' && row.before.status === 'checked' && row.after.status === 'failed',
  );
  if (index < 0) return;
  const target = rows[index]!;
  const range = formalizationProofRanges(draft).find(item => item.name === target.name);
  if (!range) return;
  // A definition may itself use earlier definitions. Never import another theorem's proof.
  const used = new Set(target.after.deps);
  const definitions: string[] = [];
  for (let i = index - 1; i >= 0 && definitions.length < 8; i--) {
    const row = rows[i]!;
    if (!used.has(i) || row.kind !== 'definition') continue;
    definitions.push(row.name);
    for (const dep of row.after.deps) used.add(dep);
  }
  const proof = 'by simp +contextual' + (definitions.length ? ' [' + definitions.join(', ') + ']' : '');
  if (proof.length > 4096) return;
  const source = draft.slice(0, range.start) + proof + draft.slice(range.end);
  if (source === draft || eraseFormalizationProofs(source) !== eraseFormalizationProofs(draft)) return;
  return { source, edit: { ...range, proof, sha256: mathDigest(source) } };
}
