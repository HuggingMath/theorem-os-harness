import { bootstrapLeanTask } from '../../src/math/leanTask';

/** Prove both congruences by reducing the base and checking each possible residue. */
export const cubeTactic =
  'rw [Nat.pow_mod]; exact (show ∀ r : Fin 6, r.val ^ 3 % 6 = r.val by decide) ⟨n % 6, Nat.mod_lt _ (by decide)⟩';
export const fifthTactic =
  'rw [Nat.pow_mod]; exact (show ∀ r : Fin 30, r.val ^ 5 % 30 = r.val by decide) ⟨n % 30, Nat.mod_lt _ (by decide)⟩';
export const residueStatement =
  'namespace Tutorial\n\ntheorem cube_mod_six (n : Nat) : n ^ 3 % 6 = n % 6 := by sorry\n\ntheorem fifth_mod_thirty (n : Nat) : n ^ 5 % 30 = n % 30 := by sorry\n\nend Tutorial\n';
export const residueProof = residueStatement
  .replace('by sorry', `by ${cubeTactic}`)
  .replace('by sorry', `by ${fifthTactic}`);

export function bootstrapResidueTask(workspace: string) {
  return bootstrapLeanTask(workspace, {
    source: residueStatement,
    task: 'Prove both congruences.',
    environment: 'standard',
  });
}
