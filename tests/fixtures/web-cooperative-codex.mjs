// Deterministic cooperative work products for the real host. No checkpoint writes or model calls.
import fs from 'node:fs';
import path from 'node:path';

export const cooperativeEditId = 'web-cooperative-edit';
export const cooperativeGuidanceMarker = 'WEB_COOPERATIVE_PROVE_FIRST';
export const cooperativeSecondProofMarker = 'WEB_COOPERATIVE_PROVE_SECOND';

function workContract(message) {
  for (const line of message.split('\n')) {
    if (!line.startsWith('{"schema":"theorem-os.work-contract.v1"')) continue;
    try { return JSON.parse(line); } catch { /* Other context lines are not assignments. */ }
  }
}

export function createCooperativeFixture({ workspace, source, message, instructions, complete }) {
  const contract = workContract(message);
  if (!contract) return;
  const coordination = () => JSON.parse(fs.readFileSync(path.join(workspace, 'COOPERATION.json'), 'utf8'));
  const edited = () => coordination().edits.some(edit => edit.id === cooperativeEditId && edit.status === 'applied');
  const notes = value => fs.writeFileSync(path.join(workspace, 'RESEARCH.md'), JSON.stringify(value) + '\n');
  let pending;
  let receivedGuidance;
  const finishProof = () => {
    const taskId = contract.input.taskId;
    const original = fs.readFileSync(source, 'utf8');
    const before = taskId === 'goal_1' ? 'n ^ 3 % 6 = n % 6 := by sorry' : 'n ^ 5 % 30 = n % 30 := by sorry';
    const after = taskId === 'goal_1' ? 'n ^ 3 % 6 = n % 6 := by rw [Nat.pow_mod]; exact (show ∀ r : Fin 6, r.val ^ 3 % 6 = r.val by decide) ⟨n % 6, Nat.mod_lt _ (by decide)⟩' : 'n ^ 5 % 30 = n % 30 := by rw [Nat.pow_mod]; exact (show ∀ r : Fin 30, r.val ^ 5 % 30 = r.val by decide) ⟨n % 30, Nat.mod_lt _ (by decide)⟩';
    if (!['goal_1', 'goal_2'].includes(taskId) || !original.includes(before)) throw new Error('web_fixture_wrong_cooperative_target');
    fs.writeFileSync(source, original.replace(before, after));
    notes({ summary: `Offline exact proof for ${taskId}.`, fixture: { task: contract.input,
      guidanceReceived: receivedGuidance ?? null, editedPlanObserved: edited(), independentModelCall: false } });
    const file = message.match(/Current delivery log: (DELIVERIES-[a-f0-9]{64}\.jsonl)/u)?.[1];
    if (!file) throw new Error('web_fixture_missing_proof_delivery_protocol');
    fs.appendFileSync(path.join(workspace, file), JSON.stringify({ kind: 'ready', summary: `Saved ${taskId} for independent host checking.` }) + '\n');
    complete();
  };
  if (contract.stage === 'route-planning') {
    const revised = edited();
    const tasks = [
      { id: 'goal_1', kind: 'goal', objective: 'Prove Tutorial.cube_mod_six by checking residues modulo six.',
        theoremName: 'Tutorial.cube_mod_six', proofPath: 'Submission.lean', dependsOn: [], revision: revised ? 1 : 0,
        ownerId: 'engineer', status: 'active' },
      { id: 'goal_2', kind: 'goal', objective: 'Prove Tutorial.fifth_mod_thirty by checking residues modulo thirty.',
        theoremName: 'Tutorial.fifth_mod_thirty', proofPath: 'Submission.lean', dependsOn: revised ? ['goal_1'] : [],
        revision: revised ? 1 : 0, ownerId: 'engineer', status: revised ? 'active' : 'paused' },
    ];
    const plan = { tasks, summary: 'Use the finite residue checks; the second target waits for the human plan revision.' };
    fs.writeFileSync(path.join(workspace, 'RESEARCH.md'), 'Direct fixed-target proof route.\n\n```math-plan\n' + JSON.stringify(plan) + '\n```\n');
    if (coordination().peers.length) { complete(); }
    else {
      const file = instructions.match(/append one complete JSON line to (DELIVERIES-[a-f0-9]{64}\.jsonl)/u)?.[1];
      const envelope = instructions.match(/Use (\{"kind":"plan","baseVersion":"[^"]+",(?:"dispatchNonce":"[^"]+",)?)/u)?.[1];
      if (!file || !envelope) throw new Error('web_fixture_missing_plan_delivery_protocol');
      const binding = JSON.parse(envelope.replace(/,$/u, '}'));
      fs.appendFileSync(path.join(workspace, file), JSON.stringify({ ...binding, ...plan }) + '\n');
      // Keep Lead active while the Engineer receives human guidance on its own turn.
    }
  } else if (contract.stage === 'formal-proof') {
    if (contract.input.taskId === 'goal_1' && edited()) pending = setTimeout(finishProof, 50);
  } else {
    throw new Error('web_fixture_unexpected_cooperative_stage');
  }
  return {
    steer(text) {
      if (contract.stage === 'formal-proof' && text.includes(
        contract.input.taskId === 'goal_1' ? cooperativeGuidanceMarker : cooperativeSecondProofMarker)) {
        receivedGuidance = text;
        clearTimeout(pending); pending = setTimeout(finishProof, 100);
      }
    },
    cancel() { clearTimeout(pending); },
  };
}
