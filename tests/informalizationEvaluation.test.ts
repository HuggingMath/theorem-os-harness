import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { prepareReadingStudy, readReadingPacket, scoreReadingStudy } from '../src/math/informalizationEvaluation';
import { readingErrors, type ReadingInput } from '../src/math/informalizationReading';

import { writeInformalizationArtifact } from '../src/math/informalization';
import { webExplanationEvidence } from './helpers/webExplanationFixture';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reading-study-'));
  roots.push(dir);
  const input = path.join(dir, 'controls.json');
  const directory = path.join(dir, 'study');
  fs.writeFileSync(
    path.join(dir, 'Control.lean'),
    'theorem hiddenName : 1 + 1 = 2 := rfl\ntheorem second : 2 + 1 = 3 := rfl\n',
  );
  const cases = ['hiddenName', 'second'].map((target, index) => ({
    target,
    source: 'Control.lean',
    article: {
      language: 'en',
      title: 'Counting ' + index,
      statement: 'Adding one gives the successor.',
      overview: 'Compute.',
      route: [],
      paragraphs: ['Use the definition.', index ? 'Two plus one is three.' : 'One plus one is two.'],
    },
    defect: {
      kind: 'calculation',
      paragraph: 2,
      replacement: 'The answer is zero.',
      reason: 'confidential answer key',
    },
  }));
  fs.writeFileSync(input, JSON.stringify(cases));
  return { dir, directory, input, cases };
}
function reply(input: ReadingInput, locations: number[] = []) {
  return {
    inputDigest: input.inputDigest,
    obstacle: 'Identify the successor.',
    idea: 'Count.',
    argument: 'Use the definition of addition.',
    gaps: locations.map(paragraph => ({ paragraph, reason: 'Check the sum.' })),
  };
}
it('gives each reader one variant per theorem, with balanced controls and the production reader contract', () => {
  const { directory, input } = setup();
  prepareReadingStudy({ directory, input });
  const [a, b] = ['A', 'B'].map(name => readReadingPacket(path.join(directory, name + '.json')));
  for (const packet of [a, b]) {
    expect(JSON.stringify(packet)).not.toMatch(/confidential|hiddenName|Control\.lean|calculation|replacement|defect/);
    expect(packet.items).toHaveLength(2);
    expect(packet.items.filter(item => item.paragraphs[1] === 'The answer is zero.')).toHaveLength(1);
    for (const item of packet.items) expect(readingErrors(item, reply(item))).toEqual([]);
  }
  for (const first of a.items) {
    const other = b.items.find(item => item.title === first.title)!;
    expect(other.paragraphs[1]).not.toBe(first.paragraphs[1]);
    expect(other).toEqual({
      ...first,
      inputDigest: other.inputDigest,
      paragraphs: [first.paragraphs[0], other.paragraphs[1]],
    });
  }
  expect(() => prepareReadingStudy({ directory, input })).toThrow(/exists/);
});

