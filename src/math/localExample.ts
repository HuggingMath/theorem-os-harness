import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { MathProblemContract } from './contracts';
import { canonicalMathJson, mathDigest, readMathJson } from './mathRuntimeIo';
import { mathGitBytes, mathGitText } from './mathGit';
import { assertMathCanonicalPath } from './paths';

export const LOCAL_EXAMPLE_TOOLCHAIN = 'leanprover/lean4:v4.37.1';

// The retired v1 format lacked dependency digests. Pin the canonical receipt fields
// and the protected file digests to validate existing records without shipping a task.
const receiptDigest = 'b6455d320aca50544f87693d53b5d77b6cc11bcbdb2abfca7d74c2b4dddd24df';
const protectedFilesDigest = '599c400db42d04f86ff4c8e2834ca14e6129c9651f5e539c0844c99e644ec862';

const receiptSchema = z
  .object({
    schema: z.literal('theorem-os.local-example.v1'),
    workspaceRoot: z.string(),
    projectRoot: z.string(),
    activeProblemPath: z.string(),
    contract: z.record(z.unknown()),
    trustedFiles: z.array(z.string()),
    solverOwnedFiles: z.array(z.string()),
    publicObligations: z.array(z.object({ name: z.string(), declarationHash: z.string() }).strict()),
  })
  .strict();
export type LocalExampleReceipt = {
  schema: 'theorem-os.local-example.v1';
  workspaceRoot: string;
  projectRoot: string;
  activeProblemPath: string;
  contract: MathProblemContract;
  trustedFiles: string[];
  solverOwnedFiles: string[];
  publicObligations: { name: string; declarationHash: string }[];
};

export function readLocalExampleReceipt(file: string): LocalExampleReceipt {
  const parsed = receiptSchema.parse(readMathJson(file));
  const { workspaceRoot, projectRoot, activeProblemPath, ...pinned } = parsed;
  const workspace = fs.realpathSync(workspaceRoot);
  assertMathCanonicalPath(workspace);
  const relative = path.relative(workspace, projectRoot);
  if (
    workspaceRoot !== workspace ||
    projectRoot !== path.join(workspace, relative) ||
    activeProblemPath !== path.join(workspace, 'active-problem.json') ||
    path.resolve(file) !== activeProblemPath ||
    mathDigest(canonicalMathJson({ relative, ...pinned })) !== receiptDigest
  )
    throw new Error('Local example identity changed; prepare a new case.');

  const options = { timeout: 30_000, maxBuffer: 8_000 };
  const initial = mathGitText(workspace, ['--no-replace-objects', 'rev-list', '--max-parents=0', 'HEAD'], options);
  const toolchain = mathGitBytes(
    workspace,
    ['--no-replace-objects', 'cat-file', 'blob', initial + ':' + relative + '/lean-toolchain'],
    options,
  ).toString('utf8');
  const releases = [LOCAL_EXAMPLE_TOOLCHAIN, 'leanprover/lean4:v4.36.0', 'leanprover/lean4:v4.33.0'];
  const files: Record<string, string> = {};
  for (const name of parsed.trustedFiles) {
    const target = path.join(projectRoot, name);
    assertMathCanonicalPath(target);
    const bytes = fs.readFileSync(target);
    if (name === 'lean-toolchain') {
      if (!releases.some(release => toolchain === release + '\n') || bytes.toString('utf8') !== toolchain)
        throw new Error('Local example protected file changed: lean-toolchain');
    } else files[name] = mathDigest(bytes);
  }
  if (mathDigest(canonicalMathJson(files)) !== protectedFilesDigest)
    throw new Error('Local example protected file changed');
  return parsed as unknown as LocalExampleReceipt;
}
