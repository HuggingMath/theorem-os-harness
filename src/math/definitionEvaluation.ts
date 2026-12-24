import { randomInt, randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  checkDefinitionReply,
  definitionDigest,
  definitionRequest,
  extractionTask,
  genericDefinition,
  readDefinitionLibrary,
} from './definitionLearning';
import { shuffle } from './informalizationEvaluation';
import { deriveFormalizationRoleOutputJsonSchema } from './formalizationRoleContract';

const text = z
  .string()
  .max(16_000)
  .refine(s => !!s.trim());
const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/u);
const item = z.object({ id, family: id, problem: text, equivalent: text, error: text }).strict();
const source = item.extend({ baseline: text, candidate: text, solution: text, rubric: z.array(text).length(2) });
const held = item.extend({
  kind: z.enum(['direct', 'context', 'boundary', 'irrelevant']),
  mode: z.enum(['prove', 'decide']),
  rubric: z.array(text).length(3),
});
const group = z
  .object({
    topic: id,
    hint: z.object({ definition: text, cue: text, firstMove: text }).strict(),
    sources: z.array(source).length(2),
    held: z.array(held).length(4),
  })
  .strict();
const pilot = z
  .object({ schema: z.literal('theorem-os.definition-pilot.v1'), groups: z.array(group).length(3) })
  .strict();
const origin = z.enum(['human', 'model', 'preset']);
const roster = z.array(z.object({ id, level: id, origin }).strict()).max(1000);
const arms = ['none', 'definition', 'full'] as const;
const config = z
  .object({ model: text, effort: z.enum(['low', 'high', 'max']), seconds: z.number().int().positive().max(3600) })
  .strict();
const solverReply = z
  .object({ firstMove: text, conclusion: z.enum(['established', 'refuted', 'undetermined']), argument: text })
  .strict();
const assignment = roster.element.extend({ version: z.enum(['baseline', 'candidate']), packet: id });
const ticket = z
  .object({
    key: id,
    task: z.enum(['reading', 'transfer', 'solver', 'extract']),
    item: id,
    packet: id.optional(),
    arm: z.enum(arms).optional(),
  })
  .strict();
const frozen = z
  .object({
    pilot,
    config,
    assignments: z.array(assignment),
    tickets: z.array(ticket),
    requestDigests: z.record(z.string()),
  })
  .strict();
