import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  artifactTask,
  checkDefinitionReply,
  definitionDigest,
  extractionTask,
  observationTask,
  transferTask,
} from '../../src/math/definitionLearning';
import { LOCAL_EXAMPLE_TOOLCHAIN } from '../../src/math/localExample';
import { mathDigest } from '../../src/math/mathRuntimeIo';
import { fiberFixture } from './replay';
import examples from './examples.json';
import reply from './reply.v2.json';
import product from './product.reply.json';
import observed from './product.observation.json';

const file = path.join(import.meta.dirname, 'Transfer.lean');
const lean = process.env.LEAN_EXECUTABLE || 'lean';
const toolchain = LOCAL_EXAMPLE_TOOLCHAIN;
const source = fs.readFileSync(file, 'utf8');
const sha256 = mathDigest(source);
// Keep the mapping from a calibration question to its exact proposition host-owned.
if (sha256 !== 'c19b1ce454186c88111474d877d04a1180a50d37d862049c5fb256f176177997')
  throw new Error('Review the changed calibration propositions.');
const version = execFileSync(lean, ['+' + toolchain, '--version'], { encoding: 'utf8' }).trim();
execFileSync(lean, ['+' + toolchain, file], { stdio: 'inherit' });
if (mathDigest(fs.readFileSync(file)) !== sha256) throw new Error('Source changed.');
function receipt(name: string) {
  const start = source.indexOf('theorem ' + name + ' ');
  if (start < 0) throw new Error('Unknown theorem.');
  return {
    file: 'Transfer.lean',
    sha256,
    toolchain,
    version,
    declaration: 'DefinitionTransfer.' + name,
    statement: source.slice(start, source.indexOf(' := by', start)),
    checked: true,
  };
}
const library = checkDefinitionReply(extractionTask(examples), reply);
const positive = '已知两个自然数的和，能否确定其中奇数个数的奇偶性？';
const negative = '已知两个自然数的和，能否确定它们的积？';
const observation = {
  inputDigest: definitionDigest(observationTask(positive)),
  goal: '判断奇数个数的奇偶性是否由和唯一决定。',
  cues: ['两个自然数的和', '奇数个数的奇偶性'],
};
const task = transferTask(library, positive, 'decide', observation);
const parity = {
  ...product.suggestions[0],
  questionQuote: observation.cues[1],
  bindings: [
    { symbol: 'q', value: '(a,b)↦a+b' },
    { symbol: 'F', value: '(a,b)↦((a mod 2)+(b mod 2)) mod 2' },
  ],
  justification: '同和数对给出的余数和模二相同。',
  firstMove: '取同和的两对数，对两边取模 2。',
  conclusion: 'established',
  evidence: { kind: 'argument', argument: '每个数模 2 等于其为奇数的指示量。两个指示量之和模 2 就是原和模 2。' },
};
const yes = checkDefinitionReply(task, { inputDigest: definitionDigest(task), suggestions: [parity] });
const no = checkDefinitionReply(transferTask(library, negative, 'decide', observed), product);
const fixture = fiberFixture();
const extraction = checkDefinitionReply(artifactTask(fixture.evidence), fixture.response);
console.log(
  JSON.stringify(
    {
      schema: 'theorem-os.definition-calibration.v1',
      origin: 'preset',
      libraryDigest: library.libraryDigest,
      artifactLibraryDigest: extraction.libraryDigest,
      general: receipt('factorsOnImage'),
      cases: [
        { transfer: yes, lean: receipt('parityFromTotal') },
        { transfer: no, lean: receipt('productNotFromTotal') },
      ],
    },
    null,
    2,
  ),
);
