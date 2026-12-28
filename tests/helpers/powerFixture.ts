import { bootstrapLeanTask } from '../../src/math/leanTask';

/** Two independent targets with a definitional proof and a library proof. */
export const powerStatement =
  'namespace Tutorial\n\ntheorem pow_zero (n : Nat) : n ^ 0 = 1 := by sorry\n\ntheorem one_pow (n : Nat) : 1 ^ n = 1 := by sorry\n\nend Tutorial\n';
export const powerProof = powerStatement.replace('by sorry', 'by rfl').replace('by sorry', 'by exact Nat.one_pow n');

export function bootstrapPowerTask(workspace: string) {
  return bootstrapLeanTask(workspace, {
    source: powerStatement,
    task: 'Prove both power identities.',
    environment: 'standard',
  });
}