type Ticket = z.infer<typeof ticket>;
export type Study = z.infer<typeof frozen> & { studyDigest: string };
const distinct = (items: string[]) => items.length === new Set(items).size;
const normal = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{N}\p{P}\s]/gu, '');
export function checkPilot(raw: unknown) {
  const data = pilot.parse(raw);
  const items = data.groups.flatMap(g => [...g.sources, ...g.held]);
  if (
    !distinct(data.groups.map(g => g.topic)) ||
    !distinct(items.map(q => q.id)) ||
    !distinct(items.map(q => q.family)) ||
    !distinct(items.map(q => normal(q.problem)))
  )
    throw new Error('Duplicate item or solution family.');
  for (const group of data.groups) {
    if (!distinct(group.held.map(q => q.kind)) || group.sources.some(s => s.baseline === s.candidate))
      throw new Error('Incomplete controls.');
    if (group.held.some(q => /选修课|同和|自然数的和|奇数个数|数对.*积/u.test(q.problem)))
      throw new Error('Calibration item in holdout.');
    checkLeakage(data, group.hint);
  }
  return data;
}
function checkLeakage(data: z.infer<typeof pilot>, hint: unknown) {
  const rendered = JSON.stringify(hint).normalize('NFKC');
  const prohibited = data.groups.flatMap(g => [
    ...g.sources.flatMap(s => [s.problem, s.solution]),
    ...g.held.flatMap(q => [q.problem, ...q.rubric]),
  ]);
  if (
    prohibited.some(s => rendered.includes(s.normalize('NFKC'))) ||
    /(?:^|[^a-zA-Z])(?:[3-9]|[0-9]{2,})(?![a-zA-Z])|选修课|同和|奇数个数|\(1,3\)/u.test(rendered)
  )
    throw new Error('Possible answer or constant leak.');
}
export function preparePilot(raw: unknown, people: unknown, settings: unknown): Study {
  const data = checkPilot(raw);
  const readers = roster.parse(people);
  if (!distinct(readers.map(r => r.id))) throw new Error('Duplicate reader.');
  const strata = new Map<string, typeof readers>();
  for (const reader of readers) {
    const key = reader.origin + ':' + reader.level;
    if (!strata.has(key)) strata.set(key, []);
    strata.get(key)!.push(reader);
  }
  const assignments = [...strata.values()].flatMap(rows => {
    const first = randomInt(2);
    return shuffle(rows).map((r, i) => ({
      ...r,
      packet: randomUUID(),
      version: (i + first) % 2 ? ('candidate' as const) : ('baseline' as const),
    }));
  });
  const tickets: Ticket[] = [];
  for (const g of data.groups) {
    tickets.push({ key: randomUUID(), task: 'extract', item: g.topic });
    for (const q of g.held)
      for (const arm of arms) tickets.push({ key: randomUUID(), task: 'solver', item: q.id, arm });
    for (const { packet } of assignments) {
      for (const s of g.sources) tickets.push({ key: randomUUID(), task: 'reading', item: s.id, packet });
      for (const q of g.held) tickets.push({ key: randomUUID(), task: 'transfer', item: q.id, packet });
    }
  }
  const payload = { pilot: data, assignments, tickets: shuffle(tickets), config: config.parse(settings) };
  const requestDigests = requestHashes(payload);
  return { ...payload, requestDigests, studyDigest: definitionDigest({ ...payload, requestDigests }) };
}
export function readPilot(raw: unknown): Study {
  const { studyDigest, ...payload } = frozen.extend({ studyDigest: text }).parse(raw);
  if (
    studyDigest !== definitionDigest(payload) ||
    definitionDigest(requestHashes(payload)) !== definitionDigest(payload.requestDigests)
  )
    throw new Error('Pilot changed.');
  return { ...payload, studyDigest };
}
function sources(g: z.infer<typeof group>) {
  return extractionTask(g.sources.map(({ problem, solution }, i) => ({ id: 'source-' + (i + 1), problem, solution })));
}
export function readerPacket(study: Study, reader: Study['assignments'][number]) {
  const entries = study.tickets.filter(t => t.packet === reader.packet);
  const groups = study.pilot.groups;
  const reading = entries
    .filter(t => t.task === 'reading')
    .map(({ item, key }) => {
      const s = groups.flatMap(g => g.sources).find(s => s.id === item)!;
      return { key, problem: s.problem, paragraphs: [s[reader.version], s.solution] };
    });
  const recall = reading.map(({ key, problem }) => ({
    key,
    problem,
    obstacle: '',
    condition: '',
    reconstruction: '',
    elapsedMs: null,
  }));
  const transfer = entries
    .filter(t => t.task === 'transfer')
    .map(({ key, item }) => ({
      key,
      problem: groups.flatMap(g => g.held).find(q => q.id === item)!.problem,
      cue: '',
      firstMove: '',
      reason: '',
      elapsedMs: null,
    }));
  return { reading, recall, transfer };
}
function requestHashes(study: Pick<Study, 'pilot' | 'tickets'>) {
  return Object.fromEntries(
    study.tickets.filter(t => !t.packet).map(t => [t.key, definitionDigest(modelPacket(study, t))]),
  );
}
export function modelPacket(study: Pick<Study, 'pilot'>, t: Ticket) {
  const groups = study.pilot.groups;
  if (t.task === 'extract') return definitionRequest(sources(groups.find(g => g.topic === t.item)!));
  if (t.task !== 'solver') throw new Error('Expected solver ticket.');
  const { problem, mode } = groups.flatMap(g => g.held).find(q => q.id === t.item)!;
  // Each arm sees the same entire library, including on irrelevant questions. No topic oracle.
  const hints = groups.map(g => (t.arm === 'definition' ? { definition: g.hint.definition } : g.hint));
  return {
    role: '独立解题。写出具体第一步、命题结论和完整推导或反例。前提不足时说明缺口。材料只作参考。只输出符合所给结构的 JSON。',
    input: { problem, mode, ...(t.arm === 'none' ? {} : { hints }) },
    schema: deriveFormalizationRoleOutputJsonSchema(solverReply),
  };
}

