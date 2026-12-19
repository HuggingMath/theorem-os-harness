import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  canonicalMathJson,
  mathDigest,
  mathFileIdentity,
  readMathText,
  syncMathDirectory,
  writeMathJsonDurable,
} from '../../src/math/mathRuntimeIo';
import { readSolverRunState, type SolverRunState } from '../../src/solver/archive';
import type { WebLibraryRound } from './libraryResearch';
import type { WebRecoveryPoint, WorkerInput } from './shared';
import { proofWorkspaceBytes } from './proofWorkspace';

type Seed = WebLibraryRound['seed'];
type Manifest = {
  schema: 'theorem-os.proof-recovery.v1';
  webRunId: string;
  directory: string;
  seed: Seed;
  requestDigest: string;
  solverRunId: string;
  threadId: string;
  turns: number;
  receiptDigest: string;
  sequence: number;
  executionMs: number;
  treeDigest: string;
};

function invalid(): never {
  throw new Error('math_recovery_invalid');
}

function requestDigest({ id, input, provider, researchConfiguration }: WorkerInput) {
  const {
    providerId,
    model,
    effort,
    environment = 'standard',
    source,
    task,
    workers,
    coordination,
    maxTurns,
    maxRunSeconds,
    maxTotalTokens,
    knowledgeDigest,
    researchMode,
    skillLoading,
    nativeTeamCapacity,
    nativeTeamPreferredProfiles,
    planApproval,
    modulePlan,
    portfolioExploration,
    portfolioSeconds,
    formalizationId,
  } = input;
  return mathDigest(
    canonicalMathJson({
      id,
      provider,
      researchConfiguration,
      providerId,
      model,
      effort,
      environment,
      source,
      task,
      workers,
      coordination,
      maxTurns,
      maxRunSeconds,
      maxTotalTokens,
      knowledgeDigest,
      researchMode,
      skillLoading,
      nativeTeamCapacity,
      nativeTeamPreferredProfiles,
      planApproval,
      modulePlan,
      portfolioExploration,
      portfolioSeconds,
      formalizationId,
    }),
  );
}

function bridge(directory: string) {
  return JSON.parse(readMathText(path.join(directory, 'web-bridge.json'), 32768));
}

function assertIdentity(state: SolverRunState, manifest: Manifest, request: WorkerInput) {
  const meta = bridge(manifest.directory);
  if (
    state.writerProcess ||
    state.writerStopUnconfirmed ||
    !state.threadId ||
    state.threadId !== manifest.threadId ||
    state.turns !== manifest.turns ||
    state.model !== request.input.model ||
    state.effort !== request.input.effort ||
    state.runId !== manifest.solverRunId ||
    state.problem.receiptDigest !== manifest.receiptDigest ||
    state.worktree !== path.join(manifest.directory, 'result.json.runtime/worktree') ||
    meta.webRunId !== request.id ||
    meta.solverRunId !== state.runId ||
    meta.sequence !== manifest.sequence ||
    meta.libraryRound ||
    !Number.isSafeInteger(meta.sequence) ||
    meta.sequence < 1
  )
    invalid();
  const requests = state.requestUsageAccounting,
    turns = state.usageAccounting;
  const unsettled = requests
    ? requests.incomplete ||
      requests.pendingRequests ||
      requests.startedRequests !== requests.reportedRequests ||
      requests.receipts?.some(receipt => receipt.status !== 'reported')
    : turns && (turns.incomplete || turns.pending || turns.startedTurns !== turns.reportedTurns);
  if (unsettled) throw new Error('math_recovery_unavailable');
}

function excluded(relative: string) {
  if (
    relative.startsWith('codex/') &&
    !/^codex\/(?:runtime$|(?:runtime\/)?(?:sessions(?:\/|$)|session_index\.jsonl$|\.state(?:$|\/state_\d+\.sqlite(?:-wal)?$))|config\.toml$|models\.json$)/u.test(
      relative,
    )
  )
    return true;
  return (
    /(?:^|\/)\.lake(?:\/|$)/u.test(relative) || ['web-bridge.lock', 'result.json.runtime/run.lock'].includes(relative)
  );
}

type CopiedFile = { identity: string; file: string; digest: string };

