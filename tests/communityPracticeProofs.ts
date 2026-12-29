import { advancedPracticeProofs } from './advancedPracticeProofs';
import derivationPracticeProofs from './derivationPracticeProofs.json';

export const practiceProofs: Record<string, string> = {
  P033: `intro q n
induction n with
| zero => simp [geometric]
| succ n ih =>
  rw [geometric, Nat.mul_add, Nat.pow_succ, Nat.mul_comm q (q ^ n)]
  omega`,
  P034: `have ordered : ∀ x y : Nat, x ≤ y → 2 * (x * y) ≤ x * x + y * y := by
  intro x y le
  obtain ⟨d, rfl⟩ := Nat.exists_eq_add_of_le le
  rw [Nat.add_mul, Nat.mul_add x, Nat.mul_add d, Nat.mul_comm d x]
  omega
intro a b
cases Nat.le_total a b with
| inl le => exact ordered a b le
| inr le => rw [Nat.mul_comm a b, Nat.add_comm]; exact ordered b a le`,
  P035: `intro c n
induction n with
| zero => intro x; simp [transform]
| succ n ih =>
  intro x
  rw [transform, ih, Nat.pow_succ, Nat.mul_assoc]
  have eq : 2 * x + c + c = 2 * (x + c) := by omega
  rw [eq]`,
  P036: `intro m n
let formula := fun k => fib (m + k + 1) = fib m * fib k + fib (m + 1) * fib (k + 1)
have pair : formula n ∧ formula (n + 1) := by
  induction n with
  | zero =>
    constructor
    · change fib (m + 1) = fib m * 0 + fib (m + 1) * 1
      simp
    · change fib (m + 2) = fib m * 1 + fib (m + 1) * 1
      rw [fib, Nat.mul_one, Nat.mul_one]
  | succ n ih =>
    refine ⟨ih.right, ?_⟩
    change fib (m + n + 1 + 2) = fib m * fib (n + 2) + fib (m + 1) * fib (n + 1 + 2)
    have step : ∀ k, fib (k + 2) = fib k + fib (k + 1) := by intro k; rw [fib]
    rw [step (m + n + 1), step n, step (n + 1), Nat.mul_add, Nat.mul_add]
    obtain ⟨first, second⟩ := ih
    unfold formula at first second
    change fib (m + n + 1 + 1) = _ at second
    rw [first, second]
    omega
exact pair.left`,
  P045: `intro n odd
have residues : n % 8 = 1 ∨ n % 8 = 3 ∨ n % 8 = 5 ∨ n % 8 = 7 := by omega
rw [Nat.mul_mod]
rcases residues with eq | eq | eq | eq <;> rw [eq] <;> rfl`,
  P046: `intro n
have cube : n ^ 3 % 6 = n % 6 := by
  rw [Nat.pow_mod]
  have residues : n % 6 = 0 ∨ n % 6 = 1 ∨ n % 6 = 2 ∨ n % 6 = 3 ∨ n % 6 = 4 ∨ n % 6 = 5 := by omega
  rcases residues with eq | eq | eq | eq | eq | eq <;> rw [eq] <;> rfl
apply Nat.dvd_of_mod_eq_zero
omega`,
  P047: `intro n d lower upper divisibility
have divides : d ∣ factorial n := by
  clear divisibility
  induction n with
  | zero => omega
  | succ n ih =>
    rw [factorial]
    by_cases eq : d = n + 1
    · rw [eq]; exact Nat.dvd_mul_right _ _
    · exact Nat.dvd_mul_left_of_dvd (ih (by omega)) _
have one : d ∣ 1 := (Nat.dvd_add_iff_right divides).mpr divisibility
have bound := Nat.le_of_dvd (by decide : 0 < 1) one
omega`,
  P048: `intro n
have left := Nat.dvd_mul_left_of_dvd (Nat.gcd_dvd_left (2 * n + 1) (3 * n + 2)) 3
have right := Nat.dvd_mul_left_of_dvd (Nat.gcd_dvd_right (2 * n + 1) (3 * n + 2)) 2
rw [show 2 * (3 * n + 2) = 3 * (2 * n + 1) + 1 by omega] at right
exact Nat.dvd_one.mp ((Nat.dvd_add_iff_right left).mpr right)`,
  P057: `intro k n
induction n with
| zero => rfl
| succ n ih => rw [diagonal, ih, choose, Nat.add_comm]`,
  P058: `have recurrence : ∀ k, strings (k + 2) = strings k + strings (k + 1) := by intro k; rw [strings]
have step : ∀ k, strings (k + 1) ≤ strings k * 2 := by
  intro k
  cases k with
  | zero => exact Nat.le_refl _
  | succ k =>
    rw [recurrence k]
    cases k with
    | zero => decide
    | succ k => rw [recurrence k]; omega
intro m n
let bound := fun k => strings (m + k) ≤ strings m * strings k
have pair : bound n ∧ bound (n + 1) := by
  induction n with
  | zero =>
    constructor
    · change strings m ≤ strings m * 1
      simp
    · exact step m
  | succ n ih =>
    refine ⟨ih.right, ?_⟩
    change strings (m + n + 2) ≤ strings m * strings (n + 2)
    rw [recurrence (m + n), recurrence n, Nat.mul_add]
    exact Nat.add_le_add ih.left ih.right
exact pair.left`,
  P059: `have outside : ∀ n k, n < k → choose n k = 0 := by
  intro n
  induction n with
  | zero => intro k lt; cases k <;> first | rfl | omega
  | succ n ih =>
    intro k lt
    cases k with
    | zero => omega
    | succ k => rw [choose, ih k (by omega), ih (k + 1) (by omega)]
have edge : ∀ n, choose n n = 1 := by
  intro n
  induction n with
  | zero => rfl
  | succ n ih => rw [choose, ih, outside n (n+1) (by omega)]
intro m
induction m with
| zero => intro n; rw [Nat.zero_add, choose, edge]
| succ m outer =>
  intro n
  induction n with
  | zero => rw [Nat.add_zero, edge, choose]
  | succ n inner =>
    have pascal : ∀ a b, choose (a + 1) (b + 1) = choose a b + choose a (b + 1) := by intro a b; rw [choose]
    rw [Nat.add_succ, pascal (m.succ + n) m, pascal (m.succ + n) n, inner, Nat.add_comm]
    rw [Nat.succ_add]
    exact congrArg (fun x => choose (m + n + 1) n + x) (outer (n + 1))`,
  P060: `have outside : ∀ n k, n < k → choose n k = 0 := by
  intro n
  induction n with
  | zero => intro k lt; cases k <;> first | rfl | omega
  | succ n ih =>
    intro k lt
    cases k with
    | zero => omega
    | succ k => rw [choose, ih k (by omega), ih (k + 1) (by omega)]
have extend : ∀ n k, rowSum n (k + 1) = rowSum n k + choose n k := by intro n k; rw [rowSum]
have shift : ∀ n k, rowSum (n + 1) (k + 1) = rowSum n k + rowSum n (k + 1) := by
  intro n k
  induction k with
  | zero => simp [rowSum, choose]
  | succ k ih =>
    rw [extend (n + 1) (k + 1), ih, choose, extend n (k + 1), extend n k]
    omega
intro n
induction n with
| zero => rfl
| succ n ih =>
  rw [shift, extend n (n + 1), outside n (n + 1) (by omega), ih, Nat.pow_succ]
  omega`,
  // Putnam entries are standalone proofs. The IMO entries check our statements against
  // Mathlib's pinned proofs. Import Archive.Imo.Imo<year>Q<number> only in the test driver.
  P061: `intro x hx h
let a := (x 2 + x 0) / x 1
refine ⟨a, fun n => eq_sub_iff_add_eq.mpr ?_⟩
induction n with
| zero => exact (div_mul_cancel₀ _ (hx 1)).symm
| succ n ih =>
  apply mul_right_cancel₀ (hx (n + 1))
  linear_combination h n - h (n + 1) + x (n + 2) * ih`,
  P062: `intro a h
let S (n : ℕ) := ∑ i ∈ Finset.range n, a (i + 1)
have step (n : ℕ) : S (n + 1) = S n + a (n + 1) := Finset.sum_range_succ _ _
have hm : Monotone S := monotone_nat_of_le_succ fun n => by
  rw [step]
  exact le_add_of_nonneg_right (h (n + 1) (by omega)).1.le
have grow (n : ℕ) : a 1 + S n ≤ S (2 * n + 1) := by
  induction n with
  | zero => simp [S]
  | succ n ih =>
    rw [show 2 * (n + 1) + 1 = 2 * n + 1 + 1 + 1 by omega, step (2 * n + 1 + 1),
      step (2 * n + 1), step n]
    have hb := (h (n + 1) (by omega)).2
    rw [show 2 * (n + 1) = 2 * n + 1 + 1 by omega] at hb
    linarith
have big (k : ℕ) : ∃ N, (k : ℝ) * a 1 ≤ S N := by
  induction k with
  | zero => exact ⟨0, by simp [S]⟩
  | succ k ih =>
    obtain ⟨N, hN⟩ := ih
    refine ⟨2 * N + 1, ?_⟩
    push_cast
    linarith [grow N]
apply Filter.tendsto_atTop.2
intro b
obtain ⟨k, hk⟩ := exists_nat_gt (b / a 1)
obtain ⟨N, hN⟩ := big k
exact Filter.eventually_atTop.2 ⟨N, fun n hn =>
  ((div_lt_iff₀ (h 1 le_rfl).1).mp hk).le.trans (hN.trans (hm hn))⟩`,
  P063: `intro n hn z hz hzero
let f (i : ℕ) := ((n : ℂ) - i) * z ^ i
have key : (∑ i ∈ Finset.range n, z ^ (i + 1)) = (n : ℂ) := by
  calc
    _ = (∑ i ∈ Finset.range n, z ^ (i + 1)) + (1 - z) * ∑ i ∈ Finset.range n, f i := by
        change (∑ i ∈ Finset.range n, f i) = 0 at hzero
        rw [hzero, mul_zero, add_zero]
    _ = ∑ i ∈ Finset.range n, (f i - f (i + 1)) := by
        rw [Finset.mul_sum, ← Finset.sum_add_distrib]
        apply Finset.sum_congr rfl
        intro i _
        simp only [f, Nat.cast_add, Nat.cast_one, pow_succ]
        ring
    _ = _ := by rw [Finset.sum_range_sub']; simp [f]
have one : z = 1 := by
  have upper (i : ℕ) : (z ^ (i + 1)).re ≤ 1 := by
    apply (Complex.re_le_norm _).trans
    rw [Complex.norm_pow]
    exact pow_le_one₀ (norm_nonneg _) hz
  have hre : z.re = 1 := by
    apply le_antisymm ((Complex.re_le_norm z).trans hz)
    by_contra! h
    have lt : (∑ i ∈ Finset.range n, (z ^ (i + 1)).re) < ∑ _i ∈ Finset.range n, (1 : ℝ) := by
      exact Finset.sum_lt_sum (fun i _ => upper i) ⟨0, Finset.mem_range.mpr hn, by simpa using h⟩
    have eq := congrArg Complex.reAddGroupHom key
    rw [map_sum] at eq
    simp at eq lt
    linarith
  have hsq := Complex.normSq_apply z
  rw [Complex.normSq_eq_norm_sq, hre] at hsq
  apply Complex.ext
  · exact hre
  · simp only [Complex.one_im]
    nlinarith [norm_nonneg z, sq_nonneg z.im]
subst z
have pos : 0 < ∑ i ∈ Finset.range n, (n - i : ℕ) := by
  exact Finset.sum_pos (fun i hi => Nat.sub_pos_of_lt (Finset.mem_range.mp hi))
    ⟨0, Finset.mem_range.mpr hn⟩
have eq : (∑ i ∈ Finset.range n, ((n : ℂ) - i) * 1 ^ i) =
    ((∑ i ∈ Finset.range n, (n - i : ℕ) : ℕ) : ℂ) := by
  rw [Nat.cast_sum]
  apply Finset.sum_congr rfl
  intro i hi
  simp [Nat.cast_sub (Finset.mem_range.mp hi).le]
exact (Nat.cast_ne_zero.mpr pos.ne') (eq.symm.trans hzero)`,
  P064: `intro n hn
exact Imo1987Q1.main hn`,
  P065: 'exact @imo2021_q1',
  P066: `intro n A ha hr hadd
have h := Finset.card_pos.mpr ha
have eq : A.card = A.card - 1 + 1 := by omega
simpa [← eq] using imo1994_q1 n (A.card - 1) A eq hr hadd`,
  P067: `intro a b k r ha _ hb h
apply imo1998_q2 r a b k (Fintype.card_fin _) (Fintype.card_fin _) ha hb
intro p hp
exact h p.1 p.2 hp`,
  P068: `intro n c ho hn
exact Imo2001Q4.result (c := c) ⟨ho, hn⟩`,
  P069: `intro n x hx h
exact Imo1997Q3.result hx h`,
  P070: `intro B
let t := 2 * (B + 1) * (B + 2)
refine ⟨t ^ 2, ?_, ?_⟩
· have ht : B < t := by unfold t; nlinarith
  nlinarith
· intro i hi
  interval_cases i
  · exact ⟨t, 0, by simp⟩
  · exact ⟨t, 1, by simp⟩
  · refine ⟨(t : ℤ) - 1, 2 * (B + 1 : ℤ) + 1, ?_⟩
    unfold t
    push_cast
    ring`,
  P071: 'exact @imo1969_q1',
  P072: `intro m n hm hmn
obtain _ | m := m
· omega
obtain _ | n := n
· omega
rw [← Nat.gcd_mul_right]
apply Nat.dvd_gcd
· rw [mul_comm, ← Nat.add_one_mul_choose_eq]
  exact dvd_mul_right _ _
· exact dvd_mul_right _ _`,
  P073: `intro k hk
exact imo2005_q4 hk`,
  P074: 'exact @Imo2024Q1.result',
  P075: 'exact @Imo2024Q2.result',
  P076: 'exact @imo2019_q4',
  P077: 'exact @imo2008_q3',
  P078: `intro a b _ _ h
exact imo1988_q6 h`,
  P079: 'exact @imo2006_q5',
  P080: 'exact @imo1977_q6',
  P081: 'exact @imo2019_q1',
  P082: 'exact @imo1972_q5',
  P083: 'exact @imo2011_q5',
  P084: 'exact @imo2011_q3',
  P085: 'exact imo2024q6',
  P086: 'exact @imo1975_q1',
  P087: `intro m n hm hn
let t (i : ℕ) := m ^ i * n ^ (m + n - i) * (m + n).choose i
have ht : t m < ∑ i ∈ Finset.range (m + n + 1), t i := by
  apply Finset.single_lt_sum (j := 0) (by omega) (Finset.mem_range.mpr (by omega))
    (Finset.mem_range.mpr (by omega))
  · simp [t]
    positivity
  · exact fun _ _ _ => Nat.zero_le _
have hsum : (∑ i ∈ Finset.range (m + n + 1), t i) = (m + n) ^ (m + n) := by
  simpa [t] using (add_pow m n (m + n)).symm
rw [hsum] at ht
have hfac := Nat.choose_mul_factorial_mul_factorial (show m ≤ m + n by omega)
rw [Nat.add_sub_cancel_left] at hfac
have H := Nat.mul_lt_mul_of_pos_left ht (Nat.mul_pos (Nat.factorial_pos m) (Nat.factorial_pos n))
unfold t at H
rw [Nat.add_sub_cancel_left] at H
rw [← hfac]
convert H using 1
ring`,
  P088: 'exact @imo2020_q2',
  P089: `intro a b c ha hb hc
simpa using imo2001_q2 ha hb hc`,
  P090: 'exact @imo2005_q3',
  // P091–P120 use the pinned Compfiles.<contest><year>P<number> and Archive.Wiedijk100Theorems
  // modules listed in competitionPractice.ts. Only the verification driver imports those modules.
  P091: 'exact @Usa2014P3.usa2014_p3',
  P092: 'exact @Usa2001P4.usa2001_p4',
  P093: 'exact @Imo1989P3.imo1989_p3',
  P094: `intro T D
exact Imo1991P1.imo1991_p1 T D`,
  P095: `intro o T p
let _ : Fact (Module.finrank ℝ Plane = 2) := ⟨by simp [Plane]⟩
exact Imo1986P2.imo1986_p2 o T p`,
  P096: `intro g
exact Imo1973P1.imo1973_p1 g`,
  P097: `intro A B C H A₁ A₂ B₁ B₂ C₁ C₂ hABC
let _ : Fact (Module.finrank ℝ Plane = 2) := ⟨by simp [Plane]⟩
exact Imo2008P1.imo2008_p1 (H := H) (A₁ := A₁) (A₂ := A₂) (B₁ := B₁) (B₂ := B₂)
  (C₁ := C₁) (C₂ := C₂) hABC`,
  P098: 'exact @Imo2009P2.imo2009_p2',
  P099: 'exact @Usa1972P3.usa1972_p3',
  P100: 'exact @Usa1979P3.usa1979_p3',
  P101: `constructor
· let p (n : ℕ) : ℝ := if n = 0 then 1/3 else if n = 1 then 1/2 else if n = 3 then 1/6 else 0
  have finite (f : ℕ → ℝ) : HasSum (fun n ↦ f n * p n) (f 0 / 3 + f 1 / 2 + f 3 / 6) := by
    have h : HasSum (fun n ↦ f n * p n) (∑ n ∈ ({0, 1, 3} : Finset ℕ), f n * p n) := by
      apply hasSum_sum_of_ne_finset_zero
      intro n hn
      simp only [Finset.mem_insert, Finset.mem_singleton, not_or] at hn
      simp [p, hn.1, hn.2.1, hn.2.2]
    convert h using 1
    norm_num [p]
    ring
  refine ⟨p, by simp [p], fun n ↦ ?_, ?_, ?_, ?_, ?_⟩
  · unfold p
    split_ifs <;> norm_num
  · convert finite (fun _ ↦ 1) using 1 <;> norm_num
  · convert finite (fun n ↦ n) using 1
    norm_num
  · convert finite (fun n ↦ (n : ℝ)^2) using 1
    norm_num
  · convert finite (fun n ↦ (n : ℝ)^3) using 1
    norm_num
· rintro _ ⟨p, rfl, hp, h₀, h₁, h₂, h₃⟩
  have h := ((((h₀.mul_left 6).sub (h₁.mul_left 11)).add (h₂.mul_left 6)).sub h₃).div_const 6
  have bound := hasSum_le (fun n ↦ ?_) h (hasSum_ite_eq 0 (p 0))
  · norm_num at bound
    exact bound
  · split
    · subst n
      norm_num
    · rename_i hn0
      by_cases hn : n ≤ 2
      · obtain h1 | h2 : n = 1 ∨ n = 2 := by omega
        · rw [h1]
          norm_num
          linarith
        · rw [h2]
          norm_num
          linarith
      have hn' : 3 ≤ (n : ℝ) := by exact_mod_cast (show 3 ≤ n by omega)
      have hpos : 0 ≤ ((n : ℝ) - 1) * (n - 2) * (n - 3) * p n :=
        mul_nonneg (mul_nonneg (mul_nonneg (by linarith) (by linarith)) (by linarith)) (hp n)
      linarith`,
  P102: `intro p hp
convert Usa1983P1.usa1983_p1 p hp using 2 <;> rfl`,
  // Archive.Wiedijk100Theorems.BallotProblem
  P103: 'exact @Ballot.ballot_problem',
  // Archive.Wiedijk100Theorems.BuffonsNeedle
  P104: 'exact @BuffonsNeedle.buffon_long',
  P105: `let F (x : ℝ) := x^7 / 7 - 2 * x^6 / 3 + x^5 - 4 * x^3 / 3 + 4 * x - 4 * Real.arctan x
let f (x : ℝ) := x^4 * (1 - x)^4 / (1 + x^2)
have deriv (x : ℝ) : HasDerivAt F (f x) x := by
  have h := hasDerivAt_id' x
  have h₁ := ((h.pow 7).div_const 7).sub (((h.pow 6).const_mul 2).div_const 3)
  have h₂ := (h₁.add (h.pow 5)).sub (((h.pow 3).const_mul 4).div_const 3)
  convert (h₂.add (h.const_mul 4)).sub ((Real.hasDerivAt_arctan x).const_mul 4) using 1
  unfold f
  have hpos : 0 < 1 + x^2 := by positivity
  field_simp
  ring
have cont : Continuous f := by
  unfold f
  fun_prop (disch := intro x; positivity)
rw [intervalIntegral.integral_eq_sub_of_hasDerivAt (fun x _ ↦ deriv x) (cont.intervalIntegrable _ _)]
norm_num [F, Real.arctan_one]
ring`,
  P106: 'exact @Imo1985P6.imo1985_p6',
  // Archive.Wiedijk100Theorems.SumOfPrimeReciprocalsDiverges
  P107: 'exact @Theorems100.Real.tendsto_sum_one_div_prime_atTop',
  P108: 'exact @Imo1997P1.imo1997_p1',
  P109: 'exact @Imo1988P4.imo1988_p4',
  P110: 'exact @Usa1989P2.usa1989_p2',
  P111: 'exact @Usa1985P4.usa1985_p4',
  P112: 'exact @Usa1995P5.usa1995_p5',
  P113: 'exact @Usa2008P6.usa2008_p6',
  // Archive.Wiedijk100Theorems.FriendshipGraphs
  P114: `intro V _ _ G h
exact Theorems100.friendship_theorem (G := G) h`,
  // Archive.Wiedijk100Theorems.AscendingDescendingSequences
  P115: `intro n r s f hn hf
exact Theorems100.erdos_szekeres (by simpa using hn) hf`,
  P116: 'exact @Imo1997P4.imo1997_p4',
  P117: 'exact @Imo2021P6.imo2021_p6',
  P118: 'exact @Usa2000P6.usa2000_p6',
  P119: 'exact @Usa2002P3.usa2002_p3',
  P120: 'exact @Usa2025P2.usa2025_p2',
  ...advancedPracticeProofs,
  ...derivationPracticeProofs,
};
