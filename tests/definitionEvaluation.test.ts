import { describe, expect, it } from 'vitest';
import {
  blindGrades,
  blindNotes,
  scoreNotes,
  modelPacket,
  preparePilot,
  readPilot,
  readerPacket,
  scorePilot,
} from '../src/math/definitionEvaluation';
import pilot from '../examples/definitions/pilot.zh.json';
import challenge from '../examples/definitions/challenge.zh.json';
const readers = Array.from({ length: 4 }, (_, i) => ({
  id: 'r' + i,
  level: i < 2 ? 'advanced' : 'new',
  origin: 'preset',
}));
const settings = { model: 'fixture', effort: 'high', seconds: 60 };
const study = preparePilot(pilot, readers, settings);
const responses = study.assignments.flatMap(person => {
  const { recall, transfer } = readerPacket(study, person);
  return [
    ...recall.map(q => ({ ...q, obstacle: 'a', condition: 'b', elapsedMs: 10 })),
    ...transfer.map(q => ({ ...q, cue: 'a', firstMove: 'b', reason: 'c', elapsedMs: 20 })),
  ];
});
const turns = study.tickets
  .filter(t => !t.packet)
  .map(t => {
    const request = modelPacket(study, t);
    const reply =
      t.task === 'solver'
        ? { firstMove: 'a', conclusion: 'established', argument: 'b' }
        : { inputDigest: request.input.inputDigest, cards: [] };
    return { key: t.key, origin: 'preset', ...settings, sessionId: t.key, elapsedMs: 100, tokens: 50, reply };
  });
