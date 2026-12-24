import path from 'node:path';
import { assertMathCanonicalPath } from '../math/paths';
import { canonicalMathJson, mathDigest, readMathText, writeMathJsonDurable } from '../math/mathRuntimeIo';
import { lineEnds } from '../math/informalizationAlignment';
import {
  leanSourceIndex,
  proofContextAtLeast,
  type InformalizationOutline,
  type InformalizationUnit,
} from '../math/informalizationExtraction';
import {
  assertInformalizationEvidence,
  informalizationAuditInput,
  informalizationDigest,
  informalizationWriterOutputSchemaFor,
  readInformalizationArtifact,
  readInformalizationRequest,
  type InformalizationBatch,
  type InformalizationEvidence,
  type InformalizationRequest,
  type InformalizationSection,
  type InformalizationWriterInput,
} from '../math/informalization';
import { bindModelInput } from '../math/informalizationLocal';
import { continuityPackets } from '../math/informalizationContinuity';
import type { readInformalizationState } from './informalization';

type State = NonNullable<ReturnType<typeof readInformalizationState>>;

const identity = (request: InformalizationRequest) => {
  const {
    protocol,
    target,
    rootModule,
    environment,
    environmentDigest,
    toolchain,
    mathlibRevision,
    statementSha256,
    language,
    writer,
    auditors,
    buildDigest,
  } = request;
  return informalizationDigest({
    protocol,
    target,
    rootModule,
    environment,
    environmentDigest,
    toolchain,
    mathlibRevision,
    statementSha256,
    language,
    writer,
    auditors,
    buildDigest,
    alignment: request.alignment ?? null,
    explanationPolicy: request.explanationPolicy ?? null,
    outlinePolicy: request.outlinePolicy ?? null,
    formalization: request.formalization ?? null,
    outputDelivery: request.outputDelivery ?? null,
  });
};

/** Import only a verified run. Pin the copy before the first model call so retries never consult a moving directory. */
export function loadReuse(
  directory: string,
  request: InformalizationRequest,
  state: State,
  from: string | undefined,
  readState: typeof readInformalizationState,
) {
  const file = path.join(directory, 'reuse.json');
  assertMathCanonicalPath(file);
  if (state.reuse) {
    if (from && path.resolve(from) !== state.reuse.directory) throw new Error('informalization_reuse_source_changed');
    const value: unknown = JSON.parse(readMathText(file, 64_000_000));
    if (informalizationDigest(value) !== state.reuse.digest)
      throw new Error('informalization_checkpoint_changed:reuse');
    return assertInformalizationEvidence(value).evidence;
  }
  if (!from) return;
  if (state.batches.length || state.sessions.length) throw new Error('informalization_reuse_already_started');
  const origin = path.resolve(from);
  assertMathCanonicalPath(origin);
  const prior = readState(origin);
  const previous = readInformalizationRequest(origin);
  if (prior?.status !== 'approved' || prior.requestDigest !== informalizationDigest(previous.request))
    throw new Error('informalization_reuse_unapproved');
  if (
    prior.environmentDigest !== state.environmentDigest ||
    prior.profileDigest !== state.profileDigest ||
    identity(request) !== identity(previous.request)
  )
    throw new Error('informalization_reuse_incompatible');
  const evidence = readInformalizationArtifact(path.join(origin, 'artifact'));
  if (
    evidence.requestDigest !== prior.requestDigest ||
    evidence.outlineDigest !== prior.outline?.digest ||
    canonicalMathJson(evidence.sources) !== canonicalMathJson(previous.request.sources) ||
    evidence.batches.length !== prior.batches.length
  )
    throw new Error('informalization_reuse_mismatch');
  const files = new Map(
    previous.sources.map(source => [source.module, { file: source.file, slice: leanSourceIndex(source.text) }]),
  );
  for (const unit of evidence.outline.units) {
    const source = files.get(unit.module);
    if (!source || source.file !== unit.file || lineEnds(source.slice(unit.range)) !== lineEnds(unit.source))
      throw new Error('informalization_reuse_mismatch');
  }
  for (const batch of evidence.batches) {
    const saved = prior.batches[batch.index];
    if (
      saved?.status !== 'approved' ||
      !saved.accepted ||
      informalizationDigest({
        ...saved.accepted,
        index: saved.index,
        declarations: saved.declarations,
        rounds: saved.rounds,
        ...(saved.locals ? { locals: saved.locals } : {}),
        ...(saved.reused ? { reused: saved.reused } : {}),
      }) !== informalizationDigest(batch)
    )
      throw new Error('informalization_reuse_mismatch');
  }
  writeMathJsonDurable(file, evidence, 0o400);
  state.reuse = { directory: origin, digest: informalizationDigest(evidence) };
  return evidence;
}