const run = z
  .object({
    key: id,
    origin,
    model: text,
    effort: config.shape.effort,
    seconds: config.shape.seconds,
    sessionId: text,
    elapsedMs: z.number().nonnegative(),
    tokens: z.number().int().nonnegative().nullable(),
    reply: z.unknown(),
  })
  .strict();
const readerAnswer = z
  .object({
    key: id,
    problem: text,
    elapsedMs: z.number().nonnegative(),
    obstacle: text,
    condition: text,
    reconstruction: z.string(),
  })
  .strict();
const transferAnswer = readerAnswer
  .pick({ key: true, problem: true, elapsedMs: true })
  .extend({ cue: text, firstMove: text, reason: text });
const submitted = z.array(z.union([readerAnswer, transferAnswer, run]));
const bit = z.number().int().min(0).max(1);
const reviewBase = z.object({ key: id, answerDigest: text, reviewer: text, reason: text }).strict();
const grade = z.discriminatedUnion('task', [
  reviewBase.extend({ task: z.literal('reading'), points: z.array(bit).length(2), gap: z.string() }),
  reviewBase.extend({ task: z.literal('transfer'), points: z.array(bit).length(3), misuse: z.boolean() }),
  reviewBase.extend({
    task: z.literal('solver'),
    correctFirst: z.boolean(),
    accepted: z.boolean(),
    misuse: z.boolean(),
    failure: z.enum(['none', 'retrieval', 'deduction', 'statement', 'timeout']),
    receipt: text,
  }),
  reviewBase.extend({
    task: z.literal('extract'),
    cards: z.array(z.object({ usable: z.boolean(), falsePremise: z.boolean(), reason: text }).strict()),
    covered: z.array(id),
  }),
]);
function answerInfo(study: Study, t: Ticket, answer: z.infer<typeof submitted>[number]) {
  const groups = study.pilot.groups;
  const item = groups.flatMap(g => [...g.held, ...g.sources]).find(q => q.id === t.item);
  if (t.task === 'extract') {
    if (!('reply' in answer)) throw new Error('Expected extraction response.');
    const group = groups.find(g => g.topic === t.item)!;
    const library = readDefinitionLibrary(checkDefinitionReply(sources(group), answer.reply));
    for (const card of library.cards) checkLeakage(study.pilot, genericDefinition(card));
    return {
      answer: library.cards,
      rubric: group.sources.map(({ problem, solution, rubric, equivalent, error }, i) => ({
        id: 'source-' + (i + 1),
        problem,
        solution,
        rubric,
        equivalent,
        error,
      })),
    };
  }
  if (!item) throw new Error('Unknown study item.');
  const { problem, rubric, error, equivalent } = item;
  if (t.task === 'solver') {
    if (!('reply' in answer)) throw new Error('Expected solver response.');
    return { problem, rubric, error, equivalent, answer: solverReply.parse(answer.reply) };
  }
  if (!('problem' in answer) || answer.problem !== problem || (t.task === 'reading') !== 'obstacle' in answer)
    throw new Error('Mismatched question or phase.');
  const { elapsedMs: _, key: __, problem: ___, ...content } = answer;
  return { problem, rubric, error, equivalent, answer: content };
}
function collected(study: Study, raw: unknown) {
  const answers = submitted.parse(raw);
  const tickets = new Map(study.tickets.map(t => [t.key, t]));
  const sessionIds = new Set<string>();
  if (!distinct(answers.map(a => a.key))) throw new Error('Duplicate answer.');
  return answers.map(a => {
    const t = tickets.get(a.key);
    if (!t) throw new Error('Unknown answer.');
    const reader = study.assignments.find(r => r.packet === t.packet);
    if ('sessionId' in a) {
      if (
        a.model !== study.config.model ||
        a.effort !== study.config.effort ||
        a.seconds !== study.config.seconds ||
        sessionIds.has(a.sessionId)
      )
        throw new Error('Unmatched model, budget or reused session.');
      sessionIds.add(a.sessionId);
    }
    const info = answerInfo(study, t, a);
    return {
      t,
      a,
      info,
      reader,
      origin: reader?.origin ?? ('origin' in a ? a.origin : undefined),
      answerDigest: definitionDigest({ study: study.studyDigest, answer: a }),
    };
  });
}
export function blindGrades(study: Study, answers: unknown) {
  return shuffle(
    collected(study, answers).map(({ t, info, answerDigest }) => {
      const fields = {
        reading: { points: [null, null], gap: '' },
        transfer: { points: [null, null, null], misuse: null },
        solver: { correctFirst: null, accepted: null, misuse: null, failure: null, receipt: '' },
        extract: {
          cards: Array.isArray(info.answer)
            ? info.answer.map(() => ({ usable: null, falsePremise: null, reason: '' }))
            : [],
          covered: [],
        },
      };
      return {
        ...info,
        grade: { key: t.key, answerDigest, task: t.task, reviewer: '', reason: '', ...fields[t.task] },
      };
    }),
  );
}
const sum = (values: number[]) => values.reduce((total, x) => total + x, 0);
function stats(values: number[]) {
  const n = values.length;
  const total = sum(values);
  const mean = n ? total / n : null;
  const variance = n > 1 ? sum(values.map(x => (x - mean!) ** 2)) / (n - 1) : null;
  return { total, n, mean, variance, se: variance === null ? null : Math.sqrt(variance / n) };
}
function rate(values: boolean[]) {
  const { total, n, mean } = stats(values.map(Number));
  if (!n) return { total, n, mean, interval95: null };
  const z = 1.96;
  const center = (total + (z * z) / 2) / (n + z * z);
  const radius = (z * Math.sqrt(n * mean! * (1 - mean!) + (z * z) / 4)) / (n + z * z);
  return { total, n, mean, interval95: [Math.max(0, center - radius), Math.min(1, center + radius)] };
}
function compare(a: ReturnType<typeof stats>, b: ReturnType<typeof stats>) {
  const delta = a.mean === null || b.mean === null ? null : a.mean - b.mean;
  const se = a.se === null || b.se === null ? null : Math.hypot(a.se, b.se);
  return { delta, se };
}
export function scorePilot(study: Study, answers: unknown, raw: unknown) {
  const records = collected(study, answers);
  const grades = z.array(grade).parse(raw);
  const byKey = new Map(records.map(row => [row.t.key, row]));
  if (!distinct(grades.map(g => g.key))) throw new Error('Duplicate grade.');
  const results = grades.map(g => {
    const row = byKey.get(g.key);
    if (!row || row.answerDigest !== g.answerDigest || row.t.task !== g.task)
      throw new Error('Stale or mismatched grade.');
    const { a, t, reader, info } = row;
    if (g.reviewer === reader?.id || ('sessionId' in a && g.reviewer === a.sessionId))
      throw new Error('Independent review required.');
    const held = study.pilot.groups.flatMap(group => group.held).find(q => q.id === t.item);
    if (g.task === 'extract') {
      const group = study.pilot.groups.find(group => group.topic === t.item)!;
      const cards = info.answer;
      if (
        !Array.isArray(cards) ||
        g.cards.length !== cards.length ||
        !distinct(g.covered) ||
        g.cards.some(c => c.usable && c.falsePremise) ||
        g.covered.some(
          q =>
            !group.sources.some((_, index) => 'source-' + (index + 1) === q) ||
            !cards.some((card, i) => g.cards[i]!.usable && card.evidence.some(s => s.id === q)),
        )
      )
        throw new Error('Invalid extraction coverage.');
    }
    if (g.task === 'solver') {
      const conclusion = solverReply.parse(info.answer).conclusion;
      if (
        g.accepted !== (g.failure === 'none') ||
        (g.accepted &&
          (conclusion === 'undetermined' ||
            (conclusion === 'refuted' && held?.mode === 'prove') ||
            a.elapsedMs > study.config.seconds * 1000))
      )
        throw new Error('Invalid acceptance.');
    }
    return { ...row, g, irrelevant: held?.kind === 'irrelevant' };
  });
  const reviewed = new Set(grades.map(g => g.key));
  const cohorts = origin.options.map(origin => {
    const rows = results.filter(r => r.origin === origin);
    function groupScores(version: 'baseline' | 'candidate') {
      const readers = study.assignments.filter(p => p.origin === origin && p.version === version);
      const group = rows.filter(r => r.reader?.version === version);
      function outcome(task: 'reading' | 'transfer') {
        const answers = group.flatMap(({ g, reader, a, irrelevant }) =>
          g.task === task
            ? [
                {
                  packet: reader!.packet,
                  points: sum(g.points),
                  elapsedMs: a.elapsedMs,
                  misuse: g.task === 'transfer' && g.misuse,
                  irrelevant,
                },
              ]
            : [],
        );
        const expected = task === 'reading' ? 6 : 12;
        const scores = readers.flatMap(r => {
          const items = answers.filter(ans => ans.packet === r.packet);
          return items.length === expected ? [sum(items.map(i => i.points)) / expected] : [];
        });
        return {
          completeReaders: stats(scores),
          valid: answers.length,
          expected: expected * readers.length,
          elapsedMs: stats(answers.map(a => a.elapsedMs)),
          irrelevantMisuse: rate(answers.filter(a => a.irrelevant).map(a => a.misuse)),
        };
      }
      return { assigned: readers.length, reading: outcome('reading'), transfer: outcome('transfer') };
    }
    const baseline = groupScores('baseline'),
      candidate = groupScores('candidate');
    const extraction = rows.flatMap(({ g, a }) =>
      g.task === 'extract' ? [{ ...g, elapsedMs: a.elapsedMs, tokens: 'tokens' in a ? a.tokens : null }] : [],
    );
    const cards = extraction.flatMap(e => e.cards);
    const solver = rows.flatMap(({ g, t, a, irrelevant }) =>
      g.task === 'solver' && 'sessionId' in a
        ? [{ ...g, arm: t.arm, item: t.item, tokens: a.tokens, elapsedMs: a.elapsedMs, irrelevant }]
        : [],
    );
    const byArm = arms.map(arm => {
      const items = solver.filter(row => row.arm === arm);
      return {
        arm,
        first: rate(items.map(i => i.correctFirst)),
        accepted: rate(items.map(i => i.accepted)),
        misuse: rate(items.map(i => i.misuse)),
        irrelevantMisuse: rate(items.filter(i => i.irrelevant).map(i => i.misuse)),
        tokens: stats(items.flatMap(i => i.tokens ?? [])),
        elapsedMs: stats(items.map(i => i.elapsedMs)),
      };
    });
    const paired = arms.slice(0, 2).map(arm => {
      const changes = solver
        .filter(r => r.arm === 'full')
        .flatMap(r => {
          const other = solver.find(o => o.item === r.item && o.arm === arm);
          return other ? [{ item: r.item, difference: Number(r.accepted) - Number(other.accepted) }] : [];
        });
      return {
        arm,
        delta: stats(changes.map(c => c.difference)),
        gained: changes.filter(c => c.difference > 0).map(c => c.item),
        lost: changes.filter(c => c.difference < 0).map(c => c.item),
      };
    });
    return {
      origin,
      baseline,
      candidate,
      transfer: compare(candidate.transfer.completeReaders, baseline.transfer.completeReaders),
      reading: compare(candidate.reading.completeReaders, baseline.reading.completeReaders),
      extraction: {
        precision: rate(cards.map(c => c.usable)),
        coverage: rate(extraction.flatMap(e => [e.covered.length >= 1, e.covered.length === 2])),
        falsePremises: rate(cards.map(c => c.falsePremise)),
        empty: rate(extraction.map(e => !e.cards.length)),
        tokensPerSource: stats(extraction.flatMap(e => (e.tokens === null ? [] : [e.tokens / 2]))),
        msPerSource: stats(extraction.map(e => e.elapsedMs / 2)),
      },
      solver: byArm,
      paired,
    };
  });
  return {
    studyDigest: study.studyDigest,
    config: study.config,
    cohorts,
    missing: study.tickets.filter(t => !byKey.has(t.key)),
    ungraded: records.filter(r => !reviewed.has(r.t.key)).map(r => r.t.key),
    items: results.map(({ t, g, a, reader, origin }) => ({
      item: t.item,
      arm: t.arm,
      version: reader?.version,
      origin,
      elapsedMs: a.elapsedMs,
      ...('tokens' in a ? { tokens: a.tokens, sessionId: a.sessionId } : {}),
      ...g,
    })),
  };
}

