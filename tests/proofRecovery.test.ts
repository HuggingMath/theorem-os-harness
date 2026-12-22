import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proofRecovery } from '../apps/web/proofRecovery';
import type { WorkerInput } from '../apps/web/shared';
import { writeSolverRunState, readSolverRunState, type SolverRunState } from '../src/solver/archive';
import { writeMathJsonDurable } from '../src/math/mathRuntimeIo';

describe('private proof recovery volume', () => {
  let root: string, volume: string, directory: string, file: string, history: string;
  let request: WorkerInput, state: SolverRunState;
  const seed = () => ({
    workspaceRoot: path.join(directory, 'public'),
    taskFile: path.join(directory, 'task'),
    activeProblemPath: path.join(directory, 'receipt'),
  });
  const store = () => proofRecovery(volume, root, request);
  const save = () => {
    writeSolverRunState(file, state);
    writeMathJsonDurable(path.join(directory, 'web-bridge.json'), {
      webRunId: request.id,
      solverRunId: state.runId,
      sequence: state.turns,
    });
    return store().save(directory, seed(), state, 5210);
  };
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'web-recovery-'));
    volume = fs.mkdtempSync(path.join(root, 'private-'));
    directory = fs.mkdtempSync(path.join(root, 'run-'));
    file = path.join(directory, 'result.json.runtime/state.json');
    history = path.join(directory, 'codex/runtime/sessions/2026/rollout-001-thread-first.jsonl');
    fs.mkdirSync(path.dirname(history), { recursive: true });
    fs.writeFileSync(history, '{"type":"session_meta","payload":{"id":"thread-first"}}\n{"turn":1}\n');
    state = {
      schema: 'deepscientist.math.solver.v1',
      runId: 'solver-first',
      threadId: 'thread-first',
      worktree: path.join(directory, 'result.json.runtime/worktree'),
      phase: 'running',
      turns: 1,
      usageAccounting: { startedTurns: 1, reportedTurns: 1, pending: false, incomplete: false },
      model: 'fixture',
      effort: 'high',
      taskDigest: 'task',
      buildDigest: 'build',
      environmentDigest: 'environment',
      evaluatorDigest: 'eval',
      problem: { workspace: seed().workspaceRoot, receiptDigest: 'fixture' },
    } as unknown as SolverRunState;
    fs.mkdirSync(state.worktree, { recursive: true });
    request = {
      id: 'web-first',
      provider: { id: 'test', name: 'test', baseUrl: 'https://example.invalid' },
      input: {
        apiKey: 'fake-key-private',
        providerId: 'test',
        model: 'fixture',
        effort: 'high',
        source: 'fixture',
        task: 'test',
        maxRunSeconds: 15,
        maxTurns: 10,
        workers: 1,
        coordination: 'independent',
      },
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(root, { force: true, recursive: true });
  });
  it('keeps two generations and restores cumulative machine state and exact thread history after workspace removal', () => {
    const recovery = store();
    const snapshot = () => {
      writeSolverRunState(file, state);
      writeMathJsonDurable(path.join(directory, 'web-bridge.json'), {
        webRunId: request.id,
        solverRunId: state.runId,
        sequence: state.turns,
      });
      return recovery.save(directory, seed(), state, 5210);
    };
    fs.writeFileSync(path.join(directory, 'immutable'), 'fixture');
    snapshot();
    state.turns++;
    fs.appendFileSync(history, '{"turn":2}\n');
    snapshot();
    state.turns++;
    fs.appendFileSync(history, '{"turn":3}\n');
    const original = fs.readFileSync(history);
    request.resume = { point: snapshot(), sequence: 5 };
    expect(fs.statSync(path.join(volume, '0/tree/immutable')).nlink).toBe(2);
    expect(fs.readdirSync(volume).sort()).toEqual(['0', '1', 'head.json']);
    fs.rmSync(directory, { recursive: true });
    expect(store().restore()).toMatchObject({ directory, maxRunSeconds: 9 });
    expect(readSolverRunState(file)).toMatchObject({ threadId: 'thread-first', turns: 3 });
    expect(fs.readFileSync(history)).toEqual(original);
    expect(JSON.parse(fs.readFileSync(path.join(directory, 'web-bridge.json'), 'utf8')).sequence).toBe(5);
    expect(() => store().restore()).toThrow('math_recovery_invalid');
  });
  it('keeps the old head intact on interrupted commits and rejects unsafe inputs', () => {
    request.resume = { point: save(), sequence: 1 };
    const original = fs.readFileSync(file);
    state.turns++;
    for (let attempt = 0; attempt < 4; attempt++) {
      vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => {
        throw Object.assign(new Error('disk'), { code: 'ENOSPC' });
      });
      expect(() => writeSolverRunState(file, state)).toThrow('disk');
      expect(fs.readFileSync(file)).toEqual(original);
      expect(fs.readdirSync(path.dirname(file)).some(name => name.endsWith('.tmp'))).toBe(false);
    }
    writeSolverRunState(file, state);
    writeMathJsonDurable(path.join(directory, 'web-bridge.json'), {
      webRunId: request.id,
      solverRunId: state.runId,
      sequence: 2,
    });
    vi.spyOn(fs, 'fsyncSync').mockImplementationOnce(() => {
      throw new Error('interrupted');
    });
    expect(save).toThrow('interrupted');
    const bad = path.join(state.worktree, 'bad');
    fs.symlinkSync(file, bad);
    expect(save).toThrow('math_recovery_invalid');
    fs.unlinkSync(bad);
    fs.writeFileSync(bad, request.input.apiKey);
    expect(save).toThrow('math_recovery_invalid');
    fs.rmSync(directory, { recursive: true });
    store().restore();
    expect(fs.readFileSync(file)).toEqual(original);
  });
  it('never advances the last receipt past uncertain writer shutdown or billing', () => {
    const first = save();
    state.turns++;
    state.writerStopUnconfirmed = { at: 1, reason: 'offline' };
    expect(save).toThrow('math_recovery_invalid');
    delete state.writerStopUnconfirmed;
    delete state.usageAccounting;
    expect(save).toThrow('math_recovery_unavailable');
    state.requestUsageAccounting = { startedRequests: 1, reportedRequests: 1, incomplete: false, pendingRequests: 0 };
    expect(save).toThrow('math_recovery_unavailable');
    state.requestUsageAccounting.receipts = [
      {
        requestId: 'opaque',
        startedAt: 1,
        settledAt: 2,
        status: 'reported',
        outcome: 'unknown',
        usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
      },
    ];
    expect(save).toThrow('math_recovery_unavailable');
    state.requestUsageAccounting = { startedRequests: 1, reportedRequests: 0, incomplete: false, pendingRequests: 1 };
    expect(save).toThrow('math_recovery_unavailable');
    state.requestUsageAccounting = { startedRequests: 1, reportedRequests: 0, incomplete: true, pendingRequests: 0 };
    expect(save).toThrow('math_recovery_unavailable');
    expect(JSON.parse(fs.readFileSync(path.join(volume, 'head.json'), 'utf8')).digest).toBe(first.digest);
  });

  it('blocks changed task, model, run, history, outdated receipts, corrupt bytes and in-flight calls', () => {
    const point = save();
    request.resume = { point, sequence: 1 };
    fs.rmSync(directory, { recursive: true });
    for (const input of [{ task: 'other' }, { model: 'other' }, { source: 'other' }, { maxRunSeconds: 90 }])
      expect(() =>
        proofRecovery(volume, root, { ...request, input: { ...request.input, ...input } }).restore(),
      ).toThrow('math_recovery_invalid');
    for (const change of [{ solverRunId: 'wrong' }, { digest: 'wrong' }, { sequence: 2 }, { turns: 2 }])
      expect(() =>
        proofRecovery(volume, root, { ...request, resume: { point: { ...point, ...change }, sequence: 2 } }).restore(),
      ).toThrow('math_recovery_invalid');
    expect(() => proofRecovery(volume, root, { ...request, id: 'different' }).restore()).toThrow(
      'math_recovery_invalid',
    );
    fs.writeFileSync(
      path.join(volume, '0/tree', path.relative(directory, history)),
      '{"type":"session_meta","payload":{"id":"wrong"}}\n',
    );
    expect(() => store().restore()).toThrow('math_recovery_invalid');
    expect(fs.existsSync(directory)).toBe(false);
    store().beforeDispatch();
    expect(() => store().restore()).toThrow('math_recovery_unavailable');
  });
});
