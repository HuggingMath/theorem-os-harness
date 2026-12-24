import { describe, expect, it } from 'vitest';
import { checkDefinitionReply, definitionRequest, extractionTask, transferTask } from '../src/math/definitionLearning';
import examples from '../examples/definitions/examples.json';
import reply from '../examples/definitions/reply.json';

const task = extractionTask(examples);
const library = checkDefinitionReply(task, reply);
const question = '已知两个自然数的和，能否确定它们的积？';

describe('reusable definitions', () => {
  it('keeps worked solutions and instance mappings out of a new question', () => {
    const { input } = definitionRequest(transferTask(library, question));
    expect(input).toMatchObject({ concepts: [{ name: reply.cards[0]!.name }], question });
    expect(JSON.stringify(input)).not.toContain('evidence');
    for (const item of examples) expect(JSON.stringify(input)).not.toContain(item.solution);
    expect(() => transferTask(library, '  ' + examples[0]!.problem)).toThrow(/new question/);
  });
  it('rejects misattributed quotes, duplicate support, incomplete mappings and stale replies', () => {
    const card = reply.cards[0]!;
    const row = card.evidence[0]!;
    const check = (evidence: typeof card.evidence) =>
      checkDefinitionReply(task, { ...reply, cards: [{ ...card, evidence }] });
    expect(() => check([{ ...row, solutionQuote: card.evidence[1]!.solutionQuote }])).toThrow(/quote/);
    expect(() => check([row, row])).toThrow(/Duplicate/);
    expect(() => check([{ ...row, bindings: row.bindings.slice(1) }])).toThrow(/mapping/);
    expect(() => checkDefinitionReply(extractionTask(examples.slice(0, 1)), reply)).toThrow(/different input/);
    expect(() => transferTask({ ...library, cards: [] }, question)).toThrow(/changed/);
  });
  it('replays a v1 block as unresolved and treats a counterexample as an application', () => {
    const next = transferTask(library, question);
    const answer = {
      inputDigest: '18b119ad5ca7f60e5b120f4a0a49367e94eedd79cd0053ace0ace14a50f11861',
      suggestions: [
        {
          name: '在同一纤维上取常值',
          questionQuote: '确定它们的积',
          bindings: [
            { symbol: 'q', value: '(a,b)↦a+b' },
            { symbol: 'F', value: '(a,b)↦ab' },
          ],
          status: 'blocked',
          justification: '固定和时可以改变两数的分配。',
          missing: ['同和的数对必须同积，此条件不成立。'],
          firstMove: '取 (1,3) 和 (2,2)，和都为 4，积分别为 3 和 4。',
        },
      ],
    };
    expect(checkDefinitionReply(next, answer)).toMatchObject({
      authority: 'advisory',
      suggestions: [{ status: 'blocked', applicability: 'review', conclusion: 'undetermined' }],
    });
    const { status, ...base } = answer.suggestions[0]!;
    expect(status).toBe('blocked');
    const result = {
      ...base,
      missing: [],
      conceptId: next.concepts[0]!.conceptId,
      applicability: 'applicable',
      conclusion: 'refuted',
      evidence: { kind: 'counterexample', argument: base.firstMove },
    };
    const evaluate = (change = {}, mode: 'decide' | 'prove' = 'decide') => {
      const task = transferTask(library, question, mode);
      return checkDefinitionReply(task, {
        inputDigest: definitionRequest(task).input.inputDigest,
        suggestions: [{ ...result, ...change }],
      });
    };
    expect(evaluate()).toMatchObject({
      suggestions: [{ applicability: 'applicable', conclusion: 'refuted', action: 'independent-check' }],
    });
    expect(evaluate({}, 'prove')).toMatchObject({ suggestions: [{ action: 'review-statement' }] });
    expect(() => evaluate({ conclusion: 'established' })).toThrow(/evidence/);
    expect(() => evaluate({ applicability: 'partial' })).toThrow(/missing/);
    answer.suggestions[0]!.missing = [];
    expect(() => checkDefinitionReply(next, answer)).toThrow(/missing conditions/);
  });
});

import { artifactTask, definitionDigest, observationTask, readDefinitionLibrary } from '../src/math/definitionLearning';
import { lessonSource, lessonWorkflow, resolveLesson } from '../src/math/definitionLesson';
import { renderApprovedInformalization, assertInformalizationEvidence } from '../src/math/informalization';
import { explanationDocument } from '../apps/web/explanation';
import { fiberFixture } from '../examples/definitions/replay';
import v2 from '../examples/definitions/reply.v2.json';
import observed from '../examples/definitions/product.observation.json';
import product from '../examples/definitions/product.reply.json';

