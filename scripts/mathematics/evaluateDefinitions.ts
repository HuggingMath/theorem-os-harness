#!/usr/bin/env bun
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseFlags, required } from './arguments';
import { modelTurn } from './definitions';
import { assertMathCanonicalPath, isMathPathWithin } from '../../src/math/paths';
import { readMathText, writeMathFrozen, withMathRuntimeLease } from '../../src/math/mathRuntimeIo';
import {
  blindGrades,
  blindNotes,
  scoreNotes,
  modelPacket,
  preparePilot,
  readerPacket,
  readPilot,
  scorePilot,
} from '../../src/math/definitionEvaluation';

const options = {
  prepare: ['input', 'roster', 'model', 'effort', 'seconds'],
  run: ['profile', 'codex', 'task'],
  'blind-notes': ['answers'],
  'score-notes': ['answers', 'grades'],
  blind: ['answers'],
  score: ['answers', 'grades'],
};
const help = [
  'Usage: theorem-os evaluate-definitions --phase prepare|run|blind|score|blind-notes|score-notes --directory DIR',
  'prepare --input pilot.json [--roster readers.json] [--model NAME --effort high --seconds 180]',
  'run [--task extract|solver] [--codex PATH --profile DIR]  Run new isolated model turns, resume from frozen receipts.',
  'blind [--answers FILE]  Combine returned answer arrays and saved model turns. Give only this output to graders.',
  'score [--answers FILE] [--grades FILE]  Check independent grades, report missing and unreviewed items.',
  'blind-notes --answers FILE  Blind short memories (key, problem, memory up to 42 characters, optional sessionId).',
  'score-notes --answers FILE --grades FILE  Assess notes independently of reconstruction.',
  'Keep private.json with the coordinator. Hand out reading, recall and transfer files sequentially.',
].join('\n');
function read(file: string) {
  return JSON.parse(readMathText(path.resolve(file), 64_000_000));
}
function write(file: string, data: unknown) {
  writeMathFrozen(file, JSON.stringify(data, null, 2) + '\n');
}
export async function evaluateDefinitions(argv: string[]) {
  const flags = parseFlags(argv, ['phase', 'directory', ...new Set(Object.values(options).flat())]);
  if (flags.has('help')) return help;
  const phase = required(flags, 'phase');
  if (!Object.hasOwn(options, phase)) throw new Error(help);
  for (const key of flags.keys())
    if (!['phase', 'directory', ...options[phase as keyof typeof options]].includes(key)) throw new Error(help);
  const directory = path.resolve(required(flags, 'directory'));
  assertMathCanonicalPath(directory);
  const root = path.resolve(import.meta.dirname, '../..');
  if (isMathPathWithin(root, directory) || isMathPathWithin(directory, root))
    throw new Error('Choose an external pilot directory.');
  if (phase === 'prepare') {
    const study = preparePilot(
      read(required(flags, 'input')),
      flags.has('roster') ? read(required(flags, 'roster')) : [],
      {
        model: flags.get('model') ?? 'deepseek-flash',
        effort: flags.get('effort') ?? 'high',
        seconds: Number(flags.get('seconds') ?? 180),
      },
    );
    if (fs.existsSync(directory)) throw new Error('Choose a new directory.');
    const temp = fs.mkdtempSync(directory + '.stage-');
    write(path.join(temp, 'private.json'), study);
    for (const reader of study.assignments) {
      const base = path.join(temp, reader.packet);
      fs.mkdirSync(base, { mode: 0o700 });
      for (const [phase, packet] of Object.entries(readerPacket(study, reader)))
        write(path.join(base, phase + '.json'), packet);
    }
    for (const t of study.tickets.filter(t => !t.packet))
      write(path.join(temp, t.key + '.request.json'), modelPacket(study, t));
    fs.renameSync(temp, directory);
    return {
      directory,
      studyDigest: study.studyDigest,
      readers: study.assignments.length,
      tickets: study.tickets.length,
    };
  }
  const study = readPilot(read(path.join(directory, 'private.json')));
  if (phase === 'blind-notes' || phase === 'score-notes') {
    const notes = read(required(flags, 'answers'));
    return phase === 'blind-notes'
      ? blindNotes(study, notes)
      : scoreNotes(study, notes, read(required(flags, 'grades')));
  }
  const tickets = study.tickets.filter(t => !t.packet);
  const file = (key: string) => path.join(directory, key + '.answer.json');
  if (phase === 'run') {
    const task = flags.get('task');
    if (task && !['extract', 'solver'].includes(task)) throw new Error(help);
    flags.set('model', study.config.model);
    flags.set('effort', study.config.effort);
    return withMathRuntimeLease(
      { lockPath: path.join(directory, 'run.lock'), flockExecutable: 'flock' },
      async lease => {
        const failures: { key: string; error: string; elapsedMs: number }[] = [];
        let executed = 0;
        for (const t of tickets) {
          if ((task && task !== t.task) || fs.existsSync(file(t.key))) continue;
          const start = Date.now();
          try {
            const result = await modelTurn(flags, modelPacket(study, t), study.config.seconds);
            const answer = { key: t.key, origin: 'model', seconds: study.config.seconds, ...result };
            blindGrades(study, [answer]);
            lease.assertHeld();
            write(file(t.key), answer);
            executed++;
          } catch (error) {
            const failure = {
              key: t.key,
              error: error instanceof Error ? error.message : String(error),
              elapsedMs: Date.now() - start,
            };
            write(path.join(directory, t.key + '.' + randomUUID() + '.failure.json'), failure);
            failures.push(failure);
            if (/ENOENT|profile.*missing|executable.*unavailable/iu.test(failure.error)) break;
          }
        }
        return { executed, failures };
      },
    );
  }
  const imported = flags.has('answers') ? read(required(flags, 'answers')) : [];
  if (!Array.isArray(imported)) throw new Error('Answers must be a JSON array.');
  const answers = [...imported, ...tickets.flatMap(t => (fs.existsSync(file(t.key)) ? [read(file(t.key))] : []))];
  if (phase === 'blind') return blindGrades(study, answers);
  return scorePilot(study, answers, flags.has('grades') ? read(required(flags, 'grades')) : []);
}
if (import.meta.main) {
  try {
    const result = await evaluateDefinitions(process.argv.slice(2));
    console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