function reviewFile(directory: string, form: string, answer: (item: ReadingInput) => unknown) {
  const packet = readReadingPacket(path.join(directory, form + '.json'));
  const file = path.join(directory, form + '.answers.json');
  fs.writeFileSync(
    file,
    JSON.stringify({
      schema: 'theorem-os.reading-answers.v1',
      origin: 'replay',
      packetDigest: packet.packetDigest,
      reviews: packet.items.map(answer).filter(Boolean),
    }),
  );
  return file;
}
it('scores paired detection separately from location, flags extra allegations and keeps missing decisions unknown', () => {
  const { input, directory } = setup();
  prepareReadingStudy({ directory, input });
  const bad = (item: ReadingInput) => item.paragraphs.at(-1) === 'The answer is zero.';
  const a = reviewFile(directory, 'A', item => (bad(item) ? reply(item, [1]) : undefined));
  const b = reviewFile(directory, 'B', item => reply(item, bad(item) ? [1, 2] : [0]));
  expect(scoreReadingStudy(directory, [a, b])).toMatchObject({
    origin: 'replay',
    missing: 1,
    controls: {
      references: 2,
      mutations: 2,
      missed: 0,
      misplaced: 1,
      localized: 1,
      precise: 0,
      falseAlarms: 1,
      clean: 0,
      pairedSuccesses: 0,
    },
  });
  const complete = ['A', 'B'].map(form => reviewFile(directory, form, item => reply(item, bad(item) ? [2] : [])));
  expect(scoreReadingStudy(directory, complete)).toMatchObject({
    missing: 0,
    controls: { precise: 2, clean: 2, pairedSuccesses: 2 },
  });
  expect(() => scoreReadingStudy(directory, [a, a])).toThrow(/duplicate/);
  reviewFile(directory, 'A', item => reply(item, [3]));
  expect(() => scoreReadingStudy(directory, [a])).toThrow(/paragraph/);
  reviewFile(directory, 'A', item => ({ ...reply(item), inputDigest: '0'.repeat(64) }));
  expect(() => scoreReadingStudy(directory, [a])).toThrow(/unbound/);
});

it('blindly evaluates a checked artifact without treating prior approval as a quality label', () => {
  const { dir, directory } = setup();
  const proof = 'theorem hiddenName : 1 + 1 = 2 := rfl';
  const evidence = webExplanationEvidence({
    proof,
    target: 'hiddenName',
    language: 'en',
    exposition: true,
    units: [
      {
        kind: 'theorem',
        name: 'hiddenName',
        snippet: proof,
        statement: 'One plus one is two.',
        statementLinks: [{ text: 'two', lean: '2' }],
        texts: ['Addition gives the successor of one.'],
      },
    ],
  });
  const artifact = writeInformalizationArtifact(dir, evidence);
  expect(() => prepareReadingStudy({ directory, artifact, layer: 'brief' })).toThrow('reading_brief_unavailable');
  expect(() => prepareReadingStudy({ directory, artifact, layer: 'lemmas' })).toThrow('reading_no_explained_lemmas');
  const { packets } = prepareReadingStudy({ directory, artifact });
  expect(packets).toHaveLength(1);
  const packet = readReadingPacket(packets[0]);
  expect(packet.items[0].paragraphs).toEqual(['Addition gives the successor of one.']);
  expect(JSON.stringify(packet)).not.toMatch(
    /deepseek|approved|auditor|preset-only|:= rfl|statementLinks|inputDigest.*obstacle/,
  );
  const ratings = { correctness: 2, completeness: 1, insight: 0, reconstruction: 2 };
  const file = reviewFile(directory, 'A', item => ({ ...reply(item), ratings }));
  expect(scoreReadingStudy(directory, [file])).toMatchObject({
    total: 1,
    missing: 0,
    controls: { references: 0, mutations: 0 },
    article: { target: 'hiddenName', review: { ratings } },
  });
  fs.chmodSync(path.join(artifact, 'proof.md'), 0o600);
  fs.appendFileSync(path.join(artifact, 'proof.md'), 'changed');
  expect(() => prepareReadingStudy({ directory: directory + '-changed', artifact })).toThrow(
    'informalization_artifact_changed',
  );
});

