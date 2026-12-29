import fs from 'node:fs';
import path from 'node:path';
import { getLeanTaskEnvironment, type LeanTaskEnvironment } from '../math/leanTaskEnvironment';
import { bindLeanPackages, prepareLeanDiagnosticOverrides, runLeanDiagnostics } from '../math/leanDiagnostics';
import { checkResolvedLeanToolchainReadiness } from '../math/leanToolchainReadiness';
import { MATH_PROOF_ENVIRONMENT_ENV, prepareMathProofEnvironment } from '../math/mathProofEnvironment';
import { DEFAULT_MATH_PROOF_ENVIRONMENT_CACHE_ROOT } from '../math/mathProofEnvironmentCache';
import { resolveMathematicsRuntimeEnvironment } from '../math/mathRuntimeEnvironment';
import { canonicalMathJson, readMathText, writeMathFrozen } from '../math/mathRuntimeIo';
import { assertMathCanonicalPath } from '../math/paths';
import { resolveMathematicsLakePackagesCache } from '../math/verifier';
import { selectFormalizationLibraryPack, type FormalizationLibrary } from '../math/formalizationLibrary';
import { installLibraryPack } from '../math/libraryPacks';

export type FormalizationQueryOptions = {
  env: NodeJS.ProcessEnv;
  signal?: AbortSignal;
  timeoutMs: number;
  library?: FormalizationLibrary;
};

/** Run only the host query and its frozen imports. The query decides how to elaborate the source files. */
export async function runFormalizationQuery(
  directory: string,
  environment: LeanTaskEnvironment,
  files: Record<string, string> & { 'Formalization.lean': string },
  queryFile: string,
  options: FormalizationQueryOptions,
) {
  options.signal?.throwIfAborted();
  directory = path.resolve(directory);
  assertMathCanonicalPath(directory);
  if (fs.existsSync(directory)) throw new Error('Formalization query needs a fresh directory.');
  const failure =
    queryFile === 'FormalizationRefutation.lean'
      ? 'formalization_refutation_harness_failed'
      : 'formalization_impact_harness_failed';
  const config = getLeanTaskEnvironment(environment),
    deadlineAt = Date.now() + options.timeoutMs;
  const remaining = () => Math.max(1, deadlineAt - Date.now());
  const project = path.join(directory, 'project');
  fs.mkdirSync(project, { recursive: true, mode: 0o700 });
  for (const [file, contents] of Object.entries(config.files)) writeMathFrozen(path.join(project, file), contents);
  const libraryPack = options.library
    ? selectFormalizationLibraryPack(options.library, files['Formalization.lean'])
    : undefined;
  if (libraryPack)
    installLibraryPack(project, libraryPack, {
      trustedFiles: Object.keys(config.files),
      solverOwnedFiles: Object.keys(files),
    });
  for (const [file, contents] of Object.entries(files)) writeMathFrozen(path.join(project, file), contents);
  let proofEnvironment: Awaited<ReturnType<typeof prepareMathProofEnvironment>> | undefined;
  let diagnostics: Awaited<ReturnType<typeof runLeanDiagnostics>>;
  try {
    let env = resolveMathematicsRuntimeEnvironment(options.env);
    const readiness = checkResolvedLeanToolchainReadiness({
      projectRoot: project,
      env,
      timeoutMs: Math.min(10_000, remaining()),
    });
    if (readiness.status !== 'ready')
      throw new Error(failure + ': Lean toolchain unavailable: ' + readiness.diagnostics);
    const packages = resolveMathematicsLakePackagesCache(project, env);
    const manifest = JSON.parse(config.files['lake-manifest.json']) as { packages: unknown[] };
    if (!packages && manifest.packages.length) throw new Error(failure + ': Lake packages unavailable');
    if (packages) {
      bindLeanPackages(project, packages);
      proofEnvironment = await prepareMathProofEnvironment(project, packages, {
        env,
        signal: options.signal,
        deadlineAt,
        cacheRoot: DEFAULT_MATH_PROOF_ENVIRONMENT_CACHE_ROOT,
      });
      env = { ...env, [MATH_PROOF_ENVIRONMENT_ENV]: proofEnvironment.environmentValue };
      prepareLeanDiagnosticOverrides(project);
    }
    diagnostics = await runLeanDiagnostics({
      projectRoot: project,
      files: [...(libraryPack?.modules.map(module => module.file) ?? []), queryFile],
      env,
      signal: options.signal,
      timeoutMs: remaining(),
      outputLimit: 200_000,
    });
  } finally {
    await proofEnvironment?.dispose();
  }
  options.signal?.throwIfAborted();
  const read = (relative: string) => {
    const file = path.join(project, relative);
    assertMathCanonicalPath(file);
    return fs.existsSync(file) ? readMathText(file, 1_000_000) : undefined;
  };
  writeMathFrozen(path.join(directory, 'diagnostics.json'), canonicalMathJson(diagnostics) + '\n');
  return { diagnostics, read };
}
