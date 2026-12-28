import type { PracticeProblem } from './communityTypes';

export const practiceTopics = {
  algebra: { zh: '代数', en: 'Algebra' },
  numbertheory: { zh: '数论', en: 'Number theory' },
  combinatorics: { zh: '组合数学', en: 'Combinatorics' },
  sequences: { zh: '数列与复数', en: 'Sequences and complex numbers' },
  functions: { zh: '函数方程与不等式', en: 'Functional equations and inequalities' },
  inequalities: { zh: '不等式与最优化', en: 'Inequalities and optimization' },
};

// Adapted Lean statements, Apache 2.0 (LICENSES/Apache-2.0.txt). The contest label identifies
// the source file. Keep reference proofs and Archive imports out of the exercise environment.
// https://github.com/leanprover-community/mathlib4/tree/58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf/Archive/Imo
// https://github.com/trishullab/PutnamBench/tree/13d042960189f55d748048317c24064a0e2215ea/lean4/src
export const competitionPractice: PracticeProblem[] = [
  {
    id: 'P061',
    source: 'Putnam 1993 A2',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.sequences,
    title: { zh: '从二次关系恢复线性递推', en: 'Recovering a linear recurrence' },
    description: {
      zh: '实数列 x₀, x₁, … 的每一项都非零，对 n ≥ 1 有 xₙ² − xₙ₋₁xₙ₊₁ = 1。证明存在与 n 无关的实数 a，使 xₙ₊₁ = a xₙ − xₙ₋₁ 对每个 n ≥ 1 成立。',
      en: 'Every term of the real sequence x₀, x₁, … is nonzero and xₙ² − xₙ₋₁xₙ₊₁ = 1 for n ≥ 1. Prove that a single real constant a satisfies xₙ₊₁ = a xₙ − xₙ₋₁ for every n ≥ 1.',
    },
    statement: `∀ x : ℕ → ℝ, (∀ n, x n ≠ 0) →
  (∀ n, x (n + 1) ^ 2 - x n * x (n + 2) = 1) →
  ∃ a : ℝ, ∀ n, x (n + 2) = a * x (n + 1) - x n`,
    hint: {
      zh: '由目标反解 a。把两个相邻下标给出的候选值交叉相乘，尝试用题设消掉两个平方项。',
      en: 'Solve for a. Cross-multiply the expressions from two consecutive indices and use the hypothesis to eliminate both squares.',
    },
  },
  {
    id: 'P062',
    source: 'Putnam 1994 A1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '二叉分组与正项级数', en: 'Divergence by binary grouping' },
    description: {
      zh: '正实数列满足 aₙ ≤ a₂ₙ + a₂ₙ₊₁，其中 n ≥ 1。证明从首项 a₁ 开始的部分和趋于正无穷。',
      en: 'Suppose 0 < aₙ ≤ a₂ₙ + a₂ₙ₊₁ for each positive integer n. Prove that the partial sums starting at a₁ tend to positive infinity.',
    },
    statement: `∀ a : ℕ → ℝ, (∀ n ≥ 1, 0 < a n ∧ a n ≤ a (2 * n) + a (2 * n + 1)) →
  Filter.Tendsto (fun N => ∑ i ∈ Finset.range N, a (i + 1)) Filter.atTop Filter.atTop`,
    hint: {
      zh: '记前 N 项和为 S(N)。把 S(2N+1) 中除首项以外的项两两配对，给 S(2N+1) − S(N) 找一个固定的正下界。',
      en: 'Write S(N) for the first N terms summed. Pair the terms after a₁ in S(2N+1) to find a positive lower bound for S(2N+1) − S(N) independent of N.',
    },
  },
  {
    id: 'P063',
    source: 'Putnam 2018 B2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.sequences,
    title: { zh: '闭单位圆盘内的多项式零点', en: 'Zeros in the closed unit disk' },
    description: {
      zh: '给定正整数 n，证明多项式 P(z) = n + (n−1)z + ⋯ + zⁿ⁻¹ 在复平面的闭单位圆盘内没有零点。',
      en: 'For each positive integer n, prove that P(z) = n + (n−1)z + ⋯ + zⁿ⁻¹ has no zero in the closed unit disk in the complex plane.',
    },
    statement: `∀ n : ℕ, 0 < n → ∀ z : ℂ, ‖z‖ ≤ 1 →
  (∑ i ∈ Finset.range n, ((n : ℂ) - i) * z ^ i) ≠ 0`,
    hint: {
      zh: '展开 (1−z)P(z)。若 P(z) 为零，幂和的实部要达到多大？单独检查 z = 1。',
      en: 'Expand (1−z)P(z). If P(z) vanishes, how large must the real part of the resulting power sum be? Check z = 1 separately.',
    },
  },
  // Copyright (c) 2021 Yury Kudryashov. All rights reserved.
  {
    id: 'P064',
    source: 'IMO 1987 Q1',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.combinatorics,
    title: { zh: '排列中的不动点总数', en: 'Counting fixed points of permutations' },
    description: {
      zh: '用 p(n,k) 表示 n 个元素的排列中恰好有 k 个不动点的排列数。证明当 n ≥ 1 时，所有排列的不动点数之和为 n!。',
      en: 'Let p(n,k) count the permutations of n elements with exactly k fixed points. Prove that for n ≥ 1, the total number of fixed points over all permutations is n!.',
    },
    prelude: `noncomputable def countFixed (n k : ℕ) : ℕ := by
  classical
  exact Fintype.card {σ : Equiv.Perm (Fin n) //
    Fintype.card (Function.fixedPoints σ) = k}`,
    statement: `∀ n : ℕ, 1 ≤ n →
  (∑ k ∈ Finset.range (n + 1), k * countFixed n k) = n.factorial`,
    hint: {
      zh: '计数带一个指定不动点的排列。先选排列和先选不动点会得到怎样的两种表达式？',
      en: 'Count permutations with one distinguished fixed point. What expressions arise from choosing the permutation first and from choosing the point first?',
    },
  },
  // Copyright (c) 2021 Mantas Bakšys. All rights reserved.
  {
    id: 'P065',
    source: 'IMO 2021 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '两堆卡片中的完全平方数', en: 'A square sum in two piles of cards' },
    description: {
      zh: '设 n ≥ 100。把写有 n, n+1, …, 2n 的 n+1 张卡片任意分成两堆。证明至少有一堆中有两张不同的卡片，其数字之和是完全平方数。',
      en: 'Let n ≥ 100. Split the n+1 cards numbered n through 2n into two piles in any way. Show that some pile contains two distinct cards whose numbers add up to a perfect square.',
    },
    statement: `∀ n : ℕ, 100 ≤ n → ∀ A ⊆ Finset.Icc n (2 * n),
  (∃ a ∈ A, ∃ b ∈ A, a ≠ b ∧ IsSquare (a + b)) ∨
  ∃ a ∈ Finset.Icc n (2 * n) \\ A, ∃ b ∈ Finset.Icc n (2 * n) \\ A,
    a ≠ b ∧ IsSquare (a + b)`,
    hint: {
      zh: '试在区间里构造三个数，使它们两两相加都是平方数。从三个连续整数的平方倒推卡面数字。',
      en: 'Look for three numbers in the interval whose pairwise sums are squares. Try solving for the cards from the squares of three consecutive integers.',
    },
  },
  // Copyright (c) 2021 Antoine Labelle. All rights reserved.
  {
    id: 'P066',
    source: 'IMO 1994 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '加法约束下的集合平均数', en: 'A mean bound from closure under addition' },
    description: {
      zh: '非空集合 A 取自 1 到 n。任取 A 中两个数，允许相同，若它们的和不超过 n，则和也在 A 中。证明 A 中各数的平均值至少是 (n+1)/2。',
      en: 'Let A be a nonempty subset of the integers from 1 to n. Whenever two of its elements, possibly equal, sum to at most n, their sum belongs to A. Prove that the mean of A is at least (n+1)/2.',
    },
    statement: `∀ (n : ℕ) (A : Finset ℕ), A.Nonempty →
  (∀ a ∈ A, 0 < a ∧ a ≤ n) →
  (∀ a ∈ A, ∀ b ∈ A, a + b ≤ n → a + b ∈ A) →
  A.card * (n + 1) ≤ 2 * ∑ a ∈ A, a`,
    hint: {
      zh: '把元素从小到大排列。若第 i 小和第 i 大的数之和不超过 n，把最小的 i 个元素分别加上第 i 大的数，结果能放进剩下的位置吗？',
      en: 'Sort the set. If the i-th smallest and i-th largest sum to at most n, add the i-th largest to each of the i smallest. How much room is there above it?',
    },
  },
  // Copyright (c) 2020 Oliver Nash. All rights reserved.
  {
    id: 'P067',
    source: 'IMO 1998 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '评委意见一致的比例', en: 'Agreement among judges' },
    description: {
      zh: '有 a 名选手和 b 名评委，a ≥ 1，b 是至少为 3 的奇数。每位评委给每名选手评通过或未通过。任意两位不同评委的评价至多在 k 名选手上一致。证明 k/a ≥ (b−1)/(2b)。',
      en: 'Each of b judges gives each of a contestants a pass or fail. Here a ≥ 1 and b ≥ 3 is odd. If any two distinct judges agree on at most k contestants, prove k/a ≥ (b−1)/(2b).',
    },
    prelude: `noncomputable def agreements {a b : ℕ} (r : Fin a → Fin b → Prop)
    (i j : Fin b) : ℕ := by
  classical
  exact (Finset.univ.filter fun c => r c i ↔ r c j).card`,
    statement: `∀ (a b k : ℕ) (r : Fin a → Fin b → Prop), 0 < a → 3 ≤ b → Odd b →
  (∀ i j, i ≠ j → agreements r i j ≤ k) →
  ((b : ℚ) - 1) / (2 * b) ≤ (k : ℚ) / a`,
    hint: {
      zh: '固定一名选手，哪种票数分布使意见一致的评委对最少？再按评委对统计同一批记录。',
      en: 'For one contestant, which split of the votes minimizes the number of agreeing judge pairs? Count the same agreements by judge pair.',
    },
  },
  // Copyright (c) 2025 Jeremy Tan. All rights reserved.
  {
    id: 'P068',
    source: 'IMO 2001 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '排列权值的同余碰撞', en: 'Congruent weighted permutations' },
    description: {
      zh: '令 n > 1 为奇数，c₁, …, cₙ 为任意整数。给 1 到 n 的排列 σ 赋权 S(σ) = ∑ cᵢσ(i)。证明有两个不同的排列，其权值之差被 n! 整除。',
      en: 'Let n > 1 be odd and let c₁, …, cₙ be integers. Give each permutation σ of 1 through n the weight S(σ) = ∑ cᵢσ(i). Show that two distinct permutations have congruent weights modulo n!.',
    },
    prelude: `def weight {n : ℕ} (c : Fin n → ℤ) (σ : Equiv.Perm (Fin n)) : ℤ :=
  ∑ i, c i * (((σ i).val : ℤ) + 1)`,
    statement: `∀ (n : ℕ) (c : Fin n → ℤ), Odd n → 1 < n →
  ∃ σ τ : Equiv.Perm (Fin n), σ ≠ τ ∧
    (n.factorial : ℤ) ∣ weight c σ - weight c τ`,
    hint: {
      zh: '排列数恰等于余数的种数。若余数全异，把它们相加，再按每个位置上各数字出现的次数重算总权值。',
      en: 'If all residues are distinct, they form a complete residue system. Compare their sum with the total weight obtained by counting each value at each position.',
    },
  },
  // Copyright (c) 2025 Jeremy Tan. All rights reserved.
  {
    id: 'P069',
    source: 'IMO 1997 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.combinatorics,
    title: { zh: '重排后压低加权和', en: 'Balancing a weighted sum by reordering' },
    description: {
      zh: '有 n 个实数，其总和的绝对值为 1，且各数的绝对值都不超过 (n+1)/2。证明能将它们重排为 y₁, …, yₙ，使得 ‖y₁ + 2y₂ + ⋯ + nyₙ‖ ≤ (n+1)/2。',
      en: 'The sum of n real numbers has absolute value 1 and every term has absolute value at most (n+1)/2. Prove that some ordering y₁, …, yₙ satisfies ‖y₁ + 2y₂ + ⋯ + nyₙ‖ ≤ (n+1)/2.',
    },
    statement: `∀ (n : ℕ) (x : Fin n → ℝ), |∑ i, x i| = 1 →
  (∀ i, |x i| ≤ ((n : ℝ) + 1) / 2) →
  ∃ σ : Equiv.Perm (Fin n),
    |∑ i, ((i.val : ℝ) + 1) * x (σ i)| ≤ ((n : ℝ) + 1) / 2`,
    hint: {
      zh: '用相邻交换把一个排列变成逆序。一次交换能让加权和改变多少？两个端点的加权和相加又是多少？',
      en: 'Reverse an ordering by adjacent swaps. Bound the change in the weighted sum at each swap and compute the sum of the two endpoint weights.',
    },
  },
  {
    id: 'P070',
    source: 'Putnam 2000 A2',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.numbertheory,
    title: { zh: '连续三个整数的两平方和表示', en: 'Three consecutive sums of two squares' },
    description: {
      zh: '证明存在任意大的正整数 N，使 N、N+1、N+2 各自都能写成两个整数的平方和。允许其中一个整数为零。',
      en: 'Find arbitrarily large positive integers N for which each of N, N+1 and N+2 is a sum of two integer squares. Zero is allowed as a summand.',
    },
    statement: `∀ B : ℕ, ∃ N : ℕ, B < N ∧
  ∀ i : ℕ, i ≤ 2 → ∃ x y : ℤ, (N : ℤ) + i = x ^ 2 + y ^ 2`,
    hint: {
      zh: '先取 N = t²。对第三个数尝试用 (t−1)² 作为第一个平方，余下的数对 t 提出什么条件？',
      en: 'Set N = t². For the third number, try (t−1)² as the first square. What condition does the remainder impose on t?',
    },
  },
  // Copyright (c) 2020 Kevin Lacker. All rights reserved.
  {
    id: 'P071',
    source: 'IMO 1969 Q1',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.numbertheory,
    title: { zh: '处处避开素数的四次式', en: 'A quartic that avoids primes' },
    description: {
      zh: '证明存在无穷多个自然数 a，使得对每个自然数 n，n⁴ + a 都不是素数。这里自然数包括零。',
      en: 'Show that infinitely many natural numbers a make n⁴ + a nonprime for every natural number n, including zero.',
    },
    statement: 'Set.Infinite {a : ℕ | ∀ n : ℕ, ¬ Nat.Prime (n ^ 4 + a)}',
    hint: {
      zh: '试取 a = 4m⁴，把式子配成平方差。再找一个对所有 n 都有效的下界，确保两个因子都大于 1。',
      en: 'Try a = 4m⁴ and complete a difference of squares. Find a bound that keeps both factors above 1 for every n.',
    },
  },
  {
    id: 'P072',
    source: 'Putnam 2000 B2',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.numbertheory,
    title: { zh: '二项式系数的整除性', en: 'Divisibility of a binomial coefficient' },
    description: {
      zh: '给定正整数 m ≤ n，证明 n 整除最大公因数 gcd(m,n) 与二项式系数 C(n,m) 的乘积。',
      en: 'For positive integers m ≤ n, show that n divides the product of gcd(m,n) and the binomial coefficient C(n,m).',
    },
    statement: '∀ m n : ℕ, 1 ≤ m → m ≤ n → n ∣ Nat.gcd m n * Nat.choose n m',
    hint: {
      zh: '比较 m·C(n,m) 与 n·C(n,m) 的公因子。把前者理解为选出 m 个元素再指定其中一个。',
      en: 'Consider common factors of m·C(n,m) and n·C(n,m). Interpret the first product as choosing an m-element subset and marking one member.',
    },
  },
  // Copyright (c) 2021 Heather Macbeth. All rights reserved.
  {
    id: 'P073',
    source: 'IMO 2005 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '与整列指数式互素', en: 'Coprime to an entire exponential sequence' },
    description: {
      zh: '求所有正整数 k，使得对每个正整数 n，k 都与 2ⁿ + 3ⁿ + 6ⁿ − 1 互素。',
      en: 'Find every positive integer k coprime to 2ⁿ + 3ⁿ + 6ⁿ − 1 for all positive integers n.',
    },
    statement: `∀ k : ℕ, 0 < k →
  ((∀ n : ℕ, 1 ≤ n → IsCoprime ((2 : ℤ) ^ n + 3 ^ n + 6 ^ n - 1) (k : ℤ)) ↔ k = 1)`,
    hint: {
      zh: '固定 k 的素因子 p。若 p > 3，考察 2、3、6 模 p 的逆元之和，再寻找产生这些逆元的指数。',
      en: 'Fix a prime divisor p of k. For p > 3, add the inverses of 2, 3 and 6 modulo p. Which exponent produces those inverses?',
    },
  },
  // Copyright (c) 2024 Joseph Myers. All rights reserved.
  {
    id: 'P074',
    source: 'IMO 2024 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '取整前缀和的整除性', en: 'Divisibility of floor sums' },
    description: {
      zh: '求所有实数 α，使得对每个正整数 n，⌊α⌋ + ⌊2α⌋ + ⋯ + ⌊nα⌋ 都是 n 的倍数。',
      en: 'Determine all real α such that n divides ⌊α⌋ + ⌊2α⌋ + ⋯ + ⌊nα⌋ for every positive integer n.',
    },
    statement: `∀ α : ℝ, (∀ n : ℕ, 0 < n → (n : ℤ) ∣ ∑ i ∈ Finset.Icc 1 n, ⌊i * α⌋) ↔
  ∃ m : ℤ, α = 2 * m`,
    hint: {
      zh: '把 α 换成 α+2m，其中 m 为整数，计算和的变化。缩到长度为 2 的区间后，逐项考察新加入的取整项。',
      en: 'Compute the change in the sum when α is replaced by α+2m for an integer m. Reduce to an interval of length 2 and consider each new floor term in turn.',
    },
  },
  // Copyright (c) 2024 Joseph Myers. All rights reserved.
  {
    id: 'P075',
    source: 'IMO 2024 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '最终恒定的最大公因数', en: 'An eventually constant greatest common divisor' },
    description: {
      zh: '求所有正整数对 (a,b)，使得存在正整数 g 和 N，对每个整数 n ≥ N 都有 gcd(aⁿ+b, bⁿ+a) = g。',
      en: 'Find all positive integer pairs (a,b) for which gcd(aⁿ+b, bⁿ+a) is constant for all sufficiently large positive integers n.',
    },
    statement: `∀ a b : ℕ,
  (0 < a ∧ 0 < b ∧ ∃ g N : ℕ, 0 < g ∧ 0 < N ∧
    ∀ n : ℕ, N ≤ n → Nat.gcd (a ^ n + b) (b ^ n + a) = g) ↔
  (a, b) = (1, 1)`,
    hint: {
      zh: '寻找一个模数，让 a 和 b 的逆元分别等于 −b 和 −a。再选两类足够大的指数，使两组幂同时变成逆元或单位元。',
      en: 'Find a modulus for which the inverses of a and b are −b and −a. Choose large exponents that yield those inverses, then ones that yield the identity.',
    },
  },
  // Copyright (c) 2020 Floris van Doorn. All rights reserved.
  {
    id: 'P076',
    source: 'IMO 2019 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '阶乘与幂差乘积', en: 'A factorial and a product of differences' },
    description: {
      zh: '求满足 k! = (2ⁿ−1)(2ⁿ−2)(2ⁿ−4)⋯(2ⁿ−2ⁿ⁻¹) 的所有正整数对 (k,n)。',
      en: 'Find all positive integer pairs (k,n) for which k! equals the product of 2ⁿ−2ⁱ over i from 0 to n−1.',
    },
    statement: `∀ k n : ℕ, 0 < k → 0 < n →
  ((k.factorial : ℤ) = ∏ i ∈ Finset.range n, ((2 : ℤ) ^ n - 2 ^ i) ↔
    (k, n) = (1, 1) ∨ (k, n) = (3, 2))`,
    hint: {
      zh: '先数清右侧含有多少个因子 2，给 k 定出下界。再比较阶乘和乘积的大小，排除足够大的 n。',
      en: 'Count the factors of 2 in the product to obtain a lower bound on k. Compare growth rates to rule out large n.',
    },
  },
  // Copyright (c) 2021 Manuel Candales. All rights reserved.
  {
    id: 'P077',
    source: 'IMO 2008 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '平方加一的大素因子', en: 'A large prime divisor of a square plus one' },
    description: {
      zh: '证明存在无穷多个正整数 n，使 n²+1 有素因子 p 满足 p > 2n + √(2n)。',
      en: 'Prove that for infinitely many positive integers n, the number n²+1 has a prime divisor p greater than 2n + √(2n).',
    },
    statement: `∀ N : ℕ, ∃ n ≥ N, ∃ p : ℕ, Nat.Prime p ∧ p ∣ n ^ 2 + 1 ∧
  (p : ℝ) > 2 * n + Real.sqrt (2 * n)`,
    hint: {
      zh: '先选一个大的素数 p ≡ 1 (mod 4)，用 −1 的模平方根选出 0 < n ≤ p/2。考察 (p−2n)²+4 与 p 的关系。',
      en: 'Start with a large prime p congruent to 1 modulo 4. Choose a square root of −1 modulo p with 0 < n ≤ p/2. How is (p−2n)²+4 related to p?',
    },
  },
  // Copyright (c) 2019 Johan Commelin. All rights reserved.
  {
    id: 'P078',
    source: 'IMO 1988 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '整商为何必为平方数', en: 'When an integer quotient must be a square' },
    description: {
      zh: '对正整数 a,b，若 ab+1 整除 a²+b²，证明商 (a²+b²)/(ab+1) 是完全平方数。',
      en: 'For positive integers a and b, suppose ab+1 divides a²+b². Prove that the quotient (a²+b²)/(ab+1) is a perfect square.',
    },
    statement: `∀ a b : ℕ, 0 < a → 0 < b → a * b + 1 ∣ a ^ 2 + b ^ 2 →
  ∃ d : ℕ, d ^ 2 = (a ^ 2 + b ^ 2) / (a * b + 1)`,
    hint: {
      zh: '固定商，把等式看成关于较大变量的二次方程。写出另一个根，先处理零根，再尝试构造更小的正整数解。',
      en: 'Fix the quotient and treat the equation as quadratic in the larger variable. Find the other root, handle zero, and look for a smaller positive solution.',
    },
  },
  // Copyright (c) 2022 Violeta Hernández Palacios. All rights reserved.
  {
    id: 'P079',
    source: 'IMO 2006 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.numbertheory,
    title: { zh: '整系数多项式的周期点', en: 'Integer periodic points of a polynomial' },
    description: {
      zh: '设 P 是次数 d > 1 的整系数多项式。对任意正整数 k，证明将 P 自身复合 k 次得到的多项式至多有 d 个不同的整数不动点。',
      en: 'Let P have integer coefficients and degree d > 1. Prove that for every positive integer k, the k-fold iterate of P has at most d distinct integer fixed points.',
    },
    statement: `∀ P : Polynomial ℤ, 1 < P.natDegree → ∀ k : ℕ, 0 < k →
  (P.comp^[k] Polynomial.X - Polynomial.X).roots.toFinset.card ≤ P.natDegree`,
    hint: {
      zh: '沿周期轨道写下相邻两项之差。用 x−y 整除 P(x)−P(y) 得到一圈整除关系，这对差的绝对值和可能的周期有何限制？',
      en: 'List consecutive differences around a periodic orbit. Since x−y divides P(x)−P(y), what does the cycle of divisibilities imply about their absolute values and the possible periods?',
    },
  },
  // Copyright (c) 2021 Tian Chen. All rights reserved.
  {
    id: 'P080',
    source: 'IMO 1977 Q6',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.functions,
    title: { zh: '正整数上的迭代约束', en: 'An iteration constraint on positive integers' },
    description: {
      zh: '函数 f 把正整数映到正整数，对每个正整数 n 满足 f(f(n)) < f(n+1)。证明 f(n) = n 对所有正整数成立。',
      en: 'A function f from positive integers to positive integers satisfies f(f(n)) < f(n+1) for every n. Show that f(n) = n for every positive integer n.',
    },
    statement: '∀ f : ℕ+ → ℕ+, (∀ n, f (f n) < f (n + 1)) → ∀ n, f n = n',
    hint: {
      zh: '对 k 归纳证明更强的下界。只要 n ≥ k，就有 f(n) ≥ k。归纳时允许 n 改变。',
      en: 'Induct on k to establish that f(n) ≥ k whenever n ≥ k. Keep n arbitrary during the induction.',
    },
  },
  // Copyright (c) 2020 Kevin Buzzard. All rights reserved.
  {
    id: 'P081',
    source: 'IMO 2019 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '含复合项的整数函数方程', en: 'An integer equation with a nested function' },
    description: {
      zh: '求所有整数到整数的函数 f，使得对任意整数 a,b 都有 f(2a) + 2f(b) = f(f(a+b))。',
      en: 'Determine all functions f from the integers to the integers satisfying f(2a) + 2f(b) = f(f(a+b)) for all integers a,b.',
    },
    statement: `∀ f : ℤ → ℤ, (∀ a b, f (2 * a) + 2 * f b = f (f (a + b))) ↔
  f = 0 ∨ ∃ c : ℤ, f = fun x => 2 * x + c`,
    hint: {
      zh: '保持 a+b 不变，比较 (0,b) 和 (−1,b+1) 两组输入，看看相邻差是否还依赖 b。',
      en: 'Keep a+b fixed by using (0,b) and (−1,b+1). Does the resulting first difference depend on b?',
    },
  },
  // Copyright (c) 2020 Ruben Van de Velde, Stanislas Polu. All rights reserved.
  {
    id: 'P082',
    source: 'IMO 1972 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '由一个有界函数控制另一个', en: 'Transferring a bound between functions' },
    description: {
      zh: '实函数 f,g 满足 f(x+y) + f(x−y) = 2f(x)g(y)，其中 x,y 可取任意实数。已知 f 不恒为零且绝对值不超过 1，证明 g 的绝对值也不超过 1。',
      en: 'Real functions f and g satisfy f(x+y) + f(x−y) = 2f(x)g(y) for all real x,y. If f is not identically zero and ‖f(x)‖ ≤ 1 everywhere, prove ‖g(y)‖ ≤ 1 everywhere.',
    },
    statement: `∀ f g : ℝ → ℝ,
  (∀ x y, f (x + y) + f (x - y) = 2 * f x * g y) →
  (∀ x, ‖f x‖ ≤ 1) → (∃ x, f x ≠ 0) → ∀ y, ‖g y‖ ≤ 1`,
    hint: {
      zh: '取 f 的绝对值的上确界 M。固定 y 后，若 g(y) 的绝对值大于 1，方程能给全部函数值提供什么更小的上界？',
      en: 'Let M be the supremum of ‖f‖. Fix y with ‖g(y)‖ > 1. What smaller upper bound for all values of ‖f‖ follows from the equation?',
    },
  },
  // Copyright (c) 2021 Alain Verberkmoes. All rights reserved.
  {
    id: 'P083',
    source: 'IMO 2011 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '函数值之间的整除链', en: 'Divisibility among function values' },
    description: {
      zh: '函数 f 将整数映到正整数。已知对任意整数 m,n，f(m−n) 整除 f(m)−f(n)。证明若 f(m) ≤ f(n)，则 f(m) 整除 f(n)。',
      en: 'Let f map integers to positive integers. Suppose f(m−n) divides f(m)−f(n) for all integers m,n. Prove that f(m) divides f(n) whenever f(m) ≤ f(n).',
    },
    statement: `∀ f : ℤ → ℤ, (∀ n, 0 < f n) → (∀ m n, f (m - n) ∣ f m - f n) →
  ∀ m n, f m ≤ f n → f m ∣ f n`,
    hint: {
      zh: '考虑 f(m) < f(n) 的情形。将条件用于 (m,m−n)，找出一个被 f(n) 整除的差，再估计它的绝对值。',
      en: 'Assume f(m) < f(n). Apply the condition to (m,m−n) to find a difference divisible by f(n), then bound its absolute value.',
    },
  },
  // Copyright (c) 2021 David Renshaw. All rights reserved.
  {
    id: 'P084',
    source: 'IMO 2011 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '非正半轴上消失的函数', en: 'Vanishing on the nonpositive half-line' },
    description: {
      zh: '实函数 f 满足 f(x+y) ≤ y f(x) + f(f(x))，其中 x,y 可取任意实数。证明对一切 x ≤ 0 都有 f(x) = 0。',
      en: 'A real function f satisfies f(x+y) ≤ y f(x) + f(f(x)) for all real x,y. Prove that f(x) vanishes for every x ≤ 0.',
    },
    statement: `∀ f : ℝ → ℝ, (∀ x y, f (x + y) ≤ y * f x + f (f x)) →
  ∀ x ≤ 0, f x = 0`,
    hint: {
      zh: '令 t = x+y，把右边写成 t 的一次式。依次代入 (x,t) = (a,f(b)) 和 (b,f(a))，相加消去复合项。',
      en: 'Set t = x+y and express the right side as an affine function of t. Add the inequalities for (x,t) = (a,f(b)) and (b,f(a)) to cancel the nested terms.',
    },
  },
  // Copyright (c) 2024 Joseph Myers. All rights reserved.
  {
    id: 'P085',
    source: 'IMO 2024 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.functions,
    title: { zh: '二选一函数方程的最优上界', en: 'A sharp bound for a two-case functional equation' },
    description: {
      zh: '函数 f 把有理数映到有理数。任取有理数 x,y，至少有一个等式成立，f(x+f(y)) = f(x)+y 或 f(f(x)+y) = x+f(y)。证明 f(r)+f(−r) 的不同取值数有统一上界，并求最小上界。',
      en: 'A function f on the rationals satisfies at least one of f(x+f(y)) = f(x)+y and f(f(x)+y) = x+f(y) for each rational pair x,y. Find the smallest uniform bound on the number of distinct values of f(r)+f(−r).',
    },
    prelude: `def Aquaesulian (f : ℚ → ℚ) : Prop :=
  ∀ x y, f (x + f y) = f x + y ∨ f (f x + y) = x + f y

def Bound (c : ℕ) : Prop :=
  ∀ f, Aquaesulian f → Cardinal.mk (Set.range fun x ↦ f x + f (-x)) ≤ (c : Cardinal.{0})`,
    statement: 'Bound 2 ∧ ∀ c, Bound c → 2 ≤ c',
    hint: {
      zh: '先令 x = y，使两个分支重合。尝试证明单射性并研究 f(−f(x))。还要构造能取到上界的函数。',
      en: 'Set x = y to make both alternatives coincide. Try to prove injectivity and examine f(−f(x)). Find an example attaining the bound.',
    },
  },
  // Copyright (c) 2022 Mantas Bakšys. All rights reserved.
  {
    id: 'P086',
    source: 'IMO 1975 Q1',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.inequalities,
    title: { zh: '最小平方配对代价', en: 'Minimum squared matching cost' },
    description: {
      zh: '两个实数列 x₁, …, xₙ 和 y₁, …, yₙ 都按非增顺序排列。证明将对应位置的差平方后求和，结果不超过将第二列任意重排后的平方差之和。',
      en: 'Two lists of real numbers are sorted in nonincreasing order. Prove that pairing terms by position minimizes the sum of squared differences over all permutations of the second list.',
    },
    statement: `∀ (n : ℕ) (σ : Equiv.Perm ℕ) (x y : ℕ → ℝ),
  {i | σ i ≠ i} ⊆ (Finset.Icc 1 n : Finset ℕ) →
  AntitoneOn x (Finset.Icc 1 n) → AntitoneOn y (Finset.Icc 1 n) →
  ∑ i ∈ Finset.Icc 1 n, (x i - y i) ^ 2 ≤
    ∑ i ∈ Finset.Icc 1 n, (x i - y (σ i)) ^ 2`,
    hint: {
      zh: '展开两边，消去与排列无关的和。交换两个配反的元素会怎样改变余下的和？',
      en: 'Expand both squares and cancel the sums that are independent of the permutation. How does swapping a reversed pair affect the remaining sum?',
    },
  },
  {
    id: 'P087',
    source: 'Putnam 2004 B2',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.inequalities,
    title: { zh: '阶乘比的严格不等式', en: 'A strict inequality for factorial ratios' },
    description: {
      zh: '设 m,n 为正整数。证明 (m+n)!/(m+n)^(m+n) 严格小于 (m!/mᵐ)(n!/nⁿ)。',
      en: 'For positive integers m,n, prove that (m+n)!/(m+n)^(m+n) is strictly less than (m!/mᵐ)(n!/nⁿ).',
    },
    statement: `∀ m n : ℕ, 0 < m → 0 < n →
  (m + n).factorial * (m ^ m * n ^ n) <
    (m.factorial * n.factorial) * (m + n) ^ (m + n)`,
    hint: {
      zh: '把阶乘整理成二项式系数，比较二项式展开中对应的一项与全和。再找另一项说明不等号严格成立。',
      en: 'Rearrange the factorials into a binomial coefficient and compare one term of a binomial expansion with its sum. Identify a second positive term for strictness.',
    },
  },
  // Copyright (c) 2020 Joseph Myers. All rights reserved. Authors: Joseph Myers, Yury Kudryashov
  {
    id: 'P088',
    source: 'IMO 2020 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '带有实指数的严格上界', en: 'A strict bound with real exponents' },
    description: {
      zh: '实数 a ≥ b ≥ c ≥ d > 0 且 a+b+c+d = 1。证明 (a+2b+3c+4d)·a^a·b^b·c^c·d^d < 1。',
      en: 'Let a ≥ b ≥ c ≥ d > 0 with a+b+c+d = 1. Prove (a+2b+3c+4d)·a^a·b^b·c^c·d^d < 1.',
    },
    statement: `∀ a b c d : ℝ, 0 < d → d ≤ c → c ≤ b → b ≤ a → a + b + c + d = 1 →
  (a + 2 * b + 3 * c + 4 * d) * a ^ a * b ^ b * c ^ c * d ^ d < 1`,
    hint: {
      zh: '把四个数同时用作数值和权重，先消去实指数。把右边写成 (a+b+c+d)³，寻找严格为正的余项。',
      en: 'Use the four numbers as both values and weights to eliminate the real exponents. Write 1 as (a+b+c+d)³ and look for a strictly positive remainder.',
    },
  },
  // Copyright (c) 2021 Tian Chen. All rights reserved.
  {
    id: 'P089',
    source: 'IMO 2001 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '三个根式分母的循环和', en: 'A cyclic sum of three radicals' },
    description: {
      zh: '设 a,b,c 为正实数。将 a/√(a²+8bc) 及其余两个循环置换所得的分式相加，证明和至少为 1。',
      en: 'Let a,b,c be positive real numbers. Show that a/√(a²+8bc) and its two cyclic permutations sum to at least 1.',
    },
    statement: `∀ a b c : ℝ, 0 < a → 0 < b → 0 < c →
  1 ≤ a / Real.sqrt (a ^ 2 + 8 * b * c) +
      b / Real.sqrt (b ^ 2 + 8 * c * a) + c / Real.sqrt (c ^ 2 + 8 * a * b)`,
    hint: {
      zh: '给三项分别找分母相同且相加恰为 1 的下界。试用公共分母 a^(4/3)+b^(4/3)+c^(4/3)。',
      en: 'Seek three lower bounds with a common denominator and sum 1. Try the denominator a^(4/3)+b^(4/3)+c^(4/3).',
    },
  },
  // Copyright (c) 2021 Manuel Candales. All rights reserved.
  {
    id: 'P090',
    source: 'IMO 2005 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.inequalities,
    title: { zh: '五次分式的循环和', en: 'A cyclic inequality with fifth powers' },
    description: {
      zh: '正实数 x,y,z 满足 xyz ≥ 1。证明 (x⁵−x²)/(x⁵+y²+z²) 与它的两个循环置换之和非负。',
      en: 'Let x,y,z be positive reals with xyz ≥ 1. Show that the sum of (x⁵−x²)/(x⁵+y²+z²) and its two cyclic permutations is nonnegative.',
    },
    statement: `∀ x y z : ℝ, 0 < x → 0 < y → 0 < z → x * y * z ≥ 1 →
  (x ^ 5 - x ^ 2) / (x ^ 5 + y ^ 2 + z ^ 2) +
  (y ^ 5 - y ^ 2) / (y ^ 5 + z ^ 2 + x ^ 2) +
  (z ^ 5 - z ^ 2) / (z ^ 5 + x ^ 2 + y ^ 2) ≥ 0`,
    hint: {
      zh: '分子会变号。把第一项与同分子、分母为 x³(x²+y²+z²) 的分式作差，寻找平方因子。',
      en: 'The numerator changes sign. Subtract a fraction with the same numerator and denominator x³(x²+y²+z²) from the first term and look for a square factor.',
    },
  },
];
