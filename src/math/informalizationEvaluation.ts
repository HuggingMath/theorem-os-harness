import fs from 'node:fs';
import path from 'node:path';
import { randomInt, randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  bindReadingArticle,
  guideInput,
  proofArticleGuide,
  readingInput,
  readingErrors,
  readingReviewSchema,
  type ReadingInput,
} from './informalizationReading';
import { informalizationDigest, readInformalizationArtifact, informalizationOutputRoute } from './informalization';
import { inspectScopedLeanDeclarations } from './leanSource';
import { mathDigest, readMathText, writeMathJsonDurable, syncMathDirectory } from './mathRuntimeIo';
import { assertMathCanonicalPath, repositoryRelativePath } from './paths';

const digest = z.string().regex(/^[a-f0-9]{64}$/u);
const text = z.string().refine(value => !!value.trim());
const layerSchema = z.enum(['brief', 'main', 'lemmas']);
const articleSchema = z
  .object({
    language: z.enum(['zh', 'en']),
    title: text,
    statement: text,
    overview: z.string(),
    route: z.array(text),
    paragraphs: z.array(text).min(1),
  })
  .strict();
const defectSchema = z
  .object({ kind: text, paragraph: z.number().int().nonnegative(), replacement: text, reason: text })
  .strict();
const controlsSchema = z
  .array(z.object({ target: text, source: text, article: articleSchema, defect: defectSchema }).strict())
  .min(1)
  .max(256);
const packetSchema = z
  .object({
    schema: z.literal('theorem-os.reading-packet.v1'),
    studyDigest: digest,
    items: z
      .array(
        articleSchema.extend({
          schema: z.literal('theorem-os.informalization-reader.v1'),
          inputDigest: digest,
          readingLayer: layerSchema.optional(),
        }),
      )
      .min(1),
    packetDigest: digest,
  })
  .strict();

const limit = 32 * 1024 * 1024;
function json(file: string): unknown {
  const absolute = path.resolve(file);
  assertMathCanonicalPath(absolute);
  return JSON.parse(readMathText(absolute, limit));
}
export function readReadingPacket(file: string) {
  const packet = packetSchema.parse(json(file));
  const { packetDigest, ...payload } = packet;
  if (
    informalizationDigest(payload) !== packetDigest ||
    packet.items.some(
      ({ schema: _, inputDigest, ...article }) => bindReadingArticle(article).inputDigest !== inputDigest,
    )
  )
    throw new Error('reading_packet_changed');
  return packet;
}
export function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function checkedSource(file: string, source: string, target: string) {
  const relative = repositoryRelativePath(source);
  if (!relative?.endsWith('.lean')) throw new Error('reading_source_invalid');
  const sourceFile = path.resolve(path.dirname(file), relative);
  assertMathCanonicalPath(sourceFile);
  const lean = readMathText(sourceFile, 2 * 1024 * 1024);
  if (!inspectScopedLeanDeclarations(lean).some(d => d.kind === 'theorem' && d.qualifiedName === target))
    throw new Error('reading_target_missing: ' + target);
  return mathDigest(lean);
}
function prepareControls(file: string, data: unknown) {
  const targets = new Set<string>();
  return shuffle(controlsSchema.parse(data)).map(({ source, target, article, defect }) => {
    const sourceDigest = checkedSource(file, source, target),
      id = sourceDigest + ':' + target;
    if (targets.has(id)) throw new Error('reading_duplicate_target');
    targets.add(id);
    const changed = structuredClone(article);
    const { paragraph, replacement } = defect;
    if (paragraph > article.paragraphs.length) throw new Error('reading_paragraph_missing');
    const original = paragraph ? article.paragraphs[paragraph - 1] : article.statement;
    if (replacement.trim() === original.trim()) throw new Error('reading_unchanged_control');
    if (paragraph) changed.paragraphs[paragraph - 1] = replacement;
    else changed.statement = replacement;
    const good = bindReadingArticle(article),
      bad = bindReadingArticle(changed);
    return {
      good,
      bad,
      key: {
        target,
        sourceDigest,
        reference: good.inputDigest,
        mutation: bad.inputDigest,
        kind: defect.kind,
        paragraph,
        reason: defect.reason,
      },
    };
  });
}

