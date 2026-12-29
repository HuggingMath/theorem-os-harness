import type { PracticeProblem } from './communityTypes';

export const practiceTopics = {
  algebra: { zh: '代数', en: 'Algebra' },
  numbertheory: { zh: '数论', en: 'Number theory' },
  combinatorics: { zh: '组合数学', en: 'Combinatorics' },
  sequences: { zh: '数列与复数', en: 'Sequences and complex numbers' },
  functions: { zh: '函数方程与不等式', en: 'Functional equations and inequalities' },
  inequalities: { zh: '不等式与最优化', en: 'Inequalities and optimization' },
  geometry: { zh: '平面几何', en: 'Plane geometry' },
  probability: { zh: '概率', en: 'Probability' },
  analysis: { zh: '实分析', en: 'Real analysis' },
  graphs: { zh: '图论', en: 'Graph theory' },
  structures: { zh: '离散结构与多项式', en: 'Discrete structures and polynomials' },
  trigonometry: { zh: '三角函数与恒等式', en: 'Trigonometry and identities' },
  diophantine: { zh: '整系数方程与同余', en: 'Diophantine equations and congruences' },
  fractions: { zh: '分式不等式', en: 'Rational inequalities' },
  reciprocals: { zh: '倒数和与均值', en: 'Reciprocal sums and means' },
  radicals: { zh: '根式不等式', en: 'Radical inequalities' },
  quadratic: { zh: '二次型与平方和', en: 'Quadratic forms and sums of squares' },
  convexity: { zh: '凸性与范数', en: 'Convexity and norms' },
  series: { zh: '级数与特殊函数', en: 'Series and special functions' },
  complex: { zh: '复分析', en: 'Complex analysis' },
  euclidean: { zh: '欧氏空间与单纯形', en: 'Euclidean spaces and simplices' },
  permutations: { zh: '置换与对称群', en: 'Permutations and symmetric groups' },
  linear: { zh: '线性代数', en: 'Linear algebra' },
  measure: { zh: '测度与积分', en: 'Measure and integration' },
  differentiation: { zh: '微分与高阶导数', en: 'Differentiation and higher derivatives' },
  convex: { zh: '凸集与凸函数', en: 'Convex sets and functions' },
  holomorphic: { zh: '解析函数与亚纯函数', en: 'Analytic and meromorphic functions' },
  special: { zh: '特殊函数与渐近估计', en: 'Special functions and asymptotics' },
  operators: { zh: '内积空间与算子', en: 'Inner product spaces and operators' },
  fourier: { zh: '傅里叶分析与广义函数', en: 'Fourier analysis and distributions' },
  normed: { zh: '赋范空间与泛函分析', en: 'Normed spaces and functional analysis' },
  integral: { zh: '积分理论', en: 'Integration theory' },
  functionspaces: { zh: '可测函数与函数空间', en: 'Measurable functions and function spaces' },
  measures: { zh: '测度的构造与分解', en: 'Construction and decomposition of measures' },
  measuremaps: { zh: '测度空间与变换', en: 'Measure spaces and transformations' },
  kernels: { zh: '概率核与条件分布', en: 'Probability kernels and conditional laws' },
  processes: { zh: '鞅与随机过程', en: 'Martingales and stochastic processes' },
  distributions: { zh: '独立性与概率分布', en: 'Independence and probability laws' },
  metric: { zh: '度量与一致空间', en: 'Metric and uniform spaces' },
  topgroups: { zh: '拓扑群与拓扑环', en: 'Topological groups and rings' },
  compact: { zh: '紧致性与分离性', en: 'Compactness and separation' },
  topology: { zh: '一般拓扑与连续映射', en: 'Topology and continuous maps' },
  dynamical: { zh: '动力系统', en: 'Dynamical systems' },
  incidence: { zh: '欧氏几何与角度', en: 'Euclidean geometry and angles' },
  manifolds: { zh: '流形与微分几何', en: 'Manifolds and differential geometry' },
  schemes: { zh: '概形与代数几何', en: 'Schemes and algebraic geometry' },
  homotopy: { zh: '同伦与代数拓扑', en: 'Homotopy and algebraic topology' },
  categories: { zh: '范畴与函子', en: 'Categories and functors' },
  matrices: { zh: '矩阵与行列式', en: 'Matrices and determinants' },
  multilinear: { zh: '张量与多重线性映射', en: 'Tensors and multilinear maps' },
  affine: { zh: '仿射空间与几何变换', en: 'Affine spaces and transformations' },
  modules: { zh: '线性映射与模', en: 'Linear maps and modules' },
  polynomials: { zh: '多项式与根', en: 'Polynomials and roots' },
  formalseries: { zh: '多元多项式与形式幂级数', en: 'Multivariate polynomials and formal series' },
  ideals: { zh: '理想与局部化', en: 'Ideals and localization' },
  integers: { zh: '整性与赋值', en: 'Integrality and valuations' },
  commutative: { zh: '交换代数与环同态', en: 'Commutative algebra and ring maps' },
  extensions: { zh: '域扩张与伽罗瓦理论', en: 'Field extensions and Galois theory' },
  lie: { zh: '李代数与表示', en: 'Lie algebras and representations' },
  ordered: { zh: '有序代数结构', en: 'Ordered algebraic structures' },
  sums: { zh: '求和、乘积与递推', en: 'Sums, products and recurrences' },
  algebraic: { zh: '群、环与代数运算', en: 'Groups, rings and algebraic operations' },
  symmetries: { zh: '置换群与群作用', en: 'Permutation groups and group actions' },
  groups: { zh: '子群与群结构', en: 'Subgroups and group structure' },
  arithmetic: { zh: '算术函数与数论分析', en: 'Arithmetic functions and analytic number theory' },
  algnumbers: { zh: '代数数与数域', en: 'Algebraic numbers and number fields' },
  sequencesnat: { zh: '整数、递推与整除', en: 'Integers, recurrences and divisibility' },
  simplegraphs: { zh: '图的路径、着色与子图', en: 'Graph paths, coloring and subgraphs' },
  extremal: { zh: '组合构造与极值', en: 'Combinatorial constructions and extremal methods' },
  finitesets: { zh: '有限集与组合计数', en: 'Finite sets and counting' },
  discrete: { zh: '序列与离散结构', en: 'Lists and discrete structures' },
  order: { zh: '序结构与滤子', en: 'Order structures and filters' },
  foundations: { zh: '集合论与模型论', en: 'Set theory and model theory' },
};