describe('anchored definitions', () => {
  const saved = checkDefinitionReply(task, v2);
  it('binds sources, handles collisions by content, and rejects ambiguous positions', () => {
    expect(saved).toMatchObject({ schema: 'theorem-os.definition-library.v2', cards: [{ scope: 'multiple' }] });
    const alternative = { ...v2.cards[0], boundary: 'Require continuity separately.' };
    const both = checkDefinitionReply(task, { ...v2, cards: [v2.cards[0], alternative] });
    expect(transferTask(both, question).concepts).toHaveLength(2);
    const wrong = structuredClone(v2);
    wrong.cards[0]!.evidence[0]!.solutionAt.paragraph = 0;
    expect(() => checkDefinitionReply(task, wrong)).toThrow(/quote/);
    const repeated = extractionTask([{ ...examples[0], solution: examples[0]!.solution.repeat(2) }]);
    const row = v2.cards[0]!.evidence[0]!;
    expect(() =>
      checkDefinitionReply(repeated, {
        inputDigest: definitionDigest(repeated),
        cards: [{ ...v2.cards[0], evidence: [row] }],
      }),
    ).toThrow(/Ambiguous/);
    const leaked = structuredClone(v2);
    leaked.cards[0]!.cue = leaked.cards[0]!.evidence[0]!.effect;
    expect(() => transferTask(checkDefinitionReply(task, leaked), question)).toThrow(/leaked/);
    expect(() => checkDefinitionReply(repeated, v2)).toThrow(/different input/);
    expect(() => readDefinitionLibrary({ ...saved, sources: [] })).toThrow();
  });
  it('keeps the observation blind, allows abstention and checks partial, positive and negative evidence', () => {
    expect(definitionRequest(observationTask(question)).input).not.toHaveProperty('concepts');
    const next = transferTask(saved, question, 'decide', observed);
    expect(checkDefinitionReply(next, product)).toMatchObject({
      suggestions: [{ applicability: 'applicable', conclusion: 'refuted' }],
    });
    expect(() => transferTask(saved, question, 'decide', { ...observed, cues: ['absent'] })).toThrow(/quote/);
    const cases = [
      [
        '同和数对的奇数个数的奇偶性是否相同？',
        '奇数个数',
        '个数模二',
        'applicable',
        'established',
        'argument',
        '每个数的奇偶指标等于其模二余数，相加后模二等于和模二。',
      ],
      [
        '在每条纤维上取常值能否得到连续分解？',
        '连续分解',
        '函数值',
        'partial',
        'undetermined',
        'obligation',
        '在像上定义函数后，还需证明连续性。',
      ],
    ];
    for (const [problem, questionQuote, value, applicability, conclusion, kind, argument] of cases) {
      const input = transferTask(saved, problem!);
      const row = {
        ...product.suggestions[0],
        bindings: [
          { symbol: 'q', value: applicability === 'partial' ? '给定映射' : '和' },
          { symbol: 'F', value },
        ],
        questionQuote,
        applicability,
        conclusion,
        justification: argument,
        firstMove: argument,
        missing: applicability === 'partial' ? ['连续性'] : [],
        evidence: { kind, argument },
      };
      expect(checkDefinitionReply(input, { inputDigest: definitionDigest(input), suggestions: [row] })).toMatchObject({
        suggestions: [{ applicability, conclusion }],
      });
    }
    const empty = checkDefinitionReply(task, { inputDigest: definitionDigest(task), cards: [] });
    const skip = transferTask(empty, '求前十项的和。');
    expect(checkDefinitionReply(skip, { inputDigest: definitionDigest(skip), suggestions: [] })).toMatchObject({
      evaluated: true,
      suggestions: [],
    });
  });
  it('withholds the target, first move and exercise solution until the independent reader has answered', () => {
    const { evidence, lesson, library } = fiberFixture();
    const context = lessonSource(evidence);
    const workflow = lessonWorkflow(context, library);
    const { draft, reading, audit } = lesson;
    const input = workflow.read(draft).input;
    const item = draft.choice!;
    expect(input).toMatchObject({
      policy: 'definition-exposition-v2',
      guide: [item.cue, item.definition, item.instantiation],
      exerciseQuestion: item.exercise!.question,
    });
    const serialized = JSON.stringify(input);
    expect(serialized).not.toMatch(/introduction|applicationQuote|solutionAt|firstMove|answer|conceptId/u);
    expect(serialized).not.toContain(JSON.stringify(item.firstMove));
    expect(serialized).not.toContain(JSON.stringify(item.exercise!.answer));
    expect(() => workflow.review(draft, { ...reading, exerciseAnswer: null })).toThrow(/reader_gap/);
    expect(() => workflow.review(draft, { ...reading, paragraph: 2 })).toThrow(/reader_gap/);
    for (const field of ['firstMoveValid', 'exerciseValid']) {
      expect(() => workflow.finish(draft, reading, { ...audit, [field]: false })).toThrow(/audit_failed/);
    }
    const puzzled = { ...reading, gaps: ['为何可任选原像？'] };
    const verify = (resolutions: unknown[]) =>
      workflow.finish(draft, puzzled, {
        ...audit,
        inputDigest: workflow.review(draft, puzzled).input.inputDigest,
        resolutions,
      });
    expect(() => verify([])).toThrow(/unresolved_gap/);
    expect(() => verify([null])).toThrow(/unresolved_gap/);
    expect(() => verify([{ quote: item.exercise!.answer, reason: 'Hidden in exercise.' }])).toThrow(/unresolved_gap/);
    const resolved = verify([{ quote: item.firstMove, reason: '原像同属一条纤维，函数值一致。' }]);
    expect(resolveLesson(context, resolved).addition?.paragraph).toBe(3);
    const noExercise = { ...draft, choice: { ...item, exercise: null } };
    const read = { ...reading, inputDigest: workflow.read(noExercise).input.inputDigest, exerciseAnswer: null };
    expect(workflow.review(noExercise, read).input.role).toBe('audit');
    const old = lessonWorkflow(context, library, 'definition-exposition-v1');
    const oldDraft = { ...draft, inputDigest: old.write.input.inputDigest };
    const oldReader = {
      inputDigest: old.read(oldDraft).input.inputDigest,
      paragraph: reading.paragraph,
      applicationQuote: reading.applicationQuote,
      obstacle: reading.obstacle,
      condition: reading.condition,
      gaps: [],
    };
    const legacy = old.finish(oldDraft, oldReader, {
      inputDigest: old.review(oldDraft, oldReader).input.inputDigest,
      accurate: true,
      bindingsValid: true,
      advancesProof: true,
      readerUnderstood: true,
      reason: 'Historical review',
    });
    expect(resolveLesson(context, legacy).addition?.lessonDigest).toBe(legacy.lessonDigest);
    expect(resolveLesson(context, { ...legacy, policy: lesson.policy }).addition).toBeUndefined();
  });
  it('anchors application three after a statement reference, preserves original replay and falls back on stale reviews', () => {
    const { evidence, proof, response, lesson, addition } = fiberFixture();
    const { markdown } = assertInformalizationEvidence(evidence);
    expect(renderApprovedInformalization(evidence)).toBe(markdown);
    const doc = explanationDocument(evidence, proof, undefined, addition);
    expect(addition.firstMention).toBe(0);
    expect(doc.definitionSites).toEqual([
      { declaration: 'DefinitionTransfer.ConstantOnFibers', firstMention: 0, paragraph: 3 },
    ]);
    const revised = renderApprovedInformalization(evidence, addition);
    const body = revised.slice(revised.indexOf('**第 3 段**'), revised.indexOf('**第 4 段**'));
    for (const text of addition.sentences) expect(body).toContain(text);
    expect(body).toContain(addition.applicationQuote);
    const english = renderApprovedInformalization(
      { ...evidence, language: 'en' },
      { ...addition, sentences: ['Compare $q(x)$ with $q(y)$.'] },
    );
    expect(english).toContain('**Paragraph 3**');
    expect(english).toContain('Compare $q(x)$ with $q(y)$.');
    expect(english).toContain('Check your understanding');
    expect(
      resolveLesson(lessonSource(evidence), { ...lesson, audit: { ...lesson.audit, accurate: false } }).failure,
    ).toMatch(/audit/);
    const stale = structuredClone(evidence);
    stale.requestDigest = 'a'.repeat(64);
    expect(resolveLesson(lessonSource(stale), lesson).failure).toMatch(/source_changed/);
    expect(() => checkDefinitionReply(artifactTask(stale), response)).toThrow(/different input/);
    expect(artifactTask(evidence).sources[0]!.passages.find(p => p.paragraph === 3)!.lean[0]).toContain(
      'Classical.choose_spec',
    );
  });
});
