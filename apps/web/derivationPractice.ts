import { practiceTopics } from './competitionPractice';
import type { PracticeProblem } from './communityTypes';
import algebra from './derivations/algebra.json';
import analysis from './derivations/analysis.json';
import arithmetic from './derivations/arithmetic.json';
import combinatorics from './derivations/combinatorics.json';
import fieldTheory from './derivations/fieldTheory.json';
import foundations from './derivations/foundations.json';
import geometry from './derivations/geometry.json';
import groupTheory from './derivations/groupTheory.json';
import linearAlgebra from './derivations/linearAlgebra.json';
import measureTheory from './derivations/measureTheory.json';
import probability from './derivations/probability.json';
import ringTheory from './derivations/ringTheory.json';
import topology from './derivations/topology.json';

// Adapted from Mathlib 58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf, Apache 2.0.
// Each section includes the source module, declaration lines and upstream attribution.
// The open namespaces match the notation used to elaborate the frozen goals.
const prelude = `open Finset Filter Topology BigOperators Real Set MeasureTheory Polynomial
open scoped RealInnerProductSpace BigOperators Interval NNReal ENNReal Topology Pointwise Classical`;
const topics: Record<string, PracticeProblem['topic']> = practiceTopics;
const sections = [
  ...algebra,
  ...analysis,
  ...arithmetic,
  ...combinatorics,
  ...fieldTheory,
  ...foundations,
  ...geometry,
  ...groupTheory,
  ...linearAlgebra,
  ...measureTheory,
  ...probability,
  ...ringTheory,
  ...topology,
];

export const derivationPractice: PracticeProblem[] = sections.flatMap(section =>
  section.exercises.map(exercise => {
    const { id, title, line, difficulty, binders, assumptions, conclusion, hint } = exercise;
    const statement = (binders ? `∀ ${binders}, ` : '') + [...assumptions, conclusion].join(' → ');
    const given = binders.replaceAll('_root_.', '');
    const zh = [
      given && `设 ${given}。`,
      assumptions.length && `已知 ${assumptions.join('，')}。`,
      `证明 ${conclusion}。`,
    ];
    const en = [
      given && `Let the parameters be ${given}.`,
      assumptions.length && `Assume ${assumptions.join(' and ')}.`,
      `Prove ${conclusion}.`,
    ];
    return {
      id,
      source: `Mathlib · ${section.module}:${line}`,
      topic: topics[section.topic]!,
      environment: 'mathlib' as const,
      difficulty,
      title,
      description: { zh: zh.filter(Boolean).join(''), en: en.filter(Boolean).join(' ') },
      prelude,
      statement,
      hint,
    };
  }),
);
