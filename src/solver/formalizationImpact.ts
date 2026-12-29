import crypto from 'node:crypto';
import { z } from 'zod';
import { localProofRepair } from '../math/formalizationRepair';
import { formalizationDeclarationLines, formalizationProofRanges } from '../math/formalizationSource';
import {
  impactErrorKindSchema,
  impactErrorSchema,
  type ImpactProof,
  type DraftDiagnosis,
  type ImpactRow,
  validRepair,
  type ProofRepair,
} from '../math/formalizationImpactProtocol';
import { REFUTATION_AXIOM_ALLOWLIST } from '../math/formalizationRefutation';
import type { LeanTaskEnvironment } from '../math/leanTaskEnvironment';
import { runFormalizationQuery, type FormalizationQueryOptions } from './formalizationQuery';

const inspection = `import Lean
open Lean Elab

def inspectDeps (env : Environment) (names : Array Name) (info : ConstantInfo) : Array Nat × Bool := Id.run do
  let mut stack := info.type.getUsedConstants ++ ((info.value? (allowOpaque := true)).map Expr.getUsedConstants).getD #[]
  let mut seen : NameSet := {}
  let mut deps := #[]
  let mut hole := false
  while !stack.isEmpty do
    let c := stack.back!
    stack := stack.pop
    if c == info.name || seen.contains c then continue
    seen := seen.insert c
    if c == \`sorryAx then hole := true
    if (env.getModuleIdxFor? c).isSome then continue
    if let some idx := names.idxOf? c then
      deps := deps.push idx
    else if let some aux := env.checked.get.find? c then
      stack := stack ++ aux.type.getUsedConstants
      if let some val := aux.value? (allowOpaque := true) then stack := stack ++ val.getUsedConstants
  return (deps, hole)

structure Inspection where
  data : Json
  lines : Array Nat
  deps : Array (Array Nat)

def inspectFile (inputCtx : Parser.InputContext) (parserState : Parser.ModuleParserState)
    (env : Environment) (names : Array Name) : IO Inspection := do
  let result ← IO.processCommands inputCtx parserState (Command.mkState env {} {})
  let env := result.commandState.env
  let mut errors := #[]
  let mut budget := 32768
  let mut lines := #[]
  for msg in result.commandState.messages.toList do
    if msg.severity == .error then
      lines := lines.push msg.pos.line
      let text ← msg.data.toString
      let kind := if text.toLower.contains "type mismatch" then "mismatch"
        else if text.startsWith "unsolved goals" then "goals"
        else if text.startsWith "Unknown identifier" then "identifier"
        else if text.toLower.startsWith "unknown tactic" then "tactic"
        else if text.startsWith "Tactic \`rfl\` failed" && text.contains "is not definitionally equal" then "rfl"
        else if text.startsWith "Tactic \`rewrite\` failed: Did not find an occurrence" then "rewrite"
        else "other"
      let mut fields := [("line", toJson msg.pos.line), ("column", toJson (msg.pos.column + 1)), ("kind", toJson kind)]
      if let some stop := msg.endPos then
        if stop.line == msg.pos.line && stop.column > msg.pos.column then
          fields := ("endColumn", toJson (stop.column + 1)) :: fields
      if #["mismatch", "goals", "rfl", "rewrite"].contains kind && text.length <= 1024 && text.length <= budget then
        fields := ("message", toJson text) :: fields
        budget := budget - text.length
      errors := errors.push <| Json.mkObj fields
  let mut rows := #[]
  let mut edges : Array (Array Nat) := #[]
  for name in names do
    edges := edges.push #[]
    let some info := env.checked.get.find? name | rows := rows.push Json.null; continue
    if (env.getModuleIdxFor? name).isSome || (info.value? (allowOpaque := true)).isNone then
      rows := rows.push Json.null
      continue
    let (deps, hole) := inspectDeps env names info
    edges := edges.set! rows.size deps
    let (axs, _) ← (Lean.collectAxioms (m := CoreM) name).toIO
      {fileName := inputCtx.fileName, fileMap := inputCtx.fileMap} {env}
    rows := rows.push <| Json.mkObj [("deps", toJson deps), ("hole", toJson hole), ("axioms", toJson (axs.map Name.toString))]
  return { data := Json.mkObj [("errors", toJson errors), ("rows", toJson rows)], lines, deps := edges }`;

