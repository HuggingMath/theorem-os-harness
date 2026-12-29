import { replayStatement, replayTask } from '../../scripts/mathematics/proofReplay';
import type { WebEnvironment } from './shared';
import { webTaskEnvironment } from './environment';

/** The same complete problems can begin with an original statement or a Lean declaration. */
export type ResearchExample = {
  id: string;
  name: string;
  nameEn: string;
  summary: string;
  summaryEn: string;
  original: string;
  originalEn: string;
  environment: WebEnvironment;
  source: string;
  task: string;
  taskEn: string;
};

const task =
  '证明原题中的全部定理，保持变量、类型、假设和结论不变。可使用 Mathlib 中已有引理；根据 Lean 编译反馈修复证明，并验收完整原题。';
const taskEn =
  'Prove every theorem in the original problem without changing its variables, types, assumptions, or conclusions. Existing Mathlib lemmas may be used. Repair the proof using Lean compiler feedback and verify the complete original problem.';

export const cantorExample = {
  id: 'cantor',
  name: '康托尔定理',
  nameEn: 'Cantor’s theorem',
  summary: '用对角线法排除满射，再由此排除反方向的单射。',
  summaryEn: 'Use diagonalization to rule out a surjection, then rule out an injection in the opposite direction.',
  original: '设 α 为任意类型，用谓词表示 α 的子集。证明从 α 到其幂集不存在满射，并证明从其幂集到 α 不存在单射。',
  originalEn: replayTask,
  environment: webTaskEnvironment,
  source: replayStatement,
  task: '用对角线法证明第一个定理，再用它证明第二个定理。保留两个定理的完整声明。',
  taskEn: 'Prove the first theorem by diagonalization and use it to prove the second. Preserve both declarations.',
} as const satisfies ResearchExample;

export const cauchyExample = {
  id: 'cauchy-schwarz',
  name: '有限维柯西–施瓦茨不等式',
  nameEn: 'Finite Cauchy–Schwarz inequality',
  summary: '对任意长度的两列实数，比较内积的平方与平方和的乘积。',
  summaryEn: 'Bound the squared inner product of two real sequences by the product of their squared norms.',
  original:
    '设 n 为任意自然数，a₀, …, aₙ₋₁ 与 b₀, …, bₙ₋₁ 为两列实数，不要求它们非负。证明：\n\n(∑ᵢ₌₀ⁿ⁻¹ aᵢbᵢ)² ≤ (∑ᵢ₌₀ⁿ⁻¹ aᵢ²)(∑ᵢ₌₀ⁿ⁻¹ bᵢ²)。\n\n当 n = 0 时，所有求和均为空和，值为 0。',
  originalEn:
    'Let n be any natural number, and let a₀, …, aₙ₋₁ and b₀, …, bₙ₋₁ be two sequences of real numbers. Their terms need not be nonnegative. Prove:\n\n(∑ᵢ₌₀ⁿ⁻¹ aᵢbᵢ)² ≤ (∑ᵢ₌₀ⁿ⁻¹ aᵢ²)(∑ᵢ₌₀ⁿ⁻¹ bᵢ²).\n\nWhen n = 0, all sums are empty and equal to zero.',
  environment: 'mathlib',
  source: `import Mathlib

namespace FiniteCauchySchwarz

theorem inner_product_sq_le (n : ℕ) (a b : Fin n → ℝ) :
    (∑ i, a i * b i) ^ 2 ≤ (∑ i, (a i) ^ 2) * (∑ i, (b i) ^ 2) := by sorry

end FiniteCauchySchwarz
`,
  task,
  taskEn,
} as const satisfies ResearchExample;

export const researchExamples: readonly ResearchExample[] = [
  cantorExample,
  cauchyExample,
  {
    id: 'schur-cubic',
    name: '三次舒尔不等式',
    nameEn: 'Schur’s cubic inequality',
    summary: '对三个非负实数证明对称三次不等式，保留每个非负假设。',
    summaryEn: 'Prove a symmetric cubic inequality for three nonnegative real numbers.',
    original:
      '设 a、b、c 是任意三个非负实数，即 a ≥ 0、b ≥ 0、c ≥ 0。证明三次舒尔不等式：\n\na³ + b³ + c³ + 3abc ≥ ab(a + b) + bc(b + c) + ca(c + a)。\n\n允许某些变量为 0；不额外假设 a + b + c = 1，也不假设三个变量之间的大小顺序。',
    originalEn:
      'Let a, b, and c be arbitrary nonnegative real numbers: a ≥ 0, b ≥ 0, and c ≥ 0. Prove Schur’s cubic inequality:\n\na³ + b³ + c³ + 3abc ≥ ab(a + b) + bc(b + c) + ca(c + a).\n\nZero values are allowed. Do not add a normalization such as a + b + c = 1 or assume an ordering of the variables.',
    environment: 'mathlib',
    source: `import Mathlib

namespace SchurCubic

theorem schur (a b c : ℝ) (ha : 0 ≤ a) (hb : 0 ≤ b) (hc : 0 ≤ c) :
    a * b * (a + b) + b * c * (b + c) + c * a * (c + a) ≤
      a ^ 3 + b ^ 3 + c ^ 3 + 3 * a * b * c := by
  sorry

end SchurCubic
`,
    task,
    taskEn,
  },
];
