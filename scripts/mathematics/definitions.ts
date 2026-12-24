#!/usr/bin/env bun
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  lessonSource,
  lessonWorkflow,
  resolveLesson,
  lessonPassage,
  type LessonSource,
} from '../../src/math/definitionLesson';
import { reportedTotalTokens } from '../../src/solver/usageBudget';
import { renderApprovedInformalization } from '../../src/math/informalization';
import { parseFlags, required } from './arguments';
import {
  readDefinitionLibrary,
  artifactTask,
  observationTask,
  extractionTask,
  transferTask,
  checkDefinitionReply,
  definitionRequest,
} from '../../src/math/definitionLearning';
import { readInformalizationArtifact } from '../../src/math/informalization';
import { parseMathJson, readMathText, writeMathFrozen } from '../../src/math/mathRuntimeIo';
import { acquireMathModelSlot, configuredMathModelSlots } from '../../src/math/mathModelSlot';
import { completedWorkflowOutput, usesNativeWorkflowOutput } from '../../src/solver/workflowOutput';
import { openWorkflowSession } from '../../src/solver/workflowSession';

const help = [
  'Usage: theorem-os definitions (--examples FILE | --artifact DIR | --library FILE --question TEXT [--mode prove|decide] [--observation FILE])',
  '       [--reply FILE | --run [--profile DIR] [--codex PATH] [--model NAME] [--effort low|high|max]]',
  '       --lesson LIBRARY (--artifact DIR | --example ID [--language zh|en]) [--draft JSON [--reader JSON [--audit JSON]] | --run | --markdown REVIEWED.json]',
  'Examples are a JSON array of {id, problem, solution}. An artifact is an approved informalization directory.',
  'By default print a self-contained prompt to give to a model. Pass its JSON response to --reply with the same input.',
  'Use --run for isolated turns. For manual transfer, save the question-only response via --reply, then pass it as --observation FILE with the same --library and --question. Use --replay for a v1 transfer reply.',
  'Quotes and bindings are checked locally. The mathematical content is advisory.',
].join('\n');
const readJson = (file: string) => parseMathJson(readMathText(path.resolve(file), 8_000_000), 'Invalid JSON input.');

function taskFromFlags(flags: Map<string, string>) {
  if (
    ['examples', 'artifact', 'library'].filter(key => flags.has(key)).length !== 1 ||
    flags.has('question') !== flags.has('library')
  )
    throw new Error(help);
  if (flags.has('library')) {
    const question = required(flags, 'question');
    const mode = flags.get('mode') ?? 'decide';
    if (mode !== 'decide' && mode !== 'prove') throw new Error(help);
    const observed = flags.has('observation') ? readJson(required(flags, 'observation')) : undefined;
    const task = transferTask(readJson(required(flags, 'library')), question, mode, observed);
    return observed || flags.has('replay') ? task : observationTask(question);
  }
  if (['mode', 'observation', 'replay'].some(key => flags.has(key))) throw new Error(help);
  if (flags.has('examples')) return extractionTask(readJson(required(flags, 'examples')));
  const evidence = readInformalizationArtifact(path.resolve(required(flags, 'artifact')));
  return artifactTask(evidence);
}

