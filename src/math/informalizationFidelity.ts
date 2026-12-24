import { z } from 'zod';
import { lineEnds, placeExcerpts } from './informalizationAlignment';
import type {
  InformalizationAlignedSection,
  InformalizationAuditInput,
  InformalizationAuditOutput,
  InformalizationWriterOutput,
} from './informalization';

// Paragraph 0 identifies the statement. Positive numbers are local to a declaration.
export const correctionLocations = z
  .array(z.object({ declaration: z.string().min(1), paragraph: z.number().int().min(0).max(200) }).strict())
  .min(1)
  .max(64)
  .refine(
    locations =>
      new Set(locations.map(({ declaration, paragraph }) => JSON.stringify([declaration, paragraph]))).size ===
      locations.length,
    'Duplicate correction position',
  );
export type CorrectionLocation = z.infer<typeof correctionLocations>[number];

/** Match only explicit translations of an isolated atomic relation. Comparisons with a
 * different expression, a change of notation or any surrounding logic need an auditor. */
const symbols: Record<string, string> = {
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  lt: '<',
  gt: '>',
  ne: '≠',
  neq: '≠',
  subseteq: '⊆',
  supseteq: '⊇',
  forall: '∀',
  exists: '∃',
};
const normalize = (value: string) =>
  value
    .trim()
    .replace(/^\$([^$]+)\$$/u, '$1')
    .trim()
    .replace(/\\([A-Za-z]+)/gu, (match, key: string) => symbols[key] ?? match)
    .replaceAll('<=', '≤')
    .replaceAll('>=', '≥');
const relation = /^([\p{L}][\p{L}\d_']*|\d+)\s*([<≤=≥>≠⊆⊇])\s*([\p{L}][\p{L}\d_']*|\d+)$/u;
const reverse: Record<string, string> = {
  '<': '>',
  '>': '<',
  '≤': '≥',
  '≥': '≤',
  '=': '=',
  '≠': '≠',
  '⊆': '⊇',
  '⊇': '⊆',
};
const prefix =
  /^([∀∃])\s*([\p{L}]\w*)(?:\s*:\s*[\p{L}]+)?\s*,\s*([∀∃])\s*([\p{L}]\w*)(?:\s*:\s*[\p{L}]+)?\s*,\s*(.+)$/u;
const upperBounds = new Set(['至多', '最多', 'at most']);
function mismatch(text: string, lean: string) {
  const source = normalize(lean),
    prose = normalize(text);
  const bound = prose.match(
    /^\$?([\p{L}]\w*)\$?\s*(?:is\s+)?(至多|至少|最多|最少|at most|at least)(?:为|是)?\s*\$?(\d+)\$?$/iu,
  );
  const left = source.match(relation);
  const right = bound
    ? [prose, bound[1], upperBounds.has(bound[2]!.toLowerCase()) ? '≤' : '≥', bound[3]]
    : prose.match(relation);
  if (left && right && left[1] !== left[3] && /\p{L}/u.test(source)) {
    const actual =
      left[1] === right[1] && left[3] === right[3]
        ? right[2]
        : left[1] === right[3] && left[3] === right[1]
          ? reverse[right[2]!]
          : undefined;
    if (actual && actual !== left[2]) return 'Check the direction, strictness and kind of the relation.';
  }
  const a = source.match(prefix),
    b = prose.match(prefix);
  if (
    a &&
    b &&
    a[1] !== a[3] &&
    a[2] !== a[4] &&
    a[1] === b[3] &&
    a[3] === b[1] &&
    a[2] === b[4] &&
    a[4] === b[2] &&
    a[5]!.replace(/\s+/gu, '') === b[5]!.replace(/\s+/gu, '')
  )
    return 'The quantifiers were exchanged. Check which variable the witness may depend on.';
}

export function translationFindings(draft: InformalizationWriterOutput) {
  const findings: (CorrectionLocation & { reason: string })[] = [];
  for (const section of draft.sections as InformalizationAlignedSection[]) {
    const inspect = (paragraph: number, links: InformalizationAlignedSection['statementLinks'], prose: string) => {
      for (const { text, lean } of links) {
        const reason = mismatch(text, lean);
        if (reason) {
          // A linked subexpression may sit under a negation in the surrounding sentence.
          const start = prose.indexOf(text);
          if (
            start < 0 ||
            prose.indexOf(text, start + 1) >= 0 ||
            /(?:¬|\\neg|\bnot|并非|不是|不满足|不能有)\s*\$?\s*$/iu.test(prose.slice(0, start))
          )
            continue;
          findings.push({
            declaration: section.declaration,
            paragraph,
            reason: reason + ' Lean ' + JSON.stringify(lean) + ' was paired with ' + JSON.stringify(text) + '.',
          });
          break;
        }
      }
    };
    inspect(0, section.statementLinks, section.statement);
    section.proof.forEach((step, index) => inspect(index + 1, step.links, step.text));
  }
  return findings;
}

/** Collect the union across auditors. A missing branch can be assigned to a paragraph
 * only if a single excerpt contains its unique location in this declaration. */
export function auditLocations(
  input: InformalizationAuditInput,
  audits: readonly { output: InformalizationAuditOutput }[],
) {
  const locations: CorrectionLocation[] = [];
  for (const { output } of audits) {
    if (
      output.overview.verdict === 'inconsistent' ||
      ('route' in output && (output.route as { verdict: string }).verdict === 'inconsistent')
    )
      return;
  }
  for (const [i, section] of input.explanation.sections.entries()) {
    const ids = new Set<number>();
    const source = lineEnds(input.units[i]!.source);
    let spans: ReturnType<typeof placeExcerpts> | undefined;
    for (const { output } of audits) {
      const audit = output.sections[i]!;
      if ('summary' in audit && (audit.summary as { verdict: string }).verdict === 'mismatch') return;
      if (audit.statement.verdict !== 'faithful') ids.add(0);
      audit.steps.forEach((step, index) => {
        if (step.verdict !== 'justified' || ('goals' in step && step.goals === 'inconsistent')) ids.add(index + 1);
      });
      for (const omission of audit.omissions) {
        spans ??= placeExcerpts(
          source,
          section.proof.map(step => step.lean),
        );
        const quote = placeExcerpts(source, [[omission.lean]]);
        const range = quote.places[0]?.[0];
        if (!range || quote.ambiguous) return;
        const matches = spans.places.flatMap((regions, index) =>
          regions.some(r => r.start <= range.start && r.end >= range.end) ? [index + 1] : [],
        );
        if (matches.length !== 1) return;
        ids.add(matches[0]!);
      }
    }
    for (const paragraph of [...ids].sort((a, b) => a - b))
      locations.push({ declaration: section.declaration, paragraph });
  }
  return locations.length > 0 && locations.length <= 64 ? locations : undefined;
}

export const fidelityAuditInstructions =
  'Reconstruct the claim from the Lean signature and each quoted step independently. Compare quantifier order and witness dependence, at most versus at least, strict endpoints, inclusion versus equality, and whether each implication has actually been proved in both directions. Try a boundary case. For every split check exhaustiveness, including equality and empty cases. Trace each cited fact to its own declaration and local hypotheses. State the precise conflicting assertion and needed correction in the verdict for that statement or step. For a missing case quote a unique passage from its Lean branch in omissions. Accept equivalent notation and legitimate reformulations.';