const articleKey = z
  .object({ target: text, requestDigest: digest, inputDigest: digest, policy: text.nullable() })
  .strict();

const draftKey = z.object({ target: text, inputDigest: digest, draft: z.literal(true) }).strict();
const pairedKey = z.union([articleKey, draftKey]);
const draftPair = z
  .object({
    schema: z.literal('theorem-os.reading-drafts.v1'),
    source: text,
    target: text,
    baseline: articleSchema,
    candidate: articleSchema,
  })
  .strict();

function studyDraft(article: z.infer<typeof articleSchema>, target: string, sourceDigest: string) {
  const item = bindReadingArticle({ ...article, overview: '', route: [] });
  return {
    item,
    identity: informalizationDigest({ sourceDigest, target, language: article.language }),
    key: { target, inputDigest: item.inputDigest, draft: true as const },
  };
}

function studyLayer(directory: string, layer: z.infer<typeof layerSchema>) {
  const evidence = readInformalizationArtifact(directory);
  const final = evidence.batches.at(-1)!;
  const main = final.writer.sections.at(-1)!;
  const sections = evidence.batches.flatMap(batch => batch.writer.sections);
  const { target, language, requestDigest } = evidence;
  const select = () => {
    if (layer !== 'lemmas') return [main];
    const guide = proofArticleGuide(final.reading?.plan);
    const direct = new Set(evidence.outline.units.at(-1)!.proofDependencies);
    const names = new Set(guide ? guide.lemmas.map(item => item.declaration) : main.proof.flatMap(step => step.uses));
    const lemmas = sections.filter(
      section =>
        section !== main && section.proof.length && direct.has(section.declaration) && names.has(section.declaration),
    );
    if (!lemmas.length) throw new Error('reading_no_explained_lemmas');
    return lemmas;
  };
  const selected = select();
  const items = selected.map(section => {
    if (layer === 'brief')
      return guideInput(language, section, final.writer.overview!, informalizationOutputRoute(final.writer));
    return bindReadingArticle({
      language,
      readingLayer: layer,
      title: section.title,
      statement: section.statement,
      overview: '',
      route: [],
      paragraphs: section.proof.map(step => step.text),
    });
  });
  const entries = selected.map(({ declaration }, i) => ({
    target: declaration,
    requestDigest,
    inputDigest: items[i]!.inputDigest,
    policy: evidence.explanationPolicy ?? null,
  }));
  return { items, key: { layer, target, entries } };
}

function studyArticle(directory: string, proofOnly: boolean) {
  const evidence = readInformalizationArtifact(directory);
  const writer = evidence.batches.at(-1)!.writer;
  const main = writer.sections.at(-1)!;
  const item = readingInput(
    evidence.language,
    main,
    proofOnly ? '' : writer.overview!,
    proofOnly ? null : informalizationOutputRoute(writer),
  );
  const identity = informalizationDigest({
    target: evidence.target,
    language: evidence.language,
    toolchain: evidence.toolchain,
    mathlibRevision: evidence.mathlibRevision,
    sources: evidence.sources
      .map(({ module, sha256 }) => ({ module, sha256 }))
      .sort((a, b) => a.module.localeCompare(b.module)),
  });
  const key = {
    target: evidence.target,
    requestDigest: evidence.requestDigest,
    inputDigest: item.inputDigest,
    policy: evidence.explanationPolicy ?? null,
  };
  return { item, identity, key };
}

