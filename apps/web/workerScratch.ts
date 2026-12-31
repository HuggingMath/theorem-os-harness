import fs from 'node:fs';
import path from 'node:path';
import { webProofJournalDirectory } from './proofJournal';

function checkedRoot(root: string) {
  if (!path.isAbsolute(root) || path.resolve(root) === '/' || /[,"\r\n]/u.test(root) || fs.realpathSync(root) !== root)
    throw new Error('Invalid worker volume root.');
  return root;
}

const bindOptions = (directory: string) =>
  ',volume-driver=local,volume-opt=type=none,volume-opt=o=bind,volume-opt=device=' + directory;

/** Docker seeds each anonymous volume from the image, including its uid and mode. */
export function workerScratch(root?: string, destination: '/var/tmp' | typeof webProofJournalDirectory = '/var/tmp') {
  const volume = 'type=volume,destination=' + destination;
  if (!root) return { mount: volume, dispose: async () => {} };
  const directory = fs.mkdtempSync(path.join(checkedRoot(root), 'job-'));
  return {
    mount: volume + bindOptions(directory),
    async dispose() {
      try {
        await fs.promises.rm(directory, { recursive: true, force: true, maxRetries: 2 });
      } catch {
        console.error('[worker_scratch_cleanup_failed]');
      }
    },
  };
}

/** A named recovery volume outlives the container. Keep the same name for pre-migration checkpoints. */
export function recoveryDirectory(root: string, id: string) {
  if (!/^[a-f0-9-]{36}$/u.test(id)) throw new Error('Invalid recovery id.');
  return path.join(checkedRoot(root), id);
}

export function recoveryMount(root: string | undefined, id: string, resume: boolean) {
  const volume = 'type=volume,source=theoremos-recovery-' + id + ',destination=/var/theoremos-recovery';
  if (!root) return volume;
  const directory = recoveryDirectory(root, id);
  if (resume) {
    if (!fs.existsSync(directory)) return volume;
    if (!fs.lstatSync(directory).isDirectory()) throw new Error('Invalid recovery volume directory.');
  } else {
    fs.mkdirSync(directory, { mode: 0o700 });
  }
  return volume + bindOptions(directory);
}
