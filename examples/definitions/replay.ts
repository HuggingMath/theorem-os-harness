import { webExplanationEvidence } from '../../tests/helpers/webExplanationFixture';
import {
  artifactTask,
  checkDefinitionReply,
  definitionDigest,
  extractionTask,
} from '../../src/math/definitionLearning';
import { lessonSource, lessonWorkflow, resolveLesson, lessonPassage } from '../../src/math/definitionLesson';
import { renderApprovedInformalization, writeInformalizationArtifact } from '../../src/math/informalization';
import { explanationDocument } from '../../apps/web/explanation';
import { writeStaticReport } from '../../apps/web/staticReport';
import fs from 'node:fs';
import path from 'node:path';
import examples from './examples.json';
import reply from './reply.v2.json';

// Offline protocol fixture. The host checks the artifact format. Every role below is scripted.
export function fiberFixture() {
  const proof = fs.readFileSync(path.join(import.meta.dirname, 'Transfer.lean'), 'utf8');
  const snippet = proof.slice(proof.indexOf('theorem factorsOnImage'), proof.indexOf('\n\ndef total'));
  const def = proof.slice(proof.indexOf('def ConstantOnFibers'), proof.indexOf('\n\ntheorem factorsOnImage'));
  const target = 'DefinitionTransfer.factorsOnImage';
  const name = 'DefinitionTransfer.ConstantOnFibers';
  const steps = [
    'constructor\n  · intro h',
    'refine ⟨fun y => F (Classical.choose y.property), ?_⟩\n    intro x',
    'exact h x _ (Classical.choose_spec (show ∃ t, q t = q x from ⟨x, rfl⟩)).symm',
    '· rintro ⟨h, hh⟩ x y heq\n    rw [hh x, hh y]\n    exact congrArg h (Subtype.ext heq)',
  ];
  const texts = [
    '先证充分性，假设 $F$ 在每条纤维上取常值。',
    '给定 $t\\in q(X)$，选取一个原像 $x_t$，令 $h(t)=F(x_t)$。像的定义保证这样的原像存在。',
    '取 $t=q(x)$，由 $q(x_t)=q(x)$ 得到 $F(x_t)=F(x)$。于是 $h(q(x))=F(x)$。',
    '反过来，假设存在这样的 $h$。任取 $q(x)=q(y)$，则 $F(x)=h(q(x))=h(q(y))=F(y)$，这正是所需条件。',
  ];
  const statement =
    '给定 $q:X\\to Y$ 和 $F:X\\to Z$，证明 $F$ 在同一纤维上取常值，当且仅当存在 $h:q(X)\\to Z$ 使 $F(x)=h(q(x))$。';
  const evidence = webExplanationEvidence({
    proof,
    target,
    overview: '先在像上选择原像，用纤维上的常值性证明取值与选择无关，再由函数分解反推常值性。',
    units: [
      {
        name,
        kind: 'definition',
        title: '在同一纤维上取常值',
        snippet: def,
        statement: '在同一纤维上取常值指对所有 $x,y\\in X$，若 $q(x)=q(y)$ 则 $F(x)=F(y)$。',
      },
      {
        name: target,
        kind: 'theorem',
        title: '预录样例 · 什么时候能由像点恢复函数值？',
        snippet,
        uses: [name],
        statementUses: [name],
        statement,
        steps: steps.map(step => [step]),
        texts,
        cites: [[], [], [name], []],
      },
    ],
  });
  const task = artifactTask(evidence);
  const cards = structuredClone(reply.cards).map(({ evidence: _, ...card }) => ({ ...card, evidence: [] as object[] }));
  const row = reply.cards[0]!.evidence[0]!;
  cards[0]!.evidence = [
    {
      ...row,
      id: target,
      origin: 'explicit',
      problemQuote: '在同一纤维上取常值',
      solutionQuote: texts[2]!,
      problemAt: { declaration: target, paragraph: 0 },
      solutionAt: { declaration: target, paragraph: 3 },
      facts: '$q(x_t)=q(x)$',
      obstacle: '同一像点可有多个原像。',
      subgoal: '证明原像上的 $F$ 值相同。',
      effect: '选择原像得到的函数值与选择无关。',
      bindings: [
        { symbol: 'q', value: '$q:X\\to Y$' },
        { symbol: 'F', value: '$F:X\\to Z$' },
      ],
    },
  ];
  const response = { inputDigest: definitionDigest(task), cards };
  const library = checkDefinitionReply(task, response);
  if (library.schema !== 'theorem-os.definition-library.v2') throw new Error('Version mismatch.');
  const context = lessonSource(evidence);
  const workflow = lessonWorkflow(context, library);
  const lesson = scriptedLesson(workflow, library.cards[0]!.conceptId, 3, texts[2]!, [
    '同一个 $t$ 可能有多个原像，为什么选哪一个都可以？',
    '给出同一个像点的全部输入组成一条纤维。在每条纤维上取常值，就是同一纤维内的函数值相等。',
    '这里 $q$ 保留像点，$F$ 给出要恢复的值。要比较的两个输入是原来的 $x$ 与选出的 $x_t$。',
    '先核对它们的像相同，就能用假设把 $F(x_t)$ 换成 $F(x)$。',
  ]);
  const addition = lessonPassage(resolveLesson(context, lesson).addition!);
  return { evidence, proof, response, library, lesson, addition };
}
function scriptedLesson(
  workflow: ReturnType<typeof lessonWorkflow>,
  conceptId: string,
  paragraph: number,
  applicationQuote: string,
  lines: string[],
) {
  const [cue, definition, instantiation, firstMove] = lines;
  const draft = {
    inputDigest: workflow.write.input.inputDigest,
    choice: {
      conceptId,
      paragraph,
      applicationQuote,
      cue,
      definition,
      instantiation,
      firstMove,
      exercise: {
        question: '若 $q(x)=x^2$ 而 $F(x)=x$，哪一步失效？',
        answer: '$1$ 和 $-1$ 具有相同的平方，函数值却不同。',
      },
    },
  };
  const reader = {
    inputDigest: workflow.read(draft).input.inputDigest,
    paragraph,
    applicationQuote,
    obstacle: '同一信息可能来自不同输入。',
    condition: '给出相同信息的输入必须有相同的函数值。',
    firstMove:
      paragraph === 1
        ? '比较平方相等的两个输入，用偶性处理异号的情形。'
        : '核对所选原像与原输入的像相同，再用常值性比较函数值。',
    exerciseAnswer: '互为相反数的两个非零实数平方相等，自身的值却不同。',
    gaps: [],
  };
  return workflow.finish(draft, reader, {
    inputDigest: workflow.review(draft, reader).input.inputDigest,
    accurate: true,
    bindingsValid: true,
    advancesProof: true,
    readerUnderstood: true,
    firstMoveValid: true,
    exerciseValid: true,
    resolutions: [],
    reason: '预录样例。原像比较保证函数良定义。',
  });
}
if (import.meta.main) {
  const directory = path.resolve(process.argv[2]!);
  fs.mkdirSync(directory, { mode: 0o700 });
  const { proof, evidence, addition, response, library, lesson } = fiberFixture();
  writeInformalizationArtifact(directory, evidence);
  const save = (file: string, value: unknown) =>
    fs.writeFileSync(path.join(directory, file), JSON.stringify(value, null, 2));
  save('artifact.reply.json', response);
  save('artifact.library.json', library);
  save('lesson.json', lesson);
  const qa = checkDefinitionReply(extractionTask(examples), reply);
  if (qa.schema !== 'theorem-os.definition-library.v2') throw new Error('Version mismatch.');
  save('library.json', qa);
  const context = { source: qa.sources[0]!, language: 'zh' as const };
  const even = scriptedLesson(
    lessonWorkflow(context, qa),
    qa.cards[0]!.conceptId,
    1,
    reply.cards[0]!.evidence[0]!.solutionQuote,
    [
      '平方丢失了符号。给定 $t=x^2$，两个根可能不同，但 $h(t)$ 只能取一个值。',
      '同一纤维是给出相同信息的所有输入。在每条纤维上取常值要求这些输入的函数值都相同。',
      '这里 $q(x)=x^2$，$F(x)=f(x)$，像是 $[0,\\infty)$。',
      '取 $x^2=y^2$，则 $y=x$ 或 $y=-x$。由偶性，两种情况下都有 $f(y)=f(x)$。',
    ],
  );
  save('even.lesson.json', even);
  const markdown =
    '> 预录演示。写作、复述和审阅均为固定样例。\n\n' +
    renderApprovedInformalization(evidence, addition).replace(/^> .*$/mu, '');
  fs.writeFileSync(path.join(directory, 'proof.md'), markdown);
  const document = explanationDocument(evidence, proof, undefined, addition);
  console.log(document.definitionSites);
  console.log(
    writeStaticReport(process.cwd(), path.join(directory, 'lesson.html'), {
      page: 'explain',
      data: {
        schema: 'theorem-os.web-explanation-report.v1',
        title: '预录样例 · 纤维与函数分解',
        environment: 'standard',
        document,
        proof,
        markdown,
        filename: 'proof.md',
      },
    }),
  );
}