// Assess the short text itself before a reader sees the question again.
const note = z
  .object({
    key: id,
    problem: text,
    memory: text.refine(value => Array.from(value).length <= 42),
    sessionId: text.optional(),
  })
  .strict();
const noteGrade = reviewBase.extend({ task: z.literal('memory'), points: z.array(bit).length(2) });
function memoryRecords(study: Study, values: unknown) {
  const notes = z.array(note).parse(values);
  const tickets = new Map(study.tickets.filter(t => t.task === 'reading').map(t => [t.key, t]));
  const sources = study.pilot.groups.flatMap(group => group.sources);
  const sessions = notes.flatMap(n => (n.sessionId ? [n.sessionId] : []));
  if (!distinct(notes.map(n => n.key)) || !distinct(sessions)) throw new Error('Duplicate memory or session.');
  return notes.map(n => {
    const ticket = tickets.get(n.key);
    const source = sources.find(s => s.id === ticket?.item);
    const reader = study.assignments.find(r => r.packet === ticket?.packet);
    if (!source || !reader || source.problem !== n.problem) throw new Error('Mismatched memory.');
    const answerDigest = definitionDigest({ study: study.studyDigest, note: n });
    return { note: n, source, reader, answerDigest };
  });
}
export function blindNotes(study: Study, notes: unknown) {
  return shuffle(
    memoryRecords(study, notes).map(({ note, source, answerDigest }) => ({
      answer: note.memory,
      rubric: source.rubric,
      grade: { key: note.key, answerDigest, task: 'memory', reviewer: '', reason: '', points: [null, null] },
    })),
  );
}
export function scoreNotes(study: Study, notes: unknown, raw: unknown) {
  const records = memoryRecords(study, notes);
  const byKey = new Map(records.map(r => [r.note.key, r]));
  const grades = z.array(noteGrade).parse(raw);
  if (!distinct(grades.map(g => g.key))) throw new Error('Duplicate memory grade.');
  const items = grades.map(g => {
    const record = byKey.get(g.key);
    if (!record || g.answerDigest !== record.answerDigest) throw new Error('Stale memory grade.');
    const { note, reader, source } = record;
    if (g.reviewer === reader.id || g.reviewer === note.sessionId) throw new Error('Independent review required.');
    return { ...g, item: source.id, reader: reader.id, version: reader.version, origin: reader.origin };
  });
  const cohorts = origin.options.map(origin => {
    function groupScores(version: 'baseline' | 'candidate') {
      const rows = items.filter(i => i.origin === origin && i.version === version);
      const readers = study.assignments.filter(r => r.origin === origin && r.version === version);
      const count = study.pilot.groups.flatMap(g => g.sources).length;
      const means = readers.flatMap(r => {
        const scores = rows.filter(i => i.reader === r.id).map(i => sum(i.points));
        return scores.length === count ? [sum(scores) / count] : [];
      });
      return {
        valid: rows.length,
        expected: count * readers.length,
        obstacle: rate(rows.map(r => r.points[0] === 1)),
        condition: rate(rows.map(r => r.points[1] === 1)),
        completeReaders: stats(means),
      };
    }
    const baseline = groupScores('baseline');
    const candidate = groupScores('candidate');
    return { origin, baseline, candidate, memory: compare(candidate.completeReaders, baseline.completeReaders) };
  });
  const reviewed = new Set(grades.map(g => g.key));
  return {
    studyDigest: study.studyDigest,
    cohorts,
    missing: study.tickets.filter(t => t.task === 'reading' && !byKey.has(t.key)),
    ungraded: records.filter(r => !reviewed.has(r.note.key)).map(r => r.note.key),
    items,
  };
}
