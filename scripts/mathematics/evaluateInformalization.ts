#!/usr/bin/env bun
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFlags, required } from './arguments';
import { prepareReadingStudy, scoreReadingStudy } from '../../src/math/informalizationEvaluation';
import { assertMathCanonicalPath, isMathPathWithin } from '../../src/math/paths';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function evaluateInformalization(argv: string[]) {
  const flags = parseFlags(argv, [
    'phase',
    'directory',
    'input',
    'artifact',
    'compare',
    'layer',
    'answers',
    'second-answers',
  ]);
  if (flags.has('help')) {
    console.log(
      [
        'Usage: theorem-os evaluate-informalization --phase prepare|score --directory DIR',
        'prepare: --input FILE prepares A.json and B.json from authored controls or a pair of drafts.',
        '         --artifact DIR prepares A.json from an approved informalization artifact.',
        '         Add --layer brief|main|lemmas to assess only the overview, the main proof, or individual key lemmas.',
        '         Add --compare DIR to randomize two versions of the same proof across A and B, with overviews and routes hidden.',
        'Use a new directory outside the repository. Give one packet to each reader. Keep private.json with the coordinator.',
        'score: --answers FILE [--second-answers FILE] scores a set of returned packets. Missing reviews remain unknown.',
        'See docs/informalization.md for the offline questionnaire. No model is invoked.',
      ].join('\n'),
    );
    return 0;
  }
  const phase = required(flags, 'phase');
  if (phase !== 'prepare' && phase !== 'score') throw new Error('Unknown reading evaluation phase.');
  const names = phase === 'prepare' ? ['input', 'artifact', 'compare', 'layer'] : ['answers', 'second-answers'];
  for (const key of flags.keys())
    if (!['phase', 'directory', ...names].includes(key)) throw new Error('Unexpected --' + key + ' for ' + phase);
  const directory = path.resolve(required(flags, 'directory'));
  assertMathCanonicalPath(directory);
  if (isMathPathWithin(root, directory) || isMathPathWithin(directory, root))
    throw new Error('Choose a study directory outside the repository.');
  const result =
    phase === 'prepare'
      ? prepareReadingStudy({
          directory,
          input: flags.get('input'),
          artifact: flags.get('artifact'),
          compare: flags.get('compare'),
          layer: flags.get('layer'),
        })
      : scoreReadingStudy(directory, [
          required(flags, 'answers'),
          ...(flags.has('second-answers') ? [required(flags, 'second-answers')] : []),
        ]);
  console.log(JSON.stringify(result, null, 2));
  return 0;
}
export { evaluateInformalization as main };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = evaluateInformalization(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