// Load only the original imports once. Each version starts from the same fresh environment.
// Expand auxiliary proof terms up to the next named declaration. Use the kernel environment
// for values and transitive axioms, even when elaboration recovered from a local error.
function impactQuery(
  before: Declarations,
  after: Declarations,
  draft: string,
  nonce: string,
  resultFile: string,
  repairFile: string,
) {
  const names = after.map(row => row.name);
  const ranges = new Map(formalizationProofRanges(draft).map(range => [range.name, range]));
  const byteAt = (offset: number) => Buffer.byteLength(draft.slice(0, offset));
  const spans = after.map(({ name, line, endLine }, i) => {
    const old = before[i]!;
    const range = ranges.get(name);
    const start = range ? byteAt(range.start) : 0;
    const end = range ? byteAt(range.end) : 0;
    return '(' + [old.line, old.endLine, line, endLine, start, end].join(', ') + ')';
  });
  return (
    inspection +
    `

-- Try at most one replacement. Byte offsets refer to the original file before CRLF normalization.
def tryRepair (env : Environment) (names : Array Name) (draft : String) (a b : Inspection) : IO Unit := do
  let spans : Array (Nat × Nat × Nat × Nat × Nat × Nat) := #[${spans.join(', ')}]
  let isDef : Array Bool := #${JSON.stringify(after.map(d => d.kind === 'definition'))}
  for i in [:spans.size] do
    let (oldLo, oldHi, lo, hi, start, stop) := spans[i]!
    if start == stop || !(b.lines.any fun n => lo <= n && n <= hi) then continue
    if a.lines.any fun n => oldLo <= n && n <= oldHi then continue
    let mut used := b.deps[i]!
    let mut defs := #[]
    for j in [:i] do
      let idx := i - 1 - j
      if !isDef[idx]! || !used.contains idx then continue
      defs := defs.push names[idx]!.toString
      used := used ++ b.deps[idx]!
      if defs.size >= 8 then break
    let proof := "by simp +contextual" ++ (if defs.isEmpty then "" else " [" ++ String.intercalate ", " defs.toList ++ "]")
    let bytes := draft.toUTF8
    let some source := String.fromUTF8? (bytes.extract 0 start ++ proof.toUTF8 ++ bytes.extract stop bytes.size) | return
    if source == draft || source.utf8ByteSize > 131072 then return
    let input := Parser.mkInputContext source "Formalization.lean"
    let (_, parser, msgs) ← Parser.parseHeader input
    if msgs.hasErrors then return
    let fixed ← inspectFile input parser env names
    IO.FS.writeFile "${repairFile}" (Json.mkObj [("nonce", toJson "${nonce}"), ("source", toJson source), ("fixed", fixed.data)]).compress
    return

def checkFiles : IO Unit := do
  let names := #${JSON.stringify(names)}.map String.toName
  let before := Parser.mkInputContext (← IO.FS.readFile "Before.lean") "Before.lean"
  let draft ← IO.FS.readFile "Formalization.lean"
  let after := Parser.mkInputContext draft "Formalization.lean"
  let (header, parserBefore, msgs) ← Parser.parseHeader before
  let (afterHeader, parserAfter, msgsAfter) ← Parser.parseHeader after
  unsafe enableInitializersExecution
  -- Imports come from the pinned Lean environment, as in the proof outline extractor.
  let (env, messages) ← processHeader header {} msgs before (trustLevel := 1024) (mainModule := \`Formalization)
  if messages.hasErrors || msgsAfter.hasErrors || HeaderSyntax.imports header != HeaderSyntax.imports afterHeader then throw <| IO.userError "invalid imports"
  let a ← inspectFile before parserBefore env names
  let b ← inspectFile after parserAfter env names
  IO.FS.writeFile "${resultFile}" (Json.mkObj [("nonce", toJson "${nonce}"), ("before", a.data), ("after", b.data)]).compress
  try tryRepair env names draft a b catch _ => pure ()
  IO.Process.exit 0

set_option maxHeartbeats 0 in
#eval checkFiles
`
  );
}

