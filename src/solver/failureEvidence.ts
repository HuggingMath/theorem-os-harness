import path from 'node:path';
import { parseLeanDiagnosticOutput, renderLeanDiagnosticMessage } from '../math/leanDiagnosticMessages';
import { mathDigest } from '../math/mathRuntimeIo';
import type { SolverRunState } from './archive';
import { readDeclarationArtifacts } from './declarationArtifacts';
import { failureReport, proofDiagnostic, researchNotes, savedProgress, type FailureReport } from './failureReport';
import { failureSignature } from './feedback';
import { committedSource } from './problem';

/** A bounded observation survives clearing the candidate before a repair turn. */
export function describeProofCheck(state: Pick<SolverRunState, 'check' | 'failures'>) {
  const check = state.check;
  if (!check) return;
  if (
    !check.passed &&
    check.verification.results.some(result => /^Lean exited with status 12[67]\.$/u.test(result.error ?? ''))
  )
    return proofDiagnostic.safeParse({ commit: check.commit, outcome: 'unavailable' }).data;
  const signature = failureSignature(check);
  const digest = signature && mathDigest(signature);
  const occurrences = state.failures?.find(item => item.signature === digest)?.attempts;
  const outcome = check.passed ? 'passed' : check.verification.status === 'failed' ? 'failed' : 'unavailable';
  let error: string | undefined;
  if (outcome === 'failed') {
    for (const result of check.verification.results) {
      if (result.status !== 'failed') continue;
      const first = [result.stdoutPreview, result.stderrPreview]
        .flatMap(output => parseLeanDiagnosticOutput(output ?? '').messages)
        .find(message => message.severity === 'error');
      if (first) {
        error = renderLeanDiagnosticMessage(first).slice(0, 800);
        break;
      }
    }
  }
  return proofDiagnostic.safeParse({ commit: check.commit, outcome, error, occurrences }).data;
}

/** Only explicitly public fields from the latest complete update, never the surrounding notebook. */
export function parseResearchNotes(notes: string) {
  const lines = notes.split(/\r?\n/u);
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = /^\s*PROGRESS_JSON:\s*(\{.{1,4096}\})\s*$/u.exec(lines[i]!);
    if (!line) continue;
    try {
      const parsed = researchNotes.safeParse(JSON.parse(line[1]!));
      if (parsed.success && Object.values(parsed.data).some(Boolean)) return parsed.data;
    } catch {
      // A writer can be interrupted in the middle of an update.
    }
  }
}

function readNotes(tree: string, commit: string) {
  try {
    return parseResearchNotes(committedSource(tree, commit, 'RESEARCH.md'));
  } catch {
    // Missing or unfinished notes are expected at a hard stop.
  }
}

export function collectFailureReport(
  stateFile: string,
  state: SolverRunState | undefined,
  stop: FailureReport['stop'],
) {
  if (!state) return;
  const saved = savedProgress.safeParse(state.savedProofProgress).data;
  const lastCheck = describeProofCheck(state) ?? proofDiagnostic.safeParse(state.lastProofDiagnostic).data;
  let declarations: FailureReport['declarations'] = [];
  try {
    declarations = readDeclarationArtifacts(path.dirname(stateFile), state)
      .slice(-8)
      .map(item => ({ name: item.declaration.name.slice(0, 400), commit: item.proof.commit }));
  } catch {
    // An unavailable archive provides no evidence. Never change the run outcome.
  }
  return failureReport.safeParse({
    stop,
    saved,
    researcher: saved && readNotes(state.worktree, saved.commit),
    lastCheck,
    declarations,
  }).data;
}