const modelOptions = ['model', 'effort', 'profile', 'codex'];
export type ModelRequest = { input: object; role: string; schema: Record<string, unknown> };
export async function modelTurn(flags: Map<string, string>, request: ModelRequest, seconds?: number) {
  const config = {
    profile: path.resolve(
      flags.get('profile') || process.env.CODEX_HOME || path.join(os.homedir(), '.config/deepscientist/math-sol-codex'),
    ),
    executable: flags.get('codex') || process.env.DEEPSCIENTIST_MATH_CODEX_EXECUTABLE || 'codex',
    model: flags.get('model') || 'deepseek-flash',
    effort: flags.get('effort') || 'high',
  };
  const native = usesNativeWorkflowOutput(config, 'model', 'native-schema');
  const slots = configuredMathModelSlots();
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-definitions-'));
  try {
    writeMathFrozen(path.join(workspace, 'INPUT.json'), JSON.stringify(request.input));
    writeMathFrozen(path.join(workspace, 'ROLE.md'), request.role);
    writeMathFrozen(path.join(workspace, 'OUTPUT.schema.json'), JSON.stringify(request.schema));
    const slot = slots && (await acquireMathModelSlot(slots));
    try {
      const start = Date.now();
      let usage: Record<string, unknown> = {},
        incomplete = false;
      const session = await openWorkflowSession(config, {
        ...config,
        workspace,
        instructions: request.role,
        readIsolation: { environment: 'standard', packages: 'none' },
        outputSchema: native ? request.schema : undefined,
        turnTimeoutMs: seconds && seconds * 1000,
        onUsage: value => {
          usage = value;
        },
        onUsageIncomplete: () => {
          incomplete = true;
        },
      });
      try {
        let id = '';
        const status = await session.run(
          'Read INPUT.json and OUTPUT.schema.json in full. Answer with the JSON object in your final message. Do not write files.',
          randomUUID(),
          workspace,
          turn => {
            id = turn;
          },
        );
        if (status !== 'completed' || !id) throw new Error('Definition model turn failed: ' + status);
        const reply = parseMathJson(
          completedWorkflowOutput(session, id, 8_000_000),
          'Expected one JSON object from the model.',
        );
        return {
          reply,
          sessionId: session.threadId || id,
          model: config.model,
          effort: config.effort,
          elapsedMs: Date.now() - start,
          tokens: incomplete ? null : reportedTotalTokens(usage),
        };
      } finally {
        await session.close();
      }
    } finally {
      await slot?.release();
    }
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

async function runModel(flags: Map<string, string>, request: ModelRequest) {
  const { reply, ...receipt } = await modelTurn(flags, request);
  console.error(JSON.stringify(receipt));
  return reply;
}
async function lessonCommand(flags: Map<string, string>) {
  if (
    flags.has('artifact') === flags.has('example') ||
    ['question', 'examples', 'library', 'reply', 'observation', 'mode', 'replay'].some(k => flags.has(k))
  )
    throw new Error(help);
  const library = readDefinitionLibrary(readJson(required(flags, 'lesson')));
  if (library.schema !== 'theorem-os.definition-library.v2')
    throw new Error('Re-extract this v1 library before writing.');
  const evidence = flags.has('artifact')
    ? readInformalizationArtifact(path.resolve(required(flags, 'artifact')))
    : undefined;
  const language = flags.get('language') ?? 'zh';
  if ((language !== 'zh' && language !== 'en') || (evidence && flags.has('language'))) throw new Error(help);
  const source = evidence ? undefined : library.sources.find(s => s.id === required(flags, 'example') && !s.artifact);
  if (!source && !evidence) throw new Error('Unknown example.');
  const context: LessonSource = evidence ? lessonSource(evidence) : { language, source: source! };
  const stages = ['draft', 'reader', 'audit'];
  if (
    stages.some(
      (key, i) =>
        flags.has(key) && (flags.has('run') || flags.has('markdown') || (i > 0 && !flags.has(stages[i - 1]!))),
    )
  )
    throw new Error(help);
  if (flags.has('markdown')) {
    if (flags.has('run')) throw new Error(help);
    const saved = readJson(required(flags, 'markdown'));
    const { addition, failure } = resolveLesson(context, saved);
    const matches =
      (saved as { library?: { libraryDigest?: string } })?.library?.libraryDigest === library.libraryDigest;
    if (!addition || !matches) console.error(failure ?? 'definition_library_changed');
    const item = addition && matches ? lessonPassage(addition) : undefined;
    if (evidence) return renderApprovedInformalization(evidence, item);
    const [problem, answer] = context.source.passages;
    const zh = language === 'zh';
    return [
      '# ' + (zh ? '题目' : 'Problem'),
      problem!.text,
      '## ' + (zh ? '第 1 段' : 'Paragraph 1'),
      ...(item?.sentences ?? []),
      answer!.text,
      ...(item?.exercise
        ? [
            '<details><summary>' + (zh ? '读完再问' : 'Check your understanding') + '</summary>',
            item.exercise.question,
            item.exercise.answer,
            '</details>',
          ]
        : []),
      context.source.id + ' · ' + context.source.solutionDigest,
      ...(item ? [item.lessonDigest] : []),
    ].join('\n\n');
  }
  const workflow = lessonWorkflow(context, library);
  const step = (key: string, request: ModelRequest) =>
    flags.has('run') ? runModel(flags, request) : flags.has(key) ? readJson(required(flags, key)) : undefined;
  const writer = await step('draft', workflow.write);
  if (writer === undefined) return JSON.stringify(workflow.write, null, 2);
  const read = workflow.read(writer);
  const reader = await step('reader', read);
  if (reader === undefined) return JSON.stringify(read, null, 2);
  const review = workflow.review(writer, reader);
  const audit = await step('audit', review);
  return JSON.stringify(audit === undefined ? review : workflow.finish(writer, reader, audit), null, 2);
}
export async function definitions(argv: string[]) {
  const flags = parseFlags(
    argv,
    [
      'examples',
      'artifact',
      'library',
      'question',
      'reply',
      'mode',
      'observation',
      'lesson',
      'language',
      'example',
      'draft',
      'reader',
      'audit',
      'markdown',
      ...modelOptions,
    ],
    ['run', 'replay'],
  );
  if (flags.has('help')) return help;
  if (flags.has('effort') && !['low', 'high', 'max'].includes(required(flags, 'effort'))) throw new Error(help);
  if (flags.has('run') && flags.has('reply')) throw new Error('Choose --run or --reply.');
  if (!flags.has('run') && modelOptions.some(name => flags.has(name))) throw new Error('Model options require --run.');
  if (flags.has('lesson')) return lessonCommand(flags);
  if (['example', 'draft', 'reader', 'audit', 'language', 'markdown'].some(k => flags.has(k))) throw new Error(help);
  if (flags.has('replay') && (!flags.has('reply') || flags.has('observation'))) throw new Error(help);
  let task = taskFromFlags(flags);
  if (task.kind === 'observe' && flags.has('run')) {
    const observed = await runModel(flags, definitionRequest(task));
    task = transferTask(
      readJson(required(flags, 'library')),
      task.question,
      flags.get('mode') === 'prove' ? 'prove' : 'decide',
      observed,
    );
  }
  const imported = flags.has('reply') ? readJson(required(flags, 'reply')) : undefined;
  if (task.kind === 'observe' && imported && typeof imported === 'object' && 'suggestions' in imported) {
    task = transferTask(
      readJson(required(flags, 'library')),
      task.question,
      flags.get('mode') === 'prove' ? 'prove' : 'decide',
    );
  }
  const request = definitionRequest(task);
  if (!flags.has('reply') && !flags.has('run'))
    return [
      request.role,
      'OUTPUT.schema.json',
      JSON.stringify(request.schema),
      'INPUT.json',
      JSON.stringify(request.input, null, 2),
    ].join('\n\n');
  const raw = flags.has('reply') ? imported : await runModel(flags, request);
  return JSON.stringify(checkDefinitionReply(task, raw), null, 2);
}

if (import.meta.main) {
  try {
    console.log(await definitions(process.argv.slice(2)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
