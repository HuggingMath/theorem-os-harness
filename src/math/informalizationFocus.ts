import { codeOnly, count, lineEnds, placeExcerpts, signatureEnd, tacticOffset } from './informalizationAlignment';
import type { InformalizationOutline, InformalizationUnit } from './informalizationExtraction';
import type { InformalizationSection } from './informalization';
import type { readingGoals } from './informalizationReading';
import type { CorrectionLocation } from './informalizationFidelity';

/** Offsets refer to a single declaration with LF line endings. Only the anchor must be quoted. */
type Focus = { line: number; start: number; end: number } & (
  | { kind: 'motivation'; introduced: number; mentioned: number[] }
  | { kind: 'calculation'; block: number; rows: number; throughLine: number }
  | { kind: 'why'; lemma: string; depth: number; premises: number }
);

/** A longest chain in dependency order, capped at four edges. Skip back edges in recursive groups. */
export function proofDepths(outline: InformalizationOutline) {
  const depths = new Map<string, number>();
  for (const unit of outline.units) {
    if (unit.kind !== 'theorem' && !unit.isProof) continue;
    let depth = 0;
    for (const dependency of unit.proofDependencies) {
      const prior = depths.get(dependency);
      if (prior !== undefined) depth = Math.max(depth, prior + 1);
      if (depth === 4) break;
    }
    depths.set(unit.name, depth);
  }
  return depths;
}

/** Resolve a written application to one direct proof dependency. Skip ambiguous short names. */
function applicationFocus(unit: InformalizationUnit, source: string, depths: ReadonlyMap<string, number>) {
  if (!unit.proofDependencies.length) return;
  const names = new Map<string, string | null>();
  for (const name of unit.proofDependencies) {
    const short = name.split('.').at(-1)!;
    names.set(short, names.has(short) ? null : name);
  }
  const code = codeOnly(source);
  const body = signatureEnd(code);
  if (body < 0) return;
  let best: Focus | undefined;
  let priority = 0;
  for (const match of code.slice(body).matchAll(/[\p{L}\p{N}_'!?₀-ₜᵢ-ᵪ]+(?:\.[\p{L}\p{N}_'!?₀-ₜᵢ-ᵪ]+)*/gu)) {
    const token = match[0];
    const lemma = names.get(token.split('.').at(-1)!);
    if (!lemma || lemma === unit.name || (lemma !== token && !lemma.endsWith('.' + token))) continue;
    const depth = depths.get(lemma);
    if (depth === undefined || token.length > 4000) continue;
    const premises = Math.max(
      0,
      ...(unit.applications ?? []).filter(row => row.declaration === lemma).map(row => row.premises.length),
    );
    if (premises < 2 && depth < 3) continue;
    const score = depth + Math.min(premises, 4);
    if (score <= priority) continue;
    priority = score;
    const start = body + match.index;
    best = {
      kind: 'why',
      lemma,
      depth,
      premises,
      start,
      end: start + token.length,
      line: unit.range.line + count(source, start),
    };
  }
  return best;
}

/** Prioritize one construction and one chain, then a deep or conditional application. */
export function readingFocus(
  unit: InformalizationUnit,
  goals: ReturnType<typeof readingGoals>,
  depths: ReadonlyMap<string, number>,
  target: boolean,
) {
  if (!depths.has(unit.name)) return;
  const source = lineEnds(unit.source);
  const table = goals.goalTable;
  const candidates: Focus[] = [];
  const uses = new Map<number, number[]>();
  for (const { introduced, mentioned } of goals.localMentions ?? []) {
    const tactic = table!.tactics[introduced]!;
    if (!/^(?:let|obtain)\s/u.test(tactic.tactic)) continue;
    const sites = uses.get(introduced) ?? [];
    sites.push(mentioned);
    uses.set(introduced, sites);
  }
  const choice = [...uses].sort((a, b) => b[1].length - a[1].length)[0];
  if (table && choice && choice[1].length >= 2) {
    const [introduced, mentioned] = choice;
    const { range } = table.tactics[introduced]!;
    const start = tacticOffset(unit, source)(range.line, range.column);
    const firstLine = source
      .slice(start, start + 161)
      .split('\n')[0]!
      .trimEnd();
    const head = firstLine.length <= 160 ? firstLine : firstLine.slice(0, 160).replace(/\S+$/u, '').trimEnd();
    if (head.length > 4)
      candidates.push({ kind: 'motivation', introduced, mentioned, line: range.line, start, end: start + head.length });
  }
  const chain = goals.calculationChains?.toSorted(
    (a, b) =>
      b.steps.length - a.steps.length ||
      b.steps.at(-1)!.end - b.steps[0]!.start - (a.steps.at(-1)!.end - a.steps[0]!.start),
  )[0];
  if (table && chain) {
    const row = chain.steps[0]!;
    const span = table.tactics[chain.block]!.range;
    if (row.end - row.start <= 4000)
      candidates.push({
        kind: 'calculation',
        block: chain.block,
        rows: chain.steps.length,
        throughLine: span.endLine,
        line: table.tactics[row.tactic]!.range.line,
        start: row.start,
        end: row.end,
      });
  }
  const application = applicationFocus(unit, source, depths);
  if (application) candidates.push(application);
  if (candidates.length) return candidates.slice(0, target ? 3 : 2);
}
/** Check the individual cited excerpt, before the reader merges adjacent line ranges. */
export function focusGaps(section: InformalizationSection, source: string, focus: Focus[]) {
  const { places } = placeExcerpts(
    lineEnds(source),
    section.proof.map(step => step.lean),
  );
  const gaps: (CorrectionLocation & { reason: string })[] = [];
  for (const item of focus) {
    let paragraph = 0;
    const explained = section.proof.some((step, index) => {
      const covers = (place: { start: number; end: number }) => place.start <= item.start && item.end <= place.end;
      if (!places[index]!.some(covers)) return false;
      if (!paragraph) paragraph = index + 1;
      if (item.kind === 'why' && !step.uses.includes(item.lemma)) return false;
      return step.details?.some(detail => {
        const place = places[index]![detail.excerpt - 1];
        return detail.kind === item.kind && place && covers(place);
      });
    });
    if (!explained) {
      const cite = item.kind === 'why' ? ' and include ' + item.lemma + ' in uses' : '';
      gaps.push({
        declaration: section.declaration,
        paragraph,
        reason: `Add a ${item.kind} detail pointing to the Lean excerpt covering the focus at line ${item.line}${cite}.`,
      });
    }
  }
  return gaps;
}

export const focusInstructions = [
  'units[].readingFocus marks the inferences to unpack. Each matching detail has the indicated kind and an excerpt containing [start,end) in LF-normalized UTF-16 offsets within its declaration. Line numbers refer to the original file.',
  'For motivation, follow introduced and mentioned (zero-based tactic indices) and explain why this choice satisfies the later constraints. Check the scope of each name. For calculation, reconstruct the block ending at throughLine using its recorded goals, explaining signs and intermediate relations.',
  'For why, include lemma in that step’s uses. Check its exact premises and substitution and explain the inference it makes possible. Depth and premise counts prioritize reading only. Never print ranks or infer extra conditions from them. Keep the main proof self-contained.',
].join('\n');
