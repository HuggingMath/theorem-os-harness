import { practiceTopics } from './competitionPractice';
import type { PracticeProblem } from './communityTypes';

// Adapted from Mathlib under Apache 2.0 (LICENSES/Apache-2.0.txt).
// Source labels give the module relative to Mathlib and the declaration line at this revision.
// These statements specialize universe parameters and make the hypotheses explicit.
// https://github.com/leanprover-community/mathlib4/tree/58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf/Mathlib
export const mathlibPractice: PracticeProblem[] = [
  // Copyright (c) 2020 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900184',
    source: 'Mathlib · Analysis.Calculus.Darboux:30',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '导数的介值性质', en: 'Darboux’s intermediate value theorem for derivatives' },
    description: {
      zh: "设 a, b ∈ ℝ，f f' : ℝ → ℝ。已知 a ≤ b，∀ x ∈ [a, b], HasDerivWithinAt f (f' x) ([a, b]) x。证明 ∀ {m : ℝ}, f' a < m → m < f' b → m ∈ f' '' (a, b)。",
      en: "Given a, b ∈ ℝ and f f' : ℝ → ℝ, assume a ≤ b and ∀ x ∈ [a, b], HasDerivWithinAt f (f' x) ([a, b]) x. Prove ∀ {m : ℝ}, f' a < m → m < f' b → m ∈ f' '' (a, b).",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {a b : ℝ} {f f' : ℝ → ℝ}, a ≤ b → (∀ x ∈ Set.Icc a b, HasDerivWithinAt f (f' x) (Set.Icc a b) x) → ∀ {m : ℝ}, f' a < m → m < f' b → m ∈ f' '' Set.Ioo a b",
    hint: {
      zh: '减去斜率为 m 的线性函数，寻找闭区间上的内部极小点。',
      en: 'Subtract a linear function of slope m and locate an interior minimum on the closed interval.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel
  {
    id: 'P900185',
    source: 'Mathlib · Analysis.Calculus.Deriv.MeanValue:96',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '端点取极限的柯西中值定理', en: 'Cauchy’s mean value theorem with endpoint limits' },
    description: {
      zh: "设 f f' : ℝ → ℝ，a, b ∈ ℝ。已知 a < b。证明 ∀ (g g' : ℝ → ℝ) {lfa lga lfb lgb : ℝ}, (∀ x ∈ (a, b), HasDerivAt f (f' x) x) → (∀ x ∈ (a, b), HasDerivAt g (g' x) x) → Tendsto f (𝓝[>] a) (𝓝 lfa) → Tendsto g (𝓝[>] a) (𝓝 lga) → Tendsto f (𝓝[<] b) (𝓝 lfb) → Tendsto g (𝓝[<] b) (𝓝 lgb) → ∃ c ∈ (a, b), (lgb − lga)·f' c = (lfb − lfa)·g' c。",
      en: "Given f f' : ℝ → ℝ and a, b ∈ ℝ, assume a < b. Prove ∀ (g g' : ℝ → ℝ) {lfa lga lfb lgb : ℝ}, (∀ x ∈ (a, b), HasDerivAt f (f' x) x) → (∀ x ∈ (a, b), HasDerivAt g (g' x) x) → Tendsto f (𝓝[>] a) (𝓝 lfa) → Tendsto g (𝓝[>] a) (𝓝 lga) → Tendsto f (𝓝[<] b) (𝓝 lfb) → Tendsto g (𝓝[<] b) (𝓝 lgb) → ∃ c ∈ (a, b), (lgb − lga)·f' c = (lfb − lfa)·g' c.",
    },
    prelude: `open Filter Topology
open scoped Pointwise Classical`,
    statement:
      "∀ (f f' : ℝ → ℝ) {a b : ℝ}, a < b → ∀ (g g' : ℝ → ℝ) {lfa lga lfb lgb : ℝ}, (∀ x ∈ Set.Ioo a b, HasDerivAt f (f' x) x) → (∀ x ∈ Set.Ioo a b, HasDerivAt g (g' x) x) → Tendsto f (𝓝[>] a) (𝓝 lfa) → Tendsto g (𝓝[>] a) (𝓝 lga) → Tendsto f (𝓝[<] b) (𝓝 lfb) → Tendsto g (𝓝[<] b) (𝓝 lgb) → ∃ c ∈ Set.Ioo a b, (lgb - lga) * f' c = (lfb - lfa) * g' c",
    hint: {
      zh: '在两个端点用极限补定义，再构造端点等值的线性组合。',
      en: 'Extend by the endpoint limits and form a linear combination with equal endpoint values.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel
  {
    id: 'P900186',
    source: 'Mathlib · Analysis.Calculus.Deriv.MeanValue:163',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '导数发散排除单侧可微性', en: 'An unbounded derivative versus one-sided differentiability' },
    description: {
      zh: '设 f : ℝ → ℝ，a ∈ ℝ。已知 Tendsto (deriv f) (𝓝[>] a) atTop。证明 ¬DifferentiableWithinAt ℝ f (Set.Ioi a) a。',
      en: 'Given f : ℝ → ℝ and a ∈ ℝ, assume Tendsto (deriv f) (𝓝[>] a) atTop. Prove ¬DifferentiableWithinAt ℝ f (Set.Ioi a) a.',
    },
    prelude: 'open Filter Topology',
    statement: '∀ (f : ℝ → ℝ) {a : ℝ}, Tendsto (deriv f) (𝓝[>] a) atTop → ¬DifferentiableWithinAt ℝ f (Set.Ioi a) a',
    hint: {
      zh: '若端点有有限导数，对靠近端点的割线应用中值定理。',
      en: 'Assume a finite endpoint derivative and apply the mean value theorem to short secants.',
    },
  },
  // Copyright (c) 2024 Bjørn Kjos-Hanssen. All rights reserved. Authors: Bjørn Kjos-Hanssen, Patrick Massot, Floris van Doorn, Jireh Loreaux, Eric Wieser, Yongxi Lin, Louis (Yiyang) Liu
  {
    id: 'P900187',
    source: 'Mathlib · Analysis.Calculus.DerivativeTest:335',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '正导数零点附近的符号', en: 'Local signs near a zero with positive derivative' },
    description: {
      zh: '设 f : ℝ → ℝ，x₀ ∈ ℝ。已知 deriv f x₀ > 0，f x₀ = 0。证明 ∀ᶠ (x : ℝ) in 𝓝 x₀, SignType.sign (f x) = SignType.sign (x − x₀)。',
      en: 'Given f : ℝ → ℝ and x₀ ∈ ℝ, assume deriv f x₀ > 0 and f x₀ = 0. Prove ∀ᶠ (x : ℝ) in 𝓝 x₀, SignType.sign (f x) = SignType.sign (x − x₀).',
    },
    prelude: `open Filter Topology
open scoped Pointwise`,
    statement:
      '∀ {f : ℝ → ℝ} {x₀ : ℝ}, deriv f x₀ > 0 → f x₀ = 0 → ∀ᶠ (x : ℝ) in 𝓝 x₀, SignType.sign (f x) = SignType.sign (x - x₀)',
    hint: {
      zh: '考察差商最终为正的邻域，单独处理零点本身。',
      en: 'Use a neighborhood of positive difference quotients and check the zero itself separately.',
    },
  },
  // Copyright (c) 2023 Chris Birkbeck. All rights reserved. Authors: Chris Birkbeck, Ruben Van de Velde
  {
    id: 'P900188',
    source: 'Mathlib · Analysis.Calculus.IteratedDeriv.Lemmas:260',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '单项式的高阶限制导数', en: 'Iterated derivatives of a monomial on a set' },
    description: {
      zh: '设 𝕜 : Type，[NontriviallyNormedField 𝕜]，x : 𝕜，s : Set 𝕜。已知 x ∈ s，UniqueDiffOn 𝕜 s。证明 ∀ (m k : ℕ), iteratedDerivWithin k (fun x ↦ x^m) s x = ↑(m.descFactorial k)·x^(m − k)。',
      en: 'Given 𝕜 : Type and [NontriviallyNormedField 𝕜] and x : 𝕜 and s : Set 𝕜, assume x ∈ s and UniqueDiffOn 𝕜 s. Prove ∀ (m k : ℕ), iteratedDerivWithin k (fun x ↦ x^m) s x = ↑(m.descFactorial k)·x^(m − k).',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {𝕜 : Type} [NontriviallyNormedField 𝕜] {x : 𝕜} {s : Set 𝕜}, x ∈ s → UniqueDiffOn 𝕜 s → ∀ (m k : ℕ), iteratedDerivWithin k (fun x ↦ x ^ m) s x = ↑(m.descFactorial k) * x ^ (m - k)',
    hint: {
      zh: '按阶数归纳并用下降阶乘吸收每次求导的系数。',
      en: 'Induct on the order and collect derivative factors into a falling factorial.',
    },
  },
  // Copyright (c) 2020 Anatole Dedecker. All rights reserved. Authors: Anatole Dedecker
  {
    id: 'P900189',
    source: 'Mathlib · Analysis.Calculus.LHopital:55',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '零比零型的右侧洛必达法则', en: 'A right-sided zero-over-zero L’Hôpital rule' },
    description: {
      zh: "设 a, b ∈ ℝ，l : Filter ℝ，f f' g g' : ℝ → ℝ。已知 a < b，∀ x ∈ (a, b), HasDerivAt f (f' x) x，∀ x ∈ (a, b), HasDerivAt g (g' x) x，∀ x ∈ (a, b), g' x ≠ 0，Tendsto f (𝓝[>] a) (𝓝 0)，Tendsto g (𝓝[>] a) (𝓝 0)，Tendsto (fun x ↦ f' x/g' x) (𝓝[>] a) l。证明 Tendsto (fun x ↦ f x/g x) (𝓝[>] a) l。",
      en: "Given a, b ∈ ℝ and l : Filter ℝ and f f' g g' : ℝ → ℝ, assume a < b and ∀ x ∈ (a, b), HasDerivAt f (f' x) x and ∀ x ∈ (a, b), HasDerivAt g (g' x) x and ∀ x ∈ (a, b), g' x ≠ 0 and Tendsto f (𝓝[>] a) (𝓝 0) and Tendsto g (𝓝[>] a) (𝓝 0) and Tendsto (fun x ↦ f' x/g' x) (𝓝[>] a) l. Prove that Tendsto (fun x ↦ f x/g x) (𝓝[>] a) l.",
    },
    prelude: `open Filter Topology
open scoped Classical`,
    statement:
      "∀ {a b : ℝ} {l : Filter ℝ} {f f' g g' : ℝ → ℝ}, a < b → (∀ x ∈ Set.Ioo a b, HasDerivAt f (f' x) x) → (∀ x ∈ Set.Ioo a b, HasDerivAt g (g' x) x) → (∀ x ∈ Set.Ioo a b, g' x ≠ 0) → Tendsto f (𝓝[>] a) (𝓝 0) → Tendsto g (𝓝[>] a) (𝓝 0) → Tendsto (fun x ↦ f' x / g' x) (𝓝[>] a) l → Tendsto (fun x ↦ f x / g x) (𝓝[>] a) l",
    hint: {
      zh: '先用柯西中值定理把函数比值转成内部点的导数比值。',
      en: 'Apply Cauchy’s mean value theorem to obtain a derivative ratio at an interior point.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900190',
    source: 'Mathlib · Analysis.Calculus.Monotone:70',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '斯蒂尔切斯函数的几乎处处导数', en: 'Almost-everywhere derivatives of Stieltjes functions' },
    description: {
      zh: '设 f : StieltjesFunction ℝ。证明 ∀ᵐ (x : ℝ), HasDerivAt (⇑f) (f.measure.rnDeriv volume x).toReal x。',
      en: 'Given f : StieltjesFunction ℝ, prove ∀ᵐ (x : ℝ), HasDerivAt (⇑f) (f.measure.rnDeriv volume x).toReal x.',
    },
    prelude: 'open MeasureTheory',
    statement: '∀ (f : StieltjesFunction ℝ), ∀ᵐ (x : ℝ), HasDerivAt (⇑f) (f.measure.rnDeriv volume x).toReal x',
    hint: {
      zh: '把单侧差商改写成相邻小区间上的测度比。',
      en: 'Express the one-sided difference quotients as measure ratios on shrinking intervals.',
    },
  },
  // Copyright (c) 2023 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900191',
    source: 'Mathlib · Analysis.Calculus.Rademacher:170',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '方向导数的分部积分', en: 'Integration by parts for directional derivatives' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[MeasurableSpace E]，[BorelSpace E]，C D : ℝ≥0，f g : E → ℝ，μ : Measure E，[FiniteDimensional ℝ E]，[μ.IsAddHaarMeasure]。已知 LipschitzWith C f，LipschitzWith D g，HasCompactSupport g。证明 ∀ (v : E), ∫ (x : E), lineDeriv ℝ f x v·g x ∂μ = ∫ (x : E), lineDeriv ℝ g x (-v)·f x ∂μ。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [MeasurableSpace E] and [BorelSpace E] and C D : ℝ≥0 and f g : E → ℝ and μ : Measure E and [FiniteDimensional ℝ E] and [μ.IsAddHaarMeasure], assume LipschitzWith C f and LipschitzWith D g and HasCompactSupport g. Prove ∀ (v : E), ∫ (x : E), lineDeriv ℝ f x v·g x ∂μ = ∫ (x : E), lineDeriv ℝ g x (-v)·f x ∂μ.',
    },
    prelude: `open MeasureTheory Polynomial
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [MeasurableSpace E] [BorelSpace E] {C D : ℝ≥0} {f g : E → ℝ} {μ : Measure E} [FiniteDimensional ℝ E] [μ.IsAddHaarMeasure], LipschitzWith C f → LipschitzWith D g → HasCompactSupport g → ∀ (v : E), ∫ (x : E), lineDeriv ℝ f x v * g x ∂μ = ∫ (x : E), lineDeriv ℝ g x (-v) * f x ∂μ',
    hint: {
      zh: '考察沿 v 平移后的积分，用换元将平移转到另一个因子。',
      en: 'Translate along v and change variables to transfer the translation to the other factor.',
    },
  },
  // Copyright (c) 2022 Moritz Doll. All rights reserved. Authors: Moritz Doll
  {
    id: 'P900192',
    source: 'Mathlib · Analysis.Calculus.Taylor:248',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '泰勒余项的佩亚诺形式', en: 'Peano form of the Taylor remainder' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，f : ℝ → E，x₀ ∈ ℝ，n ∈ ℕ，s : Set ℝ。已知 Convex ℝ s，x₀ ∈ s，ContDiffOn ℝ (↑n) f s。证明 (fun x ↦ f x − taylorWithinEval f n s x₀ x) =o[𝓝[s] x₀] fun x ↦ (x − x₀)^n。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and f : ℝ → E and x₀ ∈ ℝ and n ∈ ℕ and s : Set ℝ, assume Convex ℝ s and x₀ ∈ s and ContDiffOn ℝ (↑n) f s. Prove that (fun x ↦ f x − taylorWithinEval f n s x₀ x) =o[𝓝[s] x₀] fun x ↦ (x − x₀)^n.',
    },
    prelude: `open Filter Topology
open scoped Pointwise Classical`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] {f : ℝ → E} {x₀ : ℝ} {n : ℕ} {s : Set ℝ}, Convex ℝ s → x₀ ∈ s → ContDiffOn ℝ (↑n) f s → (fun x ↦ f x - taylorWithinEval f n s x₀ x) =o[𝓝[s] x₀] fun x ↦ (x - x₀) ^ n',
    hint: {
      zh: '对展开阶数归纳，逐次对余项应用局部导数估计。',
      en: 'Induct on the order and apply local derivative estimates to the remainder.',
    },
  },
  // Copyright (c) 2022 Moritz Doll. All rights reserved. Authors: Moritz Doll
  {
    id: 'P900193',
    source: 'Mathlib · Analysis.Calculus.Taylor:393',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '泰勒多项式的统一余项估计', en: 'A uniform Taylor remainder estimate' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，f : ℝ → E，a, b, C, x ∈ ℝ，n ∈ ℕ。已知 ContDiffOn ℝ (↑n + 1) f ([a, b])，x ∈ [a, b]，∀ y ∈ [a, b], ‖iteratedDerivWithin (n + 1) f ([a, b]) y‖ ≤ C。证明 ‖f x − taylorWithinEval f n ([a, b]) a x‖ ≤ C·(x − a)^(n + 1)/↑n.factorial。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and f : ℝ → E and a, b, C, x ∈ ℝ and n ∈ ℕ, assume ContDiffOn ℝ (↑n + 1) f ([a, b]) and x ∈ [a, b] and ∀ y ∈ [a, b], ‖iteratedDerivWithin (n + 1) f ([a, b]) y‖ ≤ C. Prove that ‖f x − taylorWithinEval f n ([a, b]) a x‖ ≤ C·(x − a)^(n + 1)/↑n.factorial.',
    },
    prelude: `open Polynomial
open scoped Pointwise Classical`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] {f : ℝ → E} {a b C x : ℝ} {n : ℕ}, ContDiffOn ℝ (↑n + 1) f (Set.Icc a b) → x ∈ Set.Icc a b → (∀ y ∈ Set.Icc a b, ‖iteratedDerivWithin (n + 1) f (Set.Icc a b) y‖ ≤ C) → ‖f x - taylorWithinEval f n (Set.Icc a b) a x‖ ≤ C * (x - a) ^ (n + 1) / ↑n.factorial',
    hint: {
      zh: '把余项写成中间点处导数与距离幂的乘积。',
      en: 'Express the remainder with a derivative at an intermediate point and a power of the distance.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900194',
    source: 'Mathlib · Analysis.Complex.AbelLimit:250',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '幂级数的阿贝尔边界极限', en: 'Abel’s boundary limit for a power series' },
    description: {
      zh: "设 f : ℕ → ℂ，l ∈ ℂ。已知 Tendsto (fun n ↦ ∑ i ∈ Finset.range n, f i) atTop (𝓝 l)。证明 Tendsto (fun z ↦ ∑' (n : ℕ), f n·z^n) (Filter.map Complex.ofReal (𝓝[<] 1)) (𝓝 l)。",
      en: "Given f : ℕ → ℂ and l ∈ ℂ, assume Tendsto (fun n ↦ ∑ i ∈ Finset.range n, f i) atTop (𝓝 l). Prove that Tendsto (fun z ↦ ∑' (n : ℕ), f n·z^n) (Filter.map Complex.ofReal (𝓝[<] 1)) (𝓝 l).",
    },
    prelude: `open Filter Topology Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {f : ℕ → ℂ} {l : ℂ}, Tendsto (fun n ↦ ∑ i ∈ Finset.range n, f i) atTop (𝓝 l) → Tendsto (fun z ↦ ∑' (n : ℕ), f n * z ^ n) (Filter.map Complex.ofReal (𝓝[<] 1)) (𝓝 l)",
    hint: {
      zh: '用分部求和将系数换成部分和，再分别估计头项和尾项。',
      en: 'Use summation by parts to replace coefficients with partial sums and split the head from the tail.',
    },
  },
  // Copyright (c) 2026 Maksym Radziwill. All rights reserved. Authors: Maksym Radziwill
  {
    id: 'P900195',
    source: 'Mathlib · Analysis.Complex.BorelCaratheodory:89',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '实部上界控制全纯函数模长', en: 'Controlling a holomorphic function by its real part' },
    description: {
      zh: '设 f : ℂ → ℂ，M, R ∈ ℝ，z ∈ ℂ。已知 0 < M，DifferentiableOn ℂ f (Metric.ball 0 R)，MapsTo f (Metric.ball 0 R) {z | z.re ≤ M}，0 < R，z ∈ Metric.ball 0 R，f 0 = 0。证明 ‖f z‖ ≤ 2·M·‖z‖/(R − ‖z‖)。',
      en: 'Given f : ℂ → ℂ and M, R ∈ ℝ and z ∈ ℂ, assume 0 < M and DifferentiableOn ℂ f (Metric.ball 0 R) and MapsTo f (Metric.ball 0 R) {z | z.re ≤ M} and 0 < R and z ∈ Metric.ball 0 R and f 0 = 0. Prove that ‖f z‖ ≤ 2·M·‖z‖/(R − ‖z‖).',
    },
    prelude: `open Set
open scoped Pointwise Classical`,
    statement:
      '∀ {f : ℂ → ℂ} {M R : ℝ} {z : ℂ}, 0 < M → DifferentiableOn ℂ f (Metric.ball 0 R) → MapsTo f (Metric.ball 0 R) {z | z.re ≤ M} → 0 < R → z ∈ Metric.ball 0 R → f 0 = 0 → ‖f z‖ ≤ 2 * M * ‖z‖ / (R - ‖z‖)',
    hint: {
      zh: '用分式线性变换把半平面映入单位圆盘，再用施瓦茨引理。',
      en: 'Map the half-plane to the disk by a fractional linear map and apply Schwarz’s lemma.',
    },
  },
  // Copyright (c) 2026 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900196',
    source: 'Mathlib · Analysis.Complex.BranchLogRoot:39',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '连续复对数的存在性', en: 'Existence of a continuous logarithm' },
    description: {
      zh: "设 X : Type，[TopologicalSpace X]，[LocallyPathConnectedSpace X]，U : Set X。已知 IsSimplyConnected U，IsOpen U。证明 ∀ {g : X → ℂ}, ContinuousOn g U → 0 ∉ g '' U → ∃ f, ContinuousOn f U ∧ EqOn (Complex.exp ∘ f) g U。",
      en: "Given X : Type and [TopologicalSpace X] and [LocallyPathConnectedSpace X] and U : Set X, assume IsSimplyConnected U and IsOpen U. Prove ∀ {g : X → ℂ}, ContinuousOn g U → 0 ∉ g '' U → ∃ f, ContinuousOn f U ∧ EqOn (Complex.exp ∘ f) g U.",
    },
    prelude: 'open Set',
    statement:
      "∀ {X : Type} [TopologicalSpace X] [LocallyPathConnectedSpace X] {U : Set X}, IsSimplyConnected U → IsOpen U → ∀ {g : X → ℂ}, ContinuousOn g U → 0 ∉ g '' U → ∃ f, ContinuousOn f U ∧ EqOn (Complex.exp ∘ f) g U",
    hint: {
      zh: '将复指数看成覆盖映射，把问题转化为连续提升。',
      en: 'View the exponential as a covering map and lift the given continuous map.',
    },
  },
  // Copyright (c) 2021 Yourong Zang. All rights reserved. Authors: Yourong Zang, Stefan Kebekus
  {
    id: 'P900197',
    source: 'Mathlib · Analysis.Complex.Conformal:70',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '非零复线性映射的保角性', en: 'Conformality of a nonzero complex linear map' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[NormedSpace ℂ E]，map : ℂ →L[ℂ] E。已知 map ≠ 0。证明 IsConformalMap (ContinuousLinearMap.restrictScalars ℝ map)。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [NormedSpace ℂ E] and map : ℂ →L[ℂ] E, assume map ≠ 0. Prove that IsConformalMap (ContinuousLinearMap.restrictScalars ℝ map).',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [NormedSpace ℂ E] {map : ℂ →L[ℂ] E}, map ≠ 0 → IsConformalMap (ContinuousLinearMap.restrictScalars ℝ map)',
    hint: {
      zh: '考察单位元的像，把映射写成等距映射与伸缩的复合。',
      en: 'Use the image of one to factor the map into an isometry and a dilation.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Abhimanyu Pallavi Sudhir
  {
    id: 'P900198',
    source: 'Mathlib · Analysis.Complex.Exponential:435',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '复指数泰勒截断的误差界', en: 'A bound for the complex exponential remainder' },
    description: {
      zh: '设 x ∈ ℂ，n ∈ ℕ。已知 ‖x‖/↑n.succ ≤ 1/2。证明 ‖Complex.exp x − ∑ m ∈ Finset.range n, x^m/↑m.factorial‖ ≤ ‖x‖^n/↑n.factorial·2。',
      en: 'Given x ∈ ℂ and n ∈ ℕ, assume ‖x‖/↑n.succ ≤ 1/2. Prove that ‖Complex.exp x − ∑ m ∈ Finset.range n, x^m/↑m.factorial‖ ≤ ‖x‖^n/↑n.factorial·2.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {x : ℂ} {n : ℕ}, ‖x‖ / ↑n.succ ≤ 1 / 2 → ‖Complex.exp x - ∑ m ∈ Finset.range n, x ^ m / ↑m.factorial‖ ≤ ‖x‖ ^ n / ↑n.factorial * 2',
    hint: {
      zh: '从首个遗漏项提取公因子，再用几何级数控制尾和。',
      en: 'Factor out the first omitted term and dominate the tail by a geometric series.',
    },
  },
  // Copyright (c) 2022 Vincent Beffara. All rights reserved. Authors: Vincent Beffara
  {
    id: 'P900199',
    source: 'Mathlib · Analysis.Complex.OpenMapping:121',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '解析函数的局部开映射二择一', en: 'A local open mapping alternative for analytic functions' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℂ E]，g : E → ℂ，z₀ : E。已知 AnalyticAt ℂ g z₀。证明 (∀ᶠ (z : E) in 𝓝 z₀, g z = g z₀) ∨ 𝓝 (g z₀) ≤ Filter.map g (𝓝 z₀)。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℂ E] and g : E → ℂ and z₀ : E, assume AnalyticAt ℂ g z₀. Prove that (∀ᶠ (z : E) in 𝓝 z₀, g z = g z₀) ∨ 𝓝 (g z₀) ≤ Filter.map g (𝓝 z₀).',
    },
    prelude: 'open Filter Topology',
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℂ E] {g : E → ℂ} {z₀ : E}, AnalyticAt ℂ g z₀ → (∀ᶠ (z : E) in 𝓝 z₀, g z = g z₀) ∨ 𝓝 (g z₀) ≤ Filter.map g (𝓝 z₀)',
    hint: {
      zh: '若非常值，利用展开式中首个非零的高阶系数选取一条复直线。',
      en: 'In the nonconstant case use the first nonzero higher coefficient to choose a complex line.',
    },
  },
  // Copyright (c) 2022 Vincent Beffara. All rights reserved. Authors: Vincent Beffara
  {
    id: 'P900200',
    source: 'Mathlib · Analysis.Complex.OpenMapping:168',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '连通开集上的解析开映射定理', en: 'The analytic open mapping theorem on a connected set' },
    description: {
      zh: "设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℂ E]，U : Set E，g : E → ℂ。已知 AnalyticOnNhd ℂ g U，IsPreconnected U。证明 (∃ w, ∀ z ∈ U, g z = w) ∨ ∀ s ⊆ U, IsOpen s → IsOpen (g '' s)。",
      en: "Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℂ E] and U : Set E and g : E → ℂ, assume AnalyticOnNhd ℂ g U and IsPreconnected U. Prove that (∃ w, ∀ z ∈ U, g z = w) ∨ ∀ s ⊆ U, IsOpen s → IsOpen (g '' s).",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℂ E] {U : Set E} {g : E → ℂ}, AnalyticOnNhd ℂ g U → IsPreconnected U → (∃ w, ∀ z ∈ U, g z = w) ∨ ∀ s ⊆ U, IsOpen s → IsOpen (g '' s)",
    hint: {
      zh: '由恒等定理排除局部常值分支，再逐点验证像集为邻域。',
      en: 'Use the identity theorem to exclude local constancy before checking openness pointwise.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Junyan Xu, Yury Kudryashov
  {
    id: 'P900201',
    source: 'Mathlib · Analysis.Complex.Polynomial.Basic:41',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '代数基本定理', en: 'The fundamental theorem of algebra' },
    description: {
      zh: '设 f : ℂ[X]。已知 0 < f.degree。证明 ∃ z, f.IsRoot z。',
      en: 'Given f : ℂ[X], assume 0 < f.degree. Prove ∃ z, f.IsRoot z.',
    },
    prelude: 'open Polynomial',
    statement: '∀ {f : ℂ[X]}, 0 < f.degree → ∃ z, f.IsRoot z',
    hint: {
      zh: '假设没有根，考察多项式倒数在紧集内外的有界性。',
      en: 'If there were no root, bound the reciprocal on a compact set and near infinity.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Junyan Xu, Yury Kudryashov
  {
    id: 'P900202',
    source: 'Mathlib · Analysis.Complex.Polynomial.Basic:191',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '非实根产生的实二次因式', en: 'A real quadratic factor from a nonreal root' },
    description: {
      zh: '设 p : ℝ[X]，z ∈ ℂ。已知 (aeval z) p = 0，z.im ≠ 0。证明 X² − C (2·z.re)·X + C (‖z‖²) ∣ p。',
      en: 'Given p : ℝ[X] and z ∈ ℂ, assume (aeval z) p = 0 and z.im ≠ 0. Prove that X² − C (2·z.re)·X + C (‖z‖²) ∣ p.',
    },
    prelude: `open MeasureTheory Polynomial
open scoped Pointwise`,
    statement: '∀ (p : ℝ[X]) {z : ℂ}, (aeval z) p = 0 → z.im ≠ 0 → X ^ 2 - C (2 * z.re) * X + C (‖z‖ ^ 2) ∣ p',
    hint: {
      zh: '先由实系数得到共轭根，再把两个线性因子相乘。',
      en: 'Obtain the conjugate root using real coefficients and multiply the two linear factors.',
    },
  },
  // Copyright (c) 2025 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900203',
    source: 'Mathlib · Analysis.Complex.Polynomial.GaussLucas:63',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '多项式临界点与根的加权重心', en: 'Critical points as weighted centers of polynomial roots' },
    description: {
      zh: '设 P : ℂ[X]，z ∈ ℂ。已知 0 < P.degree，eval z (derivative P) = 0。证明 z = P.roots.toFinset.centerMass (P.derivRootWeight z) id。',
      en: 'Given P : ℂ[X] and z ∈ ℂ, assume 0 < P.degree and eval z (derivative P) = 0. Prove that z = P.roots.toFinset.centerMass (P.derivRootWeight z) id.',
    },
    prelude: `open Polynomial
open scoped Classical`,
    statement:
      '∀ {P : ℂ[X]} {z : ℂ}, 0 < P.degree → eval z (derivative P) = 0 → z = P.roots.toFinset.centerMass (P.derivRootWeight z) id',
    hint: {
      zh: '先处理重根，其他临界点处展开对数导数。',
      en: 'Handle repeated roots first and expand the logarithmic derivative at the other critical points.',
    },
  },
  // Copyright (c) 2022 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900204',
    source: 'Mathlib · Analysis.Complex.Polynomial.UnitTrinomial:29',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '由互反多项式判定三项式不可约', en: 'Testing a trinomial against its reciprocal' },
    description: {
      zh: '设 p : ℤ[X]。已知 p.IsUnitTrinomial，∀ (z : ℂ), ¬((aeval z) p = 0 ∧ (aeval z) p.mirror = 0)。证明 Irreducible p。',
      en: 'Given p : ℤ[X], assume p.IsUnitTrinomial and ∀ (z : ℂ), ¬((aeval z) p = 0 ∧ (aeval z) p.mirror = 0). Prove that Irreducible p.',
    },
    prelude: 'open MeasureTheory Polynomial',
    statement:
      '∀ {p : ℤ[X]}, p.IsUnitTrinomial → (∀ (z : ℂ), ¬((aeval z) p = 0 ∧ (aeval z) p.mirror = 0)) → Irreducible p',
    hint: {
      zh: '若多项式可约，分析非平凡因式与它的互反式之间的关系。',
      en: 'Assume a nontrivial factorization and compare the factors with their reciprocals.',
    },
  },
  // Copyright (c) 2022 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900205',
    source: 'Mathlib · Analysis.Complex.Schwarz:293',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '施瓦茨型斜率上界的等号情形', en: 'Rigidity at a sharp Schwarz-type slope bound' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℂ E]，R₁, R₂ ∈ ℝ，f : ℂ → E，c, z₀ ∈ ℂ，[StrictConvexSpace ℝ E]。已知 DifferentiableOn ℂ f (Metric.ball c R₁)，MapsTo f (Metric.ball c R₁) (Metric.closedBall (f c) R₂)，z₀ ∈ Metric.ball c R₁，‖dslope f c z₀‖ = R₂/R₁。证明 EqOn f (fun z ↦ f c + (z − c) • dslope f c z₀) (Metric.ball c R₁)。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℂ E] and R₁, R₂ ∈ ℝ and f : ℂ → E and c, z₀ ∈ ℂ and [StrictConvexSpace ℝ E], assume DifferentiableOn ℂ f (Metric.ball c R₁) and MapsTo f (Metric.ball c R₁) (Metric.closedBall (f c) R₂) and z₀ ∈ Metric.ball c R₁ and ‖dslope f c z₀‖ = R₂/R₁. Prove that EqOn f (fun z ↦ f c + (z − c) • dslope f c z₀) (Metric.ball c R₁).',
    },
    prelude: `open Set
open scoped Pointwise Classical`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℂ E] {R₁ R₂ : ℝ} {f : ℂ → E} {c z₀ : ℂ} [StrictConvexSpace ℝ E], DifferentiableOn ℂ f (Metric.ball c R₁) → MapsTo f (Metric.ball c R₁) (Metric.closedBall (f c) R₂) → z₀ ∈ Metric.ball c R₁ → ‖dslope f c z₀‖ = R₂ / R₁ → EqOn f (fun z ↦ f c + (z - c) • dslope f c z₀) (Metric.ball c R₁)',
    hint: {
      zh: '归一化两个圆盘，对去除中心奇点的差商使用最大模原理。',
      en: 'Normalize both disks and apply the maximum modulus principle to the extended difference quotient.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Abhimanyu Pallavi Sudhir
  {
    id: 'P900206',
    source: 'Mathlib · Analysis.Complex.Trigonometric:627',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '复正弦的三阶误差估计', en: 'A cubic estimate for complex sine' },
    description: {
      zh: '设 x 为复数。已知 ‖x‖ ≤ 1。证明 ‖Complex.sin x − x‖ ≤ ‖Complex.sin x‖³。',
      en: 'Let x be a complex number. Assume ‖x‖ ≤ 1. Prove that ‖Complex.sin x − x‖ ≤ ‖Complex.sin x‖³.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {x : ℂ}, ‖x‖ ≤ 1 → ‖Complex.sin x - x‖ ≤ ‖Complex.sin x‖ ^ 3',
    hint: {
      zh: '用幂级数估计正弦与一次项的差，并给正弦模长建立下界。',
      en: 'Bound the higher-order terms of the sine series and derive a lower bound on the sine norm.',
    },
  },
  // Copyright (c) 2026 Stefan Kebekus. All rights reserved. Authors: Stefan Kebekus
  {
    id: 'P900207',
    source: 'Mathlib · Analysis.Complex.ValueDistribution.LogDerivLemma:51',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '正对数的圆周平均估计', en: 'A circle average bound for the positive logarithm' },
    description: {
      zh: '设 u : ℂ → ℝ，r ∈ ℝ。已知 ∀ z ∈ Metric.sphere 0 |r|, 0 ≤ u z，CircleIntegrable u 0 r。证明 circleAverage (log⁺ ∘ u) 0 r ≤ log⁺ (circleAverage u 0 r) + log 2。',
      en: 'Given u : ℂ → ℝ and r ∈ ℝ, assume ∀ z ∈ Metric.sphere 0 |r|, 0 ≤ u z and CircleIntegrable u 0 r. Prove that circleAverage (log⁺ ∘ u) 0 r ≤ log⁺ (circleAverage u 0 r) + log 2.',
    },
    prelude: `open Real
open scoped Pointwise Classical`,
    statement:
      '∀ {u : ℂ → ℝ} {r : ℝ}, (∀ z ∈ Metric.sphere 0 |r|, 0 ≤ u z) → CircleIntegrable u 0 r → circleAverage (log⁺ ∘ u) 0 r ≤ log⁺ (circleAverage u 0 r) + Real.log 2',
    hint: {
      zh: '以 log(1+u) 控制正对数，再利用对数的凹性。',
      en: 'Majorize the positive logarithm by log(1+u) and exploit concavity.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900208',
    source: 'Mathlib · Analysis.Convex.Combination:189',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '有限加权重心留在凸集内', en: 'Weighted centers of mass in convex sets' },
    description: {
      zh: '设 R : Type，E : Type，ι : Type，[Field R]，[AddCommGroup E]，[_root_.Module R E]，s : Set E，t : Finset ι，w : ι → R，z : ι → E，[LinearOrder R]，[IsStrictOrderedRing R]。已知 Convex R s，∀ i ∈ t, 0 ≤ w i。证明 0 < ∑ i ∈ t, w i → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ s。',
      en: 'Given R : Type and E : Type and ι : Type and [Field R] and [AddCommGroup E] and [_root_.Module R E] and s : Set E and t : Finset ι and w : ι → R and z : ι → E and [LinearOrder R] and [IsStrictOrderedRing R], assume Convex R s and ∀ i ∈ t, 0 ≤ w i. Prove that 0 < ∑ i ∈ t, w i → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ s.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {R : Type} {E : Type} {ι : Type} [Field R] [AddCommGroup E] [_root_.Module R E] {s : Set E} {t : Finset ι} {w : ι → R} {z : ι → E} [LinearOrder R] [IsStrictOrderedRing R], Convex R s → (∀ i ∈ t, 0 ≤ w i) → 0 < ∑ i ∈ t, w i → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ s',
    hint: {
      zh: '先把权重归一化，再归纳合并两个非零权重。',
      en: 'Normalize the weights and inductively combine two nonzero contributions.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900209',
    source: 'Mathlib · Analysis.Convex.Combination:615',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '单纯形的凸包与闭内部', en: 'The convex hull of a simplex' },
    description: {
      zh: '设 𝕜 : Type，V : Type，[Field 𝕜]，[LinearOrder 𝕜]，[IsOrderedRing 𝕜]，[AddCommGroup V]，[_root_.Module 𝕜 V]，n ∈ ℕ，s : Affine.Simplex 𝕜 V n。证明 (convexHull 𝕜) (Set.range s.points) = s.closedInterior。',
      en: 'Given 𝕜 : Type and V : Type and [Field 𝕜] and [LinearOrder 𝕜] and [IsOrderedRing 𝕜] and [AddCommGroup V] and [_root_.Module 𝕜 V] and n ∈ ℕ and s : Affine.Simplex 𝕜 V n, prove that (convexHull 𝕜) (Set.range s.points) = s.closedInterior.',
    },
    statement:
      '∀ {𝕜 : Type} {V : Type} [Field 𝕜] [LinearOrder 𝕜] [IsOrderedRing 𝕜] [AddCommGroup V] [_root_.Module 𝕜 V] {n : ℕ} (s : Affine.Simplex 𝕜 V n), (convexHull 𝕜) (Set.range s.points) = s.closedInterior',
    hint: {
      zh: '把凸组合系数与顶点的重心坐标逐一对应。',
      en: 'Identify the convex combination coefficients with barycentric coordinates.',
    },
  },
  // Copyright (c) 2023 Yaël Dillies, Zichen Wang. All rights reserved. Authors: Yaël Dillies, Zichen Wang
  {
    id: 'P900210',
    source: 'Mathlib · Analysis.Convex.Continuous:229',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '凸函数在相对内部局部利普希茨', en: 'Local Lipschitz continuity on the relative interior' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，C : Set E，f : E → ℝ，[FiniteDimensional ℝ E]。已知 ConvexOn ℝ C f。证明 LocallyLipschitzOn (intrinsicInterior ℝ C) f。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and C : Set E and f : E → ℝ and [FiniteDimensional ℝ E], assume ConvexOn ℝ C f. Prove that LocallyLipschitzOn (intrinsicInterior ℝ C) f.',
    },
    prelude: 'open Polynomial',
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] {C : Set E} {f : E → ℝ} [FiniteDimensional ℝ E], ConvexOn ℝ C f → LocallyLipschitzOn (intrinsicInterior ℝ C) f',
    hint: {
      zh: '转到仿射包内，在一个小邻域建立上下界后控制割线斜率。',
      en: 'Work in the affine span and use local upper and lower bounds to control secant slopes.',
    },
  },
  // Copyright (c) 2019 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Yury Kudryashov, David Loeffler
  {
    id: 'P900211',
    source: 'Mathlib · Analysis.Convex.Deriv:492',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '凸函数右导数的单调性', en: 'Monotonicity of right derivatives of convex functions' },
    description: {
      zh: '设 S : Set ℝ，f : ℝ → ℝ。已知 ConvexOn ℝ S f。证明 MonotoneOn (fun x ↦ derivWithin f (Set.Ioi x) x) (interior S)。',
      en: 'Given S : Set ℝ and f : ℝ → ℝ, assume ConvexOn ℝ S f. Prove that MonotoneOn (fun x ↦ derivWithin f (Set.Ioi x) x) (interior S).',
    },
    statement:
      '∀ {S : Set ℝ} {f : ℝ → ℝ}, ConvexOn ℝ S f → MonotoneOn (fun x ↦ derivWithin f (Set.Ioi x) x) (interior S)',
    hint: {
      zh: '用两点之间的割线斜率分别控制两端的右导数。',
      en: 'Use the secant slope between two points to separate their right derivatives.',
    },
  },
  // Copyright (c) 2019 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Yury Kudryashov, David Loeffler
  {
    id: 'P900212',
    source: 'Mathlib · Analysis.Convex.Deriv:531',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '凸函数左右导数的次序', en: 'Ordering the one-sided derivatives of a convex function' },
    description: {
      zh: '设 S : Set ℝ，f : ℝ → ℝ，x ∈ ℝ。已知 ConvexOn ℝ S f，x ∈ interior S。证明 derivWithin f (Set.Iio x) x ≤ derivWithin f (Set.Ioi x) x。',
      en: 'Given S : Set ℝ and f : ℝ → ℝ and x ∈ ℝ, assume ConvexOn ℝ S f and x ∈ interior S. Prove that derivWithin f (Set.Iio x) x ≤ derivWithin f (Set.Ioi x) x.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {S : Set ℝ} {f : ℝ → ℝ} {x : ℝ}, ConvexOn ℝ S f → x ∈ interior S → derivWithin f (Set.Iio x) x ≤ derivWithin f (Set.Ioi x) x',
    hint: {
      zh: '取左、右各一点比较割线斜率，再分别取单侧极限。',
      en: 'Compare secants to the left and right and pass to the one-sided limits.',
    },
  },
  // Copyright (c) 2024 Bhavik Mehta. All rights reserved. Authors: Bhavik Mehta
  {
    id: 'P900213',
    source: 'Mathlib · Analysis.Convex.DoublyStochasticMatrix:151',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '双随机矩阵的标量倍数', en: 'Scalar multiples of doubly stochastic matrices' },
    description: {
      zh: "设 R : Type，n : Type，[Fintype n]，[DecidableEq n]，[Semifield R]，[LinearOrder R]，[IsStrictOrderedRing R]，M : Matrix n n R，s : R。已知 0 ≤ s。证明 (∃ M' ∈ doublyStochastic R n, M = s • M') ↔ (∀ (i j : n), 0 ≤ M i j) ∧ (∀ (i : n), ∑ j, M i j = s) ∧ ∀ (j : n), ∑ i, M i j = s。",
      en: "Given R : Type and n : Type and [Fintype n] and [DecidableEq n] and [Semifield R] and [LinearOrder R] and [IsStrictOrderedRing R] and M : Matrix n n R and s : R, assume 0 ≤ s. Prove that (∃ M' ∈ doublyStochastic R n, M = s • M') ↔ (∀ (i j : n), 0 ≤ M i j) ∧ (∀ (i : n), ∑ j, M i j = s) ∧ ∀ (j : n), ∑ i, M i j = s.",
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {R : Type} {n : Type} [Fintype n] [DecidableEq n] [Semifield R] [LinearOrder R] [IsStrictOrderedRing R] {M : Matrix n n R} {s : R}, 0 ≤ s → ((∃ M' ∈ doublyStochastic R n, M = s • M') ↔ (∀ (i j : n), 0 ≤ M i j) ∧ (∀ (i : n), ∑ j, M i j = s) ∧ ∀ (j : n), ∑ i, M i j = s)",
    hint: {
      zh: '将公共行列和作为缩放因子，单独处理它等于零的情形。',
      en: 'Scale by the common row and column sum and handle zero separately.',
    },
  },
  // Copyright (c) 2021 Yaël Dillies, Bhavik Mehta. All rights reserved. Authors: Yaël Dillies, Bhavik Mehta
  {
    id: 'P900214',
    source: 'Mathlib · Analysis.Convex.Gauge:207',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '闵可夫斯基泛函的次可加性', en: 'Subadditivity of the Minkowski functional' },
    description: {
      zh: '设 E : Type，[AddCommGroup E]，[_root_.Module ℝ E]，s : Set E。已知 Convex ℝ s，Absorbent ℝ s。证明 ∀ (x y : E), gauge s (x + y) ≤ gauge s x + gauge s y。',
      en: 'Given E : Type and [AddCommGroup E] and [_root_.Module ℝ E] and s : Set E, assume Convex ℝ s and Absorbent ℝ s. Prove ∀ (x y : E), gauge s (x + y) ≤ gauge s x + gauge s y.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {E : Type} [AddCommGroup E] [_root_.Module ℝ E] {s : Set E}, Convex ℝ s → Absorbent ℝ s → ∀ (x y : E), gauge s (x + y) ≤ gauge s x + gauge s y',
    hint: {
      zh: '选略大于两泛函值的缩放因子，再对归一化向量取凸组合。',
      en: 'Choose scale factors just above the two gauge values and combine the normalized vectors convexly.',
    },
  },
  // Copyright (c) 2020 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900215',
    source: 'Mathlib · Analysis.Convex.Integral:57',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '闭凸集中的向量值积分', en: 'Integrating maps with values in a closed convex set' },
    description: {
      zh: '设 α : Type，E : Type，m0 : MeasurableSpace α，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[CompleteSpace E]，μ : Measure α，s : Set E，f : α → E，[IsProbabilityMeasure μ]。已知 Convex ℝ s，IsClosed s，∀ᵐ (x : α) ∂μ, f x ∈ s，Integrable f μ。证明 ∫ (x : α), f x ∂μ ∈ s。',
      en: 'Given α : Type and E : Type and m0 : MeasurableSpace α and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [CompleteSpace E] and μ : Measure α and s : Set E and f : α → E and [IsProbabilityMeasure μ], assume Convex ℝ s and IsClosed s and ∀ᵐ (x : α) ∂μ, f x ∈ s and Integrable f μ. Prove that ∫ (x : α), f x ∂μ ∈ s.',
    },
    prelude: `open MeasureTheory
open scoped Classical`,
    statement:
      '∀ {α : Type} {E : Type} {m0 : MeasurableSpace α} [NormedAddCommGroup E] [NormedSpace ℝ E] [CompleteSpace E] {μ : Measure α} {s : Set E} {f : α → E} [IsProbabilityMeasure μ], Convex ℝ s → IsClosed s → (∀ᵐ (x : α) ∂μ, f x ∈ s) → Integrable f μ → ∫ (x : α), f x ∂μ ∈ s',
    hint: {
      zh: '先证明简单函数的情形，再利用闭性取极限。',
      en: 'Prove the claim for simple functions and pass to a limit using closedness.',
    },
  },
  // Copyright (c) 2022 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900216',
    source: 'Mathlib · Analysis.Convex.Measure:37',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '凸集边界的平移不变测度', en: 'Haar measure of the boundary of a convex set' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[MeasurableSpace E]，[BorelSpace E]，[FiniteDimensional ℝ E]，μ : Measure E，[μ.IsAddHaarMeasure]，s : Set E。已知 Convex ℝ s。证明 μ (frontier s) = 0。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [MeasurableSpace E] and [BorelSpace E] and [FiniteDimensional ℝ E] and μ : Measure E and [μ.IsAddHaarMeasure] and s : Set E, assume Convex ℝ s. Prove that μ (frontier s) = 0.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [MeasurableSpace E] [BorelSpace E] [FiniteDimensional ℝ E] (μ : Measure E) [μ.IsAddHaarMeasure] {s : Set E}, Convex ℝ s → μ (frontier s) = 0',
    hint: {
      zh: '分开讨论内部为空和非空的情形，后者可围绕内点伸缩。',
      en: 'Separate empty interior from the case allowing dilations about an interior point.',
    },
  },
  // Copyright (c) 2020 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Heather Macbeth
  {
    id: 'P900217',
    source: 'Mathlib · Analysis.Convex.SpecificFunctions.Basic:69',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '正半轴上对数的严格凹性', en: 'Strict concavity of the logarithm' },
    description: {
      zh: '证明 StrictConcaveOn ℝ (Set.Ioi 0) log。',
      en: 'Prove that StrictConcaveOn ℝ (Set.Ioi 0) log.',
    },
    statement: 'StrictConcaveOn ℝ (Set.Ioi 0) Real.log',
    hint: {
      zh: '先证明导函数在正半轴严格递减，再比较两段割线斜率。',
      en: 'Use the strictly decreasing derivative to compare adjacent secant slopes.',
    },
  },
  // Copyright (c) 2020 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Heather Macbeth
  {
    id: 'P900218',
    source: 'Mathlib · Analysis.Convex.SpecificFunctions.Basic:104',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '严格伯努利不等式', en: 'The strict Bernoulli inequality' },
    description: {
      zh: '设 s 为实数。已知 -1 ≤ s，s ≠ 0。证明 ∀ {p : ℝ}, 1 < p → 1 + p·s < (1 + s)^p。',
      en: 'Let s be a real number. Assume -1 ≤ s and s ≠ 0. Prove ∀ {p : ℝ}, 1 < p → 1 + p·s < (1 + s)^p.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {s : ℝ}, -1 ≤ s → s ≠ 0 → ∀ {p : ℝ}, 1 < p → 1 + p * s < (1 + s) ^ p',
    hint: {
      zh: '比较严格凸幂函数与它在一处的切线。',
      en: 'Compare the strictly convex power function with its tangent at one.',
    },
  },
  // Copyright (c) 2019 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp, Yury Kudryashov, Yaël Dillies, Joël Riou
  {
    id: 'P900219',
    source: 'Mathlib · Analysis.Convex.StdSimplex:154',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '标准单纯形是基向量的凸包', en: 'The standard simplex as a convex hull' },
    description: {
      zh: '设 R : Type，ι : Type，[Field R]，[LinearOrder R]，[IsStrictOrderedRing R]，[Fintype ι]，[DecidableEq ι]。证明 (convexHull R) (Set.range fun i j ↦ if i = j then 1 else 0) = stdSimplex R ι。',
      en: 'Given R : Type and ι : Type and [Field R] and [LinearOrder R] and [IsStrictOrderedRing R] and [Fintype ι] and [DecidableEq ι], prove that (convexHull R) (Set.range fun i j ↦ if i = j then 1 else 0) = stdSimplex R ι.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ (R : Type) (ι : Type) [Field R] [LinearOrder R] [IsStrictOrderedRing R] [Fintype ι] [DecidableEq ι], (convexHull R) (Set.range fun i j ↦ if i = j then 1 else 0) = stdSimplex R ι',
    hint: {
      zh: '把点的非负坐标直接用作凸组合的权重。',
      en: 'Use the nonnegative coordinates as coefficients of a convex combination.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900220',
    source: 'Mathlib · Analysis.Convex.StrictCombination:32',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '严格凸集中的重心内点判据', en: 'When a barycenter is an interior point' },
    description: {
      zh: '设 R : Type，V : Type，ι : Type，[Field R]，[LinearOrder R]，[IsStrictOrderedRing R]，[TopologicalSpace V]，[AddCommGroup V]，[_root_.Module R V]，s : Set V，t : Finset ι，w : ι → R，z : ι → V。已知 StrictConvex R s，∀ i ∈ t, 0 ≤ w i。证明 ∀ (i j : ι), i ∈ t → j ∈ t → z i ≠ z j → w i ≠ 0 → w j ≠ 0 → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ interior s。',
      en: 'Given R : Type and V : Type and ι : Type and [Field R] and [LinearOrder R] and [IsStrictOrderedRing R] and [TopologicalSpace V] and [AddCommGroup V] and [_root_.Module R V] and s : Set V and t : Finset ι and w : ι → R and z : ι → V, assume StrictConvex R s and ∀ i ∈ t, 0 ≤ w i. Prove ∀ (i j : ι), i ∈ t → j ∈ t → z i ≠ z j → w i ≠ 0 → w j ≠ 0 → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ interior s.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {R : Type} {V : Type} {ι : Type} [Field R] [LinearOrder R] [IsStrictOrderedRing R] [TopologicalSpace V] [AddCommGroup V] [_root_.Module R V] {s : Set V} {t : Finset ι} {w : ι → R} {z : ι → V}, StrictConvex R s → (∀ i ∈ t, 0 ≤ w i) → ∀ (i j : ι), i ∈ t → j ∈ t → z i ≠ z j → w i ≠ 0 → w j ≠ 0 → (∀ i ∈ t, z i ∈ s) → t.centerMass w z ∈ interior s',
    hint: {
      zh: '先组合两个不同的正权重点，再加入其余点。',
      en: 'Combine two distinct positively weighted points before including the other terms.',
    },
  },
  // Copyright (c) 2022 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900221',
    source: 'Mathlib · Analysis.Convex.StrictConvexBetween:94',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '距离三角不等式的等号情形', en: 'Equality in the metric triangle inequality' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[NormedSpace ℝ V]，[StrictConvexSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，a b c : P。证明 dist a b + dist b c = dist a c ↔ Wbtw ℝ a b c。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [NormedSpace ℝ V] and [StrictConvexSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and a b c : P, prove that dist a b + dist b c = dist a c ↔ Wbtw ℝ a b c.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [NormedSpace ℝ V] [StrictConvexSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {a b c : P}, dist a b + dist b c = dist a c ↔ Wbtw ℝ a b c',
    hint: {
      zh: '将三个点的距离化成两个向量及其和的范数。',
      en: 'Express the distances as norms of two vectors and their sum.',
    },
  },
  // Copyright (c) 2025 Matteo Cipollina, Michail Karatarakis. All rights reserved. Authors: Matteo Cipollina, Michail Karatarakis
  {
    id: 'P900222',
    source: 'Mathlib · Analysis.Convex.TriangleEquality:94',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '有限向量和的范数何时可加', en: 'Equality for the norm of a finite vector sum' },
    description: {
      zh: '设 ι : Type，s : Finset ι，E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[StrictConvexSpace ℝ E]，v : ι → E。证明 ‖∑ i ∈ s, v i‖ = ∑ i ∈ s, ‖v i‖ ↔ ∃ c, ∀ i ∈ s, v i = ‖v i‖ • c。',
      en: 'Given ι : Type and s : Finset ι and E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [StrictConvexSpace ℝ E] and v : ι → E, prove that ‖∑ i ∈ s, v i‖ = ∑ i ∈ s, ‖v i‖ ↔ ∃ c, ∀ i ∈ s, v i = ‖v i‖ • c.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {ι : Type} {s : Finset ι} {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [StrictConvexSpace ℝ E] {v : ι → E}, ‖∑ i ∈ s, v i‖ = ∑ i ∈ s, ‖v i‖ ↔ ∃ c, ∀ i ∈ s, v i = ‖v i‖ • c',
    hint: {
      zh: '取总和的单位方向，检查每一项的三角不等式何时都取等。',
      en: 'Use the unit direction of the sum and track equality in each norm estimate.',
    },
  },
  // Copyright (c) 2021 Heather Macbeth. All rights reserved. Authors: Heather Macbeth, David Loeffler
  {
    id: 'P900223',
    source: 'Mathlib · Analysis.Fourier.AddCircle:464',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '区间傅里叶系数的帕塞瓦尔等式', en: 'Parseval’s identity for interval Fourier coefficients' },
    description: {
      zh: '设 a, b ∈ ℝ，f : ℝ → ℂ，hab : a < b。已知 MemLp f 2 (volume.restrict ((a, b]))。证明 HasSum (fun i ↦ ‖AddCircle.fourierCoeffOn hab f i‖²) ((b − a)⁻¹ • ∫ (x : ℝ) in a..b, ‖f x‖²)。',
      en: 'Given a, b ∈ ℝ and f : ℝ → ℂ and hab : a < b, assume MemLp f 2 (volume.restrict ((a, b])). Prove that HasSum (fun i ↦ ‖AddCircle.fourierCoeffOn hab f i‖²) ((b − a)⁻¹ • ∫ (x : ℝ) in a..b, ‖f x‖²).',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {a b : ℝ} {f : ℝ → ℂ} (hab : a < b), MemLp f 2 (volume.restrict (Set.Ioc a b)) → HasSum (fun i ↦ ‖AddCircle.fourierCoeffOn hab f i‖ ^ 2) ((b - a)⁻¹ • ∫ (x : ℝ) in a..b, ‖f x‖ ^ 2)',
    hint: {
      zh: '将区间规范化到圆群，再用正交基展开的范数恒等式。',
      en: 'Normalize the interval to the circle group and apply the orthonormal expansion identity.',
    },
  },
  // Copyright (c) 2019 Zhouhang Zhou. All rights reserved. Authors: Zhouhang Zhou, Sébastien Gouëzel, Frédéric Dupuis
  {
    id: 'P900224',
    source: 'Mathlib · Analysis.InnerProductSpace.Basic:685',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '反演后的距离公式', en: 'Distances after inversion' },
    description: {
      zh: '设 F : Type，[NormedAddCommGroup F]，[InnerProductSpace ℝ F]，x y : F。已知 x ≠ 0，y ≠ 0。证明 ∀ (R : ℝ), dist ((R/‖x‖)² • x) ((R/‖y‖)² • y) = R²/(‖x‖·‖y‖)·dist x y。',
      en: 'Given F : Type and [NormedAddCommGroup F] and [InnerProductSpace ℝ F] and x y : F, assume x ≠ 0 and y ≠ 0. Prove ∀ (R : ℝ), dist ((R/‖x‖)² • x) ((R/‖y‖)² • y) = R²/(‖x‖·‖y‖)·dist x y.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {F : Type} [NormedAddCommGroup F] [InnerProductSpace ℝ F] {x y : F}, x ≠ 0 → y ≠ 0 → ∀ (R : ℝ), dist ((R / ‖x‖) ^ 2 • x) ((R / ‖y‖) ^ 2 • y) = R ^ 2 / (‖x‖ * ‖y‖) * dist x y',
    hint: {
      zh: '展开变换后距离的平方，用内积公式约去公共因子。',
      en: 'Expand the squared transformed distance and collect factors with the inner-product formula.',
    },
  },
  // Copyright (c) 2025 Stefan Kebekus. All rights reserved. Authors: Stefan Kebekus
  {
    id: 'P900225',
    source: 'Mathlib · Analysis.InnerProductSpace.Harmonic.Constructions:113',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '解析函数对数模的调和性', en: 'Harmonicity of the log modulus' },
    description: {
      zh: '设 f : ℂ → ℂ，z ∈ ℂ。已知 AnalyticAt ℂ f z，f z ≠ 0。证明 InnerProductSpace.HarmonicAt (fun x ↦ log ‖f x‖) z。',
      en: 'Given f : ℂ → ℂ and z ∈ ℂ, assume AnalyticAt ℂ f z and f z ≠ 0. Prove that InnerProductSpace.HarmonicAt (fun x ↦ log ‖f x‖) z.',
    },
    statement:
      '∀ {f : ℂ → ℂ} {z : ℂ}, AnalyticAt ℂ f z → f z ≠ 0 → InnerProductSpace.HarmonicAt (fun x ↦ Real.log ‖f x‖) z',
    hint: {
      zh: '在非零点附近选局部解析对数并取实部。',
      en: 'Choose a local analytic logarithm near the nonzero value and take its real part.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900226',
    source: 'Mathlib · Analysis.InnerProductSpace.NormDet:305',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '体积伸缩与格拉姆行列式', en: 'Volume scaling and a Gram determinant' },
    description: {
      zh: '设 𝕜 : Type，U : Type，V : Type，[RCLike 𝕜]，[NormedAddCommGroup U]，[InnerProductSpace 𝕜 U]，[FiniteDimensional 𝕜 U]，[NormedAddCommGroup V]，[InnerProductSpace 𝕜 V]，ι : Type，[Fintype ι]，[DecidableEq ι]，f : U →ₗ[𝕜] V，b : OrthonormalBasis ι 𝕜 U。证明 ↑(f.normDet²) = (Matrix.gram 𝕜 fun x ↦ f (b x)).det。',
      en: 'Given 𝕜 : Type and U : Type and V : Type and [RCLike 𝕜] and [NormedAddCommGroup U] and [InnerProductSpace 𝕜 U] and [FiniteDimensional 𝕜 U] and [NormedAddCommGroup V] and [InnerProductSpace 𝕜 V] and ι : Type and [Fintype ι] and [DecidableEq ι] and f : U →ₗ[𝕜] V and b : OrthonormalBasis ι 𝕜 U, prove that ↑(f.normDet²) = (Matrix.gram 𝕜 fun x ↦ f (b x)).det.',
    },
    statement:
      '∀ {𝕜 : Type} {U : Type} {V : Type} [RCLike 𝕜] [NormedAddCommGroup U] [InnerProductSpace 𝕜 U] [FiniteDimensional 𝕜 U] [NormedAddCommGroup V] [InnerProductSpace 𝕜 V] {ι : Type} [Fintype ι] [DecidableEq ι] (f : U →ₗ[𝕜] V) (b : OrthonormalBasis ι 𝕜 U), ↑(f.normDet ^ 2) = (Matrix.gram 𝕜 fun x ↦ f (b x)).det',
    hint: {
      zh: '在正交规范基中写出映射矩阵，把格拉姆矩阵分解为共轭转置与原矩阵之积。',
      en: 'Use orthonormal coordinates and factor the Gram matrix as the conjugate transpose times the original matrix.',
    },
  },
  // Copyright (c) 2022 Joseph Myers. All rights reserved. Authors: Joseph Myers, Heather Macbeth
  {
    id: 'P900227',
    source: 'Mathlib · Analysis.InnerProductSpace.Orientation:246',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '定向体积形式的哈达玛界', en: 'Hadamard’s bound for oriented volume' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[InnerProductSpace ℝ E]，n ∈ ℕ，[_i : Fact (Module.finrank ℝ E = n)]，o : Orientation ℝ E (Fin n)，v : Fin n → E。证明 |o.volumeForm v| ≤ ∏ i, ‖v i‖。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [InnerProductSpace ℝ E] and n ∈ ℕ and [_i : Fact (Module.finrank ℝ E = n)] and o : Orientation ℝ E (Fin n) and v : Fin n → E, prove that |o.volumeForm v| ≤ ∏ i, ‖v i‖.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [InnerProductSpace ℝ E] {n : ℕ} [_i : Fact (Module.finrank ℝ E = n)] (o : Orientation ℝ E (Fin n)) (v : Fin n → E), |o.volumeForm v| ≤ ∏ i, ‖v i‖',
    hint: {
      zh: '逐步正交化向量，比较各垂直分量的范数与原范数。',
      en: 'Orthogonalize successively and compare each perpendicular component with the original norm.',
    },
  },
  // Copyright (c) 2019 Zhouhang Zhou. All rights reserved. Authors: Zhouhang Zhou, Sébastien Gouëzel, Frédéric Dupuis
  {
    id: 'P900228',
    source: 'Mathlib · Analysis.InnerProductSpace.Orthonormal:444',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '贝塞尔不等式与正交投影', en: 'Bessel’s inequality and orthogonal projection' },
    description: {
      zh: '设 𝕜 : Type，E : Type，[RCLike 𝕜]，[SeminormedAddCommGroup E]，[InnerProductSpace 𝕜 E]，ι : Type，x : E，v : ι → E，s : Finset ι。已知 Orthonormal 𝕜 v。证明 ∑ i ∈ s, ‖inner 𝕜 (v i) x‖² ≤ ‖x‖²。',
      en: 'Given 𝕜 : Type and E : Type and [RCLike 𝕜] and [SeminormedAddCommGroup E] and [InnerProductSpace 𝕜 E] and ι : Type and x : E and v : ι → E and s : Finset ι, assume Orthonormal 𝕜 v. Prove that ∑ i ∈ s, ‖inner 𝕜 (v i) x‖² ≤ ‖x‖².',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {𝕜 : Type} {E : Type} [RCLike 𝕜] [SeminormedAddCommGroup E] [InnerProductSpace 𝕜 E] {ι : Type} (x : E) {v : ι → E} {s : Finset ι}, Orthonormal 𝕜 v → ∑ i ∈ s, ‖inner 𝕜 (v i) x‖ ^ 2 ≤ ‖x‖ ^ 2',
    hint: {
      zh: '从 x 中减去有限个正交投影，展开余向量范数的平方。',
      en: 'Subtract the finite orthogonal projection from x and expand the squared residual norm.',
    },
  },
  // Copyright (c) 2022 Anatole Dedecker. All rights reserved. Authors: Moritz Doll, Frédéric Dupuis, Heather Macbeth
  {
    id: 'P900229',
    source: 'Mathlib · Analysis.InnerProductSpace.Symmetric:180',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '用二次型实值性刻画对称算子', en: 'Symmetric operators from real quadratic values' },
    description: {
      zh: '设 V : Type，[SeminormedAddCommGroup V]，[InnerProductSpace ℂ V]，T : V →ₗ[ℂ] V。证明 T.IsSymmetric ↔ ∀ (v : V), (starRingEnd ℂ) (inner ℂ (T v) v) = inner ℂ (T v) v。',
      en: 'Given V : Type and [SeminormedAddCommGroup V] and [InnerProductSpace ℂ V] and T : V →ₗ[ℂ] V, prove that T.IsSymmetric ↔ ∀ (v : V), (starRingEnd ℂ) (inner ℂ (T v) v) = inner ℂ (T v) v.',
    },
    statement:
      '∀ {V : Type} [SeminormedAddCommGroup V] [InnerProductSpace ℂ V] (T : V →ₗ[ℂ] V), T.IsSymmetric ↔ ∀ (v : V), (starRingEnd ℂ) (inner ℂ (T v) v) = inner ℂ (T v) v',
    hint: {
      zh: '将 x+y 和 x+iy 代入二次型，利用极化恢复混合项。',
      en: 'Polarize with x+y and x+iy to recover the mixed terms.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900230',
    source: 'Mathlib · Analysis.MeanInequalities:151',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '非归一化权重的算术几何平均不等式', en: 'AM–GM with unnormalized weights' },
    description: {
      zh: '设 ι : Type，s : Finset ι，w z : ι → ℝ。已知 ∀ i ∈ s, 0 ≤ w i。证明 0 < ∑ i ∈ s, w i → (∀ i ∈ s, 0 ≤ z i) → (∏ i ∈ s, z i^w i)^(∑ i ∈ s, w i)⁻¹ ≤ (∑ i ∈ s, w i·z i)/∑ i ∈ s, w i。',
      en: 'Given ι : Type and s : Finset ι and w z : ι → ℝ, assume ∀ i ∈ s, 0 ≤ w i. Prove that 0 < ∑ i ∈ s, w i → (∀ i ∈ s, 0 ≤ z i) → (∏ i ∈ s, z i^w i)^(∑ i ∈ s, w i)⁻¹ ≤ (∑ i ∈ s, w i·z i)/∑ i ∈ s, w i.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {ι : Type} (s : Finset ι) (w z : ι → ℝ), (∀ i ∈ s, 0 ≤ w i) → 0 < ∑ i ∈ s, w i → (∀ i ∈ s, 0 ≤ z i) → (∏ i ∈ s, z i ^ w i) ^ (∑ i ∈ s, w i)⁻¹ ≤ (∑ i ∈ s, w i * z i) / ∑ i ∈ s, w i',
    hint: {
      zh: '先除以权重总和，再在所有底数为正的情形取对数。',
      en: 'Normalize by the sum of weights and use logarithms when the bases are positive.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900231',
    source: 'Mathlib · Analysis.MeanInequalities:490',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '加权调和平均与几何平均', en: 'Weighted harmonic and geometric means' },
    description: {
      zh: '设 ι : Type，s : Finset ι，w z : ι → ℝ。已知 ∀ i ∈ s, 0 < w i。证明 ∑ i ∈ s, w i = 1 → (∀ i ∈ s, 0 < z i) → (∑ i ∈ s, w i/z i)⁻¹ ≤ ∏ i ∈ s, z i^w i。',
      en: 'Given ι : Type and s : Finset ι and w z : ι → ℝ, assume ∀ i ∈ s, 0 < w i. Prove that ∑ i ∈ s, w i = 1 → (∀ i ∈ s, 0 < z i) → (∑ i ∈ s, w i/z i)⁻¹ ≤ ∏ i ∈ s, z i^w i.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {ι : Type} (s : Finset ι) (w z : ι → ℝ), (∀ i ∈ s, 0 < w i) → ∑ i ∈ s, w i = 1 → (∀ i ∈ s, 0 < z i) → (∑ i ∈ s, w i / z i)⁻¹ ≤ ∏ i ∈ s, z i ^ w i',
    hint: { zh: '对各数的倒数使用加权算术几何平均不等式。', en: 'Apply weighted AM–GM to the reciprocals.' },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900232',
    source: 'Mathlib · Analysis.MeanInequalities:589',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '共轭指数的杨氏乘积不等式', en: 'Young’s product inequality for conjugate exponents' },
    description: {
      zh: '设 a b : ℝ≥0∞，p, q ∈ ℝ。已知 p.HolderConjugate q。证明 a·b ≤ a^p/ENNReal.ofReal p + b^q/ENNReal.ofReal q。',
      en: 'Given a b : ℝ≥0∞ and p, q ∈ ℝ, assume p.HolderConjugate q. Prove that a·b ≤ a^p/ENNReal.ofReal p + b^q/ENNReal.ofReal q.',
    },
    prelude: 'open scoped NNReal ENNReal Pointwise',
    statement:
      '∀ (a b : ℝ≥0∞) {p q : ℝ}, p.HolderConjugate q → a * b ≤ a ^ p / ENNReal.ofReal p + b ^ q / ENNReal.ofReal q',
    hint: {
      zh: '以两个共轭指数的倒数作为权重，分别处理无穷值。',
      en: 'Use reciprocal conjugate exponents as weights and treat infinite values separately.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900233',
    source: 'Mathlib · Analysis.MeanInequalities:603',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '扩充非负实数上的杨氏不等式取等条件', en: 'Equality in Young’s inequality with infinite values' },
    description: {
      zh: '设 a b : ℝ≥0∞，p, q ∈ ℝ。已知 p.HolderConjugate q。证明 a·b = a^p/ENNReal.ofReal p + b^q/ENNReal.ofReal q ↔ a = ∞ ∧ b ≠ 0 ∨ a ≠ 0 ∧ b = ∞ ∨ a^p = b^q。',
      en: 'Given a b : ℝ≥0∞ and p, q ∈ ℝ, assume p.HolderConjugate q. Prove that a·b = a^p/ENNReal.ofReal p + b^q/ENNReal.ofReal q ↔ a = ∞ ∧ b ≠ 0 ∨ a ≠ 0 ∧ b = ∞ ∨ a^p = b^q.',
    },
    prelude: 'open scoped NNReal ENNReal Pointwise',
    statement:
      '∀ (a b : ℝ≥0∞) {p q : ℝ}, p.HolderConjugate q → (a * b = a ^ p / ENNReal.ofReal p + b ^ q / ENNReal.ofReal q ↔ a = ∞ ∧ b ≠ 0 ∨ a ≠ 0 ∧ b = ∞ ∨ a ^ p = b ^ q)',
    hint: {
      zh: '把零与无穷分支单独列出，再研究有限正数情形的严格凸性。',
      en: 'Separate zero and infinity before using strict convexity for positive finite arguments.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900234',
    source: 'Mathlib · Analysis.MeanInequalities:1247',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '有限维幂范数的三角不等式', en: 'The triangle inequality for finite power norms' },
    description: {
      zh: '设 ι : Type，s : Finset ι，f g : ι → ℝ≥0∞，p ∈ ℝ。已知 1 ≤ p。证明 (∑ i ∈ s, (f i + g i)^p)^(1/p) ≤ (∑ i ∈ s, f i^p)^(1/p) + (∑ i ∈ s, g i^p)^(1/p)。',
      en: 'Given ι : Type and s : Finset ι and f g : ι → ℝ≥0∞ and p ∈ ℝ, assume 1 ≤ p. Prove that (∑ i ∈ s, (f i + g i)^p)^(1/p) ≤ (∑ i ∈ s, f i^p)^(1/p) + (∑ i ∈ s, g i^p)^(1/p).',
    },
    prelude: `open Finset
open scoped NNReal ENNReal Pointwise Classical`,
    statement:
      '∀ {ι : Type} (s : Finset ι) (f g : ι → ℝ≥0∞) {p : ℝ}, 1 ≤ p → (∑ i ∈ s, (f i + g i) ^ p) ^ (1 / p) ≤ (∑ i ∈ s, f i ^ p) ^ (1 / p) + (∑ i ∈ s, g i ^ p) ^ (1 / p)',
    hint: {
      zh: '把和的 p 次幂分成两项，分别与公共因子配对使用赫尔德不等式。',
      en: 'Split the pth power into two sums and pair each with the common factor using Hölder.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne, Jireh Loreaux
  {
    id: 'P900235',
    source: 'Mathlib · Analysis.MeanInequalities:1173',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '有限和的赫尔德不等式', en: 'Hölder’s inequality for finite sums' },
    description: {
      zh: '设 ι : Type，s : Finset ι，f g : ι → ℝ≥0∞，p, q ∈ ℝ。已知 p.HolderConjugate q。证明 ∑ i ∈ s, f i·g i ≤ (∑ i ∈ s, f i^p)^(1/p)·(∑ i ∈ s, g i^q)^(1/q)。',
      en: 'Given ι : Type and s : Finset ι and f g : ι → ℝ≥0∞ and p, q ∈ ℝ, assume p.HolderConjugate q. Prove that ∑ i ∈ s, f i·g i ≤ (∑ i ∈ s, f i^p)^(1/p)·(∑ i ∈ s, g i^q)^(1/q).',
    },
    prelude: `open Finset
open scoped NNReal ENNReal Pointwise Classical`,
    statement:
      '∀ {ι : Type} (s : Finset ι) (f g : ι → ℝ≥0∞) {p q : ℝ}, p.HolderConjugate q → ∑ i ∈ s, f i * g i ≤ (∑ i ∈ s, f i ^ p) ^ (1 / p) * (∑ i ∈ s, g i ^ q) ^ (1 / q)',
    hint: {
      zh: '先按两组幂和归一化，再逐项使用杨氏不等式。',
      en: 'Normalize by the power sums and apply Young’s inequality term by term.',
    },
  },
  // Copyright (c) 2019 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Sébastien Gouëzel, Rémy Degenne
  {
    id: 'P900236',
    source: 'Mathlib · Analysis.MeanInequalitiesPow:275',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.convexity,
    title: { zh: '加权幂函数的詹森不等式', en: 'Jensen’s inequality for weighted powers' },
    description: {
      zh: '设 ι : Type，s : Finset ι，w z : ι → ℝ≥0∞。证明 ∑ i ∈ s, w i = 1 → ∀ {p : ℝ}, 1 ≤ p → (∑ i ∈ s, w i·z i)^p ≤ ∑ i ∈ s, w i·z i^p。',
      en: 'Given ι : Type and s : Finset ι and w z : ι → ℝ≥0∞, prove that ∑ i ∈ s, w i = 1 → ∀ {p : ℝ}, 1 ≤ p → (∑ i ∈ s, w i·z i)^p ≤ ∑ i ∈ s, w i·z i^p.',
    },
    prelude: `open Finset
open scoped NNReal ENNReal Pointwise Classical`,
    statement:
      '∀ {ι : Type} (s : Finset ι) (w z : ι → ℝ≥0∞), ∑ i ∈ s, w i = 1 → ∀ {p : ℝ}, 1 ≤ p → (∑ i ∈ s, w i * z i) ^ p ≤ ∑ i ∈ s, w i * z i ^ p',
    hint: {
      zh: '先验证幂函数在非负半轴的凸性，再将权重读作凸组合系数。',
      en: 'Check convexity on the nonnegative axis and interpret the weights as convex coefficients.',
    },
  },
  // Copyright (c) 2019 Floris van Doorn. All rights reserved. Authors: Floris van Doorn
  {
    id: 'P900237',
    source: 'Mathlib · Analysis.Real.Cardinality:247',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '开区间的基数', en: 'The cardinality of a real open interval' },
    description: {
      zh: '设 a、b 为实数。已知 a < b。证明 Cardinal.mk ↑((a, b)) = Cardinal.continuum。',
      en: 'Let a and b be real numbers. Assume a < b. Prove that Cardinal.mk ↑((a, b)) = Cardinal.continuum.',
    },
    statement: '∀ {a b : ℝ}, a < b → Cardinal.mk ↑(Set.Ioo a b) = Cardinal.continuum',
    hint: {
      zh: '在实数轴与区间之间分别构造单射，再比较基数。',
      en: 'Construct injections both ways between the real line and the interval.',
    },
  },
  // Copyright (c) 2019 Floris van Doorn. All rights reserved. Authors: Floris van Doorn, Mario Carneiro
  {
    id: 'P900238',
    source: 'Mathlib · Analysis.Real.Pi.Bounds:32',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '嵌套根式给出的圆周率下界', en: 'Nested radical bounds for π' },
    description: {
      zh: '设 n 为自然数。证明 2^(n + 1)·√(2 − √TwoAddSeries 0 n) < π。',
      en: 'Let n be a natural number. Prove that 2^(n + 1)·√(2 − √TwoAddSeries 0 n) < π.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ (n : ℕ), 2 ^ (n + 1) * √(2 - sqrtTwoAddSeries 0 n) < π',
    hint: {
      zh: '用半角公式解释根式递推，再比较弦长与弧长。',
      en: 'Interpret the radical recursion by a half-angle formula and compare chord and arc lengths.',
    },
  },
  // Copyright (c) 2025 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900239',
    source: 'Mathlib · Analysis.SpecialFunctions.ArithmeticGeometricMean:91',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '算术几何平均迭代的一步收缩', en: 'One-step contraction of the arithmetic–geometric mean' },
    description: {
      zh: '设 x y : ℝ≥0。证明 dist (NNReal.√(x·y)) ((x + y)/2) ≤ dist x y/2。',
      en: 'Given x y : ℝ≥0, prove that dist (NNReal.√(x·y)) ((x + y)/2) ≤ dist x y/2.',
    },
    prelude: 'open scoped NNReal ENNReal Pointwise',
    statement: '∀ {x y : ℝ≥0}, dist (NNReal.sqrt (x * y)) ((x + y) / 2) ≤ dist x y / 2',
    hint: {
      zh: '按两数大小排序，比较几何平均与较小端点。',
      en: 'Order the two inputs and compare their geometric mean to the smaller endpoint.',
    },
  },
  // Copyright (c) 2021 Kim Morrison. All rights reserved. Authors: Kim Morrison
  {
    id: 'P900240',
    source: 'Mathlib · Analysis.SpecialFunctions.Bernstein:186',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '伯恩斯坦多项式的一致逼近', en: 'Uniform Bernstein approximation' },
    description: {
      zh: '设 E : Type，[AddCommGroup E]，[TopologicalSpace E]，[IsTopologicalAddGroup E]，[_root_.Module ℝ E]，[ContinuousSMul ℝ E]，[LocallyConvexSpace ℝ E]，f : C(↑unitInterval, E)。证明 Tendsto (fun n ↦ bernsteinApproximation n f) atTop (𝓝 f)。',
      en: 'Given E : Type and [AddCommGroup E] and [TopologicalSpace E] and [IsTopologicalAddGroup E] and [_root_.Module ℝ E] and [ContinuousSMul ℝ E] and [LocallyConvexSpace ℝ E] and f : C(↑unitInterval, E), prove that Tendsto (fun n ↦ bernsteinApproximation n f) atTop (𝓝 f).',
    },
    prelude: 'open Filter Topology',
    statement:
      '∀ {E : Type} [AddCommGroup E] [TopologicalSpace E] [IsTopologicalAddGroup E] [_root_.Module ℝ E] [ContinuousSMul ℝ E] [LocallyConvexSpace ℝ E] (f : C(↑unitInterval, E)), Tendsto (fun n ↦ bernsteinApproximation n f) atTop (𝓝 f)',
    hint: {
      zh: '利用一致连续性控制近处的项，用二项分布的方差控制远处的权重。',
      en: 'Use uniform continuity for nearby terms and binomial variance for the mass far away.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900241',
    source: 'Mathlib · Analysis.SpecialFunctions.Bessel:83',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '整数阶贝塞尔函数的负阶公式', en: 'Negative integral orders of Bessel functions' },
    description: {
      zh: '设 a ∈ ℤ，x ∈ ℂ。证明 Complex.besselJ (-↑a) x = (-1)^a·Complex.besselJ (↑a) x。',
      en: 'Given a ∈ ℤ and x ∈ ℂ, prove that Complex.besselJ (-↑a) x = (-1)^a·Complex.besselJ (↑a) x.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (a : ℤ) (x : ℂ), Complex.besselJ (-↑a) x = (-1) ^ a * Complex.besselJ (↑a) x',
    hint: {
      zh: '先处理非负整数阶，再移动幂级数下标并追踪交错符号。',
      en: 'Handle nonnegative orders first, then shift series indices and track signs.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900242',
    source: 'Mathlib · Analysis.SpecialFunctions.Bessel:122',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '贝塞尔函数的邻阶递推', en: 'An adjacent-order recurrence for Bessel functions' },
    description: {
      zh: '设 a、x 为复数。证明 2·a·Complex.besselJ a x = x·Complex.besselJ (a − 1) x + x·Complex.besselJ (a + 1) x。',
      en: 'Let a and x be complex numbers. Prove that 2·a·Complex.besselJ a x = x·Complex.besselJ (a − 1) x + x·Complex.besselJ (a + 1) x.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ (a x : ℂ), 2 * a * Complex.besselJ a x = x * Complex.besselJ (a - 1) x + x * Complex.besselJ (a + 1) x',
    hint: {
      zh: '将相邻阶的级数移到相同的幂次，再逐项比较系数。',
      en: 'Shift neighboring series to matching exponents and compare coefficients.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900243',
    source: 'Mathlib · Analysis.SpecialFunctions.Bessel:141',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '贝塞尔函数的降导数公式', en: 'Reducing a Bessel derivative to neighboring orders' },
    description: {
      zh: '设 a ∈ ℂ，x ∈ ℂ。已知 x ∈ Complex.slitPlane。证明 x·deriv (Complex.besselJ a) x = a·Complex.besselJ a x − x·Complex.besselJ (a + 1) x。',
      en: 'Given a ∈ ℂ and x ∈ ℂ, assume x ∈ Complex.slitPlane. Prove that x·deriv (Complex.besselJ a) x = a·Complex.besselJ a x − x·Complex.besselJ (a + 1) x.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ (a : ℂ) {x : ℂ}, x ∈ Complex.slitPlane → x * deriv (Complex.besselJ a) x = a * Complex.besselJ a x - x * Complex.besselJ (a + 1) x',
    hint: {
      zh: '对级数逐项求导，减去与原级数成比例的部分。',
      en: 'Differentiate the series termwise and subtract the part proportional to the original series.',
    },
  },
  // Copyright (c) 2022 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900244',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Basic:221',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '伽马积分的递推关系', en: 'Recurrence of the gamma integral' },
    description: {
      zh: '设 s 为复数。已知 0 < s.re。证明 (s + 1).GammaIntegral = s·s.GammaIntegral。',
      en: 'Let s be a complex number. Assume 0 < s.re. Prove that (s + 1).GammaIntegral = s·s.GammaIntegral.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {s : ℂ}, 0 < s.re → (s + 1).GammaIntegral = s * s.GammaIntegral',
    hint: {
      zh: '分部积分，分别验证零点和无穷远处边界项消失。',
      en: 'Integrate by parts and check the endpoint contributions at zero and infinity.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900245',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Beta:125',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '贝塔积分与伽马函数的乘积', en: 'Relating the beta integral to a gamma product' },
    description: {
      zh: '设 s、t 为复数。已知 0 < s.re，0 < t.re。证明 Complex.Gamma s·Complex.Gamma t = Complex.Gamma (s + t)·s.betaIntegral t。',
      en: 'Let s and t be complex numbers. Assume 0 < s.re and 0 < t.re. Prove that Complex.Gamma s·Complex.Gamma t = Complex.Gamma (s + t)·s.betaIntegral t.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {s t : ℂ}, 0 < s.re → 0 < t.re → Complex.Gamma s * Complex.Gamma t = Complex.Gamma (s + t) * s.betaIntegral t',
    hint: {
      zh: '将两重积分中的变量改为总和与第一个变量所占的比例。',
      en: 'In the double integral change variables to the sum and the fraction contributed by the first coordinate.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900246',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Beta:332',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '欧拉极限与复伽马函数', en: 'Euler’s limit for the complex gamma function' },
    description: {
      zh: '设 s 为复数。证明 Tendsto s.GammaSeq atTop (𝓝 (Complex.Gamma s))。',
      en: 'Let s be a complex number. Prove that Tendsto s.GammaSeq atTop (𝓝 (Complex.Gamma s)).',
    },
    prelude: 'open Filter Topology',
    statement: '∀ (s : ℂ), Tendsto s.GammaSeq atTop (𝓝 (Complex.Gamma s))',
    hint: {
      zh: '先在实部为正的范围内取极限，再用递推式延拓。',
      en: 'Prove convergence in the right half-plane first, then use the recurrence to extend it.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900247',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Beta:394',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '欧拉伽马反射公式', en: 'Euler’s gamma reflection formula' },
    description: {
      zh: '设 z 为复数。证明 Complex.Gamma z·Complex.Gamma (1 − z) = ↑π/Complex.sin (↑π·z)。',
      en: 'Let z be a complex number. Prove that Complex.Gamma z·Complex.Gamma (1 − z) = ↑π/Complex.sin (↑π·z).',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ (z : ℂ), Complex.Gamma z * Complex.Gamma (1 - z) = ↑π / Complex.sin (↑π * z)',
    hint: {
      zh: '同时展开 z 与 1−z 处的乘积，和正弦的无穷乘积比较。',
      en: 'Combine the products at z and 1−z and compare with the sine product.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900248',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Beta:423',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '伽马函数远离极点时非零', en: 'Nonvanishing of gamma away from poles' },
    description: {
      zh: '设 s 为复数。已知 ∀ (m : ℕ), s ≠ -↑m。证明 Complex.Gamma s ≠ 0。',
      en: 'Let s be a complex number. Assume ∀ (m : ℕ), s ≠ -↑m. Prove that Complex.Gamma s ≠ 0.',
    },
    statement: '∀ {s : ℂ}, (∀ (m : ℕ), s ≠ -↑m) → Complex.Gamma s ≠ 0',
    hint: {
      zh: '对非整数使用反射公式，正整数用递推公式。',
      en: 'Use reflection for nonintegers and the recurrence for positive integers.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900249',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Beta:574',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '勒让德伽马倍增公式', en: 'Legendre’s duplication formula' },
    description: {
      zh: '设 s 为复数。证明 Complex.Gamma s·Complex.Gamma (s + 1/2) = Complex.Gamma (2·s)·2^(1 − 2·s)·↑√π。',
      en: 'Let s be a complex number. Prove that Complex.Gamma s·Complex.Gamma (s + 1/2) = Complex.Gamma (2·s)·2^(1 − 2·s)·↑√π.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ (s : ℂ), Complex.Gamma s * Complex.Gamma (s + 1 / 2) = Complex.Gamma (2 * s) * 2 ^ (1 - 2 * s) * ↑√π',
    hint: {
      zh: '从两个参数相同的贝塔积分出发，利用关于中点的对称性。',
      en: 'Start with equal beta parameters and exploit symmetry about the midpoint.',
    },
  },
  // Copyright (c) 2026 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900250',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Digamma:74',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '双伽马函数的整数平移', en: 'Integer shifts of the digamma function' },
    description: {
      zh: '设 s 为复数。已知 ∀ (m : ℕ), s ≠ -↑m。证明 ∀ (n : ℕ), (s + ↑n).digamma = s.digamma + ∑ k ∈ Finset.range n, (s + ↑k)⁻¹。',
      en: 'Let s be a complex number. Assume ∀ (m : ℕ), s ≠ -↑m. Prove ∀ (n : ℕ), (s + ↑n).digamma = s.digamma + ∑ k ∈ Finset.range n, (s + ↑k)⁻¹.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {s : ℂ}, (∀ (m : ℕ), s ≠ -↑m) → ∀ (n : ℕ), (s + ↑n).digamma = s.digamma + ∑ k ∈ Finset.range n, (s + ↑k)⁻¹',
    hint: {
      zh: '对伽马递推式取对数导数，再把一步公式累加。',
      en: 'Logarithmically differentiate the gamma recurrence and sum the one-step shifts.',
    },
  },
  // Copyright (c) 2026 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900251',
    source: 'Mathlib · Analysis.SpecialFunctions.Gamma.Digamma:96',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '双伽马函数的反射公式', en: 'The digamma reflection formula' },
    description: {
      zh: '设 s 为复数。已知 ∀ (n : ℤ), s ≠ ↑n。证明 (1 − s).digamma = s.digamma + ↑π·Complex.cot (↑π·s)。',
      en: 'Let s be a complex number. Assume ∀ (n : ℤ), s ≠ ↑n. Prove that (1 − s).digamma = s.digamma + ↑π·Complex.cot (↑π·s).',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ {s : ℂ}, (∀ (n : ℤ), s ≠ ↑n) → (1 - s).digamma = s.digamma + ↑π * Complex.cot (↑π * s)',
    hint: {
      zh: '对伽马反射公式取对数导数，检查非整数条件保证的非零性。',
      en: 'Logarithmically differentiate the reflection formula and check nonvanishing away from integers.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900252',
    source: 'Mathlib · Analysis.SpecialFunctions.Gaussian.GaussianIntegral:290',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '正半轴上的高斯积分', en: 'The Gaussian integral on a half-line' },
    description: {
      zh: '设 b 为实数。证明 ∫ (x : ℝ) in Set.Ioi 0, rexp (-b·x²) = √(π/b)/2。',
      en: 'Let b be a real number. Prove that ∫ (x : ℝ) in Set.Ioi 0, rexp (-b·x²) = √(π/b)/2.',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement: '∀ (b : ℝ), ∫ (x : ℝ) in Set.Ioi 0, rexp (-b * x ^ 2) = √(π / b) / 2',
    hint: {
      zh: '对正系数用积分平方与极坐标，另行核对非正系数时的积分约定。',
      en: 'For positive coefficients square the integral and use polar coordinates. Check the integral convention for nonpositive coefficients.',
    },
  },
  // Copyright (c) 2021 Benjamin Davidson. All rights reserved. Authors: Benjamin Davidson
  {
    id: 'P900253',
    source: 'Mathlib · Analysis.SpecialFunctions.Integrals.Basic:443',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '二次式实幂的换元积分', en: 'Substitution in an integral of a real quadratic power' },
    description: {
      zh: '设 a、b、t 为实数。已知 t ≠ -1。证明 ∫ (x : ℝ) in a..b, x·(1 + x²)^t = (1 + b²)^(t + 1)/(2·(t + 1)) − (1 + a²)^(t + 1)/(2·(t + 1))。',
      en: 'Let a, b and t be real numbers. Assume t ≠ -1. Prove that ∫ (x : ℝ) in a..b, x·(1 + x²)^t = (1 + b²)^(t + 1)/(2·(t + 1)) − (1 + a²)^(t + 1)/(2·(t + 1)).',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {a b t : ℝ}, t ≠ -1 → ∫ (x : ℝ) in a..b, x * (1 + x ^ 2) ^ t = (1 + b ^ 2) ^ (t + 1) / (2 * (t + 1)) - (1 + a ^ 2) ^ (t + 1) / (2 * (t + 1))',
    hint: {
      zh: '用 1+x² 的幂构造原函数，再验证导数。',
      en: 'Build an antiderivative from a power of 1+x² and differentiate it.',
    },
  },
  // Copyright (c) 2021 Benjamin Davidson. All rights reserved. Authors: Benjamin Davidson
  {
    id: 'P900254',
    source: 'Mathlib · Analysis.SpecialFunctions.Integrals.Basic:578',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '含奇次余弦的三角积分', en: 'Trigonometric integrals with an odd cosine power' },
    description: {
      zh: '设 a, b ∈ ℝ，m, n ∈ ℕ。证明 ∫ (x : ℝ) in a..b, sin x^m·cos x^(2·n + 1) = ∫ (u : ℝ) in sin a..sin b, u^m·(1 − u²)^n。',
      en: 'Given a, b ∈ ℝ and m, n ∈ ℕ, prove that ∫ (x : ℝ) in a..b, sin x^m·cos x^(2·n + 1) = ∫ (u : ℝ) in sin a..sin b, u^m·(1 − u²)^n.',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {a b : ℝ} (m n : ℕ), ∫ (x : ℝ) in a..b, sin x ^ m * cos x ^ (2 * n + 1) = ∫ (u : ℝ) in sin a..sin b, u ^ m * (1 - u ^ 2) ^ n',
    hint: {
      zh: '分出一个余弦因子作微分，将其余偶次幂换成正弦多项式。',
      en: 'Reserve one cosine for the differential and rewrite the even powers in terms of sine.',
    },
  },
  // Copyright (c) 2021 Benjamin Davidson. All rights reserved. Authors: Benjamin Davidson
  {
    id: 'P900255',
    source: 'Mathlib · Analysis.SpecialFunctions.Integrals.Basic:662',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '单位半圆的面积积分', en: 'The area integral of a semicircle' },
    description: {
      zh: '证明 ∫ (x : ℝ) in -1..1, √(1 − x²) = π/2。',
      en: 'Prove that ∫ (x : ℝ) in -1..1, √(1 − x²) = π/2.',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement: '∫ (x : ℝ) in -1..1, √(1 - x ^ 2) = π / 2',
    hint: {
      zh: '令 x=sin t，利用所选区间中余弦非负消去根号。',
      en: 'Substitute x=sin t on an interval where cosine is nonnegative.',
    },
  },
  // Copyright (c) 2025 Stefan Kebekus. All rights reserved. Authors: Stefan Kebekus
  {
    id: 'P900256',
    source: 'Mathlib · Analysis.SpecialFunctions.Integrals.Log:49',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '对数正弦的定积分', en: 'A log-sine integral' },
    description: {
      zh: '证明 ∫ (x : ℝ) in 0..π/2, log (sin x) = -log 2·π/2。',
      en: 'Prove that ∫ (x : ℝ) in 0..π/2, log (sin x) = -log 2·π/2.',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement: '∫ (x : ℝ) in 0..π / 2, Real.log (sin x) = -Real.log 2 * π / 2',
    hint: {
      zh: '将 x 换成 π/2−x，两式相加后使用二倍角公式。',
      en: 'Reflect about π/4, add the integrals and use the double-angle formula.',
    },
  },
  // Copyright (c) 2025 Stefan Kebekus. All rights reserved. Authors: Stefan Kebekus
  {
    id: 'P900257',
    source: 'Mathlib · Analysis.SpecialFunctions.Integrals.PosLog:143',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '圆周上对数距离的平均值', en: 'Averaging log distance on the unit circle' },
    description: {
      zh: '设 a 为复数。证明 circleAverage (fun x ↦ log ‖x − a‖) 0 1 = log⁺ ‖a‖。',
      en: 'Let a be a complex number. Prove that circleAverage (fun x ↦ log ‖x − a‖) 0 1 = log⁺ ‖a‖.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ {a : ℂ}, circleAverage (fun x ↦ Real.log ‖x - a‖) 0 1 = log⁺ ‖a‖',
    hint: {
      zh: '按点在单位圆内、圆上或圆外分类，分别处理奇点。',
      en: 'Separate interior, boundary and exterior cases and account for the logarithmic singularity.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Abhimanyu Pallavi Sudhir, Jean Lo, Calle Sönne
  {
    id: 'P900258',
    source: 'Mathlib · Analysis.SpecialFunctions.Log.Deriv:222',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '对数幂级数的截断误差', en: 'Tail estimates for a logarithmic power series' },
    description: {
      zh: '设 x 为实数。已知 |x| < 1。证明 ∀ (n : ℕ), |∑ i ∈ Finset.range n, x^(i + 1)/(↑i + 1) + log (1 − x)| ≤ |x|^(n + 1)/(1 − |x|)。',
      en: 'Let x be a real number. Assume |x| < 1. Prove ∀ (n : ℕ), |∑ i ∈ Finset.range n, x^(i + 1)/(↑i + 1) + log (1 − x)| ≤ |x|^(n + 1)/(1 − |x|).',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {x : ℝ}, |x| < 1 → ∀ (n : ℕ), |∑ i ∈ Finset.range n, x ^ (i + 1) / (↑i + 1) + Real.log (1 - x)| ≤ |x| ^ (n + 1) / (1 - |x|)',
    hint: {
      zh: '从第一个被截去的幂开始，用绝对值的等比级数控制尾项。',
      en: 'Starting at the first omitted power bound the absolute tail by a geometric series.',
    },
  },
  // Copyright (c) 2025 Alastair Irving. All rights reserved. Authors: Alastair Irving, Michael Stoll, Terence Tao
  {
    id: 'P900259',
    source: 'Mathlib · Analysis.SpecialFunctions.Log.InvLog:36',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '对数倒数函数在零处不可微', en: 'Nondifferentiability of the reciprocal logarithm at zero' },
    description: {
      zh: '证明 ¬DifferentiableAt ℝ (fun x ↦ (log x)⁻¹) 0。',
      en: 'Prove ¬DifferentiableAt ℝ (fun x ↦ (log x)⁻¹) 0.',
    },
    prelude: 'open scoped Pointwise',
    statement: '¬DifferentiableAt ℝ (fun x ↦ (Real.log x)⁻¹) 0',
    hint: {
      zh: '研究正侧差商中的 x log x，检查其倒数能否有有限极限。',
      en: 'Analyze x log x in the right difference quotient and test whether its reciprocal can have a finite limit.',
    },
  },
  // Copyright (c) 2026 Terence Tao. All rights reserved. Authors: Terence Tao
  {
    id: 'P900260',
    source: 'Mathlib · Analysis.SpecialFunctions.Log.Sum:53',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '对数离散和的积分上界', en: 'An integral upper bound for a discrete logarithmic sum' },
    description: {
      zh: '设 x 为实数。已知 1 ≤ x。证明 ∑ n ∈ Finset.Ioc 0 ⌊x⌋₊, log ↑n ≤ x·log x − x + log x + 1。',
      en: 'Let x be a real number. Assume 1 ≤ x. Prove that ∑ n ∈ Finset.Ioc 0 ⌊x⌋₊, log ↑n ≤ x·log x − x + log x + 1.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement: '∀ {x : ℝ}, 1 ≤ x → ∑ n ∈ Finset.Ioc 0 ⌊x⌋₊, Real.log ↑n ≤ x * Real.log x - x + Real.log x + 1',
    hint: {
      zh: '利用对数单调性在相邻整数间比较矩形面积与积分。',
      en: 'Compare rectangles on consecutive unit intervals with the integral of the increasing logarithm.',
    },
  },
  // Copyright (c) 2024 Chris Birkbeck. All rights reserved. Authors: Chris Birkbeck
  {
    id: 'P900261',
    source: 'Mathlib · Analysis.SpecialFunctions.Log.Summable:54',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '从复数族可和性推出无穷乘积收敛', en: 'From summability to convergence of a complex product' },
    description: {
      zh: '设 ι : Type，f : ι → ℂ。已知 Summable f。证明 Multipliable fun i ↦ 1 + f i。',
      en: 'Given ι : Type and f : ι → ℂ, assume Summable f. Prove that Multipliable fun i ↦ 1 + f i.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {ι : Type} {f : ι → ℂ}, Summable f → Multipliable fun i ↦ 1 + f i',
    hint: {
      zh: '先将有限乘积展开为子集和，再用绝对收敛控制其尾部。',
      en: 'Expand finite products over subsets and control the tails by absolute convergence.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900262',
    source: 'Mathlib · Analysis.SpecialFunctions.PolarCoord:103',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '极坐标逆变换的全导数', en: 'The differential of the inverse polar map' },
    description: {
      zh: '设 p : ℝ × ℝ。证明 HasFDerivAt (↑polarCoord.symm) (fderivPolarCoordSymm p) p。',
      en: 'Given p : ℝ × ℝ, prove that HasFDerivAt (↑polarCoord.symm) (fderivPolarCoordSymm p) p.',
    },
    statement: '∀ (p : ℝ × ℝ), HasFDerivAt (↑polarCoord.symm) (fderivPolarCoordSymm p) p',
    hint: {
      zh: '分别对径向变量和角度变量求导，再合并成线性映射。',
      en: 'Differentiate the radial and angular components and combine them into a linear map.',
    },
  },
  // Copyright (c) 2026 Moritz Doll. All rights reserved. Authors: Moritz Doll
  {
    id: 'P900263',
    source: 'Mathlib · Analysis.SpecialFunctions.RegularizedHypergeometric:329',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '正则化超几何级数的收敛半径', en: 'Radius of a regularized hypergeometric series' },
    description: {
      zh: '设 a b : Multiset ℂ。已知 a.card = b.card + 1，∀ j ∈ a, ∀ (k : ℕ), j ≠ -↑k。证明 (Complex.regularizedHGFunSeries a b).radius = 1。',
      en: 'Given a b : Multiset ℂ, assume a.card = b.card + 1 and ∀ j ∈ a, ∀ (k : ℕ), j ≠ -↑k. Prove that (Complex.regularizedHGFunSeries a b).radius = 1.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {a b : Multiset ℂ}, a.card = b.card + 1 → (∀ j ∈ a, ∀ (k : ℕ), j ≠ -↑k) → (Complex.regularizedHGFunSeries a b).radius = 1',
    hint: {
      zh: '写出相邻系数之比，利用参数个数抵消最高次幂。',
      en: 'Compute the coefficient ratio and use the parameter counts to cancel leading powers.',
    },
  },
  // Copyright (c) 2022 Moritz Firsching. All rights reserved. Authors: Moritz Firsching, Fabian Kruse, Nikolas Kuhn
  {
    id: 'P900264',
    source: 'Mathlib · Analysis.SpecialFunctions.Stirling:102',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '斯特林序列的对数差估计', en: 'Logarithmic differences in Stirling’s sequence' },
    description: {
      zh: '设 n 为自然数。证明 log (Stirling.stirlingSeq n) − log (Stirling.stirlingSeq (n + 1)) ≤ 1/(12·↑n·(↑n + 1))。',
      en: 'Let n be a natural number. Prove that log (Stirling.stirlingSeq n) − log (Stirling.stirlingSeq (n + 1)) ≤ 1/(12·↑n·(↑n + 1)).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ (n : ℕ), Real.log (Stirling.stirlingSeq n) - Real.log (Stirling.stirlingSeq (n + 1)) ≤ 1 / (12 * ↑n * (↑n + 1))',
    hint: {
      zh: '化简相邻项之比，再对对数使用带余项的级数估计。',
      en: 'Simplify the ratio of consecutive terms and estimate its logarithm with a remainder bound.',
    },
  },
  // Copyright (c) 2022 David Loeffler. All rights reserved. Authors: David Loeffler, Yaël Dillies, Bhavik Mehta
  {
    id: 'P900265',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Bounds:166',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '正弦函数的全局三次下界', en: 'A global cubic lower bound for sine' },
    description: {
      zh: '设 x 为正实数。证明 x − x³/6 < sin x。',
      en: 'Let x be a positive real number. Prove that x − x³/6 < sin x.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ {x : ℝ}, 0 < x → x - x ^ 3 / 6 < sin x',
    hint: {
      zh: '对两边之差反复求导，从零点起逐级恢复符号。',
      en: 'Differentiate the difference repeatedly and propagate signs back from zero.',
    },
  },
  // Copyright (c) 2026 Yuval Filmus. All rights reserved. Authors: Yuval Filmus
  {
    id: 'P900266',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Chebyshev.ChebyshevGauss:109',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '切比雪夫零点求积公式', en: 'Quadrature at Chebyshev zeros' },
    description: {
      zh: '设 n ∈ ℕ，P : ℝ[X]。已知 n ≠ 0，P.degree < 2·↑n。证明 ∫ (x : ℝ), eval x P ∂Chebyshev.measureT = Chebyshev.sumZeroes n P。',
      en: 'Given n ∈ ℕ and P : ℝ[X], assume n ≠ 0 and P.degree < 2·↑n. Prove that ∫ (x : ℝ), eval x P ∂Chebyshev.measureT = Chebyshev.sumZeroes n P.',
    },
    prelude: `open MeasureTheory Polynomial
open scoped Pointwise`,
    statement:
      '∀ {n : ℕ} {P : ℝ[X]}, n ≠ 0 → P.degree < 2 * ↑n → ∫ (x : ℝ), eval x P ∂Chebyshev.measureT = Chebyshev.sumZeroes n P',
    hint: {
      zh: '用切比雪夫多项式作基，逐个次数比较积分与节点和。',
      en: 'Use the Chebyshev basis and compare the integral and node sum degree by degree.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Abhimanyu Pallavi Sudhir, Jean Lo, Calle Sönne, Benjamin Davidson
  {
    id: 'P900267',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Complex:254',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '等差角正弦和的乘积公式', en: 'Summing sines in arithmetic progression' },
    description: {
      zh: '设 n ∈ ℕ，a, b ∈ ℂ。证明 Complex.sin (a/2)·∑ i ∈ Finset.range n, Complex.sin (a·↑i + b) = Complex.sin (↑n·a/2)·Complex.sin ((↑n − 1)·a/2 + b)。',
      en: 'Given n ∈ ℕ and a, b ∈ ℂ, prove that Complex.sin (a/2)·∑ i ∈ Finset.range n, Complex.sin (a·↑i + b) = Complex.sin (↑n·a/2)·Complex.sin ((↑n − 1)·a/2 + b).',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ (n : ℕ) (a b : ℂ), Complex.sin (a / 2) * ∑ i ∈ Finset.range n, Complex.sin (a * ↑i + b) = Complex.sin (↑n * a / 2) * Complex.sin ((↑n - 1) * a / 2 + b)',
    hint: {
      zh: '乘以步长半角的正弦后，将相邻余弦作差相消。',
      en: 'Multiply by the sine of half the step and telescope cosine differences.',
    },
  },
  // Copyright (c) 2024 Chris Birkbeck. All rights reserved. Authors: Chris Birkbeck
  {
    id: 'P900268',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Cotangent:62',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '余切函数的指数级数展开', en: 'Expanding cotangent as an exponential series' },
    description: {
      zh: "设 z : UpperHalfPlane。证明 ↑π·Complex.cot (↑π·↑z) = ↑π·i − 2·↑π·i·∑' (n : ℕ), Complex.exp (2·↑π·i·↑z)^n。",
      en: "Given z : UpperHalfPlane, prove that ↑π·Complex.cot (↑π·↑z) = ↑π·i − 2·↑π·i·∑' (n : ℕ), Complex.exp (2·↑π·i·↑z)^n.",
    },
    prelude: `open Real Finset
open scoped Pointwise Classical`,
    statement:
      "∀ (z : UpperHalfPlane), ↑π * Complex.cot (↑π * ↑z) = ↑π * Complex.I - 2 * ↑π * Complex.I * ∑' (n : ℕ), Complex.exp (2 * ↑π * Complex.I * ↑z) ^ n",
    hint: {
      zh: '用复指数改写余切，验证公比的模小于一。',
      en: 'Rewrite cotangent in exponentials and verify that the geometric ratio has norm below one.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900269',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.EulerSineProd:84',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '含复频率的三角积分降阶', en: 'A reduction formula for a complex-frequency integral' },
    description: {
      zh: '设 z ∈ ℂ，n ∈ ℕ。已知 2 ≤ n。证明 ∫ (x : ℝ) in 0..π/2, Complex.sin (2·z·↑x)·↑(sin x)·↑(cos x)^(n − 1) = (↑n/(2·z)·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^n) − (↑n − 1)/(2·z)·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^(n − 2)。',
      en: 'Given z ∈ ℂ and n ∈ ℕ, assume 2 ≤ n. Prove that ∫ (x : ℝ) in 0..π/2, Complex.sin (2·z·↑x)·↑(sin x)·↑(cos x)^(n − 1) = (↑n/(2·z)·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^n) − (↑n − 1)/(2·z)·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^(n − 2).',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ (z : ℂ) {n : ℕ}, 2 ≤ n → ∫ (x : ℝ) in 0..π / 2, Complex.sin (2 * z * ↑x) * ↑(sin x) * ↑(cos x) ^ (n - 1) = (↑n / (2 * z) * ∫ (x : ℝ) in 0..π / 2, Complex.cos (2 * z * ↑x) * ↑(cos x) ^ n) - (↑n - 1) / (2 * z) * ∫ (x : ℝ) in 0..π / 2, Complex.cos (2 * z * ↑x) * ↑(cos x) ^ (n - 2)',
    hint: {
      zh: '以正弦因子和余弦幂组合做分部积分。',
      en: 'Use integration by parts with the sine factor and a power of cosine.',
    },
  },
  // Copyright (c) 2023 David Loeffler. All rights reserved. Authors: David Loeffler
  {
    id: 'P900270',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.EulerSineProd:188',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '正弦函数的余弦积分表示', en: 'Representing sine by a cosine integral' },
    description: {
      zh: '设 z ∈ ℂ，n ∈ ℕ。证明 Complex.sin (↑π·z) = ((↑π·z·∏ j ∈ Finset.range n, (1 − z²/(↑j + 1)²))·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^(2·n))/↑(∫ (x : ℝ) in 0..π/2, cos x^(2·n))。',
      en: 'Given z ∈ ℂ and n ∈ ℕ, prove that Complex.sin (↑π·z) = ((↑π·z·∏ j ∈ Finset.range n, (1 − z²/(↑j + 1)²))·∫ (x : ℝ) in 0..π/2, Complex.cos (2·z·↑x)·↑(cos x)^(2·n))/↑(∫ (x : ℝ) in 0..π/2, cos x^(2·n)).',
    },
    prelude: `open Real MeasureTheory Finset
open scoped Pointwise Classical`,
    statement:
      '∀ (z : ℂ) (n : ℕ), Complex.sin (↑π * z) = ((↑π * z * ∏ j ∈ Finset.range n, (1 - z ^ 2 / (↑j + 1) ^ 2)) * ∫ (x : ℝ) in 0..π / 2, Complex.cos (2 * z * ↑x) * ↑(cos x) ^ (2 * n)) / ↑(∫ (x : ℝ) in 0..π / 2, cos x ^ (2 * n))',
    hint: {
      zh: '将分子分母的积分分别降阶，比较所得递推。',
      en: 'Reduce the powers in the two integrals and compare the resulting recurrences.',
    },
  },
  // Copyright (c) 2023 Eric Wieser. All rights reserved. Authors: Eric Wieser, Yaël Dillies
  {
    id: 'P900271',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Series:38',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.complex,
    title: { zh: '复余弦幂级数的收敛与求和', en: 'Summing the complex cosine series' },
    description: {
      zh: '设 z 为复数。证明 HasSum (fun n ↦ (z·i)^(2·n)/↑(2·n).factorial) (Complex.cos z)。',
      en: 'Let z be a complex number. Prove that HasSum (fun n ↦ (z·i)^(2·n)/↑(2·n).factorial) (Complex.cos z).',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (z : ℂ), HasSum (fun n ↦ (z * Complex.I) ^ (2 * n) / ↑(2 * n).factorial) (Complex.cos z)',
    hint: {
      zh: '把两个复指数级数相加，分离奇偶指标。',
      en: 'Add the two complex exponential series and separate even and odd indices.',
    },
  },
  // Copyright (c) 2023 Eric Wieser. All rights reserved. Authors: Eric Wieser, Yaël Dillies
  {
    id: 'P900272',
    source: 'Mathlib · Analysis.SpecialFunctions.Trigonometric.Series:128',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '正弦泰勒和的显式误差界', en: 'An explicit error for sine Taylor sums' },
    description: {
      zh: '设 r 为实数。已知 |r| ≤ 1。证明 ∀ (n : ℕ), |sin r − ∑ m ∈ Finset.range n, (-1)^m·r^(2·m + 1)/↑(2·m + 1).factorial| ≤ |r|^(2·n + 1)/↑(2·n + 1).factorial。',
      en: 'Let r be a real number. Assume |r| ≤ 1. Prove ∀ (n : ℕ), |sin r − ∑ m ∈ Finset.range n, (-1)^m·r^(2·m + 1)/↑(2·m + 1).factorial| ≤ |r|^(2·n + 1)/↑(2·n + 1).factorial.',
    },
    prelude: `open Real Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {r : ℝ}, |r| ≤ 1 → ∀ (n : ℕ), |sin r - ∑ m ∈ Finset.range n, (-1) ^ m * r ^ (2 * m + 1) / ↑(2 * m + 1).factorial| ≤ |r| ^ (2 * n + 1) / ↑(2 * n + 1).factorial',
    hint: {
      zh: '对所给范围内的交错级数验证各项绝对值的递减性。',
      en: 'Check that the alternating terms decrease in magnitude on the given range.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900273',
    source: 'Mathlib · Analysis.SpecificLimits.FloorPow:71',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '从稀疏子列恢复归一化极限', en: 'Recovering a normalized limit from sparse subsequences' },
    description: {
      zh: '设 u : ℕ → ℝ，l ∈ ℝ。已知 Monotone u。证明 ∀ (c : ℕ → ℝ), (∀ (k : ℕ), 1 < c k) → Tendsto c atTop (𝓝 1) → (∀ (k : ℕ), Tendsto (fun n ↦ u ⌊c k^n⌋₊/↑⌊c k^n⌋₊) atTop (𝓝 l)) → Tendsto (fun n ↦ u n/↑n) atTop (𝓝 l)。',
      en: 'Given u : ℕ → ℝ and l ∈ ℝ, assume Monotone u. Prove ∀ (c : ℕ → ℝ), (∀ (k : ℕ), 1 < c k) → Tendsto c atTop (𝓝 1) → (∀ (k : ℕ), Tendsto (fun n ↦ u ⌊c k^n⌋₊/↑⌊c k^n⌋₊) atTop (𝓝 l)) → Tendsto (fun n ↦ u n/↑n) atTop (𝓝 l).',
    },
    prelude: 'open Filter Topology',
    statement:
      '∀ (u : ℕ → ℝ) (l : ℝ), Monotone u → ∀ (c : ℕ → ℝ), (∀ (k : ℕ), 1 < c k) → Tendsto c atTop (𝓝 1) → (∀ (k : ℕ), Tendsto (fun n ↦ u ⌊c k ^ n⌋₊ / ↑⌊c k ^ n⌋₊) atTop (𝓝 l)) → Tendsto (fun n ↦ u n / ↑n) atTop (𝓝 l)',
    hint: {
      zh: '用相邻的几何下标夹住一般下标，再让几何比趋近一。',
      en: 'Bracket each index between consecutive geometric indices and let their ratio tend to one.',
    },
  },
  // Copyright (c) 2020 Sébastien Gouëzel. All rights reserved. Authors: Anatole Dedecker, Sébastien Gouëzel, Yury Kudryashov, Dylan MacKenzie, Patrick Massot
  {
    id: 'P900274',
    source: 'Mathlib · Analysis.SpecificLimits.Normed:574',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '带二项式权的几何级数', en: 'A geometric series with binomial weights' },
    description: {
      zh: '设 R : Type，[NormedRing R]，[HasSummableGeomSeries R]，k ∈ ℕ，r : R。已知 ‖r‖ < 1。证明 HasSum (fun n ↦ ↑((n + k).choose k)·r^n) (Ring.inverse (1 − r)^(k + 1))。',
      en: 'Given R : Type and [NormedRing R] and [HasSummableGeomSeries R] and k ∈ ℕ and r : R, assume ‖r‖ < 1. Prove that HasSum (fun n ↦ ↑((n + k).choose k)·r^n) (Ring.inverse (1 − r)^(k + 1)).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {R : Type} [NormedRing R] [HasSummableGeomSeries R] (k : ℕ) {r : R}, ‖r‖ < 1 → HasSum (fun n ↦ ↑((n + k).choose k) * r ^ n) (Ring.inverse (1 - r) ^ (k + 1))',
    hint: {
      zh: '将若干几何级数相乘，并按总次数统计卷积项。',
      en: 'Multiply geometric series and count convolution terms by total degree.',
    },
  },
  // Copyright (c) 2020 Sébastien Gouëzel. All rights reserved. Authors: Anatole Dedecker, Sébastien Gouëzel, Yury Kudryashov, Dylan MacKenzie, Patrick Massot
  {
    id: 'P900275',
    source: 'Mathlib · Analysis.SpecificLimits.Normed:858',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '最终比值有界的级数判别法', en: 'A ratio test with an eventual bound' },
    description: {
      zh: '设 α : Type，[SeminormedAddCommGroup α]，[CompleteSpace α]，f : ℕ → α，r ∈ ℝ。已知 r < 1，∀ᶠ (n : ℕ) in atTop, ‖f (n + 1)‖ ≤ r·‖f n‖。证明 Summable f。',
      en: 'Given α : Type and [SeminormedAddCommGroup α] and [CompleteSpace α] and f : ℕ → α and r ∈ ℝ, assume r < 1 and ∀ᶠ (n : ℕ) in atTop, ‖f (n + 1)‖ ≤ r·‖f n‖. Prove that Summable f.',
    },
    prelude: `open Filter Topology
open scoped Pointwise`,
    statement:
      '∀ {α : Type} [SeminormedAddCommGroup α] [CompleteSpace α] {f : ℕ → α} {r : ℝ}, r < 1 → (∀ᶠ (n : ℕ) in atTop, ‖f (n + 1)‖ ≤ r * ‖f n‖) → Summable f',
    hint: {
      zh: '从比值界开始成立的下标起，归纳比较一个收敛等比级数。',
      en: 'Starting at the eventual cutoff, dominate the tail inductively by a geometric series.',
    },
  },
  // Copyright (c) 2020 Sébastien Gouëzel. All rights reserved. Authors: Anatole Dedecker, Sébastien Gouëzel, Yury Kudryashov, Dylan MacKenzie, Patrick Massot
  {
    id: 'P900276',
    source: 'Mathlib · Analysis.SpecificLimits.Normed:919',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '从一点收敛到盘内绝对收敛', en: 'Absolute convergence inside a power series disk' },
    description: {
      zh: '设 α : Type，[NormedDivisionRing α]，[CompleteSpace α]，f : ℕ → α，w z : α。已知 CauchySeq fun n ↦ ∑ i ∈ Finset.range n, f i·w^i，‖z‖ < ‖w‖。证明 Summable fun n ↦ f n·z^n。',
      en: 'Given α : Type and [NormedDivisionRing α] and [CompleteSpace α] and f : ℕ → α and w z : α, assume CauchySeq fun n ↦ ∑ i ∈ Finset.range n, f i·w^i and ‖z‖ < ‖w‖. Prove that Summable fun n ↦ f n·z^n.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {α : Type} [NormedDivisionRing α] [CompleteSpace α] {f : ℕ → α} {w z : α}, (CauchySeq fun n ↦ ∑ i ∈ Finset.range n, f i * w ^ i) → ‖z‖ < ‖w‖ → Summable fun n ↦ f n * z ^ n',
    hint: {
      zh: '由已知收敛得到缩放系数有界，再比较模长比的等比数列。',
      en: 'Bound the scaled coefficients at the known point and compare with the geometric norm ratio.',
    },
  },
  // Copyright (c) 2020 Sébastien Gouëzel. All rights reserved. Authors: Anatole Dedecker, Sébastien Gouëzel, Yury Kudryashov, Dylan MacKenzie, Patrick Massot
  {
    id: 'P900277',
    source: 'Mathlib · Analysis.SpecificLimits.Normed:1081',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '交错级数的余项界', en: 'Remainders of alternating series' },
    description: {
      zh: "设 E : Type，[Ring E]，[LinearOrder E]，[IsOrderedRing E]，[UniformSpace E]，[IsUniformAddGroup E]，[CompleteSpace E]，[OrderClosedTopology E]，f : ℕ → E。已知 Antitone f，Summable f。证明 ∀ (n : ℕ), |∑' (i : ℕ), (-1)^i·f i − ∑ i ∈ Finset.range n, (-1)^i·f i| ≤ f n。",
      en: "Given E : Type and [Ring E] and [LinearOrder E] and [IsOrderedRing E] and [UniformSpace E] and [IsUniformAddGroup E] and [CompleteSpace E] and [OrderClosedTopology E] and f : ℕ → E, assume Antitone f and Summable f. Prove ∀ (n : ℕ), |∑' (i : ℕ), (-1)^i·f i − ∑ i ∈ Finset.range n, (-1)^i·f i| ≤ f n.",
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {E : Type} [Ring E] [LinearOrder E] [IsOrderedRing E] [UniformSpace E] [IsUniformAddGroup E] [CompleteSpace E] [OrderClosedTopology E] (f : ℕ → E), Antitone f → Summable f → ∀ (n : ℕ), |∑' (i : ℕ), (-1) ^ i * f i - ∑ i ∈ Finset.range n, (-1) ^ i * f i| ≤ f n",
    hint: {
      zh: '分别控制奇数项与偶数项部分和，证明极限夹在相邻两项之间。',
      en: 'Separate odd and even partial sums and trap the limit between consecutive sums.',
    },
  },
  // Copyright (c) 2020 Sébastien Gouëzel. All rights reserved. Authors: Anatole Dedecker, Sébastien Gouëzel, Yury Kudryashov, Dylan MacKenzie, Patrick Massot
  {
    id: 'P900278',
    source: 'Mathlib · Analysis.SpecificLimits.Normed:1121',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.series,
    title: { zh: '阶乘分母的实幂级数可和性', en: 'Summability of powers over factorials' },
    description: {
      zh: '设 x 为实数。证明 Summable fun n ↦ x^n/↑n.factorial。',
      en: 'Let x be a real number. Prove that Summable fun n ↦ x^n/↑n.factorial.',
    },
    statement: '∀ (x : ℝ), Summable fun n ↦ x ^ n / ↑n.factorial',
    hint: {
      zh: '考察相邻项绝对值之比，给出最终有效的等比上界。',
      en: 'Bound the ratio of successive absolute terms by a fixed number below one eventually.',
    },
  },
  // Copyright (c) 2022 Yaël Dillies, Bhavik Mehta. All rights reserved. Authors: Yaël Dillies, Bhavik Mehta
  {
    id: 'P900279',
    source: 'Mathlib · Combinatorics.Additive.AP.Three.Behrend:419',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '无三项等差数列集合的指数下界', en: 'An exponential lower bound for progression-free sets' },
    description: {
      zh: '设 N 为自然数。已知 4096 ≤ N。证明 ↑N·rexp (-4·√(log ↑N)) < ↑(rothNumberNat N)。',
      en: 'Let N be a natural number. Assume 4096 ≤ N. Prove that ↑N·rexp (-4·√(log ↑N)) < ↑(rothNumberNat N).',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement: '∀ {N : ℕ}, 4096 ≤ N → ↑N * rexp (-4 * √(Real.log ↑N)) < ↑(rothNumberNat N)',
    hint: {
      zh: '用高维球面上的格点构造集合，平衡维数与数位范围。',
      en: 'Use grid points on a sphere and balance the dimension against the digit range.',
    },
  },
  // Copyright (c) 2022 Yaël Dillies. All rights reserved. Authors: Yaël Dillies
  {
    id: 'P900280',
    source: 'Mathlib · Combinatorics.Additive.RuzsaCovering:66',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '鲁萨覆盖引理', en: 'Ruzsa’s covering lemma' },
    description: {
      zh: '设 G : Type，[Group G]，K ∈ ℝ，A B : Set G。已知 A.Finite，B.Finite，B.Nonempty，↑(Nat.card ↑(A·B)) ≤ K·↑(Nat.card ↑B)。证明 ∃ F ⊆ A, ↑(Nat.card ↑F) ≤ K ∧ A ⊆ F·(B/B) ∧ F.Finite。',
      en: 'Given G : Type and [Group G] and K ∈ ℝ and A B : Set G, assume A.Finite and B.Finite and B.Nonempty and ↑(Nat.card ↑(A·B)) ≤ K·↑(Nat.card ↑B). Prove ∃ F ⊆ A, ↑(Nat.card ↑F) ≤ K ∧ A ⊆ F·(B/B) ∧ F.Finite.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {G : Type} [Group G] {K : ℝ} {A B : Set G}, A.Finite → B.Finite → B.Nonempty → ↑(Nat.card ↑(A * B)) ≤ K * ↑(Nat.card ↑B) → ∃ F ⊆ A, ↑(Nat.card ↑F) ≤ K ∧ A ⊆ F * (B / B) ∧ F.Finite',
    hint: {
      zh: '取极大的两两不交左平移族，用极大性证明覆盖。',
      en: 'Take a maximal disjoint family of left translates and use maximality for the cover.',
    },
  },
  // Copyright (c) 2021 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900281',
    source: 'Mathlib · Combinatorics.Configuration:256',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '点线数相等时的关联计数', en: 'Incidence counts when points and lines balance' },
    description: {
      zh: '设 P : Type，L : Type，[Membership P L]，[Configuration.HasLines P L]，[Fintype P]，[Fintype L]。已知 Fintype.card P = Fintype.card L。证明 ∀ {p : P} {l : L}, p ∉ l → Configuration.lineCount L p = Configuration.pointCount P l。',
      en: 'Given P : Type and L : Type and [Membership P L] and [Configuration.HasLines P L] and [Fintype P] and [Fintype L], assume Fintype.card P = Fintype.card L. Prove ∀ {p : P} {l : L}, p ∉ l → Configuration.lineCount L p = Configuration.pointCount P l.',
    },
    statement:
      '∀ {P : Type} {L : Type} [Membership P L] [Configuration.HasLines P L] [Fintype P] [Fintype L], Fintype.card P = Fintype.card L → ∀ {p : P} {l : L}, p ∉ l → Configuration.lineCount L p = Configuration.pointCount P l',
    hint: {
      zh: '对不在同一条线上的点线对，先由连线唯一性构造单射。',
      en: 'For a nonincident point and line, use uniqueness of joining lines to construct an injection.',
    },
  },
  // Copyright (c) 2021 Henry Swanson. All rights reserved. Authors: Henry Swanson
  {
    id: 'P900282',
    source: 'Mathlib · Combinatorics.Derangements.Finite:48',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '错排数的二阶递推', en: 'A second-order recurrence for derangements' },
    description: {
      zh: '设 n 为自然数。证明 Fintype.card ↑(derangements (Fin (n + 2))) = (n + 1)·Fintype.card ↑(derangements (Fin n)) + (n + 1)·Fintype.card ↑(derangements (Fin (n + 1)))。',
      en: 'Let n be a natural number. Prove that Fintype.card ↑(derangements (Fin (n + 2))) = (n + 1)·Fintype.card ↑(derangements (Fin n)) + (n + 1)·Fintype.card ↑(derangements (Fin (n + 1))).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ (n : ℕ), Fintype.card ↑(derangements (Fin (n + 2))) = (n + 1) * Fintype.card ↑(derangements (Fin n)) + (n + 1) * Fintype.card ↑(derangements (Fin (n + 1)))',
    hint: {
      zh: '固定一个元素的像，再区分这两个元素是否构成二循环。',
      en: 'Fix the image of one point and split according to whether the pair forms a transposition.',
    },
  },
  // Copyright (c) 2024 Antoine Chambert-Loir & María-Inés de Frutos—Fernández. All rights reserved. Authors: Antoine Chambert-Loir, María-Inés de Frutos—Fernández, Yu Shao, Beibei Xiong, Weijie Jiang, Yi Yuan
  {
    id: 'P900283',
    source: 'Mathlib · Combinatorics.Enumerative.Bell:74',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '指定块大小的集合划分', en: 'Set partitions of prescribed block sizes' },
    description: {
      zh: '设 m : Multiset ℕ。证明 m.bell·(Multiset.map (fun j ↦ j.factorial) m).prod·∏ j ∈ m.toFinset.erase 0, (Multiset.count j m).factorial = m.sum.factorial。',
      en: 'Given m : Multiset ℕ, prove that m.bell·(Multiset.map (fun j ↦ j.factorial) m).prod·∏ j ∈ m.toFinset.erase 0, (Multiset.count j m).factorial = m.sum.factorial.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ (m : Multiset ℕ), m.bell * (Multiset.map (fun j ↦ j.factorial) m).prod * ∏ j ∈ m.toFinset.erase 0, (Multiset.count j m).factorial = m.sum.factorial',
    hint: {
      zh: '先排列全部元素，再扣掉块内排列和等长块交换的重复计数。',
      en: 'Order all elements, then account for internal permutations and swaps of equal-sized blocks.',
    },
  },
  // Copyright (c) 2022 Julian Kuelshammer. All rights reserved. Authors: Julian Kuelshammer
  {
    id: 'P900284',
    source: 'Mathlib · Combinatorics.Enumerative.Catalan.Basic:105',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '卡特兰数的中心二项式公式', en: 'The central binomial formula for Catalan numbers' },
    description: {
      zh: '设 n 为自然数。证明 catalan n = n.centralBinom/(n + 1)。',
      en: 'Let n be a natural number. Prove that catalan n = n.centralBinom/(n + 1).',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (n : ℕ), catalan n = n.centralBinom / (n + 1)',
    hint: {
      zh: '先证明乘以 n+1 后的整数恒等式，再处理自然数除法。',
      en: 'Prove the identity after multiplication by n+1 before reasoning about natural division.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900285',
    source: 'Mathlib · Combinatorics.Enumerative.Pentagonal.EulerFunction:134',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '欧拉函数的无穷乘积', en: 'The infinite product for Euler’s function' },
    description: {
      zh: "设 R : Type，[NormedCommRing R]，[NormOneClass R]，[CompleteSpace R]，x : R。已知 ‖x‖ < 1。证明 eulerFunction x = ∏' (n : ℕ), (1 − x^(n + 1))。",
      en: "Given R : Type and [NormedCommRing R] and [NormOneClass R] and [CompleteSpace R] and x : R, assume ‖x‖ < 1. Prove that eulerFunction x = ∏' (n : ℕ), (1 − x^(n + 1)).",
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {R : Type} [NormedCommRing R] [NormOneClass R] [CompleteSpace R] {x : R}, ‖x‖ < 1 → eulerFunction x = ∏' (n : ℕ), (1 - x ^ (n + 1))",
    hint: {
      zh: '先控制有限乘积，再用几何级数验证乘积收敛条件。',
      en: 'Control finite products and use a geometric series for convergence.',
    },
  },
  // Copyright (c) 2025 Weijie Jiang. All rights reserved. Authors: Weijie Jiang
  {
    id: 'P900286',
    source: 'Mathlib · Combinatorics.Enumerative.Schroder:97',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '小施罗德数的卷积递推', en: 'A convolution for little Schröder numbers' },
    description: {
      zh: '设 n 为自然数。已知 1 < n。证明 (n + 1).smallSchroder = 3·n.smallSchroder + 2·∑ i ∈ Finset.Ioo 0 (n − 1), (i + 1).smallSchroder·(n − i).smallSchroder。',
      en: 'Let n be a natural number. Assume 1 < n. Prove that (n + 1).smallSchroder = 3·n.smallSchroder + 2·∑ i ∈ Finset.Ioo 0 (n − 1), (i + 1).smallSchroder·(n − i).smallSchroder.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {n : ℕ}, 1 < n → (n + 1).smallSchroder = 3 * n.smallSchroder + 2 * ∑ i ∈ Finset.Ioo 0 (n - 1), (i + 1).smallSchroder * (n - i).smallSchroder',
    hint: {
      zh: '从卷积和中单独取出首尾项，平移其余下标。',
      en: 'Extract the endpoint terms in the convolution and shift the remaining indices.',
    },
  },
  // Copyright (c) 2025 Beibei Xiong. All rights reserved. Authors: Beibei Xiong, Yu Shao, Weijie Jiang, Zhengfeng Yang
  {
    id: 'P900287',
    source: 'Mathlib · Combinatorics.Enumerative.Stirling:181',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '第二类斯特林数与下降阶乘', en: 'Stirling numbers and falling factorials' },
    description: {
      zh: '设 n、k 为自然数。证明 n^k = ∑ j ∈ Finset.range (k + 1), k.stirlingSecond j·n.descFactorial j。',
      en: 'Let n and k be natural numbers. Prove that n^k = ∑ j ∈ Finset.range (k + 1), k.stirlingSecond j·n.descFactorial j.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement: '∀ (n k : ℕ), n ^ k = ∑ j ∈ Finset.range (k + 1), k.stirlingSecond j * n.descFactorial j',
    hint: {
      zh: '按映射的像集大小分组，先划分定义域再给各块标号。',
      en: 'Group functions by image size, partition the domain and label the blocks.',
    },
  },
  // Copyright (c) 2021 David Wärn. All rights reserved. Authors: David Wärn
  {
    id: 'P900288',
    source: 'Mathlib · Combinatorics.HalesJewett:466',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '有限染色中的单色位似副本', en: 'A monochromatic homothetic copy' },
    description: {
      zh: '设 M : Type，κ : Type，[AddCommMonoid M]，S : Finset M，[Finite κ]，C : M → κ。证明 ∃ a > 0, ∃ b c, ∀ s ∈ S, C (a • s + b) = c。',
      en: 'Given M : Type and κ : Type and [AddCommMonoid M] and S : Finset M and [Finite κ] and C : M → κ, prove ∃ a > 0, ∃ b c, ∀ s ∈ S, C (a • s + b) = c.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {M : Type} {κ : Type} [AddCommMonoid M] (S : Finset M) [Finite κ] (C : M → κ), ∃ a > 0, ∃ b c, ∀ s ∈ S, C (a • s + b) = c',
    hint: {
      zh: '先把原集合编码为有限字母表，再寻找一条单色组合直线。',
      en: 'Encode the set as a finite alphabet and seek a monochromatic combinatorial line.',
    },
  },
  // Copyright (c) 2023 Bhavik Mehta. All rights reserved. Authors: Yaël Dillies, Bhavik Mehta, Doga Can Sertbas
  {
    id: 'P900289',
    source: 'Mathlib · Combinatorics.Schnirelmann:234',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '等差数集的施尼雷尔曼密度', en: 'Schnirelmann density of a residue class' },
    description: {
      zh: '设 m 为自然数。已知 m ≠ 1。证明 schnirelmannDensity {n | n % m = 1} = (↑m)⁻¹。',
      en: 'Let m be a natural number. Assume m ≠ 1. Prove that schnirelmannDensity {n | n % m = 1} = (↑m)⁻¹.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {m : ℕ}, m ≠ 1 → schnirelmannDensity {n | n % m = 1} = (↑m)⁻¹',
    hint: {
      zh: '在每个初段直接计数，再考虑长度为模数倍数的初段。',
      en: 'Count points in initial intervals and test lengths that are multiples of the modulus.',
    },
  },
  // Copyright (c) 2023 Bhavik Mehta. All rights reserved. Authors: Yaël Dillies, Bhavik Mehta, Doga Can Sertbas
  {
    id: 'P900290',
    source: 'Mathlib · Combinatorics.Schnirelmann:297',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '由密度推出和集覆盖', en: 'Covering the naturals by a sumset' },
    description: {
      zh: '设 A B : Set ℕ，[DecidablePred fun x ↦ x ∈ A]，[DecidablePred fun x ↦ x ∈ B]。已知 0 ∈ A，0 ∈ B，1 ≤ schnirelmannDensity A + schnirelmannDensity B。证明 A + B = Set.univ。',
      en: 'Given A B : Set ℕ and [DecidablePred fun x ↦ x ∈ A] and [DecidablePred fun x ↦ x ∈ B], assume 0 ∈ A and 0 ∈ B and 1 ≤ schnirelmannDensity A + schnirelmannDensity B. Prove that A + B = Set.univ.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {A B : Set ℕ} [DecidablePred fun x ↦ x ∈ A] [DecidablePred fun x ↦ x ∈ B], 0 ∈ A → 0 ∈ B → 1 ≤ schnirelmannDensity A + schnirelmannDensity B → A + B = Set.univ',
    hint: {
      zh: '固定目标 n，将第二个集合在区间内按 b↦n−b 反射。',
      en: 'Fix n and reflect the second set in the interval by b↦n−b.',
    },
  },
  // Copyright (c) 2026 Dhruv Gupta. All rights reserved. Authors: Dhruv Gupta
  {
    id: 'P900291',
    source: 'Mathlib · Combinatorics.SetFamily.DualVC:162',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '对偶集合族的 VC 维上界', en: 'An upper bound on dual VC dimension' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，𝒜 : Finset (Finset α)，X : Finset α，d ∈ ℕ。已知 𝒜.vcDim ≤ d。证明 (𝒜.dualFamily X).vcDim ≤ 2^(d + 1) − 1。',
      en: 'Given α : Type and [DecidableEq α] and 𝒜 : Finset (Finset α) and X : Finset α and d ∈ ℕ, assume 𝒜.vcDim ≤ d. Prove that (𝒜.dualFamily X).vcDim ≤ 2^(d + 1) − 1.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] (𝒜 : Finset (Finset α)) (X : Finset α) {d : ℕ}, 𝒜.vcDim ≤ d → (𝒜.dualFamily X).vcDim ≤ 2 ^ (d + 1) - 1',
    hint: {
      zh: '若对偶族打散足够大的集合，用二进制模式挑出原族可打散的点。',
      en: 'From a large shattered dual family select points encoding all binary patterns.',
    },
  },
  // Copyright (c) 2022 Kyle Miller. All rights reserved. Authors: Kyle Miller, Snir Broshi
  {
    id: 'P900292',
    source: 'Mathlib · Combinatorics.SimpleGraph.Acyclic:409',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '极大无环子图与连通分支', en: 'Maximal forests and reachability' },
    description: {
      zh: '设 V : Type，G F : SimpleGraph V。已知 F ≤ G，F.IsAcyclic。证明 Maximal (fun F ↦ F ≤ G ∧ F.IsAcyclic) F ↔ F.Reachable = G.Reachable。',
      en: 'Given V : Type and G F : SimpleGraph V, assume F ≤ G and F.IsAcyclic. Prove that Maximal (fun F ↦ F ≤ G ∧ F.IsAcyclic) F ↔ F.Reachable = G.Reachable.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G F : SimpleGraph V}, F ≤ G → F.IsAcyclic → (Maximal (fun F ↦ F ≤ G ∧ F.IsAcyclic) F ↔ F.Reachable = G.Reachable)',
    hint: {
      zh: '若两个分支之间有可用边，考虑加边后能否产生环。',
      en: 'If an edge joins distinct forest components, test whether inserting it can create a cycle.',
    },
  },
  // Copyright (c) 2022 Kyle Miller. All rights reserved. Authors: Kyle Miller, Snir Broshi
  {
    id: 'P900293',
    source: 'Mathlib · Combinatorics.SimpleGraph.Acyclic:471',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '连通图的边数下界', en: 'An edge bound for connected graphs' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V。已知 G.Connected。证明 Nat.card V ≤ Nat.card ↑G.edgeSet + 1。',
      en: 'Given V : Type and G : SimpleGraph V, assume G.Connected. Prove that Nat.card V ≤ Nat.card ↑G.edgeSet + 1.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement: '∀ {V : Type} {G : SimpleGraph V}, G.Connected → Nat.card V ≤ Nat.card ↑G.edgeSet + 1',
    hint: {
      zh: '在有限情形下逐步接入新顶点，逐个计入所用的边。',
      en: 'For a finite graph, attach new vertices and count the edges used to reach them.',
    },
  },
  // Copyright (c) 2022 Kyle Miller. All rights reserved. Authors: Kyle Miller, Snir Broshi
  {
    id: 'P900294',
    source: 'Mathlib · Combinatorics.SimpleGraph.Acyclic:482',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '由连通性和边数刻画树', en: 'Characterizing trees by connectivity and edge count' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[Finite V]。证明 G.IsTree ↔ G.Connected ∧ Nat.card ↑G.edgeSet + 1 = Nat.card V。',
      en: 'Given V : Type and G : SimpleGraph V and [Finite V], prove that G.IsTree ↔ G.Connected ∧ Nat.card ↑G.edgeSet + 1 = Nat.card V.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} [Finite V], G.IsTree ↔ G.Connected ∧ Nat.card ↑G.edgeSet + 1 = Nat.card V',
    hint: {
      zh: '若有环，删除一条环边仍然连通，比较新的边数。',
      en: 'Removing a cycle edge preserves connectivity. Compare the new edge count with the lower bound.',
    },
  },
  // Copyright (c) 2022 Kyle Miller. All rights reserved. Authors: Kyle Miller, Snir Broshi
  {
    id: 'P900295',
    source: 'Mathlib · Combinatorics.SimpleGraph.Acyclic:539',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '非平凡树至少有两片叶子', en: 'Two distinct leaves in a nontrivial tree' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[Nontrivial V]，[Finite ↑G.edgeSet]，[G.LocallyFinite]。已知 G.IsTree。证明 ∃ u v, u ≠ v ∧ G.degree u = 1 ∧ G.degree v = 1。',
      en: 'Given V : Type and G : SimpleGraph V and [Nontrivial V] and [Finite ↑G.edgeSet] and [G.LocallyFinite], assume G.IsTree. Prove ∃ u v, u ≠ v ∧ G.degree u = 1 ∧ G.degree v = 1.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} [Nontrivial V] [Finite ↑G.edgeSet] [G.LocallyFinite], G.IsTree → ∃ u v, u ≠ v ∧ G.degree u = 1 ∧ G.degree v = 1',
    hint: {
      zh: '取最长简单路，分别检查它的两个端点还能否有其他邻点。',
      en: 'Take a longest path and check both endpoints for additional neighbors.',
    },
  },
  // Copyright (c) 2025 Mitchell Horner. All rights reserved. Authors: Mitchell Horner
  {
    id: 'P900296',
    source: 'Mathlib · Combinatorics.SimpleGraph.Bipartite:239',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '二部图两侧度数和相等', en: 'Degree sums on both sides of a bipartition' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，s t : Finset V，[G.LocallyFinite]。已知 G.IsBipartiteWith ↑s ↑t。证明 ∑ v ∈ s, G.degree v = ∑ w ∈ t, G.degree w。',
      en: 'Given V : Type and G : SimpleGraph V and s t : Finset V and [G.LocallyFinite], assume G.IsBipartiteWith ↑s ↑t. Prove that ∑ v ∈ s, G.degree v = ∑ w ∈ t, G.degree w.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {s t : Finset V} [G.LocallyFinite], G.IsBipartiteWith ↑s ↑t → ∑ v ∈ s, G.degree v = ∑ w ∈ t, G.degree w',
    hint: { zh: '从两侧分别计算相邻点对的个数。', en: 'Count adjacent pairs once from each side of the partition.' },
  },
  // Copyright (c) 2025 Mitchell Horner. All rights reserved. Authors: Mitchell Horner
  {
    id: 'P900297',
    source: 'Mathlib · Combinatorics.SimpleGraph.Bipartite:577',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '二部双覆盖中的完全二部子图', en: 'Complete bipartite subgraphs in a double cover' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，α : Type，β : Type，[Finite α]，[Finite β]，[Nonempty α]，[Nonempty β]。证明 (completeBipartiteGraph α β).IsContained G.bipartiteDoubleCover ↔ (completeBipartiteGraph α β).IsContained G。',
      en: 'Given V : Type and G : SimpleGraph V and α : Type and β : Type and [Finite α] and [Finite β] and [Nonempty α] and [Nonempty β], prove that (completeBipartiteGraph α β).IsContained G.bipartiteDoubleCover ↔ (completeBipartiteGraph α β).IsContained G.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {α : Type} {β : Type} [Finite α] [Finite β] [Nonempty α] [Nonempty β], (completeBipartiteGraph α β).IsContained G.bipartiteDoubleCover ↔ (completeBipartiteGraph α β).IsContained G',
    hint: {
      zh: '沿二部划分把顶点抬到双覆盖，再检查投影是否保持单射。',
      en: 'Lift vertices according to the bipartition and check injectivity under projection.',
    },
  },
  // Copyright (c) 2023 Iván Renison. All rights reserved. Authors: Iván Renison
  {
    id: 'P900298',
    source: 'Mathlib · Combinatorics.SimpleGraph.Coloring.Constructions:158',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '二部图的偶闭游走判据', en: 'Bipartiteness and even closed walks' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V。证明 G.IsBipartite ↔ ∀ (v : V) (p : G.Walk v v), Even p.length。',
      en: 'Given V : Type and G : SimpleGraph V, prove that G.IsBipartite ↔ ∀ (v : V) (p : G.Walk v v), Even p.length.',
    },
    prelude: 'open scoped Classical',
    statement: '∀ {V : Type} {G : SimpleGraph V}, G.IsBipartite ↔ ∀ (v : V) (p : G.Walk v v), Even p.length',
    hint: {
      zh: '在每个连通分支选一个根，按到根的游走长度奇偶性染色。',
      en: 'Root each component and color by parity of walk length to the root.',
    },
  },
  // Copyright (c) 2021 Arthur Paulino. All rights reserved. Authors: Arthur Paulino, Kyle Miller
  {
    id: 'P900299',
    source: 'Mathlib · Combinatorics.SimpleGraph.Coloring.Vertex:411',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '颜色使用的满射性与色数下界', en: 'Surjectivity of colorings and chromatic lower bounds' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，α : Type，[Fintype α]。证明 ↑(Fintype.card α) ≤ G.chromaticNumber ↔ ∀ (C : G.Coloring α), Function.Surjective ⇑C。',
      en: 'Given V : Type and G : SimpleGraph V and α : Type and [Fintype α], prove that ↑(Fintype.card α) ≤ G.chromaticNumber ↔ ∀ (C : G.Coloring α), Function.Surjective ⇑C.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {α : Type} [Fintype α], ↑(Fintype.card α) ≤ G.chromaticNumber ↔ ∀ (C : G.Coloring α), Function.Surjective ⇑C',
    hint: {
      zh: '未被使用的颜色可以删除，用更小的颜色集构造染色。',
      en: 'Remove an unused color to obtain a coloring with a smaller palette.',
    },
  },
  // Copyright (c) 2021 Arthur Paulino. All rights reserved. Authors: Arthur Paulino, Kyle Miller
  {
    id: 'P900300',
    source: 'Mathlib · Combinatorics.SimpleGraph.Coloring.Vertex:466',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '色数达到顶点数的图', en: 'Graphs needing one color per vertex' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[Fintype V]。已知 G.chromaticNumber = ↑(Fintype.card V)。证明 G = ⊤。',
      en: 'Given V : Type and G : SimpleGraph V and [Fintype V], assume G.chromaticNumber = ↑(Fintype.card V). Prove that G = ⊤.',
    },
    prelude: 'open scoped Classical',
    statement: '∀ {V : Type} {G : SimpleGraph V} [Fintype V], G.chromaticNumber = ↑(Fintype.card V) → G = ⊤',
    hint: {
      zh: '若有不相邻的两个顶点，试让它们共用一种颜色。',
      en: 'If two vertices are nonadjacent, try assigning them the same color.',
    },
  },
  // Copyright (c) 2024 John Talbot and Lian Bremner Tattersall. All rights reserved. Authors: John Talbot, Lian Bremner Tattersall
  {
    id: 'P900301',
    source: 'Mathlib · Combinatorics.SimpleGraph.CompleteMultipartite:319',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '染色与完全等分多部图嵌入', en: 'Embedding a coloring into a balanced multipartite graph' },
    description: {
      zh: '设 α : Type，G : SimpleGraph α，[Fintype α]，n ∈ ℕ，C : G.Coloring (Fin n)，t ∈ ℕ。已知 ∀ (c : Fin n), Fintype.card ↑(C.colorClass c) ≤ t。证明 G.IsContained (SimpleGraph.completeEquipartiteGraph n t)。',
      en: 'Given α : Type and G : SimpleGraph α and [Fintype α] and n ∈ ℕ and C : G.Coloring (Fin n) and t ∈ ℕ, assume ∀ (c : Fin n), Fintype.card ↑(C.colorClass c) ≤ t. Prove that G.IsContained (SimpleGraph.completeEquipartiteGraph n t).',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {α : Type} {G : SimpleGraph α} [Fintype α] {n : ℕ} (C : G.Coloring (Fin n)) (t : ℕ), (∀ (c : Fin n), Fintype.card ↑(C.colorClass c) ≤ t) → G.IsContained (SimpleGraph.completeEquipartiteGraph n t)',
    hint: {
      zh: '把每个色类分别单射到容量为 t 的一部中。',
      en: 'Inject each color class into its own part of capacity t.',
    },
  },
  // Copyright (c) 2025 Youheng Luo. All rights reserved. Authors: Youheng Luo
  {
    id: 'P900302',
    source: 'Mathlib · Combinatorics.SimpleGraph.Connectivity.EdgeConnectivity:140',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '桥与两条边不交路径', en: 'Bridges and edge connectivity' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，u v : V。已知 G.Adj u v。证明 G.IsBridge s(u, v) ↔ ¬G.IsEdgeReachable 2 u v。',
      en: 'Given V : Type and G : SimpleGraph V and u v : V, assume G.Adj u v. Prove that G.IsBridge s(u, v) ↔ ¬G.IsEdgeReachable 2 u v.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {u v : V}, G.Adj u v → (G.IsBridge s(u, v) ↔ ¬G.IsEdgeReachable 2 u v)',
    hint: {
      zh: '删除给定边，检查两端点之间是否仍有路径。',
      en: 'Remove the edge and check whether its endpoints are still connected.',
    },
  },
  // Copyright (c) 2021 Kyle Miller. All rights reserved. Authors: Kyle Miller
  {
    id: 'P900303',
    source: 'Mathlib · Combinatorics.SimpleGraph.Connectivity.Finite:108',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '奇阶分支个数的奇偶性', en: 'Parity of the odd component count' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[Finite V]。证明 Odd G.oddComponents.ncard ↔ Odd (Nat.card V)。',
      en: 'Given V : Type and G : SimpleGraph V and [Finite V], prove that Odd G.oddComponents.ncard ↔ Odd (Nat.card V).',
    },
    prelude: 'open scoped Classical',
    statement: '∀ {V : Type} (G : SimpleGraph V) [Finite V], Odd G.oddComponents.ncard ↔ Odd (Nat.card V)',
    hint: { zh: '把总顶点数写成各分支大小之和并模 2 化简。', en: 'Sum the component sizes and reduce modulo two.' },
  },
  // Copyright (c) 2021 Kyle Miller. All rights reserved. Authors: Kyle Miller
  {
    id: 'P900304',
    source: 'Mathlib · Combinatorics.SimpleGraph.Connectivity.Finite:119',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '加边后奇阶分支数的单调性', en: 'Odd component counts under edge insertion' },
    description: {
      zh: "设 V : Type，G : SimpleGraph V，[Finite V]，G' : SimpleGraph V。已知 G ≤ G'。证明 G'.oddComponents.ncard ≤ G.oddComponents.ncard。",
      en: "Given V : Type and G : SimpleGraph V and [Finite V] and G' : SimpleGraph V, assume G ≤ G'. Prove that G'.oddComponents.ncard ≤ G.oddComponents.ncard.",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {V : Type} (G : SimpleGraph V) [Finite V] {G' : SimpleGraph V}, G ≤ G' → G'.oddComponents.ncard ≤ G.oddComponents.ncard",
    hint: {
      zh: '每个新分支都是若干旧分支的并，比较其顶点数奇偶性。',
      en: 'Each new component is a union of old ones. Compare the parities of their orders.',
    },
  },
  // Copyright (c) 2023 Kyle Miller, Rémi Bottinelli. All rights reserved. Authors: Kyle Miller, Rémi Bottinelli
  {
    id: 'P900305',
    source: 'Mathlib · Combinatorics.SimpleGraph.Connectivity.Subgraph:668',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '将有限顶点集扩张为连通诱导子图', en: 'Extending a finite set to a connected induced subgraph' },
    description: {
      zh: "设 V : Type，G : SimpleGraph V。已知 G.Preconnected。证明 ∀ {t : Finset V}, t.Nonempty → ∃ t', t ⊆ t' ∧ (SimpleGraph.induce (↑t') G).Connected。",
      en: "Given V : Type and G : SimpleGraph V, assume G.Preconnected. Prove ∀ {t : Finset V}, t.Nonempty → ∃ t', t ⊆ t' ∧ (SimpleGraph.induce (↑t') G).Connected.",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {V : Type} {G : SimpleGraph V}, G.Preconnected → ∀ {t : Finset V}, t.Nonempty → ∃ t', t ⊆ t' ∧ (SimpleGraph.induce (↑t') G).Connected",
    hint: {
      zh: '选定一个基点，加入从基点到其余顶点的有限路径。',
      en: 'Choose a base vertex and add paths from it to the other chosen vertices.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900306',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Turan:131',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图兰极值图中不相邻关系的传递性', en: 'Transitive nonadjacency in extremal graphs' },
    description: {
      zh: '设 V : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]，r ∈ ℕ，s t u : V。已知 G.IsTuranMaximal r，¬G.Adj t s，¬G.Adj s u。证明 ¬G.Adj t u。',
      en: 'Given V : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj] and r ∈ ℕ and s t u : V, assume G.IsTuranMaximal r and ¬G.Adj t s and ¬G.Adj s u. Prove ¬G.Adj t u.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} [Fintype V] {G : SimpleGraph V} [DecidableRel G.Adj] {r : ℕ} {s t u : V}, G.IsTuranMaximal r → ¬G.Adj t s → ¬G.Adj s u → ¬G.Adj t u',
    hint: {
      zh: '用复制邻域的操作比较边数，并验证禁团条件保留。',
      en: 'Compare edge counts after cloning neighborhoods and check the clique restriction.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900307',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Turan:256',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图兰极值图的唯一性', en: 'Uniqueness of the Turán extremizer' },
    description: {
      zh: '设 V : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]，r ∈ ℕ。已知 G.IsTuranMaximal r。证明 Nonempty (G ≃g SimpleGraph.turanGraph (Fintype.card V) r)。',
      en: 'Given V : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj] and r ∈ ℕ, assume G.IsTuranMaximal r. Prove that Nonempty (G ≃g SimpleGraph.turanGraph (Fintype.card V) r).',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} [Fintype V] {G : SimpleGraph V} [DecidableRel G.Adj] {r : ℕ}, G.IsTuranMaximal r → Nonempty (G ≃g SimpleGraph.turanGraph (Fintype.card V) r)',
    hint: {
      zh: '先证明不相邻关系给出分部，再证明各部大小至多相差一。',
      en: 'Show nonadjacency defines parts, then balance the sizes of the parts.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900308',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Turan:355',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图兰数增加一轮顶点的递推', en: 'A recurrence for adding one vertex per Turán part' },
    description: {
      zh: '设 n、r 为自然数。证明 SimpleGraph.turanNumber (n + r) r = SimpleGraph.turanNumber n r + n·(r − 1) + r.choose 2。',
      en: 'Let n and r be natural numbers. Prove that SimpleGraph.turanNumber (n + r) r = SimpleGraph.turanNumber n r + n·(r − 1) + r.choose 2.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {n r : ℕ}, SimpleGraph.turanNumber (n + r) r = SimpleGraph.turanNumber n r + n * (r - 1) + r.choose 2',
    hint: {
      zh: '在每个部中增加一个顶点，分开统计新旧顶点间和新顶点间的边。',
      en: 'Add a vertex to each part and count old–new and new–new edges separately.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900309',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Turan:376',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图兰数的精确公式', en: 'An exact formula for Turán numbers' },
    description: {
      zh: '设 n、r 为自然数。证明 SimpleGraph.turanNumber n r = (n² − (n % r)²)·(r − 1)/(2·r) + (n % r).choose 2。',
      en: 'Let n and r be natural numbers. Prove that SimpleGraph.turanNumber n r = (n² − (n % r)²)·(r − 1)/(2·r) + (n % r).choose 2.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {n r : ℕ}, SimpleGraph.turanNumber n r = (n ^ 2 - (n % r) ^ 2) * (r - 1) / (2 * r) + (n % r).choose 2',
    hint: {
      zh: '将 n 对 r 作带余除法，分别统计两种大小的部内点对。',
      en: 'Divide n by r with remainder and count pairs inside the two possible part sizes.',
    },
  },
  // Copyright (c) 2024 Jeremy Tan. All rights reserved. Authors: Jeremy Tan
  {
    id: 'P900310',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Turan:423',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图兰数的二次上界', en: 'A quadratic bound for Turán numbers' },
    description: {
      zh: '设 n、r 为自然数。证明 2·r·SimpleGraph.turanNumber n r ≤ (r − 1)·n²。',
      en: 'Let n and r be natural numbers. Prove that 2·r·SimpleGraph.turanNumber n r ≤ (r − 1)·n².',
    },
    prelude: 'open scoped Pointwise Classical',
    statement: '∀ {n r : ℕ}, 2 * r * SimpleGraph.turanNumber n r ≤ (r - 1) * n ^ 2',
    hint: {
      zh: '由各部大小的平方和控制缺少的边，再用柯西不等式。',
      en: 'Express the missing edges using squared part sizes and apply Cauchy–Schwarz.',
    },
  },
  // Copyright (c) 2026 Mitchell Horner. All rights reserved. Authors: Mitchell Horner
  {
    id: 'P900311',
    source: 'Mathlib · Combinatorics.SimpleGraph.Extremal.Zarankiewicz:122',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '扎兰凯维奇数与图极值数的比较', en: 'Comparing Zarankiewicz and extremal numbers' },
    description: {
      zh: '设 m, n, s, t ∈ ℕ，α : Type，β : Type，[Fintype α]，[Fintype β]。已知 Fintype.card α = s，Fintype.card β = t。证明 SimpleGraph.zarankiewicz m n s t ≤ SimpleGraph.extremalNumber (m + n) (completeBipartiteGraph α β)。',
      en: 'Given m, n, s, t ∈ ℕ and α : Type and β : Type and [Fintype α] and [Fintype β], assume Fintype.card α = s and Fintype.card β = t. Prove that SimpleGraph.zarankiewicz m n s t ≤ SimpleGraph.extremalNumber (m + n) (completeBipartiteGraph α β).',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {m n s t : ℕ} {α : Type} {β : Type} [Fintype α] [Fintype β], Fintype.card α = s → Fintype.card β = t → SimpleGraph.zarankiewicz m n s t ≤ SimpleGraph.extremalNumber (m + n) (completeBipartiteGraph α β)',
    hint: {
      zh: '把二部关联数据编码为不交并顶点集上的简单图。',
      en: 'Encode the bipartite incidences as a simple graph on the disjoint union of the two parts.',
    },
  },
  // Copyright (c) 2022 Joanna Choules. All rights reserved. Authors: Joanna Choules
  {
    id: 'P900312',
    source: 'Mathlib · Combinatorics.SimpleGraph.Finsubgraph:156',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '从有限子图同态到整体同态', en: 'Extending finite-subgraph homomorphisms by compactness' },
    description: {
      zh: "设 V : Type，W : Type，G : SimpleGraph V，F : SimpleGraph W，[Finite W]，h : (G' : G.Subgraph) → G'.verts.Finite → G'.coe →g F。证明 Nonempty (G →g F)。",
      en: "Given V : Type and W : Type and G : SimpleGraph V and F : SimpleGraph W and [Finite W] and h : (G' : G.Subgraph) → G'.verts.Finite → G'.coe →g F, prove that Nonempty (G →g F).",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {V : Type} {W : Type} {G : SimpleGraph V} {F : SimpleGraph W} [Finite W] (h : (G' : G.Subgraph) → G'.verts.Finite → G'.coe →g F), Nonempty (G →g F)",
    hint: {
      zh: '将每条边的条件看成有限离散空间乘积中的闭集。',
      en: 'Regard each edge constraint as a closed set in a product of finite discrete spaces.',
    },
  },
  // Copyright (c) 2024 John Talbot and Lian Bremner Tattersall. All rights reserved. Authors: John Talbot, Lian Bremner Tattersall
  {
    id: 'P900313',
    source: 'Mathlib · Combinatorics.SimpleGraph.FiveWheelLike:428',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '禁团与最小度数强制可染色性', en: 'Colorability forced by clique exclusion and minimum degree' },
    description: {
      zh: '设 α : Type，G : SimpleGraph α，r ∈ ℕ，[Fintype α]，[DecidableRel G.Adj]。已知 G.CliqueFree (r + 1)，(3·r − 4)·Fintype.card α/(3·r − 1) < G.minDegree。证明 G.Colorable r。',
      en: 'Given α : Type and G : SimpleGraph α and r ∈ ℕ and [Fintype α] and [DecidableRel G.Adj], assume G.CliqueFree (r + 1) and (3·r − 4)·Fintype.card α/(3·r − 1) < G.minDegree. Prove that G.Colorable r.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} {G : SimpleGraph α} {r : ℕ} [Fintype α] [DecidableRel G.Adj], G.CliqueFree (r + 1) → (3 * r - 4) * Fintype.card α / (3 * r - 1) < G.minDegree → G.Colorable r',
    hint: {
      zh: '对团大小归纳，研究一个顶点的邻域中能出现多大的团。',
      en: 'Induct on clique size and study cliques in a vertex neighborhood.',
    },
  },
  // Copyright (c) 2023 Yaël Dillies. All rights reserved. Authors: Yaël Dillies
  {
    id: 'P900314',
    source: 'Mathlib · Combinatorics.SimpleGraph.Girth:85',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '围长与直径的比较', en: 'Bounding girth by diameter' },
    description: {
      zh: '设 α : Type，G : SimpleGraph α。已知 ¬G.IsAcyclic。证明 G.egirth ≤ 2·G.ediam + 1。',
      en: 'Given α : Type and G : SimpleGraph α, assume ¬G.IsAcyclic. Prove that G.egirth ≤ 2·G.ediam + 1.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement: '∀ {α : Type} {G : SimpleGraph α}, ¬G.IsAcyclic → G.egirth ≤ 2 * G.ediam + 1',
    hint: {
      zh: '取最短环，比较环上相距最远的两点之间的两条弧与最短路。',
      en: 'Take a shortest cycle and compare its two opposite arcs with a shortest path.',
    },
  },
  // Copyright (c) 2025 Vlad Tsyrklevich. All rights reserved. Authors: Vlad Tsyrklevich
  {
    id: 'P900315',
    source: 'Mathlib · Combinatorics.SimpleGraph.Hall:85',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '邻域基数条件强制二部分划覆盖', en: 'Neighborhood expansion forces coverage by two parts' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[G.LocallyFinite]，p₁ p₂ : Set V。已知 G.IsBipartiteWith p₁ p₂，∀ (s : Set V), s.ncard ≤ (⋃ x ∈ s, G.neighborSet x).ncard。证明 p₁ ∪ p₂ = Set.univ。',
      en: 'Given V : Type and G : SimpleGraph V and [G.LocallyFinite] and p₁ p₂ : Set V, assume G.IsBipartiteWith p₁ p₂ and ∀ (s : Set V), s.ncard ≤ (⋃ x ∈ s, G.neighborSet x).ncard. Prove that p₁ ∪ p₂ = Set.univ.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} [G.LocallyFinite] {p₁ p₂ : Set V}, G.IsBipartiteWith p₁ p₂ → (∀ (s : Set V), s.ncard ≤ (⋃ x ∈ s, G.neighborSet x).ncard) → p₁ ∪ p₂ = Set.univ',
    hint: {
      zh: '把未被任一部分覆盖的顶点代入邻域条件检查。',
      en: 'Test the neighborhood condition on a vertex outside the two proposed parts.',
    },
  },
  // Copyright (c) 2023 Adrian Wüthrich. All rights reserved. Authors: Adrian Wüthrich
  {
    id: 'P900316',
    source: 'Mathlib · Combinatorics.SimpleGraph.LapMatrix:178',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '图拉普拉斯矩阵的二次型', en: 'The graph Laplacian quadratic form' },
    description: {
      zh: "设 V : Type，R : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]，[DecidableEq V]，[Field R]，[CharZero R]，x : V → R。证明 (((Matrix.toLinearMap₂' R) (SimpleGraph.lapMatrix R G)) x) x = (∑ i, ∑ j, if G.Adj i j then (x i − x j)² else 0)/2。",
      en: "Given V : Type and R : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj] and [DecidableEq V] and [Field R] and [CharZero R] and x : V → R, prove that (((Matrix.toLinearMap₂' R) (SimpleGraph.lapMatrix R G)) x) x = (∑ i, ∑ j, if G.Adj i j then (x i − x j)² else 0)/2.",
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {V : Type} (R : Type) [Fintype V] (G : SimpleGraph V) [DecidableRel G.Adj] [DecidableEq V] [Field R] [CharZero R] (x : V → R), (((Matrix.toLinearMap₂' R) (SimpleGraph.lapMatrix R G)) x) x = (∑ i, ∑ j, if G.Adj i j then (x i - x j) ^ 2 else 0) / 2",
    hint: {
      zh: '将度矩阵和邻接矩阵分别展开，按无序边合并交叉项。',
      en: 'Expand the degree and adjacency terms and combine cross terms by unordered edge.',
    },
  },
  // Copyright (c) 2020 Alena Gusakov. All rights reserved. Authors: Alena Gusakov, Arthur Paulino, Kyle Miller, Pim Otte
  {
    id: 'P900317',
    source: 'Mathlib · Combinatorics.SimpleGraph.Matching:436',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '两个完美匹配的对称差', en: 'The symmetric difference of perfect matchings' },
    description: {
      zh: "设 V : Type，G G' : SimpleGraph V，M : G.Subgraph，M' : G'.Subgraph。已知 M.IsPerfectMatching，M'.IsPerfectMatching。证明 (symmDiff M.spanningCoe M'.spanningCoe).IsCycles。",
      en: "Given V : Type and G G' : SimpleGraph V and M : G.Subgraph and M' : G'.Subgraph, assume M.IsPerfectMatching and M'.IsPerfectMatching. Prove that (symmDiff M.spanningCoe M'.spanningCoe).IsCycles.",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {V : Type} {G G' : SimpleGraph V} {M : G.Subgraph} {M' : G'.Subgraph}, M.IsPerfectMatching → M'.IsPerfectMatching → (symmDiff M.spanningCoe M'.spanningCoe).IsCycles",
    hint: {
      zh: '检查每个顶点在两个匹配中是否使用同一条边。',
      en: 'Check at each vertex whether its two matching edges coincide.',
    },
  },
  // Copyright (c) 2022 Kyle Miller. All rights reserved. Authors: Kyle Miller, Vincent Beffara, Rida Hamadani, Nelson Spence
  {
    id: 'P900318',
    source: 'Mathlib · Combinatorics.SimpleGraph.Metric:148',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '用公共邻点刻画距离二', en: 'Characterizing distance two by common neighbors' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，u v : V。证明 G.edist u v = 2 ↔ u ≠ v ∧ ¬G.Adj u v ∧ (G.commonNeighbors u v).Nonempty。',
      en: 'Given V : Type and G : SimpleGraph V and u v : V, prove that G.edist u v = 2 ↔ u ≠ v ∧ ¬G.Adj u v ∧ (G.commonNeighbors u v).Nonempty.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {u v : V}, G.edist u v = 2 ↔ u ≠ v ∧ ¬G.Adj u v ∧ (G.commonNeighbors u v).Nonempty',
    hint: {
      zh: '从长度为二的最短路提取中间点，反向排除更短的路。',
      en: 'Extract the middle vertex of a shortest walk and exclude shorter walks for the converse.',
    },
  },
  // Copyright (c) 2021 Arthur Paulino. All rights reserved. Authors: Arthur Paulino, Kyle Miller
  {
    id: 'P900319',
    source: 'Mathlib · Combinatorics.SimpleGraph.Partition:138',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '独立集划分与顶点染色', en: 'Partitions into independent sets and vertex colorings' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，n ∈ ℕ。证明 G.Partitionable n ↔ G.Colorable n。',
      en: 'Given V : Type and G : SimpleGraph V and n ∈ ℕ, prove that G.Partitionable n ↔ G.Colorable n.',
    },
    prelude: 'open scoped Classical',
    statement: '∀ {V : Type} {G : SimpleGraph V} {n : ℕ}, G.Partitionable n ↔ G.Colorable n',
    hint: {
      zh: '从染色取非空纤维，反向给划分的每一块指定颜色。',
      en: 'Take nonempty fibers of a coloring and label the blocks for the reverse direction.',
    },
  },
  // Copyright (c) 2021 Kyle Miller. All rights reserved. Authors: Kyle Miller
  {
    id: 'P900320',
    source: 'Mathlib · Combinatorics.SimpleGraph.Paths:734',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '迹中禁止环形子游走的简单路判据', en: 'Detecting paths by excluding cycle subwalks' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，u v : V，p : G.Walk u v。已知 p.IsTrail。证明 p.IsPath ↔ ∀ (v_1 : V) (w : G.Walk v_1 v_1), w.IsSubwalk p → ¬w.IsCycle。',
      en: 'Given V : Type and G : SimpleGraph V and u v : V and p : G.Walk u v, assume p.IsTrail. Prove that p.IsPath ↔ ∀ (v_1 : V) (w : G.Walk v_1 v_1), w.IsSubwalk p → ¬w.IsCycle.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} {u v : V} {p : G.Walk u v}, p.IsTrail → (p.IsPath ↔ ∀ (v_1 : V) (w : G.Walk v_1 v_1), w.IsSubwalk p → ¬w.IsCycle)',
    hint: {
      zh: '若某个顶点重复出现，选取间距最小的一对出现位置。',
      en: 'If a vertex repeats, take two closest occurrences.',
    },
  },
  // Copyright (c) 2022 George Peter Banyard, Yaël Dillies, Kyle Miller. All rights reserved. Authors: George Peter Banyard, Yaël Dillies, Kyle Miller
  {
    id: 'P900321',
    source: 'Mathlib · Combinatorics.SimpleGraph.Prod:269',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '笛卡尔积图中的距离', en: 'Distances in Cartesian products of graphs' },
    description: {
      zh: '设 α : Type，β : Type，G : SimpleGraph α，H : SimpleGraph β，x y : α × β。证明 (G □ H).edist x y = G.edist x.1 y.1 + H.edist x.2 y.2。',
      en: 'Given α : Type and β : Type and G : SimpleGraph α and H : SimpleGraph β and x y : α × β, prove that (G □ H).edist x y = G.edist x.1 y.1 + H.edist x.2 y.2.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} {β : Type} {G : SimpleGraph α} {H : SimpleGraph β} (x y : α × β), (G □ H).edist x y = G.edist x.1 y.1 + H.edist x.2 y.2',
    hint: {
      zh: '先将一条路径投影到两个坐标，再将两条最短路拼接。',
      en: 'Project a walk onto both coordinates and concatenate two coordinate geodesics.',
    },
  },
  // Copyright (c) 2021 Alena Gusakov. All rights reserved. Authors: Alena Gusakov, Jeremy Tan
  {
    id: 'P900322',
    source: 'Mathlib · Combinatorics.SimpleGraph.StronglyRegular:136',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '强正则图补图中的公共邻点数', en: 'Counting common neighbors in a strongly regular complement' },
    description: {
      zh: '设 V : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]，n, k, ℓ, μ ∈ ℕ，[DecidableEq V]。已知 G.IsSRGWith n k ℓ μ。证明 ∀ {v w : V}, Gᶜ.Adj v w → Fintype.card ↑(Gᶜ.commonNeighbors v w) = n − (2·k − μ) − 2。',
      en: 'Given V : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj] and n, k, ℓ, μ ∈ ℕ and [DecidableEq V], assume G.IsSRGWith n k ℓ μ. Prove ∀ {v w : V}, Gᶜ.Adj v w → Fintype.card ↑(Gᶜ.commonNeighbors v w) = n − (2·k − μ) − 2.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {V : Type} [Fintype V] {G : SimpleGraph V} [DecidableRel G.Adj] {n k ℓ μ : ℕ} [DecidableEq V], G.IsSRGWith n k ℓ μ → ∀ {v w : V}, Gᶜ.Adj v w → Fintype.card ↑(Gᶜ.commonNeighbors v w) = n - (2 * k - μ) - 2',
    hint: {
      zh: '用容斥计算原图中两个邻域的并，再去掉所选的两个点。',
      en: 'Use inclusion–exclusion on the original neighborhoods and remove the chosen vertices.',
    },
  },
  // Copyright (c) 2021 Alena Gusakov. All rights reserved. Authors: Alena Gusakov, Jeremy Tan
  {
    id: 'P900323',
    source: 'Mathlib · Combinatorics.SimpleGraph.StronglyRegular:171',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '强正则图的参数方程', en: 'The parameter relation for strongly regular graphs' },
    description: {
      zh: '设 n, k, ℓ, μ ∈ ℕ，V : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]。已知 G.IsSRGWith n k ℓ μ，0 < n。证明 k·(k − ℓ − 1) = (n − k − 1)·μ。',
      en: 'Given n, k, ℓ, μ ∈ ℕ and V : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj], assume G.IsSRGWith n k ℓ μ and 0 < n. Prove that k·(k − ℓ − 1) = (n − k − 1)·μ.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {n k ℓ μ : ℕ} {V : Type} [Fintype V] (G : SimpleGraph V) [DecidableRel G.Adj], G.IsSRGWith n k ℓ μ → 0 < n → k * (k - ℓ - 1) = (n - k - 1) * μ',
    hint: {
      zh: '固定顶点，双重计数从其邻域到非邻域的边。',
      en: 'Fix a vertex and count edges from its neighbors to its nonneighbors in two ways.',
    },
  },
  // Copyright (c) 2021 Alena Gusakov. All rights reserved. Authors: Alena Gusakov, Jeremy Tan
  {
    id: 'P900324',
    source: 'Mathlib · Combinatorics.SimpleGraph.StronglyRegular:208',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '强正则图的邻接矩阵恒等式', en: 'The adjacency identity of a strongly regular graph' },
    description: {
      zh: '设 V : Type，[Fintype V]，G : SimpleGraph V，[DecidableRel G.Adj]，n, k, ℓ, μ ∈ ℕ，[DecidableEq V]，α : Type，[Semiring α]。已知 G.IsSRGWith n k ℓ μ。证明 SimpleGraph.adjMatrix α G² = k • 1 + ℓ • SimpleGraph.adjMatrix α G + μ • SimpleGraph.adjMatrix α Gᶜ。',
      en: 'Given V : Type and [Fintype V] and G : SimpleGraph V and [DecidableRel G.Adj] and n, k, ℓ, μ ∈ ℕ and [DecidableEq V] and α : Type and [Semiring α], assume G.IsSRGWith n k ℓ μ. Prove that SimpleGraph.adjMatrix α G² = k • 1 + ℓ • SimpleGraph.adjMatrix α G + μ • SimpleGraph.adjMatrix α Gᶜ.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {V : Type} [Fintype V] {G : SimpleGraph V} [DecidableRel G.Adj] {n k ℓ μ : ℕ} [DecidableEq V] {α : Type} [Semiring α], G.IsSRGWith n k ℓ μ → SimpleGraph.adjMatrix α G ^ 2 = k • 1 + ℓ • SimpleGraph.adjMatrix α G + μ • SimpleGraph.adjMatrix α Gᶜ',
    hint: {
      zh: '邻接矩阵平方的每个元素计算长度为二的游走数。',
      en: 'Interpret each entry of the squared adjacency matrix as a count of two-step walks.',
    },
  },
  // Copyright (c) 2024 Pim Otte. All rights reserved. Authors: Pim Otte
  {
    id: 'P900325',
    source: 'Mathlib · Combinatorics.SimpleGraph.Tutte:276',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '无完美匹配时的塔特障碍', en: 'A Tutte obstruction to a perfect matching' },
    description: {
      zh: '设 V : Type，G : SimpleGraph V，[Finite V]。已知 ∀ (M : G.Subgraph), ¬M.IsPerfectMatching，Even (Nat.card V)。证明 ∃ u, G.IsTutteViolator u。',
      en: 'Given V : Type and G : SimpleGraph V and [Finite V], assume ∀ (M : G.Subgraph), ¬M.IsPerfectMatching and Even (Nat.card V). Prove ∃ u, G.IsTutteViolator u.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {G : SimpleGraph V} [Finite V], (∀ (M : G.Subgraph), ¬M.IsPerfectMatching) → Even (Nat.card V) → ∃ u, G.IsTutteViolator u',
    hint: {
      zh: '考察删除顶点集后奇阶连通分支需要多少条向外的匹配边。',
      en: 'After deleting a vertex set count how many outgoing matching edges its odd components need.',
    },
  },
  // Copyright (c) 2025 Vlad Tsyrklevich. All rights reserved. Authors: Vlad Tsyrklevich
  {
    id: 'P900326',
    source: 'Mathlib · Combinatorics.SimpleGraph.VertexCover:164',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '完全图的顶点覆盖数', en: 'The vertex cover number of a complete graph' },
    description: {
      zh: '设 V : Type。证明 (SimpleGraph.completeGraph V).vertexCoverNum = ENat.card V − 1。',
      en: 'Given V : Type, prove that (SimpleGraph.completeGraph V).vertexCoverNum = ENat.card V − 1.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement: '∀ {V : Type}, (SimpleGraph.completeGraph V).vertexCoverNum = ENat.card V - 1',
    hint: {
      zh: '考察顶点覆盖的补集最多能含多少个点，并处理无限基数。',
      en: 'Bound the complement of a cover and handle the infinite-cardinality case.',
    },
  },
  // Copyright (c) 2025 Vlad Tsyrklevich. All rights reserved. Authors: Vlad Tsyrklevich
  {
    id: 'P900327',
    source: 'Mathlib · Combinatorics.SimpleGraph.VertexCover:184',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '顶点覆盖数在子图嵌入下的单调性', en: 'Monotonicity of vertex covers under embeddings' },
    description: {
      zh: '设 V : Type，W : Type，G : SimpleGraph V，H : SimpleGraph W。已知 G.IsContained H。证明 G.vertexCoverNum ≤ H.vertexCoverNum。',
      en: 'Given V : Type and W : Type and G : SimpleGraph V and H : SimpleGraph W, assume G.IsContained H. Prove that G.vertexCoverNum ≤ H.vertexCoverNum.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {W : Type} {G : SimpleGraph V} {H : SimpleGraph W}, G.IsContained H → G.vertexCoverNum ≤ H.vertexCoverNum',
    hint: {
      zh: '把大图的覆盖沿顶点单射取原像，并比较基数。',
      en: 'Pull a cover back along the vertex injection and compare cardinalities.',
    },
  },
  // Copyright (c) 2021 Patrick Stevens. All rights reserved. Authors: Patrick Stevens, Thomas Browning
  {
    id: 'P900328',
    source: 'Mathlib · Data.Nat.Choose.Central:97',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '中心二项式系数的指数下界', en: 'An exponential lower bound for central binomial coefficients' },
    description: {
      zh: '设 n 为自然数。已知 4 ≤ n。证明 4^n < n·n.centralBinom。',
      en: 'Let n be a natural number. Assume 4 ≤ n. Prove that 4^n < n·n.centralBinom.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (n : ℕ), 4 ≤ n → 4 ^ n < n * n.centralBinom',
    hint: {
      zh: '先验证起始下标，计算相邻中心二项式系数的比值。',
      en: 'Check the initial index and compare consecutive central binomial coefficients by their ratio.',
    },
  },
  // Copyright (c) 2022 Bolton Bailey. All rights reserved. Authors: Bolton Bailey, Patrick Stevens, Thomas Browning
  {
    id: 'P900329',
    source: 'Mathlib · Data.Nat.Choose.Factorization:45',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '勒让德阶乘指数公式', en: 'Legendre’s formula for factorial valuations' },
    description: {
      zh: '设 p 为自然数。已知 Nat.Prime p。证明 ∀ {n b : ℕ}, Nat.log p n < b → n.factorial.factorization p = ∑ i ∈ Finset.Ico 1 b, n/p^i。',
      en: 'Let p be a natural number. Assume Nat.Prime p. Prove ∀ {n b : ℕ}, Nat.log p n < b → n.factorial.factorization p = ∑ i ∈ Finset.Ico 1 b, n/p^i.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {p : ℕ}, Nat.Prime p → ∀ {n b : ℕ}, Nat.log p n < b → n.factorial.factorization p = ∑ i ∈ Finset.Ico 1 b, n / p ^ i',
    hint: {
      zh: '依次统计 p、p² 等各次幂的倍数，检查求和的截断位置。',
      en: 'Count multiples of each successive power of p and locate the cutoff.',
    },
  },
  // Copyright (c) 2022 Bolton Bailey. All rights reserved. Authors: Bolton Bailey, Patrick Stevens, Thomas Browning
  {
    id: 'P900330',
    source: 'Mathlib · Data.Nat.Choose.Factorization:158',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '素数幂所在行的二项式系数指数', en: 'Valuations in a prime-power row of Pascal’s triangle' },
    description: {
      zh: '设 p、n、k 为自然数。已知 Nat.Prime p，k ≤ p^n，k ≠ 0。证明 ((p^n).choose k).factorization p + k.factorization p = n。',
      en: 'Let p, n and k be natural numbers. Assume Nat.Prime p and k ≤ p^n and k ≠ 0. Prove that ((p^n).choose k).factorization p + k.factorization p = n.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {p n k : ℕ}, Nat.Prime p → k ≤ p ^ n → k ≠ 0 → ((p ^ n).choose k).factorization p + k.factorization p = n',
    hint: {
      zh: '先把 k 乘入组合数，再研究上一行组合数的素因子。',
      en: 'Multiply the coefficient by k and inspect the preceding row modulo p.',
    },
  },
  // Copyright (c) 2022 Bolton Bailey. All rights reserved. Authors: Bolton Bailey, Patrick Stevens, Thomas Browning
  {
    id: 'P900331',
    source: 'Mathlib · Data.Nat.Choose.Factorization:212',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '二项式系数中消失的素因子指数', en: 'A vanishing exponent in a binomial coefficient' },
    description: {
      zh: '设 p、n、k 为自然数。已知 p ≠ 2，p ≤ k，p ≤ n − k，n < 3·p。证明 (n.choose k).factorization p = 0。',
      en: 'Let p, n and k be natural numbers. Assume p ≠ 2 and p ≤ k and p ≤ n − k and n < 3·p. Prove that (n.choose k).factorization p = 0.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {p n k : ℕ}, p ≠ 2 → p ≤ k → p ≤ n - k → n < 3 * p → (n.choose k).factorization p = 0',
    hint: {
      zh: '先处理 p 非素数的情形，再比较三个阶乘里 p 的倍数个数。',
      en: 'Separate composite p and compare the multiples of a prime p in the three factorials.',
    },
  },
  // Copyright (c) 2022 Pim Otte. All rights reserved. Authors: Kyle Miller, Pim Otte
  {
    id: 'P900332',
    source: 'Mathlib · Data.Nat.Choose.Multinomial:482',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '合并两个多重集的多项式系数', en: 'Combining multinomial coefficients' },
    description: {
      zh: "设 m m' : Multiset ℕ。证明 (m + m').multinomial = (m + m').sum.choose m.sum·m.multinomial·m'.multinomial。",
      en: "Given m m' : Multiset ℕ, prove that (m + m').multinomial = (m + m').sum.choose m.sum·m.multinomial·m'.multinomial.",
    },
    prelude: 'open scoped Pointwise',
    statement:
      "∀ (m m' : Multiset ℕ), (m + m').multinomial = (m + m').sum.choose m.sum * m.multinomial * m'.multinomial",
    hint: {
      zh: '先选出第一组占据的位置，再分别排列两组。',
      en: 'Choose positions for the first block and then arrange each block independently.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Patrick Stevens
  {
    id: 'P900333',
    source: 'Mathlib · Data.Nat.Choose.Sum:107',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '奇数行二项式系数的半行和', en: 'Half a row of binomial coefficients' },
    description: {
      zh: '设 m 为自然数。证明 ∑ i ∈ Finset.range (m + 1), (2·m + 1).choose i = 4^m。',
      en: 'Let m be a natural number. Prove that ∑ i ∈ Finset.range (m + 1), (2·m + 1).choose i = 4^m.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement: '∀ (m : ℕ), ∑ i ∈ Finset.range (m + 1), (2 * m + 1).choose i = 4 ^ m',
    hint: {
      zh: '将第 i 项和倒数第 i 项配对，利用奇数行没有单独的中心项。',
      en: 'Pair reflected indices and use the absence of a single middle term in an odd row.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Patrick Stevens
  {
    id: 'P900334',
    source: 'Mathlib · Data.Nat.Choose.Sum:155',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '二项式系数的一阶矩', en: 'The first moment of a binomial row' },
    description: {
      zh: '设 n 为自然数。证明 ∑ i ∈ Finset.range (n + 1), i·n.choose i = n·2^(n − 1)。',
      en: 'Let n be a natural number. Prove that ∑ i ∈ Finset.range (n + 1), i·n.choose i = n·2^(n − 1).',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement: '∀ (n : ℕ), ∑ i ∈ Finset.range (n + 1), i * n.choose i = n * 2 ^ (n - 1)',
    hint: { zh: '对带有一个已标记元素的子集作双重计数。', en: 'Double-count subsets with one distinguished member.' },
  },
  // Copyright (c) 2020 Kim Morrison. All rights reserved. Authors: Kim Morrison, Shing Tak Lam, Mario Carneiro
  {
    id: 'P900335',
    source: 'Mathlib · Data.Nat.Digits.Defs:466',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '截取低位与模底数幂', en: 'Truncating digits modulo a power of the base' },
    description: {
      zh: '设 p ∈ ℕ，i ∈ ℕ。已知 0 < p。证明 ∀ (digits : List ℕ), (∀ l ∈ digits, l < p) → Nat.ofDigits p digits % p^i = Nat.ofDigits p (List.take i digits)。',
      en: 'Given p ∈ ℕ and i ∈ ℕ, assume 0 < p. Prove ∀ (digits : List ℕ), (∀ l ∈ digits, l < p) → Nat.ofDigits p digits % p^i = Nat.ofDigits p (List.take i digits).',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {p : ℕ} (i : ℕ), 0 < p → ∀ (digits : List ℕ), (∀ l ∈ digits, l < p) → Nat.ofDigits p digits % p ^ i = Nat.ofDigits p (List.take i digits)',
    hint: {
      zh: '把数位表拆成前 i 位和剩余部分，并界定前一段的值。',
      en: 'Split the digit list at i and bound the value of the first block.',
    },
  },
  // Copyright (c) 2020 Kim Morrison. All rights reserved. Authors: Kim Morrison, Shing Tak Lam, Mario Carneiro
  {
    id: 'P900336',
    source: 'Mathlib · Data.Nat.Digits.Lemmas:167',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '数位和与逐次整除的总和', en: 'Digit sums and repeated floor division' },
    description: {
      zh: '设 p ∈ ℕ，L : List ℕ，h_nonempty : L ≠ []。已知 L.getLast h_nonempty ≠ 0，∀ l ∈ L, l < p。证明 (p − 1)·∑ i ∈ Finset.range L.length, Nat.ofDigits p L/p^i.succ = Nat.ofDigits p L − L.sum。',
      en: 'Given p ∈ ℕ and L : List ℕ and h_nonempty : L ≠ [], assume L.getLast h_nonempty ≠ 0 and ∀ l ∈ L, l < p. Prove that (p − 1)·∑ i ∈ Finset.range L.length, Nat.ofDigits p L/p^i.succ = Nat.ofDigits p L − L.sum.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {p : ℕ} (L : List ℕ) {h_nonempty : L ≠ []}, L.getLast h_nonempty ≠ 0 → (∀ l ∈ L, l < p) → (p - 1) * ∑ i ∈ Finset.range L.length, Nat.ofDigits p L / p ^ i.succ = Nat.ofDigits p L - L.sum',
    hint: {
      zh: '写出相邻两个整数商满足的等式，加权相消。',
      en: 'Relate consecutive integer quotients and telescope the weighted differences.',
    },
  },
  // Copyright (c) 2020 Kim Morrison. All rights reserved. Authors: Kim Morrison, Shing Tak Lam, Mario Carneiro
  {
    id: 'P900337',
    source: 'Mathlib · Data.Nat.Digits.Lemmas:552',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '所有定长数位串的数字和总量', en: 'Summing all fixed-length digit strings' },
    description: {
      zh: '设 b ∈ ℕ，hb : 1 < b，l ∈ ℕ。证明 ∑ L ∈ List.fixedLengthDigits hb l, L.sum = l·b^(l − 1)·b.choose 2。',
      en: 'Given b ∈ ℕ and hb : 1 < b and l ∈ ℕ, prove that ∑ L ∈ List.fixedLengthDigits hb l, L.sum = l·b^(l − 1)·b.choose 2.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {b : ℕ} (hb : 1 < b) (l : ℕ), ∑ L ∈ List.fixedLengthDigits hb l, L.sum = l * b ^ (l - 1) * b.choose 2',
    hint: {
      zh: '固定一个位置，计算每种数位出现的次数，再对位置求和。',
      en: 'Fix a position, count occurrences of each digit and sum over positions.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes
  {
    id: 'P900338',
    source: 'Mathlib · Data.Nat.Multiplicity:270',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '阶乘中二的指数的严格上界', en: 'A strict bound on the exponent of two in a factorial' },
    description: {
      zh: '设 n 为自然数。已知 n ≠ 0。证明 emultiplicity 2 n.factorial < ↑n。',
      en: 'Let n be a natural number. Assume n ≠ 0. Prove that emultiplicity 2 n.factorial < ↑n.',
    },
    statement: '∀ {n : ℕ}, n ≠ 0 → emultiplicity 2 n.factorial < ↑n',
    hint: {
      zh: '按奇偶拆分阶乘，递归处理偶数部分。',
      en: 'Separate the even factors and recurse on their halved product.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900339',
    source: 'Mathlib · Geometry.Euclidean.Altitude:124',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '单纯形高线的维数', en: 'Dimension of a simplex altitude' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，[NeZero n]，s : Affine.Simplex ℝ P n，i : Fin (n + 1)。证明 Module.finrank ℝ ↥(s.altitude i).direction = 1。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and [NeZero n] and s : Affine.Simplex ℝ P n and i : Fin (n + 1), prove that Module.finrank ℝ ↥(s.altitude i).direction = 1.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} [NeZero n] (s : Affine.Simplex ℝ P n) (i : Fin (n + 1)), Module.finrank ℝ ↥(s.altitude i).direction = 1',
    hint: {
      zh: '在单纯形的仿射包内计算对面方向空间的正交补维数。',
      en: 'Compute the orthogonal complement of the opposite face inside the affine span.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900340',
    source: 'Mathlib · Geometry.Euclidean.Altitude:343',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '不同高线向量内积的严格界', en: 'A strict inner-product bound for altitudes' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，s : Affine.Simplex ℝ P n，[n.AtLeastTwo]，i j : Fin (n + 1)。已知 i ≠ j。证明 |⟪s.points i -ᵥ s.altitudeFoot i, s.points j -ᵥ s.altitudeFoot j⟫| < s.height i·s.height j。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and s : Affine.Simplex ℝ P n and [n.AtLeastTwo] and i j : Fin (n + 1), assume i ≠ j. Prove that |⟪s.points i -ᵥ s.altitudeFoot i, s.points j -ᵥ s.altitudeFoot j⟫| < s.height i·s.height j.',
    },
    prelude: 'open scoped RealInnerProductSpace Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} (s : Affine.Simplex ℝ P n) [n.AtLeastTwo] {i j : Fin (n + 1)}, i ≠ j → |⟪s.points i -ᵥ s.altitudeFoot i, s.points j -ᵥ s.altitudeFoot j⟫| < s.height i * s.height j',
    hint: {
      zh: '先写柯西不等式的等号条件，再用单纯形的仿射无关性排除平行。',
      en: 'Analyze equality in Cauchy–Schwarz and use affine independence to exclude parallel altitudes.',
    },
  },
  // Copyright (c) 2022 Joseph Myers. All rights reserved. Authors: Joseph Myers, Heather Macbeth
  {
    id: 'P900341',
    source: 'Mathlib · Geometry.Euclidean.Angle.Oriented.Basic:1056',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '等角的有向角与同射线判据', en: 'Equal angles, oriented angles and common rays' },
    description: {
      zh: '设 V : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[Fact (Module.finrank ℝ V = 2)]，o : Orientation ℝ V (Fin 2)，x y z : V。已知 x ≠ 0，z ≠ 0。证明 InnerProductGeometry.angle x y = InnerProductGeometry.angle y z ↔ o.oangle x y = o.oangle y z ∨ SameRay ℝ x z。',
      en: 'Given V : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [Fact (Module.finrank ℝ V = 2)] and o : Orientation ℝ V (Fin 2) and x y z : V, assume x ≠ 0 and z ≠ 0. Prove that InnerProductGeometry.angle x y = InnerProductGeometry.angle y z ↔ o.oangle x y = o.oangle y z ∨ SameRay ℝ x z.',
    },
    statement:
      '∀ {V : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [Fact (Module.finrank ℝ V = 2)] (o : Orientation ℝ V (Fin 2)) {x y z : V}, x ≠ 0 → z ≠ 0 → (InnerProductGeometry.angle x y = InnerProductGeometry.angle y z ↔ o.oangle x y = o.oangle y z ∨ SameRay ℝ x z)',
    hint: {
      zh: '比较两个有向角的符号，将反号的情形化为同射线。',
      en: 'Compare the signs of the oriented angles and interpret opposite signs geometrically.',
    },
  },
  // Copyright (c) 2022 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900342',
    source: 'Mathlib · Geometry.Euclidean.Angle.Sphere:160',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '垂直于半径的直线相切', en: 'A tangent perpendicular to the radius' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : EuclideanGeometry.Sphere P，p q : P。已知 EuclideanGeometry.angle q p s.center = π/2，p ∈ s。证明 s.IsTangentAt p line[ℝ, p, q]。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : EuclideanGeometry.Sphere P and p q : P, assume EuclideanGeometry.angle q p s.center = π/2 and p ∈ s. Prove that s.IsTangentAt p line[ℝ, p, q].',
    },
    prelude: `open Real
open scoped Classical`,
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : EuclideanGeometry.Sphere P} {p q : P}, EuclideanGeometry.angle q p s.center = π / 2 → p ∈ s → s.IsTangentAt p line[ℝ, p, q]',
    hint: {
      zh: '对直线上另一点使用勾股定理，比较它与球心的距离。',
      en: 'Use Pythagoras to compare any other point on the line with the radius.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Manuel Candales
  {
    id: 'P900343',
    source: 'Mathlib · Geometry.Euclidean.Angle.Unoriented.Affine:293',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '平角与严格介于关系', en: 'Straight angles and strict betweenness' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，p₁ p₂ p₃ : P。证明 EuclideanGeometry.angle p₁ p₂ p₃ = π ↔ Sbtw ℝ p₁ p₂ p₃。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and p₁ p₂ p₃ : P, prove that EuclideanGeometry.angle p₁ p₂ p₃ = π ↔ Sbtw ℝ p₁ p₂ p₃.',
    },
    prelude: 'open Real',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {p₁ p₂ p₃ : P}, EuclideanGeometry.angle p₁ p₂ p₃ = π ↔ Sbtw ℝ p₁ p₂ p₃',
    hint: {
      zh: '把平角条件改写成两个非零向量方向相反。',
      en: 'Translate the angle condition into two nonzero vectors on opposite rays.',
    },
  },
  // Copyright (c) 2025 Ilmārs Cīrulis. All rights reserved. Authors: Ilmārs Cīrulis, Alex Meiburg, Jovan Gerbscheid
  {
    id: 'P900344',
    source: 'Mathlib · Geometry.Euclidean.Angle.Unoriented.TriangleInequality:231',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '向量夹角可加的充要条件', en: 'Equality in angle addition' },
    description: {
      zh: '设 V : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，x y z : V。已知 y ≠ 0。证明 InnerProductGeometry.angle x z = InnerProductGeometry.angle x y + InnerProductGeometry.angle y z ↔ InnerProductGeometry.angle x z = π ∨ y ∈ Submodule.span ℝ≥0 {x, z}。',
      en: 'Given V : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and x y z : V, assume y ≠ 0. Prove that InnerProductGeometry.angle x z = InnerProductGeometry.angle x y + InnerProductGeometry.angle y z ↔ InnerProductGeometry.angle x z = π ∨ y ∈ Submodule.span ℝ≥0 {x, z}.',
    },
    prelude: `open Real
open scoped NNReal ENNReal Pointwise Classical`,
    statement:
      '∀ {V : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] {x y z : V}, y ≠ 0 → (InnerProductGeometry.angle x z = InnerProductGeometry.angle x y + InnerProductGeometry.angle y z ↔ InnerProductGeometry.angle x z = π ∨ y ∈ Submodule.span ℝ≥0 {x, z})',
    hint: {
      zh: '先处理两个端向量反向的情形，其余情形研究它们生成的凸锥。',
      en: 'Handle opposite endpoint vectors separately and examine the cone spanned by the other pairs.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Manuel Candales
  {
    id: 'P900345',
    source: 'Mathlib · Geometry.Euclidean.Basic:90',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '仿射组合的距离平方公式', en: 'Squared distance to an affine combination' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，ι : Type，s : Finset ι，w : ι → ℝ，p : ι → P，q : P。证明 ∑ i ∈ s, w i = 1 → dist ((affineCombination ℝ s p) w) q² = ∑ i ∈ s, w i·dist (p i) q² − (∑ i ∈ s, ∑ j ∈ s, w i·w j·dist (p i) (p j)²)/2。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and ι : Type and s : Finset ι and w : ι → ℝ and p : ι → P and q : P, prove that ∑ i ∈ s, w i = 1 → dist ((affineCombination ℝ s p) w) q² = ∑ i ∈ s, w i·dist (p i) q² − (∑ i ∈ s, ∑ j ∈ s, w i·w j·dist (p i) (p j)²)/2.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {ι : Type} {s : Finset ι} {w : ι → ℝ} (p : ι → P) (q : P), ∑ i ∈ s, w i = 1 → dist ((affineCombination ℝ s p) w) q ^ 2 = ∑ i ∈ s, w i * dist (p i) q ^ 2 - (∑ i ∈ s, ∑ j ∈ s, w i * w j * dist (p i) (p j) ^ 2) / 2',
    hint: {
      zh: '以参考点为原点展开内积，再用两两距离替换交叉项。',
      en: 'Center at the reference point and replace cross terms by pairwise distances.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900346',
    source: 'Mathlib · Geometry.Euclidean.Circumcenter:413',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '单纯形外心与顶点重排', en: 'Circumcenters under vertex permutations' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，s₁ s₂ : Affine.Simplex ℝ P n。已知 Set.range s₁.points = Set.range s₂.points。证明 s₁.circumcenter = s₂.circumcenter。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and s₁ s₂ : Affine.Simplex ℝ P n, assume Set.range s₁.points = Set.range s₂.points. Prove that s₁.circumcenter = s₂.circumcenter.',
    },
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} {s₁ s₂ : Affine.Simplex ℝ P n}, Set.range s₁.points = Set.range s₂.points → s₁.circumcenter = s₂.circumcenter',
    hint: {
      zh: '由顶点集合相同推出仿射包相同，再用等距中心的唯一性。',
      en: 'Identify the affine spans and invoke uniqueness of the equidistant center in that span.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900347',
    source: 'Mathlib · Geometry.Euclidean.Incenter.Basic:205',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '按高的平方倒数加权的向量和', en: 'Weighting altitude vectors by inverse squared heights' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，[NeZero n]，s : Affine.Simplex ℝ P n。证明 ∑ i, (s.height i)⁻¹² • (s.points i -ᵥ s.altitudeFoot i) = 0。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and [NeZero n] and s : Affine.Simplex ℝ P n, prove that ∑ i, (s.height i)⁻¹² • (s.points i -ᵥ s.altitudeFoot i) = 0.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} [NeZero n] (s : Affine.Simplex ℝ P n), ∑ i, (s.height i)⁻¹ ^ 2 • (s.points i -ᵥ s.altitudeFoot i) = 0',
    hint: {
      zh: '考察加权和与每条棱方向的内积，并利用它属于单纯形的方向空间。',
      en: 'Test the sum against every edge direction and locate it in the simplex direction space.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900348',
    source: 'Mathlib · Geometry.Euclidean.Incenter.Touchpoint:579',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '旁切圆切点所在的延长线', en: 'Locating an excircle contact on an extended side' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，t : Affine.Triangle ℝ P，i₁ i₂ i₃ : Fin 3。已知 i₁ ≠ i₂，i₁ ≠ i₃，i₂ ≠ i₃。证明 Sbtw ℝ (Affine.Simplex.touchpoint t {i₁} i₂) (t.points i₃) (t.points i₁)。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and t : Affine.Triangle ℝ P and i₁ i₂ i₃ : Fin 3, assume i₁ ≠ i₂ and i₁ ≠ i₃ and i₂ ≠ i₃. Prove that Sbtw ℝ (Affine.Simplex.touchpoint t {i₁} i₂) (t.points i₃) (t.points i₁).',
    },
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] (t : Affine.Triangle ℝ P) {i₁ i₂ i₃ : Fin 3}, i₁ ≠ i₂ → i₁ ≠ i₃ → i₂ ≠ i₃ → Sbtw ℝ (Affine.Simplex.touchpoint t {i₁} i₂) (t.points i₃) (t.points i₁)',
    hint: {
      zh: '将切点投影到对应边的直线上，再研究仿射参数的符号。',
      en: 'Project onto the side line and inspect the sign of its affine parameter.',
    },
  },
  // Copyright (c) 2022 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900349',
    source: 'Mathlib · Geometry.Euclidean.Inversion.Basic:182',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '欧氏空间的托勒密不等式', en: 'Ptolemy’s inequality in Euclidean space' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，a b c d : P。证明 dist a c·dist b d ≤ dist a b·dist c d + dist b c·dist a d。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and a b c d : P, prove that dist a c·dist b d ≤ dist a b·dist c d + dist b c·dist a d.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] (a b c d : P), dist a c * dist b d ≤ dist a b * dist c d + dist b c * dist a d',
    hint: {
      zh: '选一个点作反演中心，将乘积不等式化为三角不等式。',
      en: 'Invert about one point to reduce the product estimate to the triangle inequality.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900350',
    source: 'Mathlib · Geometry.Euclidean.MongePoint:322',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '蒙日超平面确定单纯形蒙日点', en: 'Recovering the Monge point from its planes' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，s : Affine.Simplex ℝ P (n + 2)，i₁ : Fin (n + 3)，p : P。已知 ∀ (i₂ : Fin (n + 3)), i₁ ≠ i₂ → p ∈ s.mongePlane i₁ i₂。证明 p = s.mongePoint。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and s : Affine.Simplex ℝ P (n + 2) and i₁ : Fin (n + 3) and p : P, assume ∀ (i₂ : Fin (n + 3)), i₁ ≠ i₂ → p ∈ s.mongePlane i₁ i₂. Prove that p = s.mongePoint.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} {s : Affine.Simplex ℝ P (n + 2)} {i₁ : Fin (n + 3)} {p : P}, (∀ (i₂ : Fin (n + 3)), i₁ ≠ i₂ → p ∈ s.mongePlane i₁ i₂) → p = s.mongePoint',
    hint: {
      zh: '取候选点与蒙日点之差，证明它垂直于从固定顶点出发的所有棱。',
      en: 'Show the difference from the Monge point is orthogonal to all edges at the fixed vertex.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900351',
    source: 'Mathlib · Geometry.Euclidean.MongePoint:664',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '垂心组中三角形的公共外接半径', en: 'A shared circumradius in an orthocentric system' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : Set P。已知 EuclideanGeometry.OrthocentricSystem s。证明 ∃ r, ∀ (t : Affine.Triangle ℝ P), Set.range t.points ⊆ s → Affine.Simplex.circumradius t = r。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : Set P, assume EuclideanGeometry.OrthocentricSystem s. Prove ∃ r, ∀ (t : Affine.Triangle ℝ P), Set.range t.points ⊆ s → Affine.Simplex.circumradius t = r.',
    },
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : Set P}, EuclideanGeometry.OrthocentricSystem s → ∃ r, ∀ (t : Affine.Triangle ℝ P), Set.range t.points ⊆ s → Affine.Simplex.circumradius t = r',
    hint: {
      zh: '比较替换一个顶点为垂心前后的外心与半径。',
      en: 'Replace a vertex by the orthocenter and compare circumcenters and radii.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900352',
    source: 'Mathlib · Geometry.Euclidean.MongePoint:684',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '从任意三点恢复垂心组', en: 'Reconstructing an orthocentric system from a triangle' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : Set P。已知 EuclideanGeometry.OrthocentricSystem s。证明 ∀ {t : Affine.Triangle ℝ P}, Set.range t.points ⊆ s → s = insert t.orthocenter (Set.range t.points)。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : Set P, assume EuclideanGeometry.OrthocentricSystem s. Prove ∀ {t : Affine.Triangle ℝ P}, Set.range t.points ⊆ s → s = insert t.orthocenter (Set.range t.points).',
    },
    prelude: 'open Set',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : Set P}, EuclideanGeometry.OrthocentricSystem s → ∀ {t : Affine.Triangle ℝ P}, Set.range t.points ⊆ s → s = insert t.orthocenter (Set.range t.points)',
    hint: {
      zh: '利用两两对边垂直证明余下的点同时位于三条高线上。',
      en: 'Use perpendicular opposite edges to place the remaining point on all three altitudes.',
    },
  },
  // Copyright (c) 2026 Weiyi Wang. All rights reserved. Authors: Weiyi Wang
  {
    id: 'P900353',
    source: 'Mathlib · Geometry.Euclidean.NinePointCircle:177',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '九点圆圆心的中点刻画', en: 'The nine-point center as a midpoint' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，[hn : NeZero n]，s : Affine.Simplex ℝ P n，i : Fin (n + 1)。证明 midpoint ℝ (s.faceOppositeCentroid i) (s.eulerPoint i) = s.ninePointCircle.center。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and [hn : NeZero n] and s : Affine.Simplex ℝ P n and i : Fin (n + 1), prove that midpoint ℝ (s.faceOppositeCentroid i) (s.eulerPoint i) = s.ninePointCircle.center.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} [hn : NeZero n] (s : Affine.Simplex ℝ P n) (i : Fin (n + 1)), midpoint ℝ (s.faceOppositeCentroid i) (s.eulerPoint i) = s.ninePointCircle.center',
    hint: {
      zh: '把欧拉点与对面重心分别表示成关于同一原点的仿射组合。',
      en: 'Express the Euler point and the opposite-face centroid as affine combinations with a common origin.',
    },
  },
  // Copyright (c) 2023 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Joseph Myers
  {
    id: 'P900354',
    source: 'Mathlib · Geometry.Euclidean.PerpBisector:134',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '沿垂线底边远离垂足的距离增长', en: 'Distance growth away from a perpendicular foot' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，a b c p : P。已知 Sbtw ℝ a b c。证明 ⟪p -ᵥ a, b -ᵥ a⟫ = 0 → dist p b < dist p c。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and a b c p : P, assume Sbtw ℝ a b c. Prove that ⟪p -ᵥ a, b -ᵥ a⟫ = 0 → dist p b < dist p c.',
    },
    prelude: 'open scoped RealInnerProductSpace',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {a b c p : P}, Sbtw ℝ a b c → ⟪p -ᵥ a, b -ᵥ a⟫ = 0 → dist p b < dist p c',
    hint: {
      zh: '对以垂足为直角顶点的两个三角形比较平方距离。',
      en: 'Compare squared hypotenuses of the two triangles with the same perpendicular foot.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers, Chu Zheng
  {
    id: 'P900355',
    source: 'Mathlib · Geometry.Euclidean.Simplex:38',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '正单纯形的顶点角', en: 'Vertex angles in a regular simplex' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，n ∈ ℕ，s : Affine.Simplex ℝ P n。已知 s.Equilateral。证明 ∀ {i₁ i₂ i₃ : Fin (n + 1)}, i₁ ≠ i₂ → i₁ ≠ i₃ → i₂ ≠ i₃ → EuclideanGeometry.angle (s.points i₁) (s.points i₂) (s.points i₃) = π/3。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and n ∈ ℕ and s : Affine.Simplex ℝ P n, assume s.Equilateral. Prove ∀ {i₁ i₂ i₃ : Fin (n + 1)}, i₁ ≠ i₂ → i₁ ≠ i₃ → i₂ ≠ i₃ → EuclideanGeometry.angle (s.points i₁) (s.points i₂) (s.points i₃) = π/3.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {n : ℕ} {s : Affine.Simplex ℝ P n}, s.Equilateral → ∀ {i₁ i₂ i₃ : Fin (n + 1)}, i₁ ≠ i₂ → i₁ ≠ i₃ → i₂ ≠ i₃ → EuclideanGeometry.angle (s.points i₁) (s.points i₂) (s.points i₃) = π / 3',
    hint: {
      zh: '取三个不同顶点，对得到的等边三角形应用余弦定理。',
      en: 'Apply the cosine rule to the equilateral triangle formed by three distinct vertices.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900356',
    source: 'Mathlib · Geometry.Euclidean.Sphere.Basic:392',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '球面上三个相异点仿射无关', en: 'Affine independence of three distinct cospherical points' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : Set P。已知 EuclideanGeometry.Cospherical s。证明 ∀ {p : Fin 3 → P}, Set.range p ⊆ s → Function.Injective p → AffineIndependent ℝ p。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : Set P, assume EuclideanGeometry.Cospherical s. Prove ∀ {p : Fin 3 → P}, Set.range p ⊆ s → Function.Injective p → AffineIndependent ℝ p.',
    },
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : Set P}, EuclideanGeometry.Cospherical s → ∀ {p : Fin 3 → P}, Set.range p ⊆ s → Function.Injective p → AffineIndependent ℝ p',
    hint: {
      zh: '若三点共线，则其中一点严格位于另两点之间，比较到球心的距离。',
      en: 'Under collinearity one point lies strictly between the others. Compare its distance to the center.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900357',
    source: 'Mathlib · Geometry.Euclidean.Sphere.Basic:465',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '开弦位于开球内部', en: 'An open chord lies inside the ball' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，p₁ p₂ p : P，s : EuclideanGeometry.Sphere P。已知 p₁ ∈ s，p₂ ∈ s，Sbtw ℝ p₁ p p₂。证明 dist s.center p < s.radius。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and p₁ p₂ p : P and s : EuclideanGeometry.Sphere P, assume p₁ ∈ s and p₂ ∈ s and Sbtw ℝ p₁ p p₂. Prove that dist s.center p < s.radius.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {p₁ p₂ p : P} {s : EuclideanGeometry.Sphere P}, p₁ ∈ s → p₂ ∈ s → Sbtw ℝ p₁ p p₂ → dist s.center p < s.radius',
    hint: {
      zh: '把弦上内点写成端点的严格凸组合并利用范数的严格凸性。',
      en: 'Write the point as a strict convex combination of the endpoints and use strict convexity.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900358',
    source: 'Mathlib · Geometry.Euclidean.Sphere.Basic:521',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '球面支撑平面的严格分离', en: 'Strict separation by a sphere’s supporting plane' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : EuclideanGeometry.Sphere P，p₁ p₂ : P。已知 p₁ ∈ s，dist p₂ s.center ≤ s.radius。证明 0 < ⟪p₁ -ᵥ p₂, p₁ -ᵥ s.center⟫ ∨ p₁ = p₂。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : EuclideanGeometry.Sphere P and p₁ p₂ : P, assume p₁ ∈ s and dist p₂ s.center ≤ s.radius. Prove that 0 < ⟪p₁ -ᵥ p₂, p₁ -ᵥ s.center⟫ ∨ p₁ = p₂.',
    },
    prelude: 'open scoped RealInnerProductSpace Classical',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : EuclideanGeometry.Sphere P} {p₁ p₂ : P}, p₁ ∈ s → dist p₂ s.center ≤ s.radius → 0 < ⟪p₁ -ᵥ p₂, p₁ -ᵥ s.center⟫ ∨ p₁ = p₂',
    hint: {
      zh: '以球心为原点展开内积，判断柯西不等式取等时两点是否重合。',
      en: 'Expand from the center and inspect when equality in Cauchy–Schwarz forces coincidence.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900359',
    source: 'Mathlib · Geometry.Euclidean.Sphere.OrthRadius:198',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '垂直半径的超平面与球面单点相交', en: 'Singleton intersection with a normal hyperplane' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : EuclideanGeometry.Sphere P，p q : P。证明 Metric.sphere s.center s.radius ∩ ↑(s.orthRadius p) = {q} ↔ q = p ∧ dist p s.center = s.radius。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : EuclideanGeometry.Sphere P and p q : P, prove that Metric.sphere s.center s.radius ∩ ↑(s.orthRadius p) = {q} ↔ q = p ∧ dist p s.center = s.radius.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : EuclideanGeometry.Sphere P} {p q : P}, Metric.sphere s.center s.radius ∩ ↑(s.orthRadius p) = {q} ↔ q = p ∧ dist p s.center = s.radius',
    hint: {
      zh: '将球心到超平面的距离与半径比较，分别讨论内外与相等。',
      en: 'Compare the distance to the hyperplane with the radius, separating interior, exterior and equality.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900360',
    source: 'Mathlib · Geometry.Euclidean.Sphere.PolePolar:108',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '球面极超平面的内积方程', en: 'An inner-product equation for a polar hyperplane' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s : EuclideanGeometry.Sphere P，p₁ p₂ : P。证明 p₁ ∈ s.polar p₂ ↔ s.radius = 0 ∨ p₂ = s.center ∨ ⟪p₁ -ᵥ s.center, p₂ -ᵥ s.center⟫ = s.radius²。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s : EuclideanGeometry.Sphere P and p₁ p₂ : P, prove that p₁ ∈ s.polar p₂ ↔ s.radius = 0 ∨ p₂ = s.center ∨ ⟪p₁ -ᵥ s.center, p₂ -ᵥ s.center⟫ = s.radius².',
    },
    prelude: 'open scoped RealInnerProductSpace Classical',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s : EuclideanGeometry.Sphere P} {p₁ p₂ : P}, p₁ ∈ s.polar p₂ ↔ s.radius = 0 ∨ p₂ = s.center ∨ ⟪p₁ -ᵥ s.center, p₂ -ᵥ s.center⟫ = s.radius ^ 2',
    hint: {
      zh: '先排除零半径和极点在球心的退化情形，再展开正交条件。',
      en: 'Separate zero radius and a pole at the center, then expand the orthogonality equation.',
    },
  },
  // Copyright (c) 2021 Manuel Candales. All rights reserved. Authors: Manuel Candales, Benjamin Davidson, Li Jiale
  {
    id: 'P900361',
    source: 'Mathlib · Geometry.Euclidean.Sphere.Power:85',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '由弦上点的距离积得到点幂', en: 'Power of a point from distances along a chord' },
    description: {
      zh: '设 V : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，P : Type，[MetricSpace P]，[NormedAddTorsor V P]，a b p q : P。已知 p ∈ line[ℝ, a, b]，dist a q = dist b q。证明 dist a p·dist b p = |dist b q² − dist p q²|。',
      en: 'Given V : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and P : Type and [MetricSpace P] and [NormedAddTorsor V P] and a b p q : P, assume p ∈ line[ℝ, a, b] and dist a q = dist b q. Prove that dist a p·dist b p = |dist b q² − dist p q²|.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {V : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] {P : Type} [MetricSpace P] [NormedAddTorsor V P] {a b p q : P}, p ∈ line[ℝ, a, b] → dist a q = dist b q → dist a p * dist b p = |dist b q ^ 2 - dist p q ^ 2|',
    hint: {
      zh: '取两端点的中点为原点，把两个距离的乘积配成平方差。',
      en: 'Use the chord midpoint as origin and express the distance product as a difference of squares.',
    },
  },
  // Copyright (c) 2025 Joseph Myers. All rights reserved. Authors: Joseph Myers
  {
    id: 'P900362',
    source: 'Mathlib · Geometry.Euclidean.Sphere.Tangent:478',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '两球外切与球心距', en: 'External tangency and the distance between centers' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，s₁ s₂ : EuclideanGeometry.Sphere P。证明 s₁.IsExtTangent s₂ ↔ dist s₁.center s₂.center = s₁.radius + s₂.radius ∧ 0 ≤ s₁.radius ∧ 0 ≤ s₂.radius。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and s₁ s₂ : EuclideanGeometry.Sphere P, prove that s₁.IsExtTangent s₂ ↔ dist s₁.center s₂.center = s₁.radius + s₂.radius ∧ 0 ≤ s₁.radius ∧ 0 ≤ s₂.radius.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {s₁ s₂ : EuclideanGeometry.Sphere P}, s₁.IsExtTangent s₂ ↔ dist s₁.center s₂.center = s₁.radius + s₂.radius ∧ 0 ≤ s₁.radius ∧ 0 ≤ s₂.radius',
    hint: {
      zh: '从切点处分解球心距，逆向在两球心的线段上构造切点。',
      en: 'Split the center distance at the contact point and construct that point on the segment for the converse.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Manuel Candales
  {
    id: 'P900363',
    source: 'Mathlib · Geometry.Euclidean.Triangle:155',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.euclidean,
    title: { zh: '向量和分割夹角', en: 'Splitting an angle with a vector sum' },
    description: {
      zh: '设 V : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，x : V，y : V。已知 y ≠ 0。证明 InnerProductGeometry.angle x y = InnerProductGeometry.angle x (x + y) + InnerProductGeometry.angle y (x + y)。',
      en: 'Given V : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and x : V and y : V, assume y ≠ 0. Prove that InnerProductGeometry.angle x y = InnerProductGeometry.angle x (x + y) + InnerProductGeometry.angle y (x + y).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {V : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] (x : V) {y : V}, y ≠ 0 → InnerProductGeometry.angle x y = InnerProductGeometry.angle x (x + y) + InnerProductGeometry.angle y (x + y)',
    hint: {
      zh: '将和向量视为两个向量的非负线性组合，并区分反向情况。',
      en: 'Use the positive cone of the two vectors and handle opposite rays separately.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Manuel Candales
  {
    id: 'P900364',
    source: 'Mathlib · Geometry.Euclidean.Triangle:410',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '两边成比例且夹角相等的相似判据', en: 'Scaling the third side from two sides and an angle' },
    description: {
      zh: "设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，a b c a' b' c' : P，r ∈ ℝ。已知 EuclideanGeometry.angle a' b' c' = EuclideanGeometry.angle a b c，dist a' b' = r·dist a b，dist c' b' = r·dist c b。证明 dist a' c' = r·dist a c。",
      en: "Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and a b c a' b' c' : P and r ∈ ℝ, assume EuclideanGeometry.angle a' b' c' = EuclideanGeometry.angle a b c and dist a' b' = r·dist a b and dist c' b' = r·dist c b. Prove that dist a' c' = r·dist a c.",
    },
    prelude: 'open scoped Pointwise',
    statement:
      "∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] (a b c a' b' c' : P) (r : ℝ), EuclideanGeometry.angle a' b' c' = EuclideanGeometry.angle a b c → dist a' b' = r * dist a b → dist c' b' = r * dist c b → dist a' c' = r * dist a c",
    hint: {
      zh: '对两个三角形分别使用余弦定理，再比较边长的平方。',
      en: 'Apply the cosine rule in both triangles and compare squared lengths.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Manuel Candales
  {
    id: 'P900365',
    source: 'Mathlib · Geometry.Euclidean.Triangle:429',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '大角所对的边更长', en: 'Ordering sides by their opposite angles' },
    description: {
      zh: '设 V : Type，P : Type，[NormedAddCommGroup V]，[InnerProductSpace ℝ V]，[MetricSpace P]，[NormedAddTorsor V P]，a b c : P。已知 ¬Collinear ℝ {a, b, c}，EuclideanGeometry.angle a c b < EuclideanGeometry.angle a b c。证明 dist a b < dist a c。',
      en: 'Given V : Type and P : Type and [NormedAddCommGroup V] and [InnerProductSpace ℝ V] and [MetricSpace P] and [NormedAddTorsor V P] and a b c : P, assume ¬Collinear ℝ {a, b, c} and EuclideanGeometry.angle a c b < EuclideanGeometry.angle a b c. Prove that dist a b < dist a c.',
    },
    statement:
      '∀ {V : Type} {P : Type} [NormedAddCommGroup V] [InnerProductSpace ℝ V] [MetricSpace P] [NormedAddTorsor V P] {a b c : P}, ¬Collinear ℝ {a, b, c} → EuclideanGeometry.angle a c b < EuclideanGeometry.angle a b c → dist a b < dist a c',
    hint: {
      zh: '利用三角形内角和限制两个角的范围，再比较所对边。',
      en: 'Use the angle sum to constrain the two angles before comparing their opposite sides.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900366',
    source: 'Mathlib · GroupTheory.Perm.Closure:48',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '长循环与一个相邻换位生成对称群', en: 'Generating a symmetric group by a cycle and a swap' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，σ : Equiv.Perm α。已知 σ.IsCycle，σ.supportFinset = Finset.univ。证明 ∀ (x : α), Subgroup.closure {σ, Equiv.swap x (σ x)} = ⊤。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and σ : Equiv.Perm α, assume σ.IsCycle and σ.supportFinset = Finset.univ. Prove ∀ (x : α), Subgroup.closure {σ, Equiv.swap x (σ x)} = ⊤.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] {σ : Equiv.Perm α}, σ.IsCycle → σ.supportFinset = Finset.univ → ∀ (x : α), Subgroup.closure {σ, Equiv.swap x (σ x)} = ⊤',
    hint: {
      zh: '用长循环的不同次幂共轭给定换位，生成一串相邻换位。',
      en: 'Conjugate the swap by successive powers of the cycle to obtain adjacent swaps.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900367',
    source: 'Mathlib · GroupTheory.Perm.Closure:114',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '素数阶长循环与任意换位的生成性', en: 'A full prime cycle and an arbitrary swap' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，σ τ : Equiv.Perm α。已知 Nat.Prime (Fintype.card α)，σ.IsCycle，σ.supportFinset = Finset.univ，τ.IsSwap。证明 Subgroup.closure {σ, τ} = ⊤。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and σ τ : Equiv.Perm α, assume Nat.Prime (Fintype.card α) and σ.IsCycle and σ.supportFinset = Finset.univ and τ.IsSwap. Prove that Subgroup.closure {σ, τ} = ⊤.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] {σ τ : Equiv.Perm α}, Nat.Prime (Fintype.card α) → σ.IsCycle → σ.supportFinset = Finset.univ → τ.IsSwap → Subgroup.closure {σ, τ} = ⊤',
    hint: {
      zh: '利用素数性找到循环的一个幂，使被交换的两点相邻。',
      en: 'Use primality to choose a power of the cycle making the swapped points consecutive.',
    },
  },
  // Copyright (c) 2024 Thomas Browning, Junyan Xu. All rights reserved. Authors: Thomas Browning, Junyan Xu
  {
    id: 'P900368',
    source: 'Mathlib · GroupTheory.Perm.ClosureSwap:103',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '由指定换位生成的子群判据', en: 'Membership in a subgroup generated by swaps' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，S : Set (Equiv.Perm α)。已知 ∀ f ∈ S, f.IsSwap。证明 ∀ {f : Equiv.Perm α}, f ∈ Subgroup.closure S ↔ (MulAction.fixedBy α f)ᶜ.Finite ∧ ∀ (x : α), f x ∈ MulAction.orbit (↥(Subgroup.closure S)) x。',
      en: 'Given α : Type and [DecidableEq α] and S : Set (Equiv.Perm α), assume ∀ f ∈ S, f.IsSwap. Prove ∀ {f : Equiv.Perm α}, f ∈ Subgroup.closure S ↔ (MulAction.fixedBy α f)ᶜ.Finite ∧ ∀ (x : α), f x ∈ MulAction.orbit (↥(Subgroup.closure S)) x.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] {S : Set (Equiv.Perm α)}, (∀ f ∈ S, f.IsSwap) → ∀ {f : Equiv.Perm α}, f ∈ Subgroup.closure S ↔ (MulAction.fixedBy α f)ᶜ.Finite ∧ ∀ (x : α), f x ∈ MulAction.orbit (↥(Subgroup.closure S)) x',
    hint: {
      zh: '把允许的换位作为边，先证明同一轨道内任意两点都能交换。',
      en: 'Use the swaps as edges and generate every transposition within an orbit.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900369',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Basic:536',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '循环置换的幂与支集', en: 'Supports of powers of a cycle' },
    description: {
      zh: '设 α : Type，f : Equiv.Perm α，[DecidableEq α]，[Fintype α]。已知 f.IsCycle。证明 ∀ {n : ℕ}, (f^n).supportFinset = f.supportFinset ↔ ¬orderOf f ∣ n。',
      en: 'Given α : Type and f : Equiv.Perm α and [DecidableEq α] and [Fintype α], assume f.IsCycle. Prove ∀ {n : ℕ}, (f^n).supportFinset = f.supportFinset ↔ ¬orderOf f ∣ n.',
    },
    prelude: 'open scoped Classical',
    statement:
      '∀ {α : Type} {f : Equiv.Perm α} [DecidableEq α] [Fintype α], f.IsCycle → ∀ {n : ℕ}, (f ^ n).supportFinset = f.supportFinset ↔ ¬orderOf f ∣ n',
    hint: {
      zh: '将幂指数对循环长度取余，比较一个支集元素的轨道。',
      en: 'Reduce the exponent modulo the cycle length and inspect an orbit in the support.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900370',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Basic:589',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '单个点判定循环幂为恒等置换', en: 'Testing a cycle power on one moved point' },
    description: {
      zh: '设 β : Type，[Finite β]，f : Equiv.Perm β。已知 f.IsCycle。证明 ∀ {n : ℕ}, f^n = 1 ↔ ∃ x, f x ≠ x ∧ (f^n) x = x。',
      en: 'Given β : Type and [Finite β] and f : Equiv.Perm β, assume f.IsCycle. Prove ∀ {n : ℕ}, f^n = 1 ↔ ∃ x, f x ≠ x ∧ (f^n) x = x.',
    },
    statement:
      '∀ {β : Type} [Finite β] {f : Equiv.Perm β}, f.IsCycle → ∀ {n : ℕ}, f ^ n = 1 ↔ ∃ x, f x ≠ x ∧ (f ^ n) x = x',
    hint: {
      zh: '从固定的支集元素出发，用循环的传递性覆盖整个支集。',
      en: 'Propagate the fixed-point equality along the orbit of a moved point.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900371',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Basic:1069',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '与给定循环交换的置换', en: 'Permutations commuting with a fixed cycle' },
    description: {
      zh: "设 α : Type，[Fintype α]，[DecidableEq α]，g c : Equiv.Perm α。已知 c.IsCycle。证明 Commute g c ↔ ∃ (hc' : ∀ (x : α), g x ∈ c.supportFinset ↔ x ∈ c.supportFinset), Equiv.Perm.ofSubtype (g.subtypePerm hc') ∈ Subgroup.zpowers c。",
      en: "Given α : Type and [Fintype α] and [DecidableEq α] and g c : Equiv.Perm α, assume c.IsCycle. Prove that Commute g c ↔ ∃ (hc' : ∀ (x : α), g x ∈ c.supportFinset ↔ x ∈ c.supportFinset), Equiv.Perm.ofSubtype (g.subtypePerm hc') ∈ Subgroup.zpowers c.",
    },
    prelude: 'open scoped Classical',
    statement:
      "∀ {α : Type} [Fintype α] [DecidableEq α] {g c : Equiv.Perm α}, c.IsCycle → (Commute g c ↔ ∃ (hc' : ∀ (x : α), g x ∈ c.supportFinset ↔ x ∈ c.supportFinset), Equiv.Perm.ofSubtype (g.subtypePerm hc') ∈ Subgroup.zpowers c)",
    hint: {
      zh: '先证明支集保持不变，再证明一个点的像决定整个轨道的像。',
      en: 'Show that the support is invariant and propagate one point’s image along its orbit.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900372',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Factors:719',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '不交置换乘积的循环因子', en: 'Cycle factors of a disjoint product' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，f g : Equiv.Perm α。已知 f.Disjoint g。证明 (f·g).cycleFactorsFinset = f.cycleFactorsFinset ∪ g.cycleFactorsFinset。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and f g : Equiv.Perm α, assume f.Disjoint g. Prove that (f·g).cycleFactorsFinset = f.cycleFactorsFinset ∪ g.cycleFactorsFinset.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] {f g : Equiv.Perm α}, f.Disjoint g → (f * g).cycleFactorsFinset = f.cycleFactorsFinset ∪ g.cycleFactorsFinset',
    hint: {
      zh: '分别在两个支集上比较乘积的轨道与原轨道。',
      en: 'Compare orbits of the product on each of the two disjoint supports.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes, Yaël Dillies
  {
    id: 'P900373',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Factors:789',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '共轭如何改变循环分解', en: 'Cycle factors under conjugation' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，g k c : Equiv.Perm α。证明 k·c·k⁻¹ ∈ (k·g·k⁻¹).cycleFactorsFinset ↔ c ∈ g.cycleFactorsFinset。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and g k c : Equiv.Perm α, prove that k·c·k⁻¹ ∈ (k·g·k⁻¹).cycleFactorsFinset ↔ c ∈ g.cycleFactorsFinset.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] (g k c : Equiv.Perm α), k * c * k⁻¹ ∈ (k * g * k⁻¹).cycleFactorsFinset ↔ c ∈ g.cycleFactorsFinset',
    hint: {
      zh: '对每条轨道的所有元素作同一个重新标号。',
      en: 'Relabel every point of each orbit by the conjugating permutation.',
    },
  },
  // Copyright (c) 2020 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900374',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Type:270',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '由循环型构造共轭置换', en: 'Conjugating permutations with equal cycle types' },
    description: {
      zh: '设 α : Type，[Fintype α]，[DecidableEq α]，σ τ : Equiv.Perm α。已知 σ.cycleType = τ.cycleType。证明 IsConj σ τ。',
      en: 'Given α : Type and [Fintype α] and [DecidableEq α] and σ τ : Equiv.Perm α, assume σ.cycleType = τ.cycleType. Prove that IsConj σ τ.',
    },
    statement: '∀ {α : Type} [Fintype α] [DecidableEq α] {σ τ : Equiv.Perm α}, σ.cycleType = τ.cycleType → IsConj σ τ',
    hint: {
      zh: '按长度匹配循环，在每对循环上依次建立双射。',
      en: 'Match cycles by length and construct a bijection position by position on each pair.',
    },
  },
  // Copyright (c) 2020 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900375',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Type:383',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '素数幂周期映射的不动点计数', en: 'Counting fixed points of a prime-power action' },
    description: {
      zh: '设 α : Type，[Fintype α]，[DecidableEq α]，f : α → α，p, n ∈ ℕ，[hp : Fact (Nat.Prime p)]。已知 f^[p^n] = id。证明 Fintype.card α ≡ Fintype.card ↑(Function.fixedPoints f) [MOD p]。',
      en: 'Given α : Type and [Fintype α] and [DecidableEq α] and f : α → α and p, n ∈ ℕ and [hp : Fact (Nat.Prime p)], assume f^[p^n] = id. Prove that Fintype.card α ≡ Fintype.card ↑(Function.fixedPoints f) [MOD p].',
    },
    statement:
      '∀ {α : Type} [Fintype α] [DecidableEq α] {f : α → α} {p n : ℕ} [hp : Fact (Nat.Prime p)], f^[p ^ n] = id → Fintype.card α ≡ Fintype.card ↑(Function.fixedPoints f) [MOD p]',
    hint: {
      zh: '按轨道长度分类，非单点轨道的大小都被 p 整除。',
      en: 'Group by orbit length. Every nonsingleton orbit contributes a multiple of p.',
    },
  },
  // Copyright (c) 2020 Thomas Browning. All rights reserved. Authors: Thomas Browning
  {
    id: 'P900376',
    source: 'Mathlib · GroupTheory.Perm.Cycle.Type:790',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '两个换位的乘积由三循环生成', en: 'Writing a product of swaps with three-cycles' },
    description: {
      zh: '设 α : Type，[Fintype α]，[DecidableEq α]，σ τ : Equiv.Perm α。已知 σ.IsSwap，τ.IsSwap。证明 σ·τ ∈ Subgroup.closure {σ | σ.IsThreeCycle}。',
      en: 'Given α : Type and [Fintype α] and [DecidableEq α] and σ τ : Equiv.Perm α, assume σ.IsSwap and τ.IsSwap. Prove that σ·τ ∈ Subgroup.closure {σ | σ.IsThreeCycle}.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} [Fintype α] [DecidableEq α] {σ τ : Equiv.Perm α}, σ.IsSwap → τ.IsSwap → σ * τ ∈ Subgroup.closure {σ | σ.IsThreeCycle}',
    hint: {
      zh: '按两个换位的支集交于零、一或两个点分类。',
      en: 'Split according to whether the supports share zero, one or two points.',
    },
  },
  // Copyright (c) 2021 Eric Wieser. All rights reserved. Authors: Eric Wieser, Yi Yuan
  {
    id: 'P900377',
    source: 'Mathlib · GroupTheory.Perm.Fin:516',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '逆序对乘积与置换符号', en: 'Recovering permutation sign from inversions' },
    description: {
      zh: '设 n ∈ ℕ，σ : Equiv.Perm (Fin n)。证明 Equiv.Perm.sign σ = ∏ j, ∏ i < j, if σ i < σ j then 1 else -1。',
      en: 'Given n ∈ ℕ and σ : Equiv.Perm (Fin n), prove that Equiv.Perm.sign σ = ∏ j, ∏ i < j, if σ i < σ j then 1 else -1.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement: '∀ {n : ℕ} (σ : Equiv.Perm (Fin n)), Equiv.Perm.sign σ = ∏ j, ∏ i < j, if σ i < σ j then 1 else -1',
    hint: {
      zh: '跟踪交换两个相邻位置后逆序对个数的奇偶性变化。',
      en: 'Track the parity of the inversion count under an adjacent swap.',
    },
  },
  // Copyright (c) 2021 Eric Wieser. All rights reserved. Authors: Eric Wieser, Yi Yuan
  {
    id: 'P900378',
    source: 'Mathlib · GroupTheory.Perm.Fin:532',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '反对称因子乘积的置换符号', en: 'Permutation signs in antisymmetric products' },
    description: {
      zh: '设 n ∈ ℕ，R : Type，[CommRing R]，σ : Equiv.Perm (Fin n)，f : Fin n → Fin n → R。已知 ∀ (i j : Fin n), f i j = -f j i。证明 ∏ j, ∏ i < j, f (σ i) (σ j) = ↑↑(Equiv.Perm.sign σ)·∏ j, ∏ i < j, f i j。',
      en: 'Given n ∈ ℕ and R : Type and [CommRing R] and σ : Equiv.Perm (Fin n) and f : Fin n → Fin n → R, assume ∀ (i j : Fin n), f i j = -f j i. Prove that ∏ j, ∏ i < j, f (σ i) (σ j) = ↑↑(Equiv.Perm.sign σ)·∏ j, ∏ i < j, f i j.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {n : ℕ} {R : Type} [CommRing R] (σ : Equiv.Perm (Fin n)) {f : Fin n → Fin n → R}, (∀ (i j : Fin n), f i j = -f j i) → ∏ j, ∏ i < j, f (σ i) (σ j) = ↑↑(Equiv.Perm.sign σ) * ∏ j, ∏ i < j, f i j',
    hint: {
      zh: '把置换分解为换位，追踪交换两个指标时的符号。',
      en: 'Decompose the permutation into swaps and track sign changes under one swap.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes
  {
    id: 'P900379',
    source: 'Mathlib · GroupTheory.Perm.Sign:436',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '置换符号同态的唯一性', en: 'Uniqueness of the sign homomorphism' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，s : Equiv.Perm α →* ℤˣ。已知 Function.Surjective ⇑s。证明 s = Equiv.Perm.sign。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and s : Equiv.Perm α →* ℤˣ, assume Function.Surjective ⇑s. Prove that s = Equiv.Perm.sign.',
    },
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] {s : Equiv.Perm α →* ℤˣ}, Function.Surjective ⇑s → s = Equiv.Perm.sign',
    hint: {
      zh: '利用所有换位互相共轭，再用它们生成整个对称群。',
      en: 'Use conjugacy of swaps and the fact that they generate the symmetric group.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes
  {
    id: 'P900380',
    source: 'Mathlib · GroupTheory.Perm.Sign:570',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '不交并上置换的符号', en: 'Signs of permutations on a disjoint union' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，β : Type，[Fintype α]，[DecidableEq β]，[Fintype β]，σa : Equiv.Perm α，σb : Equiv.Perm β。证明 Equiv.Perm.sign (σa.sumCongr σb) = Equiv.Perm.sign σa·Equiv.Perm.sign σb。',
      en: 'Given α : Type and [DecidableEq α] and β : Type and [Fintype α] and [DecidableEq β] and [Fintype β] and σa : Equiv.Perm α and σb : Equiv.Perm β, prove that Equiv.Perm.sign (σa.sumCongr σb) = Equiv.Perm.sign σa·Equiv.Perm.sign σb.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {α : Type} [DecidableEq α] {β : Type} [Fintype α] [DecidableEq β] [Fintype β] (σa : Equiv.Perm α) (σb : Equiv.Perm β), Equiv.Perm.sign (σa.sumCongr σb) = Equiv.Perm.sign σa * Equiv.Perm.sign σb',
    hint: {
      zh: '把两个置换分别延拓为在另一部分上恒等的置换。',
      en: 'Extend each permutation by the identity on the other summand.',
    },
  },
  // Copyright (c) 2018 Chris Hughes. All rights reserved. Authors: Chris Hughes, Aaron Anderson, Yakov Pechersky
  {
    id: 'P900381',
    source: 'Mathlib · GroupTheory.Perm.Support.Finset.Basic:318',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.permutations,
    title: { zh: '乘一个换位精确删除支集元素', en: 'Removing a support point by a transposition' },
    description: {
      zh: '设 α : Type，[DecidableEq α]，[Fintype α]，f : Equiv.Perm α，x : α。已知 f (f x) ≠ x。证明 (Equiv.swap x (f x)·f).supportFinset = f.supportFinset \\ {x}。',
      en: 'Given α : Type and [DecidableEq α] and [Fintype α] and f : Equiv.Perm α and x : α, assume f (f x) ≠ x. Prove that (Equiv.swap x (f x)·f).supportFinset = f.supportFinset \\ {x}.',
    },
    prelude: 'open scoped Pointwise Classical',
    statement:
      '∀ {α : Type} [DecidableEq α] [Fintype α] (f : Equiv.Perm α) (x : α), f (f x) ≠ x → (Equiv.swap x (f x) * f).supportFinset = f.supportFinset \\ {x}',
    hint: {
      zh: '分别检查给定点、它的像和其他支集点。',
      en: 'Inspect the chosen point, its image and all other moved points separately.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen
  {
    id: 'P900382',
    source: 'Mathlib · LinearAlgebra.Determinant:638',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '用行列式的可逆性判定基', en: 'Testing a basis with a unit determinant' },
    description: {
      zh: '设 R : Type，[CommRing R]，M : Type，[AddCommGroup M]，[_root_.Module R M]，ι : Type，[DecidableEq ι]，[Fintype ι]，e : Module.Basis ι R M，v : ι → M。证明 LinearIndependent R v ∧ Submodule.span R (Set.range v) = ⊤ ↔ IsUnit (e.det v)。',
      en: 'Given R : Type and [CommRing R] and M : Type and [AddCommGroup M] and [_root_.Module R M] and ι : Type and [DecidableEq ι] and [Fintype ι] and e : Module.Basis ι R M and v : ι → M, prove that LinearIndependent R v ∧ Submodule.span R (Set.range v) = ⊤ ↔ IsUnit (e.det v).',
    },
    statement:
      '∀ {R : Type} [CommRing R] {M : Type} [AddCommGroup M] [_root_.Module R M] {ι : Type} [DecidableEq ι] [Fintype ι] (e : Module.Basis ι R M) {v : ι → M}, LinearIndependent R v ∧ Submodule.span R (Set.range v) = ⊤ ↔ IsUnit (e.det v)',
    hint: {
      zh: '取相对于已知基的坐标矩阵，把生成与无关性转化为可逆性。',
      en: 'Use coordinates in the given basis to reduce spanning and independence to invertibility.',
    },
  },
  // Copyright (c) 2020 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp
  {
    id: 'P900383',
    source: 'Mathlib · LinearAlgebra.Eigenspace.Basic:650',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '不同广义特征空间的交', en: 'Intersections of generalized eigenspaces' },
    description: {
      zh: '设 R : Type，M : Type，[CommRing R]，[AddCommGroup M]，[_root_.Module R M]，[IsDomain R]，[Module.IsTorsionFree R M]，f : Module.End R M，μ₁ μ₂ : R。已知 μ₁ ≠ μ₂。证明 ∀ (k l : ℕ∞), Disjoint ((f.genEigenspace μ₁) k) ((f.genEigenspace μ₂) l)。',
      en: 'Given R : Type and M : Type and [CommRing R] and [AddCommGroup M] and [_root_.Module R M] and [IsDomain R] and [Module.IsTorsionFree R M] and f : Module.End R M and μ₁ μ₂ : R, assume μ₁ ≠ μ₂. Prove ∀ (k l : ℕ∞), Disjoint ((f.genEigenspace μ₁) k) ((f.genEigenspace μ₂) l).',
    },
    prelude: 'open Set MeasureTheory',
    statement:
      '∀ {R : Type} {M : Type} [CommRing R] [AddCommGroup M] [_root_.Module R M] [IsDomain R] [Module.IsTorsionFree R M] (f : Module.End R M) {μ₁ μ₂ : R}, μ₁ ≠ μ₂ → ∀ (k l : ℕ∞), Disjoint ((f.genEigenspace μ₁) k) ((f.genEigenspace μ₂) l)',
    hint: {
      zh: '在一个广义特征空间上考察另一个平移算子的单射性。',
      en: 'Study injectivity of the other shifted operator on one generalized eigenspace.',
    },
  },
  // Copyright (c) 2020 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp
  {
    id: 'P900384',
    source: 'Mathlib · LinearAlgebra.Eigenspace.Basic:692',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '广义特征空间族的线性无关性', en: 'Independence of generalized eigenspaces' },
    description: {
      zh: '设 R : Type，M : Type，[CommRing R]，[AddCommGroup M]，[_root_.Module R M]，[IsDomain R]，[Module.IsTorsionFree R M]，f : Module.End R M，k : ℕ∞。证明 iSupIndep fun x ↦ (f.genEigenspace x) k。',
      en: 'Given R : Type and M : Type and [CommRing R] and [AddCommGroup M] and [_root_.Module R M] and [IsDomain R] and [Module.IsTorsionFree R M] and f : Module.End R M and k : ℕ∞, prove that iSupIndep fun x ↦ (f.genEigenspace x) k.',
    },
    statement:
      '∀ {R : Type} {M : Type} [CommRing R] [AddCommGroup M] [_root_.Module R M] [IsDomain R] [Module.IsTorsionFree R M] (f : Module.End R M) (k : ℕ∞), iSupIndep fun x ↦ (f.genEigenspace x) k',
    hint: {
      zh: '对有限线性关系应用移位算子的幂，消去一个分量。',
      en: 'Apply a power of a shifted operator to eliminate one term of a finite relation.',
    },
  },
  // Copyright (c) 2024 Jon Bannon. All rights reserved. Authors: Jon Bannon, Jireh Loreaux
  {
    id: 'P900385',
    source: 'Mathlib · LinearAlgebra.Eigenspace.Matrix:58',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '对角算子的特征值判据', en: 'Eigenvalues of diagonal operators' },
    description: {
      zh: '设 R : Type，n : Type，M : Type，[DecidableEq n]，[Fintype n]，[CommRing R]，[IsDomain R]，[AddCommGroup M]，[_root_.Module R M]，[Module.IsTorsionFree R M]，d : n → R，μ : R，b : Module.Basis n R M。证明 Module.End.HasEigenvalue ((Matrix.toLin b b) (Matrix.diagonal d)) μ ↔ ∃ i, d i = μ。',
      en: 'Given R : Type and n : Type and M : Type and [DecidableEq n] and [Fintype n] and [CommRing R] and [IsDomain R] and [AddCommGroup M] and [_root_.Module R M] and [Module.IsTorsionFree R M] and d : n → R and μ : R and b : Module.Basis n R M, prove that Module.End.HasEigenvalue ((Matrix.toLin b b) (Matrix.diagonal d)) μ ↔ ∃ i, d i = μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {R : Type} {n : Type} {M : Type} [DecidableEq n] [Fintype n] [CommRing R] [IsDomain R] [AddCommGroup M] [_root_.Module R M] [Module.IsTorsionFree R M] (d : n → R) {μ : R} (b : Module.Basis n R M), Module.End.HasEigenvalue ((Matrix.toLin b b) (Matrix.diagonal d)) μ ↔ ∃ i, d i = μ',
    hint: {
      zh: '在特征向量的一个非零坐标上读取方程，反向选择基向量。',
      en: 'Read the equation in a nonzero coordinate and use a basis vector for the converse.',
    },
  },
  // Copyright (c) 2019 Anne Baanen. All rights reserved. Authors: Anne Baanen
  {
    id: 'P900386',
    source: 'Mathlib · LinearAlgebra.Matrix.Adjugate:337',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '伴随矩阵的行列式', en: 'Determinant of the adjugate' },
    description: {
      zh: '设 n : Type，α : Type，[DecidableEq n]，[Fintype n]，[CommRing α]，A : Matrix n n α。证明 A.adjugate.det = A.det^(Fintype.card n − 1)。',
      en: 'Given n : Type and α : Type and [DecidableEq n] and [Fintype n] and [CommRing α] and A : Matrix n n α, prove that A.adjugate.det = A.det^(Fintype.card n − 1).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {n : Type} {α : Type} [DecidableEq n] [Fintype n] [CommRing α] (A : Matrix n n α), A.adjugate.det = A.det ^ (Fintype.card n - 1)',
    hint: {
      zh: '先在通用矩阵上使用伴随恒等式，避免直接约去可能为零的行列式。',
      en: 'Work with the generic matrix so the adjugate identity allows cancellation before specialization.',
    },
  },
  // Copyright (c) 2019 Anne Baanen. All rights reserved. Authors: Anne Baanen
  {
    id: 'P900387',
    source: 'Mathlib · LinearAlgebra.Matrix.Adjugate:403',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '沿指定行作代数余子式展开', en: 'Cofactor expansion along a prescribed row' },
    description: {
      zh: '设 n : Type，α : Type，[DecidableEq n]，[Fintype n]，[CommRing α]，A : Matrix n n α，i : n。证明 A.det = ∑ j, A i j·A.adjugate j i。',
      en: 'Given n : Type and α : Type and [DecidableEq n] and [Fintype n] and [CommRing α] and A : Matrix n n α and i : n, prove that A.det = ∑ j, A i j·A.adjugate j i.',
    },
    prelude: `open Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {n : Type} {α : Type} [DecidableEq n] [Fintype n] [CommRing α] (A : Matrix n n α) (i : n), A.det = ∑ j, A i j * A.adjugate j i',
    hint: {
      zh: '从原矩阵乘伴随矩阵的一个对角元读出展开式。',
      en: 'Read the corresponding diagonal entry of the product with the adjugate.',
    },
  },
  // Copyright (c) 2019 Anne Baanen. All rights reserved. Authors: Anne Baanen
  {
    id: 'P900388',
    source: 'Mathlib · LinearAlgebra.Matrix.Adjugate:451',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '矩阵乘积的伴随矩阵', en: 'The adjugate of a matrix product' },
    description: {
      zh: '设 n : Type，α : Type，[DecidableEq n]，[Fintype n]，[CommRing α]，A B : Matrix n n α。证明 (A·B).adjugate = B.adjugate·A.adjugate。',
      en: 'Given n : Type and α : Type and [DecidableEq n] and [Fintype n] and [CommRing α] and A B : Matrix n n α, prove that (A·B).adjugate = B.adjugate·A.adjugate.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {n : Type} {α : Type} [DecidableEq n] [Fintype n] [CommRing α] (A B : Matrix n n α), (A * B).adjugate = B.adjugate * A.adjugate',
    hint: {
      zh: '先在通用可逆情形证明乘法顺序反转，再作系数代入。',
      en: 'Prove the reversed order for generic invertible matrices and then specialize the coefficients.',
    },
  },
  // Copyright (c) 2019 Anne Baanen. All rights reserved. Authors: Anne Baanen
  {
    id: 'P900389',
    source: 'Mathlib · LinearAlgebra.Matrix.Adjugate:488',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '二重伴随矩阵公式', en: 'The double adjugate formula' },
    description: {
      zh: '设 n : Type，α : Type，[DecidableEq n]，[Fintype n]，[CommRing α]，A : Matrix n n α。已知 Fintype.card n ≠ 1。证明 A.adjugate.adjugate = A.det^(Fintype.card n − 2) • A。',
      en: 'Given n : Type and α : Type and [DecidableEq n] and [Fintype n] and [CommRing α] and A : Matrix n n α, assume Fintype.card n ≠ 1. Prove that A.adjugate.adjugate = A.det^(Fintype.card n − 2) • A.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {n : Type} {α : Type} [DecidableEq n] [Fintype n] [CommRing α] (A : Matrix n n α), Fintype.card n ≠ 1 → A.adjugate.adjugate = A.det ^ (Fintype.card n - 2) • A',
    hint: {
      zh: '把伴随恒等式再应用到伴随矩阵，注意低维边界。',
      en: 'Apply the adjugate identity to the adjugate itself and check small dimensions.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen, Wen Yang
  {
    id: 'P900390',
    source: 'Mathlib · LinearAlgebra.Matrix.Block:463',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '不可分解矩阵的分块判据', en: 'A block criterion for indecomposable matrices' },
    description: {
      zh: '设 α : Type，m : Type，R : Type，[LinearOrder α]，[Nontrivial α]，[Finite m]，[Zero R]，M : Matrix m m R。证明 M.IsIndecomposable ↔ ∀ (b : m → α), M.BlockTriangular b → ∃ a, b = Function.const m a。',
      en: 'Given α : Type and m : Type and R : Type and [LinearOrder α] and [Nontrivial α] and [Finite m] and [Zero R] and M : Matrix m m R, prove that M.IsIndecomposable ↔ ∀ (b : m → α), M.BlockTriangular b → ∃ a, b = Function.const m a.',
    },
    statement:
      '∀ {α : Type} {m : Type} {R : Type} [LinearOrder α] [Nontrivial α] [Finite m] [Zero R] (M : Matrix m m R), M.IsIndecomposable ↔ ∀ (b : m → α), M.BlockTriangular b → ∃ a, b = Function.const m a',
    hint: {
      zh: '从非平凡的分块次序取一个初段，观察跨越分界的零块。',
      en: 'Take an initial segment of a nonconstant block order and inspect the zero block across its cut.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen, Wen Yang
  {
    id: 'P900391',
    source: 'Mathlib · LinearAlgebra.Matrix.Block:508',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '用非零项的可达性刻画矩阵不可分解性', en: 'Matrix indecomposability and directed reachability' },
    description: {
      zh: '设 m : Type，R : Type，[Finite m]，[Zero R]，M : Matrix m m R。证明 M.IsIndecomposable ↔ ∀ (i j : m), Relation.ReflTransGen (fun i j ↦ M i j ≠ 0) i j。',
      en: 'Given m : Type and R : Type and [Finite m] and [Zero R] and M : Matrix m m R, prove that M.IsIndecomposable ↔ ∀ (i j : m), Relation.ReflTransGen (fun i j ↦ M i j ≠ 0) i j.',
    },
    statement:
      '∀ {m : Type} {R : Type} [Finite m] [Zero R] (M : Matrix m m R), M.IsIndecomposable ↔ ∀ (i j : m), Relation.ReflTransGen (fun i j ↦ M i j ≠ 0) i j',
    hint: {
      zh: '若存在不可达的下标，取从固定点出发可达的全部下标作为一块。',
      en: 'If reachability fails, use the indices reachable from a fixed vertex as one block.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen, Wen Yang
  {
    id: 'P900392',
    source: 'Mathlib · LinearAlgebra.Matrix.Block:585',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '分块三角矩阵的行列式', en: 'Determinant of a block triangular matrix' },
    description: {
      zh: '设 α : Type，m : Type，R : Type，M : Matrix m m R，b : m → α，[CommRing R]，[DecidableEq m]，[Fintype m]，[DecidableEq α]，[LinearOrder α]。已知 M.BlockTriangular b。证明 M.det = ∏ a ∈ Finset.image b Finset.univ, (M.toSquareBlock b a).det。',
      en: 'Given α : Type and m : Type and R : Type and M : Matrix m m R and b : m → α and [CommRing R] and [DecidableEq m] and [Fintype m] and [DecidableEq α] and [LinearOrder α], assume M.BlockTriangular b. Prove that M.det = ∏ a ∈ Finset.image b Finset.univ, (M.toSquareBlock b a).det.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {α : Type} {m : Type} {R : Type} {M : Matrix m m R} {b : m → α} [CommRing R] [DecidableEq m] [Fintype m] [DecidableEq α] [LinearOrder α], M.BlockTriangular b → M.det = ∏ a ∈ Finset.image b Finset.univ, (M.toSquareBlock b a).det',
    hint: {
      zh: '在置换展开里，判断哪些置换会选到零块。',
      en: 'Identify permutations meeting a zero block in the determinant expansion.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen, Wen Yang
  {
    id: 'P900393',
    source: 'Mathlib · LinearAlgebra.Matrix.Block:727',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '分块三角矩阵的逆的形状', en: 'Inverting a block triangular matrix' },
    description: {
      zh: '设 α : Type，m : Type，R : Type，M : Matrix m m R，b : m → α，[CommRing R]，[DecidableEq m]，[Fintype m]，[LinearOrder α]，[Invertible M]。已知 M.BlockTriangular b。证明 M⁻¹.BlockTriangular b。',
      en: 'Given α : Type and m : Type and R : Type and M : Matrix m m R and b : m → α and [CommRing R] and [DecidableEq m] and [Fintype m] and [LinearOrder α] and [Invertible M], assume M.BlockTriangular b. Prove that M⁻¹.BlockTriangular b.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {α : Type} {m : Type} {R : Type} {M : Matrix m m R} {b : m → α} [CommRing R] [DecidableEq m] [Fintype m] [LinearOrder α] [Invertible M], M.BlockTriangular b → M⁻¹.BlockTriangular b',
    hint: {
      zh: '用分块乘法研究逆矩阵中对角线一侧的块。',
      en: 'Use block multiplication to isolate blocks on one side of the diagonal in the inverse.',
    },
  },
  // Copyright (c) 2021 Oliver Nash. All rights reserved. Authors: Oliver Nash, Jonathan Reich
  {
    id: 'P900394',
    source: 'Mathlib · LinearAlgebra.Matrix.Cartan.Basic:536',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: 'E 型嘉当矩阵半正定性的维数阈值', en: 'A semidefiniteness threshold for E-type Cartan matrices' },
    description: {
      zh: '设 n 为自然数。证明 (CartanMatrix.E n).PosSemidef ↔ n ≤ 9。',
      en: 'Let n be a natural number. Prove that (CartanMatrix.E n).PosSemidef ↔ n ≤ 9.',
    },
    statement: '∀ {n : ℕ}, (CartanMatrix.E n).PosSemidef ↔ n ≤ 9',
    hint: {
      zh: '沿图的链端逐步消元，检查剩余主子式的符号。',
      en: 'Eliminate along the arms of the diagram and track signs of the remaining principal minors.',
    },
  },
  // Copyright (c) 2021 Oliver Nash. All rights reserved. Authors: Oliver Nash, Jonathan Reich
  {
    id: 'P900395',
    source: 'Mathlib · LinearAlgebra.Matrix.Cartan.Basic:757',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '有限型嘉当矩阵保持正向量的构造', en: 'Finding a positive vector with positive Cartan image' },
    description: {
      zh: '设 ι : Type，M : Matrix ι ι ℤ，[Fintype ι]，[DecidableEq ι]。已知 M.IsFiniteCartan。证明 ∃ u, (∀ (i : ι), 0 < u i) ∧ ∀ (i : ι), 0 < M.mulVec u i。',
      en: 'Given ι : Type and M : Matrix ι ι ℤ and [Fintype ι] and [DecidableEq ι], assume M.IsFiniteCartan. Prove ∃ u, (∀ (i : ι), 0 < u i) ∧ ∀ (i : ι), 0 < M.mulVec u i.',
    },
    statement:
      '∀ {ι : Type} {M : Matrix ι ι ℤ} [Fintype ι] [DecidableEq ι], M.IsFiniteCartan → ∃ u, (∀ (i : ι), 0 < u i) ∧ ∀ (i : ι), 0 < M.mulVec u i',
    hint: {
      zh: '先利用有限型条件得到正定的对称化，再研究解线性系统时各分量的符号。',
      en: 'Use a positive definite symmetrization and track signs in a suitable linear system.',
    },
  },
  // Copyright (c) 2021 Oliver Nash. All rights reserved. Authors: Oliver Nash, Jonathan Reich
  {
    id: 'P900396',
    source: 'Mathlib · LinearAlgebra.Matrix.Cartan.Basic:778',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '有限型嘉当矩阵的正定对称化', en: 'A positive definite symmetrization of a Cartan matrix' },
    description: {
      zh: '设 ι : Type，M : Matrix ι ι ℤ，[Fintype ι]，[DecidableEq ι]。已知 M.IsFiniteCartan。证明 ∃ d, (∀ (i : ι), 0 < d i) ∧ (Matrix.diagonal d·M).PosDef。',
      en: 'Given ι : Type and M : Matrix ι ι ℤ and [Fintype ι] and [DecidableEq ι], assume M.IsFiniteCartan. Prove ∃ d, (∀ (i : ι), 0 < d i) ∧ (Matrix.diagonal d·M).PosDef.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {ι : Type} {M : Matrix ι ι ℤ} [Fintype ι] [DecidableEq ι], M.IsFiniteCartan → ∃ d, (∀ (i : ι), 0 < d i) ∧ (Matrix.diagonal d * M).PosDef',
    hint: {
      zh: '对每条非零边比较两个方向的条目，寻找一致的正对角权重。',
      en: 'Compare entries in opposite directions to find compatible positive diagonal weights.',
    },
  },
  // Copyright (c) 2026 Ambrose Tang. All rights reserved. Authors: Ambrose Tang
  {
    id: 'P900397',
    source: 'Mathlib · LinearAlgebra.Matrix.Cartan.Bonds:85',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '嘉当矩阵交叉项和的严格界', en: 'A strict cross-term bound for a Cartan matrix' },
    description: {
      zh: '设 ι : Type，M : Matrix ι ι ℤ，[Fintype ι]，[DecidableEq ι]。已知 M.IsFiniteCartan。证明 ∀ {d : ι → ℤ}, (Matrix.diagonal d·M).PosDef → ∀ {s t : Finset ι}, Disjoint s t → Function.IsConstOn d ↑s → ∑ i ∈ s, ∑ j ∈ s, M i j ≤ 2 → ∑ i ∈ t, ∑ j ∈ s, M j i·M i j < 4。',
      en: 'Given ι : Type and M : Matrix ι ι ℤ and [Fintype ι] and [DecidableEq ι], assume M.IsFiniteCartan. Prove ∀ {d : ι → ℤ}, (Matrix.diagonal d·M).PosDef → ∀ {s t : Finset ι}, Disjoint s t → Function.IsConstOn d ↑s → ∑ i ∈ s, ∑ j ∈ s, M i j ≤ 2 → ∑ i ∈ t, ∑ j ∈ s, M j i·M i j < 4.',
    },
    prelude: `open Set Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {ι : Type} {M : Matrix ι ι ℤ} [Fintype ι] [DecidableEq ι], M.IsFiniteCartan → ∀ {d : ι → ℤ}, (Matrix.diagonal d * M).PosDef → ∀ {s t : Finset ι}, Disjoint s t → Function.IsConstOn d ↑s → ∑ i ∈ s, ∑ j ∈ s, M i j ≤ 2 → ∑ i ∈ t, ∑ j ∈ s, M j i * M i j < 4',
    hint: {
      zh: '利用正定对称化，把指定集合的示性向量代入二次型。',
      en: 'Test a positive definite symmetrization on indicator vectors of the given sets.',
    },
  },
  // Copyright (c) 2020 Kim Morrison. All rights reserved. Authors: Kim Morrison
  {
    id: 'P900398',
    source: 'Mathlib · LinearAlgebra.Matrix.Charpoly.Basic:232',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '凯莱–哈密顿定理', en: 'The Cayley–Hamilton theorem' },
    description: {
      zh: '设 R : Type，[CommRing R]，n : Type，[DecidableEq n]，[Fintype n]，M : Matrix n n R。证明 (aeval M) M.charpoly = 0。',
      en: 'Given R : Type and [CommRing R] and n : Type and [DecidableEq n] and [Fintype n] and M : Matrix n n R, prove that (aeval M) M.charpoly = 0.',
    },
    prelude: 'open MeasureTheory Polynomial',
    statement:
      '∀ {R : Type} [CommRing R] {n : Type} [DecidableEq n] [Fintype n] (M : Matrix n n R), (aeval M) M.charpoly = 0',
    hint: {
      zh: '从多项式矩阵 XI−A 的伴随恒等式出发，比较系数后再代入。',
      en: 'Start with the adjugate identity for XI−A and compare coefficients before evaluating.',
    },
  },
  // Copyright (c) 2020 Kim Morrison. All rights reserved. Authors: Kim Morrison
  {
    id: 'P900399',
    source: 'Mathlib · LinearAlgebra.Matrix.Charpoly.Basic:259',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '矩形矩阵交换乘积的特征多项式', en: 'Characteristic polynomials of reversed rectangular products' },
    description: {
      zh: '设 R : Type，[CommRing R]，m : Type，n : Type，[DecidableEq m]，[DecidableEq n]，[Fintype m]，[Fintype n]，A : Matrix m n R，B : Matrix n m R。证明 X^Fintype.card n·(A·B).charpoly = X^Fintype.card m·(B·A).charpoly。',
      en: 'Given R : Type and [CommRing R] and m : Type and n : Type and [DecidableEq m] and [DecidableEq n] and [Fintype m] and [Fintype n] and A : Matrix m n R and B : Matrix n m R, prove that X^Fintype.card n·(A·B).charpoly = X^Fintype.card m·(B·A).charpoly.',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] {m : Type} {n : Type} [DecidableEq m] [DecidableEq n] [Fintype m] [Fintype n] (A : Matrix m n R) (B : Matrix n m R), X ^ Fintype.card n * (A * B).charpoly = X ^ Fintype.card m * (B * A).charpoly',
    hint: {
      zh: '对同一个分块矩阵按两种顺序消元，追踪多出的零根。',
      en: 'Eliminate blocks in two orders and keep track of the extra zero roots.',
    },
  },
  // Copyright (c) 2020 Aaron Anderson, Jalex Stark. All rights reserved. Authors: Aaron Anderson, Jalex Stark, Slava Naprienko
  {
    id: 'P900400',
    source: 'Mathlib · LinearAlgebra.Matrix.Charpoly.Coeff:94',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '特征多项式的次数', en: 'Degree of the characteristic polynomial' },
    description: {
      zh: '设 R : Type，[CommRing R]，n : Type，[DecidableEq n]，[Fintype n]，[Nontrivial R]，M : Matrix n n R。证明 M.charpoly.degree = ↑(Fintype.card n)。',
      en: 'Given R : Type and [CommRing R] and n : Type and [DecidableEq n] and [Fintype n] and [Nontrivial R] and M : Matrix n n R, prove that M.charpoly.degree = ↑(Fintype.card n).',
    },
    statement:
      '∀ {R : Type} [CommRing R] {n : Type} [DecidableEq n] [Fintype n] [Nontrivial R] (M : Matrix n n R), M.charpoly.degree = ↑(Fintype.card n)',
    hint: {
      zh: '在行列式展开中找出唯一能贡献最高次项的置换。',
      en: 'Identify the only permutation contributing a term of maximal degree.',
    },
  },
  // Copyright (c) 2020 Aaron Anderson, Jalex Stark. All rights reserved. Authors: Aaron Anderson, Jalex Stark, Slava Naprienko
  {
    id: 'P900401',
    source: 'Mathlib · LinearAlgebra.Matrix.Charpoly.Coeff:298',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '特征多项式的倒序表达', en: 'Reversing the characteristic polynomial' },
    description: {
      zh: '设 R : Type，[CommRing R]，n : Type，[DecidableEq n]，[Fintype n]，M : Matrix n n R。证明 M.charpoly.reverse = M.charpolyRev。',
      en: 'Given R : Type and [CommRing R] and n : Type and [DecidableEq n] and [Fintype n] and M : Matrix n n R, prove that M.charpoly.reverse = M.charpolyRev.',
    },
    statement:
      '∀ {R : Type} [CommRing R] {n : Type} [DecidableEq n] [Fintype n] (M : Matrix n n R), M.charpoly.reverse = M.charpolyRev',
    hint: {
      zh: '先引入形式变量的逆，再用维数对应的幂清除分母。',
      en: 'Use the inverse formal variable and clear denominators with the dimension power.',
    },
  },
  // Copyright (c) 2020 Aaron Anderson, Jalex Stark. All rights reserved. Authors: Aaron Anderson, Jalex Stark, Slava Naprienko
  {
    id: 'P900402',
    source: 'Mathlib · LinearAlgebra.Matrix.Charpoly.Coeff:365',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '幂零矩阵对特征多项式的限制', en: 'Nilpotence constraints on a characteristic polynomial' },
    description: {
      zh: '设 R : Type，[CommRing R]，n : Type，[DecidableEq n]，[Fintype n]，M : Matrix n n R。已知 IsNilpotent M。证明 IsNilpotent (M.charpoly − X^Fintype.card n)。',
      en: 'Given R : Type and [CommRing R] and n : Type and [DecidableEq n] and [Fintype n] and M : Matrix n n R, assume IsNilpotent M. Prove that IsNilpotent (M.charpoly − X^Fintype.card n).',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] {n : Type} [DecidableEq n] [Fintype n] {M : Matrix n n R}, IsNilpotent M → IsNilpotent (M.charpoly - X ^ Fintype.card n)',
    hint: {
      zh: '先映到约化环，检查特征多项式与最高次单项式的差。',
      en: 'Pass to the reduced ring and compare the characteristic polynomial with its leading monomial.',
    },
  },
  // Copyright (c) 2018 Kenny Lau. All rights reserved. Authors: Kenny Lau, Chris Hughes, Anne Baanen
  {
    id: 'P900403',
    source: 'Mathlib · LinearAlgebra.Matrix.Determinant.Basic:143',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '行列式的乘法性', en: 'Multiplicativity of the determinant' },
    description: {
      zh: '设 n : Type，[DecidableEq n]，[Fintype n]，R : Type，[CommRing R]，M N : Matrix n n R。证明 (M·N).det = M.det·N.det。',
      en: 'Given n : Type and [DecidableEq n] and [Fintype n] and R : Type and [CommRing R] and M N : Matrix n n R, prove that (M·N).det = M.det·N.det.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {n : Type} [DecidableEq n] [Fintype n] {R : Type} [CommRing R] (M N : Matrix n n R), (M * N).det = M.det * N.det',
    hint: {
      zh: '固定左因子，将右因子的各列视作交替多线性函数的输入。',
      en: 'Fix the left matrix and use the columns of the right one as inputs of an alternating multilinear map.',
    },
  },
  // Copyright (c) 2018 Kenny Lau. All rights reserved. Authors: Kenny Lau, Chris Hughes, Anne Baanen
  {
    id: 'P900404',
    source: 'Mathlib · LinearAlgebra.Matrix.Determinant.Basic:533',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '外积矩阵的行列式消失', en: 'Vanishing determinant of an outer product' },
    description: {
      zh: '设 n : Type，[DecidableEq n]，[Fintype n]，R : Type，[CommRing R]，[Nontrivial n]，u v : n → R。证明 (Matrix.vecMulVec u v).det = 0。',
      en: 'Given n : Type and [DecidableEq n] and [Fintype n] and R : Type and [CommRing R] and [Nontrivial n] and u v : n → R, prove that (Matrix.vecMulVec u v).det = 0.',
    },
    statement:
      '∀ {n : Type} [DecidableEq n] [Fintype n] {R : Type} [CommRing R] [Nontrivial n] (u v : n → R), (Matrix.vecMulVec u v).det = 0',
    hint: {
      zh: '将各列表示成同一列的标量倍数，再利用交替多线性。',
      en: 'Express each column as a multiple of one vector and use alternation.',
    },
  },
  // Copyright (c) 2018 Kenny Lau. All rights reserved. Authors: Kenny Lau, Chris Hughes, Anne Baanen
  {
    id: 'P900405',
    source: 'Mathlib · LinearAlgebra.Matrix.Determinant.Basic:642',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '分块对角矩阵的行列式', en: 'Determinant of a block diagonal matrix' },
    description: {
      zh: '设 n : Type，[DecidableEq n]，[Fintype n]，R : Type，[CommRing R]，o : Type，[Fintype o]，[DecidableEq o]，M : o → Matrix n n R。证明 (Matrix.blockDiagonal M).det = ∏ k, (M k).det。',
      en: 'Given n : Type and [DecidableEq n] and [Fintype n] and R : Type and [CommRing R] and o : Type and [Fintype o] and [DecidableEq o] and M : o → Matrix n n R, prove that (Matrix.blockDiagonal M).det = ∏ k, (M k).det.',
    },
    prelude: `open Finset
open scoped Classical`,
    statement:
      '∀ {n : Type} [DecidableEq n] [Fintype n] {R : Type} [CommRing R] {o : Type} [Fintype o] [DecidableEq o] (M : o → Matrix n n R), (Matrix.blockDiagonal M).det = ∏ k, (M k).det',
    hint: {
      zh: '把保持各个块的置换分解成独立的块内置换。',
      en: 'Decompose block-preserving permutations into independent permutations of the blocks.',
    },
  },
  // Copyright (c) 2018 Kenny Lau. All rights reserved. Authors: Kenny Lau, Chris Hughes, Anne Baanen
  {
    id: 'P900406',
    source: 'Mathlib · LinearAlgebra.Matrix.Determinant.Basic:705',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '含零块的二乘二分块行列式', en: 'A two-by-two block determinant with a zero corner' },
    description: {
      zh: '设 m : Type，n : Type，[DecidableEq n]，[Fintype n]，[DecidableEq m]，[Fintype m]，R : Type，[CommRing R]，A : Matrix m m R，B : Matrix m n R，D : Matrix n n R。证明 (Matrix.fromBlocks A B 0 D).det = A.det·D.det。',
      en: 'Given m : Type and n : Type and [DecidableEq n] and [Fintype n] and [DecidableEq m] and [Fintype m] and R : Type and [CommRing R] and A : Matrix m m R and B : Matrix m n R and D : Matrix n n R, prove that (Matrix.fromBlocks A B 0 D).det = A.det·D.det.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {m : Type} {n : Type} [DecidableEq n] [Fintype n] [DecidableEq m] [Fintype m] {R : Type} [CommRing R] (A : Matrix m m R) (B : Matrix m n R) (D : Matrix n n R), (Matrix.fromBlocks A B 0 D).det = A.det * D.det',
    hint: {
      zh: '分析零块如何限制非零乘积对应的列指标。',
      en: 'Analyze how the zero block restricts the column indices of nonzero products.',
    },
  },
  // Copyright (c) 2021 Chris Birkbeck. All rights reserved. Authors: Chris Birkbeck
  {
    id: 'P900407',
    source: 'Mathlib · LinearAlgebra.Matrix.GeneralLinearGroup.Basic:52',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '一般线性群的中心', en: 'The center of the general linear group' },
    description: {
      zh: '设 R : Type，n : Type，[Fintype n]，[DecidableEq n]，[CommRing R]。证明 Subgroup.center (GL n R) = (Matrix.GeneralLinearGroup.scalar n).range。',
      en: 'Given R : Type and n : Type and [Fintype n] and [DecidableEq n] and [CommRing R], prove that Subgroup.center (GL n R) = (Matrix.GeneralLinearGroup.scalar n).range.',
    },
    statement:
      '∀ {R : Type} {n : Type} [Fintype n] [DecidableEq n] [CommRing R], Subgroup.center (GL n R) = (Matrix.GeneralLinearGroup.scalar n).range',
    hint: {
      zh: '令矩阵与初等变换交换，比较非对角元和各对角元。',
      en: 'Commute the matrix with elementary transformations and compare off-diagonal and diagonal entries.',
    },
  },
  // Copyright (c) 2023 Xavier Roblot. All rights reserved. Authors: Xavier Roblot
  {
    id: 'P900408',
    source: 'Mathlib · LinearAlgebra.Matrix.Gershgorin:30',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '盖尔施戈林圆盘定理', en: 'Gershgorin’s disk theorem' },
    description: {
      zh: '设 K : Type，n : Type，[NormedField K]，[Fintype n]，[DecidableEq n]，A : Matrix n n K，μ : K。已知 Module.End.HasEigenvalue A.mulVecLin μ。证明 ∃ k, μ ∈ Metric.closedBall (A k k) (∑ j ∈ Finset.univ.erase k, ‖A k j‖)。',
      en: 'Given K : Type and n : Type and [NormedField K] and [Fintype n] and [DecidableEq n] and A : Matrix n n K and μ : K, assume Module.End.HasEigenvalue A.mulVecLin μ. Prove ∃ k, μ ∈ Metric.closedBall (A k k) (∑ j ∈ Finset.univ.erase k, ‖A k j‖).',
    },
    prelude: `open MeasureTheory Finset
open scoped Classical`,
    statement:
      '∀ {K : Type} {n : Type} [NormedField K] [Fintype n] [DecidableEq n] {A : Matrix n n K} {μ : K}, Module.End.HasEigenvalue A.mulVecLin μ → ∃ k, μ ∈ Metric.closedBall (A k k) (∑ j ∈ Finset.univ.erase k, ‖A k j‖)',
    hint: {
      zh: '选择特征向量中范数最大的坐标，并在对应行使用三角不等式。',
      en: 'Choose a largest-norm coordinate of an eigenvector and apply the triangle inequality in its row.',
    },
  },
  // Copyright (c) 2026 Dennj Osele. All rights reserved. Authors: Dennj Osele
  {
    id: 'P900409',
    source: 'Mathlib · LinearAlgebra.Matrix.HadamardMatrix:246',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '哈达玛矩阵的阶数限制', en: 'A divisibility condition on Hadamard order' },
    description: {
      zh: '设 n : Type，[Fintype n]，[DecidableEq n]，A : Matrix n n ℤ。已知 A.IsHadamard，2 < Fintype.card n。证明 4 ∣ Fintype.card n。',
      en: 'Given n : Type and [Fintype n] and [DecidableEq n] and A : Matrix n n ℤ, assume A.IsHadamard and 2 < Fintype.card n. Prove that 4 ∣ Fintype.card n.',
    },
    statement:
      '∀ {n : Type} [Fintype n] [DecidableEq n] {A : Matrix n n ℤ}, A.IsHadamard → 2 < Fintype.card n → 4 ∣ Fintype.card n',
    hint: {
      zh: '规范化第一行，按接下来两行的符号组合统计列数。',
      en: 'Normalize the first row and count the four sign patterns in the next two rows.',
    },
  },
  // Copyright (c) 2023 Eric Wieser. All rights reserved. Authors: Eric Wieser, Ahmad Alkhalawi
  {
    id: 'P900410',
    source: 'Mathlib · LinearAlgebra.Matrix.Invertible:152',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '伍德伯里矩阵逆更新公式', en: 'Woodbury’s matrix inverse update' },
    description: {
      zh: '设 m : Type，n : Type，α : Type，[Fintype n]，[DecidableEq n]，[Fintype m]，[DecidableEq m]，[Ring α]，A : Matrix n n α，U : Matrix n m α，C : Matrix m m α，V : Matrix m n α，[Invertible A]，[Invertible C]，[Invertible (⅟C + V * ⅟A * U)]。证明 (A + U·C·V)·(⅟A − ⅟A·U·⅟(⅟C + V·⅟A·U)·V·⅟A) = 1。',
      en: 'Given m : Type and n : Type and α : Type and [Fintype n] and [DecidableEq n] and [Fintype m] and [DecidableEq m] and [Ring α] and A : Matrix n n α and U : Matrix n m α and C : Matrix m m α and V : Matrix m n α and [Invertible A] and [Invertible C] and [Invertible (⅟C + V * ⅟A * U)], prove that (A + U·C·V)·(⅟A − ⅟A·U·⅟(⅟C + V·⅟A·U)·V·⅟A) = 1.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {m : Type} {n : Type} {α : Type} [Fintype n] [DecidableEq n] [Fintype m] [DecidableEq m] [Ring α] (A : Matrix n n α) (U : Matrix n m α) (C : Matrix m m α) (V : Matrix m n α) [Invertible A] [Invertible C] [Invertible (⅟C + V * ⅟A * U)], (A + U * C * V) * (⅟A - ⅟A * U * ⅟(⅟C + V * ⅟A * U) * V * ⅟A) = 1',
    hint: {
      zh: '按结合律收集左右公共因子，保持非交换乘积的顺序。',
      en: 'Factor common left and right terms while preserving the order of noncommuting products.',
    },
  },
  // Copyright (c) 2025 Matteo Cipollina. All rights reserved. Authors: Matteo Cipollina
  {
    id: 'P900411',
    source: 'Mathlib · LinearAlgebra.Matrix.Irreducible.Defs:163',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '非负矩阵不可约性的幂判据', en: 'A power criterion for irreducibility of nonnegative matrices' },
    description: {
      zh: '设 n : Type，R : Type，[Ring R]，[LinearOrder R]，A : Matrix n n R，[Fintype n]，[IsOrderedRing R]，[PosMulStrictMono R]，[Nontrivial R]，[DecidableEq n]。已知 ∀ (i j : n), 0 ≤ A i j。证明 A.IsIrreducible ↔ ∀ (i j : n), ∃ k > 0, 0 < (A^k) i j。',
      en: 'Given n : Type and R : Type and [Ring R] and [LinearOrder R] and A : Matrix n n R and [Fintype n] and [IsOrderedRing R] and [PosMulStrictMono R] and [Nontrivial R] and [DecidableEq n], assume ∀ (i j : n), 0 ≤ A i j. Prove that A.IsIrreducible ↔ ∀ (i j : n), ∃ k > 0, 0 < (A^k) i j.',
    },
    statement:
      '∀ {n : Type} {R : Type} [Ring R] [LinearOrder R] {A : Matrix n n R} [Fintype n] [IsOrderedRing R] [PosMulStrictMono R] [Nontrivial R] [DecidableEq n], (∀ (i j : n), 0 ≤ A i j) → (A.IsIrreducible ↔ ∀ (i j : n), ∃ k > 0, 0 < (A ^ k) i j)',
    hint: {
      zh: '把矩阵幂的正元素解释为正权边组成的有向游走。',
      en: 'Interpret positivity of a matrix power through walks of positive-weight edges.',
    },
  },
  // Copyright (c) 2025 Matteo Cipollina. All rights reserved. Authors: Matteo Cipollina
  {
    id: 'P900412',
    source: 'Mathlib · LinearAlgebra.Matrix.Irreducible.Defs:227',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '非负矩阵转置与不可约性', en: 'Irreducibility under matrix transposition' },
    description: {
      zh: '设 n : Type，R : Type，[Ring R]，[LinearOrder R]，A : Matrix n n R。证明 A.transpose.IsIrreducible ↔ A.IsIrreducible。',
      en: 'Given n : Type and R : Type and [Ring R] and [LinearOrder R] and A : Matrix n n R, prove that A.transpose.IsIrreducible ↔ A.IsIrreducible.',
    },
    statement:
      '∀ {n : Type} {R : Type} [Ring R] [LinearOrder R] {A : Matrix n n R}, A.transpose.IsIrreducible ↔ A.IsIrreducible',
    hint: {
      zh: '反向读取有向游走，或比较转置后矩阵幂的对应元素。',
      en: 'Reverse the directed walks or compare entries of transposed matrix powers.',
    },
  },
  // Copyright (c) 2022 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp, Mohanad Ahmed
  {
    id: 'P900413',
    source: 'Mathlib · LinearAlgebra.Matrix.PosDef:397',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '半正定二次型的零点与核', en: 'Zeros of a semidefinite form and the kernel' },
    description: {
      zh: "设 n : Type，R' : Type，[CommRing R']，[PartialOrder R']，[StarRing R']，[Fintype n]，[StarOrderedRing R']，[IsProperStar R']，A : Matrix n n R'。已知 A.PosSemidef。证明 ∀ {x : n → R'}, star x ⬝ᵥ A.mulVec x = 0 ↔ A.mulVec x = 0。",
      en: "Given n : Type and R' : Type and [CommRing R'] and [PartialOrder R'] and [StarRing R'] and [Fintype n] and [StarOrderedRing R'] and [IsProperStar R'] and A : Matrix n n R', assume A.PosSemidef. Prove ∀ {x : n → R'}, star x ⬝ᵥ A.mulVec x = 0 ↔ A.mulVec x = 0.",
    },
    statement:
      "∀ {n : Type} {R' : Type} [CommRing R'] [PartialOrder R'] [StarRing R'] [Fintype n] [StarOrderedRing R'] [IsProperStar R'] {A : Matrix n n R'}, A.PosSemidef → ∀ {x : n → R'}, star x ⬝ᵥ A.mulVec x = 0 ↔ A.mulVec x = 0",
    hint: {
      zh: '考虑 x 与任意方向组成的二次型，利用半正定性控制混合项。',
      en: 'Vary x along an arbitrary direction and control the mixed term by semidefiniteness.',
    },
  },
  // Copyright (c) 2022 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp, Mohanad Ahmed
  {
    id: 'P900414',
    source: 'Mathlib · LinearAlgebra.Matrix.PosDef:618',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '正定矩阵的行列式严格为正', en: 'Strict positivity of the determinant of a positive definite matrix' },
    description: {
      zh: "设 n : Type，R' : Type，[CommRing R']，[PartialOrder R']，[StarRing R']，[Fintype n]，[DecidableEq n]，[Nontrivial R']，[IsOrderedRing R']，[PosMulReflectLT R']，A : Matrix n n R'。已知 A.PosDef。证明 0 < A.det。",
      en: "Given n : Type and R' : Type and [CommRing R'] and [PartialOrder R'] and [StarRing R'] and [Fintype n] and [DecidableEq n] and [Nontrivial R'] and [IsOrderedRing R'] and [PosMulReflectLT R'] and A : Matrix n n R', assume A.PosDef. Prove that 0 < A.det.",
    },
    statement:
      "∀ {n : Type} {R' : Type} [CommRing R'] [PartialOrder R'] [StarRing R'] [Fintype n] [DecidableEq n] [Nontrivial R'] [IsOrderedRing R'] [PosMulReflectLT R'] {A : Matrix n n R'}, A.PosDef → 0 < A.det",
    hint: {
      zh: '先用正定性排除非零核向量，再结合半正定情形的行列式界。',
      en: 'Exclude nonzero kernel vectors and combine this with the semidefinite determinant bound.',
    },
  },
  // Copyright (c) 2022 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp, Mohanad Ahmed
  {
    id: 'P900415',
    source: 'Mathlib · LinearAlgebra.Matrix.PosDef:710',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '舒尔补判定分块矩阵半正定性', en: 'Testing block semidefiniteness by a Schur complement' },
    description: {
      zh: "设 m : Type，n : Type，R' : Type，[CommRing R']，[PartialOrder R']，[StarRing R']，[Fintype m]，[StarOrderedRing R']，[DecidableEq m]，A : Matrix m m R'，B : Matrix m n R'，D : Matrix n n R'。已知 A.PosDef。证明 ∀ [Invertible A], (Matrix.fromBlocks A B B.conjTranspose D).PosSemidef ↔ (D − B.conjTranspose·A⁻¹·B).PosSemidef。",
      en: "Given m : Type and n : Type and R' : Type and [CommRing R'] and [PartialOrder R'] and [StarRing R'] and [Fintype m] and [StarOrderedRing R'] and [DecidableEq m] and A : Matrix m m R' and B : Matrix m n R' and D : Matrix n n R', assume A.PosDef. Prove ∀ [Invertible A], (Matrix.fromBlocks A B B.conjTranspose D).PosSemidef ↔ (D − B.conjTranspose·A⁻¹·B).PosSemidef.",
    },
    prelude: 'open scoped Pointwise',
    statement:
      "∀ {m : Type} {n : Type} {R' : Type} [CommRing R'] [PartialOrder R'] [StarRing R'] [Fintype m] [StarOrderedRing R'] [DecidableEq m] {A : Matrix m m R'} (B : Matrix m n R') (D : Matrix n n R'), A.PosDef → ∀ [Invertible A], (Matrix.fromBlocks A B B.conjTranspose D).PosSemidef ↔ (D - B.conjTranspose * A⁻¹ * B).PosSemidef",
    hint: {
      zh: '对分块二次型配方，分离左上块与余下的二次型。',
      en: 'Complete the square in the block form to separate the leading block from the residual form.',
    },
  },
  // Copyright (c) 2022 Alexander Bentkamp. All rights reserved. Authors: Alexander Bentkamp, Mohanad Ahmed
  {
    id: 'P900416',
    source: 'Mathlib · LinearAlgebra.Matrix.PosDef:756',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '正定整数二次型的有限次水平集', en: 'Finite sublevel sets of positive definite integral forms' },
    description: {
      zh: '设 n : Type，[Fintype n]，A : Matrix n n ℤ。已知 A.PosDef。证明 ∀ (r : ℤ), {v | v ⬝ᵥ A.mulVec v ≤ r}.Finite。',
      en: 'Given n : Type and [Fintype n] and A : Matrix n n ℤ, assume A.PosDef. Prove ∀ (r : ℤ), {v | v ⬝ᵥ A.mulVec v ≤ r}.Finite.',
    },
    statement: '∀ {n : Type} [Fintype n] {A : Matrix n n ℤ}, A.PosDef → ∀ (r : ℤ), {v | v ⬝ᵥ A.mulVec v ≤ r}.Finite',
    hint: {
      zh: '把二次型的下界转化为各整数坐标的统一上界。',
      en: 'Turn a lower bound on the form into uniform bounds on all integer coordinates.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen
  {
    id: 'P900417',
    source: 'Mathlib · LinearAlgebra.Matrix.ToLinearEquiv:206',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: { zh: '方阵双线性型的左右非退化性', en: 'Left and right nondegeneracy of square matrix pairings' },
    description: {
      zh: '设 n : Type，R : Type，[CommRing R]，[Finite n]，M : Matrix n n R。证明 M.SeparatingLeft ↔ M.SeparatingRight。',
      en: 'Given n : Type and R : Type and [CommRing R] and [Finite n] and M : Matrix n n R, prove that M.SeparatingLeft ↔ M.SeparatingRight.',
    },
    statement:
      '∀ {n : Type} {R : Type} [CommRing R] [Finite n] {M : Matrix n n R}, M.SeparatingLeft ↔ M.SeparatingRight',
    hint: {
      zh: '将两侧分别写成与原矩阵及其转置有关的核条件。',
      en: 'Express both sides as kernel conditions for the matrix and its transpose.',
    },
  },
  // Copyright (c) 2019 Johannes Hölzl. All rights reserved. Authors: Johannes Hölzl, Patrick Massot, Casper Putz, Anne Baanen
  {
    id: 'P900418',
    source: 'Mathlib · LinearAlgebra.Matrix.ToLinearEquiv:278',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.linear,
    title: {
      zh: '负非对角元与正列和保证可逆',
      en: 'Invertibility from negative off-diagonals and positive column sums',
    },
    description: {
      zh: '设 n : Type，[Fintype n]，[DecidableEq n]，S : Type，[CommRing S]，[LinearOrder S]，[IsStrictOrderedRing S]，A : Matrix n n S。已知 Pairwise fun i j ↦ A i j < 0，∀ (j : n), 0 < ∑ i, A i j。证明 A.det ≠ 0。',
      en: 'Given n : Type and [Fintype n] and [DecidableEq n] and S : Type and [CommRing S] and [LinearOrder S] and [IsStrictOrderedRing S] and A : Matrix n n S, assume Pairwise fun i j ↦ A i j < 0 and ∀ (j : n), 0 < ∑ i, A i j. Prove that A.det ≠ 0.',
    },
    prelude: `open Set Finset
open scoped Classical`,
    statement:
      '∀ {n : Type} [Fintype n] [DecidableEq n] {S : Type} [CommRing S] [LinearOrder S] [IsStrictOrderedRing S] {A : Matrix n n S}, (Pairwise fun i j ↦ A i j < 0) → (∀ (j : n), 0 < ∑ i, A i j) → A.det ≠ 0',
    hint: {
      zh: '转置后取核向量的极值坐标，利用列和的严格符号。',
      en: 'After transposition choose an extreme coordinate of a kernel vector and use the strict column sums.',
    },
  },
  // Copyright (c) 2025 Stefan Kebekus. All rights reserved. Authors: Stefan Kebekus
  {
    id: 'P900419',
    source: 'Mathlib · MeasureTheory.Integral.CircleAverage:103',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '圆周平均与复曲线积分', en: 'Circle averages and contour integrals' },
    description: {
      zh: '设 c ∈ ℂ，R ∈ ℝ，F : Type，[NormedAddCommGroup F]，[NormedSpace ℂ F]，f : ℂ → F。已知 R ≠ 0。证明 circleAverage f c R = (2·↑π·i)⁻¹ • ∮ (z : ℂ) in C(c, R), (z − c)⁻¹ • f z。',
      en: 'Given c ∈ ℂ and R ∈ ℝ and F : Type and [NormedAddCommGroup F] and [NormedSpace ℂ F] and f : ℂ → F, assume R ≠ 0. Prove that circleAverage f c R = (2·↑π·i)⁻¹ • ∮ (z : ℂ) in C(c, R), (z − c)⁻¹ • f z.',
    },
    prelude: `open Real
open scoped Pointwise`,
    statement:
      '∀ {c : ℂ} {R : ℝ} {F : Type} [NormedAddCommGroup F] [NormedSpace ℂ F] {f : ℂ → F}, R ≠ 0 → circleAverage f c R = (2 * ↑π * Complex.I)⁻¹ • ∮ (z : ℂ) in C(c, R), (z - c)⁻¹ • f z',
    hint: {
      zh: '参数化圆周，约去切向量中与核函数互逆的因子。',
      en: 'Parametrize the circle and cancel the kernel against the tangent factor.',
    },
  },
  // Copyright (c) 2021 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900420',
    source: 'Mathlib · MeasureTheory.Integral.CircleIntegral:761',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '圆内单极点的围道积分', en: 'A contour integral around a simple pole' },
    description: {
      zh: '设 c, w ∈ ℂ，R ∈ ℝ。已知 w ∈ Metric.ball c R。证明 ∮ (z : ℂ) in C(c, R), (z − w)⁻¹ = 2·↑π·i。',
      en: 'Given c, w ∈ ℂ and R ∈ ℝ, assume w ∈ Metric.ball c R. Prove that ∮ (z : ℂ) in C(c, R), (z − w)⁻¹ = 2·↑π·i.',
    },
    prelude: `open Real
open scoped Pointwise Classical`,
    statement: '∀ {c w : ℂ} {R : ℝ}, w ∈ Metric.ball c R → ∮ (z : ℂ) in C(c, R), (z - w)⁻¹ = 2 * ↑π * Complex.I',
    hint: {
      zh: '以圆心展开几何级数，逐项积分后寻找唯一保留的项。',
      en: 'Expand about the center as a geometric series and identify the term surviving contour integration.',
    },
  },
  // Copyright (c) 2021 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov
  {
    id: 'P900421',
    source: 'Mathlib · MeasureTheory.Integral.DivergenceTheorem:374',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '可数例外集下的微积分基本定理', en: 'The fundamental theorem with countably many exceptions' },
    description: {
      zh: "设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[CompleteSpace E]，f f' : ℝ → E，a, b ∈ ℝ。已知 a ≤ b。证明 ∀ {s : Set ℝ}, s.Countable → ContinuousOn f ([a, b]) → (∀ x ∈ (a, b) \\ s, HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → ∫ (x : ℝ) in a..b, f' x = f b − f a。",
      en: "Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [CompleteSpace E] and f f' : ℝ → E and a, b ∈ ℝ, assume a ≤ b. Prove ∀ {s : Set ℝ}, s.Countable → ContinuousOn f ([a, b]) → (∀ x ∈ (a, b) \\ s, HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → ∫ (x : ℝ) in a..b, f' x = f b − f a.",
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      "∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [CompleteSpace E] (f f' : ℝ → E) {a b : ℝ}, a ≤ b → ∀ {s : Set ℝ}, s.Countable → ContinuousOn f (Set.Icc a b) → (∀ x ∈ Set.Ioo a b \\ s, HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → ∫ (x : ℝ) in a..b, f' x = f b - f a",
    hint: {
      zh: '将可数例外点纳入异常集，分别检查连续性与导数可积性。',
      en: 'Isolate the exceptional points and verify continuity and integrability of the derivative separately.',
    },
  },
  // Copyright (c) 2023 Xavier Roblot. All rights reserved. Authors: Xavier Roblot
  {
    id: 'P900422',
    source: 'Mathlib · MeasureTheory.Integral.Gamma:28',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '复平面径向指数积分', en: 'A radial exponential integral over the complex plane' },
    description: {
      zh: '设 p、q 为实数。已知 1 ≤ p，-2 < q。证明 ∫ (x : ℂ), ‖x‖^q·rexp (-‖x‖^p) = 2·π/p·Gamma ((q + 2)/p)。',
      en: 'Let p and q be real numbers. Assume 1 ≤ p and -2 < q. Prove that ∫ (x : ℂ), ‖x‖^q·rexp (-‖x‖^p) = 2·π/p·Gamma ((q + 2)/p).',
    },
    prelude: `open Real MeasureTheory
open scoped Pointwise`,
    statement: '∀ {p q : ℝ}, 1 ≤ p → -2 < q → ∫ (x : ℂ), ‖x‖ ^ q * rexp (-‖x‖ ^ p) = 2 * π / p * Gamma ((q + 2) / p)',
    hint: {
      zh: '先用极坐标分离角变量，再在径向积分中令 u=rᵖ。',
      en: 'Use polar coordinates to separate the angle and substitute u=rᵖ in the radial integral.',
    },
  },
  // Copyright (c) 2025 Yizheng Zhu. All rights reserved. Authors: Yizheng Zhu
  {
    id: 'P900423',
    source: 'Mathlib · MeasureTheory.Integral.IntervalIntegral.AbsolutelyContinuousFun:232',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '绝对连续函数的积分恢复', en: 'Recovering an absolutely continuous function' },
    description: {
      zh: '设 f : ℝ → ℝ，a, b ∈ ℝ。已知 AbsolutelyContinuousOnInterval f a b。证明 ∫ (x : ℝ) in a..b, deriv f x = f b − f a。',
      en: 'Given f : ℝ → ℝ and a, b ∈ ℝ, assume AbsolutelyContinuousOnInterval f a b. Prove that ∫ (x : ℝ) in a..b, deriv f x = f b − f a.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {f : ℝ → ℝ} {a b : ℝ}, AbsolutelyContinuousOnInterval f a b → ∫ (x : ℝ) in a..b, deriv f x = f b - f a',
    hint: {
      zh: '由绝对连续性取得几乎处处导数，再比较函数增量与导数积分。',
      en: 'Obtain the almost-everywhere derivative and compare its integral with the function increment.',
    },
  },
  // Copyright (c) 2025 Yury G. Kudryashov. All rights reserved. Authors: Yury G. Kudryashov
  {
    id: 'P900424',
    source: 'Mathlib · MeasureTheory.Integral.IntervalIntegral.DistLEIntegral:45',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '用导数的可积上界控制函数增量', en: 'Controlling increments by an integrable derivative bound' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，f : ℝ → E，a, b ∈ ℝ，B : ℝ → ℝ。已知 a ≤ b，ContinuousOn f ([a, b])，DifferentiableOn ℝ f ((a, b))，∀ᵐ (t : ℝ), t ∈ (a, b) → ‖deriv f t‖ ≤ B t，IntervalIntegrable B volume a b。证明 ‖f b − f a‖ ≤ ∫ (t : ℝ) in a..b, B t。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and f : ℝ → E and a, b ∈ ℝ and B : ℝ → ℝ, assume a ≤ b and ContinuousOn f ([a, b]) and DifferentiableOn ℝ f ((a, b)) and ∀ᵐ (t : ℝ), t ∈ (a, b) → ‖deriv f t‖ ≤ B t and IntervalIntegrable B volume a b. Prove that ‖f b − f a‖ ≤ ∫ (t : ℝ) in a..b, B t.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] {f : ℝ → E} {a b : ℝ} {B : ℝ → ℝ}, a ≤ b → ContinuousOn f (Set.Icc a b) → DifferentiableOn ℝ f (Set.Ioo a b) → (∀ᵐ (t : ℝ), t ∈ Set.Ioo a b → ‖deriv f t‖ ≤ B t) → IntervalIntegrable B volume a b → ‖f b - f a‖ ≤ ∫ (t : ℝ) in a..b, B t',
    hint: {
      zh: '把函数增量化为积分，再用积分的范数界。',
      en: 'Represent the increment by an integral and apply the norm estimate for integrals.',
    },
  },
  // Copyright (c) 2020 Yury Kudryashov. All rights reserved. Authors: Yury Kudryashov, Patrick Massot, Sébastien Gouëzel
  {
    id: 'P900425',
    source: 'Mathlib · MeasureTheory.Integral.IntervalIntegral.FundThmCalculus:1156',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '单侧极限与导数积分', en: 'Integrating a derivative with one-sided endpoint limits' },
    description: {
      zh: "设 E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，a, b ∈ ℝ，[CompleteSpace E]，f f' : ℝ → E。已知 a < b。证明 ∀ {fa fb : E}, (∀ x ∈ (a, b), HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → Tendsto f (𝓝[>] a) (𝓝 fa) → Tendsto f (𝓝[<] b) (𝓝 fb) → ∫ (y : ℝ) in a..b, f' y = fb − fa。",
      en: "Given E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and a, b ∈ ℝ and [CompleteSpace E] and f f' : ℝ → E, assume a < b. Prove ∀ {fa fb : E}, (∀ x ∈ (a, b), HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → Tendsto f (𝓝[>] a) (𝓝 fa) → Tendsto f (𝓝[<] b) (𝓝 fb) → ∫ (y : ℝ) in a..b, f' y = fb − fa.",
    },
    prelude: `open Filter Topology MeasureTheory
open scoped Pointwise Classical`,
    statement:
      "∀ {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] {a b : ℝ} [CompleteSpace E] {f f' : ℝ → E}, a < b → ∀ {fa fb : E}, (∀ x ∈ Set.Ioo a b, HasDerivAt f (f' x) x) → IntervalIntegrable f' volume a b → Tendsto f (𝓝[>] a) (𝓝 fa) → Tendsto f (𝓝[<] b) (𝓝 fb) → ∫ (y : ℝ) in a..b, f' y = fb - fa",
    hint: {
      zh: '先在内部闭区间积分，再让两个端点分别趋向边界。',
      en: 'Integrate on compact interior intervals and take one-sided limits at both ends.',
    },
  },
  // Copyright (c) 2025 P. Michael Kielstra. All rights reserved. Authors: P. Michael Kielstra
  {
    id: 'P900426',
    source: 'Mathlib · MeasureTheory.Integral.IntervalIntegral.TrapezoidalRule:109',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '复合梯形公式的局部误差相加', en: 'Local errors in the composite trapezoidal rule' },
    description: {
      zh: '设 f : ℝ → ℝ，N ∈ ℕ，a, h ∈ ℝ。已知 0 < N，IntervalIntegrable f volume a (a + ↑N·h)。证明 ∑ i ∈ Finset.range N, trapezoidal_error f 1 (a + ↑i·h) (a + (↑i + 1)·h) = trapezoidal_error f N a (a + ↑N·h)。',
      en: 'Given f : ℝ → ℝ and N ∈ ℕ and a, h ∈ ℝ, assume 0 < N and IntervalIntegrable f volume a (a + ↑N·h). Prove that ∑ i ∈ Finset.range N, trapezoidal_error f 1 (a + ↑i·h) (a + (↑i + 1)·h) = trapezoidal_error f N a (a + ↑N·h).',
    },
    prelude: `open MeasureTheory Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {f : ℝ → ℝ} {N : ℕ} {a h : ℝ}, 0 < N → IntervalIntegrable f volume a (a + ↑N * h) → ∑ i ∈ Finset.range N, trapezoidal_error f 1 (a + ↑i * h) (a + (↑i + 1) * h) = trapezoidal_error f N a (a + ↑N * h)',
    hint: {
      zh: '拆分相邻区间积分并核对内部网格点的权重。',
      en: 'Split the integral at grid points and collect the weights of internal nodes.',
    },
  },
  // Copyright (c) 2022 Kalle Kytölä. All rights reserved. Authors: Kalle Kytölä
  {
    id: 'P900427',
    source: 'Mathlib · MeasureTheory.Integral.Layercake:544',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '非负函数的层蛋糕公式', en: 'Layer-cake representation of a nonnegative integral' },
    description: {
      zh: '设 α : Type，[MeasurableSpace α]，μ : Measure α，f : α → ℝ。已知 Integrable f μ，0 ≤ᵐ[μ] f。证明 ∫ (ω : α), f ω ∂μ = ∫ (t : ℝ) in Set.Ioi 0, μ.real {a | t < f a}。',
      en: 'Given α : Type and [MeasurableSpace α] and μ : Measure α and f : α → ℝ, assume Integrable f μ and 0 ≤ᵐ[μ] f. Prove that ∫ (ω : α), f ω ∂μ = ∫ (t : ℝ) in Set.Ioi 0, μ.real {a | t < f a}.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {α : Type} [MeasurableSpace α] {μ : Measure α} {f : α → ℝ}, Integrable f μ → 0 ≤ᵐ[μ] f → ∫ (ω : α), f ω ∂μ = ∫ (t : ℝ) in Set.Ioi 0, μ.real {a | t < f a}',
    hint: {
      zh: '把函数值写成阈值示性函数的积分，再交换积分次序。',
      en: 'Write each value as an integral of threshold indicators and exchange the integrals.',
    },
  },
  // Copyright (c) 2020 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900428',
    source: 'Mathlib · MeasureTheory.Integral.MeanInequalities:204',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '非负函数的积分型赫尔德不等式', en: 'Hölder’s inequality for nonnegative integrals' },
    description: {
      zh: '设 α : Type，[MeasurableSpace α]，μ : Measure α，p, q ∈ ℝ。已知 p.HolderConjugate q。证明 ∀ {f g : α → ℝ≥0∞}, AEMeasurable f μ → AEMeasurable g μ → ∫⁻ (a : α), (f·g) a ∂μ ≤ (∫⁻ (a : α), f a^p ∂μ)^(1/p)·(∫⁻ (a : α), g a^q ∂μ)^(1/q)。',
      en: 'Given α : Type and [MeasurableSpace α] and μ : Measure α and p, q ∈ ℝ, assume p.HolderConjugate q. Prove ∀ {f g : α → ℝ≥0∞}, AEMeasurable f μ → AEMeasurable g μ → ∫⁻ (a : α), (f·g) a ∂μ ≤ (∫⁻ (a : α), f a^p ∂μ)^(1/p)·(∫⁻ (a : α), g a^q ∂μ)^(1/q).',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {α : Type} [MeasurableSpace α] (μ : Measure α) {p q : ℝ}, p.HolderConjugate q → ∀ {f g : α → ℝ≥0∞}, AEMeasurable f μ → AEMeasurable g μ → ∫⁻ (a : α), (f * g) a ∂μ ≤ (∫⁻ (a : α), f a ^ p ∂μ) ^ (1 / p) * (∫⁻ (a : α), g a ^ q ∂μ) ^ (1 / q)',
    hint: {
      zh: '先处理范数为零或无穷的情况，再归一化使用杨氏不等式。',
      en: 'Handle zero and infinite norms first, then normalize and use Young’s inequality.',
    },
  },
  // Copyright (c) 2020 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900429',
    source: 'Mathlib · MeasureTheory.Integral.MeanInequalities:436',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '积分型闵可夫斯基不等式', en: 'Minkowski’s integral inequality' },
    description: {
      zh: '设 α : Type，[MeasurableSpace α]，μ : Measure α，p ∈ ℝ，f g : α → ℝ≥0∞。已知 AEMeasurable f μ，AEMeasurable g μ，1 ≤ p。证明 (∫⁻ (a : α), (f + g) a^p ∂μ)^(1/p) ≤ (∫⁻ (a : α), f a^p ∂μ)^(1/p) + (∫⁻ (a : α), g a^p ∂μ)^(1/p)。',
      en: 'Given α : Type and [MeasurableSpace α] and μ : Measure α and p ∈ ℝ and f g : α → ℝ≥0∞, assume AEMeasurable f μ and AEMeasurable g μ and 1 ≤ p. Prove that (∫⁻ (a : α), (f + g) a^p ∂μ)^(1/p) ≤ (∫⁻ (a : α), f a^p ∂μ)^(1/p) + (∫⁻ (a : α), g a^p ∂μ)^(1/p).',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {α : Type} [MeasurableSpace α] {μ : Measure α} {p : ℝ} {f g : α → ℝ≥0∞}, AEMeasurable f μ → AEMeasurable g μ → 1 ≤ p → (∫⁻ (a : α), (f + g) a ^ p ∂μ) ^ (1 / p) ≤ (∫⁻ (a : α), f a ^ p ∂μ) ^ (1 / p) + (∫⁻ (a : α), g a ^ p ∂μ) ^ (1 / p)',
    hint: {
      zh: '把和的 p 次幂拆为两项，分别用赫尔德不等式。',
      en: 'Split the pth power of the sum into two terms and apply Hölder to each.',
    },
  },
  // Copyright (c) 2023 Xavier Roblot. All rights reserved. Authors: Xavier Roblot
  {
    id: 'P900430',
    source: 'Mathlib · MeasureTheory.Integral.Pi:82',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '有限乘积空间上的分离变量积分', en: 'Integrating separable functions over a finite product' },
    description: {
      zh: '设 𝕜 : Type，[RCLike 𝕜]，n ∈ ℕ，E : Fin n → Type，mE : (i : Fin n) → MeasurableSpace (E i)，μ : (i : Fin n) → Measure (E i)，[∀ (i : Fin n), SigmaFinite (μ i)]，f : (i : Fin n) → E i → 𝕜。证明 ∫ (x : (i : Fin n) → E i), ∏ i, f i (x i) ∂Measure.π μ = ∏ i, ∫ (x : E i), f i x ∂μ i。',
      en: 'Given 𝕜 : Type and [RCLike 𝕜] and n ∈ ℕ and E : Fin n → Type and mE : (i : Fin n) → MeasurableSpace (E i) and μ : (i : Fin n) → Measure (E i) and [∀ (i : Fin n), SigmaFinite (μ i)] and f : (i : Fin n) → E i → 𝕜, prove that ∫ (x : (i : Fin n) → E i), ∏ i, f i (x i) ∂Measure.π μ = ∏ i, ∫ (x : E i), f i x ∂μ i.',
    },
    prelude: `open MeasureTheory Finset
open scoped Classical`,
    statement:
      '∀ {𝕜 : Type} [RCLike 𝕜] {n : ℕ} {E : Fin n → Type} {mE : (i : Fin n) → MeasurableSpace (E i)} {μ : (i : Fin n) → Measure (E i)} [∀ (i : Fin n), SigmaFinite (μ i)] (f : (i : Fin n) → E i → 𝕜), ∫ (x : (i : Fin n) → E i), ∏ i, f i (x i) ∂Measure.pi μ = ∏ i, ∫ (x : E i), f i x ∂μ i',
    hint: {
      zh: '对坐标个数归纳，每次分离最后一个坐标的积分。',
      en: 'Induct on the number of coordinates and separate the final integral at each step.',
    },
  },
  // Copyright (c) 2020 Floris van Doorn. All rights reserved. Authors: Floris van Doorn
  {
    id: 'P900431',
    source: 'Mathlib · MeasureTheory.Integral.Prod:444',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.measure,
    title: { zh: '可积函数的富比尼定理', en: 'Fubini’s theorem for integrable functions' },
    description: {
      zh: '设 α : Type，β : Type，E : Type，[MeasurableSpace α]，[MeasurableSpace β]，μ : Measure α，ν : Measure β，[NormedAddCommGroup E]，[SFinite ν]，[NormedSpace ℝ E]，[SFinite μ]，f : α × β → E。已知 Integrable f (μ.prod ν)。证明 ∫ (z : α × β), f z ∂μ.prod ν = ∫ (x : α), ∫ (y : β), f (x, y) ∂ν ∂μ。',
      en: 'Given α : Type and β : Type and E : Type and [MeasurableSpace α] and [MeasurableSpace β] and μ : Measure α and ν : Measure β and [NormedAddCommGroup E] and [SFinite ν] and [NormedSpace ℝ E] and [SFinite μ] and f : α × β → E, assume Integrable f (μ.prod ν). Prove that ∫ (z : α × β), f z ∂μ.prod ν = ∫ (x : α), ∫ (y : β), f (x, y) ∂ν ∂μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {α : Type} {β : Type} {E : Type} [MeasurableSpace α] [MeasurableSpace β] {μ : Measure α} {ν : Measure β} [NormedAddCommGroup E] [SFinite ν] [NormedSpace ℝ E] [SFinite μ] (f : α × β → E), Integrable f (μ.prod ν) → ∫ (z : α × β), f z ∂μ.prod ν = ∫ (x : α), ∫ (y : β), f (x, y) ∂ν ∂μ',
    hint: {
      zh: '先检验矩形示性函数，再用简单函数逼近。',
      en: 'Check indicators of rectangles and then approximate by simple functions.',
    },
  },
  // Copyright (c) 2020 Johan Commelin. All rights reserved. Authors: Johan Commelin, Kevin Buzzard, Seewoo Lee
  {
    id: 'P900432',
    source: 'Mathlib · NumberTheory.Bernoulli:188',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '高阶奇伯努利数消失', en: 'Vanishing of higher odd Bernoulli numbers' },
    description: {
      zh: "设 n 为自然数。已知 Odd n，1 < n。证明 bernoulli' n = 0。",
      en: "Let n be a natural number. Assume Odd n and 1 < n. Prove that bernoulli' n = 0.",
    },
    statement: "∀ {n : ℕ}, Odd n → 1 < n → bernoulli' n = 0",
    hint: {
      zh: '考察生成函数在变量取负时如何变化，分离一次项。',
      en: 'Reflect the generating function and isolate its linear term.',
    },
  },
  // Copyright (c) 2020 Johan Commelin. All rights reserved. Authors: Johan Commelin, Kevin Buzzard, Seewoo Lee
  {
    id: 'P900433',
    source: 'Mathlib · NumberTheory.Bernoulli:746',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '伯努利数分母的素数平方限制', en: 'Prime squares in Bernoulli denominators' },
    description: {
      zh: '设 k, p ∈ ℕ，[Fact (Nat.Prime p)]。已知 0 < k，p − 1 ∣ 2·k。证明 ¬p² ∣ (_root_.bernoulli (2·k)).den。',
      en: 'Given k, p ∈ ℕ and [Fact (Nat.Prime p)], assume 0 < k and p − 1 ∣ 2·k. Prove ¬p² ∣ (_root_.bernoulli (2·k)).den.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {k p : ℕ} [Fact (Nat.Prime p)], 0 < k → p - 1 ∣ 2 * k → ¬p ^ 2 ∣ (_root_.bernoulli (2 * k)).den',
    hint: {
      zh: '比较乘以 p 前后的分母，利用 p−1 的整除条件。',
      en: 'Compare denominators before and after multiplication by p using the hypothesis on p−1.',
    },
  },
  // Copyright (c) 2021 Ashvni Narayanan. All rights reserved. Authors: Ashvni Narayanan, David Loeffler
  {
    id: 'P900434',
    source: 'Mathlib · NumberTheory.BernoulliPolynomials:173',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '伯努利多项式的一阶差分', en: 'The first difference of Bernoulli polynomials' },
    description: {
      zh: '设 n 为自然数。证明 (Polynomial.bernoulli n).comp (1 + X) = Polynomial.bernoulli n + n • X^(n − 1)。',
      en: 'Let n be a natural number. Prove that (Polynomial.bernoulli n).comp (1 + X) = Polynomial.bernoulli n + n • X^(n − 1).',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement: '∀ (n : ℕ), (Polynomial.bernoulli n).comp (1 + X) = Polynomial.bernoulli n + n • X ^ (n - 1)',
    hint: {
      zh: '先展开平移后的多项式，再按次数比较系数。',
      en: 'Expand the translated polynomial and compare coefficients degree by degree.',
    },
  },
  // Copyright (c) 2025 Alastair Irving. All rights reserved. Authors: Alastair Irving, Terry Tao, Ruben Van de Velde
  {
    id: 'P900435',
    source: 'Mathlib · NumberTheory.Chebyshev:346',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '前 n 个正整数最小公倍数的增长', en: 'Growth of the least common multiple up to n' },
    description: {
      zh: '设 n 为自然数。已知 7 ≤ n。证明 2^n ≤ n.lcmUpto。',
      en: 'Let n be a natural number. Assume 7 ≤ n. Prove that 2^n ≤ n.lcmUpto.',
    },
    statement: '∀ {n : ℕ}, 7 ≤ n → 2 ^ n ≤ n.lcmUpto',
    hint: {
      zh: '比较二项式系数与最小公倍数中每个素数的指数。',
      en: 'Compare prime exponents in binomial coefficients with those in the least common multiple.',
    },
  },
  // Copyright (c) 2021 Alex Zhao. All rights reserved. Authors: Alex Zhao, Daniel Buth, Sebastian Meier, Junyan Xu
  {
    id: 'P900436',
    source: 'Mathlib · NumberTheory.FrobeniusNumber:61',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '两个互素面额的弗罗贝尼乌斯数', en: 'The two-generator Frobenius number' },
    description: {
      zh: '设 m、n 为自然数。已知 m.Coprime n，1 < m，1 < n。证明 FrobeniusNumber (m·n − m − n) {m, n}。',
      en: 'Let m and n be natural numbers. Assume m.Coprime n and 1 < m and 1 < n. Prove that FrobeniusNumber (m·n − m − n) {m, n}.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ {m n : ℕ}, m.Coprime n → 1 < m → 1 < n → FrobeniusNumber (m * n - m - n) {m, n}',
    hint: {
      zh: '先模一个面额排除临界值，再为每个剩余类选最小代表。',
      en: 'Exclude the proposed gap modulo one generator and choose a representative in each residue class.',
    },
  },
  // Copyright (c) 2021 Alex Zhao. All rights reserved. Authors: Alex Zhao, Daniel Buth, Sebastian Meier, Junyan Xu
  {
    id: 'P900437',
    source: 'Mathlib · NumberTheory.FrobeniusNumber:210',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '整数生成半群何时有最大缺口', en: 'When an additive semigroup has a largest gap' },
    description: {
      zh: '设 s : Set ℕ。证明 (∃ n, FrobeniusNumber n s) ↔ Nat.setGcd s = 1 ∧ 1 ∉ s。',
      en: 'Given s : Set ℕ, prove that (∃ n, FrobeniusNumber n s) ↔ Nat.setGcd s = 1 ∧ 1 ∉ s.',
    },
    statement: '∀ {s : Set ℕ}, (∃ n, FrobeniusNumber n s) ↔ Nat.setGcd s = 1 ∧ 1 ∉ s',
    hint: {
      zh: '先分析公因子造成的永久缺口，再用有限个生成元覆盖各剩余类。',
      en: 'Consider gaps forced by a common divisor and cover the residue classes using finitely many generators.',
    },
  },
  // Copyright (c) 2024 Arend Mellendijk. All rights reserved. Authors: Arend Mellendijk
  {
    id: 'P900438',
    source: 'Mathlib · NumberTheory.Harmonic.Bounds:32',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '调和数的对数上界', en: 'A logarithmic upper bound on harmonic numbers' },
    description: {
      zh: '设 n 为自然数。证明 ↑(harmonic n) ≤ 1 + log ↑n。',
      en: 'Let n be a natural number. Prove that ↑(harmonic n) ≤ 1 + log ↑n.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (n : ℕ), ↑(harmonic n) ≤ 1 + Real.log ↑n',
    hint: {
      zh: '保留首项，把其余倒数与相邻区间上 1/x 的积分比较。',
      en: 'Separate the first term and compare the rest with integrals of 1/x on adjacent intervals.',
    },
  },
  // Copyright (c) 2022 Tian Chen. All rights reserved. Authors: Tian Chen, Mantas Bakšys
  {
    id: 'P900439',
    source: 'Mathlib · NumberTheory.Multiplicity:205',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '奇素数下的幂差指数提升', en: 'Lifting the exponent of a difference of powers' },
    description: {
      zh: '设 p 为自然数。已知 Nat.Prime p，Odd p。证明 ∀ {x y : ℕ}, p ∣ x − y → ¬p ∣ x → ∀ (n : ℕ), emultiplicity p (x^n − y^n) = emultiplicity p (x − y) + emultiplicity p n。',
      en: 'Let p be a natural number. Assume Nat.Prime p and Odd p. Prove ∀ {x y : ℕ}, p ∣ x − y → ¬p ∣ x → ∀ (n : ℕ), emultiplicity p (x^n − y^n) = emultiplicity p (x − y) + emultiplicity p n.',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {p : ℕ}, Nat.Prime p → Odd p → ∀ {x y : ℕ}, p ∣ x - y → ¬p ∣ x → ∀ (n : ℕ), emultiplicity p (x ^ n - y ^ n) = emultiplicity p (x - y) + emultiplicity p n',
    hint: {
      zh: '把指数分成 p 的幂和与 p 互素的部分，分别研究两种乘幂。',
      en: 'Split the exponent into its p-part and coprime part and handle the powers separately.',
    },
  },
  // Copyright (c) 2023 Michael Stoll. All rights reserved. Authors: Michael Geißer, Michael Stoll
  {
    id: 'P900440',
    source: 'Mathlib · NumberTheory.Pell:589',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '佩尔方程的正解由基本解生成', en: 'Generating Pell solutions from the fundamental solution' },
    description: {
      zh: '设 d ∈ ℤ，a₁ : Pell.Solution₁ d。已知 Pell.IsFundamental a₁。证明 ∀ {a : Pell.Solution₁ d}, 0 < a.x → 0 ≤ a.y → ∃ n, a = a₁^n。',
      en: 'Given d ∈ ℤ and a₁ : Pell.Solution₁ d, assume Pell.IsFundamental a₁. Prove ∀ {a : Pell.Solution₁ d}, 0 < a.x → 0 ≤ a.y → ∃ n, a = a₁^n.',
    },
    statement:
      '∀ {d : ℤ} {a₁ : Pell.Solution₁ d}, Pell.IsFundamental a₁ → ∀ {a : Pell.Solution₁ d}, 0 < a.x → 0 ≤ a.y → ∃ n, a = a₁ ^ n',
    hint: {
      zh: '用基本解的逆元降低正解的第一坐标，再归纳。',
      en: 'Multiply by the inverse fundamental solution to decrease the first coordinate and induct.',
    },
  },
  // Copyright (c) 2020 Paul van Wamelen. All rights reserved. Authors: Paul van Wamelen
  {
    id: 'P900441',
    source: 'Mathlib · NumberTheory.PythagoreanTriples:609',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '整数勾股数组的参数化', en: 'Parametrizing integer Pythagorean triples' },
    description: {
      zh: '设 x、y、z 为整数。证明 PythagoreanTriple x y z ↔ ∃ k m n, (x = k·(m² − n²) ∧ y = k·(2·m·n) ∨ x = k·(2·m·n) ∧ y = k·(m² − n²)) ∧ (z = k·(m² + n²) ∨ z = -k·(m² + n²))。',
      en: 'Let x, y and z be integers. Prove that PythagoreanTriple x y z ↔ ∃ k m n, (x = k·(m² − n²) ∧ y = k·(2·m·n) ∨ x = k·(2·m·n) ∧ y = k·(m² − n²)) ∧ (z = k·(m² + n²) ∨ z = -k·(m² + n²)).',
    },
    prelude: 'open scoped Pointwise',
    statement:
      '∀ {x y z : ℤ}, PythagoreanTriple x y z ↔ ∃ k m n, (x = k * (m ^ 2 - n ^ 2) ∧ y = k * (2 * m * n) ∨ x = k * (2 * m * n) ∧ y = k * (m ^ 2 - n ^ 2)) ∧ (z = k * (m ^ 2 + n ^ 2) ∨ z = -k * (m ^ 2 + n ^ 2))',
    hint: {
      zh: '除去公因子，区分奇偶，再将两个互素因子的乘积写成平方。',
      en: 'Remove common factors, split by parity and factor a square into coprime factors.',
    },
  },
  // Copyright (c) 2018 Mario Carneiro. All rights reserved. Authors: Mario Carneiro, Abhimanyu Pallavi Sudhir, Jean Lo, Calle Sönne, Yury Kudryashov
  {
    id: 'P900442',
    source: 'Mathlib · NumberTheory.Real.Irrational:76',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '用素因子重数判定根式无理性', en: 'Irrationality of roots from prime multiplicities' },
    description: {
      zh: '设 x ∈ ℝ，n ∈ ℕ，m ∈ ℤ，p ∈ ℕ，[hp : Fact (Nat.Prime p)]。已知 x^n = ↑m，multiplicity (↑p) m % n ≠ 0。证明 Irrational x。',
      en: 'Given x ∈ ℝ and n ∈ ℕ and m ∈ ℤ and p ∈ ℕ and [hp : Fact (Nat.Prime p)], assume x^n = ↑m and multiplicity (↑p) m % n ≠ 0. Prove that Irrational x.',
    },
    statement:
      '∀ {x : ℝ} (n : ℕ) {m : ℤ} (p : ℕ) [hp : Fact (Nat.Prime p)], x ^ n = ↑m → multiplicity (↑p) m % n ≠ 0 → Irrational x',
    hint: {
      zh: '假设根为既约分数，清分母后比较等式两侧的素因子指数。',
      en: 'Write a hypothetical root in lowest terms, clear denominators and compare prime exponents.',
    },
  },
  // Copyright (c) 2019 Chris Hughes. All rights reserved. Authors: Chris Hughes
  {
    id: 'P900443',
    source: 'Mathlib · NumberTheory.SumFourSquares:201',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.diophantine,
    title: { zh: '拉格朗日四平方和定理', en: 'Lagrange’s four-square theorem' },
    description: {
      zh: '设 n 为自然数。证明 ∃ a b c d, a² + b² + c² + d² = n。',
      en: 'Let n be a natural number. Prove ∃ a b c d, a² + b² + c² + d² = n.',
    },
    prelude: 'open scoped Pointwise',
    statement: '∀ (n : ℕ), ∃ a b c d, a ^ 2 + b ^ 2 + c ^ 2 + d ^ 2 = n',
    hint: {
      zh: '先利用四平方恒等式把问题化到素数，再考虑递降。',
      en: 'Use the four-square identity to reduce to primes and seek a descent.',
    },
  },
  // Copyright (c) 2022 Yuyang Zhao. All rights reserved. Authors: Yuyang Zhao
  {
    id: 'P900444',
    source: 'Mathlib · NumberTheory.Transcendental.Lindemann.Basic:86',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: {
      zh: '互异代数数的指数线性无关性',
      en: 'Linear independence of exponentials of distinct algebraic numbers',
    },
    description: {
      zh: '设 ι : Type，u : ι → ℂ。已知 ∀ (i : ι), IsAlgebraic ℚ (u i)，Function.Injective u。证明 LinearIndependent ↥(integralClosure ℚ ℂ) fun i ↦ Complex.exp (u i)。',
      en: 'Given ι : Type and u : ι → ℂ, assume ∀ (i : ι), IsAlgebraic ℚ (u i) and Function.Injective u. Prove that LinearIndependent ↥(integralClosure ℚ ℂ) fun i ↦ Complex.exp (u i).',
    },
    statement:
      '∀ {ι : Type} (u : ι → ℂ), (∀ (i : ι), IsAlgebraic ℚ (u i)) → Function.Injective u → LinearIndependent ↥(integralClosure ℚ ℂ) fun i ↦ Complex.exp (u i)',
    hint: {
      zh: '把假设的有限线性关系对称化，考虑代数整数系数的共轭。',
      en: 'Symmetrize a hypothetical finite relation by considering conjugates of its algebraic integer coefficients.',
    },
  },
  // Copyright (c) 2020 Jujian Zhang. All rights reserved. Authors: Damiano Testa, Jujian Zhang
  {
    id: 'P900445',
    source: 'Mathlib · NumberTheory.Transcendental.Liouville.Basic:43',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '刘维尔数的无理性', en: 'Irrationality of Liouville numbers' },
    description: {
      zh: '设 x 为实数。已知 Liouville x。证明 Irrational x。',
      en: 'Let x be a real number. Assume Liouville x. Prove that Irrational x.',
    },
    statement: '∀ {x : ℝ}, Liouville x → Irrational x',
    hint: {
      zh: '若目标数是固定的有理数，利用交叉乘积是非零整数给出距离下界。',
      en: 'Use a nonzero integral cross-product to bound the distance from a fixed rational.',
    },
  },
  // Copyright (c) 2020 Jujian Zhang. All rights reserved. Authors: Damiano Testa, Jujian Zhang
  {
    id: 'P900446',
    source: 'Mathlib · NumberTheory.Transcendental.Liouville.Basic:129',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '代数无理数的有理逼近下界', en: 'A rational approximation bound for algebraic irrationals' },
    description: {
      zh: '设 α 为实数。已知 Irrational α。证明 ∀ {f : ℤ[X]}, f ≠ 0 → eval α (Polynomial.map (algebraMap ℤ ℝ) f) = 0 → ∃ A, 0 < A ∧ ∀ (a : ℤ) (b : ℕ), 1 ≤ (↑b + 1)^f.natDegree·(|α − ↑a/(↑b + 1)|·A)。',
      en: 'Let α be a real number. Assume Irrational α. Prove ∀ {f : ℤ[X]}, f ≠ 0 → eval α (Polynomial.map (algebraMap ℤ ℝ) f) = 0 → ∃ A, 0 < A ∧ ∀ (a : ℤ) (b : ℕ), 1 ≤ (↑b + 1)^f.natDegree·(|α − ↑a/(↑b + 1)|·A).',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {α : ℝ}, Irrational α → ∀ {f : ℤ[X]}, f ≠ 0 → eval α (Polynomial.map (algebraMap ℤ ℝ) f) = 0 → ∃ A, 0 < A ∧ ∀ (a : ℤ) (b : ℕ), 1 ≤ (↑b + 1) ^ f.natDegree * (|α - ↑a / (↑b + 1)| * A)',
    hint: {
      zh: '在根附近控制导数，同时用整系数给非零函数值一个下界。',
      en: 'Bound the derivative near the root and use integrality to bound nonzero values from below.',
    },
  },
  // Copyright (c) 2020 Jujian Zhang. All rights reserved. Authors: Damiano Testa, Jujian Zhang
  {
    id: 'P900447',
    source: 'Mathlib · NumberTheory.Transcendental.Liouville.Basic:182',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '刘维尔数的超越性', en: 'Transcendence of Liouville numbers' },
    description: {
      zh: '设 x 为实数。已知 Liouville x。证明 Transcendental ℤ x。',
      en: 'Let x be a real number. Assume Liouville x. Prove that Transcendental ℤ x.',
    },
    statement: '∀ {x : ℝ}, Liouville x → Transcendental ℤ x',
    hint: {
      zh: '若存在整系数消去多项式，选择高于其次数的逼近阶数。',
      en: 'Given an annihilating integer polynomial, choose an approximation exponent larger than its degree.',
    },
  },
  // Copyright (c) 2020 Jujian Zhang. All rights reserved. Authors: Damiano Testa, Jujian Zhang
  {
    id: 'P900448',
    source: 'Mathlib · NumberTheory.Transcendental.Liouville.LiouvilleNumber:171',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '阶乘间隔级数构造刘维尔数', en: 'A Liouville number from factorial gaps' },
    description: {
      zh: '设 m 为自然数。已知 2 ≤ m。证明 Liouville (liouvilleNumber ↑m)。',
      en: 'Let m be a natural number. Assume 2 ≤ m. Prove that Liouville (liouvilleNumber ↑m).',
    },
    statement: '∀ {m : ℕ}, 2 ≤ m → Liouville (liouvilleNumber ↑m)',
    hint: {
      zh: '截断级数得到有理逼近，比较下一项指数与截断分母。',
      en: 'Truncate the series and compare the next exponent with the denominator of the partial sum.',
    },
  },
  // Copyright (c) 2025 Etienne Marion. All rights reserved. Authors: Etienne Marion
  {
    id: 'P900449',
    source: 'Mathlib · Probability.BrownianMotion.Basic:172',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '布朗运动的独立增量', en: 'Independent increments of Brownian motion' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，B : ℝ≥0 → Ω → ℝ，P : Measure Ω。已知 ProbabilityTheory.IsPreBrownianReal B P。证明 ProbabilityTheory.HasIndepIncrements B P。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and B : ℝ≥0 → Ω → ℝ and P : Measure Ω, assume ProbabilityTheory.IsPreBrownianReal B P. Prove that ProbabilityTheory.HasIndepIncrements B P.',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal`,
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {B : ℝ≥0 → Ω → ℝ} {P : Measure Ω}, ProbabilityTheory.IsPreBrownianReal B P → ProbabilityTheory.HasIndepIncrements B P',
    hint: {
      zh: '对有限个不重叠区间计算增量的协方差，再用联合高斯性。',
      en: 'Compute covariances on disjoint intervals and use joint Gaussianity.',
    },
  },
  // Copyright (c) 2025 Tommy Löfgren. All rights reserved. Authors: Tommy Löfgren
  {
    id: 'P900450',
    source: 'Mathlib · Probability.Distributions.Beta:112',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '贝塔密度的归一化', en: 'Normalizing the beta density' },
    description: {
      zh: '设 α、β 为正实数。证明 ∫⁻ (x : ℝ), ProbabilityTheory.betaPDF α β x = 1。',
      en: 'Let α and β be positive real numbers. Prove that ∫⁻ (x : ℝ), ProbabilityTheory.betaPDF α β x = 1.',
    },
    prelude: 'open MeasureTheory',
    statement: '∀ {α β : ℝ}, 0 < α → 0 < β → ∫⁻ (x : ℝ), ProbabilityTheory.betaPDF α β x = 1',
    hint: {
      zh: '把积分限制到单位区间，辨认贝塔积分与归一化因子。',
      en: 'Restrict to the unit interval and match the beta integral with the normalization factor.',
    },
  },
  // Copyright (c) 2025 Yaël Dillies. All rights reserved. Authors: Yaël Dillies, Etienne Marion
  {
    id: 'P900451',
    source: 'Mathlib · Probability.Distributions.Binomial:188',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '二项分布的期望', en: 'The expectation of a binomial variable' },
    description: {
      zh: '设 Ω : Type，m : MeasurableSpace Ω，P : Measure Ω，n ∈ ℕ，p : ↑unitInterval，X : Ω → ℝ。已知 ProbabilityTheory.HasLaw X (Measure.map Nat.cast (ProbabilityTheory.binomial n p)) P。证明 ∫ (x : Ω), X x ∂P = ↑p·↑n。',
      en: 'Given Ω : Type and m : MeasurableSpace Ω and P : Measure Ω and n ∈ ℕ and p : ↑unitInterval and X : Ω → ℝ, assume ProbabilityTheory.HasLaw X (Measure.map Nat.cast (ProbabilityTheory.binomial n p)) P. Prove that ∫ (x : Ω), X x ∂P = ↑p·↑n.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {Ω : Type} {m : MeasurableSpace Ω} {P : Measure Ω} {n : ℕ} {p : ↑unitInterval} {X : Ω → ℝ}, ProbabilityTheory.HasLaw X (Measure.map Nat.cast (ProbabilityTheory.binomial n p)) P → ∫ (x : Ω), X x ∂P = ↑p * ↑n',
    hint: {
      zh: '用分布转移积分，再把 k 乘入第 k 个二项式系数。',
      en: 'Transfer the integral to the law and absorb k into the kth binomial coefficient.',
    },
  },
  // Copyright (c) 2024 Josha Dekker. All rights reserved. Authors: Josha Dekker
  {
    id: 'P900452',
    source: 'Mathlib · Probability.Distributions.Gamma:105',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '伽马密度的总质量', en: 'Total mass of a gamma density' },
    description: {
      zh: '设 a、r 为正实数。证明 ∫⁻ (x : ℝ), ProbabilityTheory.gammaPDF a r x = 1。',
      en: 'Let a and r be positive real numbers. Prove that ∫⁻ (x : ℝ), ProbabilityTheory.gammaPDF a r x = 1.',
    },
    prelude: 'open MeasureTheory',
    statement: '∀ {a r : ℝ}, 0 < a → 0 < r → ∫⁻ (x : ℝ), ProbabilityTheory.gammaPDF a r x = 1',
    hint: { zh: '在正半轴用速率参数作伸缩换元。', en: 'Rescale the positive half-line by the rate parameter.' },
  },
  // Copyright (c) 2023 Rémy Degenne. All rights reserved. Authors: Lorenzo Luccioli, Rémy Degenne, Alexander Bentkamp
  {
    id: 'P900453',
    source: 'Mathlib · Probability.Distributions.Gaussian.Real:113',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '平移和伸缩后的高斯密度', en: 'Normalizing a shifted and scaled Gaussian' },
    description: {
      zh: '设 μ ∈ ℝ，v : ℝ≥0。已知 v ≠ 0。证明 ∫⁻ (x : ℝ), ENNReal.ofReal (ProbabilityTheory.gaussianPDFReal μ v x) = 1。',
      en: 'Given μ ∈ ℝ and v : ℝ≥0, assume v ≠ 0. Prove that ∫⁻ (x : ℝ), ENNReal.ofReal (ProbabilityTheory.gaussianPDFReal μ v x) = 1.',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal`,
    statement: '∀ (μ : ℝ) {v : ℝ≥0}, v ≠ 0 → ∫⁻ (x : ℝ), ENNReal.ofReal (ProbabilityTheory.gaussianPDFReal μ v x) = 1',
    hint: {
      zh: '先平移到零均值，再把二次指数化到标准高斯积分。',
      en: 'Translate to zero mean and reduce the exponent to the standard Gaussian integral.',
    },
  },
  // Copyright (c) 2023 Rémy Degenne. All rights reserved. Authors: Lorenzo Luccioli, Rémy Degenne, Alexander Bentkamp
  {
    id: 'P900454',
    source: 'Mathlib · Probability.Distributions.Gaussian.Real:442',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '高斯分布的复矩母函数', en: 'The complex moment-generating function of a Gaussian' },
    description: {
      zh: '设 μ ∈ ℝ，v : ℝ≥0，z ∈ ℂ。证明 ProbabilityTheory.complexMGF id (ProbabilityTheory.gaussianReal μ v) z = Complex.exp (z·↑μ + ↑↑v·z²/2)。',
      en: 'Given μ ∈ ℝ and v : ℝ≥0 and z ∈ ℂ, prove that ProbabilityTheory.complexMGF id (ProbabilityTheory.gaussianReal μ v) z = Complex.exp (z·↑μ + ↑↑v·z²/2).',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {μ : ℝ} {v : ℝ≥0} (z : ℂ), ProbabilityTheory.complexMGF id (ProbabilityTheory.gaussianReal μ v) z = Complex.exp (z * ↑μ + ↑↑v * z ^ 2 / 2)',
    hint: {
      zh: '将线性项与二次指数配方，并单独处理方差为零的情形。',
      en: 'Complete the square in the exponent and handle zero variance separately.',
    },
  },
  // Copyright (c) 2023 Rémy Degenne. All rights reserved. Authors: Lorenzo Luccioli, Rémy Degenne, Alexander Bentkamp
  {
    id: 'P900455',
    source: 'Mathlib · Probability.Distributions.Gaussian.Real:547',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '从高斯分布恢复方差参数', en: 'Recovering variance from a Gaussian law' },
    description: {
      zh: '设 μ ∈ ℝ，v : ℝ≥0。证明 ProbabilityTheory.variance (fun x ↦ x) (ProbabilityTheory.gaussianReal μ v) = ↑v。',
      en: 'Given μ ∈ ℝ and v : ℝ≥0, prove that ProbabilityTheory.variance (fun x ↦ x) (ProbabilityTheory.gaussianReal μ v) = ↑v.',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal`,
    statement: '∀ {μ : ℝ} {v : ℝ≥0}, ProbabilityTheory.variance (fun x ↦ x) (ProbabilityTheory.gaussianReal μ v) = ↑v',
    hint: {
      zh: '先把分布中心化，再从矩母函数的二阶导数读取二阶矩。',
      en: 'Center the law and read the second moment from the second derivative of its MGF.',
    },
  },
  // Copyright (c) 2024 Alvan Caleb Arulandu. All rights reserved. Authors: Alvan Caleb Arulandu
  {
    id: 'P900456',
    source: 'Mathlib · Probability.Distributions.Pareto:99',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '帕累托密度的归一化', en: 'Normalizing a Pareto density' },
    description: {
      zh: '设 t、r 为正实数。证明 ∫⁻ (x : ℝ), ProbabilityTheory.paretoPDF t r x = 1。',
      en: 'Let t and r be positive real numbers. Prove that ∫⁻ (x : ℝ), ProbabilityTheory.paretoPDF t r x = 1.',
    },
    prelude: 'open MeasureTheory',
    statement: '∀ {t r : ℝ}, 0 < t → 0 < r → ∫⁻ (x : ℝ), ProbabilityTheory.paretoPDF t r x = 1',
    hint: {
      zh: '从密度的左端点开始积分，利用形状参数为正控制无穷远端。',
      en: 'Integrate from the support threshold and use positivity of the shape parameter at infinity.',
    },
  },
  // Copyright (c) 2024 Josha Dekker. All rights reserved. Authors: Josha Dekker, Etienne Marion, Hanzhang Cheng
  {
    id: 'P900457',
    source: 'Mathlib · Probability.Distributions.Poisson.Basic:147',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '泊松分布的特征函数', en: 'The characteristic function of a Poisson law' },
    description: {
      zh: '设 r : ℝ≥0，t ∈ ℝ。证明 charFun (Measure.map Nat.cast (ProbabilityTheory.poissonMeasure r)) t = Complex.exp (↑↑r·(Complex.exp (↑t·i) − 1))。',
      en: 'Given r : ℝ≥0 and t ∈ ℝ, prove that charFun (Measure.map Nat.cast (ProbabilityTheory.poissonMeasure r)) t = Complex.exp (↑↑r·(Complex.exp (↑t·i) − 1)).',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ (r : ℝ≥0) (t : ℝ), charFun (Measure.map Nat.cast (ProbabilityTheory.poissonMeasure r)) t = Complex.exp (↑↑r * (Complex.exp (↑t * Complex.I) - 1))',
    hint: {
      zh: '逐点展开离散积分，再把所得级数识别为复指数的幂级数。',
      en: 'Expand the discrete integral and recognize the power series for the complex exponential.',
    },
  },
  // Copyright (c) 2026 Yi Yuan. All rights reserved. Authors: Yi Yuan
  {
    id: 'P900458',
    source: 'Mathlib · Probability.Distributions.Poisson.PoissonLimitThm:57',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '二项概率中的泊松极限因子', en: 'A Poisson limit factor in binomial probabilities' },
    description: {
      zh: '设 p : ℕ → ℝ，r ∈ ℝ，k ∈ ℕ。已知 Tendsto (fun n ↦ ↑n·p n) atTop (𝓝 r)。证明 Tendsto (fun n ↦ ↑(n.choose k)·p n^k) atTop (𝓝 (r^k/↑k.factorial))。',
      en: 'Given p : ℕ → ℝ and r ∈ ℝ and k ∈ ℕ, assume Tendsto (fun n ↦ ↑n·p n) atTop (𝓝 r). Prove that Tendsto (fun n ↦ ↑(n.choose k)·p n^k) atTop (𝓝 (r^k/↑k.factorial)).',
    },
    prelude: `open Filter Topology
open scoped Pointwise`,
    statement:
      '∀ {p : ℕ → ℝ} {r : ℝ} (k : ℕ), Tendsto (fun n ↦ ↑n * p n) atTop (𝓝 r) → Tendsto (fun n ↦ ↑(n.choose k) * p n ^ k) atTop (𝓝 (r ^ k / ↑k.factorial))',
    hint: {
      zh: '把组合数写成下降阶乘除以 k!，逐项提取 n 的幂。',
      en: 'Write the binomial coefficient as a falling factorial over k! and scale each factor by n.',
    },
  },
  // Copyright (c) 2024 Yaël Dillies. All rights reserved. Authors: Yaël Dillies
  {
    id: 'P900459',
    source: 'Mathlib · Probability.Distributions.TwoValued:56',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '二值随机变量的条件方差', en: 'Conditional variance of a binary random variable' },
    description: {
      zh: '设 Ω : Type，m : MeasurableSpace Ω，X : Ω → ℝ，m₀ : MeasurableSpace Ω。已知 m ≤ m₀。证明 ∀ {μ : Measure Ω} [IsFiniteMeasure μ], AEMeasurable X μ → (∀ᵐ (ω : Ω) ∂μ, X ω = 0 ∨ X ω = 1) → ProbabilityTheory.condVar m X μ =ᵐ[μ] μ[X | m]·μ[1 − X | m]。',
      en: 'Given Ω : Type and m : MeasurableSpace Ω and X : Ω → ℝ and m₀ : MeasurableSpace Ω, assume m ≤ m₀. Prove ∀ {μ : Measure Ω} [IsFiniteMeasure μ], AEMeasurable X μ → (∀ᵐ (ω : Ω) ∂μ, X ω = 0 ∨ X ω = 1) → ProbabilityTheory.condVar m X μ =ᵐ[μ] μ[X | m]·μ[1 − X | m].',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {Ω : Type} {m : MeasurableSpace Ω} {X : Ω → ℝ} {m₀ : MeasurableSpace Ω}, m ≤ m₀ → ∀ {μ : Measure Ω} [IsFiniteMeasure μ], AEMeasurable X μ → (∀ᵐ (ω : Ω) ∂μ, X ω = 0 ∨ X ω = 1) → ProbabilityTheory.condVar m X μ =ᵐ[μ] μ[X | m] * μ[1 - X | m]',
    hint: {
      zh: '利用 X²=X 几乎处处成立，再展开条件方差。',
      en: 'Use X²=X almost everywhere and expand the conditional variance.',
    },
  },
  // Copyright (c) 2021 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900460',
    source: 'Mathlib · Probability.Independence.Basic:846',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '独立随机变量族的联合分布', en: 'The joint law of an independent family' },
    description: {
      zh: '设 Ω : Type，ι : Type，_mΩ : MeasurableSpace Ω，μ : Measure Ω，[Fintype ι]，β : ι → Type，m : (i : ι) → MeasurableSpace (β i)，f : (i : ι) → Ω → β i。已知 ∀ (i : ι), AEMeasurable (f i) μ，ProbabilityTheory.iIndepFun f μ。证明 Measure.map (fun ω i ↦ f i ω) μ = Measure.π fun i ↦ Measure.map (f i) μ。',
      en: 'Given Ω : Type and ι : Type and _mΩ : MeasurableSpace Ω and μ : Measure Ω and [Fintype ι] and β : ι → Type and m : (i : ι) → MeasurableSpace (β i) and f : (i : ι) → Ω → β i, assume ∀ (i : ι), AEMeasurable (f i) μ and ProbabilityTheory.iIndepFun f μ. Prove that Measure.map (fun ω i ↦ f i ω) μ = Measure.π fun i ↦ Measure.map (f i) μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {Ω : Type} {ι : Type} {_mΩ : MeasurableSpace Ω} {μ : Measure Ω} [Fintype ι] {β : ι → Type} {m : (i : ι) → MeasurableSpace (β i)} {f : (i : ι) → Ω → β i}, (∀ (i : ι), AEMeasurable (f i) μ) → ProbabilityTheory.iIndepFun f μ → Measure.map (fun ω i ↦ f i ω) μ = Measure.pi fun i ↦ Measure.map (f i) μ',
    hint: {
      zh: '在可测矩形上验证两个测度相等，再用测度唯一性。',
      en: 'Compare the measures on measurable rectangles and use uniqueness.',
    },
  },
  // Copyright (c) 2025 Etienne Marion. All rights reserved. Authors: Etienne Marion
  {
    id: 'P900461',
    source: 'Mathlib · Probability.Independence.InfinitePi:46',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '无穷独立族的乘积分布', en: 'Product laws for infinite independent families' },
    description: {
      zh: '设 ι : Type，Ω : Type，mΩ : MeasurableSpace Ω，P : Measure Ω，𝓧 : ι → Type，m𝓧 : (i : ι) → MeasurableSpace (𝓧 i)，X : (i : ι) → Ω → 𝓧 i。已知 AEMeasurable (fun ω i ↦ X i ω) P，ProbabilityTheory.iIndepFun X P。证明 Measure.map (fun ω i ↦ X i ω) P = Measure.infinitePi fun i ↦ Measure.map (X i) P。',
      en: 'Given ι : Type and Ω : Type and mΩ : MeasurableSpace Ω and P : Measure Ω and 𝓧 : ι → Type and m𝓧 : (i : ι) → MeasurableSpace (𝓧 i) and X : (i : ι) → Ω → 𝓧 i, assume AEMeasurable (fun ω i ↦ X i ω) P and ProbabilityTheory.iIndepFun X P. Prove that Measure.map (fun ω i ↦ X i ω) P = Measure.infinitePi fun i ↦ Measure.map (X i) P.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {ι : Type} {Ω : Type} {mΩ : MeasurableSpace Ω} {P : Measure Ω} {𝓧 : ι → Type} {m𝓧 : (i : ι) → MeasurableSpace (𝓧 i)} {X : (i : ι) → Ω → 𝓧 i}, AEMeasurable (fun ω i ↦ X i ω) P → ProbabilityTheory.iIndepFun X P → Measure.map (fun ω i ↦ X i ω) P = Measure.infinitePi fun i ↦ Measure.map (X i) P',
    hint: {
      zh: '先检验只依赖有限个坐标的柱集。',
      en: 'Start with cylinder sets depending on finitely many coordinates.',
    },
  },
  // Copyright (c) 2022 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900462',
    source: 'Mathlib · Probability.Martingale.Centering:176',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '离散过程的鞅部分', en: 'The martingale part of a discrete process' },
    description: {
      zh: '设 Ω : Type，E : Type，m0 : MeasurableSpace Ω，μ : Measure Ω，[NormedAddCommGroup E]，[NormedSpace ℝ E]，f : ℕ → Ω → E，ℱ : Filtration ℕ m0，[CompleteSpace E]。已知 StronglyAdapted ℱ f，∀ (n : ℕ), Integrable (f n) μ。证明 ∀ [SigmaFiniteFiltration μ ℱ], Martingale (martingalePart f ℱ μ) ℱ μ。',
      en: 'Given Ω : Type and E : Type and m0 : MeasurableSpace Ω and μ : Measure Ω and [NormedAddCommGroup E] and [NormedSpace ℝ E] and f : ℕ → Ω → E and ℱ : Filtration ℕ m0 and [CompleteSpace E], assume StronglyAdapted ℱ f and ∀ (n : ℕ), Integrable (f n) μ. Prove ∀ [SigmaFiniteFiltration μ ℱ], Martingale (martingalePart f ℱ μ) ℱ μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {Ω : Type} {E : Type} {m0 : MeasurableSpace Ω} {μ : Measure Ω} [NormedAddCommGroup E] [NormedSpace ℝ E] {f : ℕ → Ω → E} {ℱ : Filtration ℕ m0} [CompleteSpace E], StronglyAdapted ℱ f → (∀ (n : ℕ), Integrable (f n) μ) → ∀ [SigmaFiniteFiltration μ ℱ], Martingale (martingalePart f ℱ μ) ℱ μ',
    hint: {
      zh: '从每步增量中减去给定上一步信息的条件期望。',
      en: 'Subtract the conditional mean of each increment given the preceding information.',
    },
  },
  // Copyright (c) 2022 Kexing Ying. All rights reserved. Authors: Kexing Ying
  {
    id: 'P900463',
    source: 'Mathlib · Probability.Martingale.OptionalStopping:96',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '停止后的下鞅', en: 'Stopping a submartingale' },
    description: {
      zh: '设 Ω : Type，m0 : MeasurableSpace Ω，μ : Measure Ω，𝒢 : Filtration ℕ m0，f : ℕ → Ω → ℝ，τ : Ω → WithTop ℕ，[SigmaFiniteFiltration μ 𝒢]。已知 Submartingale f 𝒢 μ，IsStoppingTime 𝒢 τ。证明 Submartingale (stoppedProcess f τ) 𝒢 μ。',
      en: 'Given Ω : Type and m0 : MeasurableSpace Ω and μ : Measure Ω and 𝒢 : Filtration ℕ m0 and f : ℕ → Ω → ℝ and τ : Ω → WithTop ℕ and [SigmaFiniteFiltration μ 𝒢], assume Submartingale f 𝒢 μ and IsStoppingTime 𝒢 τ. Prove that Submartingale (stoppedProcess f τ) 𝒢 μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {Ω : Type} {m0 : MeasurableSpace Ω} {μ : Measure Ω} {𝒢 : Filtration ℕ m0} {f : ℕ → Ω → ℝ} {τ : Ω → WithTop ℕ} [SigmaFiniteFiltration μ 𝒢], Submartingale f 𝒢 μ → IsStoppingTime 𝒢 τ → Submartingale (stoppedProcess f τ) 𝒢 μ',
    hint: {
      zh: '把停止过程的相邻差写为原增量乘以尚未停止事件的示性函数。',
      en: 'Express each stopped increment using the indicator of the event that stopping has not yet occurred.',
    },
  },
  // Copyright (c) 2022 Kexing Ying. All rights reserved. Authors: Kexing Ying
  {
    id: 'P900464',
    source: 'Mathlib · Probability.Martingale.Upcrossing:392',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '上穿策略的积分界', en: 'An integral bound for the upcrossing strategy' },
    description: {
      zh: '设 Ω : Type，m0 : MeasurableSpace Ω，μ : Measure Ω，a, b ∈ ℝ，f : ℕ → Ω → ℝ，N, n ∈ ℕ，ℱ : Filtration ℕ m0，[IsFiniteMeasure μ]。已知 Submartingale f ℱ μ。证明 ∫ (x : Ω), (∑ k ∈ Finset.range n, upcrossingStrat a b f N k·(f (k + 1) − f k)) x ∂μ ≤ ∫ (x : Ω), f n x ∂μ − ∫ (x : Ω), f 0 x ∂μ。',
      en: 'Given Ω : Type and m0 : MeasurableSpace Ω and μ : Measure Ω and a, b ∈ ℝ and f : ℕ → Ω → ℝ and N, n ∈ ℕ and ℱ : Filtration ℕ m0 and [IsFiniteMeasure μ], assume Submartingale f ℱ μ. Prove that ∫ (x : Ω), (∑ k ∈ Finset.range n, upcrossingStrat a b f N k·(f (k + 1) − f k)) x ∂μ ≤ ∫ (x : Ω), f n x ∂μ − ∫ (x : Ω), f 0 x ∂μ.',
    },
    prelude: `open MeasureTheory Finset
open scoped Pointwise Classical`,
    statement:
      '∀ {Ω : Type} {m0 : MeasurableSpace Ω} {μ : Measure Ω} {a b : ℝ} {f : ℕ → Ω → ℝ} {N n : ℕ} {ℱ : Filtration ℕ m0} [IsFiniteMeasure μ], Submartingale f ℱ μ → ∫ (x : Ω), (∑ k ∈ Finset.range n, upcrossingStrat a b f N k * (f (k + 1) - f k)) x ∂μ ≤ ∫ (x : Ω), f n x ∂μ - ∫ (x : Ω), f 0 x ∂μ',
    hint: {
      zh: '将策略收益按时间拆开，逐步用条件期望比较。',
      en: 'Split the gains by time and compare each term with conditional expectation.',
    },
  },
  // Copyright (c) 2025 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900465',
    source: 'Mathlib · Probability.Moments.ComplexMGF:205',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '复矩母函数的高阶导数', en: 'Higher derivatives of a complex MGF' },
    description: {
      zh: '设 Ω : Type，m : MeasurableSpace Ω，X : Ω → ℝ，μ : Measure Ω，z ∈ ℂ。已知 z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ)。证明 ∀ (n : ℕ), HasDerivAt (iteratedDeriv n (ProbabilityTheory.complexMGF X μ)) (∫ (x : Ω), (fun ω ↦ ↑(X ω)^(n + 1)·Complex.exp (z·↑(X ω))) x ∂μ) z。',
      en: 'Given Ω : Type and m : MeasurableSpace Ω and X : Ω → ℝ and μ : Measure Ω and z ∈ ℂ, assume z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ). Prove ∀ (n : ℕ), HasDerivAt (iteratedDeriv n (ProbabilityTheory.complexMGF X μ)) (∫ (x : Ω), (fun ω ↦ ↑(X ω)^(n + 1)·Complex.exp (z·↑(X ω))) x ∂μ) z.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {Ω : Type} {m : MeasurableSpace Ω} {X : Ω → ℝ} {μ : Measure Ω} {z : ℂ}, z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ) → ∀ (n : ℕ), HasDerivAt (iteratedDeriv n (ProbabilityTheory.complexMGF X μ)) (∫ (x : Ω), (fun ω ↦ ↑(X ω) ^ (n + 1) * Complex.exp (z * ↑(X ω))) x ∂μ) z',
    hint: {
      zh: '在收敛域内部先找一个可积的指数控制函数，再在积分号下求导。',
      en: 'Obtain an integrable exponential majorant in the interior and differentiate under the integral.',
    },
  },
  // Copyright (c) 2025 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900466',
    source: 'Mathlib · Probability.Moments.ComplexMGF:273',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '由实矩母函数确定复矩母函数', en: 'Recovering a complex MGF from its real values' },
    description: {
      zh: "设 Ω : Type，m : MeasurableSpace Ω，X : Ω → ℝ，μ : Measure Ω，Ω' : Type，mΩ' : MeasurableSpace Ω'，Y : Ω' → ℝ，μ' : Measure Ω'。已知 ProbabilityTheory.mgf X μ = ProbabilityTheory.mgf Y μ'，μ = 0 ↔ μ' = 0。证明 EqOn (ProbabilityTheory.complexMGF X μ) (ProbabilityTheory.complexMGF Y μ') {z | z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ)}。",
      en: "Given Ω : Type and m : MeasurableSpace Ω and X : Ω → ℝ and μ : Measure Ω and Ω' : Type and mΩ' : MeasurableSpace Ω' and Y : Ω' → ℝ and μ' : Measure Ω', assume ProbabilityTheory.mgf X μ = ProbabilityTheory.mgf Y μ' and μ = 0 ↔ μ' = 0. Prove that EqOn (ProbabilityTheory.complexMGF X μ) (ProbabilityTheory.complexMGF Y μ') {z | z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ)}.",
    },
    prelude: `open Set MeasureTheory
open scoped Classical`,
    statement:
      "∀ {Ω : Type} {m : MeasurableSpace Ω} {X : Ω → ℝ} {μ : Measure Ω} {Ω' : Type} {mΩ' : MeasurableSpace Ω'} {Y : Ω' → ℝ} {μ' : Measure Ω'}, ProbabilityTheory.mgf X μ = ProbabilityTheory.mgf Y μ' → (μ = 0 ↔ μ' = 0) → EqOn (ProbabilityTheory.complexMGF X μ) (ProbabilityTheory.complexMGF Y μ') {z | z.re ∈ interior (ProbabilityTheory.integrableExpSet X μ)}",
    hint: {
      zh: '在收敛带内部验证解析性，再应用恒等定理。',
      en: 'Verify analyticity inside the convergence strip and use the identity theorem.',
    },
  },
  // Copyright (c) 2025 Rémy Degenne. All rights reserved. Authors: Rémy Degenne, Etienne Marion
  {
    id: 'P900467',
    source: 'Mathlib · Probability.Moments.CovarianceBilin:125',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '平移不改变协方差双线性型', en: 'Translation invariance of the covariance form' },
    description: {
      zh: '设 E : Type，[NormedAddCommGroup E]，[InnerProductSpace ℝ E]，[MeasurableSpace E]，[BorelSpace E]，μ : Measure E，[CompleteSpace E]，[IsProbabilityMeasure μ]，c : E。证明 ProbabilityTheory.covarianceBilin (Measure.map (fun x ↦ c + x) μ) = ProbabilityTheory.covarianceBilin μ。',
      en: 'Given E : Type and [NormedAddCommGroup E] and [InnerProductSpace ℝ E] and [MeasurableSpace E] and [BorelSpace E] and μ : Measure E and [CompleteSpace E] and [IsProbabilityMeasure μ] and c : E, prove that ProbabilityTheory.covarianceBilin (Measure.map (fun x ↦ c + x) μ) = ProbabilityTheory.covarianceBilin μ.',
    },
    prelude: `open MeasureTheory
open scoped Pointwise`,
    statement:
      '∀ {E : Type} [NormedAddCommGroup E] [InnerProductSpace ℝ E] [MeasurableSpace E] [BorelSpace E] {μ : Measure E} [CompleteSpace E] [IsProbabilityMeasure μ] (c : E), ProbabilityTheory.covarianceBilin (Measure.map (fun x ↦ c + x) μ) = ProbabilityTheory.covarianceBilin μ',
    hint: {
      zh: '把平移后的均值也展开，观察中心化时常量怎样消去。',
      en: 'Expand the translated mean and cancel the shift in each centered factor.',
    },
  },
  // Copyright (c) 2024 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900468',
    source: 'Mathlib · Probability.Moments.IntegrableExpMul:120',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '指数可积参数集的凸性', en: 'Convexity of the exponential integrability domain' },
    description: {
      zh: '设 Ω : Type，m : MeasurableSpace Ω，X : Ω → ℝ，μ : Measure Ω。证明 Convex ℝ (ProbabilityTheory.integrableExpSet X μ)。',
      en: 'Given Ω : Type and m : MeasurableSpace Ω and X : Ω → ℝ and μ : Measure Ω, prove that Convex ℝ (ProbabilityTheory.integrableExpSet X μ).',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {Ω : Type} {m : MeasurableSpace Ω} {X : Ω → ℝ} {μ : Measure Ω}, Convex ℝ (ProbabilityTheory.integrableExpSet X μ)',
    hint: {
      zh: '把中间参数的指数写成端点指数的加权几何平均。',
      en: 'Write the intermediate exponential as a weighted geometric mean of the endpoint exponentials.',
    },
  },
  // Copyright (c) 2025 Rémy Degenne. All rights reserved. Authors: Rémy Degenne
  {
    id: 'P900469',
    source: 'Mathlib · Probability.Moments.SubGaussian:726',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '独立次高斯变量之和', en: 'Adding independent sub-Gaussian variables' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，μ : Measure Ω，X Y : Ω → ℝ，cX cY : ℝ≥0。已知 ProbabilityTheory.HasSubgaussianMGF X cX μ，ProbabilityTheory.HasSubgaussianMGF Y cY μ，ProbabilityTheory.IndepFun X Y μ。证明 ProbabilityTheory.HasSubgaussianMGF (fun ω ↦ X ω + Y ω) (cX + cY) μ。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and μ : Measure Ω and X Y : Ω → ℝ and cX cY : ℝ≥0, assume ProbabilityTheory.HasSubgaussianMGF X cX μ and ProbabilityTheory.HasSubgaussianMGF Y cY μ and ProbabilityTheory.IndepFun X Y μ. Prove that ProbabilityTheory.HasSubgaussianMGF (fun ω ↦ X ω + Y ω) (cX + cY) μ.',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {μ : Measure Ω} {X Y : Ω → ℝ} {cX cY : ℝ≥0}, ProbabilityTheory.HasSubgaussianMGF X cX μ → ProbabilityTheory.HasSubgaussianMGF Y cY μ → ProbabilityTheory.IndepFun X Y μ → ProbabilityTheory.HasSubgaussianMGF (fun ω ↦ X ω + Y ω) (cX + cY) μ',
    hint: {
      zh: '利用独立性分解矩母函数，再把指数上界相乘。',
      en: 'Factor the MGF using independence and multiply the exponential bounds.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Kexing Ying
  {
    id: 'P900470',
    source: 'Mathlib · Probability.Moments.Variance:172',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '零方差推出几乎处处常值', en: 'Zero variance forces almost-sure constancy' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，X : Ω → ℝ，μ : Measure Ω，[IsFiniteMeasure μ]。已知 MemLp X 2 μ，ProbabilityTheory.variance X μ = 0。证明 ∀ᵐ (ω : Ω) ∂μ, X ω = ∫ (x : Ω), X x ∂μ。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and X : Ω → ℝ and μ : Measure Ω and [IsFiniteMeasure μ], assume MemLp X 2 μ and ProbabilityTheory.variance X μ = 0. Prove ∀ᵐ (ω : Ω) ∂μ, X ω = ∫ (x : Ω), X x ∂μ.',
    },
    prelude: 'open MeasureTheory',
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {X : Ω → ℝ} {μ : Measure Ω} [IsFiniteMeasure μ], MemLp X 2 μ → ProbabilityTheory.variance X μ = 0 → ∀ᵐ (ω : Ω) ∂μ, X ω = ∫ (x : Ω), X x ∂μ',
    hint: {
      zh: '将方差表示为非负函数的积分，考察积分为零的条件。',
      en: 'Write variance as the integral of a nonnegative function and use the zero-integral criterion.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Kexing Ying
  {
    id: 'P900471',
    source: 'Mathlib · Probability.Moments.Variance:368',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '方差的二阶矩上界', en: 'Bounding variance by a second moment' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，μ : Measure Ω，[IsProbabilityMeasure μ]，X : Ω → ℝ。已知 AEStronglyMeasurable X μ。证明 ProbabilityTheory.variance X μ ≤ ∫ (x : Ω), (X²) x ∂μ。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and μ : Measure Ω and [IsProbabilityMeasure μ] and X : Ω → ℝ, assume AEStronglyMeasurable X μ. Prove that ProbabilityTheory.variance X μ ≤ ∫ (x : Ω), (X²) x ∂μ.',
    },
    prelude: 'open MeasureTheory Polynomial',
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {μ : Measure Ω} [IsProbabilityMeasure μ] {X : Ω → ℝ}, AEStronglyMeasurable X μ → ProbabilityTheory.variance X μ ≤ ∫ (x : Ω), (X ^ 2) x ∂μ',
    hint: {
      zh: '先按平方可积性分类，在可积情形展开中心化平方。',
      en: 'Separate square-integrability cases and expand the centered square in the integrable case.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Kexing Ying
  {
    id: 'P900472',
    source: 'Mathlib · Probability.Moments.Variance:404',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '切比雪夫概率不等式', en: 'Chebyshev’s probability inequality' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，μ : Measure Ω，X : Ω → ℝ。已知 AEStronglyMeasurable X μ。证明 ∀ {c : ℝ≥0}, c ≠ 0 → μ {ω | ↑c ≤ |X ω − ∫ (x : Ω), X x ∂μ|} ≤ ProbabilityTheory.evariance X μ/↑c²。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and μ : Measure Ω and X : Ω → ℝ, assume AEStronglyMeasurable X μ. Prove ∀ {c : ℝ≥0}, c ≠ 0 → μ {ω | ↑c ≤ |X ω − ∫ (x : Ω), X x ∂μ|} ≤ ProbabilityTheory.evariance X μ/↑c².',
    },
    prelude: `open MeasureTheory
open scoped NNReal ENNReal Pointwise`,
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {μ : Measure Ω} {X : Ω → ℝ}, AEStronglyMeasurable X μ → ∀ {c : ℝ≥0}, c ≠ 0 → μ {ω | ↑c ≤ |X ω - ∫ (x : Ω), X x ∂μ|} ≤ ProbabilityTheory.evariance X μ / ↑c ^ 2',
    hint: {
      zh: '对中心化变量绝对值的平方使用马尔可夫不等式。',
      en: 'Apply Markov’s inequality to the squared absolute deviation from the mean.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel, Kexing Ying
  {
    id: 'P900473',
    source: 'Mathlib · Probability.Moments.Variance:488',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '有界随机变量的巴蒂亚–戴维斯界', en: 'The Bhatia–Davis bound on variance' },
    description: {
      zh: '设 Ω : Type，mΩ : MeasurableSpace Ω，μ : Measure Ω，[IsProbabilityMeasure μ]，a, b ∈ ℝ，X : Ω → ℝ。已知 ∀ᵐ (ω : Ω) ∂μ, X ω ∈ [a, b]，AEMeasurable X μ。证明 ProbabilityTheory.variance X μ ≤ (b − ∫ (x : Ω), X x ∂μ)·(∫ (x : Ω), X x ∂μ − a)。',
      en: 'Given Ω : Type and mΩ : MeasurableSpace Ω and μ : Measure Ω and [IsProbabilityMeasure μ] and a, b ∈ ℝ and X : Ω → ℝ, assume ∀ᵐ (ω : Ω) ∂μ, X ω ∈ [a, b] and AEMeasurable X μ. Prove that ProbabilityTheory.variance X μ ≤ (b − ∫ (x : Ω), X x ∂μ)·(∫ (x : Ω), X x ∂μ − a).',
    },
    prelude: `open MeasureTheory
open scoped Pointwise Classical`,
    statement:
      '∀ {Ω : Type} {mΩ : MeasurableSpace Ω} {μ : Measure Ω} [IsProbabilityMeasure μ] {a b : ℝ} {X : Ω → ℝ}, (∀ᵐ (ω : Ω) ∂μ, X ω ∈ Set.Icc a b) → AEMeasurable X μ → ProbabilityTheory.variance X μ ≤ (b - ∫ (x : Ω), X x ∂μ) * (∫ (x : Ω), X x ∂μ - a)',
    hint: {
      zh: '将 (b−X)(X−a) 的非负性取期望并展开。',
      en: 'Take expectations in the nonnegative product (b−X)(X−a) and expand.',
    },
  },
  // Copyright (c) 2023 Joachim Breitner. All rights reserved. Authors: Joachim Breitner
  {
    id: 'P900474',
    source: 'Mathlib · Probability.ProbabilityMassFunction.Integrals:33',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '离散概率测度下的积分级数', en: 'A series formula for integrals against a PMF' },
    description: {
      zh: "设 α : Type，[MeasurableSpace α]，[MeasurableSingletonClass α]，E : Type，[NormedAddCommGroup E]，[NormedSpace ℝ E]，[CompleteSpace E]，p : PMF α，f : α → E。已知 Integrable f p.toMeasure。证明 ∫ (a : α), f a ∂p.toMeasure = ∑' (a : α), (p a).toReal • f a。",
      en: "Given α : Type and [MeasurableSpace α] and [MeasurableSingletonClass α] and E : Type and [NormedAddCommGroup E] and [NormedSpace ℝ E] and [CompleteSpace E] and p : PMF α and f : α → E, assume Integrable f p.toMeasure. Prove that ∫ (a : α), f a ∂p.toMeasure = ∑' (a : α), (p a).toReal • f a.",
    },
    prelude: `open MeasureTheory Finset
open scoped Pointwise Classical`,
    statement:
      "∀ {α : Type} [MeasurableSpace α] [MeasurableSingletonClass α] {E : Type} [NormedAddCommGroup E] [NormedSpace ℝ E] [CompleteSpace E] (p : PMF α) (f : α → E), Integrable f p.toMeasure → ∫ (a : α), f a ∂p.toMeasure = ∑' (a : α), (p a).toReal • f a",
    hint: {
      zh: '先限制到概率质量函数的可数支集，再按单点分解积分。',
      en: 'Restrict to the countable support and decompose the integral into singleton contributions.',
    },
  },
  // Copyright (c) 2025 Etienne Marion. All rights reserved. Authors: Etienne Marion
  {
    id: 'P900475',
    source: 'Mathlib · Probability.ProductMeasure:485',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '可数坐标矩形的乘积测度', en: 'Product measure of a countable rectangle' },
    description: {
      zh: "设 ι : Type，X : ι → Type，mX : (i : ι) → MeasurableSpace (X i)，μ : (i : ι) → Measure (X i)，[hμ : ∀ (i : ι), IsProbabilityMeasure (μ i)]，s : Set ι。已知 Countable ↑s。证明 ∀ {t : (i : ι) → Set (X i)}, (∀ i ∈ s, MeasurableSet (t i)) → (Measure.infinitePi μ) (s.π t) = ∏' (i : ↑s), (μ ↑i) (t ↑i)。",
      en: "Given ι : Type and X : ι → Type and mX : (i : ι) → MeasurableSpace (X i) and μ : (i : ι) → Measure (X i) and [hμ : ∀ (i : ι), IsProbabilityMeasure (μ i)] and s : Set ι, assume Countable ↑s. Prove ∀ {t : (i : ι) → Set (X i)}, (∀ i ∈ s, MeasurableSet (t i)) → (Measure.infinitePi μ) (s.π t) = ∏' (i : ↑s), (μ ↑i) (t ↑i).",
    },
    prelude: `open MeasureTheory Finset
open scoped Classical`,
    statement:
      "∀ {ι : Type} {X : ι → Type} {mX : (i : ι) → MeasurableSpace (X i)} (μ : (i : ι) → Measure (X i)) [hμ : ∀ (i : ι), IsProbabilityMeasure (μ i)] {s : Set ι}, Countable ↑s → ∀ {t : (i : ι) → Set (X i)}, (∀ i ∈ s, MeasurableSet (t i)) → (Measure.infinitePi μ) (s.pi t) = ∏' (i : ↑s), (μ ↑i) (t ↑i)",
    hint: {
      zh: '用越来越多的有限坐标限制逼近柱集，再用测度的上连续性。',
      en: 'Impose increasing finite coordinate constraints and use continuity of measure from above.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900476',
    source: 'Mathlib · Probability.StrongLaw:194',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '截断期望收敛到原期望', en: 'Convergence of truncated expectations' },
    description: {
      zh: '设 α : Type，m : MeasurableSpace α，μ : Measure α，f : α → ℝ。已知 Integrable f μ。证明 Tendsto (fun A ↦ ∫ (x : α), ProbabilityTheory.truncation f A x ∂μ) atTop (𝓝 (∫ (x : α), f x ∂μ))。',
      en: 'Given α : Type and m : MeasurableSpace α and μ : Measure α and f : α → ℝ, assume Integrable f μ. Prove that Tendsto (fun A ↦ ∫ (x : α), ProbabilityTheory.truncation f A x ∂μ) atTop (𝓝 (∫ (x : α), f x ∂μ)).',
    },
    prelude: 'open Filter Topology MeasureTheory',
    statement:
      '∀ {α : Type} {m : MeasurableSpace α} {μ : Measure α} {f : α → ℝ}, Integrable f μ → Tendsto (fun A ↦ ∫ (x : α), ProbabilityTheory.truncation f A x ∂μ) atTop (𝓝 (∫ (x : α), f x ∂μ))',
    hint: {
      zh: '逐点验证截断收敛，并以原函数的范数为控制函数。',
      en: 'Check pointwise convergence and dominate the truncations by the original norm.',
    },
  },
  // Copyright (c) 2022 Sébastien Gouëzel. All rights reserved. Authors: Sébastien Gouëzel
  {
    id: 'P900477',
    source: 'Mathlib · Probability.StrongLaw:601',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '实随机变量的强大数定律', en: 'The strong law of large numbers for real variables' },
    description: {
      zh: '设 Ω : Type，m : MeasurableSpace Ω，μ : Measure Ω，X : ℕ → Ω → ℝ。已知 Integrable (X 0) μ，Pairwise (Function.onFun (fun x1 x2 ↦ ProbabilityTheory.IndepFun x1 x2 μ) X)，∀ (i : ℕ), ProbabilityTheory.IdentDistrib (X i) (X 0) μ μ。证明 ∀ᵐ (ω : Ω) ∂μ, Tendsto (fun n ↦ (∑ i ∈ Finset.range n, X i ω)/↑n) atTop (𝓝 (∫ (x : Ω), X 0 x ∂μ))。',
      en: 'Given Ω : Type and m : MeasurableSpace Ω and μ : Measure Ω and X : ℕ → Ω → ℝ, assume Integrable (X 0) μ and Pairwise (Function.onFun (fun x1 x2 ↦ ProbabilityTheory.IndepFun x1 x2 μ) X) and ∀ (i : ℕ), ProbabilityTheory.IdentDistrib (X i) (X 0) μ μ. Prove ∀ᵐ (ω : Ω) ∂μ, Tendsto (fun n ↦ (∑ i ∈ Finset.range n, X i ω)/↑n) atTop (𝓝 (∫ (x : Ω), X 0 x ∂μ)).',
    },
    prelude: `open Filter Topology Set MeasureTheory Finset
open scoped Classical`,
    statement:
      '∀ {Ω : Type} {m : MeasurableSpace Ω} {μ : Measure Ω} (X : ℕ → Ω → ℝ), Integrable (X 0) μ → Pairwise (Function.onFun (fun x1 x2 ↦ ProbabilityTheory.IndepFun x1 x2 μ) X) → (∀ (i : ℕ), ProbabilityTheory.IdentDistrib (X i) (X 0) μ μ) → ∀ᵐ (ω : Ω) ∂μ, Tendsto (fun n ↦ (∑ i ∈ Finset.range n, X i ω) / ↑n) atTop (𝓝 (∫ (x : Ω), X 0 x ∂μ))',
    hint: {
      zh: '用截断分离大偏差项，再沿子列控制中心化和。',
      en: 'Truncate to isolate large values and control the centered sums along subsequences.',
    },
  },
  // Copyright (c) 2020 Aaron Anderson. All rights reserved. Authors: Aaron Anderson
  {
    id: 'P900478',
    source: 'Mathlib · RingTheory.Polynomial.GaussLemma:148',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '分式域上的多项式不可约性', en: 'Polynomial irreducibility over the fraction field' },
    description: {
      zh: '设 R : Type，[CommRing R]，K : Type，[Field K]，[Algebra R K]，[IsFractionRing R K]，[IsIntegrallyClosed R]，p : R[X]。已知 p.Monic。证明 Irreducible p ↔ Irreducible (Polynomial.map (algebraMap R K) p)。',
      en: 'Given R : Type and [CommRing R] and K : Type and [Field K] and [Algebra R K] and [IsFractionRing R K] and [IsIntegrallyClosed R] and p : R[X], assume p.Monic. Prove that Irreducible p ↔ Irreducible (Polynomial.map (algebraMap R K) p).',
    },
    prelude: 'open Polynomial',
    statement:
      '∀ {R : Type} [CommRing R] {K : Type} [Field K] [Algebra R K] [IsFractionRing R K] [IsIntegrallyClosed R] {p : R[X]}, p.Monic → (Irreducible p ↔ Irreducible (Polynomial.map (algebraMap R K) p))',
    hint: {
      zh: '将分式域中的因式归一化为首一因式，追踪系数的整性。',
      en: 'Normalize factors over the fraction field to monic ones and track their integral coefficients.',
    },
  },
  // Copyright (c) 2025 Kenny Lau. All rights reserved. Authors: Kenny Lau, Anne Baanen, Andrew Yang
  {
    id: 'P900479',
    source: 'Mathlib · RingTheory.Polynomial.Resultant.Basic:153',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '交换多项式后的结式符号', en: 'The sign of the resultant under exchange' },
    description: {
      zh: '设 R : Type，[CommRing R]，f g : R[X]，m, n ∈ ℕ。证明 f.resultant g m n = (-1)^(m·n)·g.resultant f n m。',
      en: 'Given R : Type and [CommRing R] and f g : R[X] and m, n ∈ ℕ, prove that f.resultant g m n = (-1)^(m·n)·g.resultant f n m.',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] (f g : R[X]) (m n : ℕ), f.resultant g m n = (-1) ^ (m * n) * g.resultant f n m',
    hint: {
      zh: '交换西尔维斯特矩阵的两组行并计算置换符号。',
      en: 'Swap the two blocks of the Sylvester matrix and compute the permutation sign.',
    },
  },
  // Copyright (c) 2025 Kenny Lau. All rights reserved. Authors: Kenny Lau, Anne Baanen, Andrew Yang
  {
    id: 'P900480',
    source: 'Mathlib · RingTheory.Polynomial.Resultant.Basic:375',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '线性多项式的结式与求值', en: 'Resultants against a linear factor' },
    description: {
      zh: '设 R : Type，[CommRing R]，g : R[X]，n ∈ ℕ，r : R。已知 g.natDegree ≤ n。证明 (X − C r).resultant g 1 n = eval r g。',
      en: 'Given R : Type and [CommRing R] and g : R[X] and n ∈ ℕ and r : R, assume g.natDegree ≤ n. Prove that (X − C r).resultant g 1 n = eval r g.',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] (g : R[X]) (n : ℕ) (r : R), g.natDegree ≤ n → (X - C r).resultant g 1 n = eval r g',
    hint: {
      zh: '先除以 X−r，再证明结式只取决于对应的余式。',
      en: 'Divide by X−r and show that only the remainder contributes to the resultant.',
    },
  },
  // Copyright (c) 2025 Kenny Lau. All rights reserved. Authors: Kenny Lau, Anne Baanen, Andrew Yang
  {
    id: 'P900481',
    source: 'Mathlib · RingTheory.Polynomial.Resultant.Basic:478',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '分裂多项式的结式乘积公式', en: 'The resultant product formula for split polynomials' },
    description: {
      zh: '设 R : Type，[CommRing R]，[IsDomain R]，f g : R[X]，n ∈ ℕ。已知 g.natDegree ≤ n，f.Splits。证明 f.resultant g f.natDegree n = f.leadingCoeff^n·(Multiset.map (fun x ↦ eval x g) f.roots).prod。',
      en: 'Given R : Type and [CommRing R] and [IsDomain R] and f g : R[X] and n ∈ ℕ, assume g.natDegree ≤ n and f.Splits. Prove that f.resultant g f.natDegree n = f.leadingCoeff^n·(Multiset.map (fun x ↦ eval x g) f.roots).prod.',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] [IsDomain R] (f g : R[X]) (n : ℕ), g.natDegree ≤ n → f.Splits → f.resultant g f.natDegree n = f.leadingCoeff ^ n * (Multiset.map (fun x ↦ eval x g) f.roots).prod',
    hint: {
      zh: '把分裂多项式分解成首项系数和线性因子的乘积。',
      en: 'Separate the leading coefficient and factor the split polynomial into linear terms.',
    },
  },
  // Copyright (c) 2025 Kenny Lau. All rights reserved. Authors: Kenny Lau, Anne Baanen, Andrew Yang
  {
    id: 'P900482',
    source: 'Mathlib · RingTheory.Polynomial.Resultant.Basic:555',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '结式对乘积的分解', en: 'Multiplicativity of the resultant' },
    description: {
      zh: '设 R : Type，[CommRing R]，f g₁ g₂ : R[X]，m ∈ ℕ。已知 f.natDegree ≤ m。证明 f.resultant (g₁·g₂) m (g₁.natDegree + g₂.natDegree) = f.resultant g₁ m·f.resultant g₂ m。',
      en: 'Given R : Type and [CommRing R] and f g₁ g₂ : R[X] and m ∈ ℕ, assume f.natDegree ≤ m. Prove that f.resultant (g₁·g₂) m (g₁.natDegree + g₂.natDegree) = f.resultant g₁ m·f.resultant g₂ m.',
    },
    prelude: `open Polynomial
open scoped Pointwise`,
    statement:
      '∀ {R : Type} [CommRing R] (f g₁ g₂ : R[X]) (m : ℕ), f.natDegree ≤ m → f.resultant (g₁ * g₂) m (g₁.natDegree + g₂.natDegree) = f.resultant g₁ m * f.resultant g₂ m',
    hint: {
      zh: '把乘法诱导的线性映射分解，逐步追踪行列式。',
      en: 'Factor the linear maps induced by multiplication and track their determinants.',
    },
  },
  // Copyright (c) 2020 Hanting Zhang. All rights reserved. Authors: Hanting Zhang
  {
    id: 'P900483',
    source: 'Mathlib · RingTheory.Polynomial.Vieta:43',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '线性因子展开与初等对称多项式', en: 'Linear factors and elementary symmetric polynomials' },
    description: {
      zh: '设 R : Type，[CommSemiring R]，s : Multiset R。证明 (Multiset.map (fun r ↦ X + C r) s).prod = ∑ j ∈ Finset.range (s.card + 1), C (s.esymm j)·X^(s.card − j)。',
      en: 'Given R : Type and [CommSemiring R] and s : Multiset R, prove that (Multiset.map (fun r ↦ X + C r) s).prod = ∑ j ∈ Finset.range (s.card + 1), C (s.esymm j)·X^(s.card − j).',
    },
    prelude: `open Finset Polynomial
open scoped Pointwise Classical`,
    statement:
      '∀ {R : Type} [CommSemiring R] (s : Multiset R), (Multiset.map (fun r ↦ X + C r) s).prod = ∑ j ∈ Finset.range (s.card + 1), C (s.esymm j) * X ^ (s.card - j)',
    hint: {
      zh: '对多重集归纳，添加一个因子时区分是否取它的常数项。',
      en: 'Induct on the multiset, splitting on whether the new constant term is used.',
    },
  },
];
