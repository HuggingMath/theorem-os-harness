import Std

namespace DefinitionTransfer

/-- F can be recovered from the information retained by q on its image. -/
def ConstantOnFibers {X Y Z : Type} (q : X → Y) (F : X → Z) : Prop :=
  ∀ x y, q x = q y → F x = F y

theorem factorsOnImage {X Y Z : Type} (q : X → Y) (F : X → Z) :
    ConstantOnFibers q F ↔ ∃ h : { y : Y // ∃ x, q x = y } → Z,
      ∀ x, F x = h ⟨q x, x, rfl⟩ := by
  constructor
  · intro h
    refine ⟨fun y => F (Classical.choose y.property), ?_⟩
    intro x
    exact h x _ (Classical.choose_spec (show ∃ t, q t = q x from ⟨x, rfl⟩)).symm
  · rintro ⟨h, hh⟩ x y heq
    rw [hh x, hh y]
    exact congrArg h (Subtype.ext heq)

def total (p : Nat × Nat) := p.1 + p.2

def oddCountParity (p : Nat × Nat) := (p.1 % 2 + p.2 % 2) % 2

theorem parityFromTotal : ConstantOnFibers total oddCountParity := by
  intro x y h
  unfold total at h
  unfold oddCountParity
  rw [← Nat.add_mod, ← Nat.add_mod, h]

theorem productNotFromTotal : ¬ ConstantOnFibers total (fun p => p.1 * p.2) := by
  intro h
  have impossible : 3 = 4 := h (1, 3) (2, 2) rfl
  contradiction

end DefinitionTransfer
