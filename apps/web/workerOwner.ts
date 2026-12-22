import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const workerOwnerLabel = 'org.theoremos.data-owner';
export const workerOwnerPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

export function readWorkerOwner(dataRoot: string): string | undefined {
  try {
    const value = fs.readFileSync(path.join(dataRoot, 'operations', 'worker-owner'), 'utf8').trim();
    if (!workerOwnerPattern.test(value)) throw new Error('invalid_worker_owner');
    return value;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

export function ensureWorkerOwner(dataRoot: string): string {
  const existing = readWorkerOwner(dataRoot);
  if (existing) return existing;
  const directory = path.join(dataRoot, 'operations');
  const id = crypto.randomUUID();
  const temporary = path.join(directory, `.worker-owner-${id}`);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  fs.writeFileSync(temporary, id, { flag: 'wx', mode: 0o600 });
  try {
    // Publish complete bytes without replacing an ID another starter has already used.
    fs.linkSync(temporary, path.join(directory, 'worker-owner'));
    return id;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const winner = readWorkerOwner(dataRoot);
    if (!winner) throw new Error('worker_owner_disappeared');
    return winner;
  } finally {
    fs.unlinkSync(temporary);
  }
}