it('isolates the proof stages, body and directly used lemmas from the same verified artifact', () => {
  const { dir, directory } = setup();
  const lemma = 'theorem identity : 1 = 1 := rfl';
  const target = 'theorem result : 1 = 1 := identity';
  const artifact = writeInformalizationArtifact(
    dir,
    webExplanationEvidence({
      proof: lemma + '\n' + target,
      target: 'result',
      language: 'en',
      layered: true,
      units: [
        { kind: 'theorem', name: 'identity', snippet: lemma, texts: ['Reflexivity gives the equality.'] },
        { kind: 'theorem', name: 'result', snippet: target, uses: ['identity'], texts: ['Invoke the identity.'] },
      ],
    }),
  );
  const expected = {
    brief: ['Apply the lemma · The identity follows. · Its hypotheses hold.'],
    main: ['Invoke the identity.'],
    lemmas: ['Reflexivity gives the equality.'],
  };
  for (const [layer, paragraphs] of Object.entries(expected)) {
    const path = directory + '-' + layer;
    const { packets } = prepareReadingStudy({ directory: path, artifact, layer });
    const packet = readReadingPacket(packets[0]!);
    expect(packet.items).toHaveLength(1);
    expect(packet.items[0]).toMatchObject({
      readingLayer: layer,
      paragraphs,
      overview: layer === 'brief' ? 'Combine the lemmas.' : '',
      route: [],
    });
    expect(JSON.stringify(packet)).not.toMatch(/requestDigest|:=|preset-only|reading-key/);
    const answers = reviewFile(path, 'A', item => reply(item));
    expect(scoreReadingStudy(path, [answers])).toMatchObject({
      missing: 0,
      focus: {
        layer,
        target: 'result',
        entries: [{ target: layer === 'lemmas' ? 'identity' : 'result', review: { gaps: [] } }],
      },
    });
  }
  expect(() => prepareReadingStudy({ directory, artifact, compare: artifact, layer: 'main' })).toThrow('--layer');
});

it('keeps authored pairs marked as drafts in the private report only', () => {
  const { directory, input, cases } = setup();
  const { source, target, article } = cases[0]!;
  fs.writeFileSync(
    input,
    JSON.stringify({
      schema: 'theorem-os.reading-drafts.v1',
      source,
      target,
      baseline: article,
      candidate: { ...article, paragraphs: ['Compute the sum.'] },
    }),
  );
  const { packets } = prepareReadingStudy({ directory, input });
  for (const file of packets)
    expect(fs.readFileSync(file, 'utf8')).not.toMatch(/draft|baseline|candidate|Control.lean/);
  const answers = reviewFile(directory, 'A', item => reply(item));
  expect(scoreReadingStudy(directory, [answers])).toMatchObject({
    missing: 1,
    comparison: { baseline: { draft: true, paragraphs: 2 }, candidate: { draft: true, paragraphs: 1 } },
  });
});

it('compares matched proof bodies blindly and recovers each version even with one missing response', () => {
  const { directory } = setup();
  const artifactFor = (
    wording: string,
    language: 'zh' | 'en' = 'en',
    proof = 'theorem hiddenName : 1 + 1 = 2 := rfl',
  ) => {
    const { dir } = setup();
    return writeInformalizationArtifact(
      dir,
      webExplanationEvidence({
        proof,
        language,
        target: 'hiddenName',
        exposition: true,
        units: [
          {
            kind: 'theorem',
            name: 'hiddenName',
            snippet: proof,
            statement: 'One plus one is two.',
            statementLinks: [{ text: 'two', lean: '2' }],
            texts: [wording],
          },
        ],
      }),
    );
  };
  const artifact = artifactFor('Adding one takes the successor.');
  const compare = artifactFor('Take the successor.');
  expect(() => prepareReadingStudy({ directory, artifact, compare: artifact })).toThrow('reading_duplicate_article');
  expect(() => prepareReadingStudy({ directory, artifact, compare: artifactFor('Changed.', 'zh') })).toThrow(
    'reading_different_proof_or_language',
  );
  expect(() =>
    prepareReadingStudy({
      directory,
      artifact,
      compare: artifactFor('Changed.', 'en', 'theorem hiddenName : 1 + 1 = 2 := by rfl'),
    }),
  ).toThrow('reading_different_proof_or_language');
  const { packets } = prepareReadingStudy({ directory, artifact, compare });
  expect(packets).toHaveLength(2);
  for (const packet of packets) {
    const { items } = readReadingPacket(packet);
    expect(items).toMatchObject([{ overview: '', route: [] }]);
    expect(JSON.stringify(items)).not.toMatch(/baseline|candidate|policy|requestDigest|auditor/);
  }
  const files = ['A', 'B'].map(form =>
    reviewFile(directory, form, item => reply(item, item.paragraphs[0]!.startsWith('Take') ? [1] : [])),
  );
  const partial = scoreReadingStudy(directory, files.slice(0, 1));
  expect(partial.missing).toBe(1);
  expect([partial.comparison!.baseline.review, partial.comparison!.candidate.review].filter(Boolean)).toHaveLength(1);
  expect(scoreReadingStudy(directory, files.reverse())).toMatchObject({
    missing: 0,
    comparison: {
      baseline: { paragraphs: 1, proofCharacters: 27, review: { gaps: [] } },
      candidate: { paragraphs: 1, proofCharacters: 17, review: { gaps: [{ paragraph: 1 }] } },
    },
  });
});

