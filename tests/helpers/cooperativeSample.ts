import { loadWebSample } from '../../apps/web/sample';

/** Synthetic task revisions, projections and receipts for multi-agent tests. */
export function loadCooperativeSample() {
  const recording = loadWebSample(new URL('../fixtures/cooperative-residues.json', import.meta.url));
  if (!recording) throw new Error('Missing cooperative residue fixture');
  return recording;
}
