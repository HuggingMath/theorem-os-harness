import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readLeanTaskReceipt } from '../src/math/leanTask';
import { bootstrapResidueTask, residueProof, residueStatement } from './helpers/residueFixture';
import { readSolverProblem, assertSolverSources } from '../src/solver/problem';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});
function fixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-example-')));
  roots.push(root);
  const receipt = bootstrapResidueTask(path.join(root, 'workspace'));
  return { root, receipt };
}
describe('two-target Lean task', () => {
  it('starts with two unfinished targets and no external packages', () => {
    const { receipt } = fixture();
    const problem = readSolverProblem(receipt.workspaceRoot, receipt.activeProblemPath);
    expect(problem.kind).toBe('lean-task');
    expect(problem.targets.map(target => target.theoremName)).toEqual([
      'Tutorial.cube_mod_six',
      'Tutorial.fifth_mod_thirty',
    ]);
    expect(fs.readFileSync(path.join(receipt.projectRoot, 'Submission.lean'), 'utf8').match(/sorry/g)).toHaveLength(2);
    expect(JSON.parse(fs.readFileSync(path.join(receipt.projectRoot, 'lake-manifest.json'), 'utf8')).packages).toEqual(
      [],
    );
    expect(() => assertSolverSources(problem, receipt.workspaceRoot)).not.toThrow();
    fs.writeFileSync(path.join(receipt.projectRoot, 'Submission.lean'), residueProof);
    expect(() => assertSolverSources(problem, receipt.workspaceRoot)).not.toThrow();
  });
  it('refuses to overwrite an existing workspace', () => {
    const { receipt } = fixture();
    expect(() => bootstrapResidueTask(receipt.workspaceRoot)).toThrow('already exists');
    expect(readLeanTaskReceipt(receipt.activeProblemPath).contract.formalStatement).toBe(residueStatement);
  });
  it.each(['contract', 'publicObligations', 'projectRoot'])('rejects a redefined %s in the task receipt', key => {
    const { receipt } = fixture();
    fs.writeFileSync(
      receipt.activeProblemPath,
      JSON.stringify({
        ...receipt,
        [key]:
          key === 'contract'
            ? { ...receipt.contract, formalStatement: 'True' }
            : key === 'publicObligations'
              ? []
              : receipt.workspaceRoot,
      }),
    );
    expect(() => readSolverProblem(receipt.workspaceRoot, receipt.activeProblemPath)).toThrow(
      'lean_task_identity_changed',
    );
  });
  it('rejects changes to protected project inputs and target declarations', () => {
    const { receipt } = fixture();
    const problem = readSolverProblem(receipt.workspaceRoot, receipt.activeProblemPath);
    fs.writeFileSync(
      path.join(receipt.projectRoot, 'Submission.lean'),
      residueProof.replace('n ^ 3 % 6 = n % 6', 'True'),
    );
    expect(() => assertSolverSources(problem, receipt.workspaceRoot)).toThrow('math_original_declaration_changed');
    fs.appendFileSync(path.join(receipt.projectRoot, 'lean-toolchain'), '\n');
    expect(() => readLeanTaskReceipt(receipt.activeProblemPath)).toThrow('lean_task_protected_file_changed');
  });
});