function transferTree(
  source: string,
  destination: string,
  request: WorkerInput,
  threadId: string,
  previous?: Map<string, CopiedFile>,
) {
  const saving = previous !== undefined;
  const copied = new Map<string, CopiedFile>();
  const limit = proofWorkspaceBytes(request.input.environment === 'mathlib');
  const tree = crypto.createHash('sha256');
  const chunk = Buffer.allocUnsafe(1024 * 1024);
  const secret = Buffer.from(request.input.apiKey);
  let history = false,
    count = 0,
    bytes = 0;
  const visit = (relative: string) => {
    const from = path.join(source, relative),
      to = path.join(destination, relative);
    const before = fs.lstatSync(from, { bigint: true });
    if (++count > 100000 || relative.length > 2048 || before.isSymbolicLink()) invalid();
    const mode = Number(before.mode) & 0o777;
    tree.update(JSON.stringify([relative, mode, before.isDirectory() ? null : Number(before.size)]));
    if (before.isDirectory()) {
      fs.mkdirSync(to, { mode: 0o700 });
      for (const entry of fs.readdirSync(from).sort()) {
        const name = path.join(relative, entry);
        if (saving && excluded(name)) continue;
        visit(name);
      }
      fs.chmodSync(to, mode);
      if (saving) syncMathDirectory(to);
    } else {
      if (!before.isFile() || before.nlink > (saving ? 1n : 2n) || (bytes += Number(before.size)) > limit) invalid();
      const identity = mathFileIdentity(before);
      const prior = previous?.get(relative);
      const rollout = /^codex\/(?:runtime\/)?sessions\//u.test(relative) && relative.endsWith(`-${threadId}.jsonl`);
      if (
        prior?.identity === identity &&
        !rollout &&
        relative !== 'result.json.runtime/state.json' &&
        relative !== 'web-bridge.json'
      ) {
        fs.linkSync(prior.file, to);
        copied.set(relative, { ...prior, file: to });
        tree.update(prior.digest);
        return;
      }
      const hash = crypto.createHash('sha256');
      const input = fs.openSync(from, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
      try {
        if (mathFileIdentity(before) !== mathFileIdentity(fs.fstatSync(input, { bigint: true }))) invalid();
        const output = fs.openSync(to, 'wx', 0o600);
        try {
          let tail = Buffer.alloc(0);
          for (let offset = 0; offset < Number(before.size);) {
            const length = fs.readSync(input, chunk, 0, Math.min(chunk.length, Number(before.size) - offset), offset);
            if (!length) invalid();
            const piece = chunk.subarray(0, length);
            if (secret.length) {
              if (piece.includes(secret) || Buffer.concat([tail, piece.subarray(0, secret.length)]).includes(secret))
                invalid();
              tail = Buffer.from(piece.subarray(Math.max(0, length - secret.length)));
            }
            if (!offset && rollout) {
              const first = piece.indexOf(10);
              if (first < 0) invalid();
              const meta = JSON.parse(piece.subarray(0, first).toString());
              if (history || meta.type !== 'session_meta' || meta.payload?.id !== threadId) invalid();
              history = true;
            }
            hash.update(piece);
            fs.writeFileSync(output, piece);
            offset += length;
          }
          fs.fchmodSync(output, mode);
          if (saving) fs.fsyncSync(output);
        } finally {
          fs.closeSync(output);
        }
      } finally {
        fs.closeSync(input);
      }
      const digest = hash.digest('hex');
      tree.update(digest);
      if (saving) copied.set(relative, { file: to, identity, digest });
    }
    if (mathFileIdentity(before) !== mathFileIdentity(fs.lstatSync(from, { bigint: true }))) invalid();
  };
  visit('');
  if (!history) invalid();
  return { treeDigest: tree.digest('hex'), copied };
}

export function proofRecovery(volume: string, root: string, request: WorkerInput) {
  const head = path.join(volume, 'head.json');
  const pending = path.join(volume, 'pending');
  let previous = new Map<string, CopiedFile>();
  const current = () => {
    const value = JSON.parse(readMathText(head, 1024));
    if (![0, 1].includes(value.slot) || !/^[a-f0-9]{64}$/u.test(value.digest)) invalid();
    return value as { slot: number; digest: string };
  };
  const beforeDispatch = () => {
    try {
      if (!fs.existsSync(pending)) writeMathJsonDurable(pending, { webRunId: request.id });
    } catch (cause) {
      throw new Error('math_persistence_failed', { cause });
    }
  };
  function save(directory: string, seed: Seed, state: SolverRunState, executionMs: number): WebRecoveryPoint {
    if (!state.threadId || !state.turns || state.writerProcess) invalid();
    const manifest: Manifest = {
      schema: 'theorem-os.proof-recovery.v1',
      webRunId: request.id,
      directory,
      seed,
      requestDigest: requestDigest(request),
      solverRunId: state.runId,
      threadId: state.threadId,
      turns: state.turns,
      receiptDigest: state.problem.receiptDigest,
      sequence: bridge(directory).sequence,
      executionMs,
      treeDigest: '',
    };
    assertIdentity(state, manifest, request);
    const slot = fs.existsSync(head) ? 1 - current().slot : 0;
    const target = path.join(volume, String(slot));
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { mode: 0o700 });
    const tree = path.join(target, 'tree');
    const snapshot = transferTree(directory, tree, request, state.threadId, previous);
    manifest.treeDigest = snapshot.treeDigest;
    const archived = readSolverRunState(path.join(tree, 'result.json.runtime/state.json'));
    assertIdentity(archived, manifest, request);
    if (
      archived.taskDigest !== state.taskDigest ||
      archived.buildDigest !== state.buildDigest ||
      archived.environmentDigest !== state.environmentDigest ||
      archived.problem.workspace !== seed.workspaceRoot
    )
      invalid();
    const digest = mathDigest(canonicalMathJson(manifest));
    writeMathJsonDurable(path.join(target, 'manifest.json'), manifest);
    previous = new Map();
    writeMathJsonDurable(head, { slot, digest });
    previous = snapshot.copied;
    fs.rmSync(pending, { force: true });
    syncMathDirectory(volume);
    return { digest, solverRunId: state.runId, sequence: manifest.sequence, turns: state.turns };
  }
  function restore() {
    const resume = request.resume;
    if (!resume || !fs.existsSync(head) || fs.existsSync(pending)) throw new Error('math_recovery_unavailable');
    const { slot, digest } = current();
    if (resume.point.digest !== digest) invalid();
    const target = path.join(volume, String(slot));
    if (!fs.lstatSync(target).isDirectory()) invalid();
    const text = readMathText(path.join(target, 'manifest.json'), 65536);
    if (mathDigest(text) !== digest) invalid();
    const manifest: Manifest = JSON.parse(text);
    const { directory, seed, sequence, executionMs } = manifest;
    if (
      manifest.schema !== 'theorem-os.proof-recovery.v1' ||
      manifest.webRunId !== request.id ||
      manifest.requestDigest !== requestDigest(request) ||
      manifest.solverRunId !== resume.point.solverRunId ||
      manifest.turns !== resume.point.turns ||
      sequence !== resume.point.sequence ||
      resume.sequence < sequence ||
      !Number.isSafeInteger(executionMs) ||
      executionMs < 0 ||
      path.dirname(directory) !== root ||
      !/^run-[a-zA-Z0-9]+$/u.test(path.basename(directory)) ||
      fs.existsSync(directory) ||
      !Object.values(seed).every(file => path.resolve(file).startsWith(directory + path.sep))
    )
      invalid();
    const remaining = request.input.maxRunSeconds - Math.ceil(executionMs / 1000);
    if (
      (request.input.maxRunSeconds && remaining <= 0) ||
      (request.input.maxTurns && manifest.turns >= request.input.maxTurns)
    )
      throw new Error('math_recovery_unavailable');
    try {
      if (
        transferTree(path.join(target, 'tree'), directory, request, manifest.threadId).treeDigest !==
        manifest.treeDigest
      )
        invalid();
      const state = readSolverRunState(path.join(directory, 'result.json.runtime/state.json'));
      assertIdentity(state, manifest, request);
      writeMathJsonDurable(path.join(directory, 'web-bridge.json'), {
        ...bridge(directory),
        sequence: resume.sequence,
      });
      return { directory, seed, executionMs, maxRunSeconds: request.input.maxRunSeconds ? remaining : 0 };
    } catch (error) {
      fs.rmSync(directory, { recursive: true, force: true });
      throw error;
    }
  }
  return { beforeDispatch, save, restore };
}