/** Keep the key with the coordinator. Each packet shows just one variant of each source theorem. */
export function prepareReadingStudy({
  directory,
  input,
  artifact,
  compare,
  layer,
}: {
  directory: string;
  input?: string;
  artifact?: string;
  compare?: string;
  layer?: string;
}) {
  directory = path.resolve(directory);
  assertMathCanonicalPath(directory);
  if (fs.existsSync(directory)) throw new Error('reading_directory_exists');
  if (Boolean(input) === Boolean(artifact)) throw new Error('Provide either --input or --artifact.');
  if (compare && !artifact) throw new Error('--compare requires --artifact.');
  if (layer !== undefined && (!artifact || compare)) throw new Error('--layer requires a single --artifact.');
  const focused = artifact && layer !== undefined ? studyLayer(artifact, layerSchema.parse(layer)) : undefined;
  const data = input ? json(input) : undefined;
  const drafts = input && !Array.isArray(data) ? draftPair.parse(data) : undefined;
  const pairs = input && !drafts ? prepareControls(input, data) : [];
  const sheets: ReadingInput[][] = input || compare ? [[], []] : [[]];
  if (focused) sheets[0].push(...focused.items);
  const article = artifact && !focused ? studyArticle(artifact, !!compare) : undefined;
  type Variant = ReturnType<typeof studyDraft> | ReturnType<typeof studyArticle>;
  let baseline: Variant | undefined = article;
  let candidate: Variant | undefined = compare ? studyArticle(compare, true) : undefined;
  if (input && drafts) {
    const source = checkedSource(input, drafts.source, drafts.target);
    baseline = studyDraft(drafts.baseline, drafts.target, source);
    candidate = studyDraft(drafts.candidate, drafts.target, source);
  }
  if (baseline && candidate) {
    if (candidate.identity !== baseline.identity) throw new Error('reading_different_proof_or_language');
    const side = randomInt(2);
    sheets[side].push(baseline.item);
    sheets[1 - side].push(candidate.item);
  } else if (baseline) sheets[0].push(baseline.item);
  const key = {
    schema: 'theorem-os.reading-key.v1',
    nonce: randomUUID(),
    controls: pairs.map(pair => pair.key),
    ...(focused ? { focus: focused.key } : {}),
    ...(baseline && candidate
      ? { comparison: { baseline: baseline.key, candidate: candidate.key, proofDigest: baseline.identity } }
      : article
        ? { article: article.key }
        : {}),
  };
  const flip = randomInt(2);
  for (const [index, { good, bad }] of pairs.entries()) {
    const side = (index + flip) % 2;
    sheets[side].push(good);
    sheets[1 - side].push(bad);
  }
  if (new Set(sheets.flat().map(item => item.inputDigest)).size !== sheets.flat().length)
    throw new Error('reading_duplicate_article');
  sheets.forEach(shuffle);
  const study = { ...key, forms: sheets.map(items => items.map(item => item.inputDigest)) };
  const studyDigest = informalizationDigest(study);
  const stage = directory + '.tmp-' + randomUUID();
  fs.mkdirSync(stage, { mode: 0o700, recursive: true });
  writeMathJsonDurable(path.join(stage, 'private.json'), study, 0o400);
  const packets = sheets.map((items, index) => {
    const payload = { schema: 'theorem-os.reading-packet.v1', studyDigest, items };
    const name = index ? 'B.json' : 'A.json';
    writeMathJsonDurable(path.join(stage, name), { ...payload, packetDigest: informalizationDigest(payload) }, 0o400);
    readReadingPacket(path.join(stage, name));
    return path.join(directory, name);
  });
  fs.renameSync(stage, directory);
  syncMathDirectory(path.dirname(directory));
  return { directory, studyDigest, packets };
}

const keySchema = z
  .object({
    schema: z.literal('theorem-os.reading-key.v1'),
    nonce: z.string().uuid(),
    forms: z.array(z.array(digest)).min(1).max(2),
    article: articleKey.optional(),
    focus: z
      .object({ layer: layerSchema, target: text, entries: z.array(articleKey).min(1) })
      .strict()
      .optional(),
    comparison: z.object({ baseline: pairedKey, candidate: pairedKey, proofDigest: digest }).strict().optional(),
    controls: z.array(
      z
        .object({
          target: text,
          sourceDigest: digest,
          reference: digest,
          mutation: digest,
          kind: text,
          paragraph: z.number().int().nonnegative(),
          reason: text,
        })
        .strict(),
    ),
  })
  .strict();
const grade = z.number().int().min(0).max(2);
const ratings = z.object({ correctness: grade, completeness: grade, insight: grade, reconstruction: grade }).strict();
const response = readingReviewSchema.extend({ ratings: ratings.optional() });
const answerFile = z
  .object({
    schema: z.literal('theorem-os.reading-answers.v1'),
    origin: z.enum(['human', 'model', 'replay']),
    packetDigest: digest,
    reviews: z.array(response),
  })
  .strict();