it('separates permissive and overcritical replays on the shipped set and reports ordinal ratings by variant', () => {
  const { directory } = setup();
  const { packets } = prepareReadingStudy({ directory, input: path.resolve('examples/informalization/controls.json') });
  expect(packets).toHaveLength(2);
  const run = (all: boolean) =>
    scoreReadingStudy(
      directory,
      ['A', 'B'].map(name =>
        reviewFile(directory, name, item => ({
          ...reply(item, all ? [0, ...item.paragraphs.map((_, index) => index + 1)] : []),
          ratings: { correctness: all ? 0 : 2, completeness: 1, insight: 0, reconstruction: 2 },
        })),
      ),
    );
  expect(run(false)).toMatchObject({
    missing: 0,
    total: 20,
    controls: { clean: 10, missed: 10, pairedSuccesses: 0 },
    ratings: { references: { correctness: [0, 0, 10] }, mutations: { completeness: [0, 10, 0] } },
  });
  expect(run(true)).toMatchObject({
    missing: 0,
    total: 20,
    controls: { falseAlarms: 10, localized: 10, precise: 0, pairedSuccesses: 0 },
  });
});

it('rejects crossed answer files, duplicate reviews, missing targets, and changed articles or keys', () => {
  const { directory, input, cases } = setup();
  const { packets } = prepareReadingStudy({ directory, input });
  const file = reviewFile(directory, 'A', item => reply(item));
  const answer = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ ...answer, reviews: [answer.reviews[0], answer.reviews[0]] }));
  expect(() => scoreReadingStudy(directory, [file])).toThrow(/duplicate_review/);
  const b = readReadingPacket(packets[1]);
  fs.writeFileSync(file, JSON.stringify({ ...answer, packetDigest: b.packetDigest }));
  expect(() => scoreReadingStudy(directory, [file])).toThrow(/unbound/);
  fs.writeFileSync(file, JSON.stringify(answer));
  const second = reviewFile(directory, 'B', item => reply(item));
  fs.writeFileSync(second, fs.readFileSync(second, 'utf8').replace('replay', 'human'));
  expect(() => scoreReadingStudy(directory, [file, second])).toThrow(/single_origin/);
  const key = path.join(directory, 'private.json');
  fs.chmodSync(key, 0o600);
  fs.writeFileSync(key, fs.readFileSync(key, 'utf8').replace('confidential', 'rewritten'));
  expect(() => scoreReadingStudy(directory, [file])).toThrow(/study_changed/);
  fs.chmodSync(packets[1], 0o600);
  fs.writeFileSync(packets[1], fs.readFileSync(packets[1], 'utf8').replace('Compute.', 'Edited.'));
  expect(() => readReadingPacket(packets[1])).toThrow(/changed/);
  cases[0].target = 'absent';
  fs.writeFileSync(input, JSON.stringify(cases));
  expect(() => prepareReadingStudy({ directory: directory + '-2', input })).toThrow(/target_missing/);
  expect(fs.existsSync(directory + '-2')).toBe(false);
});