// Adapted Lean statements, Apache 2.0 (LICENSES/Apache-2.0.txt). The source label identifies
// the source file. Reference proofs are only imported by tests.
// https://github.com/leanprover-community/mathlib4/tree/58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf/Archive/Imo
// https://github.com/trishullab/PutnamBench/tree/13d042960189f55d748048317c24064a0e2215ea/lean4/src
// P091–P120 use Compfiles (e.g. IMO 1989 Q3 maps to Imo1989P3.lean), PutnamBench and Mathlib.
// https://github.com/dwrensha/compfiles/tree/4c1009c1d328939f3bb9923ffb62a796356d31da/Compfiles
// https://github.com/leanprover-community/mathlib4/tree/58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf/Archive/Wiedijk100Theorems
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
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved.
  // Authors: Evan Chen
  {
    id: 'P091',
    source: 'USAMO 2014 Q3',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.geometry,
    title: { zh: '用共线性刻画三个整数的和', en: 'Encoding an integer sum by collinearity' },
    description: {
      zh: '在平面上为每个整数 a 选一点 Pₐ，使任意三个互异整数 a,b,c 对应的三点共线，当且仅当 a+b+c = 2014。证明这样的选法存在。',
      en: 'Assign a point Pₐ in the plane to each integer a so that for distinct a,b,c the three points are collinear exactly when a+b+c = 2014. Prove that such an assignment exists.',
    },
    statement: `∃ P : ℤ → EuclideanSpace ℝ (Fin 2), ∀ a b c : ℤ,
  a ≠ b ∧ b ≠ c ∧ c ≠ a → (Collinear ℝ {P a, P b, P c} ↔ a + b + c = 2014)`,
    hint: {
      zh: '试把点放在三次曲线上。过三个横坐标的直线与曲线联立后，三次方程的二次项系数控制什么？',
      en: 'Try a cubic curve. When you intersect it with a line, what does the quadratic coefficient say about the three abscissas?',
    },
  },
  // Copyright (c) 2024 David Renshaw. All rights reserved.
  // Authors: David Renshaw
  {
    id: 'P092',
    source: 'USAMO 2001 Q4',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.geometry,
    title: { zh: '从距离三角形反推锐角', en: 'Inferring an acute angle from three distances' },
    description: {
      zh: '平面上有非退化三角形 ABC、XYZ 和一点 P，满足 XY = PA、YZ = PB、ZX = PC。若 ∠XZY 为钝角，证明 ∠BAC 为锐角。',
      en: 'Let ABC and XYZ be nondegenerate triangles in the plane and P a point with XY = PA, YZ = PB and ZX = PC. If ∠XZY is obtuse, prove that ∠BAC is acute.',
    },
    prelude: `open scoped EuclideanGeometry`,
    statement: `∀ A B C P X Y Z : EuclideanSpace ℝ (Fin 2),
  AffineIndependent ℝ ![A, B, C] → AffineIndependent ℝ ![X, Y, Z] →
  dist X Y = dist P A → dist Y Z = dist P B → dist Z X = dist P C →
  Real.pi / 2 < ∠ X Z Y → ∠ B A C < Real.pi / 2`,
    hint: {
      zh: '先用余弦定理比较 PA² 和 PB²+PC²。以 P 为原点，尝试配方估计向量 AB 与 AC 的内积。',
      en: 'Use the cosine rule to compare PA² with PB²+PC². With P as origin, complete a square in the dot product of AB and AC.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P093',
    source: 'IMO 1989 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '等距点集的规模上界', en: 'Bounding equidistant sets' },
    description: {
      zh: '平面上 n 个点中任意三点不共线。对每个点 P，都能从点集中选出至少 k 个到 P 距离相同的点，距离可随 P 改变。设 n,k 为正整数，证明 k < 1/2 + √(2n)。',
      en: 'Among n points in the plane no three are collinear. For each point P at least k points of the set are equidistant from P, with the distance allowed to depend on P. For positive n,k prove k < 1/2 + √(2n).',
    },
    statement: `∀ n k : ℕ, 0 < n → 0 < k → ∀ S : Finset (EuclideanSpace ℝ (Fin 2)),
  S.card = n →
  (∀ a ∈ S, ∀ b ∈ S, ∀ c ∈ S, a ≠ b → a ≠ c → b ≠ c → ¬ Collinear ℝ {a, b, c}) →
  (∀ p ∈ S, ∃ r : ℝ, ∃ T ⊆ S, k ≤ T.card ∧ ∀ q ∈ T, dist p q = r) →
  (k : ℝ) < 1 / 2 + Real.sqrt (2 * n)`,
    hint: {
      zh: '数一数顶点 P 与等距点对 {A,B} 组成的三元组。固定点对后，P 能落在垂直平分线上的几个位置？',
      en: 'Count triples consisting of P and an equidistant pair {A,B}. For a fixed pair, how many choices of P can lie on its perpendicular bisector?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors:
  {
    id: 'P094',
    source: 'IMO 1991 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '内心分割角平分线的乘积界', en: 'Sharp bounds for angle bisector ratios' },
    description: {
      zh: '三角形 ABC 的内心为 I，三条内角平分线分别与对边交于 A′、B′、C′。证明 1/4 < (AI·BI·CI)/(AA′·BB′·CC′) ≤ 8/27。',
      en: 'The internal angle bisectors of ABC meet the opposite sides at A′,B′,C′, and I is the incenter. Show that 1/4 < (AI·BI·CI)/(AA′·BB′·CC′) ≤ 8/27.',
    },
    statement: `∀ (T : Affine.Triangle ℝ (EuclideanSpace ℝ (Fin 2))) (D : Fin 3 → EuclideanSpace ℝ (Fin 2)),
  (∀ i, D i ∈ (T.faceOpposite i).closedInterior) →
  (∀ i, Sbtw ℝ (T.points i) T.incenter (D i)) →
  let ratio := (∏ i, dist (T.points i) T.incenter) / (∏ i, dist (T.points i) (D i))
  1 / 4 < ratio ∧ ratio ≤ 8 / 27`,
    hint: {
      zh: '用内心的重心坐标表示三个比值。坐标之和为 1，三角形不等式还给每个坐标一个严格上界。',
      en: 'Express the ratios in terms of the barycentric coordinates of I. These coordinates sum to one, and the triangle inequalities give a strict upper bound on each coordinate.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors:
  {
    id: 'P095',
    source: 'IMO 1986 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '绕三个顶点轮流旋转', en: 'Cycling rotations about three vertices' },
    description: {
      zh: '从 P₀ 出发，依次绕三角形的三个顶点顺时针旋转 120°，按此顺序循环。若 P₁₉₈₆ = P₀，证明三角形为等边三角形。',
      en: 'Starting from P₀, rotate clockwise by 120° successively about the three vertices of a triangle in a repeating order. If P₁₉₈₆ = P₀, prove that the triangle is equilateral.',
    },
    prelude: `abbrev Plane := EuclideanSpace ℝ (Fin 2)

local instance : Fact (Module.finrank ℝ Plane = 2) := ⟨by simp [Plane]⟩`,
    statement: `∀ (o : Orientation ℝ Plane (Fin 2)) (T : Affine.Triangle ℝ Plane) (p : ℕ → Plane),
  (∀ k : ℕ,
    let A := T.points (Fin.ofNat 3 k)
    p (k + 1) -ᵥ A = o.rotation (↑(-(2 * Real.pi / 3) : ℝ)) (p k -ᵥ A)) →
  p 1986 = p 0 → T.Equilateral`,
    hint: {
      zh: '先合成一轮三次旋转，分离线性部分与平移部分。把回到起点的条件用在整轮变换上。',
      en: 'Compose one block of three rotations and separate its linear and translation parts. Apply the return condition to the full blocks.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors:
  {
    id: 'P096',
    source: 'IMO 1973 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '半平面内奇数个单位向量', en: 'An odd number of unit vectors in a half-plane' },
    description: {
      zh: '平面中直线 g 过点 O。奇数个单位向量 OPᵢ 的终点都在 g 的同一闭半平面内。证明这些向量之和的长度至少为 1。',
      en: 'A line g in the plane passes through O. An odd number of unit vectors OPᵢ have endpoints in a common closed half-plane bounded by g. Prove that their sum has norm at least one.',
    },
    statement: `∀ g : AffineSubspace ℝ (EuclideanSpace ℝ (Fin 2)), Module.finrank ℝ g.direction = 1 →
  ∀ O ∈ g, ∀ n : ℕ, Odd n → ∀ p : Fin n → EuclideanSpace ℝ (Fin 2),
  (∀ i, ‖p i -ᵥ O‖ = 1) → (∀ i j, g.WSameSide (p i) (p j)) →
  1 ≤ ‖∑ i, (p i -ᵥ O)‖`,
    hint: {
      zh: '沿 g 投影，取投影最小和最大的两个向量。考察它们的和与其余每个向量的内积，再对向量个数归纳。',
      en: 'Remove the two vectors with extreme projections along g. Examine the inner product of their sum with each remaining vector, then induct on the number of vectors.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: OpenAI Codex
  {
    id: 'P097',
    source: 'IMO 2008 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '过垂心的三个圆与六点共圆', en: 'Six concyclic points from the orthocenter' },
    description: {
      zh: '锐角三角形 ABC 的垂心为 H。以每条边的中点为圆心作过 H 的圆，每个圆与该边所在直线交于两个不同的点。证明这六个交点共圆。',
      en: 'Let H be the orthocenter of acute triangle ABC. At each side midpoint draw the circle through H. Each circle meets the corresponding sideline at two distinct points. Show that the six intersections are concyclic.',
    },
    prelude: `abbrev Plane := EuclideanSpace ℝ (Fin 2)

open scoped Affine

def OnSideCircle (B C H X : Plane) : Prop :=
  X ∈ line[ℝ, B, C] ∧ dist X (midpoint ℝ B C) = dist H (midpoint ℝ B C)`,
    statement: `∀ (A B C H A₁ A₂ B₁ B₂ C₁ C₂ : Plane) (hABC : AffineIndependent ℝ ![A, B, C]),
  (⟨_, hABC⟩ : Affine.Triangle ℝ Plane).AcuteAngled →
  H = Affine.Triangle.orthocenter ⟨_, hABC⟩ → A₁ ≠ A₂ → B₁ ≠ B₂ → C₁ ≠ C₂ →
  OnSideCircle B C H A₁ → OnSideCircle B C H A₂ →
  OnSideCircle C A H B₁ → OnSideCircle C A H B₂ →
  OnSideCircle A B H C₁ → OnSideCircle A B H C₂ →
  EuclideanGeometry.Concyclic ({A₁, A₂, B₁, B₂, C₁, C₂} : Set Plane)`,
    hint: {
      zh: '以外心 O 为原点，把 H 写成三个顶点向量之和。取一条边的中点 M，用 OM 垂直于这条边计算交点到 O 的距离平方。',
      en: 'Use the circumcenter O as origin and write H as the sum of the three vertex vectors. For a side midpoint M, use the perpendicularity of OM to that side to compute the squared distance to O.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P098',
    source: 'IMO 2009 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.geometry,
    title: { zh: '中点圆的切线与外心', en: 'A tangent to the midpoint circle' },
    description: {
      zh: 'P、Q 分别在三角形 ABC 的边 CA、AB 内部。K、L、M 依次为 BP、CQ、PQ 的中点。若过 K、L、M 的圆与直线 PQ 相切，证明 ABC 的外心 O 满足 OP = OQ。',
      en: 'Points P and Q lie in the interiors of sides CA and AB of triangle ABC. Let K,L,M be the midpoints of BP,CQ,PQ respectively. If a circle through K,L,M is tangent to PQ, prove that the circumcenter O of ABC satisfies OP = OQ.',
    },
    prelude: `abbrev Plane := EuclideanSpace ℝ (Fin 2)

open scoped Affine`,
    statement: `∀ (A B C P Q K L M : Plane) (hABC : AffineIndependent ℝ ![A, B, C]),
  Sbtw ℝ C P A → Sbtw ℝ A Q B → K = midpoint ℝ B P → L = midpoint ℝ C Q →
  M = midpoint ℝ P Q → ∀ ω : EuclideanGeometry.Sphere Plane,
  K ∈ ω → L ∈ ω → M ∈ ω → ω.IsTangent line[ℝ, P, Q] →
  dist (⟨_, hABC⟩ : Affine.Triangle ℝ Plane).circumcenter P =
    dist (⟨_, hABC⟩ : Affine.Triangle ℝ Plane).circumcenter Q`,
    hint: {
      zh: '圆心到 M 的半径垂直于 PQ。将 K、L 到圆心的距离平方分别与半径平方作差，再代入中点关系。',
      en: 'The radius at M is perpendicular to PQ. Subtract the squared radius from the squared distances to K and L and substitute the midpoint relations.',
    },
  },
  // Copyright (c) 2025 The Compfiles Contributors. All rights reserved.
  // Authors: Shalev Wengrowsky
  {
    id: 'P099',
    source: 'USAMO 1972 Q3',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.probability,
    title: { zh: '随机数字乘积的末位', en: 'The last digit of a random product' },
    description: {
      zh: '从 1 至 9 独立等概率地选 n 次，n > 1。证明乘积是 10 的倍数的概率为 1+(4/9)ⁿ−(8/9)ⁿ−(5/9)ⁿ。',
      en: 'Draw n digits independently and uniformly from 1 through 9, with n > 1. Prove that the probability of a product divisible by 10 is 1+(4/9)ⁿ−(8/9)ⁿ−(5/9)ⁿ.',
    },
    statement: `∀ n : ℕ, 1 < n →
  MeasureTheory.Measure.uniformOfFinset (Finset.univ : Finset (Fin n → Fin 9))
    {s | 10 ∣ ∏ i, ((s i : ℕ) + 1)} =
  1 + (4 / 9) ^ n - (8 / 9) ^ n - (5 / 9) ^ n`,
    hint: {
      zh: '从反面考虑乘积缺少哪一个质因子。分别写出两个坏事件的可选数字集，再数交集。',
      en: 'Describe the two failure events by the missing prime factor. Which digits are allowed in each event and in their intersection?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P100',
    source: 'USAMO 1979 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '任意标号的三枚骰子', en: 'Three dice with arbitrary labels' },
    description: {
      zh: '三枚相同的公平 n 面骰子各面标有任意整数，允许重复。独立投掷各一次。证明三个朝上数字之和是 3 的倍数的概率至少为 1/4。',
      en: 'Each of three identical fair n-sided dice has arbitrary integer labels, possibly repeated. Roll them independently. Show that the probability that the sum is divisible by three is at least 1/4.',
    },
    statement: `∀ (n : ℕ) [NeZero n] (a : Fin n → ℤ),
  1 / 4 ≤ MeasureTheory.Measure.uniformOfFinset (Finset.univ : Finset (Fin 3 → Fin n))
    {t | 3 ∣ a (t 0) + a (t 1) + a (t 2)}`,
    hint: {
      zh: '按模 3 的余数把各面分成三类。若类的大小为 a,b,c，成功的有序三元组有多少个？把下界化为三次齐次不等式。',
      en: 'Group the faces by residue modulo three. With class sizes a,b,c, count the successful ordered triples and reduce the bound to a homogeneous cubic inequality.',
    },
  },
  {
    id: 'P101',
    source: 'Putnam 2014 A4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '由前三阶矩确定零点概率的下界', en: 'Minimum mass at zero from three moments' },
    description: {
      zh: '非负整数值随机变量 X 满足 E[X]=1、E[X²]=2、E[X³]=5。求 P(X=0) 的最小值，既要证明下界，也要构造取等分布。',
      en: 'A nonnegative integer-valued random variable X satisfies E[X]=1, E[X²]=2 and E[X³]=5. Determine the minimum of P(X=0) and exhibit a distribution attaining it.',
    },
    statement: `IsLeast {p₀ : ℝ | ∃ p : ℕ → ℝ, p 0 = p₀ ∧ (∀ n, 0 ≤ p n) ∧ HasSum p 1 ∧
  HasSum (fun n : ℕ ↦ (n : ℝ) * p n) 1 ∧
  HasSum (fun n : ℕ ↦ (n : ℝ) ^ 2 * p n) 2 ∧
  HasSum (fun n : ℕ ↦ (n : ℝ) ^ 3 * p n) 5} (1 / 3)`,
    hint: {
      zh: '寻找一个三次多项式，在 0 处等于 1，在所有正整数处非正。它与零点指示函数取值相等的位置可用来构造分布。',
      en: 'Find a cubic that equals one at zero and is nonpositive at every positive integer. Its contact points with the indicator of zero suggest a candidate distribution.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P102',
    source: 'USAMO 1983 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '随机分出的两个三角形', en: 'Two triangles from a random partition' },
    description: {
      zh: '在圆周上按逆时针顺序固定六个不同的点。等概率随机排列这六个点，前三个和后三个分别组成闭三角形。证明两三角形不相交的概率是 3/10。进一步证明这对任意严格凸六边形都成立。',
      en: 'Fix six distinct points in counterclockwise order on a circle. Uniformly permute them and form closed triangles from the first and last triples. Show that the probability of disjoint triangles is 3/10, and prove the same for any strictly convex hexagon.',
    },
    prelude: `local instance : MeasurableSpace (Equiv.Perm (Fin 6)) := ⊤

def area (a b c : ℝ × ℝ) : ℝ :=
  (b.1 - a.1) * (c.2 - a.2) - (b.2 - a.2) * (c.1 - a.1)

def InOrder (p : Fin 6 → ℝ × ℝ) : Prop :=
  ∀ a b c, (a < b ∧ b < c) ∨ (b < c ∧ c < a) ∨ (c < a ∧ a < b) →
    0 < area (p a) (p b) (p c)

def firstThree (σ : Equiv.Perm (Fin 6)) : Finset (Fin 6) := {σ 0, σ 1, σ 2}

def triangle (p : Fin 6 → ℝ × ℝ) (S : Finset (Fin 6)) : Set (ℝ × ℝ) :=
  convexHull ℝ (p '' (S : Set (Fin 6)))`,
    statement: `∀ p : Fin 6 → ℝ × ℝ, InOrder p →
  MeasureTheory.Measure.uniformOfFinset (Finset.univ : Finset (Equiv.Perm (Fin 6)))
    {σ | Disjoint (triangle p (firstThree σ)) (triangle p (firstThree σ)ᶜ)} = 3 / 10`,
    hint: {
      zh: '将两组三点染成两色。若圆周上出现四个颜色交替的点，哪两条线段会相交？再数所有能由一条直线分开的染色。',
      en: 'Color the triples differently. If four vertices alternate colors in cyclic order, which two segments cross? Count the colorings that admit a separating line.',
    },
  },
  // Copyright (c) 2022 Bhavik Mehta, Kexing Ying. All rights reserved.
  // Authors: Bhavik Mehta, Kexing Ying
  {
    id: 'P103',
    source: 'Mathlib · Ballot problem',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '计票时始终严格领先', en: 'Staying strictly ahead in a ballot' },
    description: {
      zh: '甲、乙各得 p、q 票，p > q。等概率随机排列所有选票。证明从第一票开始甲始终严格领先的概率是 (p−q)/(p+q)。Lean 将计票顺序倒存，每个非空后缀对应已计的票。',
      en: 'Candidates A and B receive p and q votes, with p > q. In a uniformly random count prove that A leads strictly after every vote with probability (p−q)/(p+q). The Lean list stores the count in reverse, so nonempty suffixes represent the votes counted so far.',
    },
    prelude: `local instance : MeasurableSpace (List ℤ) := ⊤

def ballots (p q : ℕ) : Set (List ℤ) :=
  {l | l.count 1 = p ∧ l.count (-1) = q ∧ ∀ x ∈ l, x = 1 ∨ x = -1}

def alwaysAhead : Set (List ℤ) :=
  {l | ∀ t, t ≠ [] → List.IsSuffix t l → 0 < t.sum}`,
    statement: `∀ q p : ℕ, q < p → ProbabilityTheory.uniformOn (ballots p q) alwaysAhead =
  (p - q) / (p + q)`,
    hint: {
      zh: '按最后一票分类，先处理两人票数相同和乙得零票的边界，再对总票数归纳。',
      en: 'Condition on the last vote. Handle the tied and unanimous cases before inducting on the total number of votes.',
    },
  },
  // Copyright (c) 2024 Enrico Z. Borba. All rights reserved.
  // Authors: Enrico Z. Borba
  {
    id: 'P104',
    source: 'Mathlib · Buffon’s needle',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.probability,
    title: { zh: '任意针长的布丰投针', en: 'Buffon’s needle for arbitrary lengths' },
    description: {
      zh: '相邻平行线间距为 d，针长为 l，二者均为正。针心到最近直线的有向距离和针与直线的方向角在 [−d/2,d/2]×[0,π] 上联合均匀分布。求针与至少一条直线相交的概率，覆盖 l > d 的情形。',
      en: 'Parallel lines are spaced d apart and a needle has length l, both positive. The signed distance from its center to the nearest line and its orientation are jointly uniform on [−d/2,d/2]×[0,π]. Find the probability of crossing at least one line, including the case l > d.',
    },
    prelude: `noncomputable def crossing (l : ℝ) (p : ℝ × ℝ) : ℝ :=
  Set.indicator (Set.Icc (p.1 - Real.sin p.2 * l / 2) (p.1 + Real.sin p.2 * l / 2)) 1 0`,
    statement: `∀ (Ω : Type) [MeasureTheory.MeasureSpace Ω] (d l : ℝ), 0 < d → 0 < l →
  ∀ B : Ω → ℝ × ℝ, Measurable B →
  MeasureTheory.pdf.IsUniform B (Set.Icc (-d / 2) (d / 2) ×ˢ Set.Icc 0 Real.pi)
    MeasureTheory.volume →
  (∫ ω, crossing l (B ω)) = 2 * l / (d * Real.pi) - 2 / (d * Real.pi) *
    (Real.sqrt (l ^ 2 - d ^ 2) + d * Real.arcsin (d / l)) + 1`,
    hint: {
      zh: '固定角度 θ，先求发生相交时针心横坐标的可取区间长度。它受 d 和 l sin θ 两个量限制。',
      en: 'Fix the angle θ and find the length of the interval of center positions giving a crossing. Both d and l sin θ limit this length.',
    },
  },
  {
    id: 'P105',
    source: 'Putnam 1968 A1',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.analysis,
    title: { zh: '22/7 与 π 之差的积分表示', en: 'An integral for the gap between 22/7 and π' },
    description: {
      zh: '证明从 0 到 1 的定积分 ∫ x⁴(1−x)⁴/(1+x²) dx 等于 22/7 − π。',
      en: 'Prove that the integral of x⁴(1−x)⁴/(1+x²) from 0 to 1 equals 22/7 − π.',
    },
    statement: `22 / 7 - Real.pi = ∫ x in (0 : ℝ)..1, x ^ 4 * (1 - x) ^ 4 / (1 + x ^ 2)`,
    hint: {
      zh: '先对分母做多项式长除法。想想余项的积分与反正切函数有什么关系。',
      en: 'Use polynomial long division. Which term of the antiderivative comes from the remainder?',
    },
  },
  // Copyright (c) 2025 Roozbeh Yousefzadeh. All rights reserved.
  // Authors: Roozbeh Yousefzadeh
  {
    id: 'P106',
    source: 'IMO 1985 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '永远递增且小于一的唯一初值', en: 'A unique initial value for bounded growth' },
    description: {
      zh: '对任意实数初值 x₁，按 xₙ₊₁ = xₙ(xₙ + 1/n) 递推。证明恰有一个初值使每个 n ≥ 1 都满足 0 < xₙ < xₙ₊₁ < 1。',
      en: 'Starting from a real x₁, define xₙ₊₁ = xₙ(xₙ + 1/n). Prove that exactly one initial value satisfies 0 < xₙ < xₙ₊₁ < 1 for every n ≥ 1.',
    },
    statement: `∀ f : ℕ → ℝ → ℝ, (∀ x, f 1 x = x) →
  (∀ n x, 0 < n → f (n + 1) x = f n x * (f n x + 1 / n)) →
  ∃! a, ∀ n, 0 < n → 0 < f n a ∧ f n a < f (n + 1) a ∧ f (n + 1) a < 1`,
    hint: {
      zh: '考虑所有使每一项都小于 1 的非负初值的上确界。如果某一项降到 1−1/n 或更低，后续项会怎样？',
      en: 'Take the supremum of nonnegative starting values whose iterates all stay below one. What happens if an iterate reaches or falls below 1−1/n?',
    },
  },
  // Copyright (c) 2021 Manuel Candales. All rights reserved.
  // Authors: Manuel Candales
  {
    id: 'P107',
    source: 'Mathlib · Prime reciprocals',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '素数倒数和的发散性', en: 'Divergence of the sum of prime reciprocals' },
    description: {
      zh: '证明所有小于 n 的素数的倒数之和在 n 趋于无穷时趋于正无穷。',
      en: 'Prove that the sum of 1/p over primes p smaller than n tends to positive infinity as n tends to infinity.',
    },
    statement: `Filter.Tendsto (fun n ↦ ∑ p ∈ Finset.range n with p.Prime, 1 / (p : ℝ))
  Filter.atTop Filter.atTop`,
    hint: {
      zh: '若尾和很小，含有大素因子的整数能占多大比例？把其余每个整数写成完全平方数与无平方因子数之积。',
      en: 'If a tail sum is small, how many integers can have a large prime factor? Write each remaining integer as a square times a squarefree number.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: OpenAI Codex
  {
    id: 'P108',
    source: 'IMO 1997 Q1',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '棋盘上直角三角形的黑白面积差', en: 'Checkerboard area imbalance' },
    description: {
      zh: '单位方格棋盘上有一个格点直角三角形，两直角边分别水平、竖直，长度为正整数 m,n。记两色覆盖面积之差的绝对值为 f(m,n)。求 m,n 同奇偶时的值，证明总有 f(m,n) ≤ max(m,n)/2，并证明 f 无统一上界。',
      en: 'A lattice right triangle on a unit checkerboard has horizontal and vertical legs of positive integer lengths m,n. Let f(m,n) be the absolute difference of the two colored areas. Evaluate f for equal parity, prove f(m,n) ≤ max(m,n)/2 in general, and show that f is unbounded.',
    },
    prelude: `noncomputable def excess (y : ℝ) := 1 - |2 * Int.fract (y / 2) - 1|

noncomputable def areaDiff (m n : ℕ) : ℝ :=
  |∑ i ∈ Finset.range m, (-1 : ℝ) ^ i * ∫ t in (0 : ℝ)..1, excess (n * (i + t) / m)|

noncomputable def f (m n : ℕ) : ℝ :=
  if Even n then areaDiff n m else areaDiff m n`,
    statement: `(∀ m n : ℕ, 0 < m → 0 < n → (Even m ↔ Even n) →
    f m n = if Even m then 0 else 1 / 2) ∧
  (∀ m n : ℕ, 0 < m → 0 < n → f m n ≤ (max m n : ℝ) / 2) ∧
  ¬ ∃ C : ℝ, ∀ m n : ℕ, 0 < m → 0 < n → f m n < C`,
    hint: {
      zh: '按单位宽度切成竖条，每条的黑白长度差是三角波。试把对称的列配对，再研究两条直角边相差 1 的一族三角形。',
      en: 'Slice into unit columns. The signed length imbalance is a triangular wave. Pair reflected columns, then investigate triangles with consecutive leg lengths.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: hillosanation
  {
    id: 'P109',
    source: 'IMO 1988 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.analysis,
    title: { zh: '七十个极点之间的区间总长', en: 'Total length between seventy poles' },
    description: {
      zh: '证明满足 ∑ₖ₌₁⁷⁰ k/(x−k) ≥ 5/4 且 x ∉ {1,…,70} 的实数 x 组成有限个两两不交的区间，区间总长为 1988。',
      en: 'Show that the real numbers x outside {1,…,70} satisfying ∑ₖ₌₁⁷⁰ k/(x−k) ≥ 5/4 form a finite union of pairwise disjoint intervals of total length 1988.',
    },
    statement: `∃ (n : ℕ) (I : Fin n → Set ℝ),
  (∀ i, (I i).OrdConnected) ∧ (Pairwise fun i j ↦ Disjoint (I i) (I j)) ∧
  (⋃ i, I i) = {x : ℝ | (∀ k ∈ Finset.Icc (1 : ℕ) 70, x ≠ k) ∧
    (5 : ℝ) / 4 ≤ ∑ k ∈ Finset.Icc (1 : ℕ) 70, (k : ℝ) / (x - k)} ∧
  ∑ i, MeasureTheory.volume (I i) = 1988`,
    hint: {
      zh: '在相邻极点间考察单调性，别漏掉最后一个极点右边的区间。把等号化为多项式方程，只求所有根的和。',
      en: 'Study monotonicity between successive poles and to the right of the last pole. Clear denominators in the equality and look for the sum of all roots.',
    },
  },
  // Copyright (c) 2026 Kimi. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P110',
    source: 'USAMO 1989 Q2',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.graphs,
    title: { zh: '十四条边中的六边匹配', en: 'A six-edge matching' },
    description: {
      zh: '一个有 20 个顶点、14 条边的简单图没有孤立点。证明能选出 6 条边，使它们的 12 个端点两两不同。',
      en: 'A simple graph on 20 vertices has 14 edges and no isolated vertices. Prove that six edges can be chosen with all twelve endpoints distinct.',
    },
    statement: `∀ (G : SimpleGraph (Fin 20)) [DecidableRel G.Adj],
  G.edgeFinset.card = 14 → (∀ v, 1 ≤ G.degree v) →
  ∃ s ⊆ G.edgeFinset, s.card = 6 ∧ (s.biUnion Sym2.toFinset).card = 12`,
    hint: {
      zh: '让每个顶点标记自己的一条关联边。每条边至多收到两个标记，至少有多少条边收到了两个？',
      en: 'Have each vertex mark one incident edge. An edge gets at most two marks. How many edges must get two?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P111',
    source: 'USAMO 1985 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '找出邻接关系相似的一对顶点', en: 'A pair with many adjacency agreements' },
    description: {
      zh: '给定 n > 2 的 n 顶点简单图。证明存在不同的顶点 A、B，使其余顶点中至少有 ⌊n/2⌋−1 个同时与 A、B 相邻或同时与二者都不相邻。',
      en: 'In a simple graph on n > 2 vertices, show that some pair A,B has at least ⌊n/2⌋−1 other vertices that are adjacent to both or to neither.',
    },
    statement: `∀ n : ℕ, 2 < n → ∀ (G : SimpleGraph (Fin n)) [DecidableRel G.Adj],
  ∃ A B : Fin n, A ≠ B ∧ n / 2 - 1 ≤ (Finset.univ.filter fun X =>
    X ≠ A ∧ X ≠ B ∧ (G.Adj X A ↔ G.Adj X B)).card`,
    hint: {
      zh: '先固定第三点 X，数有多少对 A、B 恰有一个与 X 相邻。对 X 求和后取平均，注意取整。',
      en: 'Fix a third vertex X and count pairs A,B for which exactly one is a neighbor of X. Sum over X, average over pairs and keep track of rounding.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P112',
    source: 'USAMO 1995 Q5',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '无三角形图中远离邻域的边', en: 'Edges outside a neighborhood' },
    description: {
      zh: '一个无三角形简单图有 n ≥ 1 个顶点、m 条边。证明存在顶点 P，使两个端点都不与 P 相邻的边至多有 m(1−4m/n²) 条。',
      en: 'A triangle-free simple graph has n ≥ 1 vertices and m edges. Prove that for some vertex P at most m(1−4m/n²) edges have neither endpoint adjacent to P.',
    },
    statement: `∀ (n : ℕ) [NeZero n] (G : SimpleGraph (Fin n)) [DecidableRel G.Adj], G.CliqueFree 3 →
  ∃ P : Fin n, ((G.edgeFinset.filter fun e => ∀ v ∈ e, ¬G.Adj P v).card : ℝ)
    ≤ (G.edgeFinset.card : ℝ) * (1 - 4 * G.edgeFinset.card / n ^ 2)`,
    hint: {
      zh: 'P 的邻居组成独立集。对每个 P 计算所有邻居的度数和，再对 P 求和，看看每个顶点的度被计了几次。',
      en: 'The neighbors of P form an independent set. Sum their degrees, then sum over P. How many times is each vertex degree counted?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P113',
    source: 'USAMO 2008 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '两间餐厅里的偶数个朋友', en: 'Even numbers of friends in two dining rooms' },
    description: {
      zh: '有 n ≥ 1 位参会者，朋友关系相互。每人选择两间有标号的餐厅之一，并要求同室的朋友人数为偶数。证明合法分配的总数是 2 的正整数次幂。',
      en: 'Each of n ≥ 1 participants chooses one of two labeled dining rooms. Friendships are mutual, and each participant requires an even number of friends in the same room. Prove that the number of valid assignments is a positive power of two.',
    },
    statement: `∀ n : ℕ, 0 < n → ∀ (G : SimpleGraph (Fin n)) [DecidableRel G.Adj],
  ∃ k : ℕ, 0 < k ∧ Fintype.card {x : Fin n → ZMod 2 // ∀ v : Fin n,
    Even ((G.neighborFinset v).filter fun u => x u = x v).card} = 2 ^ k`,
    hint: {
      zh: '在二元域上写出每个顶点的奇偶约束。除了计算齐次解空间，还要证明非齐次方程组相容。试考察对称矩阵的核与像。',
      en: 'Write the parity constraints over the field with two elements. To prove consistency of the inhomogeneous system, relate the kernel and image of its symmetric matrix.',
    },
  },
  // Copyright (c) 2020 Aaron Anderson. All rights reserved.
  // Authors: Aaron Anderson, Jalex Stark, Kyle Miller
  {
    id: 'P114',
    source: 'Mathlib · Friendship theorem',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.graphs,
    title: { zh: '友谊定理中的全邻接顶点', en: 'The friendship theorem' },
    description: {
      zh: '在一个非空有限简单图中，任意两个不同顶点恰有一个共同邻居。证明存在一个顶点与其余所有顶点相邻。',
      en: 'In a nonempty finite simple graph every two distinct vertices have exactly one common neighbor. Prove that some vertex is adjacent to every other vertex.',
    },
    prelude: `open scoped Classical`,
    statement: `∀ (V : Type) [Fintype V] [Nonempty V] (G : SimpleGraph V),
  (∀ ⦃v w : V⦄, v ≠ w → Fintype.card (G.commonNeighbors v w) = 1) →
  ∃ v : V, ∀ w : V, v ≠ w → G.Adj v w`,
    hint: {
      zh: '反设没有这样的顶点。先比较不相邻顶点的度数，尝试推出正则性，再把共同邻居条件写成邻接矩阵平方的等式。',
      en: 'Suppose there is no universal vertex. Compare degrees of nonadjacent vertices to deduce regularity, then translate the common-neighbor condition into an identity for the adjacency matrix squared.',
    },
  },
  // Copyright (c) 2020 Bhavik Mehta. All rights reserved.
  // Authors: Bhavik Mehta
  {
    id: 'P115',
    source: 'Mathlib · Erdős–Szekeres',
    environment: 'mathlib',
    difficulty: 1800,
    topic: practiceTopics.structures,
    title: { zh: '长单调子序列的必然性', en: 'The Erdős–Szekeres monotone subsequence theorem' },
    description: {
      zh: '设 r,s 为自然数，n > rs。证明任何由 n 个互异实数组成的序列，都有长度至少 r+1 的严格递增子序列，或长度至少 s+1 的严格递减子序列。',
      en: 'Let r,s be natural numbers with n > rs. Prove that every sequence of n distinct real numbers has a strictly increasing subsequence of length at least r+1 or a strictly decreasing one of length at least s+1.',
    },
    statement: `∀ (n r s : ℕ) (f : Fin n → ℝ), r * s < n → Function.Injective f →
  (∃ t : Finset (Fin n), r < t.card ∧ StrictMonoOn f t) ∨
  ∃ t : Finset (Fin n), s < t.card ∧ StrictAntiOn f t`,
    hint: {
      zh: '给每个位置记录以它结尾的最长递增、递减子序列的长度。两个不同位置能得到同一对数吗？',
      en: 'Label each position by the lengths of the longest increasing and decreasing subsequences ending there. Can two positions have the same label?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Pjotr Buys
  {
    id: 'P116',
    source: 'IMO 1997 Q4',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '每个行列十字都集齐所有数字', en: 'Matrices with complete row-column crosses' },
    description: {
      zh: 'n 阶方阵的元素取自 1 至 2n−1。对每个 i，第 i 行与第 i 列的并集恰好包含所有这些数。证明 n = 1997 时不存在这样的方阵，并构造无穷多个可行的正整数 n。',
      en: 'An n by n matrix uses numbers from 1 through 2n−1. For every i, row i and column i together contain all these numbers. Prove that no such matrix exists for n = 1997 and construct examples for infinitely many positive orders.',
    },
    prelude: `def SilverMatrix (n : ℕ) (M : Fin n → Fin n → ℕ) : Prop :=
  (∀ i j, M i j ∈ Finset.Icc 1 (2 * n - 1)) ∧
  (∀ i, (Finset.univ.image (fun j ↦ M i j) ∪ Finset.univ.image (fun j ↦ M j i))
    = Finset.Icc 1 (2 * n - 1))`,
    statement: `(¬ ∃ M : Fin 1997 → Fin 1997 → ℕ, SilverMatrix 1997 M) ∧
  {n : ℕ | ∃ M : Fin n → Fin n → ℕ, SilverMatrix n M}.Infinite`,
    hint: {
      zh: '先找一个未出现在主对角线上的数，比较它在全体行列十字中的出现次数与奇偶性。构造部分尝试把阶数翻倍。',
      en: 'Choose a number absent from the diagonal and count its occurrences over all row-column crosses modulo two. For the construction, try doubling the order.',
    },
  },
  // Copyright (c) 2023 David Renshaw. All rights reserved.
  // Authors: David Renshaw, Markus Rydh
  {
    id: 'P117',
    source: 'IMO 2021 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '子集和覆盖连续幂所需的元素数', en: 'Representing powers by subset sums' },
    description: {
      zh: '设 m ≥ 2 为整数，A 是有限整数集。若 m,m²,…,mᵐ 中的每个数都等于 A 的某个子集的元素和，证明 A 至少有 ⌈m/2⌉ 个元素。',
      en: 'Let m ≥ 2 be an integer and A a finite set of integers. If each of m,m²,…,mᵐ can be written as the sum of a subset of A, prove that A has at least ⌈m/2⌉ elements.',
    },
    statement: `∀ m : ℕ, 2 ≤ m → ∀ (A : Finset ℤ) (B : Fin m → Finset ℤ),
  (∀ k, B k ⊆ A) → (∀ k, ∑ b ∈ B k, b = (m : ℤ) ^ (k.val + 1)) →
  m ≤ 2 * A.card`,
    hint: {
      zh: '把各子集写成 0–1 指示向量。若 A 太小，尝试用抽屉原理找出系数绝对值小于 m 的非零整数关系，再看最低次幂。',
      en: 'View the subsets as incidence vectors. If A is too small, use pigeonholing to seek a nonzero integer relation with coefficients of magnitude below m. Examine its lowest power.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P118',
    source: 'USAMO 2000 Q6',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '两组乘积的最小值之和', en: 'Comparing double sums of minima' },
    description: {
      zh: '给定两列非负实数 aᵢ、bᵢ，长度均为 n。对所有有序对 (i,j) 求和，证明 ∑ᵢⱼ min(aᵢaⱼ,bᵢbⱼ) ≤ ∑ᵢⱼ min(aᵢbⱼ,aⱼbᵢ)。',
      en: 'Let aᵢ,bᵢ be two sequences of n nonnegative reals. Summing over all ordered pairs (i,j), prove ∑ᵢⱼ min(aᵢaⱼ,bᵢbⱼ) ≤ ∑ᵢⱼ min(aᵢbⱼ,aⱼbᵢ).',
    },
    statement: `∀ (n : ℕ) (a b : Fin n → ℝ), (∀ i, 0 ≤ a i) → (∀ i, 0 ≤ b i) →
  ∑ i, ∑ j, min (a i * a j) (b i * b j) ≤
  ∑ i, ∑ j, min (a i * b j) (a j * b i)`,
    hint: {
      zh: '逐项作差，取 uᵢ = min(aᵢ,bᵢ)、wᵢ 为两数的绝对差。按照 aᵢ 与 bᵢ 的大小给每个下标配符号，把总差写成二次型。',
      en: 'Subtract corresponding terms. Let uᵢ be the smaller entry and wᵢ the absolute difference. Assign signs according to the order of the entries and seek a quadratic form.',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P119',
    source: 'USAMO 2002 Q3',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '把首一多项式拆成两个实根多项式的平均', en: 'Averaging two real-rooted monic polynomials' },
    description: {
      zh: '证明任意 n 次首一实多项式 p 都是两个 n 次首一实多项式的平均，且后两者各有 n 个实根，按重数计。',
      en: 'Prove that every monic real polynomial p of degree n is the average of two monic real polynomials of degree n, each with n real roots counted with multiplicity.',
    },
    statement: `∀ (n : ℕ) (p : Polynomial ℝ), p.Monic → p.natDegree = n →
  ∃ q r : Polynomial ℝ, q.Monic ∧ r.Monic ∧ q.natDegree = n ∧ r.natDegree = n ∧
    q.roots.card = n ∧ r.roots.card = n ∧ q.Splits ∧ r.Splits ∧ p = (q + r) / 2`,
    hint: {
      zh: '考虑 p+q 和 p−q，其中 q 次数小于 n。在 n 个递增的实数处让 q 交替变号，且绝对值压过 p。两端的符号还会带来哪些根？',
      en: 'Consider p+q and p−q with deg q < n. Make q alternate in sign and dominate p in magnitude at n ordered points. What extra roots follow from the signs at infinity?',
    },
  },
  // Copyright (c) 2026 The Compfiles Contributors. All rights reserved.
  // Authors: Kimi K3
  {
    id: 'P120',
    source: 'USAMO 2025 Q2',
    environment: 'mathlib',
    difficulty: 2000,
    topic: practiceTopics.structures,
    title: { zh: '因式缺项迫使非实根出现', en: 'Missing coefficients force a nonreal root' },
    description: {
      zh: '设 n > k ≥ 1，n 次实多项式 P 无重根且 P(0) ≠ 0。若每个 k 次实因式都至少有一个系数为零，证明 P 有非实根。',
      en: 'Let n > k ≥ 1 and let P be a real polynomial of degree n with no repeated roots and P(0) ≠ 0. If every real factor of degree k has a zero coefficient, prove that P has a nonreal root.',
    },
    statement: `∀ n k : ℕ, k < n → 1 ≤ k → ∀ P : Polynomial ℝ,
  P.natDegree = n → Squarefree P → P.eval 0 ≠ 0 →
  (∀ a : Fin (k + 1) → ℝ, (∑ i, Polynomial.C (a i) * Polynomial.X ^ (i : ℕ)) ∣ P →
    ∏ i, a i = 0) → ∃ z : ℂ, Polynomial.aeval z P = 0 ∧ z.im ≠ 0`,
    hint: {
      zh: '假设所有根都实。选 k+1 个根，每次删去一个，得到 k+1 个因式。找出两个在同次项缺项的因式，对公共部分反复使用罗尔定理。',
      en: 'Assume all roots are real. Choose k+1 roots and omit one at a time. Find two factors missing the same coefficient, then apply Rolle’s theorem repeatedly to their common part.',
    },
  },
];