// Keep only the typed fragments needed by the author in the worker response.
const observedError = z
  .object({
    line: z.number(),
    column: z.number(),
    endColumn: z.number().optional(),
    kind: impactErrorKindSchema,
    message: z.string().max(2048).optional(),
  })
  .strict();
function proofError({ message, ...position }: z.infer<typeof observedError>) {
  const error = impactErrorSchema.parse(position);
  if (!message) return error;
  const normalize = (s: string) => s.trim().replace(/\s+/gu, ' ');
  if (error.kind === 'mismatch') {
    const match = /\bhas type\s+([\s\S]+?)\s+but is expected to have type\s+([\s\S]+?)(?:\n\S|$)/u.exec(message);
    if (match) {
      const types = { actual: normalize(match[1]!), expected: normalize(match[2]!) };
      return impactErrorSchema.safeParse({ ...error, types }).data ?? error;
    }
  }
  if (error.kind === 'goals' || error.kind === 'rfl' || error.kind === 'rewrite') {
    const match = /^⊢ ([^\n]+(?:\n [^\n]+)*)/mu.exec(message);
    if (match) return impactErrorSchema.safeParse({ ...error, goal: normalize(match[1]!) }).data ?? error;
  }
  return error;
}

const observationSchema = z
  .object({
    errors: z.array(observedError).max(4096),
    rows: z
      .array(
        z
          .object({
            deps: z.array(z.number().int().nonnegative()).max(256),
            hole: z.boolean(),
            axioms: z.array(z.string()).max(4096),
          })
          .strict()
          .nullable(),
      )
      .max(256),
  })
  .strict();

type Declarations = ReturnType<typeof formalizationDeclarationLines>;
function project(observation: z.infer<typeof observationSchema>, declarations: Declarations) {
  const { errors, rows } = observation;
  if (rows.length !== declarations.length) throw new Error('formalization_impact_incomplete');
  const failures = new Map<number, z.infer<typeof impactErrorSchema>>();
  // A later bad tactic can also leave an unsolved goal anchored at the opening 'by'.
  errors.sort(
    (a, b) => Number(a.kind === 'goals') - Number(b.kind === 'goals') || a.line - b.line || a.column - b.column,
  );
  for (const error of errors) {
    const index = declarations.findIndex(d => d.line <= error.line && error.line <= d.endLine);
    if (index < 0) throw new Error('formalization_impact_unattributed_error');
    if (!failures.has(index)) failures.set(index, proofError(error));
  }
  const proofs: ImpactProof[] = [];
  for (const [index, row] of rows.entries()) {
    const line = declarations[index]!.line;
    const deps = row?.deps ?? [];
    if (deps.some(d => d >= index)) throw new Error('formalization_impact_invalid_dependency');
    const error = failures.get(index);
    const blockedBy = deps.find(dep => proofs[dep]!.status !== 'checked');
    const axiom = row?.axioms.find(name => !REFUTATION_AXIOM_ALLOWLIST.includes(name));
    // A failed command may still introduce a synthetic sorryAx for subsequent commands.
    if (error) proofs.push({ line, deps, status: 'failed', error });
    else if (!row) proofs.push({ line, deps, status: 'unknown' });
    else if (row.hole)
      proofs.push({ line, deps, status: 'placeholder', placeholder: declarations[index]!.placeholder });
    else if (blockedBy !== undefined) proofs.push({ line, deps, status: 'blocked', blockedBy });
    else if (axiom) proofs.push({ line, deps, status: 'unsupported', axiom: axiom.slice(0, 512) });
    else proofs.push({ line, deps, status: 'checked' });
  }
  return proofs;
}