const answers = [...responses, ...turns];
describe('offline definition trial', () => {
  it('balances each level, separates recall and no-hint tasks and seals families', () => {
    for (const level of ['advanced', 'new'])
      expect(
        study.assignments
          .filter(p => p.level === level)
          .map(p => p.version)
          .sort(),
      ).toEqual(['baseline', 'candidate']);
    const packet = readerPacket(study, study.assignments[0]!);
    expect(packet.reading).toHaveLength(6);
    expect(packet.transfer).toHaveLength(12);
    expect(JSON.stringify(packet)).not.toMatch(/rubric|candidate|baseline|family|equivalent|firstMove":"[^"}]/u);
    const altered = structuredClone(pilot);
    altered.groups[1]!.held[0]!.family = altered.groups[0]!.sources[0]!.family;
    expect(() => preparePilot(altered, [], settings)).toThrow(/family/);
    expect(() => readPilot({ ...study, config: { ...settings, seconds: 30 } })).toThrow(/changed/);
    const leak = structuredClone(pilot);
    leak.groups[0]!.hint.cue = leak.groups[0]!.held[1]!.problem;
    expect(() => preparePilot(leak, [], settings)).toThrow(/leak/);
  });
  it('keeps challenge holdouts disjoint and grades the original memory without the question or reconstruction', () => {
    const prepared = preparePilot(challenge, readers, settings);
    const families = new Set(pilot.groups.flatMap(g => [...g.sources, ...g.held]).map(q => q.family));
    for (const group of prepared.pilot.groups) {
      expect(group.held.every(q => !families.has(q.family))).toBe(true);
      const previous = pilot.groups.find(g => g.topic === group.topic)!;
      expect(group.sources.map(s => s.baseline)).toEqual(previous.sources.map(s => s.candidate));
      expect(group.sources.map(s => s.solution)).toEqual(previous.sources.map(s => s.solution));
    }
    const notes = prepared.assignments.flatMap(person =>
      readerPacket(prepared, person).reading.map(({ key, problem }) => ({
        key,
        problem,
        memory: '比较保留下来的信息相同的输入。',
        sessionId: 'read-' + key,
      })),
    );
    const forms = blindNotes(prepared, notes);
    const serialized = JSON.stringify(forms);
    expect(forms).toHaveLength(24);
    expect(serialized).not.toMatch(/problem|candidate|baseline|sessionId|paragraphs|version|reconstruction/);
    const grades = forms.map(({ grade }) => ({ ...grade, points: [0, 1], reviewer: 'judge', reason: '只写了条件' }));
    const report = scoreNotes(prepared, notes, grades);
    expect(report.cohorts.find(c => c.origin === 'preset')).toMatchObject({
      memory: { delta: 0, se: 0 },
      baseline: { valid: 12, obstacle: { total: 0 }, condition: { total: 12 } },
    });
    const note = notes[0]!;
    const marked = grades.find(g => g.key === note.key)!;
    expect(() => scoreNotes(prepared, notes, [{ ...marked, reviewer: note.sessionId }])).toThrow(/Independent/);
    expect(() => scoreNotes(prepared, [{ ...note, memory: '改写' }], [marked])).toThrow(/Stale/);
    expect(() => blindNotes(prepared, [{ ...note, memory: '字'.repeat(43) }])).toThrow();
    expect(() => blindNotes(prepared, [{ ...note, problem: '错误题面' }])).toThrow(/Mismatched/);
    expect(() => blindNotes(prepared, [note, note])).toThrow(/Duplicate/);
    const incomplete = scoreNotes(prepared, [note], []);
    expect(incomplete.missing).toHaveLength(23);
    expect(incomplete.ungraded).toEqual([note.key]);
    expect(incomplete.cohorts[2]!.memory.delta).toBeNull();
  });
  it('generates matched arms, blinded grades, uncertainty and null precision for empty extractions', () => {
    const questions = study.tickets.filter(t => t.task === 'solver');
    expect(questions).toHaveLength(36);
    for (const t of questions) {
      const { input } = modelPacket(study, t);
      expect('hints' in input).toBe(t.arm !== 'none');
      expect(JSON.stringify(input).includes('firstMove')).toBe(t.arm === 'full');
    }
    const forms = blindGrades(study, answers);
    expect(JSON.stringify(forms)).not.toMatch(/"version"|"arm"|"origin"|"sessionId"/u);
    const grades = forms.map(({ grade: g }) => {
      const data = { ...g, reason: 'fixture', reviewer: 'judge' };
      if (g.task === 'reading') return { ...data, points: [1, 1] };
      if (g.task === 'transfer') return { ...data, points: [1, 0, 1], misuse: false };
      if (g.task === 'solver')
        return { ...data, correctFirst: true, accepted: true, misuse: false, failure: 'none', receipt: 'preset-check' };
      return data;
    });
    const report = scorePilot(study, answers, grades);
    expect(report.missing).toEqual([]);
    const result = report.cohorts.find(c => c.origin === 'preset')!;
    expect(result.transfer).toEqual({ delta: 0, se: 0 });
    expect(result.extraction.precision.mean).toBeNull();
    expect(result.extraction.empty.total).toBe(3);
    expect(result.paired[0]!.delta.n).toBe(12);
    expect(report.cohorts[0]!.transfer.delta).toBeNull();
    const partial = scorePilot(study, answers.slice(1), []);
    expect(partial.missing).toHaveLength(1);
    expect(partial.ungraded).toHaveLength(answers.length - 1);
    expect(() => scorePilot(study, answers, [{ ...grades[0], answerDigest: 'changed' }])).toThrow(/Stale/);
  });
  it('rejects duplicate sessions, changed model budget, and counting a false proof as accepted', () => {
    expect(() => blindGrades(study, [turns[0], { ...turns[1], sessionId: turns[0]!.sessionId }])).toThrow(/session/);
    expect(() => blindGrades(study, [{ ...turns[0], seconds: 1 }])).toThrow(/budget/);
    const t = study.tickets.find(t => t.item === 'level' && t.task === 'solver')!;
    const negative = {
      ...turns.find(a => a.key === t.key),
      reply: { firstMove: 'a', argument: 'b', conclusion: 'refuted' },
    };
    const g = blindGrades(study, [negative])[0]!.grade;
    expect(() =>
      scorePilot(
        study,
        [negative],
        [
          {
            ...g,
            reviewer: 'judge',
            reason: 'b',
            receipt: 'test',
            correctFirst: true,
            accepted: true,
            misuse: false,
            failure: 'none',
          },
        ],
      ),
    ).toThrow(/acceptance/);
  });
});
