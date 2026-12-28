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
};