// Line insertions before a declaration move all its goal ranges together. Keep columns and relative positions.
function fingerprint(unit: InformalizationUnit) {
  const relative = ({ range, ...rest }: { range: InformalizationUnit['range'] }) => ({
    ...rest,
    range: { ...range, line: range.line - unit.range.line, endLine: range.endLine - unit.range.line },
  });
  return informalizationDigest({
    ...relative(unit),
    ...(unit.goals ? { goals: { ...unit.goals, tactics: unit.goals.tactics.map(relative) } } : {}),
    ...(unit.localProofs
      ? { localProofs: { ...unit.localProofs, blocks: unit.localProofs.blocks.map(relative) } }
      : {}),
  });
}

/** Walk the reverse edges of the full Lean graph, including unexpanded prerequisites and cycles. */
export function reusableSections(before: InformalizationEvidence, outline: InformalizationOutline) {
  // A section with no audited details cannot satisfy the new step contract, or vice versa.
  if (
    before.outline.proofContext !== outline.proofContext &&
    [before.outline.proofContext, outline.proofContext].some(version => proofContextAtLeast(version, 'paths-v4'))
  )
    return new Map<string, InformalizationSection>();
  const old = new Map(before.outline.units.map(unit => [unit.name, unit]));
  const changed = new Set<string>();
  const users = new Map<string, string[]>();
  const sameTrust = canonicalMathJson(before.outline.axioms) === canonicalMathJson(outline.axioms);
  for (const unit of outline.units) {
    const prior = old.get(unit.name);
    if (!sameTrust || !prior || fingerprint(unit) !== fingerprint(prior)) changed.add(unit.name);
    for (const name of [...unit.statementDependencies, ...unit.proofDependencies]) {
      const edges = users.get(name);
      if (edges) edges.push(unit.name);
      else users.set(name, [unit.name]);
    }
  }
  for (const name of changed) for (const user of users.get(name) ?? []) changed.add(user);
  const sections = new Map<string, InformalizationSection>();
  for (const batch of before.batches)
    for (const section of batch.writer.sections)
      if (!changed.has(section.declaration)) sections.set(section.declaration, section);
  return sections;
}

export function matchingBatch(
  before: InformalizationEvidence,
  batch: InformalizationBatch,
  retained: InformalizationSection[],
  context: Omit<Parameters<typeof informalizationAuditInput>[0], 'explanation'>,
) {
  const record = before.batches[batch.index];
  if (
    !record ||
    before.outline.proofContext !== context.outline.proofContext ||
    retained.length !== batch.declarations.length ||
    canonicalMathJson(batch.declarations) !== canonicalMathJson(record.declarations)
  )
    return;
  // Only carry over whole-article reviews when the entire outline, all inputs and the proof files agree.
  if (
    batch.final &&
    (before.outlineDigest !== informalizationDigest(context.outline) ||
      context.sources.length !== before.sources.length ||
      context.sources.some(
        (source, i) => source.file !== before.sources[i]!.file || mathDigest(source.text) !== before.sources[i]!.sha256,
      ))
  )
    return;
  const audit = informalizationAuditInput({ ...context, locals: record.locals, explanation: record.writer });
  if (record.audits.some(item => item.output.inputDigest !== audit.inputDigest)) return;
  // A prerequisite's construction can change while its theorem statement stays identical.
  const packets = continuityPackets(
    context.outline,
    context.explanationPolicy,
    context.language,
    record.writer.sections,
    context.accepted,
  );
  if (
    packets.length !== (record.continuityReviews?.length ?? 0) ||
    packets.some(({ input }, i) => input.inputDigest !== record.continuityReviews![i]!.inputDigest)
  )
    return;
  return record;
}

/** The writer only supplies missing sections. All host checks and auditors see the reassembled batch. */
export function incrementalWriterTurn(writer: InformalizationWriterInput, retained: InformalizationSection[]) {
  const saved = new Map(retained.map(section => [section.declaration, section]));
  const { inputDigest: writerInputDigest, ...context } = writer;
  const units = writer.units.filter(unit => !saved.has(unit.declaration));
  const input = bindModelInput({ ...context, writerInputDigest, units, retainedSections: retained });
  const assemble = (value: unknown) => {
    const parsed = informalizationWriterOutputSchemaFor(
      writer.alignment,
      writer.outlinePolicy,
      writer.stepDetails,
    ).safeParse(value);
    if (
      !parsed.success ||
      parsed.data.inputDigest !== input.inputDigest ||
      parsed.data.sections.length !== units.length ||
      parsed.data.sections.some((section, i) => section.declaration !== units[i]!.declaration)
    )
      return;
    let index = 0;
    return {
      ...parsed.data,
      sections: writer.units.map(unit => saved.get(unit.declaration) ?? parsed.data.sections[index++]!),
    };
  };
  return { input, assemble };
}
