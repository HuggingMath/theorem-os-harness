import fs from 'node:fs';
import path from 'node:path';
import { blindGrades, readerPacket, readPilot } from '../../src/math/definitionEvaluation';
import { readMathText, writeMathFrozen } from '../../src/math/mathRuntimeIo';

const [mode, directory, ...files] = process.argv.slice(2);
if (!directory || (mode !== 'pack' && mode !== 'collect'))
  throw new Error('Usage: bun examples/definitions/readers.ts pack DIR | collect DIR returned-files...');
const base = path.resolve(directory);
const read = (file: string) => JSON.parse(readMathText(path.resolve(file), 64_000_000));
const study = readPilot(read(path.join(base, 'private.json')));
const phases = ['reading', 'recall', 'transfer'] as const;
if (mode === 'pack') {
  if (files.length || !study.assignments.length) throw new Error('Expected a prepared study with a roster.');
  const template = fs.readFileSync(path.join(import.meta.dirname, 'reader.html'), 'utf8');
  for (const reader of study.assignments) {
    const packets = readerPacket(study, reader);
    for (const phase of phases) {
      const data = { phase, packet: reader.packet, items: packets[phase] };
      const html = template.replace('/*PACKET*/', () => JSON.stringify(data).replaceAll('<', '\\u003c'));
      const file = path.join(base, reader.packet, phase + '.html');
      if (fs.existsSync(file) && readMathText(file, 64_000_000) === html) continue;
      writeMathFrozen(file, html);
    }
  }
  console.log(study.assignments.length + ' sets of reading, recall and transfer pages.');
} else {
  if (!files.length) throw new Error('Supply returned JSON files.');
  const timings = new Map<string, number>();
  const answers: { key: string; elapsedMs: number; obstacle?: string }[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const { phase, packet, rows } = read(file);
    const person = study.assignments.find(p => p.packet === packet);
    const handout = packet + '/' + phase;
    if (!person || !phases.includes(phase) || !Array.isArray(rows) || seen.has(handout))
      throw new Error('Unknown or duplicate handout: ' + handout);
    seen.add(handout);
    const expected = readerPacket(study, person)[phase as (typeof phases)[number]];
    for (const row of rows) {
      if (
        !expected.some(q => q.key === row.key && q.problem === row.problem) ||
        !Number.isSafeInteger(row.elapsedMs) ||
        row.elapsedMs < 0
      )
        throw new Error('Question, participant or time mismatch in ' + file);
      if (phase === 'reading') {
        if (timings.has(row.key)) throw new Error('Duplicate reading time.');
        timings.set(row.key, row.elapsedMs);
      } else {
        if ((phase === 'recall') !== 'obstacle' in row) throw new Error('Phase mismatch.');
        answers.push(row);
      }
    }
  }
  for (const row of answers) {
    if (!('obstacle' in row)) continue;
    if (!timings.has(row.key)) throw new Error('Include the matching reading time file for each recall.');
    row.elapsedMs = timings.get(row.key)!;
  }
  blindGrades(study, answers);
  console.log(JSON.stringify(answers, null, 2));
}
