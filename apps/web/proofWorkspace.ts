import fs from 'node:fs';
import path from 'node:path';

const mib = 1024 * 1024;

export const proofWorkspaceBytes = (mathlib: boolean) => (mathlib ? 3072 : 1536) * mib;

export function reserveProofWorkspace(root: string) {
  const volume = fs.statfsSync(root);
  const bytes = Math.min(128 * mib, Math.max(mib, Math.floor((volume.blocks * volume.bsize) / 32)));
  const reserve = path.join(root, '.exit-reserve');
  let descriptor: number | undefined = fs.openSync(reserve, 'wx', 0o600);
  const release = () => {
    if (descriptor === undefined) return;
    fs.closeSync(descriptor);
    descriptor = undefined;
  };
  try {
    fs.unlinkSync(reserve);
    const page = Buffer.alloc(mib);
    for (let remaining = bytes; remaining > 0; remaining -= page.length)
      fs.writeFileSync(descriptor, page.subarray(0, Math.min(remaining, page.length)));
  } catch (error) {
    release();
    throw error;
  }
  let low = false;
  const beforeSave = (stateFile: string) => {
    if (low) return;
    const space = fs.statfsSync(root);
    const stateBytes = fs.statSync(stateFile, { throwIfNoEntry: false })?.size ?? 0;
    if (space.bavail * space.bsize > Math.max(bytes, stateBytes * 3) && (!space.files || space.ffree > 64)) return;
    low = true;
    release();
  };
  const check = (stateFile: string) => {
    beforeSave(stateFile);
    if (low) throw new Error('math_workspace_full');
  };
  return { check, beforeSave, release };
}
