import { parseLeanDiagnosticOutput } from './leanDiagnosticMessages';
import type { LeanDiagnosticMessage } from './leanTypes';
import { leanCompilerLimits } from './mathRuntimeEnvironment';
import type { LeanCompilationResult } from './leanCompilationCache';

type Result = LeanCompilationResult & {
  errorCode?: string;
  sourceDiagnostics?: { stdout?: LeanDiagnosticMessage; stderr?: LeanDiagnosticMessage };
};

const linterFailure = /^linter ([\w.]+) failed: maximum recursion depth has been reached\b/iu;

function depthErrors(result: Result) {
  if (!result.started || result.exitCode !== 1 || result.aborted || result.timedOut || result.errorCode) return [];
  const errors = [
    ...parseLeanDiagnosticOutput(result.stdout).messages,
    ...parseLeanDiagnosticOutput(result.stderr).messages,
    ...Object.values(result.sourceDiagnostics ?? {}),
  ];
  return errors.filter(
    (message): message is LeanDiagnosticMessage =>
      message?.severity === 'error' &&
      (message.code === 'runtime.maxRecDepth' ||
        linterFailure.test(message.message) ||
        /^maximum recursion depth has been reached\b/iu.test(message.message)),
  );
}

/** Retry only the affected compilation, sharing its deadline. Preserve the last process's raw streams and hashes. */
export async function runLeanWithDepthRetry<T extends Result>(
  input: {
    env: NodeJS.ProcessEnv;
    signal?: AbortSignal;
    deadline: number;
    file: string;
    source: () => string;
    sourceLineOffset?: number;
    current?: () => boolean;
  },
  compile: (flags: string[], timeoutMs: number) => Promise<T>,
): Promise<T & { depthRetry?: string }> {
  const { heartbeats, depth, retryDepth } = leanCompilerLimits(input.env);
  const flags = (limit: number) => [`-DmaxHeartbeats=${heartbeats}`, `-DmaxRecDepth=${limit}`];
  const first = await compile(flags(depth), Math.max(1, input.deadline - Date.now()));
  if (!retryDepth || input.signal?.aborted) return first;
  const initialErrors = depthErrors(first);
  if (!initialErrors.length || Date.now() >= input.deadline || input.current?.() === false) return first;
  const remaining = input.deadline - Date.now();
  if (remaining <= 0 || input.signal?.aborted) return first;
  const last = await compile(flags(retryDepth), remaining);
  let depthRetry = `maxRecDepth ${depth} -> ${retryDepth} for ${input.file}.`;
  const position = (error: LeanDiagnosticMessage) =>
    JSON.stringify([error.file, error.line, error.column, linterFailure.exec(error.message)?.[1]]);
  const positions = new Set(initialErrors.map(position));
  const repeated = depthErrors(last).filter(error => positions.has(position(error)));
  if (repeated.length && input.current?.() !== false) {
    const lines = input.source().split(/\r?\n/u);
    const locations = new Set<string>();
    const linters = new Set<string>();
    for (const error of repeated) {
      const linter = linterFailure.exec(error.message)?.[1];
      if (linter) {
        linters.add(linter);
        continue;
      }
      const { column } = error;
      if (!error.line || column === undefined) continue;
      // A declaration check may prepend imports or append generated checks to the proof.
      const line = error.line - (input.sourceLineOffset ?? 0);
      if (line < 1 || line > lines.length) continue;
      if (locations.size >= 8) continue;
      const snippet = Array.from(lines[line - 1])
        .slice(Math.max(0, column - 60), column + 120)
        .join('')
        .trim();
      locations.add(`${input.file}:${line}:${column + 1}${snippet ? ' ' + JSON.stringify(snippet) : ''}`);
    }
    if (linters.size)
      depthRetry += ' Linter recursion limit reached at both depths in ' + [...linters].join(', ') + '.';
    if (locations.size)
      depthRetry +=
        ' Recursion limit reached at both depths. Split the failing step or use a more explicit proof.\n' +
        [...locations].join('\n');
  }
  return { ...last, durationMs: first.durationMs + last.durationMs, depthRetry };
}