/** Inspect the submitted proof terms once, without a base version or a repair pass. */
export async function checkFormalizationDiagnosis(
  directory: string,
  draft: string,
  environment: LeanTaskEnvironment,
  options: FormalizationQueryOptions,
): Promise<Pick<DraftDiagnosis, 'status' | 'rows'>> {
  const declarations = formalizationDeclarationLines(draft);
  const names = declarations.map(row => row.name);
  const nonce = crypto.randomBytes(16).toString('hex');
  const resultFile = '.lake/diagnosis-' + nonce + '.json';
  const queryFile = 'FormalizationDiagnosis.lean';
  const query =
    inspection +
    `

def diagnose : IO Unit := do
  let names := #${JSON.stringify(names)}.map String.toName
  let ctx := Parser.mkInputContext (← IO.FS.readFile "Formalization.lean") "Formalization.lean"
  let (header, parser, msgs) ← Parser.parseHeader ctx
  unsafe enableInitializersExecution
  let (env, messages) ← processHeader header {} msgs ctx (trustLevel := 1024) (mainModule := \`Formalization)
  if messages.hasErrors then throw <| IO.userError "invalid imports"
  let result ← inspectFile ctx parser env names
  IO.FS.writeFile "${resultFile}" (Json.mkObj [("nonce", toJson "${nonce}"), ("draft", result.data)]).compress
  IO.Process.exit 0

set_option maxHeartbeats 0 in
#eval diagnose
`;
  const { diagnostics, read } = await runFormalizationQuery(
    directory,
    environment,
    { 'Formalization.lean': draft, [queryFile]: query },
    queryFile,
    options,
  );
  if (diagnostics.timedOut) return { status: 'timed_out', rows: [] };
  const raw = read(resultFile);
  if (diagnostics.exitCode !== 0 || !raw) return { status: 'unavailable', rows: [] };
  const result = z
    .object({ nonce: z.literal(nonce), draft: observationSchema })
    .strict()
    .parse(JSON.parse(raw));
  const proofs = project(result.draft, declarations);
  return { status: 'checked', rows: declarations.map(({ name, kind }, i) => ({ name, kind, proof: proofs[i]! })) };
}

/** Diagnostic only. Neither compilation of a statement nor a successful impact check accepts a solver proof. */
export async function checkFormalizationImpact(
  directory: string,
  base: string,
  draft: string,
  environment: LeanTaskEnvironment,
  options: FormalizationQueryOptions,
): Promise<{ status: 'checked' | 'timed_out' | 'unavailable'; rows: ImpactRow[]; repair?: ProofRepair }> {
  const before = formalizationDeclarationLines(base);
  const after = formalizationDeclarationLines(draft);
  if (before.length !== after.length || before.some((d, i) => d.name !== after[i]!.name || d.kind !== after[i]!.kind))
    throw new Error('formalization_impact_declarations_changed');
  const nonce = crypto.randomBytes(16).toString('hex');
  const resultFile = '.lake/impact-' + nonce + '.json';
  const queryFile = 'FormalizationImpact.lean';
  const repairFile = '.lake/repair-' + nonce + '.json';
  const query = impactQuery(before, after, draft, nonce, resultFile, repairFile);
  const { diagnostics, read } = await runFormalizationQuery(
    directory,
    environment,
    { 'Formalization.lean': draft, 'Before.lean': base, [queryFile]: query },
    queryFile,
    options,
  );
  // The initial comparison is persisted before the optional third run starts.
  const raw = read(resultFile);
  if (diagnostics.timedOut && !raw) return { status: 'timed_out', rows: [] };
  if ((!diagnostics.timedOut && diagnostics.exitCode !== 0) || !raw) return { status: 'unavailable', rows: [] };
  const result = z
    .object({ nonce: z.literal(nonce), before: observationSchema, after: observationSchema })
    .strict()
    .parse(JSON.parse(raw));
  const previous = project(result.before, before);
  const current = project(result.after, after);
  const rows = after.map(({ name, kind }, i) => ({ name, kind, before: previous[i]!, after: current[i]! }));
  const comparison = { status: 'checked' as const, rows };
  if (diagnostics.timedOut) return comparison;
  try {
    const receipt = read(repairFile);
    if (!receipt) return comparison;
    const candidate = localProofRepair(draft, rows);
    if (!candidate) return comparison;
    const { fixed } = z
      .object({ nonce: z.literal(nonce), source: z.literal(candidate.source), fixed: observationSchema })
      .strict()
      .parse(JSON.parse(receipt));
    const proofs = project(fixed, formalizationDeclarationLines(candidate.source));
    const repair = { ...candidate.edit, proofs };
    if (validRepair(rows, repair)) return { ...comparison, repair };
  } catch {
    // An incomplete proposal must never replace the initial comparison.
  }
  return comparison;
}