/** Scores location agreement with the controls. Quality ratings remain separate reader observations. */
export function scoreReadingStudy(directory: string, files: string[]) {
  const study = keySchema.parse(json(path.join(directory, 'private.json')));
  const studyDigest = informalizationDigest(study);
  const packets = study.forms.map((order, index) => {
    const packet = readReadingPacket(path.join(directory, index ? 'B.json' : 'A.json'));
    if (
      packet.studyDigest !== studyDigest ||
      informalizationDigest(order) !== informalizationDigest(packet.items.map(item => item.inputDigest))
    )
      throw new Error('reading_study_changed');
    return packet;
  });
  const answers = new Map<string, z.infer<typeof response>>();
  const seen = new Set<string>();
  const submissions = files.map(file => answerFile.parse(json(file)));
  if (new Set(submissions.map(s => s.origin)).size !== 1) throw new Error('reading_single_origin_required');
  for (const submission of submissions) {
    const packet = packets.find(item => item.packetDigest === submission.packetDigest);
    if (!packet) throw new Error('reading_packet_unbound');
    if (seen.has(packet.packetDigest)) throw new Error('reading_duplicate_packet');
    seen.add(packet.packetDigest);
    for (const answer of submission.reviews) {
      const { ratings: _, ...review } = answer;
      const item = packet.items.find(item => item.inputDigest === review.inputDigest);
      if (!item) throw new Error('reading_review_unbound');
      if (answers.has(review.inputDigest)) throw new Error('reading_duplicate_review');
      const problems = readingErrors(item, review);
      if (problems.length) throw new Error(problems.join(' '));
      answers.set(review.inputDigest, answer);
    }
  }
  const count = study.controls.length;
  const controls = {
    references: count,
    mutations: count,
    clean: 0,
    falseAlarms: 0,
    missed: 0,
    misplaced: 0,
    localized: 0,
    precise: 0,
    pairedSuccesses: 0,
  };
  const cases = study.controls.map(({ reference, mutation, ...key }) => {
    const original = answers.get(reference),
      changed = answers.get(mutation);
    const clean = original?.gaps.length === 0;
    if (clean) controls.clean++;
    else if (original) controls.falseAlarms++;
    const locations = new Set(changed?.gaps.map(gap => gap.paragraph));
    const localized = locations.has(key.paragraph);
    const precise = localized && locations.size === 1;
    if (changed) {
      if (!locations.size) controls.missed++;
      else if (!localized) controls.misplaced++;
      else controls.localized++;
      if (precise) controls.precise++;
      if (clean && precise) controls.pairedSuccesses++;
    }
    return { ...key, reference: original ?? null, mutation: changed ?? null };
  });
  function distribution(variant: 'reference' | 'mutation') {
    const axis = (name: keyof z.infer<typeof ratings>) => {
      const counts = [0, 0, 0];
      for (const record of cases) {
        const grade = record[variant]?.ratings?.[name];
        if (grade !== undefined) counts[grade]++;
      }
      return counts;
    };
    return {
      correctness: axis('correctness'),
      completeness: axis('completeness'),
      insight: axis('insight'),
      reconstruction: axis('reconstruction'),
    };
  }
  const comparisonEntry = (key: z.infer<typeof pairedKey>) => {
    const article = packets.flatMap(packet => packet.items).find(item => item.inputDigest === key.inputDigest);
    if (!article) throw new Error('reading_study_changed');
    return {
      ...key,
      paragraphs: article.paragraphs.length,
      proofCharacters: Array.from(article.paragraphs.join('').replace(/\s/gu, '')).length,
      review: answers.get(key.inputDigest) ?? null,
    };
  };
  const total = packets.reduce((sum, p) => sum + p.items.length, 0);
  return {
    schema: 'theorem-os.reading-scores.v1',
    origin: submissions[0].origin,
    studyDigest,
    total,
    missing: total - answers.size,
    controls,
    cases,
    ...(count ? { ratings: { references: distribution('reference'), mutations: distribution('mutation') } } : {}),
    ...(study.comparison
      ? {
          comparison: {
            proofDigest: study.comparison.proofDigest,
            baseline: comparisonEntry(study.comparison.baseline),
            candidate: comparisonEntry(study.comparison.candidate),
          },
        }
      : {}),
    ...(study.focus ? { focus: { ...study.focus, entries: study.focus.entries.map(comparisonEntry) } } : {}),
    ...(study.article ? { article: { ...study.article, review: answers.get(study.article.inputDigest) ?? null } } : {}),
  };
}
