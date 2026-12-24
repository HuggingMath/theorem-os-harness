import type { WebExplanationDocument, WebExplanationLines } from './shared';

/** Only local lemmas have a proof the reader can open. Older reports recorded citations alone. */
export function lemmaIndex(document: WebExplanationDocument) {
  const sections = document.sections;
  const owned = new Map(sections.map((section, index) => [section.name, index]));
  const sites = sections.map((): { section: number; step: number }[] => []);
  const references = sections.map((section, source) => {
    const dependencies = section.lemmaDependencies && new Set(section.lemmaDependencies);
    return section.steps.map((step, paragraph) => {
      const citations = new Map<number, number>();
      step.uses.forEach((use, index) => {
        const target = owned.get(use.name);
        if (target === undefined || target === source || citations.has(target)) return;
        const lemma = sections[target]!;
        if (lemma.target || lemma.kind !== 'theorem' || (dependencies && !dependencies.has(use.name))) return;
        citations.set(target, index);
        sites[target]!.push({ section: source, step: paragraph });
      });
      return citations;
    });
  });
  const sourceLines = new Map(document.sourceIndex?.map(item => [item.name, item.lines.start]));
  const sourceFiles = sections.map(section =>
    document.sourceFiles?.findLast(file => file.offset < section.lines.start),
  );
  const main = owned.get(document.target);
  const applications = (document.articleGuide?.lemmas ?? []).flatMap(item => {
    const index = owned.get(item.declaration);
    if (main === undefined || index === undefined || !references[main]?.[item.paragraph - 1]?.has(index)) return [];
    return [{ ...item, index }];
  });
  return {
    sections,
    owned,
    references,
    sites,
    sourceLines,
    sourceFiles,
    applications,
  };
}

export type ProofPassage = {
  section: number;
  step?: number;
  kind:
    | 'current'
    | 'why'
    | 'motivation'
    | 'calculation'
    | 'statement'
    | 'lemma'
    | 'definition'
    | 'earlier'
    | 'later'
    | 'application'
    | 'neighbor';
  text: string;
  lines: WebExplanationLines[];
};

export type ProofAnswer = { answer: string; sources: ProofPassage[] };

/** Only direct recorded dependencies count as premises or uses. In a lemma, a
 * citation of its conclusion does not establish which intermediate step was used. */
export function proofPassages(
  document: WebExplanationDocument,
  section: number,
  step: number,
  index = lemmaIndex(document),
) {
  const source = document.sections[section];
  const focus = source?.steps[step];
  if (!focus) return [];
  const passages: ProofPassage[] = [{ section, step, kind: 'current', text: focus.text, lines: focus.lines }];
  for (const detail of focus.details ?? [])
    passages.push({ section, step, kind: detail.kind, text: detail.text, lines: [detail.lines] });
  const statement = (id: number, kind: ProofPassage['kind']) => {
    const item = document.sections[id]!;
    if (item.statement) passages.push({ section: id, kind, text: item.statement, lines: [item.signature] });
  };
  statement(section, 'statement');
  const seen = new Set([section + '-' + step]);
  const paragraph = (id: number, position: number, kind: ProofPassage['kind']) => {
    const key = id + '-' + position;
    const item = document.sections[id]?.steps[position];
    if (!item || seen.has(key)) return;
    seen.add(key);
    passages.push({ section: id, step: position, kind, text: item.text, lines: item.lines });
  };
  for (const id of index.references[section]![step]!.keys()) statement(id, 'lemma');
  for (const name of new Set(focus.uses.map(use => use.name))) {
    const id = index.owned.get(name);
    if (id !== undefined && id !== section && document.sections[id]!.kind === 'definition') statement(id, 'definition');
  }
  if (source.target) {
    const dependencies = document.paragraphDependencies ?? [];
    for (const n of dependencies[step] ?? []) if (n <= step) paragraph(section, n - 1, 'earlier');
    dependencies.forEach((earlier, next) => {
      if (next > step && earlier.includes(step + 1)) paragraph(section, next, 'later');
    });
  } else {
    for (const site of index.sites[section]!) paragraph(site.section, site.step, 'application');
  }
  paragraph(section, step - 1, 'neighbor');
  paragraph(section, step + 1, 'neighbor');
  return passages;
}

const passageFilters = {
  why: ['why', 'calculation', 'motivation', 'current'],
  premises: ['earlier', 'lemma', 'definition', 'statement'],
  uses: ['later', 'application'],
  motivation: ['motivation'],
  calculation: ['calculation'],
} satisfies Record<string, ProofPassage['kind'][]>;
export type PassageFilter = keyof typeof passageFilters;

function intent(question: string): PassageFilter | undefined {
  if (/后面|后续|哪里用|用在|何处用|哪一步用|where .*us|used (later|in)|what .*for/iu.test(question)) return 'uses';
  if (/为什么要|为何要|动机|构造|why (choose|introduce|construct)|motivat/iu.test(question)) return 'motivation';
  if (/计算|展开|怎么算|how .*comput|calculat|expand/iu.test(question)) return 'calculation';
  if (/用到|用了|依赖|哪些条件|前提|假设|引理|assumption|hypothes|lemma|depend|premise/iu.test(question))
    return 'premises';
  if (/为什么|为何|怎么得|如何推|\bwhy\b|how does/iu.test(question)) return 'why';
}

/** Free text searches the local evidence, never unrelated paragraphs from the full proof. */
export function matchingPassages(passages: ProofPassage[], question: string, filter = intent(question)) {
  // A request such as “为什么要用整系数条件” may be explained in a reason rather than a motivation.
  if (
    filter === 'motivation' &&
    !passages.some(passage => passage.kind === 'motivation') &&
    /为什么|为何|\bwhy\b/iu.test(question)
  )
    filter = 'why';
  const kinds: readonly ProofPassage['kind'][] = filter ? passageFilters[filter] : [];
  const terms = new Set(
    question
      .toLowerCase()
      .match(/[a-z\d_]{2,}|\p{Script=Han}+/gu)
      ?.flatMap(word => {
        if (!/\p{Script=Han}/u.test(word)) return [word];
        return Array.from(word.slice(1), (_, i) => word.slice(i, i + 2));
      }),
  );
  const matches = passages.map(passage => {
    const rank = kinds.indexOf(passage.kind);
    const prose = passage.text.toLowerCase();
    let hits = 0;
    for (const term of terms) if (prose.includes(term)) hits++;
    return { passage, rank, hits };
  });
  return matches
    .filter(({ rank, hits }) => (filter ? rank >= 0 : hits > 0))
    .sort((a, b) => a.rank - b.rank || b.hits - a.hits)
    .map(item => item.passage);
}
