import { practiceTopics } from './competitionPractice';
import type { PracticeProblem } from './communityTypes';

// Adapted from Compfiles under Apache 2.0 (LICENSES/Apache-2.0.txt).
// Contest, year and question identify the file, e.g. IMO 1961 Q3 is Imo1961P3.lean.
// Statements are closed over their parameters. Task-local definitions precede the goal.
// https://github.com/dwrensha/compfiles/tree/4c1009c1d328939f3bb9923ffb62a796356d31da/Compfiles
export const olympiadPractice: PracticeProblem[] = [
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900001',
    source: 'IMO 1961 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '正弦与余弦幂差的全部解', en: 'Solving a difference of sine and cosine powers' },
    description: {
      zh: '设 n ∈ ℕ，x ∈ ℝ。已知 npos : 0 < n。证明 x ∈ solutionSet ⟨n, npos⟩ ↔ (cos x)^n − (sin x)^n = 1。',
      en: 'Given n ∈ ℕ and x ∈ ℝ, assume npos : 0 < n. Prove that x ∈ solutionSet ⟨n, npos⟩ ↔ (cos x)^n − (sin x)^n = 1.',
    },
    prelude: `open Real
def solutionSet (n : ℕ+) : Set ℝ :=
 { x | (∃ k : ℤ, k * π = x) ∧ Even n.val ∨ (∃ k : ℤ, k * (2 * π) = x) ∧ Odd n.val ∨
          (∃ k : ℤ, -(π / 2) + k * (2 * π) = x) ∧ Odd n.val }`,
    statement: `∀ {n : ℕ} {x : ℝ} (npos : 0 < n),
  x ∈ solutionSet ⟨n, npos⟩ ↔ (cos x) ^ n - (sin x) ^ n = 1`,
    hint: {
      zh: '按 n 的奇偶性分类，再比较幂与平方的大小。',
      en: 'Split by parity of n and compare powers with squares.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900002',
    source: 'IMO 1963 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '带参数的双根式方程', en: 'A parametric equation with two radicals' },
    description: {
      zh: '设 p、x 为实数。证明 x ∈ f p ↔ 0 ≤ x² − p ∧ 0 ≤ x² − 1 ∧ √(x² − p) + 2·√(x² − 1) = x。',
      en: 'Let p and x be real numbers. Prove that x ∈ f p ↔ 0 ≤ x² − p ∧ 0 ≤ x² − 1 ∧ √(x² − p) + 2·√(x² − 1) = x.',
    },
    prelude: `noncomputable def f (p : ℝ) : Set ℝ :=
  if 0 ≤ p ∧ p ≤ (4 : ℝ) / 3
  then { (4 - p) / (2 * Real.sqrt (4 - 2 * p)) }
  else ∅`,
    statement: `∀ (p x : ℝ),
  x ∈ f p ↔ 0 ≤ x ^ 2 - p ∧ 0 ≤ x ^ 2 - 1 ∧ Real.sqrt (x ^ 2 - p) + 2 * Real.sqrt (x ^ 2 - 1) = x`,
    hint: {
      zh: '先确定根式和右端的符号范围，每次平方后保留符号条件。',
      en: 'Restrict the domains and keep the sign constraints after each squaring.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900003',
    source: 'IMO 1963 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '七等分角的交错余弦和', en: 'Alternating cosines at sevenths of π' },
    description: {
      zh: '证明 cos (π/7) − cos (2·π/7) + cos (3·π/7) = 1/2。',
      en: 'Prove that cos (π/7) − cos (2·π/7) + cos (3·π/7) = 1/2.',
    },
    prelude: 'open scoped Real',
    statement: 'Real.cos (π/7) - Real.cos (2*π/7) + Real.cos (3*π/7) = 1/2',
    hint: {
      zh: '乘以 2 sin(π/7)，用积化和差使中间项相消。',
      en: 'Multiply by 2 sin(π/7) and telescope the resulting sines.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900004',
    source: 'IMO 1964 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '三角形边长与舒尔不等式', en: 'Schur’s inequality for triangle sides' },
    description: {
      zh: '设 T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2))，a, b, c ∈ ℝ。已知 a = dist (T.points 1) (T.points 2)，b = dist (T.points 2) (T.points 0)，c = dist (T.points 0) (T.points 1)。证明 a²·(b + c − a) + b²·(c + a − b) + c²·(a + b − c) ≤ 3·a·b·c。',
      en: 'Given T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2)) and a, b, c ∈ ℝ, assume a = dist (T.points 1) (T.points 2) and b = dist (T.points 2) (T.points 0) and c = dist (T.points 0) (T.points 1). Prove that a²·(b + c − a) + b²·(c + a − b) + c²·(a + b − c) ≤ 3·a·b·c.',
    },
    statement: `∀ (T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2))) (a b c : ℝ) (ha : a = dist (T.points 1) (T.points 2)) (hb : b = dist (T.points 2) (T.points 0)) (hc : c = dist (T.points 0) (T.points 1)),
  a^2 * (b + c - a) + b^2 * (c + a - b) + c^2 * (a + b - c) ≤ 3 * a * b * c`,
    hint: {
      zh: '移项后收集每个变量的三次项，按边长大小排序。',
      en: 'Collect the cubic terms on one side and order the side lengths.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900005',
    source: 'IMO 1964 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '十七人通信中的同色三角形', en: 'A monochromatic triangle among seventeen correspondents' },
    description: {
      zh: '设 Person Topic : Type，[Fintype Person]，[DecidableEq Person]，[Fintype Topic]，[DecidableEq Topic]，discusses : Person → Person → Topic。已知 Fintype.card Person = 17，Fintype.card Topic = 3，∀ p1 p2 : Person, discusses p1 p2 = discusses p2 p1。证明 ∃ t : Topic, ∃ s : Finset Person, 2 < s.card ∧ ∀ p1 ∈ s, ∀ p2 ∈ s, p1 ≠ p2 → discusses p1 p2 = t。',
      en: 'Given Person Topic : Type and [Fintype Person] and [DecidableEq Person] and [Fintype Topic] and [DecidableEq Topic] and discusses : Person → Person → Topic, assume Fintype.card Person = 17 and Fintype.card Topic = 3 and ∀ p1 p2 : Person, discusses p1 p2 = discusses p2 p1. Prove ∃ t : Topic, ∃ s : Finset Person, 2 < s.card ∧ ∀ p1 ∈ s, ∀ p2 ∈ s, p1 ≠ p2 → discusses p1 p2 = t.',
    },
    statement: `∀ (Person Topic : Type) [Fintype Person] [DecidableEq Person] [Fintype Topic] [DecidableEq Topic] (card_person : Fintype.card Person = 17) (card_topic : Fintype.card Topic = 3) (discusses : Person → Person → Topic) (discussion_sym : ∀ p1 p2 : Person, discusses p1 p2 = discusses p2 p1),
  ∃ t : Topic, ∃ s : Finset Person, 2 < s.card ∧ ∀ p1 ∈ s, ∀ p2 ∈ s, p1 ≠ p2 → discusses p1 p2 = t`,
    hint: {
      zh: '固定一人，至少六名通信对象与他讨论相同话题，研究这六人之间的边。',
      en: 'Fix a person and find six neighbors of one color. Inspect the edges among them.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: OpenAI Codex
  {
    id: 'P900006',
    source: 'IMO 1964 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '五点所定垂线的交点上界', en: 'Counting intersections of perpendiculars' },
    description: {
      zh: '证明 IsGreatest {n : ℕ | ∃ P : Config, General P ∧ (intersections P).ncard = n} answer。',
      en: 'Prove that IsGreatest {n : ℕ | ∃ P : Config, General P ∧ (intersections P).ncard = n} answer.',
    },
    prelude: `abbrev Index := Fin 5
abbrev Edge := Index × Index
abbrev Label := Index × Edge
def edges := ((List.finRange 5).product (List.finRange 5)).filter fun e ↦ e.1 < e.2
def lines := ((List.finRange 5).product edges).filter fun l ↦
  l.1 != l.2.1 && l.1 != l.2.2
def dot (x y : ℝ × ℝ) := x.1*y.1 + x.2*y.2
def det (x y : ℝ × ℝ) := x.1*y.2 - x.2*y.1
abbrev Config := Index → ℝ × ℝ
def vec (P : Config) (s : Edge) := P s.1 - P s.2
def General (P : Config) : Prop :=
  Function.Injective P ∧ ∀ s ∈ edges, ∀ t ∈ edges, s ≠ t →
    det (vec P s) (vec P t) ≠ 0 ∧ dot (vec P s) (vec P t) ≠ 0
def OnLine (P : Config) (X : ℝ × ℝ) (l : Label) : Prop :=
  dot (X - P l.1) (vec P l.2) = 0
def intersections (P : Config) : Set (ℝ × ℝ) :=
  {X | ∃ l ∈ lines, ∃ r ∈ lines, l ≠ r ∧ OnLine P X l ∧ OnLine P X r}
def answer : ℕ := 315`,
    statement: 'IsGreatest {n : ℕ | ∃ P : Config, General P ∧ (intersections P).ncard = n} answer',
    hint: {
      zh: '按原来的连线给垂线分组，扣除平行和必然共点的情形。',
      en: 'Group perpendiculars by their base line and account for parallel lines and forced concurrences.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900007',
    source: 'IMO 1965 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '严格对角占优的齐次系统', en: 'A strictly diagonally dominant system' },
    description: {
      zh: '设 x : Fin 3 → ℝ，a : Fin 3 → Fin 3 → ℝ。已知 ∀ i, ∑ j : Fin 3, (a i j·x j) = 0，∀ i j, if i = j then 0 < a i j else a i j < 0，∀ i, 0 < ∑ j : Fin 3, a i j。证明 ∀ i, x i = 0。',
      en: 'Given x : Fin 3 → ℝ and a : Fin 3 → Fin 3 → ℝ, assume ∀ i, ∑ j : Fin 3, (a i j·x j) = 0 and ∀ i j, if i = j then 0 < a i j else a i j < 0 and ∀ i, 0 < ∑ j : Fin 3, a i j. Prove ∀ i, x i = 0.',
    },
    statement: `∀ (x : Fin 3 → ℝ) (a : Fin 3 → Fin 3 → ℝ) (heqs : ∀ i, ∑ j : Fin 3, (a i j * x j) = 0) (hab : ∀ i j, if i = j then 0 < a i j else a i j < 0) (hc : ∀ i, 0 < ∑ j : Fin 3, a i j),
  ∀ i, x i = 0`,
    hint: {
      zh: '取绝对值最大的未知数，用对应行的方程估计它。',
      en: 'Choose an unknown of maximal absolute value and use its row of the system.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: OpenAI Codex
  {
    id: 'P900008',
    source: 'IMO 1965 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '平行于对棱的截面与体积比', en: 'A tetrahedron cut parallel to opposite edges' },
    description: {
      zh: '设 T : AffineBasis (Fin 4) ℝ Space，d : Space →ᵃ[ℝ] ℝ，k ∈ ℝ。已知 0 < k，d (T 0) = -k，d (T 1) = -k，d (T 2) = 1，d (T 3) = 1。证明 volume.real {P ∈ convexHull ℝ (range T) | d P ≤ 0}/volume.real {P ∈ convexHull ℝ (range T) | 0 ≤ d P} = answer k。',
      en: 'Given T : AffineBasis (Fin 4) ℝ Space and d : Space →ᵃ[ℝ] ℝ and k ∈ ℝ, assume 0 < k and d (T 0) = -k and d (T 1) = -k and d (T 2) = 1 and d (T 3) = 1. Prove that volume.real {P ∈ convexHull ℝ (range T) | d P ≤ 0}/volume.real {P ∈ convexHull ℝ (range T) | 0 ≤ d P} = answer k.',
    },
    prelude: `open MeasureTheory Set
open scoped ENNReal
abbrev Space := EuclideanSpace ℝ (Fin 3)
noncomputable def answer (k : ℝ) : ℝ := k^2 * (k+3)/(3*k+1)`,
    statement: `∀ (T : AffineBasis (Fin 4) ℝ Space) (d : Space →ᵃ[ℝ] ℝ) (k : ℝ) (hk : 0 < k) (hA : d (T 0) = -k) (hB : d (T 1) = -k) (hC : d (T 2) = 1) (hD : d (T 3) = 1),
  volume.real {P ∈ convexHull ℝ (range T) | d P ≤ 0} / volume.real {P ∈ convexHull ℝ (range T) | 0 ≤ d P} = answer k`,
    hint: {
      zh: '用仿射坐标把截平面的位置写成一个参数，再计算两侧的体积。',
      en: 'Parametrize the cutting plane in affine coordinates and compute the volumes on either side.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900009',
    source: 'IMO 1966 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '半角条件下的等腰三角形', en: 'An isosceles triangle from a half-angle condition' },
    description: {
      zh: '设 A B C : EuclideanSpace ℝ (Fin 2)，a, b, c, α, β, γ ∈ ℝ。已知 AffineIndependent ℝ ![A, B, C]，a = dist B C，b = dist C A，c = dist A B，α = ∠ B A C，β = ∠ C B A，γ = ∠ A C B，a + b = tan (γ/2)·(a·tan α + b·tan β)。证明 a = b ∨ b = c ∨ c = a。',
      en: 'Given A B C : EuclideanSpace ℝ (Fin 2) and a, b, c, α, β, γ ∈ ℝ, assume AffineIndependent ℝ ![A, B, C] and a = dist B C and b = dist C A and c = dist A B and α = ∠ B A C and β = ∠ C B A and γ = ∠ A C B and a + b = tan (γ/2)·(a·tan α + b·tan β). Prove that a = b ∨ b = c ∨ c = a.',
    },
    prelude: 'open scoped EuclideanGeometry Real',
    statement: `∀ (A B C : EuclideanSpace ℝ (Fin 2)) (hABC : AffineIndependent ℝ ![A, B, C]) (a b c α β γ : ℝ) (ha : a = dist B C) (hb : b = dist C A) (_hc : c = dist A B) (hα : α = ∠ B A C) (hβ : β = ∠ C B A) (hγ : γ = ∠ A C B) (h : a + b = Real.tan (γ / 2) * (a * Real.tan α + b * Real.tan β)),
  a = b ∨ b = c ∨ c = a`,
    hint: {
      zh: '用正弦定理消去边长，再利用三角形的内角和。',
      en: 'Eliminate the sides by the sine rule and use the angle sum.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900010',
    source: 'IMO 1966 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '正四面体的距离和极小点', en: 'Minimizing total distance in a regular tetrahedron' },
    description: {
      zh: '设 T : Affine.Simplex ℝ Pt 3，s ∈ ℝ，P : Pt。已知 ∀ i j, i ≠ j → dist (T.points i) (T.points j) = s，P ≠ T.circumcenter。证明 ∑ i, dist T.circumcenter (T.points i) < ∑ i, dist P (T.points i)。',
      en: 'Given T : Affine.Simplex ℝ Pt 3 and s ∈ ℝ and P : Pt, assume ∀ i j, i ≠ j → dist (T.points i) (T.points j) = s and P ≠ T.circumcenter. Prove that ∑ i, dist T.circumcenter (T.points i) < ∑ i, dist P (T.points i).',
    },
    prelude: `open scoped RealInnerProductSpace
abbrev Pt := EuclideanSpace ℝ (Fin 3)`,
    statement: `∀ (T : Affine.Simplex ℝ Pt 3) (s : ℝ) (hreg : ∀ i j, i ≠ j → dist (T.points i) (T.points j) = s) (P : Pt) (hP : P ≠ T.circumcenter),
  ∑ i, dist T.circumcenter (T.points i) < ∑ i, dist P (T.points i)`,
    hint: {
      zh: '将四个顶点移到外心坐标系中，利用四个向量的和为零。',
      en: 'Center the vertices at the circumcenter and use the vanishing sum of their vectors.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Pedro Duailibe
  {
    id: 'P900011',
    source: 'IMO 1966 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '逐次倍角的余割和', en: 'A telescoping sum of cosecants' },
    description: {
      zh: '设 n ∈ ℕ，x ∈ ℝ。已知 ∀ t : ℕ, ∀ k : ℤ, x ≠ k·π/2^t。证明 ∑ i ∈ Finset.range n, 1/sin (2^(i + 1)·x) = Real.cot x − Real.cot (2^n·x)。',
      en: 'Given n ∈ ℕ and x ∈ ℝ, assume ∀ t : ℕ, ∀ k : ℤ, x ≠ k·π/2^t. Prove that ∑ i ∈ Finset.range n, 1/sin (2^(i + 1)·x) = Real.cot x − Real.cot (2^n·x).',
    },
    statement: `∀ (n : ℕ) (x : ℝ) (hx : ∀ t : ℕ, ∀ k : ℤ, x ≠ k * Real.pi / 2^t),
  ∑ i ∈ Finset.range n, 1 / Real.sin (2^(i + 1) * x) = Real.cot x - Real.cot (2^n * x)`,
    hint: {
      zh: '把每个余割写成两个相邻倍角的余切之差。',
      en: 'Express each cosecant as a difference of cotangents at successive angles.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900012',
    source: 'IMO 1966 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '三个角部三角形的面积界', en: 'An area bound for three corner triangles' },
    description: {
      zh: '设 A B C K L M : Pt，T_ABC : Affine.Triangle ℝ Pt，T_AML T_BKM T_CLK : Affine.Triangle ℝ Pt。已知 T_ABC.points = ![A, B, C]，Sbtw ℝ B K C，Sbtw ℝ C L A，Sbtw ℝ A M B，T_AML.points = ![A, M, L]，T_BKM.points = ![B, K, M]，T_CLK.points = ![C, L, K]。证明 T_AML.volume ≤ T_ABC.volume/4 ∨ T_BKM.volume ≤ T_ABC.volume/4 ∨ T_CLK.volume ≤ T_ABC.volume/4。',
      en: 'Given A B C K L M : Pt and T_ABC : Affine.Triangle ℝ Pt and T_AML T_BKM T_CLK : Affine.Triangle ℝ Pt, assume T_ABC.points = ![A, B, C] and Sbtw ℝ B K C and Sbtw ℝ C L A and Sbtw ℝ A M B and T_AML.points = ![A, M, L] and T_BKM.points = ![B, K, M] and T_CLK.points = ![C, L, K]. Prove that T_AML.volume ≤ T_ABC.volume/4 ∨ T_BKM.volume ≤ T_ABC.volume/4 ∨ T_CLK.volume ≤ T_ABC.volume/4.',
    },
    prelude: `open scoped EuclideanGeometry
abbrev Pt := EuclideanSpace ℝ (Fin 2)`,
    statement: `∀ (A B C K L M : Pt) (T_ABC : Affine.Triangle ℝ Pt) (hABC : T_ABC.points = ![A, B, C]) (hK : Sbtw ℝ B K C) (hL : Sbtw ℝ C L A) (hM : Sbtw ℝ A M B) (T_AML T_BKM T_CLK : Affine.Triangle ℝ Pt) (hAML : T_AML.points = ![A, M, L]) (hBKM : T_BKM.points = ![B, K, M]) (hCLK : T_CLK.points = ![C, L, K]),
  T_AML.volume ≤ T_ABC.volume / 4 ∨ T_BKM.volume ≤ T_ABC.volume / 4 ∨ T_CLK.volume ≤ T_ABC.volume / 4`,
    hint: {
      zh: '把面积比分解为两条边上的比例，再将三个比值相乘。',
      en: 'Factor each area ratio into two side ratios and multiply all three.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900013',
    source: 'IMO 1967 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '只有一条长棱的四面体体积', en: 'Bounding a tetrahedron with one long edge' },
    description: {
      zh: '设 T : Affine.Simplex ℝ Pt 3。已知 ∃ a b : Fin 4, a ≠ b ∧ 1 < dist (T.points a) (T.points b) ∧ ∀ i j : Fin 4, ({i, j} : Finset (Fin 4)) ≠ {a, b} → dist (T.points i) (T.points j) ≤ 1。证明 T.volume ≤ 1/8。',
      en: 'Given T : Affine.Simplex ℝ Pt 3, assume ∃ a b : Fin 4, a ≠ b ∧ 1 < dist (T.points a) (T.points b) ∧ ∀ i j : Fin 4, ({i, j} : Finset (Fin 4)) ≠ {a, b} → dist (T.points i) (T.points j) ≤ 1. Prove that T.volume ≤ 1/8.',
    },
    prelude: 'abbrev Pt := EuclideanSpace ℝ (Fin 3)',
    statement: `∀ (T : Affine.Simplex ℝ Pt 3) (h : ∃ a b : Fin 4, a ≠ b ∧ 1 < dist (T.points a) (T.points b) ∧ ∀ i j : Fin 4, ({i, j} : Finset (Fin 4)) ≠ {a, b} → dist (T.points i) (T.points j) ≤ 1),
  T.volume ≤ 1 / 8`,
    hint: {
      zh: '以长棱为轴，用其余棱长限制另外两个顶点到轴的距离。',
      en: 'Use the long edge as an axis and bound both remaining vertices’ distances to it.',
    },
  },
  // Copyright (c) 2025 The Compfiles Authors. All rights reserved. Authors: Markus Rydh
  {
    id: 'P900014',
    source: 'IMO 1967 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '无穷多次消失的幂和', en: 'Power sums vanishing infinitely often' },
    description: {
      zh: '设 a : Fin 8 → ℝ。已知 Set.Infinite {n | ∑ i, a i^n = 0}，¬∀ i, a i = 0。证明 solution a = {n | ∑ i, a i^n = 0}。',
      en: 'Given a : Fin 8 → ℝ, assume Set.Infinite {n | ∑ i, a i^n = 0} and ¬∀ i, a i = 0. Prove that solution a = {n | ∑ i, a i^n = 0}.',
    },
    prelude: 'def solution : (Fin 8 → ℝ) → Set ℕ := fun _ => { n | Odd n }',
    statement: `∀ (a : Fin 8 → ℝ) (h₁ : Set.Infinite {n | ∑ i, a i ^ n = 0}) (h₂ : ¬∀ i, a i = 0),
  solution a = {n | ∑ i, a i ^ n = 0}`,
    hint: {
      zh: '先排除偶数次幂，再比较绝对值最大的正负项出现次数。',
      en: 'Exclude even powers and compare multiplicities of the largest magnitudes with opposite signs.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900015',
    source: 'IMO 1967 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '逐日分配奖牌的整数递推', en: 'An integer recurrence for medal allocation' },
    description: {
      zh: '设 m、n 为自然数。已知 1 < n。证明 (∃ r : ℕ → ℤ, MedalsProcess m n r) ↔ (m, n) = solution。',
      en: 'Let m and n be natural numbers. Assume 1 < n. Prove that (∃ r : ℕ → ℤ, MedalsProcess m n r) ↔ (m, n) = solution.',
    },
    prelude: `abbrev MedalsProcess (m n : ℕ) (r : ℕ → ℤ) : Prop :=
    r 0 = ↑m ∧ r (n - 1) = ↑n ∧
      ∀ k, 1 ≤ k → k ≤ n - 1 →
        7 ∣ r (k - 1) - ↑k ∧ r k = r (k - 1) - (↑k + (r (k - 1) - ↑k) / 7)
def solution : ℕ × ℕ := (36, 6)`,
    statement: `∀ (m n : ℕ) (hn : 1 < n),
  (∃ r : ℕ → ℤ, MedalsProcess m n r) ↔ (m, n) = solution`,
    hint: {
      zh: '从最后一天倒推余量，利用每一步必须整除的条件。',
      en: 'Work backward from the final allocation and enforce integrality at every step.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: John Maar
  {
    id: 'P900016',
    source: 'IMO 1968 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '二次迭代的周期轨道与判别式', en: 'Periodic orbits of a quadratic map' },
    description: {
      zh: '设 n ∈ ℕ，a, b, c ∈ ℝ。已知 a ≠ 0。证明 (discrim a (b-1) c < 0 → #(solution_set n a b c) = 0) ∧ (discrim a (b-1) c = 0 → #(solution_set n a b c) = 1) ∧ (discrim a (b-1) c > 0 → #(solution_set n a b c) > 1)。',
      en: 'Given n ∈ ℕ and a, b, c ∈ ℝ, assume a ≠ 0. Prove that (discrim a (b-1) c < 0 → #(solution_set n a b c) = 0) ∧ (discrim a (b-1) c = 0 → #(solution_set n a b c) = 1) ∧ (discrim a (b-1) c > 0 → #(solution_set n a b c) > 1).',
    },
    prelude: `open Cardinal Finset
def solution_set (n : ℕ) (a b c : ℝ) : Set (ℕ → ℝ) := {x : ℕ → ℝ |
 (∀ i < n, a * (x i)^2 + b * (x i) + c = x (i+1)) ∧
 (a * (x n)^2 + b * (x n) + c = x 0) ∧ (∀ i > n, x i = 0)}`,
    statement: `∀ {n : ℕ} (a b c : ℝ) (a_ne_zero : a ≠ 0),
  (discrim a (b-1) c < 0 → #(solution_set n a b c) = 0) ∧ (discrim a (b-1) c = 0 → #(solution_set n a b c) = 1) ∧ (discrim a (b-1) c > 0 → #(solution_set n a b c) > 1)`,
    hint: {
      zh: '比较 f(x) 和 x，先判断整条轨道能否严格递增或递减。',
      en: 'Compare f(x) with x and rule out strictly monotone cycles.',
    },
  },
  // Copyright (c) 2026 lean-tom. All rights reserved. Authors: lean-tom (with assistance from Gemini)
  {
    id: 'P900017',
    source: 'IMO 1968 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '按二进制层级求无穷取整和', en: 'An infinite floor sum over binary scales' },
    description: {
      zh: "设 n 为自然数。证明 ∑' k, (n + 2^k)/2^(k+1) = n_ans n。",
      en: "Let n be a natural number. Prove that ∑' k, (n + 2^k)/2^(k+1) = n_ans n.",
    },
    prelude: 'def n_ans (n : ℕ) : ℕ := n',
    statement: `∀ (n : ℕ),
  ∑' k, (n + 2^k) / 2^(k+1) = n_ans n`,
    hint: {
      zh: '把每项解释为不超过 n 且恰含指定个因子 2 的整数个数。',
      en: 'Count integers up to n divisible by the indicated power of two but no higher power.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Roozbeh Yousefzadeh
  {
    id: 'P900018',
    source: 'IMO 1969 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '加权余弦叠加的零点间距', en: 'Spacing of zeros of a weighted cosine sum' },
    description: {
      zh: '设 x₁, x₂ ∈ ℝ，n ∈ ℕ，a : ℕ → ℝ，f : ℝ → ℝ。已知 ∀ x, f x = ∑ i ∈ Finset.range n, (cos (a i + x))/(2^i)，f x₂ = 0，f x₁ = 0，0 < n。证明 ∃ m : ℤ, x₂ − x₁ = m·π。',
      en: 'Given x₁, x₂ ∈ ℝ and n ∈ ℕ and a : ℕ → ℝ and f : ℝ → ℝ, assume ∀ x, f x = ∑ i ∈ Finset.range n, (cos (a i + x))/(2^i) and f x₂ = 0 and f x₁ = 0 and 0 < n. Prove ∃ m : ℤ, x₂ − x₁ = m·π.',
    },
    prelude: 'open scoped Real',
    statement: `∀ (x₁ x₂ : ℝ) (n : ℕ) (a : ℕ → ℝ) (f : ℝ → ℝ) (h₁ : ∀ x, f x = ∑ i ∈ Finset.range n, (Real.cos (a i + x)) / (2^i)) (h₂ : f x₂ = 0) (h₃ : f x₁ = 0) (hn : 0 < n),
  ∃ m : ℤ, x₂ - x₁ = m * π`,
    hint: {
      zh: '展开和角，把整个函数写成 sin x 与 cos x 的固定线性组合。',
      en: 'Expand the shifted cosines into a fixed linear combination of sin x and cos x.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900019',
    source: 'IMO 1969 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '两个正定二次型的行列式倒数', en: 'Reciprocal determinants of two positive forms' },
    description: {
      zh: '设 x₁、x₂、y₁、y₂、z₁、z₂ 为实数。已知 0 < x₁，0 < x₂，z₁² < x₁·y₁，z₂² < x₂·y₂。证明 8/((x₁ + x₂)·(y₁ + y₂) − (z₁ + z₂)²) ≤ 1/(x₁·y₁ − z₁²) + 1/(x₂·y₂ − z₂²) ∧ (8/((x₁ + x₂)·(y₁ + y₂) − (z₁ + z₂)²) = 1/(x₁·y₁ − z₁²) + 1/(x₂·y₂ − z₂²) ↔ eqCondition x₁ x₂ y₁ y₂ z₁ z₂)。',
      en: 'Let x₁, x₂, y₁, y₂, z₁ and z₂ be real numbers. Assume 0 < x₁ and 0 < x₂ and z₁² < x₁·y₁ and z₂² < x₂·y₂. Prove that 8/((x₁ + x₂)·(y₁ + y₂) − (z₁ + z₂)²) ≤ 1/(x₁·y₁ − z₁²) + 1/(x₂·y₂ − z₂²) ∧ (8/((x₁ + x₂)·(y₁ + y₂) − (z₁ + z₂)²) = 1/(x₁·y₁ − z₁²) + 1/(x₂·y₂ − z₂²) ↔ eqCondition x₁ x₂ y₁ y₂ z₁ z₂).',
    },
    prelude: 'def eqCondition (x₁ x₂ y₁ y₂ z₁ z₂ : ℝ) : Prop := x₁ = x₂ ∧ y₁ = y₂ ∧ z₁ = z₂',
    statement: `∀ (x₁ x₂ y₁ y₂ z₁ z₂ : ℝ) (hx₁ : 0 < x₁) (hx₂ : 0 < x₂) (h₁ : z₁ ^ 2 < x₁ * y₁) (h₂ : z₂ ^ 2 < x₂ * y₂),
  8 / ((x₁ + x₂) * (y₁ + y₂) - (z₁ + z₂) ^ 2) ≤ 1 / (x₁ * y₁ - z₁ ^ 2) + 1 / (x₂ * y₂ - z₂ ^ 2) ∧ (8 / ((x₁ + x₂) * (y₁ + y₂) - (z₁ + z₂) ^ 2) = 1 / (x₁ * y₁ - z₁ ^ 2) + 1 / (x₂ * y₂ - z₂ ^ 2) ↔ eqCondition x₁ x₂ y₁ y₂ z₁ z₂)`,
    hint: {
      zh: '展开和的行列式，单独估计含两个下标的交叉项。',
      en: 'Expand the determinant of the sum and bound the mixed terms separately.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900020',
    source: 'IMO 1970 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '进位制改变时的截断比值', en: 'Ratios of truncations in two bases' },
    description: {
      zh: '设 a, b, n ∈ ℕ，x : ℕ → ℕ。已知 1 < a，1 < b，1 < n，∀ i ≤ n, x i < min a b，x n ≠ 0，x (n − 1) ≠ 0。证明 value x a (n − 1)/value x a n < value x b (n − 1)/value x b n ↔ b < a。',
      en: 'Given a, b, n ∈ ℕ and x : ℕ → ℕ, assume 1 < a and 1 < b and 1 < n and ∀ i ≤ n, x i < min a b and x n ≠ 0 and x (n − 1) ≠ 0. Prove that value x a (n − 1)/value x a n < value x b (n − 1)/value x b n ↔ b < a.',
    },
    prelude: `def value (x : ℕ → ℕ) (c : ℕ) (m : ℕ) : ℝ :=
  ∑ i ∈ Finset.range (m + 1), (x i : ℝ) * (c : ℝ) ^ i`,
    statement: `∀ (a b n : ℕ) (ha : 1 < a) (hb : 1 < b) (hn : 1 < n) (x : ℕ → ℕ) (hdig : ∀ i ≤ n, x i < min a b) (hxn : x n ≠ 0) (hxn1 : x (n - 1) ≠ 0),
  value x a (n - 1) / value x a n < value x b (n - 1) / value x b n ↔ b < a`,
    hint: {
      zh: '先写出追加一个数位时的递推式，再交叉相乘。',
      en: 'Write the recurrence for appending a digit, then cross-multiply.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Francesco Cappetti
  {
    id: 'P900021',
    source: 'IMO 1971 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '差积之和何时恒非负', en: 'When a sum of difference products stays nonnegative' },
    description: {
      zh: '证明 P 3 ∧ P 5 ∧ ∀ n > 2, n ≠ 3 ∧ n ≠ 5 → ¬P n。',
      en: 'Prove that P 3 ∧ P 5 ∧ ∀ n > 2, n ≠ 3 ∧ n ≠ 5 → ¬P n.',
    },
    prelude: `def E {n : ℕ} (a : Fin n → ℝ) : ℝ :=
  ∑ i, ∏ j ≠ i, (a i - a j)
def P (n : ℕ) : Prop :=
  ∀ (a : Fin n → ℝ), E a ≥ 0`,
    statement: 'P 3 ∧ P 5 ∧ ∀ n > 2, n ≠ 3 ∧ n ≠ 5 → ¬P n',
    hint: {
      zh: '先按数值大小重排变量，构造反例时可让若干变量相等。',
      en: 'Sort the inputs first. Repeated values help construct counterexamples.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Constantin Seebach
  {
    id: 'P900022',
    source: 'IMO 1971 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '从二幂减三中选无限互素子集', en: 'An infinite coprime family of shifted powers of two' },
    description: {
      zh: '证明 ∃ s : Set ℕ+, s.Infinite ∧ s.Pairwise fun m n ↦ Nat.Coprime (2^n.val − 3) (2^m.val − 3)。',
      en: 'Prove ∃ s : Set ℕ+, s.Infinite ∧ s.Pairwise fun m n ↦ Nat.Coprime (2^n.val − 3) (2^m.val − 3).',
    },
    statement: '∃ s : Set ℕ+, s.Infinite ∧ s.Pairwise fun m n ↦ Nat.Coprime (2 ^ n.val - 3) (2 ^ m.val - 3)',
    hint: {
      zh: '有限步后选一个新指数，使每个旧因子对应的余数都可控制。',
      en: 'Choose a new exponent that controls the residues modulo all previously chosen terms.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw, Benpigchu
  {
    id: 'P900023',
    source: 'IMO 1971 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '平面上每点恰有指定个单位邻点', en: 'Prescribing the number of unit neighbors' },
    description: {
      zh: '设 m 为自然数。证明 ∃ S : Set Pt, S.Nonempty ∧ S.Finite ∧ ∀ s ∈ S, {t ∈ S | dist s t = 1}.encard = m。',
      en: 'Let m be a natural number. Prove ∃ S : Set Pt, S.Nonempty ∧ S.Finite ∧ ∀ s ∈ S, {t ∈ S | dist s t = 1}.encard = m.',
    },
    prelude: `open scoped EuclideanGeometry
abbrev Pt := EuclideanSpace ℝ (Fin 2)`,
    statement: `∀ (m : ℕ),
  ∃ S : Set Pt, S.Nonempty ∧ S.Finite ∧ ∀ s ∈ S, {t ∈ S | dist s t = 1}.encard = m`,
    hint: {
      zh: '归纳时平移复制已有点集，避开产生额外单位距离的有限个方向。',
      en: 'Translate a copy by a unit vector, avoiding the finitely many directions that create extra edges.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Maximiliano Onofre-Martínez
  {
    id: 'P900024',
    source: 'IMO 1972 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '五元循环乘积不等式组', en: 'Five cyclic product constraints' },
    description: {
      zh: '设 a、b、c、d、e 为正实数。证明 (a² − c·e)·(b² − c·e) ≤ 0 ∧ (b² − d·a)·(c² − d·a) ≤ 0 ∧ (c² − e·b)·(d² − e·b) ≤ 0 ∧ (d² − a·c)·(e² − a·c) ≤ 0 ∧ (e² − b·d)·(a² − b·d) ≤ 0 ↔ (a, b, c, d, e) ∈ solution_set。',
      en: 'Let a, b, c, d and e be positive real numbers. Prove that (a² − c·e)·(b² − c·e) ≤ 0 ∧ (b² − d·a)·(c² − d·a) ≤ 0 ∧ (c² − e·b)·(d² − e·b) ≤ 0 ∧ (d² − a·c)·(e² − a·c) ≤ 0 ∧ (e² − b·d)·(a² − b·d) ≤ 0 ↔ (a, b, c, d, e) ∈ solution_set.',
    },
    prelude: `def solution_set : Set (ℝ × ℝ × ℝ × ℝ × ℝ) :=
  {(a, b, c, d, e) | a = b ∧ b = c ∧ c = d ∧ d = e}`,
    statement: `∀ (a b c d e : ℝ) (h₀ : 0 < a ∧ 0 < b ∧ 0 < c ∧ 0 < d ∧ 0 < e),
  (a^2 - c * e) * (b^2 - c * e) ≤ 0 ∧ (b^2 - d * a) * (c^2 - d * a) ≤ 0 ∧ (c^2 - e * b) * (d^2 - e * b) ≤ 0 ∧ (d^2 - a * c) * (e^2 - a * c) ≤ 0 ∧ (e^2 - b * d) * (a^2 - b * d) ≤ 0 ↔ (a, b, c, d, e) ∈ solution_set`,
    hint: {
      zh: '把每个乘积的符号条件改写成两个平方之间的夹逼。',
      en: 'Place the common product between the two squares in each constraint.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900025',
    source: 'IMO 1972 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '四个平行平面上的正四面体', en: 'A regular tetrahedron on four parallel planes' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[InnerProductSpace ℝ E]，P : Fin 4 → AffineSubspace ℝ E。已知 Function.Injective P，∀ i, P i ∥ P 0，Module.finrank ℝ (P 0).direction = 2。证明 ∃ T : Affine.Simplex ℝ E 3, T.Equilateral ∧ ∀ i : Fin 4, T.points i ∈ P i。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [InnerProductSpace ℝ E] and P : Fin 4 → AffineSubspace ℝ E, assume Function.Injective P and ∀ i, P i ∥ P 0 and Module.finrank ℝ (P 0).direction = 2. Prove ∃ T : Affine.Simplex ℝ E 3, T.Equilateral ∧ ∀ i : Fin 4, T.points i ∈ P i.',
    },
    prelude: 'open scoped Affine',
    statement: `∀ {E : Type} [NormedAddCommGroup E] [InnerProductSpace ℝ E] (P : Fin 4 → AffineSubspace ℝ E) (hd : Function.Injective P) (hpar : ∀ i, P i ∥ P 0) (hdim : Module.finrank ℝ (P 0).direction = 2),
  ∃ T : Affine.Simplex ℝ E 3, T.Equilateral ∧ ∀ i : Fin 4, T.points i ∈ P i`,
    hint: {
      zh: '把平面间距编码为顶点沿公共法向量的投影。',
      en: 'Encode the prescribed heights as vertex projections onto the common normal.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1 , Shahar Blumentzvaig
  {
    id: 'P900026',
    source: 'IMO 1973 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '仿射函数族的公共不动点', en: 'A common fixed point of affine maps' },
    description: {
      zh: '设 G : Set (ℝ → ℝ)。已知 ∀ f ∈ G, ∃ a b : ℝ, a ≠ 0 ∧ ∀ x : ℝ, f x = a·x + b，∀ f ∈ G, ∀ g ∈ G, g ∘ f ∈ G，∀ f ∈ G, (Function.invFun f) ∈ G，∀ f ∈ G, ∃ x, f x = x。证明 ∃ k : ℝ, ∀ f ∈ G, f k = k。',
      en: 'Given G : Set (ℝ → ℝ), assume ∀ f ∈ G, ∃ a b : ℝ, a ≠ 0 ∧ ∀ x : ℝ, f x = a·x + b and ∀ f ∈ G, ∀ g ∈ G, g ∘ f ∈ G and ∀ f ∈ G, (Function.invFun f) ∈ G and ∀ f ∈ G, ∃ x, f x = x. Prove ∃ k : ℝ, ∀ f ∈ G, f k = k.',
    },
    statement: `∀ {G : Set (ℝ → ℝ)} (hf: ∀ f ∈ G, ∃ a b : ℝ, a ≠ 0 ∧ ∀ x : ℝ, f x = a * x + b) (hG : ∀ f ∈ G, ∀ g ∈ G, g ∘ f ∈ G) (hinv : ∀ f ∈ G, (Function.invFun f) ∈ G) (hfix : ∀ f ∈ G, ∃ x, f x = x),
  ∃ k : ℝ, ∀ f ∈ G, f k = k`,
    hint: {
      zh: '比较交换复合得到的常数项，再选一个斜率不为一的函数。',
      en: 'Compare constant terms in the commuting compositions and choose a map of slope different from one.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Lynn Van Hauwe
  {
    id: 'P900027',
    source: 'IMO 1974 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '从累计得分还原首轮牌序', en: 'Recovering a first-round card from aggregate scores' },
    description: {
      zh: '设 p, q, r ∈ ℕ，n ∈ ℕ，game : ℕ → (Player ≃ Fin 3)。已知 0 < p ∧ p < q ∧ q < r，1 < n，∑ k ∈ Finset.range n, ![p,q,r] (game k 0) = 20，∑ k ∈ Finset.range n, ![p,q,r] (game k 1) = 10，∑ k ∈ Finset.range n, ![p,q,r] (game k 2) = 9，![p,q,r] (game (n-1) 1) = r。证明 game 0 solution = 1。',
      en: 'Given p, q, r ∈ ℕ and n ∈ ℕ and game : ℕ → (Player ≃ Fin 3), assume 0 < p ∧ p < q ∧ q < r and 1 < n and ∑ k ∈ Finset.range n, ![p,q,r] (game k 0) = 20 and ∑ k ∈ Finset.range n, ![p,q,r] (game k 1) = 10 and ∑ k ∈ Finset.range n, ![p,q,r] (game k 2) = 9 and ![p,q,r] (game (n-1) 1) = r. Prove that game 0 solution = 1.',
    },
    prelude: `abbrev Player := Fin 3
def solution : Player := 2`,
    statement: `∀ (p q r : ℕ) (hpqr : 0 < p ∧ p < q ∧ q < r) (n : ℕ) (hn : 1 < n) (game : ℕ → (Player ≃ Fin 3)) (hA : ∑ k ∈ Finset.range n, ![p,q,r] (game k 0) = 20) (hB : ∑ k ∈ Finset.range n, ![p,q,r] (game k 1) = 10) (hC : ∑ k ∈ Finset.range n, ![p,q,r] (game k 2) = 9) (hl : ![p,q,r] (game (n-1) 1) = r),
  game 0 solution = 1`,
    hint: {
      zh: '将三人的得分相加，先限制轮数与每轮总分。',
      en: 'Add the three scores to constrain the round count and score per round.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Roozbeh Yousefzadeh
  {
    id: 'P900028',
    source: 'IMO 1974 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '奇数项二项式和的模五性质', en: 'Odd binomial coefficients modulo five' },
    description: {
      zh: '设 n 为自然数。证明 ¬ 5 ∣ ∑ k ∈ Finset.range (n + 1), (Nat.choose (2·n + 1) (2·k + 1))·(2^(3·k))。',
      en: 'Let n be a natural number. Prove ¬ 5 ∣ ∑ k ∈ Finset.range (n + 1), (Nat.choose (2·n + 1) (2·k + 1))·(2^(3·k)).',
    },
    statement: `∀ (n : ℕ),
  ¬ 5 ∣ ∑ k ∈ Finset.range (n + 1), (Nat.choose (2 * n + 1) (2 * k + 1)) * (2^(3 * k))`,
    hint: {
      zh: '在二次扩张里展开一个奇次幂，分离奇数项。',
      en: 'Expand an odd power in a quadratic extension to isolate the odd terms.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900029',
    source: 'IMO 1974 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '整系数多项式取正负一的次数', en: 'Counting integer inputs with values ±1' },
    description: {
      zh: '设 P : Polynomial ℤ。已知 0 < P.natDegree。证明 {k : ℤ | P.eval k² = 1}.ncard ≤ P.natDegree + 2。',
      en: 'Given P : Polynomial ℤ, assume 0 < P.natDegree. Prove that {k : ℤ | P.eval k² = 1}.ncard ≤ P.natDegree + 2.',
    },
    prelude: 'open Polynomial',
    statement: `∀ (P : Polynomial ℤ) (hP : 0 < P.natDegree),
  {k : ℤ | P.eval k ^ 2 = 1}.ncard ≤ P.natDegree + 2`,
    hint: {
      zh: '若两个点的函数值相反，它们的差必须整除 2。',
      en: 'Inputs with opposite signs of the value have a difference dividing 2.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Shahar Blumentzvaig
  {
    id: 'P900030',
    source: 'IMO 1975 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '递增整数列中的非负线性组合', en: 'Nonnegative combinations in an increasing sequence' },
    description: {
      zh: '设 a : ℕ → ℤ，i, n0 ∈ ℕ。已知 ∀ i : ℕ, 0 < a i，∀ i : ℕ, a i < a (i + 1)。证明 ∃ n, n0 ≤ n ∧ ∃ r s : ℕ, ∃ j : ℕ, a n = r·a i + s·a j ∧ i < j ∧ 0 < r ∧ 0 < s。',
      en: 'Given a : ℕ → ℤ and i, n0 ∈ ℕ, assume ∀ i : ℕ, 0 < a i and ∀ i : ℕ, a i < a (i + 1). Prove ∃ n, n0 ≤ n ∧ ∃ r s : ℕ, ∃ j : ℕ, a n = r·a i + s·a j ∧ i < j ∧ 0 < r ∧ 0 < s.',
    },
    statement: `∀ (a : ℕ → ℤ) (apos : ∀ i : ℕ, 0 < a i) (ha : ∀ i : ℕ, a i < a (i + 1)),
  ∀ i n0 : ℕ, ∃ n, n0 ≤ n ∧ ∃ r s : ℕ, ∃ j : ℕ, a n = r * a i + s * a j ∧ i < j ∧ 0 < r ∧ 0 < s`,
    hint: {
      zh: '固定一项，按模这一项的余数对其余项分组。',
      en: 'Fix one term and group the remaining terms by their residue modulo it.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Constantin Seebach
  {
    id: 'P900031',
    source: 'IMO 1975 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '巨幂的三次数字和', en: 'Three digit sums of a large power' },
    description: {
      zh: '证明 sum_digits_B = (Nat.digits 10 B).sum。',
      en: 'Prove that sum_digits_B = (Nat.digits 10 B).sum.',
    },
    prelude: `def A : ℕ := (Nat.digits 10 (4444^4444)).sum
def B : ℕ := (Nat.digits 10 A).sum
def sum_digits_B : ℕ := 7`,
    statement: 'sum_digits_B = (Nat.digits 10 B).sum',
    hint: {
      zh: '同时追踪模 9 的剩余类和每次取数字和后的位数上界。',
      en: 'Track the residue modulo 9 and bound the digit count after each step.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Markus Rydh
  {
    id: 'P900032',
    source: 'IMO 1975 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '循环恒等式刻画二元齐次多项式', en: 'A cyclic identity for homogeneous polynomials' },
    description: {
      zh: '设 P : ℝ[X][Y]。证明 P ∈ solution_set ↔ (∃ n : ℕ+, ∀ t x y : ℝ, P.evalEval (t·x) (t·y) = t^n.val·P.evalEval x y) ∧ (∀ a b c : ℝ, P.evalEval (b+c) a + P.evalEval (c+a) b + P.evalEval (a+b) c = 0) ∧ (P.evalEval 1 0 = 1)。',
      en: 'Given P : ℝ[X][Y], prove that P ∈ solution_set ↔ (∃ n : ℕ+, ∀ t x y : ℝ, P.evalEval (t·x) (t·y) = t^n.val·P.evalEval x y) ∧ (∀ a b c : ℝ, P.evalEval (b+c) a + P.evalEval (c+a) b + P.evalEval (a+b) c = 0) ∧ (P.evalEval 1 0 = 1).',
    },
    prelude: `open Polynomial
open Polynomial.Bivariate
def solution_set : Set (ℝ[X][Y]) := {P | ∃ n : ℕ, P = (C X - 2 * Y)*(C X + Y)^n}`,
    statement: `∀ {P : ℝ[X][Y]},
  P ∈ solution_set ↔ (∃ n : ℕ+, ∀ t x y : ℝ, P.evalEval (t * x) (t * y) = t^n.val * P.evalEval x y) ∧ (∀ a b c : ℝ, P.evalEval (b+c) a + P.evalEval (c+a) b + P.evalEval (a+b) c = 0) ∧ (P.evalEval 1 0 = 1)`,
    hint: {
      zh: '固定 a+b+c，把每个加数看成一个变量的函数。',
      en: 'Fix a+b+c and regard each summand as a function of one variable.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900033',
    source: 'IMO 1976 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '小整数系数的齐次线性方程组', en: 'Small integer solutions of a homogeneous system' },
    description: {
      zh: '设 n ∈ ℕ，a : Fin n → Fin (2 * n) → ℤ。已知 0 < n，∀ i j, a i j = 0 ∨ a i j = 1 ∨ a i j = -1。证明 ∃ x : Fin (2·n) → ℤ, (∀ j, |x j| ≤ 2·(n : ℤ)) ∧ (∃ j, x j ≠ 0) ∧ ∀ i, ∑ j, a i j·x j = 0。',
      en: 'Given n ∈ ℕ and a : Fin n → Fin (2 * n) → ℤ, assume 0 < n and ∀ i j, a i j = 0 ∨ a i j = 1 ∨ a i j = -1. Prove ∃ x : Fin (2·n) → ℤ, (∀ j, |x j| ≤ 2·(n : ℤ)) ∧ (∃ j, x j ≠ 0) ∧ ∀ i, ∑ j, a i j·x j = 0.',
    },
    statement: `∀ (n : ℕ) (hn : 0 < n) (a : Fin n → Fin (2 * n) → ℤ) (ha : ∀ i j, a i j = 0 ∨ a i j = 1 ∨ a i j = -1),
  ∃ x : Fin (2 * n) → ℤ, (∀ j, |x j| ≤ 2 * (n : ℤ)) ∧ (∃ j, x j ≠ 0) ∧ ∀ i, ∑ j, a i j * x j = 0`,
    hint: {
      zh: '给未知数设定有限取值范围，比较输入向量数和可能的像数。',
      en: 'Bound the coordinates and compare the number of input vectors with the number of images.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Aristotle-Harmonic, David Renshaw
  {
    id: 'P900034',
    source: 'IMO 1976 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '非线性递推的整数部分', en: 'Floors of a nonlinear recurrence' },
    description: {
      zh: '设 u : ℕ → ℝ。已知 u 0 = 2，u 1 = 5/2，∀ n, u (n + 2) = u (n + 1)·((u n)² − 2) − u 1。证明 ∀ n > 0, ⌊u n⌋ = (2 : ℝ)^((2^n − (-1 : ℝ)^n)/3)。',
      en: 'Given u : ℕ → ℝ, assume u 0 = 2 and u 1 = 5/2 and ∀ n, u (n + 2) = u (n + 1)·((u n)² − 2) − u 1. Prove ∀ n > 0, ⌊u n⌋ = (2 : ℝ)^((2^n − (-1 : ℝ)^n)/3).',
    },
    statement: `∀ (u : ℕ → ℝ) (h₀ : u 0 = 2) (h₁ : u 1 = 5 / 2) (h₂ : ∀ n, u (n + 2) = u (n + 1) * ((u n) ^ 2 - 2) - u 1),
  ∀ n > 0, ⌊u n⌋ = (2 : ℝ) ^ ((2^n - (-1 : ℝ) ^ n) / 3)`,
    hint: {
      zh: '试把 uₙ 写成某个数与其倒数之和，单独追踪指数。',
      en: 'Try a term plus its reciprocal and track the exponent separately.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900035',
    source: 'IMO 1977 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '等差数集中的非唯一分解', en: 'Nonunique factorization in an arithmetic progression' },
    description: {
      zh: '设 n 为自然数。已知 2 < n。证明 ∃ r ∈ Vn n, ∃ F₁ F₂ : Multiset ℕ, (∀ d ∈ F₁, Indecomposable n d) ∧ (∀ d ∈ F₂, Indecomposable n d) ∧ F₁.prod = r ∧ F₂.prod = r ∧ F₁ ≠ F₂。',
      en: 'Let n be a natural number. Assume 2 < n. Prove ∃ r ∈ Vn n, ∃ F₁ F₂ : Multiset ℕ, (∀ d ∈ F₁, Indecomposable n d) ∧ (∀ d ∈ F₂, Indecomposable n d) ∧ F₁.prod = r ∧ F₂.prod = r ∧ F₁ ≠ F₂.',
    },
    prelude: `def Vn (n : ℕ) : Set ℕ := {m | ∃ k : ℕ, 1 ≤ k ∧ m = 1 + k * n}
def Indecomposable (n : ℕ) (m : ℕ) : Prop :=
  m ∈ Vn n ∧ ¬ ∃ p q : ℕ, p ∈ Vn n ∧ q ∈ Vn n ∧ m = p * q`,
    statement: `∀ (n : ℕ) (hn : 2 < n),
  ∃ r ∈ Vn n, ∃ F₁ F₂ : Multiset ℕ, (∀ d ∈ F₁, Indecomposable n d) ∧ (∀ d ∈ F₂, Indecomposable n d) ∧ F₁.prod = r ∧ F₂.prod = r ∧ F₁ ≠ F₂`,
    hint: {
      zh: '先在模 n 的剩余类中找乘积为 1 的因子组。',
      en: 'Look for groups of factors whose product is 1 modulo n.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Goedel-Prover-V2
  {
    id: 'P900036',
    source: 'IMO 1977 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '非负三角多项式的系数界', en: 'Coefficient bounds for a nonnegative trigonometric polynomial' },
    description: {
      zh: '设 f : ℝ → ℝ，a, b, A, B ∈ ℝ。已知 ∀ x, f x = 1 − a·cos x − b·sin x − A·cos (2·x) − B·sin (2·x)，∀ x, f x ≥ 0。证明 a² + b² ≤ 2 ∧ A² + B² ≤ 1。',
      en: 'Given f : ℝ → ℝ and a, b, A, B ∈ ℝ, assume ∀ x, f x = 1 − a·cos x − b·sin x − A·cos (2·x) − B·sin (2·x) and ∀ x, f x ≥ 0. Prove that a² + b² ≤ 2 ∧ A² + B² ≤ 1.',
    },
    prelude: 'open Real',
    statement: `∀ (f : ℝ → ℝ) (a b A B : ℝ) (h₀ : ∀ x, f x = 1 - a * Real.cos x - b * Real.sin x - A * Real.cos (2 * x) - B * Real.sin (2 * x)) (h₁ : ∀ x, f x ≥ 0),
  a ^ 2 + b ^ 2 ≤ 2 ∧ A ^ 2 + B ^ 2 ≤ 1`,
    hint: {
      zh: '比较 x 与 x+π 处的函数值，分离一次与二次谐波。',
      en: 'Compare the values at x and x+π to separate the first and second harmonics.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: David Renshaw
  {
    id: 'P900037',
    source: 'IMO 1978 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '互补递增整数列的指定项', en: 'A prescribed term of complementary sequences' },
    description: {
      zh: '设 f g : ℕ → ℕ。已知 ∀ n, 0 < n → 0 < f n，∀ n, 0 < n → 0 < g n，∀ n m, 0 < n → n < m → f n < f m，∀ n m, 0 < n → n < m → g n < g m，∀ n m, 0 < n → 0 < m → f n ≠ g m，∀ k, 0 < k → (∃ n, 0 < n ∧ f n = k) ∨ (∃ n, 0 < n ∧ g n = k)，∀ n, 0 < n → g n = f (f n) + 1。证明 f 240 = solution。',
      en: 'Given f g : ℕ → ℕ, assume ∀ n, 0 < n → 0 < f n and ∀ n, 0 < n → 0 < g n and ∀ n m, 0 < n → n < m → f n < f m and ∀ n m, 0 < n → n < m → g n < g m and ∀ n m, 0 < n → 0 < m → f n ≠ g m and ∀ k, 0 < k → (∃ n, 0 < n ∧ f n = k) ∨ (∃ n, 0 < n ∧ g n = k) and ∀ n, 0 < n → g n = f (f n) + 1. Prove that f 240 = solution.',
    },
    prelude: 'def solution : ℕ := 388',
    statement: `∀ (f g : ℕ → ℕ) (hfpos : ∀ n, 0 < n → 0 < f n) (hgpos : ∀ n, 0 < n → 0 < g n) (hfmono : ∀ n m, 0 < n → n < m → f n < f m) (hgmono : ∀ n m, 0 < n → n < m → g n < g m) (hdisjoint : ∀ n m, 0 < n → 0 < m → f n ≠ g m) (hcover : ∀ k, 0 < k → (∃ n, 0 < n ∧ f n = k) ∨ (∃ n, 0 < n ∧ g n = k)) (hgf : ∀ n, 0 < n → g n = f (f n) + 1),
  f 240 = solution`,
    hint: {
      zh: '计算给定上界内分别出现了多少项，利用两列恰好划分正整数。',
      en: 'Count entries up to a cutoff using the partition of the positive integers.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Constantin Seebach
  {
    id: 'P900038',
    source: 'IMO 1978 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '六色编号中的同色加法关系', en: 'A monochromatic sum in six colors' },
    description: {
      zh: '设 C : Finset.Icc 1 1978 → Fin 6。证明 ∃ j i k, C i = C j ∧ C j = C k ∧ i.val + k.val = j.val。',
      en: 'Given C : Finset.Icc 1 1978 → Fin 6, prove ∃ j i k, C i = C j ∧ C j = C k ∧ i.val + k.val = j.val.',
    },
    statement: `∀ (C : Finset.Icc 1 1978 → Fin 6),
  ∃ j i k, C i = C j ∧ C j = C k ∧ i.val + k.val = j.val`,
    hint: {
      zh: '给完全图的边按端点编号之差着色，寻找单色三角形。',
      en: 'Color edges by the difference of their endpoint labels and seek a monochromatic triangle.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900039',
    source: 'IMO 1979 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '交错调和和的分子整除性', en: 'Divisibility of an alternating harmonic numerator' },
    description: {
      zh: '设 p、q 为正整数。已知 (p : ℚ)/q = ∑ i ∈ Finset.range 1319, (-1 : ℚ)^i/(i + 1)。证明 1979 ∣ p。',
      en: 'Let p and q be positive integers. Assume (p : ℚ)/q = ∑ i ∈ Finset.range 1319, (-1 : ℚ)^i/(i + 1). Prove that 1979 ∣ p.',
    },
    statement: `∀ (p q : ℤ) (_hp : 0 < p) (hq : 0 < q) (h : (p : ℚ) / q = ∑ i ∈ Finset.range 1319, (-1 : ℚ)^i / (i + 1)),
  1979 ∣ p`,
    hint: {
      zh: '把交错和化为一段连续倒数之和，再将分母互补的项配对。',
      en: 'Rewrite as a consecutive block of reciprocals and pair complementary denominators.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900040',
    source: 'IMO 1979 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '五棱柱的同色边约束', en: 'Edge colors of a pentagonal prism' },
    description: {
      zh: '设 a b : Fin 5 → Bool，c : Fin 5 → Fin 5 → Bool。已知 ∀ i j : Fin 5, ¬ (a i = c i j ∧ c i j = c (i + 1) j)，∀ i j : Fin 5, ¬ (b j = c i j ∧ c i j = c i (j + 1))。证明 ∃ col : Bool, (∀ i : Fin 5, a i = col) ∧ (∀ i : Fin 5, b i = col)。',
      en: 'Given a b : Fin 5 → Bool and c : Fin 5 → Fin 5 → Bool, assume ∀ i j : Fin 5, ¬ (a i = c i j ∧ c i j = c (i + 1) j) and ∀ i j : Fin 5, ¬ (b j = c i j ∧ c i j = c i (j + 1)). Prove ∃ col : Bool, (∀ i : Fin 5, a i = col) ∧ (∀ i : Fin 5, b i = col).',
    },
    statement: `∀ (a b : Fin 5 → Bool) (c : Fin 5 → Fin 5 → Bool) (ha : ∀ i j : Fin 5, ¬ (a i = c i j ∧ c i j = c (i + 1) j)) (hb : ∀ i j : Fin 5, ¬ (b j = c i j ∧ c i j = c i (j + 1))),
  ∃ col : Bool, (∀ i : Fin 5, a i = col) ∧ (∀ i : Fin 5, b i = col)`,
    hint: {
      zh: '先在五个同端点的跨面连线中找三条同色线段。',
      en: 'Find three same-colored cross edges sharing an endpoint.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900041',
    source: 'IMO 1979 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '平面内距离商的最大点', en: 'Maximizing a distance ratio in a plane' },
    description: {
      zh: '设 π : AffineSubspace ℝ Pt，P Q : Pt。已知 Module.finrank ℝ π.direction = 2，P ∈ π，Q ∉ π。证明 { R | R ∈ π ∧ IsMaxOn (fun X ↦ (dist Q P + dist P X)/dist Q X) π R } = solution_set π P Q。',
      en: 'Given π : AffineSubspace ℝ Pt and P Q : Pt, assume Module.finrank ℝ π.direction = 2 and P ∈ π and Q ∉ π. Prove that { R | R ∈ π ∧ IsMaxOn (fun X ↦ (dist Q P + dist P X)/dist Q X) π R } = solution_set π P Q.',
    },
    prelude: `open scoped RealInnerProductSpace
abbrev Pt := EuclideanSpace ℝ (Fin 3)
def solution_set (π : AffineSubspace ℝ Pt) (P Q : Pt) : Set Pt :=
  { R | R ∈ π ∧ dist P R = dist P Q ∧
        ∃ t : ℝ, 0 ≤ t ∧ Q -ᵥ AffineMap.lineMap P R t ∈ π.directionᗮ }`,
    statement: `∀ (π : AffineSubspace ℝ Pt) (hπ : Module.finrank ℝ π.direction = 2) (P Q : Pt) (hP : P ∈ π) (hQ : Q ∉ π),
  { R | R ∈ π ∧ IsMaxOn (fun X ↦ (dist Q P + dist P X) / dist Q X) π R } = solution_set π P Q`,
    hint: {
      zh: '先将平面外的点正交投影到平面，再限制最优方向。',
      en: 'Project the exterior point orthogonally onto the plane and restrict the maximizing direction.',
    },
  },
  // Copyright (c) 2026 Constantin Seebach. All rights reserved. Authors: Constantin Seebach
  {
    id: 'P900042',
    source: 'IMO 1981 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '连续整数与最小公倍数', en: 'Consecutive integers and their least common multiple' },
    description: {
      zh: '设 n 为自然数。证明 (n ∈ values_a ↔ 2 < n ∧ ∃ k, last_divides_lcm_remaining n k) ∧ (n ∈ values_b ↔ 2 < n ∧ ∃! k, last_divides_lcm_remaining n k)。',
      en: 'Let n be a natural number. Prove that (n ∈ values_a ↔ 2 < n ∧ ∃ k, last_divides_lcm_remaining n k) ∧ (n ∈ values_b ↔ 2 < n ∧ ∃! k, last_divides_lcm_remaining n k).',
    },
    prelude: `open Finset
def last_divides_lcm_remaining (n k : ℕ) : Prop := k+n ∣ lcm (Icc (k+1) (k+n-1)) id
def values_a : Set ℕ := Set.Ici 4
def values_b : Set ℕ := {4}`,
    statement: `∀ (n : ℕ),
  (n ∈ values_a ↔ 2 < n ∧ ∃ k, last_divides_lcm_remaining n k) ∧ (n ∈ values_b ↔ 2 < n ∧ ∃! k, last_divides_lcm_remaining n k)`,
    hint: {
      zh: '逐个考察最大数的素数幂因子在哪个较小项中出现。',
      en: 'For each prime power in the largest number, locate a smaller multiple in the block.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900043',
    source: 'IMO 1982 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '近似可加函数的指定值', en: 'Pinning down an almost additive function' },
    description: {
      zh: '设 f : ℕ → ℕ。已知 f 2 = 0，0 < f 3，f 9999 = 3333，∀ m n, 0 < m → 0 < n → f (m + n) = f m + f n ∨ f (m + n) = f m + f n + 1。证明 f 1982 = solution_value。',
      en: 'Given f : ℕ → ℕ, assume f 2 = 0 and 0 < f 3 and f 9999 = 3333 and ∀ m n, 0 < m → 0 < n → f (m + n) = f m + f n ∨ f (m + n) = f m + f n + 1. Prove that f 1982 = solution_value.',
    },
    prelude: 'def solution_value : ℕ := 660',
    statement: `∀ (f : ℕ → ℕ) (h2 : f 2 = 0) (h3 : 0 < f 3) (h9999 : f 9999 = 3333) (hf : ∀ m n, 0 < m → 0 < n → f (m + n) = f m + f n ∨ f (m + n) = f m + f n + 1),
  f 1982 = solution_value`,
    hint: {
      zh: '沿同一个步长反复使用可加误差的界，再代入已知的大下标。',
      en: 'Iterate the additive error bounds at a fixed step and use the known large index.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900044',
    source: 'IMO 1982 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '方形内折线的回返距离', en: 'A long detour in a square' },
    description: {
      zh: '设 n ∈ ℕ，A : ℕ → Pt。已知 ∀ i ≤ n, InSquare (A i)，Set.InjOn (path A) ([0, n])，A 0 ≠ A n，∀ P, OnBoundary P → ∃ t ∈ Set.Icc (0 : ℝ) n, dist P (path A t) ≤ 1/2。证明 ∃ s t : ℝ, 0 ≤ s ∧ s ≤ t ∧ t ≤ n ∧ dist (path A s) (path A t) ≤ 1 ∧ 198 ≤ eVariationOn (path A) ([s, t])。',
      en: 'Given n ∈ ℕ and A : ℕ → Pt, assume ∀ i ≤ n, InSquare (A i) and Set.InjOn (path A) ([0, n]) and A 0 ≠ A n and ∀ P, OnBoundary P → ∃ t ∈ Set.Icc (0 : ℝ) n, dist P (path A t) ≤ 1/2. Prove ∃ s t : ℝ, 0 ≤ s ∧ s ≤ t ∧ t ≤ n ∧ dist (path A s) (path A t) ≤ 1 ∧ 198 ≤ eVariationOn (path A) ([s, t]).',
    },
    prelude: `abbrev Pt := EuclideanSpace ℝ (Fin 2)
def InSquare (p : Pt) : Prop := ∀ i, p i ∈ Set.Icc (0 : ℝ) 100
def OnBoundary (p : Pt) : Prop := InSquare p ∧ ∃ i, p i = 0 ∨ p i = 100
noncomputable def path (A : ℕ → Pt) (t : ℝ) : Pt :=
  AffineMap.lineMap (A ⌊t⌋₊) (A (⌊t⌋₊ + 1)) (t - ⌊t⌋₊)`,
    statement: `∀ (n : ℕ) (A : ℕ → Pt) (_hS : ∀ i ≤ n, InSquare (A i)) (_hinj : Set.InjOn (path A) (Set.Icc 0 n)) (_hne : A 0 ≠ A n) (hL : ∀ P, OnBoundary P → ∃ t ∈ Set.Icc (0 : ℝ) n, dist P (path A t) ≤ 1 / 2),
  ∃ s t : ℝ, 0 ≤ s ∧ s ≤ t ∧ t ≤ n ∧ dist (path A s) (path A t) ≤ 1 ∧ 198 ≤ eVariationOn (path A) (Set.Icc s t)`,
    hint: {
      zh: '按折线上点到边界的距离分层，寻找靠近的两段。',
      en: 'Organize the path by distance to the boundary and seek two nearby sections.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900045',
    source: 'IMO 1983 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '三个两两乘积的最大不可表数', en: 'The largest gap for three pairwise products' },
    description: {
      zh: '设 a、b、c 为正自然数。已知 Nat.Coprime a b，Nat.Coprime b c，Nat.Coprime c a。证明 IsGreatest {n : ℤ | ¬∃ x y z : ℕ, n = x·(b·c) + y·(c·a) + z·(a·b)} (2·a·b·c − a·b − b·c − c·a)。',
      en: 'Let a, b and c be positive natural numbers. Assume Nat.Coprime a b and Nat.Coprime b c and Nat.Coprime c a. Prove that IsGreatest {n : ℤ | ¬∃ x y z : ℕ, n = x·(b·c) + y·(c·a) + z·(a·b)} (2·a·b·c − a·b − b·c − c·a).',
    },
    statement: `∀ (a b c : ℕ) (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hab : Nat.Coprime a b) (hbc : Nat.Coprime b c) (hca : Nat.Coprime c a),
  IsGreatest {n : ℤ | ¬∃ x y z : ℕ, n = x * (b * c) + y * (c * a) + z * (a * b)} (2 * a * b * c - a * b - b * c - c * a)`,
    hint: {
      zh: '分别模 a、b、c 确定表示系数的剩余类。',
      en: 'Determine the residue of each coefficient modulo a, b or c.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Benpigchu
  {
    id: 'P900046',
    source: 'IMO 1983 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '避开三项等差数列的大集合', en: 'A large set without three-term progressions' },
    description: {
      zh: '证明 ∃ S : Finset ℕ+, S.card = 1983 ∧ (∀ x ∈ S, x ≤ 10⁵) ∧ ∀ x ∈ S, ∀ y ∈ S, ∀ z ∈ S, x < y ∧ y < z → x + z ≠ 2·y。',
      en: 'Prove ∃ S : Finset ℕ+, S.card = 1983 ∧ (∀ x ∈ S, x ≤ 10⁵) ∧ ∀ x ∈ S, ∀ y ∈ S, ∀ z ∈ S, x < y ∧ y < z → x + z ≠ 2·y.',
    },
    statement:
      '∃ S : Finset ℕ+, S.card = 1983 ∧ (∀ x ∈ S, x ≤ 10^5) ∧ ∀ x ∈ S, ∀ y ∈ S, ∀ z ∈ S, x < y ∧ y < z → x + z ≠ 2 * y',
    hint: {
      zh: '用受限数位表示整数，保证比较两端之和与中项两倍时没有进位。',
      en: 'Restrict digits so that testing whether the endpoints sum to twice the middle term creates no carries.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Hongyu Ouyang
  {
    id: 'P900047',
    source: 'IMO 1984 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '单纯形上的二次与三次对称和', en: 'Quadratic and cubic sums on a simplex' },
    description: {
      zh: '设 x、y、z 为非负实数。已知 x + y + z = 1。证明 0 ≤ x·y + y·z + z·x − 2·x·y·z ∧ x·y + y·z + z·x − 2·x·y·z ≤ (7:ℝ)/27。',
      en: 'Let x, y and z be nonnegative real numbers. Assume x + y + z = 1. Prove that 0 ≤ x·y + y·z + z·x − 2·x·y·z ∧ x·y + y·z + z·x − 2·x·y·z ≤ (7:ℝ)/27.',
    },
    statement: `∀ (x y z : ℝ) (h₀ : 0 ≤ x ∧ 0 ≤ y ∧ 0 ≤ z) (h₁ : x + y + z = 1),
  0 ≤ x * y + y * z + z * x - 2 * x * y * z ∧ x * y + y * z + z * x - 2 * x * y * z ≤ (7:ℝ) / 27`,
    hint: { zh: '利用 x+y+z=1 齐次化，再比较对称和。', en: 'Homogenize using x+y+z=1 and compare symmetric sums.' },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900048',
    source: 'IMO 1984 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '角度决定半径的同色圆周问题', en: 'Matching colors on circles with angle-dependent radii' },
    description: {
      zh: '设 ι : Type，[Fintype ι]，O, A ∈ ℂ，color : ℂ → ι。已知 O ≠ A。证明 ∃ Y : ℂ, Y ≠ O ∧ 0 < aang O A Y ∧ ∃ Z : ℂ, ‖Z − O‖ = ‖Y − O‖ + aang O A Y/‖Y − O‖ ∧ color Z = color Y。',
      en: 'Given ι : Type and [Fintype ι] and O, A ∈ ℂ and color : ℂ → ι, assume O ≠ A. Prove ∃ Y : ℂ, Y ≠ O ∧ 0 < aang O A Y ∧ ∃ Z : ℂ, ‖Z − O‖ = ‖Y − O‖ + aang O A Y/‖Y − O‖ ∧ color Z = color Y.',
    },
    prelude: `noncomputable def aang (O A X : ℂ) : ℝ :=
  if 0 ≤ Complex.arg ((X - O) / (A - O)) then Complex.arg ((X - O) / (A - O))
    else Complex.arg ((X - O) / (A - O)) + 2 * Real.pi`,
    statement: `∀ {ι : Type} [Fintype ι] (O A : ℂ) (hOA : O ≠ A) (color : ℂ → ι),
  ∃ Y : ℂ, Y ≠ O ∧ 0 < aang O A Y ∧ ∃ Z : ℂ, ‖Z - O‖ = ‖Y - O‖ + aang O A Y / ‖Y - O‖ ∧ color Z = color Y`,
    hint: {
      zh: '先选取若干半径，再反求能把一个半径送到另一个半径的角度。',
      en: 'Choose several radii and solve for the angle that takes one radius to another.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Roozbeh Yousefzadeh
  {
    id: 'P900049',
    source: 'IMO 1984 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两组和为二的幂的奇数', en: 'Odd factors with power-of-two sums' },
    description: {
      zh: '设 a、b、c、d、k、m 为自然数。已知 0 < a ∧ 0 < b ∧ 0 < c ∧ 0 < d，Odd a ∧ Odd b ∧ Odd c ∧ Odd d，a < b ∧ b < c ∧ c < d，a·d = b·c，a + d = 2^k，b + c = 2^m。证明 a = 1。',
      en: 'Let a, b, c, d, k and m be natural numbers. Assume 0 < a ∧ 0 < b ∧ 0 < c ∧ 0 < d and Odd a ∧ Odd b ∧ Odd c ∧ Odd d and a < b ∧ b < c ∧ c < d and a·d = b·c and a + d = 2^k and b + c = 2^m. Prove that a = 1.',
    },
    statement: `∀ (a b c d k m : ℕ) (h₀ : 0 < a ∧ 0 < b ∧ 0 < c ∧ 0 < d) (h₁ : Odd a ∧ Odd b ∧ Odd c ∧ Odd d) (h₂ : a < b ∧ b < c ∧ c < d) (h₃ : a * d = b * c) (h₄ : a + d = 2^k) (h₅ : b + c = 2^m),
  a = 1`,
    hint: {
      zh: '把 ad=bc 中的 d 和 c 用两个和表示，比较所得平方差含有的 2 的幂。',
      en: 'Eliminate d and c using the two sums and examine powers of two in the resulting difference of squares.',
    },
  },
  // Copyright (c) 2025 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900050',
    source: 'IMO 1985 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '两种反射下不变的染色', en: 'A coloring invariant under two reflections' },
    description: {
      zh: '设 n, j ∈ ℕ，cpj : Nat.Coprime n j，C : ℕ → Fin 2，i ∈ ℕ。已知 3 ≤ n，j ∈ [1, n)，Condition n j C，i ∈ [1, n)。证明 C i = C j。',
      en: 'Given n, j ∈ ℕ and cpj : Nat.Coprime n j and C : ℕ → Fin 2 and i ∈ ℕ, assume 3 ≤ n and j ∈ [1, n) and Condition n j C and i ∈ [1, n). Prove that C i = C j.',
    },
    prelude: `def Condition (n j : ℕ) (C : ℕ → Fin 2) : Prop :=
  (∀ i ∈ Set.Ico 1 n, C i = C (n - i)) ∧
  ∀ i ∈ Set.Ico 1 n, i ≠ j → C i = C (j - i : ℤ).natAbs`,
    statement: `∀ {n j : ℕ} (hn : 3 ≤ n) (hj : j ∈ Set.Ico 1 n) (cpj : Nat.Coprime n j) {C : ℕ → Fin 2} (hC : Condition n j C) {i : ℕ} (hi : i ∈ Set.Ico 1 n),
  C i = C j`,
    hint: {
      zh: '复合两条反射规则，追踪 j 的倍数模 n 所得的轨道。',
      en: 'Compose the reflections and trace the multiples of j modulo n.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900051',
    source: 'IMO 1985 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '二项式叠加后的奇系数个数', en: 'Counting odd coefficients in sums of binomial powers' },
    description: {
      zh: "设 S : Finset ℕ。已知 hS : S.Nonempty。证明 oddCount ((1 + X : ℤ[X])^S.min' hS) ≤ oddCount (∑ i ∈ S, (1 + X : ℤ[X])^i)。",
      en: "Given S : Finset ℕ, assume hS : S.Nonempty. Prove that oddCount ((1 + X : ℤ[X])^S.min' hS) ≤ oddCount (∑ i ∈ S, (1 + X : ℤ[X])^i).",
    },
    prelude: `open Polynomial
noncomputable def oddCount (P : ℤ[X]) : ℕ :=
  (P.support.filter fun n => Odd (P.coeff n)).card`,
    statement: `∀ (S : Finset ℕ) (hS : S.Nonempty),
  oddCount ((1 + X : ℤ[X]) ^ S.min' hS) ≤ oddCount (∑ i ∈ S, (1 + X : ℤ[X]) ^ i)`,
    hint: {
      zh: '在模 2 的多项式环中，把指数的二进制展开转为乘积分解。',
      en: 'Over the field of two elements, turn binary expansions of exponents into factorizations.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Benpigchu
  {
    id: 'P900052',
    source: 'IMO 1985 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '从整数集中选出乘积为四次幂的四元组', en: 'A fourth-power product from four entries' },
    description: {
      zh: "设 M : Finset ℕ。已知 M.card = 1985，∀ m ∈ M, 0 < m，∀ m ∈ M, ∀ n, n ∈ m.primeFactors → n ≤ 23。证明 ∃ M' : Finset ℕ, M' ⊆ M ∧ M'.card = 4 ∧ ∃ k, M'.prod id = k⁴。",
      en: "Given M : Finset ℕ, assume M.card = 1985 and ∀ m ∈ M, 0 < m and ∀ m ∈ M, ∀ n, n ∈ m.primeFactors → n ≤ 23. Prove ∃ M' : Finset ℕ, M' ⊆ M ∧ M'.card = 4 ∧ ∃ k, M'.prod id = k⁴.",
    },
    statement: `∀ (M : Finset ℕ) (Mcard : M.card = 1985) (Mpos : ∀ m ∈ M, 0 < m) (Mdivisors : ∀ m ∈ M, ∀ n, n ∈ m.primeFactors → n ≤ 23),
  ∃ M' : Finset ℕ, M' ⊆ M ∧ M'.card = 4 ∧ ∃ k, M'.prod id = k^4`,
    hint: {
      zh: '先按素因子指数的奇偶性配对，再对每对的指数和除以二。',
      en: 'Pair exponent vectors of equal parity, then halve each pair sum.',
    },
  },
  // Copyright (c) 2023 Moritz Firsching. All rights reserved. Authors: Moritz Firsching
  {
    id: 'P900053',
    source: 'IMO 1986 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '四元集合中的非平方乘积差', en: 'Forcing a nonsquare among pair products minus one' },
    description: {
      zh: '设 d 为整数。已知 1 ≤ d，d ≠ 2，d ≠ 5，d ≠ 13。证明 ∃ a b :({2, 5, 13, d} : Finset ℤ), (a ≠ b) ∧ ¬ ∃ z, z² = (a·(b : ℤ) − 1)。',
      en: 'Let d be an integer. Assume 1 ≤ d and d ≠ 2 and d ≠ 5 and d ≠ 13. Prove ∃ a b :({2, 5, 13, d} : Finset ℤ), (a ≠ b) ∧ ¬ ∃ z, z² = (a·(b : ℤ) − 1).',
    },
    statement: `∀ (d : ℤ) (_hdpos : 1 ≤ d) (h2 : d ≠ 2) (h5 : d ≠ 5) (h13 : d ≠ 13),
  ∃ a b :({2, 5, 13, d} : Finset ℤ), (a ≠ b) ∧ ¬ ∃ z, z^2 = (a * (b : ℤ) - 1)`,
    hint: {
      zh: '假设与 d 有关的三个数都是平方，比较小模数下的平方剩余。',
      en: 'Assume the three expressions involving d are squares and compare residues modulo small integers.',
    },
  },
  // Copyright (c) 2026 lean-tom. All rights reserved. Authors: lean-tom (with assistance from Gemini)
  {
    id: 'P900054',
    source: 'IMO 1986 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '五边形顶点变换的终止性', en: 'Termination of a pentagon move' },
    description: {
      zh: '设 s₀ : State。已知 0 < s₀.sum。证明 if terminates then Acc Step s₀ else ¬ Acc Step s₀。',
      en: 'Given s₀ : State, assume 0 < s₀.sum. Prove that if terminates then Acc Step s₀ else ¬ Acc Step s₀.',
    },
    prelude: `open BigOperators
def State := Fin 5 → ℤ
def State.sum (s : State) : ℤ := ∑ i : Fin 5, s i
def move (s : State) (i : Fin 5) : State :=
  fun j =>
    if j == i - 1 then s (i - 1) + s i
    else if j == i     then -s i
    else if j == i + 1 then s (i + 1) + s i
    else s j
def Step (next current : State) : Prop :=
  ∃ i : Fin 5, current i < 0 ∧ next = move current i
def terminates : Bool := true`,
    statement: `∀ (s₀ : State) (h_sum : 0 < s₀.sum),
  if terminates then Acc Step s₀ else ¬ Acc Step s₀`,
    hint: {
      zh: '核对总和不变，再考察隔一个顶点的两个数之差的平方和。',
      en: 'Verify conservation of the total and examine squared differences across the diagonals.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900055',
    source: 'IMO 1987 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '单位向量的小整数线性组合', en: 'A small integral linear form on a unit vector' },
    description: {
      zh: '设 n ∈ ℕ，x : Fin n → ℝ，k ∈ ℕ。已知 0 < n，∑ i, x i² = 1，2 ≤ k。证明 ∃ a : Fin n → ℤ, (∀ i, |a i| ≤ (k : ℤ) − 1) ∧ (∃ i, a i ≠ 0) ∧ |∑ i, (a i : ℝ)·x i| ≤ ((k : ℝ) − 1)·√n/((k : ℝ)^n − 1)。',
      en: 'Given n ∈ ℕ and x : Fin n → ℝ and k ∈ ℕ, assume 0 < n and ∑ i, x i² = 1 and 2 ≤ k. Prove ∃ a : Fin n → ℤ, (∀ i, |a i| ≤ (k : ℤ) − 1) ∧ (∃ i, a i ≠ 0) ∧ |∑ i, (a i : ℝ)·x i| ≤ ((k : ℝ) − 1)·√n/((k : ℝ)^n − 1).',
    },
    statement: `∀ {n : ℕ} (hn : 0 < n) (x : Fin n → ℝ) (hx : ∑ i, x i ^ 2 = 1) {k : ℕ} (hk : 2 ≤ k),
  ∃ a : Fin n → ℤ, (∀ i, |a i| ≤ (k : ℤ) - 1) ∧ (∃ i, a i ≠ 0) ∧ |∑ i, (a i : ℝ) * x i| ≤ ((k : ℝ) - 1) * Real.sqrt n / ((k : ℝ) ^ n - 1)`,
    hint: {
      zh: '把有限格点映到数轴，在相邻投影中找近邻。',
      en: 'Project a finite grid onto the line and find two nearby consecutive projections.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: David Renshaw
  {
    id: 'P900056',
    source: 'IMO 1987 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '平移映射能否开复合平方根', en: 'A compositional square root of a shift' },
    description: {
      zh: '证明 ¬∃ f : ℕ → ℕ, ∀ n, f (f n) = n + 1987。',
      en: 'Prove ¬∃ f : ℕ → ℕ, ∀ n, f (f n) = n + 1987.',
    },
    statement: '¬∃ f : ℕ → ℕ, ∀ n, f (f n) = n + 1987',
    hint: {
      zh: '先证明 f 与平移交换，再考察模 1987 的剩余类如何配对。',
      en: 'Show that f commutes with the shift and examine how residue classes modulo 1987 pair up.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: spertuzz
  {
    id: 'P900057',
    source: 'IMO 1987 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '无理距离与三角形面积的点集构造', en: 'A point configuration with irrational distances' },
    description: {
      zh: '设 n 为自然数。已知 3 ≤ n。证明 ∃ S : Finset Point, S.card = n ∧ (∀ a ∈ S, ∀ b ∈ S, a ≠ b → Irrational (dist a b)) ∧ (∀ a ∈ S, ∀ b ∈ S, ∀ c ∈ S, a ≠ b → a ≠ c → b ≠ c → ∃ h : AffineIndependent ℝ ![a, b, c], ∃ q : ℚ, (⟨![a, b, c], h⟩ : Affine.Triangle ℝ Point).volume = q)。',
      en: 'Let n be a natural number. Assume 3 ≤ n. Prove ∃ S : Finset Point, S.card = n ∧ (∀ a ∈ S, ∀ b ∈ S, a ≠ b → Irrational (dist a b)) ∧ (∀ a ∈ S, ∀ b ∈ S, ∀ c ∈ S, a ≠ b → a ≠ c → b ≠ c → ∃ h : AffineIndependent ℝ ![a, b, c], ∃ q : ℚ, (⟨![a, b, c], h⟩ : Affine.Triangle ℝ Point).volume = q).',
    },
    prelude: 'abbrev Point := EuclideanSpace ℝ (Fin 2)',
    statement: `∀ (n : ℕ) (_hn : 3 ≤ n),
  ∃ S : Finset Point, S.card = n ∧ (∀ a ∈ S, ∀ b ∈ S, a ≠ b → Irrational (dist a b)) ∧ (∀ a ∈ S, ∀ b ∈ S, ∀ c ∈ S, a ≠ b → a ≠ c → b ≠ c → ∃ h : AffineIndependent ℝ ![a, b, c], ∃ q : ℚ, (⟨![a, b, c], h⟩ : Affine.Triangle ℝ Point).volume = q)`,
    hint: {
      zh: '在圆上用有理参数取点，再考察统一缩放怎样影响边长和面积。',
      en: 'Parametrize points on a circle rationally and compare the scaling of lengths and areas.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Jia-Jun Ma
  {
    id: 'P900058',
    source: 'IMO 1987 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '二次式取素数的检验范围', en: 'A short primality test range for a quadratic' },
    description: {
      zh: '设 p 为自然数。已知 ∀ k : ℕ, k ≤ Nat.floor (√((p:ℝ)/3)) → Nat.Prime (k² + k + p)。证明 ∀ i ≤ p − 2, Nat.Prime (i² + i + p)。',
      en: 'Let p be a natural number. Assume ∀ k : ℕ, k ≤ Nat.floor (√((p:ℝ)/3)) → Nat.Prime (k² + k + p). Prove ∀ i ≤ p − 2, Nat.Prime (i² + i + p).',
    },
    prelude: 'open Nat',
    statement: `∀ (p : ℕ) (h₁ : ∀ k : ℕ, k ≤ Nat.floor (Real.sqrt ((p:ℝ) / 3)) → Nat.Prime (k^2 + k + p)),
  ∀ i ≤ p - 2, Nat.Prime (i^2 + i + p)`,
    hint: {
      zh: '若有合数值，取它的最小素因子，利用 k 与 −k−1 的对称性。',
      en: 'Take a least prime factor of a composite value and use the symmetry between k and −k−1.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900059',
    source: 'IMO 1988 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '两两交于一点的集合族二染色', en: 'Balancing sets with singleton intersections' },
    description: {
      zh: '设 n 为自然数。证明 n ∈ SolutionSet ↔ (0 < n ∧ ∀ (B : Type) [DecidableEq B] (A : Fin (2·n + 1) → Finset B), (∀ i, (A i).card = 2·n) → (∀ i j, i ≠ j → (A i ∩ A j).card = 1) → (∀ b : B, 2 ≤ (Finset.univ.filter (fun i ↦ b ∈ A i)).card) → ∃ f : B → Fin 2, ∀ i, ((A i).filter (fun b ↦ f b = 0)).card = n)。',
      en: 'Let n be a natural number. Prove that n ∈ SolutionSet ↔ (0 < n ∧ ∀ (B : Type) [DecidableEq B] (A : Fin (2·n + 1) → Finset B), (∀ i, (A i).card = 2·n) → (∀ i j, i ≠ j → (A i ∩ A j).card = 1) → (∀ b : B, 2 ≤ (Finset.univ.filter (fun i ↦ b ∈ A i)).card) → ∃ f : B → Fin 2, ∀ i, ((A i).filter (fun b ↦ f b = 0)).card = n).',
    },
    prelude: 'def SolutionSet : Set ℕ := {n | 0 < n ∧ Even n}',
    statement: `∀ (n : ℕ),
  n ∈ SolutionSet ↔ (0 < n ∧ ∀ (B : Type) [DecidableEq B] (A : Fin (2 * n + 1) → Finset B), (∀ i, (A i).card = 2 * n) → (∀ i j, i ≠ j → (A i ∩ A j).card = 1) → (∀ b : B, 2 ≤ (Finset.univ.filter (fun i ↦ b ∈ A i)).card) → ∃ f : B → Fin 2, ∀ i, ((A i).filter (fun b ↦ f b = 0)).card = n)`,
    hint: {
      zh: '固定一个集合，计算它与其他集合的交点出现次数。',
      en: 'Fix one set and count its intersections with all the other sets.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: InternLM-MATH LEAN Formalizer v0.1, Goedel-Prover-V2
  {
    id: 'P900060',
    source: 'IMO 1988 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '二进制递推的不动点计数', en: 'Counting fixed points of a binary recurrence' },
    description: {
      zh: '设 f : ℕ+ → ℕ+。已知 f 1 = 1，f 3 = 3，∀ n, f (2·n) = f n，∀ n, f (4·n + 1) + f n = 2·f (2·n + 1)，∀ n, f (4·n + 3) + 2·f n = 3·f (2·n + 1)。证明 Set.ncard {n | n ≤ 1988 ∧ f n = n} = solution。',
      en: 'Given f : ℕ+ → ℕ+, assume f 1 = 1 and f 3 = 3 and ∀ n, f (2·n) = f n and ∀ n, f (4·n + 1) + f n = 2·f (2·n + 1) and ∀ n, f (4·n + 3) + 2·f n = 3·f (2·n + 1). Prove that Set.ncard {n | n ≤ 1988 ∧ f n = n} = solution.',
    },
    prelude: 'def solution : ℕ := 92',
    statement: `∀ (f : ℕ+ → ℕ+) (h₀ : f 1 = 1) (h₁ : f 3 = 3) (h₂ : ∀ n, f (2 * n) = f n) (h₃ : ∀ n, f (4 * n + 1) + f n = 2 * f (2 * n + 1)) (h₄ : ∀ n, f (4 * n + 3) + 2 * f n = 3 * f (2 * n + 1)),
  Set.ncard {n | n ≤ 1988 ∧ f n = n} = solution`,
    hint: {
      zh: '递推式分别控制偶数和两种奇数，尝试从二进制数位解释它。',
      en: 'Separate even inputs and the two odd residue classes and interpret the recursion in binary.',
    },
  },
  // Copyright (c) 2025 Francesco Vercellesi· All rights reserved. Authors: Francesco Vercellesi
  {
    id: 'P900061',
    source: 'IMO 1989 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '等长等和的整数分组', en: 'Equal-size blocks of equal sum' },
    description: {
      zh: '证明 ∃ (P : Finpartition S), P.parts.card = 117 ∧ (∀ p ∈ P.parts, p.card = 17) ∧ (∀ p ∈ P.parts, ∀ q ∈ P.parts, p.sum id = q.sum id)。',
      en: 'Prove ∃ (P : Finpartition S), P.parts.card = 117 ∧ (∀ p ∈ P.parts, p.card = 17) ∧ (∀ p ∈ P.parts, ∀ q ∈ P.parts, p.sum id = q.sum id).',
    },
    prelude: 'abbrev S := Finset.Icc 1 1989',
    statement:
      '∃ (P : Finpartition S), P.parts.card = 117 ∧ (∀ p ∈ P.parts, p.card = 17) ∧ (∀ p ∈ P.parts, ∀ q ∈ P.parts, p.sum id = q.sum id)',
    hint: {
      zh: '把整数写成矩形表格，尝试反转相邻行的次序。',
      en: 'Arrange the numbers in a rectangle and try reversing adjacent rows.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900062',
    source: 'IMO 1989 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '连续整数中避开所有素数幂', en: 'Consecutive integers avoiding all prime powers' },
    description: {
      zh: '设 n 为自然数。证明 ∃ m : ℕ, 0 < m ∧ ∀ j < n, ¬IsPrimePow (m + j)。',
      en: 'Let n be a natural number. Prove ∃ m : ℕ, 0 < m ∧ ∀ j < n, ¬IsPrimePow (m + j).',
    },
    statement: `∀ (n : ℕ),
  ∃ m : ℕ, 0 < m ∧ ∀ j < n, ¬IsPrimePow (m + j)`,
    hint: {
      zh: '给每个位置指定两个不同的素因子，用中国剩余定理同步实现。',
      en: 'Assign two distinct prime divisors per position and apply the Chinese remainder theorem.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900063',
    source: 'IMO 1990 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '圆周点集的染色阈值', en: 'A coloring threshold on a circle' },
    description: {
      zh: '设 n 为自然数。已知 3 ≤ n。证明 IsLeast {k : ℕ | ∀ B : Finset (ZMod (2·n − 1)), B.card = k → IsGood n B} (solution n)。',
      en: 'Let n be a natural number. Assume 3 ≤ n. Prove that IsLeast {k : ℕ | ∀ B : Finset (ZMod (2·n − 1)), B.card = k → IsGood n B} (solution n).',
    },
    prelude: `def solution (n : ℕ) : ℕ := if n % 3 = 2 then n - 1 else n
def IsGood (n : ℕ) (B : Finset (ZMod (2 * n - 1))) : Prop :=
  ∃ x ∈ B, ∃ y ∈ B, y - x = ((n + 1 : ℕ) : ZMod (2 * n - 1)) ∨
    x - y = ((n + 1 : ℕ) : ZMod (2 * n - 1))`,
    statement: `∀ (n : ℕ) (hn : 3 ≤ n),
  IsLeast {k : ℕ | ∀ B : Finset (ZMod (2 * n - 1)), B.card = k → IsGood n B} (solution n)`,
    hint: {
      zh: '按圆周次序分析相邻着色点的间隔，分别讨论 n 模 3 的情形。',
      en: 'Study cyclic gaps between colored points and split by n modulo three.',
    },
  },
  // Copyright (c) 2025 The Compfiles Authors. All rights reserved. Authors: Benpigchu
  {
    id: 'P900064',
    source: 'IMO 1991 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '简化剩余系构成等差数列', en: 'Reduced residues in arithmetic progression' },
    description: {
      zh: '设 n ∈ ℕ，k ∈ ℕ，a : Fin k → ℕ，d ∈ ℕ。已知 6 < n，{ a i | i } = { m | Nat.Coprime m n ∧ m < n }，0 < d，∀ i : Fin k, (h : i + 1 < k) → a i + d = a ⟨i + 1, h⟩。证明 n.Prime ∨ n.isPowerOfTwo。',
      en: 'Given n ∈ ℕ and k ∈ ℕ and a : Fin k → ℕ and d ∈ ℕ, assume 6 < n and { a i | i } = { m | Nat.Coprime m n ∧ m < n } and 0 < d and ∀ i : Fin k, (h : i + 1 < k) → a i + d = a ⟨i + 1, h⟩. Prove that n.Prime ∨ n.isPowerOfTwo.',
    },
    statement: `∀ (n : ℕ) (hn : 6 < n) (k : ℕ) (a : Fin k → ℕ) (ha1 : { a i | i } = { m | Nat.Coprime m n ∧ m < n }) (d : ℕ) (hd : 0 < d) (ha2 : ∀ i : Fin k, (h : i + 1 < k) → a i + d = a ⟨i + 1, h⟩),
  n.Prime ∨ n.isPowerOfTwo`,
    hint: {
      zh: '先区分 n 的奇偶性，再用最小的奇素因子制造缺口。',
      en: 'Split by parity of n and use the least odd prime factor to force a gap.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900065',
    source: 'IMO 1991 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '保证五个两两互素数的临界规模', en: 'Forcing five pairwise coprime integers' },
    description: {
      zh: '证明 IsLeast {n : ℕ | ∀ T ⊆ Finset.Icc 1 280, T.card = n → ∃ U ⊆ T, U.card = 5 ∧ (U : Set ℕ).Pairwise Nat.Coprime} solution。',
      en: 'Prove that IsLeast {n : ℕ | ∀ T ⊆ Finset.Icc 1 280, T.card = n → ∃ U ⊆ T, U.card = 5 ∧ (U : Set ℕ).Pairwise Nat.Coprime} solution.',
    },
    prelude: 'def solution : ℕ := 217',
    statement:
      'IsLeast {n : ℕ | ∀ T ⊆ Finset.Icc 1 280, T.card = n → ∃ U ⊆ T, U.card = 5 ∧ (U : Set ℕ).Pairwise Nat.Coprime} solution',
    hint: {
      zh: '先构造所有元素都被前四个素数之一整除的集合。',
      en: 'Start with the integers divisible by at least one of the first four primes.',
    },
  },
  // Copyright (c) 2025 The Compfiles Authors. All rights reserved. Authors: Benpigchu
  {
    id: 'P900066',
    source: 'IMO 1991 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '三角形内点给出的小角', en: 'A small angle from an interior point' },
    description: {
      zh: '设 A B C P : EuclideanSpace ℝ (Fin 2)。已知 AffineIndependent ℝ ![A, B, C]，P ∈ interior (convexHull ℝ {A, B, C})。证明 ∠ P A B ≤ π/6 ∨ ∠ P B C ≤ π/6 ∨ ∠ P C A ≤ π/6。',
      en: 'Given A B C P : EuclideanSpace ℝ (Fin 2), assume AffineIndependent ℝ ![A, B, C] and P ∈ interior (convexHull ℝ {A, B, C}). Prove that ∠ P A B ≤ π/6 ∨ ∠ P B C ≤ π/6 ∨ ∠ P C A ≤ π/6.',
    },
    prelude: 'open scoped Affine EuclideanGeometry Real',
    statement: `∀ (A B C P : EuclideanSpace ℝ (Fin 2)) (hABC : AffineIndependent ℝ ![A, B, C]) (hP : P ∈ interior (convexHull ℝ {A, B, C})),
  ∠ P A B ≤ π / 6 ∨ ∠ P B C ≤ π / 6 ∨ ∠ P C A ≤ π / 6`,
    hint: {
      zh: '假设三个角都大于 π/6，把正弦定理得到的三个比值相乘。',
      en: 'Assume all three exceed π/6 and multiply the three ratios from the sine rule.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw, Constantin Seebach
  {
    id: 'P900067',
    source: 'IMO 1991 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '有界序列的定量分离', en: 'Quantitative separation of a bounded sequence' },
    description: {
      zh: '设 a 为实数。已知 ha : 1 < a。证明 Bounded (solution a ha) ∧ ∀ i j, i ≠ j → 1 ≤ |solution a ha i − solution a ha j|·|(i:ℝ) − j|^a。',
      en: 'Let a be a real number. Assume ha : 1 < a. Prove that Bounded (solution a ha) ∧ ∀ i j, i ≠ j → 1 ≤ |solution a ha i − solution a ha j|·|(i:ℝ) − j|^a.',
    },
    prelude: `abbrev Bounded (x : ℕ → ℝ) : Prop := ∃ C, ∀ i, |x i| ≤ C
noncomputable def solution (a : ℝ) (ha : 1 < a) : ℕ → ℝ :=
  fun n => (2*√2 + 2) * Int.fract (√2 * n)`,
    statement: `∀ (a : ℝ) (ha : 1 < a),
  Bounded (solution a ha) ∧ ∀ i j, i ≠ j → 1 ≤ |solution a ha i - solution a ha j| * |(i:ℝ) - j|^a`,
    hint: {
      zh: '估计 √2 的整数倍到最近整数的距离，利用共轭式消去根号。',
      en: 'Estimate the distance from an integer multiple of √2 to an integer by multiplying by the conjugate.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Roozbeh Yousefzadeh
  {
    id: 'P900068',
    source: 'IMO 1992 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '三个相邻因子积的整除条件', en: 'Divisibility by a product of predecessors' },
    description: {
      zh: '设 a、b、c 为整数。已知 1 < a，a < b，b < c。证明 ⟨a, b, c⟩ ∈ solution_set ↔ (a − 1)·(b − 1)·(c − 1) ∣ a·b·c − 1。',
      en: 'Let a, b and c be integers. Assume 1 < a and a < b and b < c. Prove that ⟨a, b, c⟩ ∈ solution_set ↔ (a − 1)·(b − 1)·(c − 1) ∣ a·b·c − 1.',
    },
    prelude: 'def solution_set : Set (ℤ × ℤ × ℤ) := {(2, 4, 8), (3, 5, 15)}',
    statement: `∀ (a b c : ℤ) (ha : 1 < a) (hb : a < b) (hc : b < c),
  ⟨a, b, c⟩ ∈ solution_set ↔ (a - 1) * (b - 1) * (c - 1) ∣ a * b * c - 1`,
    hint: {
      zh: '把整除商视为正整数，先利用 a<b<c 限制它的范围。',
      en: 'Bound the positive integer quotient using a<b<c before enumerating cases.',
    },
  },
  // Copyright (c) 2026 Sebastian Willmann. All rights reserved. Authors: Sebastian Willmann (with assistance from Github Copilot and Aristotle)
  {
    id: 'P900069',
    source: 'IMO 1992 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '三维有限点集的投影不等式', en: 'Projection bounds for finite point sets' },
    description: {
      zh: '设 S : Finset (ℝ × ℝ × ℝ)。证明 S.card² ≤ (Finset.image (fun p => ((0: ℝ) , p.2.1, p.2.2)) S).card·(Finset.image (fun p => (p.1, ((0: ℝ) , p.2.2))) S).card·(Finset.image (fun p => (p.1, p.2.1, (0: ℝ) )) S).card。',
      en: 'Given S : Finset (ℝ × ℝ × ℝ), prove that S.card² ≤ (Finset.image (fun p => ((0: ℝ) , p.2.1, p.2.2)) S).card·(Finset.image (fun p => (p.1, ((0: ℝ) , p.2.2))) S).card·(Finset.image (fun p => (p.1, p.2.1, (0: ℝ) )) S).card.',
    },
    statement: `∀ (S: Finset (ℝ × ℝ × ℝ)),
  S.card^2 ≤ (Finset.image (fun p => ((0: ℝ) , p.2.1, p.2.2)) S).card * (Finset.image (fun p => (p.1, ((0: ℝ) , p.2.2))) S).card * (Finset.image (fun p => (p.1, p.2.1, (0: ℝ) )) S).card`,
    hint: {
      zh: '按一个坐标切片，再对另外两个投影的切片大小用柯西不等式。',
      en: 'Slice along one coordinate and apply Cauchy–Schwarz to the other two projection sizes.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900070',
    source: 'IMO 1993 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '三角形最短高的次可加性', en: 'Subadditivity of minimum triangle height' },
    description: {
      zh: '设 A B C X : Pt。证明 m A B C ≤ m A B X + m A X C + m X B C。',
      en: 'Given A B C X : Pt, prove that m A B C ≤ m A B X + m A X C + m X B C.',
    },
    prelude: `open scoped Affine
abbrev Pt := EuclideanSpace ℝ (Fin 2)
noncomputable def altitude (P Q R : Pt) : ℝ :=
  Metric.infDist P (line[ℝ, Q, R] : Set Pt)
noncomputable def m (P Q R : Pt) : ℝ :=
  min (altitude P Q R) (min (altitude Q R P) (altitude R P Q))`,
    statement: `∀ (A B C X : Pt),
  m A B C ≤ m A B X + m A X C + m X B C`,
    hint: {
      zh: '把最短高写成二倍面积除以最长边，并考虑 X 在三角形外的情形。',
      en: 'Write the minimum altitude as twice the area over the longest side and consider exterior X as well.',
    },
  },
  // Copyright (c) 2026 The Compfiles Authors. All rights reserved. Authors: Markus Rydh
  {
    id: 'P900071',
    source: 'IMO 1994 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '在任意无限素数集中区分等长乘积', en: 'Separating equal-length products of primes' },
    description: {
      zh: '证明 ∃ A : Set ℕ, (∀ a ∈ A, 0 < a) ∧ ∀ S : Set ℕ, Infinite S ∧ (∀ p ∈ S, p.Prime) → ∃ k m n : ℕ, 2 ≤ k ∧ (m ∈ A ∧ 0 < m ∧ IsProductOfkDistinctMembers m k S) ∧ (n ∉ A ∧ 0 < n ∧ IsProductOfkDistinctMembers n k S)。',
      en: 'Prove ∃ A : Set ℕ, (∀ a ∈ A, 0 < a) ∧ ∀ S : Set ℕ, Infinite S ∧ (∀ p ∈ S, p.Prime) → ∃ k m n : ℕ, 2 ≤ k ∧ (m ∈ A ∧ 0 < m ∧ IsProductOfkDistinctMembers m k S) ∧ (n ∉ A ∧ 0 < n ∧ IsProductOfkDistinctMembers n k S).',
    },
    prelude: `def IsProductOfkDistinctMembers (x : ℕ) (k : ℕ) (S : Set ℕ) : Prop :=
  ∃ S' : Finset S, S'.card = k ∧ x = ∏ p ∈ S', p.val`,
    statement:
      '∃ A : Set ℕ, (∀ a ∈ A, 0 < a) ∧ ∀ S : Set ℕ, Infinite S ∧ (∀ p ∈ S, p.Prime) → ∃ k m n : ℕ, 2 ≤ k ∧ (m ∈ A ∧ 0 < m ∧ IsProductOfkDistinctMembers m k S) ∧ (n ∉ A ∧ 0 < n ∧ IsProductOfkDistinctMembers n k S)',
    hint: {
      zh: '用最小素因子和不同素因子的个数定义集合，再调整乘积的长度。',
      en: 'Define membership using the smallest prime factor and the number of distinct prime factors, then vary the length.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900072',
    source: 'IMO 1995 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '两条直径所定圆的共线交点', en: 'Concurrent lines from two diameter circles' },
    description: {
      zh: '设 A B C D X Y Z P M N : Pt，ω₁ ω₂ : Sphere Pt，hω₁ : ω₁.IsDiameter A C，hω₂ : ω₂.IsDiameter B D。已知 Sbtw ℝ A B C，Sbtw ℝ B C D，X ∈ ω₁，X ∈ ω₂，Y ∈ ω₁，Y ∈ ω₂，X ≠ Y，Z ∈ line[ℝ, X, Y]，Z ∈ line[ℝ, B, C]，P ∈ line[ℝ, X, Y]，P ≠ Z，M ∈ line[ℝ, C, P]，M ∈ ω₁，M ≠ C，N ∈ line[ℝ, B, P]，N ∈ ω₂，N ≠ B。证明 ∃ Q, Q ∈ line[ℝ, A, M] ∧ Q ∈ line[ℝ, D, N] ∧ Q ∈ line[ℝ, X, Y]。',
      en: 'Given A B C D X Y Z P M N : Pt and ω₁ ω₂ : Sphere Pt and hω₁ : ω₁.IsDiameter A C and hω₂ : ω₂.IsDiameter B D, assume Sbtw ℝ A B C and Sbtw ℝ B C D and X ∈ ω₁ and X ∈ ω₂ and Y ∈ ω₁ and Y ∈ ω₂ and X ≠ Y and Z ∈ line[ℝ, X, Y] and Z ∈ line[ℝ, B, C] and P ∈ line[ℝ, X, Y] and P ≠ Z and M ∈ line[ℝ, C, P] and M ∈ ω₁ and M ≠ C and N ∈ line[ℝ, B, P] and N ∈ ω₂ and N ≠ B. Prove ∃ Q, Q ∈ line[ℝ, A, M] ∧ Q ∈ line[ℝ, D, N] ∧ Q ∈ line[ℝ, X, Y].',
    },
    prelude: `open EuclideanGeometry
abbrev Pt := EuclideanSpace ℝ (Fin 2)`,
    statement: `∀ (A B C D X Y Z P M N : Pt) (ω₁ ω₂ : Sphere Pt) (hABC : Sbtw ℝ A B C) (hBCD : Sbtw ℝ B C D) (hω₁ : ω₁.IsDiameter A C) (hω₂ : ω₂.IsDiameter B D) (hX₁ : X ∈ ω₁) (hX₂ : X ∈ ω₂) (hY₁ : Y ∈ ω₁) (hY₂ : Y ∈ ω₂) (_hXY : X ≠ Y) (hZ : Z ∈ line[ℝ, X, Y]) (hZ' : Z ∈ line[ℝ, B, C]) (hP : P ∈ line[ℝ, X, Y]) (hPZ : P ≠ Z) (hM : M ∈ line[ℝ, C, P]) (hMω : M ∈ ω₁) (hMC : M ≠ C) (hN : N ∈ line[ℝ, B, P]) (hNω : N ∈ ω₂) (hNB : N ≠ B),
  ∃ Q, Q ∈ line[ℝ, A, M] ∧ Q ∈ line[ℝ, D, N] ∧ Q ∈ line[ℝ, X, Y]`,
    hint: {
      zh: '把直径所对的直角改写成内积为零，消去交点坐标。',
      en: 'Turn the right angles subtended by diameters into zero inner products and eliminate coordinates.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Zheng Yuan
  {
    id: 'P900073',
    source: 'IMO 1995 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '乘积约束下的三次倒数和', en: 'A reciprocal cubic sum under a product constraint' },
    description: {
      zh: '设 a、b、c 为正实数。已知 a·b·c = 1。证明 3/2 ≤ 1/(a³·(b + c)) + 1/(b³·(c + a)) + 1/(c³·(a + b))。',
      en: 'Let a, b and c be positive real numbers. Assume a·b·c = 1. Prove that 3/2 ≤ 1/(a³·(b + c)) + 1/(b³·(c + a)) + 1/(c³·(a + b)).',
    },
    prelude: 'open Finset',
    statement: `∀ (a b c : ℝ) (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (habc : a * b * c = 1),
  3 / 2 ≤ 1 / (a^3 * (b + c)) + 1 / (b^3 * (c + a)) + 1 / (c^3 * (a + b))`,
    hint: {
      zh: '利用 abc=1 改写分子，再尝试合并三个分式的分母。',
      en: 'Use abc=1 to rewrite the numerators and look for a common bound on the three fractions.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900074',
    source: 'IMO 1995 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '可分解为顶点权和的三角形面积', en: 'Triangle areas expressed by vertex weights' },
    description: {
      zh: '设 n 为自然数。已知 3 < n。证明 n ∈ solution ↔ ∃ (A : Fin n → Pt) (r : Fin n → ℝ), ∀ i j k : Fin n, i < j → j < k → ∃ h : AffineIndependent ℝ ![A i, A j, A k], (⟨_, h⟩ : Affine.Triangle ℝ Pt).volume = r i + r j + r k。',
      en: 'Let n be a natural number. Assume 3 < n. Prove that n ∈ solution ↔ ∃ (A : Fin n → Pt) (r : Fin n → ℝ), ∀ i j k : Fin n, i < j → j < k → ∃ h : AffineIndependent ℝ ![A i, A j, A k], (⟨_, h⟩ : Affine.Triangle ℝ Pt).volume = r i + r j + r k.',
    },
    prelude: `open scoped EuclideanGeometry
abbrev Pt := EuclideanSpace ℝ (Fin 2)
def solution : Set ℕ := {4}`,
    statement: `∀ (n : ℕ) (hn : 3 < n),
  n ∈ solution ↔ ∃ (A : Fin n → Pt) (r : Fin n → ℝ), ∀ i j k : Fin n, i < j → j < k → ∃ h : AffineIndependent ℝ ![A i, A j, A k], (⟨_, h⟩ : Affine.Triangle ℝ Pt).volume = r i + r j + r k`,
    hint: {
      zh: '用行列式表示有向面积，对四元组比较两种剖分。',
      en: 'Write oriented areas as determinants and compare two subdivisions of a quadruple.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Markus Rydh
  {
    id: 'P900075',
    source: 'IMO 1996 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '两个线性式同时为平方数', en: 'Two linear forms constrained to be squares' },
    description: {
      zh: '证明 solution ∈ S ∧ ∀ x ∈ S, solution ≤ x。',
      en: 'Prove that solution ∈ S ∧ ∀ x ∈ S, solution ≤ x.',
    },
    prelude: `def solution : ℤ := 231361
def S := { l | ∃ a b m n : ℤ,
    0 < a ∧ 0 < b ∧ 0 < m ∧ 0 < n ∧
    15*a + 16*b = m^2 ∧
    16*a - 15*b = n^2 ∧
    l = min (m^2) (n^2) }`,
    statement: 'solution ∈ S ∧ ∀ x ∈ S, solution ≤ x',
    hint: {
      zh: '解线性方程组表示 a 和 b，利用分母限制两个平方根。',
      en: 'Solve for a and b and use the common denominator to constrain the two square roots.',
    },
  },
  // Copyright (c) 2025 The Compfiles Authors. All rights reserved. Authors: Markus Rydh
  {
    id: 'P900076',
    source: 'IMO 1996 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两种步长的闭路必有重复位置', en: 'A repeated position in a two-step walk' },
    description: {
      zh: '设 p, q, n ∈ ℕ，x : ℕ → ℤ。已知 0 < p，0 < q，0 < n，p + q < n，x 0 = 0，x n = 0，∀ i < n, x (i + 1) − x i = p ∨ x (i + 1) − x i = -q。证明 ∃ i j : ℕ, 0 ≤ i ∧ i < j ∧ j ≤ n ∧ (i, j) ≠ (0, n) ∧ x i = x j。',
      en: 'Given p, q, n ∈ ℕ and x : ℕ → ℤ, assume 0 < p and 0 < q and 0 < n and p + q < n and x 0 = 0 and x n = 0 and ∀ i < n, x (i + 1) − x i = p ∨ x (i + 1) − x i = -q. Prove ∃ i j : ℕ, 0 ≤ i ∧ i < j ∧ j ≤ n ∧ (i, j) ≠ (0, n) ∧ x i = x j.',
    },
    statement: `∀ {p q n : ℕ} (x : ℕ → ℤ) (h₁ : 0 < p) (h₂ : 0 < q) (h₃ : 0 < n) (h₄ : p + q < n) (h₅ : x 0 = 0) (h₆ : x n = 0) (h₇ : ∀ i < n, x (i + 1) - x i = p ∨ x (i + 1) - x i = -q),
  ∃ i j : ℕ, 0 ≤ i ∧ i < j ∧ j ≤ n ∧ (i, j) ≠ (0, n) ∧ x i = x j`,
    hint: {
      zh: '考察固定长度的滑动区间，比较相邻区间的步长和。',
      en: 'Use a sliding window of fixed length and compare sums in consecutive windows.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Roozbeh Yousefzadeh, Ilmārs Cīrulis
  {
    id: 'P900077',
    source: 'IMO 1997 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '两个整数幂相等的指数分类', en: 'Classifying equal powers with a squared exponent' },
    description: {
      zh: '设 a、b 为正自然数。证明 a^(b²) = b^a ↔ (a, b) ∈ solution_set。',
      en: 'Let a and b be positive natural numbers. Prove that a^(b²) = b^a ↔ (a, b) ∈ solution_set.',
    },
    prelude: 'def solution_set : Set (ℕ × ℕ) := {(1, 1), (16, 2), (27, 3)}',
    statement: `∀ (a b : ℕ) (ha : 0 < a) (hb : 0 < b),
  a ^ (b ^ 2) = b ^ a ↔ (a, b) ∈ solution_set`,
    hint: {
      zh: '先处理底数为一的情形，再比较两边对应的素因子指数。',
      en: 'Handle base one separately and compare prime exponents on both sides.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Claude (Fable 5, via Claude Code)
  {
    id: 'P900078',
    source: 'IMO 1999 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '非负数四次齐次和的最优常数', en: 'A sharp bound for a quartic pair sum' },
    description: {
      zh: '设 n 为自然数。已知 2 ≤ n。证明 IsLeast {c : ℝ | ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → ∑ i, ∑ j ∈ Finset.Ioi i, x i·x j·((x i)² + (x j)²) ≤ c·(∑ i, x i)⁴} C ∧ ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → (∑ i, ∑ j ∈ Finset.Ioi i, x i·x j·((x i)² + (x j)²) = C·(∑ i, x i)⁴ ↔ x ∈ equality_set n)。',
      en: 'Let n be a natural number. Assume 2 ≤ n. Prove that IsLeast {c : ℝ | ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → ∑ i, ∑ j ∈ Finset.Ioi i, x i·x j·((x i)² + (x j)²) ≤ c·(∑ i, x i)⁴} C ∧ ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → (∑ i, ∑ j ∈ Finset.Ioi i, x i·x j·((x i)² + (x j)²) = C·(∑ i, x i)⁴ ↔ x ∈ equality_set n).',
    },
    prelude: `noncomputable def C : ℝ := 1 / 8
def equality_set (n : ℕ) : Set (Fin n → ℝ) :=
  {x | ∃ i j, i ≠ j ∧ x i = x j ∧ ∀ k, k ≠ i → k ≠ j → x k = 0}`,
    statement: `∀ (n : ℕ) (hn : 2 ≤ n),
  IsLeast {c : ℝ | ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → ∑ i, ∑ j ∈ Finset.Ioi i, x i * x j * ((x i) ^ 2 + (x j) ^ 2) ≤ c * (∑ i, x i) ^ 4} C ∧ ∀ x : Fin n → ℝ, (∀ i, 0 ≤ x i) → (∑ i, ∑ j ∈ Finset.Ioi i, x i * x j * ((x i) ^ 2 + (x j) ^ 2) = C * (∑ i, x i) ^ 4 ↔ x ∈ equality_set n)`,
    hint: {
      zh: '先让两个分量相等、其余为零，找出常数的必要下界。',
      en: 'Test two equal nonzero coordinates and zeros elsewhere to force a lower bound on the constant.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900079',
    source: 'IMO 1999 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '内切圆与公共弦所定的切线', en: 'Tangency from nested circles and a chord' },
    description: {
      zh: '设 Γ Γ₁ Γ₂ : EuclideanGeometry.Sphere Pt，M N P Q A B C D : Pt，hΓ₁ : Γ₁.IsIntTangentAt Γ M，hΓ₂ : Γ₂.IsIntTangentAt Γ N。已知 M ≠ N，Γ₂.center ∈ Γ₁，P ≠ Q，P ∈ Γ₁，P ∈ Γ₂，Q ∈ Γ₁，Q ∈ Γ₂，A ≠ B，A ∈ Γ，B ∈ Γ，A ∈ line[ℝ, P, Q]，B ∈ line[ℝ, P, Q]，C ∈ Γ₁，C ∈ line[ℝ, M, A]，C ≠ M，D ∈ Γ₁，D ∈ line[ℝ, M, B]，D ≠ M。证明 Γ₂.IsTangent line[ℝ, C, D]。',
      en: 'Given Γ Γ₁ Γ₂ : EuclideanGeometry.Sphere Pt and M N P Q A B C D : Pt and hΓ₁ : Γ₁.IsIntTangentAt Γ M and hΓ₂ : Γ₂.IsIntTangentAt Γ N, assume M ≠ N and Γ₂.center ∈ Γ₁ and P ≠ Q and P ∈ Γ₁ and P ∈ Γ₂ and Q ∈ Γ₁ and Q ∈ Γ₂ and A ≠ B and A ∈ Γ and B ∈ Γ and A ∈ line[ℝ, P, Q] and B ∈ line[ℝ, P, Q] and C ∈ Γ₁ and C ∈ line[ℝ, M, A] and C ≠ M and D ∈ Γ₁ and D ∈ line[ℝ, M, B] and D ≠ M. Prove that Γ₂.IsTangent line[ℝ, C, D].',
    },
    prelude: 'abbrev Pt := EuclideanSpace ℝ (Fin 2)',
    statement: `∀ (Γ Γ₁ Γ₂ : EuclideanGeometry.Sphere Pt) (M N P Q A B C D : Pt) (hΓ₁ : Γ₁.IsIntTangentAt Γ M) (hΓ₂ : Γ₂.IsIntTangentAt Γ N) (_hMN : M ≠ N) (hO₂ : Γ₂.center ∈ Γ₁) (_hPQ : P ≠ Q) (hP₁ : P ∈ Γ₁) (hP₂ : P ∈ Γ₂) (hQ₁ : Q ∈ Γ₁) (hQ₂ : Q ∈ Γ₂) (hAB : A ≠ B) (hA : A ∈ Γ) (hB : B ∈ Γ) (hAl : A ∈ line[ℝ, P, Q]) (hBl : B ∈ line[ℝ, P, Q]) (hC : C ∈ Γ₁) (hCl : C ∈ line[ℝ, M, A]) (hCM : C ≠ M) (hD : D ∈ Γ₁) (hDl : D ∈ line[ℝ, M, B]) (hDM : D ≠ M),
  Γ₂.IsTangent line[ℝ, C, D]`,
    hint: {
      zh: '沿两圆心连线分解向量，用切点处的垂直关系转成内积等式。',
      en: 'Resolve vectors along the line of centers and translate perpendicularity at contact into inner products.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900080',
    source: 'IMO 2000 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '三个循环仿射因子的乘积', en: 'A product of three cyclic factors' },
    description: {
      zh: '设 a、b、c 为正实数。已知 a·b·c = 1。证明 (a − 1 + 1/b)·(b − 1 + 1/c)·(c − 1 + 1/a) ≤ 1。',
      en: 'Let a, b and c be positive real numbers. Assume a·b·c = 1. Prove that (a − 1 + 1/b)·(b − 1 + 1/c)·(c − 1 + 1/a) ≤ 1.',
    },
    statement: `∀ (a b c : ℝ) (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (habc : a * b * c = 1),
  (a - 1 + 1 / b) * (b - 1 + 1 / c) * (c - 1 + 1 / a) ≤ 1`,
    hint: {
      zh: '先检查因子有负号时的情况，再用乘积约束消元。',
      en: 'Check the possible negative factors first, then eliminate a variable using the product constraint.',
    },
  },
  // Copyright (c) 2025 The Compfiles Authors. All rights reserved. Authors: Elan Roth
  {
    id: 'P900081',
    source: 'IMO 2000 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '有指定个素因子的指数整除构造', en: 'Prescribing the prime count in exponential divisibility' },
    description: {
      zh: '证明 (∃ n, 0 < n ∧ n.primeFactors.card = 2000 ∧ n ∣ 2^n + 1) ↔ solution。',
      en: 'Prove that (∃ n, 0 < n ∧ n.primeFactors.card = 2000 ∧ n ∣ 2^n + 1) ↔ solution.',
    },
    prelude: 'def solution : Bool := true',
    statement: '(∃ n, 0 < n ∧ n.primeFactors.card = 2000 ∧ n ∣ 2 ^ n + 1) ↔ solution',
    hint: {
      zh: '尝试从已有解出发添加一个新素因子，检查原有整除关系。',
      en: 'Extend a known solution by a new prime and check which divisibilities are preserved.',
    },
  },
  // Copyright (c) 2024 the Compfiles Contributers. All rights reserved. Authors: Jeremy Tan, David Renshaw
  {
    id: 'P900082',
    source: 'IMO 2001 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '两组选手都容易的竞赛题', en: 'A problem easy for both groups' },
    description: {
      zh: '设 Girl Boy : Type，[Fintype Girl]，[Fintype Boy]，[DecidableEq Girl]，[DecidableEq Boy]，G : Girl → Finset ℕ，B : Boy → Finset ℕ。已知 21 = Fintype.card Girl，21 = Fintype.card Boy，∀ i, #(G i) ≤ 6，∀ j, #(B j) ≤ 6，∀ i j, ¬Disjoint (G i) (B j)。证明 ∃ p, Easy G p ∧ Easy B p。',
      en: 'Given Girl Boy : Type and [Fintype Girl] and [Fintype Boy] and [DecidableEq Girl] and [DecidableEq Boy] and G : Girl → Finset ℕ and B : Boy → Finset ℕ, assume 21 = Fintype.card Girl and 21 = Fintype.card Boy and ∀ i, #(G i) ≤ 6 and ∀ j, #(B j) ≤ 6 and ∀ i j, ¬Disjoint (G i) (B j). Prove ∃ p, Easy G p ∧ Easy B p.',
    },
    prelude: `open Finset
def Easy {α : Type} [Fintype α] (F : α → Finset ℕ) (p : ℕ) : Prop := 3 ≤ #{i | p ∈ F i}`,
    statement: `∀ {Girl Boy : Type} [Fintype Girl] [Fintype Boy] [DecidableEq Girl] [DecidableEq Boy] {G : Girl → Finset ℕ} {B : Boy → Finset ℕ} (hcard_girl : 21 = Fintype.card Girl) (hcard_boy : 21 = Fintype.card Boy) (G_le_6 : ∀ i, #(G i) ≤ 6) (B_le_6 : ∀ j, #(B j) ≤ 6) (G_inter_B : ∀ i j, ¬Disjoint (G i) (B j)),
  ∃ p, Easy G p ∧ Easy B p`,
    hint: {
      zh: '对每道题统计同时解出的异组选手对数，再交换计数顺序。',
      en: 'For each problem count cross-group pairs solving it and reverse the count.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900083',
    source: 'IMO 2002 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '无穷多个代入值上的多项式整除', en: 'Polynomial divisibility at infinitely many inputs' },
    description: {
      zh: '设 m、n 为自然数。已知 3 ≤ m，3 ≤ n。证明 ⟨m, n⟩ ∈ solution ↔ {a : ℤ | 0 < a ∧ a^n + a² − 1 ∣ a^m + a − 1}.Infinite。',
      en: 'Let m and n be natural numbers. Assume 3 ≤ m and 3 ≤ n. Prove that ⟨m, n⟩ ∈ solution ↔ {a : ℤ | 0 < a ∧ a^n + a² − 1 ∣ a^m + a − 1}.Infinite.',
    },
    prelude: 'def solution : Set (ℕ × ℕ) := {⟨5, 3⟩}',
    statement: `∀ {m n : ℕ} (hm : 3 ≤ m) (hn : 3 ≤ n),
  ⟨m, n⟩ ∈ solution ↔ {a : ℤ | 0 < a ∧ a ^ n + a ^ 2 - 1 ∣ a ^ m + a - 1}.Infinite`,
    hint: {
      zh: '对首一多项式作带余除法，比较余式和除式在大整数处的增长。',
      en: 'Divide by the monic polynomial and compare the growth of the remainder and divisor at large integers.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw, Benpigchu
  {
    id: 'P900084',
    source: 'IMO 2003 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '二次分子与三次分母的正整数商', en: 'A positive integer quotient with a cubic denominator' },
    description: {
      zh: '设 a、b 为整数。证明 (a,b) ∈ solution_set ↔ 0 < a ∧ 0 < b ∧ ∃ c, 0 < c ∧ c·(2·a·b² − b³ + 1) = a²。',
      en: 'Let a and b be integers. Prove that (a,b) ∈ solution_set ↔ 0 < a ∧ 0 < b ∧ ∃ c, 0 < c ∧ c·(2·a·b² − b³ + 1) = a².',
    },
    prelude: `def solution_set : Set (ℤ × ℤ) := {(a, b) | ∃ n : ℤ, 0 < n ∧ a = 2 * n ∧ b = 1}
  ∪ {(a, b) | ∃ n : ℤ, 0 < n ∧ a = n ∧ b = 2 * n}
  ∪ {(a, b) | ∃ n : ℤ, 0 < n ∧ a = 8 * n ^ 4 - n ∧ b = 2 * n}`,
    statement: `∀ (a b : ℤ),
  (a,b) ∈ solution_set ↔ 0 < a ∧ 0 < b ∧ ∃ c, 0 < c ∧ c * (2 * a * b^2 - b^3 + 1) = a^2`,
    hint: {
      zh: '固定 b 与商，把等式看成关于 a 的一元二次方程。',
      en: 'Fix b and the quotient and view the equation as quadratic in a.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: David Renshaw, Zhiyi Luo
  {
    id: 'P900085',
    source: 'IMO 2003 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '避开一族幂差的素数', en: 'A prime avoiding a family of power differences' },
    description: {
      zh: '设 p 为自然数。已知 p.Prime。证明 ∃ q : ℕ, q.Prime ∧ ∀ n, ¬((q : ℤ) ∣ (n : ℤ)^p − (p : ℤ))。',
      en: 'Let p be a natural number. Assume p.Prime. Prove ∃ q : ℕ, q.Prime ∧ ∀ n, ¬((q : ℤ) ∣ (n : ℤ)^p − (p : ℤ)).',
    },
    statement: `∀ (p : ℕ) (hp : p.Prime),
  ∃ q : ℕ, q.Prime ∧ ∀ n, ¬((q : ℤ) ∣ (n : ℤ)^p - (p : ℤ))`,
    hint: {
      zh: '寻找一个素因子，使假定存在的同余解导出矛盾。',
      en: 'Look for a prime divisor at which a hypothetical congruence forces incompatible powers.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900086',
    source: 'IMO 2004 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '从倒数和上界推出三角不等式', en: 'Triangle inequalities from a reciprocal bound' },
    description: {
      zh: '设 n ∈ ℕ，t : Fin n → ℝ，i j k : Fin n。已知 3 ≤ n，∀ i, 0 < t i，(∑ i, t i)·(∑ i, 1/t i) < n² + 1，i < j，j < k。证明 ∃ T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2)), dist (T.points 0) (T.points 1) = t i ∧ dist (T.points 1) (T.points 2) = t j ∧ dist (T.points 2) (T.points 0) = t k。',
      en: 'Given n ∈ ℕ and t : Fin n → ℝ and i j k : Fin n, assume 3 ≤ n and ∀ i, 0 < t i and (∑ i, t i)·(∑ i, 1/t i) < n² + 1 and i < j and j < k. Prove ∃ T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2)), dist (T.points 0) (T.points 1) = t i ∧ dist (T.points 1) (T.points 2) = t j ∧ dist (T.points 2) (T.points 0) = t k.',
    },
    statement: `∀ (n : ℕ) (hn : 3 ≤ n) (t : Fin n → ℝ) (ht : ∀ i, 0 < t i) (hsum : (∑ i, t i) * (∑ i, 1 / t i) < n ^ 2 + 1) (i j k : Fin n) (hij : i < j) (hjk : j < k),
  ∃ T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2)), dist (T.points 0) (T.points 1) = t i ∧ dist (T.points 1) (T.points 2) = t j ∧ dist (T.points 2) (T.points 0) = t k`,
    hint: {
      zh: '分离选定的三项，对余项和它们的倒数应用柯西不等式。',
      en: 'Isolate the three chosen terms and apply Cauchy–Schwarz to the remaining terms and reciprocals.',
    },
  },
  // Copyright (c) 2021 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900087',
    source: 'IMO 2004 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '十进制奇偶交替的倍数', en: 'Multiples with alternating digit parity' },
    description: {
      zh: '设 n 为自然数。证明 n ∈ SolutionSet ↔ 0 < n ∧ ∃ k, Alternating (n·k)。',
      en: 'Let n be a natural number. Prove that n ∈ SolutionSet ↔ 0 < n ∧ ∃ k, Alternating (n·k).',
    },
    prelude: `def SolutionSet : Set ℕ := {n | 0 < n ∧ ¬ 20 ∣ n}
abbrev Alternating (n : Nat) : Prop :=
  0 < n ∧ (Nat.digits 10 n).IsChain (fun k l ↦ ¬ k ≡ l [MOD 2])`,
    statement: `∀ (n : ℕ),
  n ∈ SolutionSet ↔ 0 < n ∧ ∃ k, Alternating (n * k)`,
    hint: {
      zh: '先分析末两位的限制，再研究添加数位后剩余类如何改变。',
      en: 'Analyze the final two digits and track how appending digits changes the residue.',
    },
  },
  // Copyright (c) 2026 Constantin Seebach. All rights reserved. Authors: Constantin Seebach
  {
    id: 'P900088',
    source: 'IMO 2005 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '无穷整数序列遍历每个整数一次', en: 'An infinite sequence visiting each integer once' },
    description: {
      zh: '设 a : ℕ → ℤ，rem : ∀ n > 0, ((Finset.range n).image (fun i => a i % n)).card = n，z ∈ ℤ。已知 Set.Infinite {i | 0 < a i}，Set.Infinite {i | a i < 0}。证明 ∃! i, a i = z。',
      en: 'Given a : ℕ → ℤ and rem : ∀ n > 0, ((Finset.range n).image (fun i => a i % n)).card = n and z ∈ ℤ, assume Set.Infinite {i | 0 < a i} and Set.Infinite {i | a i < 0}. Prove ∃! i, a i = z.',
    },
    statement: `∀ (a : ℕ → ℤ) (pos_inf : Set.Infinite {i | 0 < a i}) (neg_inf : Set.Infinite {i | a i < 0}) (rem : ∀ n > 0, ((Finset.range n).image (fun i => a i % n)).card = n),
  ∀ z : ℤ, ∃! i, a i = z`,
    hint: {
      zh: '先证明单射，再研究已出现的两个数之间还有哪些整数未出现。',
      en: 'Prove injectivity first and examine gaps between two values already attained.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Gian Sanjaya
  {
    id: 'P900089',
    source: 'IMO 2007 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '二元整除条件的无穷递降', en: 'Infinite descent for a divisibility condition' },
    description: {
      zh: '设 a、b 为正整数。已知 4·a·b − 1 ∣ (4·a² − 1)²。证明 a = b。',
      en: 'Let a and b be positive integers. Assume 4·a·b − 1 ∣ (4·a² − 1)². Prove that a = b.',
    },
    statement: `∀ (a b : ℤ) (ha : 0 < a) (hb : 0 < b) (hab : 4 * a * b - 1 ∣ (4 * a^2 - 1)^2),
  a = b`,
    hint: {
      zh: '假设 a 与 b 不等，从整除商构造更小的正整数解。',
      en: 'Assume a and b differ and use the quotient to construct a smaller positive solution.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: hillosanation
  {
    id: 'P900090',
    source: 'IMO 2009 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '自索引子列决定等差性', en: 'Arithmetic progressions indexed by their own terms' },
    description: {
      zh: '设 s : ℕ → ℕ。已知 StrictMono s，IsArithProg (fun n ↦ s (s n))，IsArithProg (fun n ↦ s (s n + 1))。证明 IsArithProg s。',
      en: 'Given s : ℕ → ℕ, assume StrictMono s and IsArithProg (fun n ↦ s (s n)) and IsArithProg (fun n ↦ s (s n + 1)). Prove that IsArithProg s.',
    },
    prelude: 'def IsArithProg (f : ℕ → ℕ) : Prop := ∃ d : ℕ, ∀ n, f (n + 1) = f n + d',
    statement: `∀ (s : ℕ → ℕ) (hs : StrictMono s) (h1 : IsArithProg (fun n ↦ s (s n))) (h2 : IsArithProg (fun n ↦ s (s n + 1))),
  IsArithProg s`,
    hint: {
      zh: '比较两条子列的公差与原数列相邻项的差。',
      en: 'Compare the two common differences with consecutive gaps of the original sequence.',
    },
  },
  // Copyright (c) 2026 David Renshaw. All rights reserved. Authors:
  {
    id: 'P900091',
    source: 'IMO 2011 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '四元集合中整除总和的数对', en: 'Pairs dividing the sum of a four-element set' },
    description: {
      zh: '设 A : Finset ℕ。已知 A.card = 4，∀ a ∈ A, 0 < a。证明 A ∈ SolutionSet ↔ ∀ B : Finset ℕ, B.card = 4 → (∀ b ∈ B, 0 < b) → pairCount B ≤ pairCount A。',
      en: 'Given A : Finset ℕ, assume A.card = 4 and ∀ a ∈ A, 0 < a. Prove that A ∈ SolutionSet ↔ ∀ B : Finset ℕ, B.card = 4 → (∀ b ∈ B, 0 < b) → pairCount B ≤ pairCount A.',
    },
    prelude: `def pairCount (A : Finset ℕ) : ℕ :=
  ((A.powersetCard 2).filter fun p ↦ (∑ x ∈ p, x) ∣ ∑ x ∈ A, x).card
def SolutionSet : Set (Finset ℕ) :=
  { A | ∃ c : ℕ, 0 < c ∧
        (A = {c, 5 * c, 7 * c, 11 * c} ∨ A = {c, 11 * c, 19 * c, 29 * c}) }`,
    statement: `∀ (A : Finset ℕ) (hA : A.card = 4) (hApos : ∀ a ∈ A, 0 < a),
  A ∈ SolutionSet ↔ ∀ B : Finset ℕ, B.card = 4 → (∀ b ∈ B, 0 < b) → pairCount B ≤ pairCount A`,
    hint: {
      zh: '把六个数对分成三组互补对，考察两个互补和同时整除总和的条件。',
      en: 'Group the six pairs by complements and ask when both complementary sums divide the total.',
    },
  },
  // Copyright (c) 2021 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900092',
    source: 'IMO 2013 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '二的幂与单位分数乘积', en: 'Factoring a fraction into unit-fraction increments' },
    description: {
      zh: '设 n ∈ ℕ+，k ∈ ℕ。证明 ∃ m : ℕ → ℕ+, (1 : ℚ) + (2^k − 1)/n = ∏ i ∈ Finset.range k, (1 + 1/(m i : ℚ))。',
      en: 'Given n ∈ ℕ+ and k ∈ ℕ, prove ∃ m : ℕ → ℕ+, (1 : ℚ) + (2^k − 1)/n = ∏ i ∈ Finset.range k, (1 + 1/(m i : ℚ)).',
    },
    statement: `∀ (n : ℕ+) (k : ℕ),
  ∃ m : ℕ → ℕ+, (1 : ℚ) + (2 ^ k - 1) / n = ∏ i ∈ Finset.range k, (1 + 1 / (m i : ℚ))`,
    hint: {
      zh: '先按 n 的奇偶性选取一个因子，尝试把 k 降低一。',
      en: 'Choose one factor according to the parity of n and try to reduce k by one.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900093',
    source: 'IMO 2013 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '垂心与两个圆上点共线', en: 'Collinearity through the orthocenter' },
    description: {
      zh: '设 A B C W X Y : Pt，ω₁ ω₂ : Sphere Pt。已知 hABC : AffineIndependent ℝ ![A, B, C]，(⟨_, hABC⟩ : Affine.Triangle ℝ Pt).AcuteAngled，Sbtw ℝ B W C，B ∈ ω₁，(⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 2 ∈ ω₁，ω₁.IsDiameter W X，C ∈ ω₂，(⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 1 ∈ ω₂，ω₂.IsDiameter W Y。证明 Collinear ℝ {X, Y, Affine.Triangle.orthocenter (⟨_, hABC⟩ : Affine.Triangle ℝ Pt)}。',
      en: 'Given A B C W X Y : Pt and ω₁ ω₂ : Sphere Pt, assume hABC : AffineIndependent ℝ ![A, B, C] and (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).AcuteAngled and Sbtw ℝ B W C and B ∈ ω₁ and (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 2 ∈ ω₁ and ω₁.IsDiameter W X and C ∈ ω₂ and (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 1 ∈ ω₂ and ω₂.IsDiameter W Y. Prove that Collinear ℝ {X, Y, Affine.Triangle.orthocenter (⟨_, hABC⟩ : Affine.Triangle ℝ Pt)}.',
    },
    prelude: `open EuclideanGeometry
abbrev Pt := EuclideanSpace ℝ (Fin 2)`,
    statement: `∀ (A B C W X Y : Pt) (hABC : AffineIndependent ℝ ![A, B, C]) (hacute : (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).AcuteAngled) (hW : Sbtw ℝ B W C) (ω₁ ω₂ : Sphere Pt) (hB : B ∈ ω₁) (hN : (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 2 ∈ ω₁) (hX : ω₁.IsDiameter W X) (hC : C ∈ ω₂) (hM : (⟨_, hABC⟩ : Affine.Triangle ℝ Pt).altitudeFoot 1 ∈ ω₂) (hY : ω₂.IsDiameter W Y),
  Collinear ℝ {X, Y, Affine.Triangle.orthocenter (⟨_, hABC⟩ : Affine.Triangle ℝ Pt)}`,
    hint: {
      zh: '把高线垂直和圆周条件写成内积等式，共用一个坐标原点。',
      en: 'Use a common origin to express the altitude and circle constraints as inner-product identities.',
    },
  },
  // Copyright (c) 2021 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900094',
    source: 'IMO 2013 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '正有理数上的超可加函数', en: 'A superadditive map on positive rationals' },
    description: {
      zh: '设 f : ℚ → ℝ。已知 ∀ x y, 0 < x → 0 < y → f (x·y) ≤ f x·f y，∀ x y, 0 < x → 0 < y → f x + f y ≤ f (x + y)，∃ a, 1 < a ∧ f a = a。证明 ∀ x, 0 < x → f x = x。',
      en: 'Given f : ℚ → ℝ, assume ∀ x y, 0 < x → 0 < y → f (x·y) ≤ f x·f y and ∀ x y, 0 < x → 0 < y → f x + f y ≤ f (x + y) and ∃ a, 1 < a ∧ f a = a. Prove ∀ x, 0 < x → f x = x.',
    },
    statement: `∀ (f : ℚ → ℝ) (H1 : ∀ x y, 0 < x → 0 < y → f (x * y) ≤ f x * f y) (H2 : ∀ x y, 0 < x → 0 < y → f x + f y ≤ f (x + y)) (H_fixed_point : ∃ a, 1 < a ∧ f a = a),
  ∀ x, 0 < x → f x = x`,
    hint: {
      zh: '对整数倍和幂分别迭代两个不等式，再用已知的不动点夹逼。',
      en: 'Iterate the inequalities on integer multiples and powers, then squeeze using the known fixed point.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900095',
    source: 'IMO 2014 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '递增数列中唯一的分界下标', en: 'A unique crossing index in an increasing sequence' },
    description: {
      zh: '设 a : ℕ → ℤ。已知 ∀ i, 0 < a i，∀ i, a i < a (i + 1)。证明 ∃! n : ℕ, 0 < n ∧ n·a n < (∑ i ∈ Finset.range (n + 1), a i) ∧ (∑ i ∈ Finset.range (n + 1), a i) ≤ n·a (n + 1)。',
      en: 'Given a : ℕ → ℤ, assume ∀ i, 0 < a i and ∀ i, a i < a (i + 1). Prove ∃! n : ℕ, 0 < n ∧ n·a n < (∑ i ∈ Finset.range (n + 1), a i) ∧ (∑ i ∈ Finset.range (n + 1), a i) ≤ n·a (n + 1).',
    },
    statement: `∀ (a : ℕ → ℤ) (apos : ∀ i, 0 < a i) (ha : ∀ i, a i < a (i + 1)),
  ∃! n : ℕ, 0 < n ∧ n * a n < (∑ i ∈ Finset.range (n + 1), a i) ∧ (∑ i ∈ Finset.range (n + 1), a i) ≤ n * a (n + 1)`,
    hint: {
      zh: '比较相邻两个下标处部分和减去 n 倍末项的差。',
      en: 'Compute successive changes of the partial sum minus n times its final term.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Benpigchu
  {
    id: 'P900096',
    source: 'IMO 2016 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '连续二次多项式值的公因子覆盖', en: 'Common factors among consecutive quadratic values' },
    description: {
      zh: '证明 IsLeast {b : ℕ+ | ∃ a : ℕ, Fragrant {p | ∃ i : ℕ+, i ≤ b ∧ p = P (a + i)}} Solution。',
      en: 'Prove that IsLeast {b : ℕ+ | ∃ a : ℕ, Fragrant {p | ∃ i : ℕ+, i ≤ b ∧ p = P (a + i)}} Solution.',
    },
    prelude: `abbrev Fragrant (s : Set ℕ+) : Prop :=
  2 ≤ s.ncard ∧ ∀ m ∈ s, ∃ n ∈ s, n ≠ m ∧ ¬Nat.Coprime m n
abbrev P (n : ℕ) : ℕ := n^2 + n + 1
def Solution : ℕ+ := 6`,
    statement: 'IsLeast {b : ℕ+ | ∃ a : ℕ, Fragrant {p | ∃ i : ℕ+, i ≤ b ∧ p = P (a + i)}} Solution',
    hint: {
      zh: '若两个值有公因子，它也整除两值之差，先按下标距离分类。',
      en: 'A common factor divides the difference of the two values. Sort pairs by index distance.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors:
  {
    id: 'P900097',
    source: 'IMO 2017 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '弦与切线的判定', en: 'Recognizing a tangent from chord data' },
    description: {
      zh: '设 R S T J A K : Pt，Ω Γ : EuclideanGeometry.Sphere Pt。已知 R ∈ Ω，S ∈ Ω，R ≠ S，¬ Ω.IsDiameter R S，S = midpoint ℝ R T，J ∈ Ω，line[ℝ, R, S].SOppSide J Ω.center，J ∈ Γ，S ∈ Γ，T ∈ Γ，A ∈ Γ，A ∈ Ω.orthRadius R，∃ B ∈ Γ, B ∈ Ω.orthRadius R ∧ dist A R < dist B R，K ∈ Ω，K ∈ line[ℝ, A, J]，K ≠ J。证明 Γ.IsTangent line[ℝ, K, T]。',
      en: 'Given R S T J A K : Pt and Ω Γ : EuclideanGeometry.Sphere Pt, assume R ∈ Ω and S ∈ Ω and R ≠ S and ¬ Ω.IsDiameter R S and S = midpoint ℝ R T and J ∈ Ω and line[ℝ, R, S].SOppSide J Ω.center and J ∈ Γ and S ∈ Γ and T ∈ Γ and A ∈ Γ and A ∈ Ω.orthRadius R and ∃ B ∈ Γ, B ∈ Ω.orthRadius R ∧ dist A R < dist B R and K ∈ Ω and K ∈ line[ℝ, A, J] and K ≠ J. Prove that Γ.IsTangent line[ℝ, K, T].',
    },
    prelude: 'abbrev Pt := EuclideanSpace ℝ (Fin 2)',
    statement: `∀ (R S T J A K : Pt) (Ω Γ : EuclideanGeometry.Sphere Pt) (hR : R ∈ Ω) (hS : S ∈ Ω) (hRS : R ≠ S) (_hdiam : ¬ Ω.IsDiameter R S) (hT : S = midpoint ℝ R T) (hJ : J ∈ Ω) (hJarc : line[ℝ, R, S].SOppSide J Ω.center) (hJΓ : J ∈ Γ) (hSΓ : S ∈ Γ) (hTΓ : T ∈ Γ) (hA : A ∈ Γ) (hAℓ : A ∈ Ω.orthRadius R) (_hA : ∃ B ∈ Γ, B ∈ Ω.orthRadius R ∧ dist A R < dist B R) (hK : K ∈ Ω) (hKAJ : K ∈ line[ℝ, A, J]) (hKJ : K ≠ J),
  Γ.IsTangent line[ℝ, K, T]`,
    hint: {
      zh: '在切点候选处验证半径与直线的方向向量垂直。',
      en: 'At the proposed contact point test the radius against a direction vector for the line.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Clayton Knittel
  {
    id: 'P900098',
    source: 'IMO 2018 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '循环二次递推的可能周期', en: 'Possible periods of a cyclic quadratic recurrence' },
    description: {
      zh: '设 n 为自然数。证明 n ∈ solution_set ↔ 3 ≤ n ∧ ∃ a : ZMod n → ℝ, P a。',
      en: 'Let n be a natural number. Prove that n ∈ solution_set ↔ 3 ≤ n ∧ ∃ a : ZMod n → ℝ, P a.',
    },
    prelude: `abbrev P {n : ℕ} (a : ZMod n → ℝ) :=
  ∀ (i : ZMod n), a i * a (i + 1) + 1 = a (i + 2)
def solution_set : Set ℕ := { n | 3 ≤ n ∧ 3 ∣ n }`,
    statement: `∀ (n : ℕ),
  n ∈ solution_set ↔ 3 ≤ n ∧ ∃ a : ZMod n → ℝ, P a`,
    hint: {
      zh: '比较相隔三项的值，检查相等关系如何沿循环传播。',
      en: 'Compare entries three steps apart and trace how equalities propagate around the cycle.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers, Kimi K3
  {
    id: 'P900099',
    source: 'IMO 2021 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '交换过程中的跨位时刻', en: 'A crossing in a sequence of swaps' },
    description: {
      zh: '设 p : Position。证明 ∃ k, (((p.nth k).swapped k).1 < k ∧ k < ((p.nth k).swapped k).2) ∨ (((p.nth k).swapped k).2 < k ∧ k < ((p.nth k).swapped k).1)。',
      en: 'Given p : Position, prove ∃ k, (((p.nth k).swapped k).1 < k ∧ k < ((p.nth k).swapped k).2) ∨ (((p.nth k).swapped k).2 < k ∧ k < ((p.nth k).swapped k).1).',
    },
    prelude: `abbrev Position : Type := Fin 2021 ≃ Fin 2021
def Position.swapped (p : Position) (k : Fin 2021) : Fin 2021 × Fin 2021 :=
  (p ((p.symm k) - 1), p ((p.symm k) + 1))
def move (p : Position × Fin 2021) : Position × Fin 2021 :=
  (p.1.trans (Equiv.swap (p.1.swapped p.2).1 (p.1.swapped p.2).2), p.2 + 1)
def Position.nth (p : Position) (n : Fin 2021) : Position := (move^[n] (p, 0)).1`,
    statement: `∀ (p : Position),
  ∃ k, (((p.nth k).swapped k).1 < k ∧ k < ((p.nth k).swapped k).2) ∨ (((p.nth k).swapped k).2 < k ∧ k < ((p.nth k).swapped k).1)`,
    hint: {
      zh: '追踪每一步两端位置相对当前下标的次序，寻找第一次改变。',
      en: 'Track the endpoint order relative to the current index and locate its first change.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Clayton Knittel
  {
    id: 'P900100',
    source: 'IMO 2023 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '相邻因子和的整除链', en: 'A divisibility chain among successive divisors' },
    description: {
      zh: '证明 solution_set = { n | 1 < n ∧ ¬n.Prime ∧ Dividable n }。',
      en: 'Prove that solution_set = { n | 1 < n ∧ ¬n.Prime ∧ Dividable n }.',
    },
    prelude: `abbrev ConsecutiveFactors (n a b : ℕ) :=
  a ∣ n ∧ b ∣ n ∧ a < b ∧ ¬∃ c, (c ∣ n ∧ a < c ∧ c < b)
abbrev Dividable (n : ℕ) :=
  ∀ {a b c : ℕ},
    ConsecutiveFactors n a b ∧ ConsecutiveFactors n b c
    → a ∣ b + c
def solution_set : Set ℕ := { n | ¬n.Prime ∧ IsPrimePow n }`,
    statement: 'solution_set = { n | 1 < n ∧ ¬n.Prime ∧ Dividable n }',
    hint: {
      zh: '先利用最小的几个因子，再用 d 与 n/d 的配对把条件倒过来读。',
      en: 'Start with the smallest divisors and reverse the order by pairing d with n/d.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900101',
    source: 'IMO 2026 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '算术平均与根式夹出的函数', en: 'A function squeezed between two means' },
    description: {
      zh: '设 f : PositiveReal → PositiveReal。证明 IsAdmissible f ↔ f ∈ answer。',
      en: 'Given f : PositiveReal → PositiveReal, prove that IsAdmissible f ↔ f ∈ answer.',
    },
    prelude: `abbrev PositiveReal : Type := {x : ℝ // 0 < x}
def IsAdmissible (f : PositiveReal → PositiveReal) : Prop :=
  ∀ x y : PositiveReal,
    ((f x : ℝ) + (y : ℝ)) / 2 ≤ Real.sqrt (((x : ℝ) ^ 2 + (f y : ℝ) ^ 2) / 2) ∧
      Real.sqrt ((x : ℝ) * (f y : ℝ)) ≤ ((f x : ℝ) + (y : ℝ)) / 2
def answer : Set (PositiveReal → PositiveReal) :=
  {f : PositiveReal → PositiveReal |
    ∃ c : ℝ, 0 ≤ c ∧ ∀ x : PositiveReal, (f x : ℝ) = (x : ℝ) + c}`,
    statement: `∀ (f : PositiveReal → PositiveReal),
  IsAdmissible f ↔ f ∈ answer`,
    hint: {
      zh: '先令两个输入相等，再把一个变量换成另一个变量的函数值。',
      en: 'Set the inputs equal, then substitute a function value for one of the inputs.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900102',
    source: 'USAMO 1972 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '立方根域中的整数系数构造', en: 'Integer coefficients in a cubic extension' },
    description: {
      zh: '设 k 为实数。已知 k³ = 2。证明 match solution with | (A, B, C, a, b, c) => IsSolution A B C a b c k。',
      en: 'Let k be a real number. Assume k³ = 2. Prove that match solution with | (A, B, C, a, b, c) => IsSolution A B C a b c k.',
    },
    prelude: `abbrev IsSolution (A B C a b c : ℤ) (k : ℝ) : Prop :=
  ∀ x : ℚ, 0 ≤ x →
    |((A : ℝ) * (x : ℝ) ^ 2 + (B : ℝ) * (x : ℝ) + (C : ℝ)) /
        ((a : ℝ) * (x : ℝ) ^ 2 + (b : ℝ) * (x : ℝ) + (c : ℝ)) - k| <
      |(x : ℝ) - k|
def solution : ℤ × ℤ × ℤ × ℤ × ℤ × ℤ := (2, 2, 2, 1, 2, 2)`,
    statement: `∀ (k : ℝ) (hk : k ^ 3 = 2),
  match solution with | (A, B, C, a, b, c) => IsSolution A B C a b c k`,
    hint: {
      zh: '利用 k³=2 将乘积降到 1、k、k² 的线性组合。',
      en: 'Use k³=2 to reduce products to linear combinations of 1, k and k².',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900103',
    source: 'USAMO 1973 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '三个素数的立方根与等差数列', en: 'Cube roots of primes in an arithmetic progression' },
    description: {
      zh: '设 p、q、r 为自然数。已知 p.Prime，q.Prime，r.Prime，p ≠ q，q ≠ r，p ≠ r。证明 ¬∃ (m n : ℤ) (d : ℝ), (q : ℝ)^((1 : ℝ)/3) = (p : ℝ)^((1 : ℝ)/3) + (m : ℝ)·d ∧ (r : ℝ)^((1 : ℝ)/3) = (p : ℝ)^((1 : ℝ)/3) + (n : ℝ)·d。',
      en: 'Let p, q and r be natural numbers. Assume p.Prime and q.Prime and r.Prime and p ≠ q and q ≠ r and p ≠ r. Prove ¬∃ (m n : ℤ) (d : ℝ), (q : ℝ)^((1 : ℝ)/3) = (p : ℝ)^((1 : ℝ)/3) + (m : ℝ)·d ∧ (r : ℝ)^((1 : ℝ)/3) = (p : ℝ)^((1 : ℝ)/3) + (n : ℝ)·d.',
    },
    statement: `∀ (p q r : ℕ) (hp : p.Prime) (hq : q.Prime) (hr : r.Prime) (hpq : p ≠ q) (hqr : q ≠ r) (hpr : p ≠ r),
  ¬∃ (m n : ℤ) (d : ℝ), (q : ℝ) ^ ((1 : ℝ) / 3) = (p : ℝ) ^ ((1 : ℝ) / 3) + (m : ℝ) * d ∧ (r : ℝ) ^ ((1 : ℝ) / 3) = (p : ℝ) ^ ((1 : ℝ) / 3) + (n : ℝ) * d`,
    hint: {
      zh: '消去公差后立方，比较素因子指数能否全部被三整除。',
      en: 'Eliminate the common difference, cube the relation and examine prime exponents modulo three.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900104',
    source: 'USAMO 1974 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '自幂乘积的重排不等式', en: 'Rearranging a product of self-powers' },
    description: {
      zh: '设 a、b、c 为正实数。证明 a^a·b^b·c^c ≥ (a·b·c)^((a+b+c)/3)。',
      en: 'Let a, b and c be positive real numbers. Prove that a^a·b^b·c^c ≥ (a·b·c)^((a+b+c)/3).',
    },
    statement: '∀ (a b c : ℝ), a > 0 → b > 0 → c > 0 → a^a * b^b * c^c ≥ (a*b*c)^((a+b+c)/3)',
    hint: {
      zh: '取对数，按 a、b、c 的次序比较它们与各自对数的乘积。',
      en: 'Take logarithms and order the three numbers together with their logarithms.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Abdelmouksit Sagueni
  {
    id: 'P900105',
    source: 'USAMO 1975 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '四点距离平方和的比较', en: 'A four-point inequality for squared distances' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[InnerProductSpace ℝ E]，A B C D : E。证明 ‖A − C‖² + ‖B − D‖² + ‖A − D‖² + ‖B − C‖² ≥ ‖A − B‖² + ‖C − D‖²。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [InnerProductSpace ℝ E] and A B C D : E, prove that ‖A − C‖² + ‖B − D‖² + ‖A − D‖² + ‖B − C‖² ≥ ‖A − B‖² + ‖C − D‖².',
    },
    statement: `∀ {E : Type} [NormedAddCommGroup E] [InnerProductSpace ℝ E] (A B C D : E),
  ‖A - C‖ ^ 2 + ‖B - D‖ ^ 2 + ‖A - D‖ ^ 2 + ‖B - C‖ ^ 2 ≥ ‖A - B‖ ^ 2 + ‖C - D‖ ^ 2`,
    hint: {
      zh: '将两端之差配成两个中点之间距离的平方的倍数。',
      en: 'Complete the difference to a multiple of the squared distance between two midpoints.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Maximiliano Onofre Martínez
  {
    id: 'P900106',
    source: 'USAMO 1976 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '三平方和等于两平方之积', en: 'A sum of three squares equal to a product' },
    description: {
      zh: '设 a、b、c 为整数。证明 a² + b² + c² = a²·b² ↔ ⟨a,b,c⟩ ∈ solution_set。',
      en: 'Let a, b and c be integers. Prove that a² + b² + c² = a²·b² ↔ ⟨a,b,c⟩ ∈ solution_set.',
    },
    prelude: 'def solution_set : Set (ℤ × ℤ × ℤ) := { ⟨0, 0, 0⟩ }',
    statement: `∀ (a b c : ℤ),
  a^2 + b^2 + c^2 = a^2 * b^2 ↔ ⟨a,b,c⟩ ∈ solution_set`,
    hint: {
      zh: '先模 4 比较平方的剩余类，再检查全偶数的情形。',
      en: 'Compare squares modulo four and examine the all-even case.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900107',
    source: 'USAMO 1976 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '五次代换多项式的指定因子', en: 'A forced factor after fifth-power substitution' },
    description: {
      zh: '设 a b c d : Polynomial ℂ。已知 a.comp (X⁵) + X·b.comp (X⁵) + X²·c.comp (X⁵) = (1 + X + X² + X³ + X⁴)·d。证明 X − C 1 ∣ a。',
      en: 'Given a b c d : Polynomial ℂ, assume a.comp (X⁵) + X·b.comp (X⁵) + X²·c.comp (X⁵) = (1 + X + X² + X³ + X⁴)·d. Prove that X − C 1 ∣ a.',
    },
    prelude: 'open Polynomial',
    statement: `∀ (a b c d : Polynomial ℂ) (h : a.comp (X ^ 5) + X * b.comp (X ^ 5) + X ^ 2 * c.comp (X ^ 5) = (1 + X + X ^ 2 + X ^ 3 + X ^ 4) * d),
  X - C 1 ∣ a`,
    hint: {
      zh: '代入不同的五次单位根，分离各个同余类上的系数。',
      en: 'Evaluate at fifth roots of unity to isolate coefficients in each residue class.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Karl Mehltretter, Kimi K3
  {
    id: 'P900108',
    source: 'USAMO 1977 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '等比和多项式的整除条件', en: 'Divisibility between geometric polynomials' },
    description: {
      zh: '设 m、n 为正整数。证明 (m, n) ∈ solution_set ↔ geomSum m ∣ geomSumStep m n。',
      en: 'Let m and n be positive integers. Prove that (m, n) ∈ solution_set ↔ geomSum m ∣ geomSumStep m n.',
    },
    prelude: `open Polynomial
noncomputable def geomSumStep (m n : ℕ+) : ℤ[X] :=
  ∑ k ∈ Finset.range (m + 1), X ^ (k * n : ℕ)
noncomputable def geomSum (m : ℕ+) : ℤ[X] :=
  ∑ k ∈ Finset.range (m + 1), X ^ k
def solution_set : Set (ℕ+ × ℕ+) := {p | ((p.1 : ℕ) + 1).Coprime (p.2 : ℕ) }`,
    statement: `∀ (m n : ℕ+),
  (m, n) ∈ solution_set ↔ geomSum m ∣ geomSumStep m n`,
    hint: {
      zh: '考察非平凡的 (m+1) 次单位根在 n 次幂映射下的像。',
      en: 'Examine the images of nontrivial (m+1)st roots of unity under the nth-power map.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900109',
    source: 'USAMO 1977 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '四次方程两根之积满足的六次式', en: 'A sextic for a product of quartic roots' },
    description: {
      zh: '设 a、b 为复数。已知 a ≠ b，a⁴ + a³ − 1 = 0，b⁴ + b³ − 1 = 0。证明 (a·b)⁶ + (a·b)⁴ + (a·b)³ − (a·b)² − 1 = 0。',
      en: 'Let a and b be complex numbers. Assume a ≠ b and a⁴ + a³ − 1 = 0 and b⁴ + b³ − 1 = 0. Prove that (a·b)⁶ + (a·b)⁴ + (a·b)³ − (a·b)² − 1 = 0.',
    },
    statement: `∀ (a b : ℂ) (hab : a ≠ b) (ha : a ^ 4 + a ^ 3 - 1 = 0) (hb : b ^ 4 + b ^ 3 - 1 = 0),
  (a * b) ^ 6 + (a * b) ^ 4 + (a * b) ^ 3 - (a * b) ^ 2 - 1 = 0`,
    hint: {
      zh: '用两根的和与积写出二次因式，计算原多项式除以它的余式。',
      en: 'Form a quadratic using the sum and product of the roots and compute the remainder of the quartic.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900110',
    source: 'USAMO 1978 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '固定和与平方和时的最大坐标', en: 'Maximizing one coordinate with two moments fixed' },
    description: {
      zh: '证明 IsGreatest { e : ℝ | ∃ a b c d : ℝ, IsGood a b c d e } max_e。',
      en: 'Prove that IsGreatest { e : ℝ | ∃ a b c d : ℝ, IsGood a b c d e } max_e.',
    },
    prelude: `noncomputable def max_e : ℝ := (16 : ℝ) / 5
abbrev IsGood (a b c d e : ℝ) : Prop :=
  a + b + c + d + e = 8 ∧ a^2 + b^2 + c^2 + d^2 + e^2 = 16`,
    statement: 'IsGreatest { e : ℝ | ∃ a b c d : ℝ, IsGood a b c d e } max_e',
    hint: {
      zh: '对其余四个数用柯西不等式，再给出能达到上界的取值。',
      en: 'Apply Cauchy–Schwarz to the other four numbers and construct an equality case.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900111',
    source: 'USAMO 1978 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '倒数和为一的整数拆分', en: 'Integer decompositions with reciprocal sum one' },
    description: {
      zh: '已知 ∀ n, 33 ≤ n → n ≤ 73 → Expressible n。证明 ∀ n, 73 < n → Expressible n。',
      en: 'Assume ∀ n, 33 ≤ n → n ≤ 73 → Expressible n. Prove ∀ n, 73 < n → Expressible n.',
    },
    prelude: `def Expressible (n : ℕ) : Prop :=
  ∃ l : List ℕ, (∀ a ∈ l, 0 < a) ∧ l.sum = n ∧ (l.map fun a : ℕ => (a : ℚ)⁻¹).sum = 1`,
    statement: `∀ (h : ∀ n, 33 ≤ n → n ≤ 73 → Expressible n),
  ∀ n, 73 < n → Expressible n`,
    hint: {
      zh: '将已有拆分的各项加倍，再补上倒数和为二分之一的若干项。',
      en: 'Double each entry of a known decomposition and fill the missing half of the reciprocal sum.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900112',
    source: 'USAMO 1978 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '代表之间的共同语言', en: 'A common language among delegates' },
    description: {
      zh: '设 L : Type，speaks : Fin 9 → Finset L。已知 ∀ d : Fin 9, (speaks d).card ≤ 3，∀ a b c : Fin 9, a ≠ b → a ≠ c → b ≠ c → Share speaks a b ∨ Share speaks b c ∨ Share speaks a c。证明 ∃ a b c : Fin 9, a ≠ b ∧ a ≠ c ∧ b ≠ c ∧ ∃ l : L, l ∈ speaks a ∧ l ∈ speaks b ∧ l ∈ speaks c。',
      en: 'Given L : Type and speaks : Fin 9 → Finset L, assume ∀ d : Fin 9, (speaks d).card ≤ 3 and ∀ a b c : Fin 9, a ≠ b → a ≠ c → b ≠ c → Share speaks a b ∨ Share speaks b c ∨ Share speaks a c. Prove ∃ a b c : Fin 9, a ≠ b ∧ a ≠ c ∧ b ≠ c ∧ ∃ l : L, l ∈ speaks a ∧ l ∈ speaks b ∧ l ∈ speaks c.',
    },
    prelude: `abbrev Share {L : Type*} (speaks : Fin 9 → Finset L) (a b : Fin 9) : Prop :=
  ∃ l : L, l ∈ speaks a ∧ l ∈ speaks b`,
    statement: `∀ {L : Type} (speaks : Fin 9 → Finset L) (hthree : ∀ d : Fin 9, (speaks d).card ≤ 3) (hpair : ∀ a b c : Fin 9, a ≠ b → a ≠ c → b ≠ c → Share speaks a b ∨ Share speaks b c ∨ Share speaks a c),
  ∃ a b c : Fin 9, a ≠ b ∧ a ≠ c ∧ b ≠ c ∧ ∃ l : L, l ∈ speaks a ∧ l ∈ speaks b ∧ l ∈ speaks c`,
    hint: {
      zh: '固定一名代表，统计每种语言可覆盖多少名其他代表。',
      en: 'Fix one delegate and bound how many others each language can reach.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900113',
    source: 'USAMO 1980 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '不等臂天平的校准', en: 'Calibrating an unequal-arm balance' },
    description: {
      zh: '设 A、a、B、b、C、h、k、x₁、x₂、x₃ 为实数。已知 0 < h，x₁ = h·A + k，a = h·x₁ + k，x₂ = h·B + k，b = h·x₂ + k，x₃ = h·C + k，x₁ ≠ x₂。证明 x₃ = solution A a B b C。',
      en: 'Let A, a, B, b, C, h, k, x₁, x₂ and x₃ be real numbers. Assume 0 < h and x₁ = h·A + k and a = h·x₁ + k and x₂ = h·B + k and b = h·x₂ + k and x₃ = h·C + k and x₁ ≠ x₂. Prove that x₃ = solution A a B b C.',
    },
    prelude: `open Real
noncomputable def solution (A a B b C : ℝ) : ℝ :=
  C * sqrt ((a - b) / (A - B)) +
    (b * A - a * B) / ((A - B) * (sqrt ((a - b) / (A - B)) + 1))`,
    statement: `∀ {A a B b C h k x₁ x₂ x₃ : ℝ} (hh : 0 < h) (h1 : x₁ = h * A + k) (h2 : a = h * x₁ + k) (h3 : x₂ = h * B + k) (h4 : b = h * x₂ + k) (h5 : x₃ = h * C + k) (hne : x₁ ≠ x₂),
  x₃ = solution A a B b C`,
    hint: {
      zh: '把盘重差当作固定的力矩偏差，在两次称量方程间消去。',
      en: 'Treat the pan imbalance as a fixed torque offset and eliminate it between weighings.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900114',
    source: 'USAMO 1980 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '有限实数集中三项等差数列的极值', en: 'Maximizing three-term progressions in a real set' },
    description: {
      zh: '设 n 为自然数。证明 IsGreatest {m : ℕ | ∃ a : ℕ → ℝ, StrictMonoOn a (Set.Iio n) ∧ m = apCount n a} (answer n)。',
      en: 'Let n be a natural number. Prove that IsGreatest {m : ℕ | ∃ a : ℕ → ℝ, StrictMonoOn a (Set.Iio n) ∧ m = apCount n a} (answer n).',
    },
    prelude: `open Finset
noncomputable def apPairs (n : ℕ) (a : ℕ → ℝ) (j : ℕ) : Finset (ℕ × ℕ) :=
  ((range j) ×ˢ (Ioo j n)).filter fun p => a p.1 + a p.2 = 2 * a j
noncomputable def apCount (n : ℕ) (a : ℕ → ℝ) : ℕ :=
  ∑ j ∈ range n, (apPairs n a j).card
def answer (n : ℕ) : ℕ := (n - 1)^2 / 4`,
    statement: `∀ (n : ℕ),
  IsGreatest {m : ℕ | ∃ a : ℕ → ℝ, StrictMonoOn a (Set.Iio n) ∧ m = apCount n a} (answer n)`,
    hint: {
      zh: '按中项计数，每个中项的贡献不超过两侧元素个数的较小者。',
      en: 'Count by middle term. Each contributes at most the smaller of the two side counts.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Goedel-Prover-V2
  {
    id: 'P900115',
    source: 'USAMO 1980 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '单位立方体上的有理式上界', en: 'A rational bound on the unit cube' },
    description: {
      zh: '设 x、y、z 为实数。已知 x ∈ [0, 1]，y ∈ [0, 1]，z ∈ [0, 1]。证明 x/(y + z + 1) + y/(z + x + 1) + z/(x + y + 1) ≤ 1 − (1 − x)·(1 − y)·(1 − z)。',
      en: 'Let x, y and z be real numbers. Assume x ∈ [0, 1] and y ∈ [0, 1] and z ∈ [0, 1]. Prove that x/(y + z + 1) + y/(z + x + 1) + z/(x + y + 1) ≤ 1 − (1 − x)·(1 − y)·(1 − z).',
    },
    statement: `∀ (x y z : ℝ) (hx : x ∈ Set.Icc 0 1) (hy : y ∈ Set.Icc 0 1) (hz : z ∈ Set.Icc 0 1),
  x / (y + z + 1) + y / (z + x + 1) + z / (x + y + 1) ≤ 1 - (1 - x) * (1 - y) * (1 - z)`,
    hint: {
      zh: '把右侧按变量展开，分别寻找每个分式可用的上界。',
      en: 'Expand the right side by variables and seek separate bounds for the fractions.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900116',
    source: 'USAMO 1982 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '四点条件强制的全邻接顶点', en: 'Universal vertices forced by a four-point condition' },
    description: {
      zh: '证明 IsLeast {n : ℕ | ∃ G : SimpleGraph (Fin 1982), FourPointProperty G ∧ n = (Finset.univ.filter (IsUniversal G)).card} solution。',
      en: 'Prove that IsLeast {n : ℕ | ∃ G : SimpleGraph (Fin 1982), FourPointProperty G ∧ n = (Finset.univ.filter (IsUniversal G)).card} solution.',
    },
    prelude: `open Classical
def FourPointProperty (G : SimpleGraph (Fin 1982)) : Prop :=
  ∀ s : Finset (Fin 1982), s.card = 4 → ∃ v ∈ s, ∀ w ∈ s, w ≠ v → G.Adj v w
def IsUniversal (G : SimpleGraph (Fin 1982)) (v : Fin 1982) : Prop :=
  ∀ w, w ≠ v → G.Adj v w
def solution : ℕ := 1979`,
    statement:
      'IsLeast {n : ℕ | ∃ G : SimpleGraph (Fin 1982), FourPointProperty G ∧ n = (Finset.univ.filter (IsUniversal G)).card} solution',
    hint: {
      zh: '转向补图，分析任意四个顶点必须含有孤立点的限制。',
      en: 'In the complement, every induced four-vertex graph has an isolated vertex.',
    },
  },
  // Copyright (c) 2026. All rights reserved. Authors: Kimi K3
  {
    id: 'P900117',
    source: 'USAMO 1982 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '零和三元组的幂和恒等式', en: 'Power-sum identities on zero-sum triples' },
    description: {
      zh: '设 m、n 为正自然数。已知 ∀ x y z : ℝ, x + y + z = 0 → (x^(m + n) + y^(m + n) + z^(m + n))/(m + n) = (x^m + y^m + z^m)/m·((x^n + y^n + z^n)/n)。证明 (m = 2 ∧ n = 3) ∨ (m = 3 ∧ n = 2) ∨ (m = 2 ∧ n = 5) ∨ (m = 5 ∧ n = 2)。',
      en: 'Let m and n be positive natural numbers. Assume ∀ x y z : ℝ, x + y + z = 0 → (x^(m + n) + y^(m + n) + z^(m + n))/(m + n) = (x^m + y^m + z^m)/m·((x^n + y^n + z^n)/n). Prove that (m = 2 ∧ n = 3) ∨ (m = 3 ∧ n = 2) ∨ (m = 2 ∧ n = 5) ∨ (m = 5 ∧ n = 2).',
    },
    prelude: 'open Polynomial',
    statement: `∀ (m n : ℕ) (hm : 0 < m) (hn : 0 < n) (h : ∀ x y z : ℝ, x + y + z = 0 → (x ^ (m + n) + y ^ (m + n) + z ^ (m + n)) / (m + n) = (x ^ m + y ^ m + z ^ m) / m * ((x ^ n + y ^ n + z ^ n) / n)),
  (m = 2 ∧ n = 3) ∨ (m = 3 ∧ n = 2) ∨ (m = 2 ∧ n = 5) ∨ (m = 5 ∧ n = 2)`,
    hint: {
      zh: '令 z=−x−y，再固定一个变量并比较多项式系数。',
      en: 'Set z=−x−y, fix one variable and compare polynomial coefficients.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900118',
    source: 'USAMO 1982 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '使所有二幂倍数加一为合数的构造', en: 'A uniform composite construction with powers of two' },
    description: {
      zh: '证明 ∃ k : ℕ, 0 < k ∧ ∀ n : ℕ, ¬ Prime (k·(2^n) + 1)。',
      en: 'Prove ∃ k : ℕ, 0 < k ∧ ∀ n : ℕ, ¬ Prime (k·(2^n) + 1).',
    },
    statement: '∃ k : ℕ, 0 < k ∧ ∀ n : ℕ, ¬ Prime (k * (2 ^ n) + 1)',
    hint: {
      zh: '把指数分成若干同余类，使每一类都有固定的素因子。',
      en: 'Cover the exponents by congruence classes, each with a fixed prime divisor.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900119',
    source: 'USAMO 1983 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '两区间并集族的公共覆盖点', en: 'A piercing point for unions of two intervals' },
    description: {
      zh: '设 n ∈ ℕ，S : Fin n → Set ℝ。已知 0 < n，∀ i, ∃ a b c d : ℝ, a ≤ b ∧ b ≤ c ∧ c ≤ d ∧ S i = [a, b] ∪ [c, d]，∀ i j k : Fin n, (S i ∩ S j ∩ S k).Nonempty。证明 ∃ x : ℝ, n ≤ 2·{i : Fin n | x ∈ S i}.ncard。',
      en: 'Given n ∈ ℕ and S : Fin n → Set ℝ, assume 0 < n and ∀ i, ∃ a b c d : ℝ, a ≤ b ∧ b ≤ c ∧ c ≤ d ∧ S i = [a, b] ∪ [c, d] and ∀ i j k : Fin n, (S i ∩ S j ∩ S k).Nonempty. Prove ∃ x : ℝ, n ≤ 2·{i : Fin n | x ∈ S i}.ncard.',
    },
    statement: `∀ {n : ℕ} (hn : 0 < n) (S : Fin n → Set ℝ) (hS : ∀ i, ∃ a b c d : ℝ, a ≤ b ∧ b ≤ c ∧ c ≤ d ∧ S i = Set.Icc a b ∪ Set.Icc c d) (h3 : ∀ i j k : Fin n, (S i ∩ S j ∩ S k).Nonempty),
  ∃ x : ℝ, n ≤ 2 * {i : Fin n | x ∈ S i}.ncard`,
    hint: {
      zh: '考察极端端点，尝试找出两个点，使每个集合至少包含其中之一。',
      en: 'Use extreme endpoints to find two points meeting every set between them.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900120',
    source: 'USAMO 1984 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '由指定根积恢复四次式系数', en: 'Recovering a quartic coefficient from a root product' },
    description: {
      zh: '设 a ∈ ℝ，P : ℝ[X]，x₁, x₂ ∈ ℂ。已知 P = X⁴ − 18·X³ + C a·X² + 200·X − 1984，x₁ ≠ x₂，aeval x₁ P = 0，aeval x₂ P = 0，x₁·x₂ = -32。证明 a = solution。',
      en: 'Given a ∈ ℝ and P : ℝ[X] and x₁, x₂ ∈ ℂ, assume P = X⁴ − 18·X³ + C a·X² + 200·X − 1984 and x₁ ≠ x₂ and aeval x₁ P = 0 and aeval x₂ P = 0 and x₁·x₂ = -32. Prove that a = solution.',
    },
    prelude: `open Polynomial
def solution : ℝ := 86`,
    statement: `∀ (a : ℝ) (P : ℝ[X]) (hP : P = X ^ 4 - 18 * X ^ 3 + C a * X ^ 2 + 200 * X - 1984) (x₁ x₂ : ℂ) (hx : x₁ ≠ x₂) (h₁ : aeval x₁ P = 0) (h₂ : aeval x₂ P = 0) (hprod : x₁ * x₂ = -32),
  a = solution`,
    hint: {
      zh: '分解为两个首一二次式，用常数项和一次项锁定参数。',
      en: 'Factor into monic quadratics and compare the constant and linear coefficients.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900121',
    source: 'USAMO 1984 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '两张试卷上的答题分布', en: 'Counting attempts across two exam papers' },
    description: {
      zh: '设 Pupil : Type，[Fintype Pupil]，attempt : Pupil → Finset (Fin 28)，paper1 : Finset (Fin 28)。已知 ∀ p, (attempt p).card = 7，∀ q1 q2 : Fin 28, q1 ≠ q2 → (Finset.univ.filter fun p ↦ q1 ∈ attempt p ∧ q2 ∈ attempt p).card = 2，paper1.Nonempty，(Finset.univ \\ paper1).Nonempty。证明 ∃ p, (attempt p ∩ paper1).card = 0 ∨ 4 ≤ (attempt p ∩ paper1).card。',
      en: 'Given Pupil : Type and [Fintype Pupil] and attempt : Pupil → Finset (Fin 28) and paper1 : Finset (Fin 28), assume ∀ p, (attempt p).card = 7 and ∀ q1 q2 : Fin 28, q1 ≠ q2 → (Finset.univ.filter fun p ↦ q1 ∈ attempt p ∧ q2 ∈ attempt p).card = 2 and paper1.Nonempty and (Finset.univ \\ paper1).Nonempty. Prove ∃ p, (attempt p ∩ paper1).card = 0 ∨ 4 ≤ (attempt p ∩ paper1).card.',
    },
    statement: `∀ {Pupil : Type} [Fintype Pupil] (attempt : Pupil → Finset (Fin 28)) (hattempt : ∀ p, (attempt p).card = 7) (hpair : ∀ q1 q2 : Fin 28, q1 ≠ q2 → (Finset.univ.filter fun p ↦ q1 ∈ attempt p ∧ q2 ∈ attempt p).card = 2) (paper1 : Finset (Fin 28)) (hpaper1 : paper1.Nonempty) (_hpaper2 : (Finset.univ \\ paper1).Nonempty),
  ∃ p, (attempt p ∩ paper1).card = 0 ∨ 4 ≤ (attempt p ∩ paper1).card`,
    hint: {
      zh: '对同一名考生答出的有序题对进行两种计数。',
      en: 'Double-count ordered pairs of questions attempted by the same student.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900122',
    source: 'USAMO 1985 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '大系数四次方程的实根定位', en: 'Locating the real roots of a large quartic' },
    description: {
      zh: '设 N 为实数。已知 N = 10¹⁰。证明 ∃ x₁ x₂ : ℝ, x₁ < x₂ ∧ (∀ x : ℝ, x⁴ − (2·N + 1)·x² − x + N² + N − 1 = 0 ↔ x = x₁ ∨ x = x₂) ∧ |x₁ − answer.1| < 0.00005 ∧ |x₂ − answer.2| < 0.00005。',
      en: 'Let N be a real number. Assume N = 10¹⁰. Prove ∃ x₁ x₂ : ℝ, x₁ < x₂ ∧ (∀ x : ℝ, x⁴ − (2·N + 1)·x² − x + N² + N − 1 = 0 ↔ x = x₁ ∨ x = x₂) ∧ |x₁ − answer.1| < 0.00005 ∧ |x₂ − answer.2| < 0.00005.',
    },
    prelude: 'def answer : ℝ × ℝ := (99999.9984, 100000.0016)',
    statement: `∀ (N : ℝ) (hN : N = 10 ^ 10),
  ∃ x₁ x₂ : ℝ, x₁ < x₂ ∧ (∀ x : ℝ, x ^ 4 - (2 * N + 1) * x ^ 2 - x + N ^ 2 + N - 1 = 0 ↔ x = x₁ ∨ x = x₂) ∧ |x₁ - answer.1| < 0.00005 ∧ |x₂ - answer.2| < 0.00005`,
    hint: {
      zh: '将偶次项配成关于 x² 的平方，用端点异号证明根的存在。',
      en: 'Complete a square in x² and find sign changes at interval endpoints.',
    },
  },
  // Copyright (c) 2026. All rights reserved. Authors: Kimi K3
  {
    id: 'P900123',
    source: 'USAMO 1986 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '前若干平方数的平均值为平方数', en: 'When a mean of squares is a square' },
    description: {
      zh: '证明 IsLeast {n : ℕ | 1 < n ∧ ∃ m, ∑ i ∈ Finset.range n, (i+1)² = n·m²} solution。',
      en: 'Prove that IsLeast {n : ℕ | 1 < n ∧ ∃ m, ∑ i ∈ Finset.range n, (i+1)² = n·m²} solution.',
    },
    prelude: 'def solution : ℕ := 337',
    statement: 'IsLeast {n : ℕ | 1 < n ∧ ∃ m, ∑ i ∈ Finset.range n, (i+1)^2 = n * m^2} solution',
    hint: {
      zh: '写出平方和公式，利用两个线性因子的最大公因数限制可能的平方。',
      en: 'Factor the sum-of-squares formula and examine the gcd of its two linear factors.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900124',
    source: 'USAMO 1986 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '整数分拆中的一与不同部件数', en: 'Ones and distinct parts in integer partitions' },
    description: {
      zh: '设 n 为自然数。证明 ∑ p : Nat.Partition n, p.parts.count 1 = ∑ p : Nat.Partition n, p.parts.toFinset.card。',
      en: 'Let n be a natural number. Prove that ∑ p : Nat.Partition n, p.parts.count 1 = ∑ p : Nat.Partition n, p.parts.toFinset.card.',
    },
    statement: `∀ (n : ℕ),
  ∑ p : Nat.Partition n, p.parts.count 1 = ∑ p : Nat.Partition n, p.parts.toFinset.card`,
    hint: {
      zh: '固定一个部件大小，从含有它的分拆中删除一份。',
      en: 'Fix a part size and remove one copy from each partition containing it.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900125',
    source: 'USAMO 1987 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '两类递归多项式在开区间上的分离', en: 'Separating recursively generated polynomials' },
    description: {
      zh: '设 S : Set (Polynomial ℝ)，r s : Polynomial ℝ，x ∈ ℝ。已知 Polynomial.X ∈ S，∀ r ∈ S, Polynomial.X·r ∈ S，∀ r ∈ S, Polynomial.X + (1 − Polynomial.X)·r ∈ S，∀ T : Set (Polynomial ℝ), Polynomial.X ∈ T → (∀ r ∈ T, Polynomial.X·r ∈ T) → (∀ r ∈ T, Polynomial.X + (1 − Polynomial.X)·r ∈ T) → S ⊆ T，r ∈ S，s ∈ S，r ≠ s，0 < x，x < 1。证明 r.eval x ≠ s.eval x。',
      en: 'Given S : Set (Polynomial ℝ) and r s : Polynomial ℝ and x ∈ ℝ, assume Polynomial.X ∈ S and ∀ r ∈ S, Polynomial.X·r ∈ S and ∀ r ∈ S, Polynomial.X + (1 − Polynomial.X)·r ∈ S and ∀ T : Set (Polynomial ℝ), Polynomial.X ∈ T → (∀ r ∈ T, Polynomial.X·r ∈ T) → (∀ r ∈ T, Polynomial.X + (1 − Polynomial.X)·r ∈ T) → S ⊆ T and r ∈ S and s ∈ S and r ≠ s and 0 < x and x < 1. Prove that r.eval x ≠ s.eval x.',
    },
    prelude: 'open Polynomial',
    statement: `∀ (S : Set (Polynomial ℝ)) (_hX : Polynomial.X ∈ S) (_hmul : ∀ r ∈ S, Polynomial.X * r ∈ S) (_hcomb : ∀ r ∈ S, Polynomial.X + (1 - Polynomial.X) * r ∈ S) (hmin : ∀ T : Set (Polynomial ℝ), Polynomial.X ∈ T → (∀ r ∈ T, Polynomial.X * r ∈ T) → (∀ r ∈ T, Polynomial.X + (1 - Polynomial.X) * r ∈ T) → S ⊆ T) {r s : Polynomial ℝ} (hr : r ∈ S) (hs : s ∈ S) (hne : r ≠ s) {x : ℝ} (hx0 : 0 < x) (hx1 : x < 1),
  r.eval x ≠ s.eval x`,
    hint: {
      zh: '先证每一步仍取值于 (0,1)，再按最后使用的构造分类。',
      en: 'Show both operations preserve (0,1), then distinguish the last operation used.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900126',
    source: 'USAMO 1988 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '九元子集映射的避点构造', en: 'Avoiding prescribed images of nine-element subsets' },
    description: {
      zh: '设 f : Finset ℕ → ℕ。证明 ∃ Y : Finset ℕ, Y ⊆ Finset.Icc 1 20 ∧ Y.card = 10 ∧ ∀ k ∈ Y, f (Y.erase k) ≠ k。',
      en: 'Given f : Finset ℕ → ℕ, prove ∃ Y : Finset ℕ, Y ⊆ Finset.Icc 1 20 ∧ Y.card = 10 ∧ ∀ k ∈ Y, f (Y.erase k) ≠ k.',
    },
    prelude: 'open Finset',
    statement: `∀ (f : Finset ℕ → ℕ),
  ∃ Y : Finset ℕ, Y ⊆ Finset.Icc 1 20 ∧ Y.card = 10 ∧ ∀ k ∈ Y, f (Y.erase k) ≠ k`,
    hint: {
      zh: '每个九元集至多使一个十元集失效，比较两个组合数。',
      en: 'One nine-element subset spoils at most one ten-element set. Compare the two counts.',
    },
  },
  // Copyright (c) 2025 David Renshaw. All rights reserved. Authors: Shalev Wengrowsky
  {
    id: 'P900127',
    source: 'USAMO 1989 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '两层调和和的闭式', en: 'Closed forms for nested harmonic sums' },
    description: {
      zh: '证明 (∀ x ∈ [solutions.1, solutions.2.1, solutions.2.2.1, solutions.2.2.2], 0 < x ∧ x < 1000000) ∧ t 1988 = solutions.1·s 1989 − solutions.2.1 ∧ u 1988 = solutions.2.2.1·s 1989 − solutions.2.2.2。',
      en: 'Prove that (∀ x ∈ [solutions.1, solutions.2.1, solutions.2.2.1, solutions.2.2.2], 0 < x ∧ x < 1000000) ∧ t 1988 = solutions.1·s 1989 − solutions.2.1 ∧ u 1988 = solutions.2.2.1·s 1989 − solutions.2.2.2.',
    },
    prelude: `def s (n : ℕ) : ℚ := ∑i ∈ Finset.Icc 1 n, 1 / i
def t (n : ℕ) : ℚ := ∑i ∈ Finset.Icc 1 n, s i
def u (n : ℕ) : ℚ := ∑i ∈ Finset.Icc 1 n, t i / (i + 1)
def solutions : (ℕ × ℕ × ℕ × ℕ) := (1989, 1989, 1990, 2*1989)`,
    statement:
      '(∀ x ∈ [solutions.1, solutions.2.1, solutions.2.2.1, solutions.2.2.2], 0 < x ∧ x < 1000000) ∧ t 1988 = solutions.1 * s 1989 - solutions.2.1 ∧ u 1988 = solutions.2.2.1 * s 1989 - solutions.2.2.2',
    hint: {
      zh: '交换求和次序，计算每个倒数在外层出现的次数。',
      en: 'Interchange the sums and count the multiplicity of each reciprocal.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900128',
    source: 'USAMO 1990 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '最小汉明距离为二的车牌集', en: 'License plates at Hamming distance at least two' },
    description: {
      zh: '证明 IsGreatest {k : ℕ | ∃ S : Finset Plate, S.card = k ∧ IsValid S} answer。',
      en: 'Prove that IsGreatest {k : ℕ | ∃ S : Finset Plate, S.card = k ∧ IsValid S} answer.',
    },
    prelude: `abbrev Plate := Fin 6 → ZMod 10
def IsValid (S : Finset Plate) : Prop :=
  ∀ p ∈ S, ∀ q ∈ S, p ≠ q → 2 ≤ hammingDist p q
def answer : ℕ := 10 ^ 5`,
    statement: 'IsGreatest {k : ℕ | ∃ S : Finset Plate, S.card = k ∧ IsValid S} answer',
    hint: {
      zh: '删除最后一位给出上界，再尝试用数位和确定该位。',
      en: 'Delete the last digit for an upper bound and recover it with a digit-sum rule.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900129',
    source: 'USAMO 1991 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '非空子集的和积比总和', en: 'Summing ratios of subset sums to products' },
    description: {
      zh: '设 n 为自然数。证明 ∑ S ∈ (Finset.Icc 1 n).powerset.erase ∅, (∑ i ∈ S, (i : ℚ))/(∏ i ∈ S, (i : ℚ)) = (n : ℚ)² + 2·n − (n + 1)·∑ i ∈ Finset.Icc 1 n, (1 : ℚ)/i。',
      en: 'Let n be a natural number. Prove that ∑ S ∈ (Finset.Icc 1 n).powerset.erase ∅, (∑ i ∈ S, (i : ℚ))/(∏ i ∈ S, (i : ℚ)) = (n : ℚ)² + 2·n − (n + 1)·∑ i ∈ Finset.Icc 1 n, (1 : ℚ)/i.',
    },
    prelude: 'open Finset',
    statement: `∀ (n : ℕ),
  ∑ S ∈ (Finset.Icc 1 n).powerset.erase ∅, (∑ i ∈ S, (i : ℚ)) / (∏ i ∈ S, (i : ℚ)) = (n : ℚ)^2 + 2 * n - (n + 1) * ∑ i ∈ Finset.Icc 1 n, (1 : ℚ) / i`,
    hint: {
      zh: '按是否包含最大元素拆分幂集，再处理添加该元素后的分子。',
      en: 'Split subsets by the largest element and expand the numerator after insertion.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900130',
    source: 'USAMO 1992 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '覆盖连续子集和的次大元素', en: 'A second-largest term forced by subset sums' },
    description: {
      zh: '证明 IsLeast {x : ℕ | ∃ a : ℕ → ℕ, Good a ∧ x = a 9} answer。',
      en: 'Prove that IsLeast {x : ℕ | ∃ a : ℕ → ℕ, Good a ∧ x = a 9} answer.',
    },
    prelude: `def Good (a : ℕ → ℕ) : Prop :=
  (∀ i : ℕ, i < 11 → 0 < a i) ∧
  (∀ i : ℕ, i < 10 → a i < a (i + 1)) ∧
  ∀ n : ℕ, 1 ≤ n → n ≤ 1500 → ∃ t : Finset ℕ, t ⊆ Finset.range 11 ∧ ∑ i ∈ t, a i = n
def answer : ℕ := 248`,
    statement: 'IsLeast {x : ℕ | ∃ a : ℕ → ℕ, Good a ∧ x = a 9} answer',
    hint: {
      zh: '若下一个元素大于已有总和加一，检查哪个整数无法表示。',
      en: 'Look for a missing integer whenever the next term exceeds one plus the preceding sum.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900131',
    source: 'USAMO 1992 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '反复平方平移消去复多项式的根', en: 'Collapsing polynomial roots by repeated squaring' },
    description: {
      zh: '设 q : ℂ[X]。已知 q.natDegree = 1992，q.roots.Nodup。证明 ∃ zs : List ℂ, zs.length = 1992 ∧ q ∣ pseq zs。',
      en: 'Given q : ℂ[X], assume q.natDegree = 1992 and q.roots.Nodup. Prove ∃ zs : List ℂ, zs.length = 1992 ∧ q ∣ pseq zs.',
    },
    prelude: `open Polynomial
noncomputable def pseq : List ℂ → ℂ[X]
  | [] => X
  | z :: zs => zs.foldl (fun P w => P ^ 2 - C w) (X - C z)`,
    statement: `∀ {q : ℂ[X]} (hq : q.natDegree = 1992) (hq' : q.roots.Nodup),
  ∃ zs : List ℂ, zs.length = 1992 ∧ q ∣ pseq zs`,
    hint: {
      zh: '平移使两个不同的根互为相反数，再平方将它们合并。',
      en: 'Translate two distinct roots to opposite values and square to merge them.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900132',
    source: 'USAMO 1993 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '两个幂方程正根的比较', en: 'Comparing positive roots of two power equations' },
    description: {
      zh: '设 n ∈ ℕ，a, b ∈ ℝ。已知 2 ≤ n，0 < a，0 < b，a^n = a + 1，b^(2·n) = b + 3·a。证明 if a_is_larger n then b < a else a < b。',
      en: 'Given n ∈ ℕ and a, b ∈ ℝ, assume 2 ≤ n and 0 < a and 0 < b and a^n = a + 1 and b^(2·n) = b + 3·a. Prove that if a_is_larger n then b < a else a < b.',
    },
    prelude: 'def a_is_larger : ℕ → Bool := fun _ ↦ true',
    statement: `∀ (n : ℕ) (hn : 2 ≤ n) (a b : ℝ) (ha : 0 < a) (hb : 0 < b) (han : a^n = a + 1) (hbn : b^(2 * n) = b + 3 * a),
  if a_is_larger n then b < a else a < b`,
    hint: {
      zh: '把 a 的 n 次幂代入第二个方程的左端，比较所得余量。',
      en: 'Evaluate the second equation at a using the first equation and compare the residual.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: David Renshaw
  {
    id: 'P900133',
    source: 'USAMO 1993 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '单位区间上函数的最优线性控制', en: 'An optimal linear bound on the unit interval' },
    description: {
      zh: '证明 IsLeast {c | ∀ f, valid f → ∀ x, f x ≤ c·x } min_c。',
      en: 'Prove that IsLeast {c | ∀ f, valid f → ∀ x, f x ≤ c·x } min_c.',
    },
    prelude: `def valid (f : Set.Icc (0 : ℝ) 1 → ℝ) : Prop :=
  (∀ x, 0 ≤ f x) ∧
  f 1 = 1 ∧
  ∀ x y, (h : x.val + y.val ∈ Set.Icc 0 1) → f x + f y ≤ f ⟨x.val + y.val, h⟩
def min_c : ℝ := 2`,
    statement: 'IsLeast {c | ∀ f, valid f → ∀ x, f x ≤ c * x } min_c',
    hint: {
      zh: '用相邻的二进分点夹住自变量，反复应用函数条件。',
      en: 'Bracket the argument with adjacent dyadic points and iterate the functional bounds.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900134',
    source: 'USAMO 1993 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '对数凹序列的平均值比较', en: 'Comparing means of a log-concave sequence' },
    description: {
      zh: '设 x : ℕ → ℝ，n ∈ ℕ。已知 ∀ n, 0 < x n，∀ n, x n·x (n + 2) ≤ x (n + 1)²，2 ≤ n。证明 a_avg x n·b_avg x (n − 1) ≥ a_avg x (n − 1)·b_avg x n。',
      en: 'Given x : ℕ → ℝ and n ∈ ℕ, assume ∀ n, 0 < x n and ∀ n, x n·x (n + 2) ≤ x (n + 1)² and 2 ≤ n. Prove that a_avg x n·b_avg x (n − 1) ≥ a_avg x (n − 1)·b_avg x n.',
    },
    prelude: `noncomputable def a_avg (x : ℕ → ℝ) (n : ℕ) : ℝ := (∑ i ∈ Finset.range (n + 1), x i) / (n + 1)
noncomputable def b_avg (x : ℕ → ℝ) (n : ℕ) : ℝ := (∑ i ∈ Finset.range n, x (i + 1)) / n`,
    statement: `∀ (x : ℕ → ℝ) (hx : ∀ n, 0 < x n) (h : ∀ n, x n * x (n + 2) ≤ x (n + 1) ^ 2) (n : ℕ) (hn : 2 ≤ n),
  a_avg x n * b_avg x (n - 1) ≥ a_avg x (n - 1) * b_avg x n`,
    hint: {
      zh: '先证相邻项之比单调，再将关于中点对称的两项配对。',
      en: 'Show that adjacent ratios decrease and pair terms symmetric about the midpoint.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900135',
    source: 'USAMO 1994 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '相邻部分和之间的完全平方数', en: 'A square between successive partial sums' },
    description: {
      zh: '设 a : ℕ → ℕ，n ∈ ℕ。已知 ∀ i, 0 < a i，∀ i, a i + 1 < a (i + 1)，1 ≤ n。证明 ∃ m : ℕ, (∑ i ∈ Finset.range n, a i) ≤ m² ∧ m² < ∑ i ∈ Finset.range (n + 1), a i。',
      en: 'Given a : ℕ → ℕ and n ∈ ℕ, assume ∀ i, 0 < a i and ∀ i, a i + 1 < a (i + 1) and 1 ≤ n. Prove ∃ m : ℕ, (∑ i ∈ Finset.range n, a i) ≤ m² ∧ m² < ∑ i ∈ Finset.range (n + 1), a i.',
    },
    statement: `∀ (a : ℕ → ℕ) (ha : ∀ i, 0 < a i) (h : ∀ i, a i + 1 < a (i + 1)) (n : ℕ) (hn : 1 ≤ n),
  ∃ m : ℕ, (∑ i ∈ Finset.range n, a i) ≤ m ^ 2 ∧ m ^ 2 < ∑ i ∈ Finset.range (n + 1), a i`,
    hint: {
      zh: '上界估计此前的部分和，再与连续两个平方的差比较。',
      en: 'Bound the preceding partial sum and compare with the gap between consecutive squares.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900136',
    source: 'USAMO 1994 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '循环序列局部操作的可达性', en: 'Reachability under local moves on a cycle' },
    description: {
      zh: '证明 if does_exist then ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m) else ¬ ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m)。',
      en: 'Prove that if does_exist then ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m) else ¬ ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m).',
    },
    prelude: `abbrev Val := ZMod 3
abbrev Config := ZMod 99 → Val
def initial : Config := fun i ↦
  if i.val = 98 then 2 else if i.val % 2 = 0 then 0 else 1
def targetPat (k : ℕ) : Val :=
  if k = 97 then 2 else if k = 98 then 1 else if k % 2 = 0 then 0 else 1
def target (m : ZMod 99) : Config := fun i ↦ targetPat (i - m).val
def Move (a b : Config) : Prop :=
  ∃ n v, v ≠ a n ∧ v ≠ a (n - 1) ∧ v ≠ a (n + 1) ∧ b = Function.update a n v
def does_exist : Bool := false`,
    statement:
      'if does_exist then ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m) else ¬ ∃ m : ZMod 99, Relation.ReflTransGen Move initial (target m)',
    hint: {
      zh: '给每个位置赋权，寻找每次局部操作都保持的量。',
      en: 'Weight the positions and seek a quantity preserved by every local move.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900137',
    source: 'USAMO 1994 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '部分和约束下的调和下界', en: 'A harmonic lower bound from partial sums' },
    description: {
      zh: '设 x : ℕ → ℝ，n ∈ ℕ。已知 ∀ i, 0 < x i，∀ n : ℕ, √(n : ℝ) ≤ ∑ i ∈ Finset.range n, x i，1 ≤ n。证明 (∑ i ∈ Finset.range n, (1 : ℝ)/(i + 1))/4 < ∑ i ∈ Finset.range n, (x i)²。',
      en: 'Given x : ℕ → ℝ and n ∈ ℕ, assume ∀ i, 0 < x i and ∀ n : ℕ, √(n : ℝ) ≤ ∑ i ∈ Finset.range n, x i and 1 ≤ n. Prove that (∑ i ∈ Finset.range n, (1 : ℝ)/(i + 1))/4 < ∑ i ∈ Finset.range n, (x i)².',
    },
    statement: `∀ (x : ℕ → ℝ) (_hx : ∀ i, 0 < x i) (h : ∀ n : ℕ, Real.sqrt (n : ℝ) ≤ ∑ i ∈ Finset.range n, x i) (n : ℕ) (hn : 1 ≤ n),
  (∑ i ∈ Finset.range n, (1 : ℝ) / (i + 1)) / 4 < ∑ i ∈ Finset.range n, (x i) ^ 2`,
    hint: {
      zh: '引入 √k−√(k−1) 作为比较序列，再用分部求和。',
      en: 'Compare with the differences √k−√(k−1) and use summation by parts.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900138',
    source: 'USAMO 1994 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '子集上的交错二项式和', en: 'Alternating binomial sums over subsets' },
    description: {
      zh: '设 S : Finset ℕ，m ∈ ℕ。已知 ∀ s ∈ S, 0 < s，∑ s ∈ S, s ≤ m。证明 ∑ U ∈ S.powerset, (-1 : ℤ)^U.card·((m − ∑ s ∈ U, s).choose S.card : ℤ) = ∏ s ∈ S, s。',
      en: 'Given S : Finset ℕ and m ∈ ℕ, assume ∀ s ∈ S, 0 < s and ∑ s ∈ S, s ≤ m. Prove that ∑ U ∈ S.powerset, (-1 : ℤ)^U.card·((m − ∑ s ∈ U, s).choose S.card : ℤ) = ∏ s ∈ S, s.',
    },
    statement: `∀ (S : Finset ℕ) (_hS : ∀ s ∈ S, 0 < s) (m : ℕ) (hm : ∑ s ∈ S, s ≤ m),
  ∑ U ∈ S.powerset, (-1 : ℤ) ^ U.card * ((m - ∑ s ∈ U, s).choose S.card : ℤ) = ∏ s ∈ S, s`,
    hint: {
      zh: '固定一个元素并配对含它和不含它的子集，用帕斯卡恒等式作差。',
      en: 'Pair subsets differing in one fixed element and take finite differences with Pascal’s identity.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900139',
    source: 'USAMO 1996 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '偶数角的加权正弦和', en: 'A weighted sum of sines at even degrees' },
    description: {
      zh: '证明 (1/(90:ℝ))·∑ n ∈ Finset.range 90, (2·(n+1))·sin ((2·(n+1))·π/180) = 1/tan (π/180)。',
      en: 'Prove that (1/(90:ℝ))·∑ n ∈ Finset.range 90, (2·(n+1))·sin ((2·(n+1))·π/180) = 1/tan (π/180).',
    },
    statement:
      '(1 / (90:ℝ)) * ∑ n ∈ Finset.range 90, (2 * (n+1)) * Real.sin ((2 * (n+1)) * Real.pi / 180) = 1 / Real.tan (Real.pi / 180)',
    hint: {
      zh: '先配对互补角，再用积化和差求剩下的正弦和。',
      en: 'Pair supplementary angles and use a product-to-sum identity on the remaining sines.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900140',
    source: 'USAMO 1996 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '子集和集合的分组覆盖', en: 'Covering a set of subset sums' },
    description: {
      zh: '设 S : Finset ℕ。已知 ∀ s ∈ S, 0 < s。证明 ∃ T : Fin S.card → Set ℕ, (∀ i, T i ⊆ SubsetSums S) ∧ (⋃ i, T i = SubsetSums S) ∧ ∀ i, ∀ a ∈ T i, ∀ b ∈ T i, a ≤ 2·b。',
      en: 'Given S : Finset ℕ, assume ∀ s ∈ S, 0 < s. Prove ∃ T : Fin S.card → Set ℕ, (∀ i, T i ⊆ SubsetSums S) ∧ (⋃ i, T i = SubsetSums S) ∧ ∀ i, ∀ a ∈ T i, ∀ b ∈ T i, a ≤ 2·b.',
    },
    prelude: `def SubsetSums (S : Finset ℕ) : Set ℕ :=
  {x | ∃ A : Finset ℕ, A ⊆ S ∧ A.Nonempty ∧ x = A.sum id}`,
    statement: `∀ (S : Finset ℕ) (hS : ∀ s ∈ S, 0 < s),
  ∃ T : Fin S.card → Set ℕ, (∀ i, T i ⊆ SubsetSums S) ∧ (⋃ i, T i = SubsetSums S) ∧ ∀ i, ∀ a ∈ T i, ∀ b ∈ T i, a ≤ 2 * b`,
    hint: {
      zh: '给原集合排序并写出前缀和，按相邻前缀和划分数轴。',
      en: 'Order the set and use consecutive prefix sums to divide the number line.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900141',
    source: 'USAMO 1996 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '禁止子串的两类二进制串计数', en: 'Counting binary strings avoiding patterns' },
    description: {
      zh: '设 n 为自然数。证明 Fintype.card {y : Fin (n + 1) → Bool // GoodB y} = 2·Fintype.card {x : Fin n → Bool // GoodA x}。',
      en: 'Let n be a natural number. Prove that Fintype.card {y : Fin (n + 1) → Bool // GoodB y} = 2·Fintype.card {x : Fin n → Bool // GoodA x}.',
    },
    prelude: `def sget {n : ℕ} (x : Fin n → Bool) (i : ℕ) : Bool :=
  if h : i < n then x ⟨i, h⟩ else false
abbrev GoodA {n : ℕ} (x : Fin n → Bool) : Prop :=
  ∀ i : Fin n, (i : ℕ) + 2 < n →
    ¬(sget x (i : ℕ) = false ∧ sget x ((i : ℕ) + 1) = true ∧ sget x ((i : ℕ) + 2) = false)
abbrev GoodB {n : ℕ} (y : Fin n → Bool) : Prop :=
  ∀ i : Fin n, (i : ℕ) + 3 < n →
    ¬((sget y (i : ℕ) = false ∧ sget y ((i : ℕ) + 1) = false ∧ sget y ((i : ℕ) + 2) = true ∧
        sget y ((i : ℕ) + 3) = true) ∨
      (sget y (i : ℕ) = true ∧ sget y ((i : ℕ) + 1) = true ∧ sget y ((i : ℕ) + 2) = false ∧
        sget y ((i : ℕ) + 3) = false))`,
    statement: `∀ (n : ℕ),
  Fintype.card {y : Fin (n + 1) → Bool // GoodB y} = 2 * Fintype.card {x : Fin n → Bool // GoodA x}`,
    hint: {
      zh: '记录相邻两位是否相同，再考虑恢复原串还需知道哪一位。',
      en: 'Record whether consecutive bits agree and identify the extra bit needed for reconstruction.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900142',
    source: 'USAMO 1997 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '在两个负进制点同时取指定值', en: 'A digit polynomial with prescribed values at two negative bases' },
    description: {
      zh: '设 n 为整数。证明 ∃! Q : ℤ[X], (∀ i, 0 ≤ Q.coeff i ∧ Q.coeff i ≤ 9) ∧ Q.eval (-2) = n ∧ Q.eval (-5) = n。',
      en: 'Let n be an integer. Prove ∃! Q : ℤ[X], (∀ i, 0 ≤ Q.coeff i ∧ Q.coeff i ≤ 9) ∧ Q.eval (-2) = n ∧ Q.eval (-5) = n.',
    },
    prelude: 'open Polynomial',
    statement: `∀ (n : ℤ),
  ∃! Q : ℤ[X], (∀ i, 0 ≤ Q.coeff i ∧ Q.coeff i ≤ 9) ∧ Q.eval (-2) = n ∧ Q.eval (-5) = n`,
    hint: {
      zh: '常数项同时由模 2 和模 5 的条件确定，去掉它后递推。',
      en: 'Determine the constant digit modulo two and five, strip it off and recurse.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900143',
    source: 'USAMO 1997 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '有限整数列的取整表示', en: 'Representing a finite sequence by floors' },
    description: {
      zh: '设 a : ℕ → ℕ。已知 ∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a i + a j ≤ a (i + j)，∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a (i + j) ≤ a i + a j + 1。证明 ∃ x : ℝ, ∀ n : ℕ, 1 ≤ n → n ≤ 1997 → (a n : ℤ) = ⌊(n : ℝ)·x⌋。',
      en: 'Given a : ℕ → ℕ, assume ∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a i + a j ≤ a (i + j) and ∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a (i + j) ≤ a i + a j + 1. Prove ∃ x : ℝ, ∀ n : ℕ, 1 ≤ n → n ≤ 1997 → (a n : ℤ) = ⌊(n : ℝ)·x⌋.',
    },
    statement: `∀ (a : ℕ → ℕ) (hlo : ∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a i + a j ≤ a (i + j)) (hhi : ∀ i j : ℕ, 1 ≤ i → 1 ≤ j → i + j ≤ 1997 → a (i + j) ≤ a i + a j + 1),
  ∃ x : ℝ, ∀ n : ℕ, 1 ≤ n → n ≤ 1997 → (a n : ℤ) = ⌊(n : ℝ) * x⌋`,
    hint: {
      zh: '把每个取整等式转成 x 所在的半开区间，证明这些区间有公共点。',
      en: 'Turn each floor constraint into a half-open interval for x and prove a common intersection.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900144',
    source: 'USAMO 1998 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '整数配对的绝对差之和的末位', en: 'The last digit of paired absolute differences' },
    description: {
      zh: '设 ab : Fin 2 → Fin 999 → Finset.Icc 1 1998。已知 (ab.uncurry).Bijective，∀ i : Fin 999, |(ab 0 i : ℤ) − (ab 1 i : ℤ)| = 1 ∨ |(ab 0 i : ℤ) − (ab 1 i : ℤ)| = 6。证明 (∑ i : Fin 999, |(ab 0 i : ℤ) − (ab 1 i : ℤ)|) % 10 = 9。',
      en: 'Given ab : Fin 2 → Fin 999 → Finset.Icc 1 1998, assume (ab.uncurry).Bijective and ∀ i : Fin 999, |(ab 0 i : ℤ) − (ab 1 i : ℤ)| = 1 ∨ |(ab 0 i : ℤ) − (ab 1 i : ℤ)| = 6. Prove that (∑ i : Fin 999, |(ab 0 i : ℤ) − (ab 1 i : ℤ)|) % 10 = 9.',
    },
    statement: `∀ (ab : Fin 2 → Fin 999 → Finset.Icc 1 1998) (hab : (ab.uncurry).Bijective) (habd : ∀ i : Fin 999, |(ab 0 i : ℤ) - (ab 1 i : ℤ)| = 1 ∨ |(ab 0 i : ℤ) - (ab 1 i : ℤ)| = 6),
  (∑ i : Fin 999, |(ab 0 i : ℤ) - (ab 1 i : ℤ)|) % 10 = 9`,
    hint: {
      zh: '先模 5 求和，再由所有整数的总和确定奇偶性。',
      en: 'Work modulo five first and obtain parity from the sum of all entries.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900145',
    source: 'USAMO 1998 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.trigonometry,
    title: { zh: '正切差角约束下的乘积下界', en: 'Bounding a tangent product from shifted angles' },
    description: {
      zh: '设 n ∈ ℕ，a : ℕ → ℝ。已知 ∀ i ∈ Finset.range (n + 1), a i ∈ Set.Ioo 0 (π/2)，n − 1 ≤ ∑ i ∈ Finset.range (n + 1), tan (a i − (π/4))。证明 n^(n + 1) ≤ ∏ i ∈ Finset.range (n + 1), tan (a i)。',
      en: 'Given n ∈ ℕ and a : ℕ → ℝ, assume ∀ i ∈ Finset.range (n + 1), a i ∈ Set.Ioo 0 (π/2) and n − 1 ≤ ∑ i ∈ Finset.range (n + 1), tan (a i − (π/4)). Prove that n^(n + 1) ≤ ∏ i ∈ Finset.range (n + 1), tan (a i).',
    },
    statement: `∀ (n : ℕ) (a : ℕ → ℝ) (ha : ∀ i ∈ Finset.range (n + 1), a i ∈ Set.Ioo 0 (Real.pi / 2)) (hs : n - 1 ≤ ∑ i ∈ Finset.range (n + 1), Real.tan (a i - (Real.pi / 4))),
  n ^ (n + 1) ≤ ∏ i ∈ Finset.range (n + 1), Real.tan (a i)`,
    hint: {
      zh: '把 tan(a−π/4) 表成 tan a 的分式，转化求和限制。',
      en: 'Express tan(a−π/4) as a fraction in tan a and transform the sum constraint.',
    },
  },
  // Copyright (c) 2023 The Compfiles Contributors. All rights reserved. Authors: David Renshaw
  {
    id: 'P900146',
    source: 'USAMO 1998 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '差的平方整除积的整数集合', en: 'Sets where squared differences divide products' },
    description: {
      zh: '设 n 为自然数。已知 2 ≤ n。证明 ∃ S : Finset ℤ, S.card = n ∧ ∀ a ∈ S, ∀ b ∈ S, a ≠ b → (a − b)² ∣ a·b。',
      en: 'Let n be a natural number. Assume 2 ≤ n. Prove ∃ S : Finset ℤ, S.card = n ∧ ∀ a ∈ S, ∀ b ∈ S, a ≠ b → (a − b)² ∣ a·b.',
    },
    statement: `∀ (n : ℕ) (_hn : 2 ≤ n),
  ∃ S : Finset ℤ, S.card = n ∧ ∀ a ∈ S, ∀ b ∈ S, a ≠ b → (a - b)^2 ∣ a * b`,
    hint: {
      zh: '归纳加入新元素前，先对旧集合统一缩放或平移。',
      en: 'Before adjoining a new element, look for a common scaling or translation of the old set.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900147',
    source: 'USAMO 1999 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '连通支配集覆盖方格棋盘', en: 'Connected domination of a square grid' },
    description: {
      zh: '设 n ∈ ℕ，c : Finset (checkerboard n)。已知 ∀ x : checkerboard n, x ∈ c ∨ (∃ y ∈ c, adjacent x y)，∀ x ∈ c, ∀ y ∈ c, ∃ p : List (checkerboard n), (∀ z, z ∈ p → z ∈ c) ∧ List.IsChain adjacent p ∧ List.head? p = x ∧ List.getLast? p = y。证明 n² ≤ c.card·3 + 2。',
      en: 'Given n ∈ ℕ and c : Finset (checkerboard n), assume ∀ x : checkerboard n, x ∈ c ∨ (∃ y ∈ c, adjacent x y) and ∀ x ∈ c, ∀ y ∈ c, ∃ p : List (checkerboard n), (∀ z, z ∈ p → z ∈ c) ∧ List.IsChain adjacent p ∧ List.head? p = x ∧ List.getLast? p = y. Prove that n² ≤ c.card·3 + 2.',
    },
    prelude: `def checkerboard (n : ℕ) := Fin n × Fin n
def adjacent {n : ℕ} : checkerboard n → checkerboard n → Prop
| ⟨a1, a2⟩, ⟨b1, b2⟩ =>
  (a1.val = b1.val ∧ a2.val = b2.val + 1) ∨
  (a1.val = b1.val ∧ a2.val + 1 = b2.val) ∨
  (a2.val = b2.val ∧ a1.val = b1.val + 1) ∨
  (a2.val = b2.val ∧ a1.val + 1 = b1.val )`,
    statement: `∀ (n : ℕ) (c : Finset (checkerboard n)) (ha : ∀ x : checkerboard n, x ∈ c ∨ (∃ y ∈ c, adjacent x y)) (hb : ∀ x ∈ c, ∀ y ∈ c, ∃ p : List (checkerboard n), (∀ z, z ∈ p → z ∈ c) ∧ List.IsChain adjacent p ∧ List.head? p = x ∧ List.getLast? p = y),
  n^2 ≤ c.card * 3 + 2`,
    hint: {
      zh: '从一个已选格开始沿连通路径扩张，估计每次新增覆盖的格数。',
      en: 'Grow the selected region along connecting paths and bound new coverage at each step.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900148',
    source: 'USAMO 1999 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '一阶与二阶矩强制的大分量', en: 'A large coordinate forced by two moments' },
    description: {
      zh: '设 n ∈ ℕ，a : Fin n → ℝ。已知 3 < n，(n : ℝ) ≤ ∑ i, a i，(n : ℝ)² ≤ ∑ i, (a i)²。证明 ∃ i, 2 ≤ a i。',
      en: 'Given n ∈ ℕ and a : Fin n → ℝ, assume 3 < n and (n : ℝ) ≤ ∑ i, a i and (n : ℝ)² ≤ ∑ i, (a i)². Prove ∃ i, 2 ≤ a i.',
    },
    statement: `∀ (n : ℕ) (hn : 3 < n) (a : Fin n → ℝ) (hsum : (n : ℝ) ≤ ∑ i, a i) (hsq : (n : ℝ) ^ 2 ≤ ∑ i, (a i) ^ 2),
  ∃ i, 2 ≤ a i`,
    hint: {
      zh: '假设所有数都小于二，考察 2−aᵢ 的和与平方和。',
      en: 'Assume each entry is below two and compare the sum and squared sum of 2−aᵢ.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900149',
    source: 'USAMO 2000 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '带绝对距离惩罚的中点凸性', en: 'Midpoint convexity with a distance penalty' },
    description: {
      zh: '证明 ¬∃ f : ℝ → ℝ, ∀ x y : ℝ, f ((x + y)/2) + |x − y| ≤ (f x + f y)/2。',
      en: 'Prove ¬∃ f : ℝ → ℝ, ∀ x y : ℝ, f ((x + y)/2) + |x − y| ≤ (f x + f y)/2.',
    },
    statement: '¬∃ f : ℝ → ℝ, ∀ x y : ℝ, f ((x + y) / 2) + |x - y| ≤ (f x + f y) / 2',
    hint: {
      zh: '在等距分点反复应用中点条件，跟踪相邻割线斜率的增量。',
      en: 'Iterate the midpoint condition on a uniform grid and track increments of secant slopes.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900150',
    source: 'USAMO 2000 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '棋盘上轴平行直角三角形的阈值', en: 'Forcing an axis-aligned right triangle on a board' },
    description: {
      zh: '证明 IsLeast {n : ℕ | ∀ S : Finset (Fin 1000 × Fin 1000), S.card = n → ¬Good S} smallestN。',
      en: 'Prove that IsLeast {n : ℕ | ∀ S : Finset (Fin 1000 × Fin 1000), S.card = n → ¬Good S} smallestN.',
    },
    prelude: `def Good {m n : ℕ} (S : Finset (Fin m × Fin n)) : Prop :=
  ∀ x ∈ S, ∀ y ∈ S, ∀ z ∈ S, x ≠ y → y ≠ z → x ≠ z →
    ¬((x.1 = y.1 ∨ x.1 = z.1 ∨ y.1 = z.1) ∧ (x.2 = y.2 ∨ x.2 = z.2 ∨ y.2 = z.2))
def smallestN : ℕ := 1999`,
    statement: 'IsLeast {n : ℕ | ∀ S : Finset (Fin 1000 × Fin 1000), S.card = n → ¬Good S} smallestN',
    hint: {
      zh: '若一行中有多个着色格，考察这些格所在列还能否再着色。',
      en: 'When a row contains several colored squares, inspect the other squares in their columns.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900151',
    source: 'USAMO 2000 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '外切圆链的六步闭合', en: 'Closure of a tangent circle chain in six steps' },
    description: {
      zh: '设 A : ZMod 3 → EuclideanSpace ℝ (Fin 2)，ω : Fin 7 → Circle。已知 AffineIndependent ℝ ![A 0, A 1, A 2]，∀ i, i < 6 → ExternallyTangent (ω i) (ω (i + 1))，∀ i : Fin 7, (A i ∈ ω i ∧ A (i + 1) ∈ ω i)。证明 ω 0 = ω 6。',
      en: 'Given A : ZMod 3 → EuclideanSpace ℝ (Fin 2) and ω : Fin 7 → Circle, assume AffineIndependent ℝ ![A 0, A 1, A 2] and ∀ i, i < 6 → ExternallyTangent (ω i) (ω (i + 1)) and ∀ i : Fin 7, (A i ∈ ω i ∧ A (i + 1) ∈ ω i). Prove that ω 0 = ω 6.',
    },
    prelude: `abbrev Circle := EuclideanGeometry.Sphere (EuclideanSpace ℝ (Fin 2))
def ExternallyTangent (c1 c2 : Circle) : Prop :=
  dist c1.center c2.center = c1.radius + c2.radius`,
    statement: `∀ (A : ZMod 3 → EuclideanSpace ℝ (Fin 2)) (hABC : AffineIndependent ℝ ![A 0, A 1, A 2]) (ω : Fin 7 → Circle) (hTangent : ∀ i, i < 6 → ExternallyTangent (ω i) (ω (i + 1))) (hA : ∀ i : Fin 7, (A i ∈ ω i ∧ A (i + 1) ∈ ω i)),
  ω 0 = ω 6`,
    hint: {
      zh: '写出沿每条边由前一个圆确定下一个圆的递推关系。',
      en: 'Express each successive circle from its predecessor along the corresponding side.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900152',
    source: 'USAMO 2003 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '仅含奇数位的五幂倍数', en: 'A multiple of a power of five with odd digits' },
    description: {
      zh: '设 n 为自然数。证明 ∃ m, (Nat.digits 10 m).length = n ∧ 5^n ∣ m ∧ (Nat.digits 10 m).all (Odd ·)。',
      en: 'Let n be a natural number. Prove ∃ m, (Nat.digits 10 m).length = n ∧ 5^n ∣ m ∧ (Nat.digits 10 m).all (Odd ·).',
    },
    statement: `∀ (n : ℕ),
  ∃ m, (Nat.digits 10 m).length = n ∧ 5^n ∣ m ∧ (Nat.digits 10 m).all (Odd ·)`,
    hint: {
      zh: '从低位向高位选数字，每一步再多满足一个因子 5。',
      en: 'Choose digits from right to left, lifting divisibility by one power of five at a time.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Evan Chen
  {
    id: 'P900153',
    source: 'USAMO 2003 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '三个加权平方分式之和', en: 'A sum of three weighted quadratic ratios' },
    description: {
      zh: '设 a、b、c 为正实数。证明 (2·a+b+c)²/(2·a²+(b+c)²) + (2·b+c+a)²/(2·b²+(c+a)²) + (2·c+a+b)²/(2·c²+(a+b)²) ≤ 8。',
      en: 'Let a, b and c be positive real numbers. Prove that (2·a+b+c)²/(2·a²+(b+c)²) + (2·b+c+a)²/(2·b²+(c+a)²) + (2·c+a+b)²/(2·c²+(a+b)²) ≤ 8.',
    },
    statement: `∀ {a b c : ℝ} (ha : 0 < a) (hb : 0 < b) (hc : 0 < c),
  (2*a+b+c)^2/(2*a^2+(b+c)^2) + (2*b+c+a)^2/(2*b^2+(c+a)^2) + (2*c+a+b)^2/(2*c^2+(a+b)^2) ≤ 8`,
    hint: {
      zh: '比较每个分式与常数加上线性分式的差，尝试配成平方。',
      en: 'Compare each summand to a constant plus a linear fraction and look for a square remainder.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900154',
    source: 'USAMO 2004 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '最大公因数与整数集合的封闭性', en: 'Closure of an integer set and a gcd condition' },
    description: {
      zh: '设 n ∈ ℕ，a : Fin n → ℤ，S : Set ℤ。已知 Finset.univ.gcd a = 1，∀ i, a i ∈ S，∀ i j, a i − a j ∈ S，∀ x y : ℤ, x ∈ S → y ∈ S → x + y ∈ S → x − y ∈ S。证明 S = Set.univ。',
      en: 'Given n ∈ ℕ and a : Fin n → ℤ and S : Set ℤ, assume Finset.univ.gcd a = 1 and ∀ i, a i ∈ S and ∀ i j, a i − a j ∈ S and ∀ x y : ℤ, x ∈ S → y ∈ S → x + y ∈ S → x − y ∈ S. Prove that S = Set.univ.',
    },
    statement: `∀ {n : ℕ} (a : Fin n → ℤ) (S : Set ℤ) (hgcd : Finset.univ.gcd a = 1) (ha : ∀ i, a i ∈ S) (hdiff : ∀ i j, a i - a j ∈ S) (hcond : ∀ x y : ℤ, x ∈ S → y ∈ S → x + y ∈ S → x - y ∈ S),
  S = Set.univ`,
    hint: {
      zh: '先导出对取负和加法的封闭性，再用贝祖等式。',
      en: 'Derive closure under negation and addition before using Bézout’s identity.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Evan Chen
  {
    id: 'P900155',
    source: 'USAMO 2004 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '五次多项式乘积的立方下界', en: 'A cubic lower bound for a product of quintics' },
    description: {
      zh: '设 a、b、c 为正实数。证明 (a + b + c)³ ≤ (a⁵ − a² + 3)·(b⁵ − b² + 3)·(c⁵ − c² + 3)。',
      en: 'Let a, b and c be positive real numbers. Prove that (a + b + c)³ ≤ (a⁵ − a² + 3)·(b⁵ − b² + 3)·(c⁵ − c² + 3).',
    },
    statement: `∀ {a b c : ℝ} (ha : 0 < a) (hb : 0 < b) (hc : 0 < c),
  (a + b + c) ^ 3 ≤ (a^5 - a^2 + 3) * (b^5 - b^2 + 3) * (c^5 - c^2 + 3)`,
    hint: {
      zh: '先证明单变量五次式的比较不等式，再用赫尔德不等式合并。',
      en: 'First bound the quintic in one variable, then combine the bounds with Hölder’s inequality.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900156',
    source: 'USAMO 2005 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '让相邻因子有公共素因子的圆排列', en: 'Circular orders of divisors with shared factors' },
    description: {
      zh: '设 n 为自然数。已知 1 < n，¬ n.Prime。证明 GoodCircle n ↔ n ∈ SolutionSet。',
      en: 'Let n be a natural number. Assume 1 < n and ¬ n.Prime. Prove that GoodCircle n ↔ n ∈ SolutionSet.',
    },
    prelude: `def R (a b : ℕ) : Prop := ¬ Nat.Coprime a b
def GoodCircle (n : ℕ) : Prop :=
  ∃ l : List ℕ, l.Nodup ∧ l ≠ [] ∧
    (∀ d : ℕ, d ∈ l ↔ d ∣ n ∧ 1 < d) ∧
    l.IsChain R ∧
    ∀ a ∈ l.getLast?, ∀ b ∈ l.head?, R a b
def SolutionSet : Set ℕ :=
  {n | 1 < n ∧ ¬ n.Prime ∧ ¬ ∃ p q : ℕ, p.Prime ∧ q.Prime ∧ p ≠ q ∧ n = p * q}`,
    statement: `∀ (n : ℕ) (hn : 1 < n) (hnp : ¬ n.Prime),
  GoodCircle n ↔ n ∈ SolutionSet`,
    hint: {
      zh: '把含同一素因子的数排成块，再用含多个素因子的数连接各块。',
      en: 'Group divisors sharing a prime and connect groups with divisors containing several primes.',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved. Authors: David Renshaw
  {
    id: 'P900157',
    source: 'USAMO 2005 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '含巨幂的整系数方程组无解', en: 'An integral system with a large prime-power factor' },
    description: {
      zh: '证明 ¬∃ (x y z : ℤ), x⁶ + x³ + x³·y + y = 147¹⁵⁷ ∧ x³ + x³·y + y² + y + z⁹ = 157¹⁴⁷。',
      en: 'Prove ¬∃ (x y z : ℤ), x⁶ + x³ + x³·y + y = 147¹⁵⁷ ∧ x³ + x³·y + y² + y + z⁹ = 157¹⁴⁷.',
    },
    statement: '¬∃ (x y z : ℤ), x^6 + x^3 + x^3 * y + y = 147^157 ∧ x^3 + x^3 * y + y^2 + y + z^9 = 157^147',
    hint: {
      zh: '先将第一式左侧分解成两个含 x³ 的因子，再研究它们的公因数。',
      en: 'Factor the first left side into two expressions in x³ and examine their common divisors.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900158',
    source: 'USAMO 2006 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '固定大小子集和的极值门槛', en: 'A threshold for fixed-size subset sums' },
    description: {
      zh: '设 k 为正自然数。证明 IsLeast {N : ℕ | ∃ s : Finset ℕ, s.card = 2·k + 1 ∧ (∀ x ∈ s, 0 < x) ∧ N < ∑ x ∈ s, x ∧ ∀ t ⊆ s, t.card = k → 2·∑ x ∈ t, x ≤ N} (solution k)。',
      en: 'Let k be a positive natural number. Prove that IsLeast {N : ℕ | ∃ s : Finset ℕ, s.card = 2·k + 1 ∧ (∀ x ∈ s, 0 < x) ∧ N < ∑ x ∈ s, x ∧ ∀ t ⊆ s, t.card = k → 2·∑ x ∈ t, x ≤ N} (solution k).',
    },
    prelude: 'def solution : ℕ → ℕ := fun k ↦ 2 * k ^ 3 + 3 * k ^ 2 + 3 * k',
    statement: `∀ (k : ℕ) (hk : 0 < k),
  IsLeast {N : ℕ | ∃ s : Finset ℕ, s.card = 2 * k + 1 ∧ (∀ x ∈ s, 0 < x) ∧ N < ∑ x ∈ s, x ∧ ∀ t ⊆ s, t.card = k → 2 * ∑ x ∈ t, x ≤ N} (solution k)`,
    hint: {
      zh: '对元素排序，将最大的 k 项与最小的 k 项逐项比较。',
      en: 'Order the entries and compare the largest k with the smallest k term by term.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900159',
    source: 'USAMO 2007 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '同色且两两不交的子集族', en: 'Disjoint subsets of one color' },
    description: {
      zh: '设 n ∈ ℕ，α : Type，[DecidableEq α]，S : Finset α，col : Finset α → Bool。已知 0 < n，S.card = n² + n − 1。证明 ∃ F : Finset (Finset α), n ≤ F.card ∧ (∀ A ∈ F, A ⊆ S ∧ A.card = n) ∧ (F : Set (Finset α)).PairwiseDisjoint id ∧ ∃ b : Bool, ∀ A ∈ F, col A = b。',
      en: 'Given n ∈ ℕ and α : Type and [DecidableEq α] and S : Finset α and col : Finset α → Bool, assume 0 < n and S.card = n² + n − 1. Prove ∃ F : Finset (Finset α), n ≤ F.card ∧ (∀ A ∈ F, A ⊆ S ∧ A.card = n) ∧ (F : Set (Finset α)).PairwiseDisjoint id ∧ ∃ b : Bool, ∀ A ∈ F, col A = b.',
    },
    statement: `∀ (n : ℕ) (hn : 0 < n) {α : Type} [DecidableEq α] (S : Finset α) (hS : S.card = n ^ 2 + n - 1) (col : Finset α → Bool),
  ∃ F : Finset (Finset α), n ≤ F.card ∧ (∀ A ∈ F, A ⊆ S ∧ A.card = n) ∧ (F : Set (Finset α)).PairwiseDisjoint id ∧ ∃ b : Bool, ∀ A ∈ F, col A = b`,
    hint: {
      zh: '先找尽可能多的不交同色集，再研究未覆盖的元素能否补出新的一组。',
      en: 'Take a maximal disjoint monochromatic family and study the elements it leaves unused.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Evan Chen
  {
    id: 'P900160',
    source: 'USAMO 2008 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两两互素因子的递推构造', en: 'Building pairwise coprime factors recursively' },
    description: {
      zh: '设 n 为正自然数。证明 ∃ k : Fin (n + 1) → ℕ, (∀ i, 1 < k i) ∧ (∀ i j, i ≠ j → Nat.Coprime (k i) (k j)) ∧ ∃ m, ∏ i : Fin (n + 1), k i = 1 + m·(m + 1)。',
      en: 'Let n be a positive natural number. Prove ∃ k : Fin (n + 1) → ℕ, (∀ i, 1 < k i) ∧ (∀ i j, i ≠ j → Nat.Coprime (k i) (k j)) ∧ ∃ m, ∏ i : Fin (n + 1), k i = 1 + m·(m + 1).',
    },
    statement: `∀ (n : ℕ) (_hn : 0 < n),
  ∃ k : Fin (n + 1) → ℕ, (∀ i, 1 < k i) ∧ (∀ i j, i ≠ j → Nat.Coprime (k i) (k j)) ∧ ∃ m, ∏ i : Fin (n + 1), k i = 1 + m * (m + 1)`,
    hint: {
      zh: '先寻找把 x(x+1)+1 嵌入更大同形整数的多项式恒等式。',
      en: 'Seek a polynomial identity embedding x(x+1)+1 as a factor of a larger number of the same form.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900161',
    source: 'USAMO 2009 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '两个有理数列差值的统一缩放', en: 'A common scale for rational differences' },
    description: {
      zh: '设 s t : ℕ → ℚ。已知 ¬ ∀ i j, s i = s j，¬ ∀ i j, t i = t j，∀ i j, ∃ k : ℤ, (s i − s j)·(t i − t j) = k。证明 ∃ r : ℚ, r ≠ 0 ∧ (∀ i j, ∃ k : ℤ, (s i − s j)·r = k) ∧ ∀ i j, ∃ k : ℤ, (t i − t j)/r = k。',
      en: 'Given s t : ℕ → ℚ, assume ¬ ∀ i j, s i = s j and ¬ ∀ i j, t i = t j and ∀ i j, ∃ k : ℤ, (s i − s j)·(t i − t j) = k. Prove ∃ r : ℚ, r ≠ 0 ∧ (∀ i j, ∃ k : ℤ, (s i − s j)·r = k) ∧ ∀ i j, ∃ k : ℤ, (t i − t j)/r = k.',
    },
    statement: `∀ (s t : ℕ → ℚ) (hs : ¬ ∀ i j, s i = s j) (ht : ¬ ∀ i j, t i = t j) (h : ∀ i j, ∃ k : ℤ, (s i - s j) * (t i - t j) = k),
  ∃ r : ℚ, r ≠ 0 ∧ (∀ i j, ∃ k : ℤ, (s i - s j) * r = k) ∧ ∀ i j, ∃ k : ℤ, (t i - t j) / r = k`,
    hint: {
      zh: '在每个数列中固定一对不等的值，用非零差约束另一列的分母。',
      en: 'Fix a nonzero difference in each sequence to restrict denominators in the other.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900162',
    source: 'USAMO 2010 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '两两乘积约束下的总乘积极值', en: 'Maximizing a product under pairwise bounds' },
    description: {
      zh: '证明 IsGreatest {x : ℝ | ∃ a : ℕ → ℝ, (∀ i, i < 2010 → 0 < a i) ∧ (∀ i j : ℕ, i < j → j < 2010 → a i·a j ≤ (i : ℝ) + 1 + ((j : ℝ) + 1)) ∧ x = ∏ i ∈ Finset.range 2010, a i} answer。',
      en: 'Prove that IsGreatest {x : ℝ | ∃ a : ℕ → ℝ, (∀ i, i < 2010 → 0 < a i) ∧ (∀ i j : ℕ, i < j → j < 2010 → a i·a j ≤ (i : ℝ) + 1 + ((j : ℝ) + 1)) ∧ x = ∏ i ∈ Finset.range 2010, a i} answer.',
    },
    prelude: 'def answer : ℝ := ∏ k ∈ Finset.range 1005, (4 * k + 3)',
    statement:
      'IsGreatest {x : ℝ | ∃ a : ℕ → ℝ, (∀ i, i < 2010 → 0 < a i) ∧ (∀ i j : ℕ, i < j → j < 2010 → a i * a j ≤ (i : ℝ) + 1 + ((j : ℝ) + 1)) ∧ x = ∏ i ∈ Finset.range 2010, a i} answer',
    hint: {
      zh: '先将相邻下标两两配对求上界，再构造等号情形。',
      en: 'Pair consecutive indices for an upper bound, then construct the equality case.',
    },
  },
  // Copyright (c) 2026 pacmanboss256. All rights reserved. Authors: Pacmanboss256, Kimi K3
  {
    id: 'P900163',
    source: 'USAMO 2010 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '筛选调和和的分母整除性', en: 'Denominators of a filtered harmonic sum' },
    description: {
      zh: '设 p, q ∈ ℕ，m, n ∈ ℤ。已知 Nat.Prime p，Odd p，q = (3·p-5)/2，n ≠ 0，(1 : ℚ)/p − 2·(∑ k ∈ (Finset.Icc 2 q).filter (fun k ↦ k % 3 = 2), (1 : ℚ)/(k·(k+1)·(k+2))) = (m : ℚ)/(n : ℚ)。证明 (p : ℤ) ∣ (m − n)。',
      en: 'Given p, q ∈ ℕ and m, n ∈ ℤ, assume Nat.Prime p and Odd p and q = (3·p-5)/2 and n ≠ 0 and (1 : ℚ)/p − 2·(∑ k ∈ (Finset.Icc 2 q).filter (fun k ↦ k % 3 = 2), (1 : ℚ)/(k·(k+1)·(k+2))) = (m : ℚ)/(n : ℚ). Prove that (p : ℤ) ∣ (m − n).',
    },
    prelude: 'open Finset',
    statement: `∀ (p q : ℕ) (hpp : Nat.Prime p) (hpo : Odd p) (hq : q = (3*p-5)/2),
  ∀ (m n : ℤ), n ≠ 0 → (1 : ℚ)/p - 2 * (∑ k ∈ (Finset.Icc 2 q).filter (fun k ↦ k % 3 = 2), (1 : ℚ)/(k*(k+1)*(k+2))) = (m : ℚ)/(n : ℚ) → (p : ℤ) ∣ (m - n)`,
    hint: {
      zh: '把下标按模 3 的剩余类分组，通分时单独保留含 p 的项。',
      en: 'Group indices modulo three and isolate terms with a factor p in the denominator.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900164',
    source: 'USAMO 2011 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '五边形转移游戏中的唯一终点', en: 'A unique winning vertex in a pentagon game' },
    description: {
      zh: '设 a : Config。已知 ∑ i, a i = 2011。证明 ∃! v, WinAt a v。',
      en: 'Given a : Config, assume ∑ i, a i = 2011. Prove ∃! v, WinAt a v.',
    },
    prelude: `abbrev Config := ZMod 5 → ℤ
def Reachable (a b : Config) : Prop :=
  ∃ x : ZMod 5 → ℤ, ∀ i, b i = a i + 2 * x i - x (i + 2) - x (i + 3)
def WinAt (a : Config) (v : ZMod 5) : Prop :=
  Reachable a (Pi.single v 2011)
def invariant (a : Config) : ZMod 5 := ∑ i, i * (a i : ZMod 5)`,
    statement: `∀ (a : Config) (hsum : ∑ i, a i = 2011),
  ∃! v, WinAt a v`,
    hint: {
      zh: '除顶点值总和外，再考虑按顶点编号加权的和模 5。',
      en: 'In addition to the total, examine the index-weighted sum modulo five.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900165',
    source: 'USAMO 2012 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '有界边长比与锐角三角形', en: 'Forcing an acute triangle from a bounded ratio' },
    description: {
      zh: '设 n 为自然数。证明 3 ≤ n ∧ IsGood n ↔ n ∈ solution_set。',
      en: 'Let n be a natural number. Prove that 3 ≤ n ∧ IsGood n ↔ n ∈ solution_set.',
    },
    prelude: `def IsAcuteTriple (x y z : ℝ) : Prop :=
  x + y > z ∧ y + z > x ∧ z + x > y ∧
  x ^ 2 + y ^ 2 > z ^ 2 ∧ y ^ 2 + z ^ 2 > x ^ 2 ∧ z ^ 2 + x ^ 2 > y ^ 2
def IsGood (n : ℕ) : Prop :=
  ∀ a : Fin n → ℝ,
    (∀ i, 0 < a i) →
    (∀ i j, a i ≤ (n : ℝ) * a j) →
    ∃ i j k, i ≠ j ∧ j ≠ k ∧ k ≠ i ∧ IsAcuteTriple (a i) (a j) (a k)
def solution_set : Set ℕ := {n | 13 ≤ n}`,
    statement: `∀ (n : ℕ),
  3 ≤ n ∧ IsGood n ↔ n ∈ solution_set`,
    hint: {
      zh: '若任意三项都不合要求，排序后考察相邻三项平方的递推下界。',
      en: 'Assuming no valid triple, order the entries and derive a recurrence for consecutive squares.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900166',
    source: 'USAMO 2012 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '圆周染色与旋转后的三点集', en: 'Rotating triples in a circular coloring' },
    description: {
      zh: '设 color : ZMod 432 → Fin 4。已知 ∀ i, (Finset.univ.filter fun x => color x = i).card = 108。证明 ∃ (U : Finset (ZMod 432)) (t₁ t₂ t₃ : ZMod 432), U.card = 3 ∧ (∀ x ∈ U, color x = 0) ∧ (∀ x ∈ U, color (x + t₁) = 1) ∧ (∀ x ∈ U, color (x + t₂) = 2) ∧ (∀ x ∈ U, color (x + t₃) = 3) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₁) (y + t₁)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₂) (y + t₂)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₃) (y + t₃))。',
      en: 'Given color : ZMod 432 → Fin 4, assume ∀ i, (Finset.univ.filter fun x => color x = i).card = 108. Prove ∃ (U : Finset (ZMod 432)) (t₁ t₂ t₃ : ZMod 432), U.card = 3 ∧ (∀ x ∈ U, color x = 0) ∧ (∀ x ∈ U, color (x + t₁) = 1) ∧ (∀ x ∈ U, color (x + t₂) = 2) ∧ (∀ x ∈ U, color (x + t₃) = 3) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₁) (y + t₁)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₂) (y + t₂)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₃) (y + t₃)).',
    },
    prelude: 'def arcDist (x y : ZMod 432) : ℕ := min (x - y).val (y - x).val',
    statement: `∀ (color : ZMod 432 → Fin 4) (hcolor : ∀ i, (Finset.univ.filter fun x => color x = i).card = 108),
  ∃ (U : Finset (ZMod 432)) (t₁ t₂ t₃ : ZMod 432), U.card = 3 ∧ (∀ x ∈ U, color x = 0) ∧ (∀ x ∈ U, color (x + t₁) = 1) ∧ (∀ x ∈ U, color (x + t₂) = 2) ∧ (∀ x ∈ U, color (x + t₃) = 3) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₁) (y + t₁)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₂) (y + t₂)) ∧ (∀ x ∈ U, ∀ y ∈ U, arcDist x y = arcDist (x + t₃) (y + t₃))`,
    hint: {
      zh: '固定一个三点集，用旋转保持弧距的性质比较平移后的色类。',
      en: 'Fix a triple and use the invariance of circular distances under rotations.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900167',
    source: 'USAMO 2012 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '保持阶乘与整除关系的函数', en: 'A function preserving factorials and divisibility' },
    description: {
      zh: '设 f : ℕ → ℕ。证明 f ∈ solution_set ↔ IsSolution f。',
      en: 'Given f : ℕ → ℕ, prove that f ∈ solution_set ↔ IsSolution f.',
    },
    prelude: `open Nat
def IsSolution (f : ℕ → ℕ) : Prop :=
  (∀ n, 0 < n → 0 < f n) ∧
    (∀ n, 0 < n → f (n !) = (f n)!) ∧
      ∀ (m n : ℕ), 0 < m → 0 < n → m ≠ n → (m : ℤ) - n ∣ (f m : ℤ) - f n
def solution_set : Set (ℕ → ℕ) :=
  { f | (∀ n, 0 < n → f n = 1) ∨ (∀ n, 0 < n → f n = 2) ∨ (∀ n, 0 < n → f n = n) }`,
    statement: `∀ (f : ℕ → ℕ),
  f ∈ solution_set ↔ IsSolution f`,
    hint: {
      zh: '从 1 和 2 的阶乘关系出发，再比较相隔 n! 的函数值。',
      en: 'Start with factorials of one and two, then compare values at inputs separated by n!.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900168',
    source: 'USAMO 2013 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '圆周游走计数的递推关系', en: 'Counting walks around a circle' },
    description: {
      zh: '设 n 为自然数。已知 4 ≤ n。证明 a (n − 1) + a n = 2^n。',
      en: 'Let n be a natural number. Assume 4 ≤ n. Prove that a (n − 1) + a n = 2^n.',
    },
    prelude: `def Move (p : ℕ → Bool) (i d : ℕ) : Prop :=
  p i = true ∧ p (i + d) = true ∧ (d = 1 ∨ d = 2 ∧ p (i + 1) = false)
def ValidWalk (n : ℕ) (p : ℕ → Bool) : Prop :=
  p 0 = true ∧ p (2*n) = true ∧ (∀ i, 2*n < i → p i = false) ∧
  (∀ i < 2*n, p i = true → ∃ d, Move p i d) ∧
  ∀ i j d, i < j → i % n = j % n → Move p i d → ¬ Move p j d
noncomputable def a (n : ℕ) : ℕ := Nat.card {p // ValidWalk n p}`,
    statement: `∀ (n : ℕ) (hn : 4 ≤ n),
  a (n - 1) + a n = 2 ^ n`,
    hint: {
      zh: '把每一步编码为两种方向，按访问情况拆分所有编码。',
      en: 'Encode the two directions by bits and partition the encodings by the vertices visited.',
    },
  },
  // Copyright (c) 2026. All rights reserved. Authors: Kimi K3
  {
    id: 'P900169',
    source: 'USAMO 2013 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '三个根式的最小值约束', en: 'Constraints on the minimum of three radicals' },
    description: {
      zh: '设 x、y、z 为实数。证明 1 ≤ x ∧ 1 ≤ y ∧ 1 ≤ z ∧ min (min (√(x + x·y·z)) (√(y + x·y·z))) (√(z + x·y·z)) = √(x − 1) + √(y − 1) + √(z − 1) ↔ (x, y, z) ∈ solution_set。',
      en: 'Let x, y and z be real numbers. Prove that 1 ≤ x ∧ 1 ≤ y ∧ 1 ≤ z ∧ min (min (√(x + x·y·z)) (√(y + x·y·z))) (√(z + x·y·z)) = √(x − 1) + √(y − 1) + √(z − 1) ↔ (x, y, z) ∈ solution_set.',
    },
    prelude: `open Real
def Distinguished (x y z : ℝ) : Prop :=
  (y - 1) * (z - 1) = 1 ∧ (x - 1) * (√(y - 1) + √(z - 1)) ^ 2 = 1
def solution_set : Set (ℝ × ℝ × ℝ) :=
  { p : ℝ × ℝ × ℝ |
      Distinguished p.1 p.2.1 p.2.2 ∨ Distinguished p.2.1 p.1 p.2.2 ∨
        Distinguished p.2.2 p.1 p.2.1 }`,
    statement: `∀ (x y z : ℝ),
  1 ≤ x ∧ 1 ≤ y ∧ 1 ≤ z ∧ min (min (√(x + x * y * z)) (√(y + x * y * z))) (√(z + x * y * z)) = √(x - 1) + √(y - 1) + √(z - 1) ↔ (x, y, z) ∈ solution_set`,
    hint: {
      zh: '固定最小的变量，处理对应根式，并逐个追踪取等条件。',
      en: 'Fix the least variable, work with its radical and track the equality conditions.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900170',
    source: 'USAMO 2013 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两个倍数的非零数位频数相同', en: 'Matching digit frequencies in two multiples' },
    description: {
      zh: '设 m、n 为正自然数。证明 ∃ c : ℕ, 0 < c ∧ ∀ d ∈ Finset.Icc 1 9, (Nat.digits 10 (c·m)).count d = (Nat.digits 10 (c·n)).count d。',
      en: 'Let m and n be positive natural numbers. Prove ∃ c : ℕ, 0 < c ∧ ∀ d ∈ Finset.Icc 1 9, (Nat.digits 10 (c·m)).count d = (Nat.digits 10 (c·n)).count d.',
    },
    statement: `∀ (m n : ℕ) (hm : 0 < m) (hn : 0 < n),
  ∃ c : ℕ, 0 < c ∧ ∀ d ∈ Finset.Icc 1 9, (Nat.digits 10 (c * m)).count d = (Nat.digits 10 (c * n)).count d`,
    hint: {
      zh: '用十的幂隔开各段数字，使相加时各段之间不产生进位。',
      en: 'Separate digit blocks by powers of ten to avoid carries between blocks.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved. Authors: Ansar Azhdarov
  {
    id: 'P900171',
    source: 'USAMO 2014 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '含嵌套自变量的整数函数分类', en: 'An integer functional equation with nested arguments' },
    description: { zh: '设 f : ℤ → ℤ。证明 P f ↔ f ∈ S。', en: 'Given f : ℤ → ℤ, prove that P f ↔ f ∈ S.' },
    prelude: `def P (f : ℤ → ℤ) :=
    ∀ x y, x ≠ 0 → x * f (2 * f y - x) + y ^ 2 * f (2 * x - f y) = (f x ^ 2 : ℚ) / x + f (y * f y)
def S : Set (ℤ → ℤ) := {0, fun x ↦ x ^ 2}`,
    statement: `∀ {f : ℤ → ℤ},
  P f ↔ f ∈ S`,
    hint: {
      zh: '右侧分式必须是整数，先用这一点限制 f(x) 的素因子。',
      en: 'The fraction on the right must be integral. Use that to constrain the prime factors of f(x).',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900172',
    source: 'USAMO 2015 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '二次型与三次幂的整数解', en: 'Integer points on a quadratic–cubic equation' },
    description: {
      zh: '设 x、y 为整数。证明 ⟨x, y⟩ ∈ SolutionSet ↔ x² + x·y + y² = ((x + y)/(3 : ℚ) + 1)³。',
      en: 'Let x and y be integers. Prove that ⟨x, y⟩ ∈ SolutionSet ↔ x² + x·y + y² = ((x + y)/(3 : ℚ) + 1)³.',
    },
    prelude: `def SolutionSet : Set (ℤ × ℤ) :=
  {⟨x, y⟩ | ∃ n, x = n ^ 3 + 3 * n ^ 2 - 1 ∧ y = -n ^ 3 + 3 * n + 1} ∪
  {⟨x, y⟩ | ∃ n, y = n ^ 3 + 3 * n ^ 2 - 1 ∧ x = -n ^ 3 + 3 * n + 1}`,
    statement: `∀ (x y : ℤ),
  ⟨x, y⟩ ∈ SolutionSet ↔ x^2 + x * y + y^2 = ((x + y) / (3 : ℚ) + 1)^3`,
    hint: {
      zh: '改用 x+y 和 x−y 作变量，先分析整除与奇偶条件。',
      en: 'Use x+y and x−y as variables before imposing divisibility and parity.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900173',
    source: 'USAMO 2015 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '多重集的加权计数与无穷多截点', en: 'Infinitely many cutoffs for a weighted multiset count' },
    description: {
      zh: '设 lam ∈ ℝ，A : ℕ → ℕ。已知 0 < lam ∧ lam < 1，∀ n : ℕ, ∑ m ∈ Finset.Icc 1 n, (A m : ℝ) ≤ lam·n。证明 Set.Infinite {n : ℕ | ∑ m ∈ Finset.Icc 1 n, m·(A m : ℝ) ≤ lam·n·(n + 1)/2}。',
      en: 'Given lam ∈ ℝ and A : ℕ → ℕ, assume 0 < lam ∧ lam < 1 and ∀ n : ℕ, ∑ m ∈ Finset.Icc 1 n, (A m : ℝ) ≤ lam·n. Prove that Set.Infinite {n : ℕ | ∑ m ∈ Finset.Icc 1 n, m·(A m : ℝ) ≤ lam·n·(n + 1)/2}.',
    },
    statement: `∀ {lam : ℝ} (hlam : 0 < lam ∧ lam < 1) (A : ℕ → ℕ) (hA : ∀ n : ℕ, ∑ m ∈ Finset.Icc 1 n, (A m : ℝ) ≤ lam * n),
  Set.Infinite {n : ℕ | ∑ m ∈ Finset.Icc 1 n, m * (A m : ℝ) ≤ lam * n * (n + 1) / 2}`,
    hint: {
      zh: '假设从某处起不等式始终失败，对这些截点作加权求和。',
      en: 'Assume failure beyond a fixed cutoff and take a weighted sum over successive cutoffs.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900174',
    source: 'USAMO 2016 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两段阶乘乘积之间的整除关系', en: 'Divisibility between blocks of factorials' },
    description: {
      zh: '设 k 为正自然数。证明 (∏ j ∈ Finset.range k, (j + k) !) ∣ (k²) !·∏ j ∈ Finset.range k, j !。',
      en: 'Let k be a positive natural number. Prove that (∏ j ∈ Finset.range k, (j + k) !) ∣ (k²) !·∏ j ∈ Finset.range k, j !.',
    },
    prelude: `open Finset
open scoped Nat`,
    statement: `∀ (k : ℕ) (hk : 0 < k),
  (∏ j ∈ Finset.range k, (j + k) !) ∣ (k ^ 2) ! * ∏ j ∈ Finset.range k, j !`,
    hint: {
      zh: '逐个素数比较指数，按素数幂的倍数统计每个阶乘的贡献。',
      en: 'Compare prime exponents by counting multiples of each prime power in the factorials.',
    },
  },
  // Copyright (c) 2024 The Compfiles Contributors. All rights reserved. Authors: Hongyu Ouyang
  {
    id: 'P900175',
    source: 'USAMO 2018 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '固定算术与几何平均比的三元不等式', en: 'A fixed ratio of arithmetic and geometric means' },
    description: {
      zh: '设 a、b、c 为正实数。已知 a + b + c = 4·(a·b·c)^((1 : ℝ)/3)。证明 2·(a·b + b·c + c·a) + 4·(min (min (a·a) (b·b)) (c·c)) ≥ a² + b² + c²。',
      en: 'Let a, b and c be positive real numbers. Assume a + b + c = 4·(a·b·c)^((1 : ℝ)/3). Prove that 2·(a·b + b·c + c·a) + 4·(min (min (a·a) (b·b)) (c·c)) ≥ a² + b² + c².',
    },
    statement: `∀ (a b c : ℝ),
  a > 0 → b > 0 → c > 0 → a + b + c = 4 * (a * b * c) ^ ((1 : ℝ) / 3) → 2 * (a * b + b * c + c * a) + 4 * (min (min (a * a) (b * b)) (c * c)) ≥ a^2 + b^2 + c^2`,
    hint: {
      zh: '先用给定等式消去立方根，再对成对乘积使用均值不等式。',
      en: 'Use the given relation to eliminate the cube root and apply mean inequalities to paired products.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900176',
    source: 'USAMO 2018 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '选取平移斜率使剩余类尽量分散', en: 'Choosing a slope to spread residue classes' },
    description: {
      zh: '设 p ∈ ℕ，a : Fin p → ℤ。已知 p.Prime。证明 ∃ k : ℤ, p ≤ 2·(Finset.univ.image fun i : Fin p ↦ (a i : ZMod p) + ((i : ℕ) : ZMod p)·(k : ZMod p)).card。',
      en: 'Given p ∈ ℕ and a : Fin p → ℤ, assume p.Prime. Prove ∃ k : ℤ, p ≤ 2·(Finset.univ.image fun i : Fin p ↦ (a i : ZMod p) + ((i : ℕ) : ZMod p)·(k : ZMod p)).card.',
    },
    prelude: 'open Finset',
    statement: `∀ (p : ℕ) (hp : p.Prime) (a : Fin p → ℤ),
  ∃ k : ℤ, p ≤ 2 * (Finset.univ.image fun i : Fin p ↦ (a i : ZMod p) + ((i : ℕ) : ZMod p) * (k : ZMod p)).card`,
    hint: {
      zh: '对每一对不同下标，计算有多少斜率会使两个值相同。',
      en: 'For each pair of distinct indices count the slopes at which their values coincide.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900177',
    source: 'USAMO 2020 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '行列式绝对值为一的向量对极值', en: 'Maximizing pairs of vectors with unit determinant' },
    description: {
      zh: '证明 IsGreatest {N : ℕ | ∃ v : Fin 100 → ℕ × ℕ, Function.Injective v ∧ N = (Finset.univ.filter fun p : Fin 100 × Fin 100 => p.1 < p.2 ∧ |det (v p.1) (v p.2)| = 1).card} answer。',
      en: 'Prove that IsGreatest {N : ℕ | ∃ v : Fin 100 → ℕ × ℕ, Function.Injective v ∧ N = (Finset.univ.filter fun p : Fin 100 × Fin 100 => p.1 < p.2 ∧ |det (v p.1) (v p.2)| = 1).card} answer.',
    },
    prelude: `def det (P Q : ℕ × ℕ) : ℤ := (P.1 : ℤ) * (Q.2 : ℤ) - (Q.1 : ℤ) * (P.2 : ℤ)
def answer : ℕ := 197`,
    statement:
      'IsGreatest {N : ℕ | ∃ v : Fin 100 → ℕ × ℕ, Function.Injective v ∧ N = (Finset.univ.filter fun p : Fin 100 × Fin 100 => p.1 < p.2 ∧ |det (v p.1) (v p.2)| = 1).card} answer',
    hint: {
      zh: '选坐标和最大的向量，先限制它能与多少其他向量配对。',
      en: 'Pick a vector with maximal coordinate sum and bound the number of partners it can have.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900178',
    source: 'USAMO 2021 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.algebra,
    title: { zh: '互为倒数和的循环方程组', en: 'A cyclic system of reciprocal sums' },
    description: {
      zh: '设 n ∈ ℕ，a b : ZMod n → ℝ。已知 4 ≤ n，∀ k, 0 < a k，∀ k, 0 < b k。证明 ((∀ k, a k = b k + b (k + 1)) ∧ (∀ k, b k = 1/a (k − 1) + 1/a k)) ↔ (a, b) = solution n。',
      en: 'Given n ∈ ℕ and a b : ZMod n → ℝ, assume 4 ≤ n and ∀ k, 0 < a k and ∀ k, 0 < b k. Prove that ((∀ k, a k = b k + b (k + 1)) ∧ (∀ k, b k = 1/a (k − 1) + 1/a k)) ↔ (a, b) = solution n.',
    },
    prelude: `def solution (n : ℕ) : (ZMod n → ℝ) × (ZMod n → ℝ) :=
  (fun _ => 2, fun _ => 1)`,
    statement: `∀ (n : ℕ) (hn : 4 ≤ n) (a b : ZMod n → ℝ) (ha : ∀ k, 0 < a k) (_hb : ∀ k, 0 < b k),
  ((∀ k, a k = b k + b (k + 1)) ∧ (∀ k, b k = 1 / a (k - 1) + 1 / a k)) ↔ (a, b) = solution n`,
    hint: {
      zh: '从取最大值的下标出发，追踪等号条件怎样传到相邻位置。',
      en: 'Start at a maximal entry and propagate equality to neighboring indices.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900179',
    source: 'USAMO 2024 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '阶乘的相邻因子间距', en: 'Gaps between consecutive factorial divisors' },
    description: {
      zh: '设 n 为自然数。已知 3 ≤ n。证明 n ∈ solution_set ↔ Good n。',
      en: 'Let n be a natural number. Assume 3 ≤ n. Prove that n ∈ solution_set ↔ Good n.',
    },
    prelude: `def Good (n : ℕ) : Prop :=
  ∀ a ∈ (Nat.factorial n).divisors, ∀ b ∈ (Nat.factorial n).divisors,
    ∀ c ∈ (Nat.factorial n).divisors,
    a < b → b < c →
    (∀ d ∈ (Nat.factorial n).divisors, d ≤ a ∨ b ≤ d) →
    (∀ d ∈ (Nat.factorial n).divisors, d ≤ b ∨ c ≤ d) →
    b - a ≤ c - b
def solution_set : Set ℕ := {3, 4}`,
    statement: `∀ (n : ℕ) (hn : 3 ≤ n),
  n ∈ solution_set ↔ Good n`,
    hint: {
      zh: '考虑相邻整数在因子表的起始段，再用互补因子观察末段。',
      en: 'Inspect consecutive integers near the start of the divisor list and use complementary divisors near its end.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900180',
    source: 'USAMO 2024 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '项链切分后的色数向量', en: 'Distinct color counts from necklace cuts' },
    description: {
      zh: '设 m、n 为正自然数。证明 (∃ c : Necklace m n, AllCutsDistinct c) ↔ solution m n。',
      en: 'Let m and n be positive natural numbers. Prove that (∃ c : Necklace m n, AllCutsDistinct c) ↔ solution m n.',
    },
    prelude: `abbrev Necklace (m n : ℕ) := ZMod (m * n) → Bool
def blockCount {m n : ℕ} (c : Necklace m n) (s : ZMod (m * n)) (i : ℕ) : ℕ :=
  ∑ j ∈ Finset.range n, if c (s + ((i * n + j : ℕ) : ZMod (m * n))) then 1 else 0
def AllCutsDistinct {m n : ℕ} (c : Necklace m n) : Prop :=
  ∀ s : ZMod (m * n), Function.Injective (fun i : Fin m ↦ blockCount c s i.val)
def solution : ℕ → ℕ → Prop := fun m n ↦ m ≤ n + 1`,
    statement: `∀ (m n : ℕ) (hm : 0 < m) (hn : 0 < n),
  (∃ c : Necklace m n, AllCutsDistinct c) ↔ solution m n`,
    hint: {
      zh: '固定一种颜色，比较切口移动一格时每段计数的变化。',
      en: 'Fix one color and track each block count as the cut shifts by one bead.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900181',
    source: 'USAMO 2025 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '随底数变化的幂的数位下界', en: 'A lower bound on digits in a moving base' },
    description: {
      zh: '设 k、d 为正自然数。证明 ∃ N : ℕ, ∀ n : ℕ, N ≤ n → Odd n → ∀ a ∈ Nat.digits (2·n) (n^k), d < a。',
      en: 'Let k and d be positive natural numbers. Prove ∃ N : ℕ, ∀ n : ℕ, N ≤ n → Odd n → ∀ a ∈ Nat.digits (2·n) (n^k), d < a.',
    },
    statement: `∀ (k d : ℕ) (hk : 0 < k) (_hd : 0 < d),
  ∃ N : ℕ, ∀ n : ℕ, N ≤ n → Odd n → ∀ a ∈ Nat.digits (2 * n) (n ^ k), d < a`,
    hint: {
      zh: '用相邻两个底数幂取模的结果提取一位，再利用 n 为奇数。',
      en: 'Extract a digit from remainders modulo consecutive powers of the base and use oddness of n.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Kimi K3
  {
    id: 'P900182',
    source: 'USAMO 2025 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '二项式系数幂和的整除分类', en: 'Classifying divisible power sums of binomial coefficients' },
    description: {
      zh: '设 k 为正自然数。证明 k ∈ solution_set ↔ ∀ n : ℕ, 0 < n → (n + 1) ∣ ∑ i ∈ range (n + 1), (n.choose i)^k。',
      en: 'Let k be a positive natural number. Prove that k ∈ solution_set ↔ ∀ n : ℕ, 0 < n → (n + 1) ∣ ∑ i ∈ range (n + 1), (n.choose i)^k.',
    },
    prelude: `open Finset
open scoped Nat
def solution_set : Set ℕ := { k | Even k }`,
    statement: `∀ (k : ℕ) (_hk : 0 < k),
  k ∈ solution_set ↔ ∀ n : ℕ, 0 < n → (n + 1) ∣ ∑ i ∈ range (n + 1), (n.choose i) ^ k`,
    hint: {
      zh: '先试探特殊的 n，再按下标与 n+1 的公因数分组。',
      en: 'Test special values of n and group indices by their gcd with n+1.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved. Authors: Daniel Liao, Egbertjing
  {
    id: 'P900183',
    source: 'USAMO 2026 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '多个取整项之差的最大值', en: 'Maximizing a difference of floor sums' },
    description: {
      zh: '设 n 为自然数。已知 2 ≤ n。证明 (∀ x : ℝ, f n x ≤ solution_value n) ∧ (∃ x : ℝ, f n x = solution_value n) ∧ (∀ x : ℝ, f n x = solution_value n ↔ x ∈ solution_set n)。',
      en: 'Let n be a natural number. Assume 2 ≤ n. Prove that (∀ x : ℝ, f n x ≤ solution_value n) ∧ (∃ x : ℝ, f n x = solution_value n) ∧ (∀ x : ℝ, f n x = solution_value n ↔ x ∈ solution_set n).',
    },
    prelude: `open Finset
noncomputable def f (n : ℕ) (x : ℝ) : ℝ :=
  (⌊(n : ℝ) * x⌋ : ℝ) - ∑ k ∈ Icc 1 n, (⌊(k : ℝ) * x⌋ : ℝ) / (k : ℝ)
noncomputable def solution_value : ℕ → ℝ := fun n ↦
  ∑ k ∈ Icc 2 n, (1 : ℝ) / (k : ℝ)
noncomputable def solution_set (n : ℕ) : Set ℝ :=
  {x | 1 - 1 / (n : ℝ) ≤ Int.fract x}`,
    statement: `∀ (n : ℕ) (hn : 2 ≤ n),
  (∀ x : ℝ, f n x ≤ solution_value n) ∧ (∃ x : ℝ, f n x = solution_value n) ∧ (∀ x : ℝ, f n x = solution_value n ↔ x ∈ solution_set n)`,
    hint: {
      zh: '在 ⌊nx⌋ 固定的区间上比较各项，再研究何时可同时取等。',
      en: 'Work on intervals where ⌊nx⌋ is fixed and track when the estimates are simultaneously sharp.',
    },
  },
];
