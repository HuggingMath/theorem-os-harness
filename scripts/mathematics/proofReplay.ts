/** Two versions of a single proof for the offline Lean checks. */
export const replayTask =
  'For every type α, show that no function from α onto its power set exists and that its power set cannot inject into α. Represent subsets by predicates on α.';

function source(diagonal: string, injection: string): string {
  return `theorem no_surjection (α : Type) (f : α → α → Prop) :
    ¬ (∀ p : α → Prop, ∃ x, f x = p) := by${diagonal}

theorem no_injection (α : Type) (g : (α → Prop) → α) :
    ¬ (∀ p q, g p = g q → p = q) := by${injection}
`;
}

const diagonalProof = `
  intro surj
  obtain ⟨x, hx⟩ := surj (fun a => ¬ f a a)
  have diag : f x x ↔ ¬ f x x := Iff.of_eq (congrFun hx x)
  have missing : ¬ f x x := fun h => diag.mp h h
  exact missing (diag.mpr missing)`;

function injectionProof(equality: string): string {
  return `
  intro inj
  let f := fun x a => ∃ p, g p = x ∧ p a
  apply no_surjection α f
  intro p
  refine ⟨g p, ?_⟩
  funext a
  apply propext
  constructor
  · rintro ⟨q, hq, ha⟩
    exact (${equality}) ▸ ha
  · intro ha
    exact ⟨p, rfl, ha⟩`;
}

export const replayStatement = source(' sorry', ' sorry');
export const failedCandidate = source(diagonalProof, injectionProof('inj p q hq'));
export const repairedCandidate = source(diagonalProof, injectionProof('inj q p hq'));
