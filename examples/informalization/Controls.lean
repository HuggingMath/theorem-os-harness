import Mathlib

namespace Reading

theorem cancellation (x y z : ℤ) (hx : x ≠ 0) (h : x * y = x * z) : y = z := by
  have hz : x * (y - z) = 0 := by rw [mul_sub, h, sub_self]
  exact sub_eq_zero.mp ((mul_eq_zero.mp hz).resolve_left hx)

theorem absolute (x : ℝ) : |x| = x ∨ |x| = -x := by
  rcases le_total 0 x with h | h
  · exact Or.inl (abs_of_nonneg h)
  · exact Or.inr (abs_of_nonpos h)

theorem oddSum (n : ℕ) : (∑ i ∈ Finset.range n, (2 * i + 1)) = n ^ 2 := by
  induction n with
  | zero => simp
  | succ n ih => rw [Finset.sum_range_succ, ih]; ring

theorem diagonal {α : Type} (f : α → Set α) : ¬ Function.Surjective f := by
  intro h
  let D : Set α := {x | x ∉ f x}
  obtain ⟨a, ha⟩ := h D
  have hiff : a ∈ f a ↔ a ∉ f a := by
    calc
      a ∈ f a ↔ a ∈ D := by rw [ha]
      _ ↔ a ∉ f a := Iff.rfl
  exact iff_not_self hiff

theorem reciprocal (x y : ℝ) (hx : 0 < x) (h : x < y) : 1 / y < 1 / x := by
  rw [div_lt_div_iff₀ (hx.trans h) hx]
  simpa using h

theorem increments (a : ℕ → ℤ) (n : ℕ) :
    (∑ k ∈ Finset.range n, (a (k + 1) - a k)) = a n - a 0 := by
  induction n with
  | zero => simp
  | succ n ih => rw [Finset.sum_range_succ, ih]; ring

theorem uniformScale (ε : ℝ) (hε : 0 < ε) :
    ∃ δ : ℝ, 0 < δ ∧ ∀ x : ℝ, |x| < δ → |3 * x| < ε := by
  refine ⟨ε / 3, by positivity, ?_⟩
  intro x hx
  rw [abs_mul, abs_of_pos (by norm_num : (0 : ℝ) < 3)]
  linarith

theorem descent (u : ℕ → ℕ) : ¬ ∀ k, u (k + 1) < u k := by
  intro h
  have bound (k : ℕ) : u k + k ≤ u 0 := by
    induction k with
    | zero => simp
    | succ k ih => have := h k; omega
  have := bound (u 0 + 1)
  omega

theorem commonCandidates {α : Type} (S T U : Set α) (h : S ⊆ U) : S ∩ T ⊆ U := by
  intro x hx
  exact h hx.1

theorem moveBound (n : ℕ) (h : n + 1 ≤ 35) : n ≤ 34 := by
  exact Nat.le_of_succ_le_succ h

example : (∅ : Set ℕ) ⊆ {0} ∧ (∅ : Set ℕ) ∩ {0} ≠ {0} := by simp
example : 12 + 1 ≤ 35 ∧ ¬ (12 ≥ 34) := by decide

-- Witnesses for the false generalizations and intermediate claims in the reading exercises.
example : (0 : ℤ) * 1 = 0 * 2 ∧ (1 : ℤ) ≠ 2 := by decide
example : ¬ ((0 : ℝ) > 0 ∨ (0 : ℝ) < 0) := by norm_num
example : ¬ ((1 : ℝ) / 2 > 1 / 1) := by norm_num
example : ¬ ∃ δ : ℝ, 0 < δ ∧ ∀ ε : ℝ, 0 < ε → ∀ x : ℝ, |x| < δ → |3 * x| < ε := by
  rintro ⟨δ, hδ, h⟩
  have ht := h δ hδ (δ / 2) (by rw [abs_of_pos (by positivity : 0 < δ / 2)]; linarith)
  exact (not_le_of_gt ht) (by rw [abs_of_pos (by positivity : 0 < 3 * (δ / 2))]; linarith)

end Reading
