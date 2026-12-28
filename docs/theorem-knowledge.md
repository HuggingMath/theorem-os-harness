# Search and reuse checked Lean declarations

Use `theorem-os knowledge` to search saved proof sources, read a declaration in context and trace its dependencies. Recheck each result in the target Lean project. If the task uses `THEOREMOS_LIBRARY_HOST_CONFIG`, build its [authorized catalog](LIBRARY-HOST-CONFIG.md#installed-knowledge-authorization) from the installed modules and pass `--workspace` when reading it.

## Build a catalog

Run this example from the repository root with Bun and the project dependencies installed. It indexes the two proof archives offline. Only `knowledge enrich` invokes Lean.

```bash
work=$(mktemp -d)
catalog="$work/catalog.json"
bun run math knowledge build \
  --accepted-manifest accepted/accepted.json \
  --submitted-manifest submitted/submitted.json \
  --output "$catalog" --report "$work/import.json"
bun run math knowledge stats --catalog "$catalog"
bun run math knowledge search --catalog "$catalog" --query sunflower --limit 3
```

The build verifies the source hashes in both manifests. Each declaration inherits its submission’s evidence category. The submitted manifest records the local check at submission time. For subsequent official decisions, see the [accepted proofs](../accepted/README.md) and [submission results](../submitted/README.md).

Keep `catalog.json` and `catalog.json.objects/` together. The default V2 manifest stores metadata and identifies each source object by SHA-256. Search and statistics read the metadata. A lookup verifies the declaration against the source and checks the size and digest of each requested file. The build returns the manifest’s `sha256` and counts. The optional report lists skipped records.

## Search and read

Find `Submission.Helpers.sunflower_of_disjoint_petals` among the hits above. In the same shell, set `digest` to the build’s `sha256` and `id` to the hit’s `id`. These commands return the declaration, a source excerpt and a bounded metadata record.

```bash
bun run math knowledge get --catalog "$catalog" --sha256 "$digest" --id "$id"
bun run math knowledge source --catalog "$catalog" --sha256 "$digest" --id "$id" \
  --file Submission/Helpers.lean --name Submission.Helpers.sunflower_of_disjoint_petals \
  --lines 80 --max-bytes 16000
bun run math knowledge get --catalog "$catalog" --sha256 "$digest" --id "$id" \
  --metadata --max-bytes 16000
```

Use `get --source Submission/Helpers.lean` with the same catalog, digest and ID to read the complete file. A `source-header` may depend on section variables, namespaces, instances, definitions, imports and notation elsewhere in that file. Check the entire context before adapting the declaration in an editable source file.

| Search option | How it affects the results |
| --- | --- |
| `--query` | Supply up to eight queries per command. They share a search index. The search matches names, types, descriptions and dependencies. It recognizes common notation and terms such as `partial derivative` for `pderiv`. |
| `--goal` | Paste a Lean goal with its local context, alone or with keywords. The ranker compares the shape of supported typed binders independently of variable names. Other syntax uses lexical scores. |
| `--problem ID` | Restrict hits to the specified source problem. |
| `--environment` and `--problem-receipt` | Prefer matching versions of a relevant theorem. Each match field can be `match`, `different`, `unknown` or `not-requested`. Check the premises and type of the selected version with Lean. |

Search groups exact interfaces by name, type and type kind. Proof variants of one interface contribute one document to keyword frequency. Versions with different contexts and environments have distinct IDs. Lookups prefer exact qualified names. Short names must be unambiguous and `_root_.` requires a root declaration.

### Read bounded source excerpts

For `source`, choose one of `--name`, `--start-line` or `--offset`. Named lookup also finds definitions and helpers in the same context that lack a catalog entry. Line numbers start at one. The default page has at most 80 lines and 16,000 output bytes. The limits are 200 lines and 65,536 bytes, including the JSON response and trailing newline.

Follow `nextOffset` with `--offset` to resume at the exact UTF-16 code unit, including within long lines. `nextStartLine` can repeat part of the last line. The response identifies the source hash, positions, truncation and declaration coverage. A complete declaration may still be a `source-excerpt-not-complete-context`.

### Read bounded metadata

`get --metadata` omits proof bodies. Each field contains a complete value or a read handle. For a deferred field, add `--field type --offset 0` or use the field named in the handle. Follow `nextOffset` until `truncated` is false. Join the pages, verify the field digest, then parse JSON fields such as premises, dependencies, provenance, related versions and file lists. Offsets count UTF-16 code units and preserve surrogate pairs.

## Inspect dependencies and consumers

```bash
bun run math knowledge dependencies --catalog "$catalog" --sha256 "$digest" --id "$id" --depth 2
bun run math knowledge consumers --catalog "$catalog" --sha256 "$digest" --id "$id" \
  --limit 8 --max-bytes 16000
```

`dependencies` follows recorded statement and proof references to a depth of 0 to 8. Check the truncation flags for node, reference and version limits.

- `indexed` identifies one entry in the same source context and environment.
- `source-available` identifies a file retrievable with `get --id SOURCE_THEOREM_ID --source FILE`. Read the file to resolve the declaration.
- `ambiguous` and `missing-source` identify unresolved references. Unavailable dependency reports mean unknown coverage.

`consumers` follows references in reverse, matching the file and qualified name within the same source context and known environment. Each row separates statement and proof uses and supplies handles for the type, premises, elaboration and source. Here `nextOffset` counts rows. These edges record transitive references. Inspect the proof for actual arguments and remaining goals. If the archive lacks reference data, an empty list leaves usage unknown.

## Import saved runs

Add one or more `--state` inputs to a new catalog. To extend the example catalog, pass `--merge` and choose a fresh output path. To import specific team deliveries, use exactly one state and repeat `--team-delivery` as needed.

```bash
bun run math knowledge build --merge "$catalog" \
  --state /PATH/previous-run/result.json.runtime/state.json \
  --state /PATH/another-run/result.json.runtime/state.json \
  --output "$work/extended.json"

bun run math knowledge build \
  --state /PATH/previous-run/result.json.runtime/state.json \
  --team-delivery DELIVERY_ID --output "$work/team.json"
```

[Run imports](../src/solver/theoremKnowledgeRuns.ts) accept unconditional kernel checks whose task versions, receipts and committed bytes agree. The skip report identifies conditional, failed, stale, unavailable and mismatched records. Keep each source and checked projection commit available. Allowed files and project manifests are stored once by content hash. `Solution.lean`, journals, sessions, environment files and credentials stay outside the source catalog.

A selected delivery may include checked definitions and lemmas that the Lead has yet to adopt. The catalog records the submitting member and traces exact copies. If A supplies `h` and B sends the same `h` alongside a new proof of `g` using `h`, A is the source of the copy and B is the author of `g`. A rewritten proof has its own origin.

For single-file consumers, build with `--format v1`. Convert a V1 catalog with `bun run math knowledge pack --catalog FILE --sha256 HASH --output NEW_FILE`. The packer verifies the original, preserves theorem IDs, contexts and provenance, and records the input digest as `originSha256`. Pin the new manifest by its own digest. [Catalog formats](../src/solver/theoremKnowledgeStore.ts)

## Enrich archived interfaces

Use `enrich` to recover full Lean types and references for one problem. Supply a complete proof archive, its pinned toolchain and frozen dependencies. The command runs in a disposable copy with no time limit and handles cancellation. If the archive lacks a baseline dependency, restore it from the pinned official bytes in a separate archive and manifest. Keep the original hashes and baseline provenance.

```bash
bun run math knowledge enrich \
  --accepted-manifest accepted/accepted.json --problem PROBLEM_ID \
  --output "$work/enrichment.json"

bun run math knowledge build \
  --accepted-manifest accepted/accepted.json \
  --accepted-enrichment "$work/enrichment.json" \
  --output "$work/enriched.json"
```

For the submitted archive, pair `--submitted-manifest` with `--submitted-enrichment`. The enrichment file binds the manifest, record, source commit, files, configuration, tools, environment, collector, queries and diagnostics. A later build validates those bindings offline. Uncollected problems and missing declarations have unknown coverage.

Inspect the result with `get --metadata --field elaboration`. The collector checks the exported full type by elaborating it again in the recorded environment. The result includes universes, statement context and omissions alongside the original source header. An oversized readable statement can be omitted while retaining the full type and references.

[Collector validation](../src/solver/theoremKnowledgeEnrichment.ts) uses the generator recorded in the file. Full types have byte limits of 2,000,000 for v3, 256,000 for v2 and 24,000 for v1. Reference collection allows 4,096 references per closure, 256,000 report bytes and 2,000,000 distinct visited constants. Check the recorded reason when coverage is unavailable.

To retry failed, unavailable or missing roots, repeat `enrich` with `--retry-enrichment "$work/enrichment.json"` and a fresh output path. The collector verifies the first snapshot and toolchain before launching Lean and stops if all roots succeeded. The retry keeps the original query indices and contains only the retried roots. Keep both files.

## Read research findings

Import the conditions, blockers and evidence of a saved attempt with `--include-findings`. Supply the same flag when searching. Use the resulting catalog’s digest for `CATALOG_SHA256`.

```bash
bun run math knowledge build \
  --include-findings --state /PATH/previous-run/result.json.runtime/state.json \
  --output "$work/findings.json"

bun run math knowledge search \
  --catalog "$work/findings.json" --sha256 CATALOG_SHA256 \
  --include-findings --query 'density counterexample' --goal 'EXACT_LEAN_TYPE'

bun run math knowledge finding \
  --catalog "$work/findings.json" --sha256 CATALOG_SHA256 \
  --id FINDING_ID --max-bytes 16000
```

The importer verifies the task and dependency versions, finding digest and complete journal at the delivery commit. It excludes private sources and their dependents. The scope digest omits task names. Findings have their own records. Read each page with `--offset` set to the previous `nextOffset`, join the text and check the digest before parsing JSON. Review the assumptions and reopening conditions against the current goal, then recheck any claimed counterexample.

## Attach a catalog to a run

Supply `--knowledge-base` with a prepared workspace, a task file and a fresh result path. `--startup-only` checks the inputs and prepares the run offline.

```bash
bun run math run \
  --build-manifest /PATH/current-build/manifest.json \
  --workspace /PATH/problem-workspace \
  --task-file /PATH/task.md \
  --knowledge-base "$catalog" \
  --output /PATH/new-run-with-knowledge/result.json \
  --startup-only

bun run math inspect \
  --run /PATH/new-run-with-knowledge/result.json --format json
```

Check `configuration.knowledgeDigest` in the inspection output. To start solving, repeat the run command with `--resume` in place of `--startup-only`. Resume requires the same catalog digest. Use a new result path for a revised catalog.

The solver places the snapshot at `.lake/theorem-knowledge.json` in the Lean project. V2 includes its source objects. The Lead and team share one solver worktree. The `knowledge` section of `.scratch/theoremos-help.md` supplies search and read commands with the catalog and digest filled in. Read the complete type, premises, dependencies and source context before adapting a result. Import installed declarations by name.

### Interpret saved observations

When available, `knowledge.status` and the retrieval observations show the search results, the candidates selected for display and the sections that fit in the context. The checkpoint keeps up to 128 observations and a dropped count. Full observations appear in events. Missing observations mean unknown coverage.

Saved comparison reports bind the knowledge catalog and source objects to the original plan. See the [archived preparation protocol](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/docs/theorem-knowledge.md#attach-to-a-future-run) for the transfer and recovery settings.

When a comparison report includes `knowledgeFunnel`, follow a hit through display, inclusion, selection, application checks and closure of the original goal. A recorded empty search returns zero hits. Unavailable counts are `null`.

For runs that collect `RESEARCH.md` reports, a `knowledgeUses` entry identifies a saved theorem and the local declaration adapted from it.

```json
{"knowledgeUses":[{"id":"THEOREM_ID","catalogDigest":"PINNED_SHA256","declaration":{"name":"Current.adaptedHelper","file":"Submission.lean"}}]}
```

A valid claim starts as `reported-attempt`. A fixed check can upgrade it to `checked-reference` when the consumer's proof references that exact declaration and file. The reported origin remains `model-reported-origin`. Invalid telemetry is discarded separately from proof checking.

For a specific adaptation, add an optional `application` to that same use:

```json
{"knowledgeUses":[{"id":"THEOREM_ID","catalogDigest":"PINNED_SHA256","declaration":{"name":"Current.adaptedHelper","file":"Submission.lean"},"application":{"expression":"Current.adaptedHelper","expectedType":"forall (xs ys zs : List Nat), xs.Perm ys → ys.Perm zs → xs.Perm zs","context":{"file":"Submission.lean","declaration":"Current.consumer"},"adaptationSteps":["Instantiate the saved result for the current variables"],"remainingGoals":[],"reconsiderWhen":["The current premises or source change"]}}]}
```

Supply a closed expression, its expected type and the actual consumer context. Optional `arguments` entries have `parameter` and `value`. Use `additionalPremises`, `typeclassIssues`, `adaptationSteps`, `remainingGoals` and `reconsiderWhen` for notes.

For each publication, the host can check up to four new applications in a disposable proof-erased context. It records `elaborated`, `failed` or `unavailable` and whether the selected declaration was used. Local interfaces may act as assumptions. Reusing an application check requires the same consumer contract, catalog, report, sources, imports, configuration, tools, environment and diagnostic artifacts. The original targets still require independent Lean acceptance.

## Context hints and their limits

The [Skill context](../src/solver/skillResearchContext.ts) supplies the team with tool instructions. When a workflow uses the [programmatic context builder](../src/solver/modules/context.ts), its retrieval observations also describe automatically selected hints.

- Each query uses the complete goal, frozen source header, closed lemma type or research objective. A residual goal includes its local hypotheses. The host checks the exact source, project configuration, tool identities and complete diagnostics before using it. Ambiguous, stale or interrupted diagnostics fall back to the original query.
- Up to eight searches share one index. Each target can contribute up to three theorem candidates and two findings within a 4 KiB section. Oversized queries are recorded as skipped. `searchCandidateIds` records hits before display limits, `candidateIds` records the rendered set, and the context manifest identifies omitted sections.
- Application hints refer to `.lake/knowledge-applications/<digest>.json`. Check the saved assumptions and retry conditions. For exact archived use sites, run `knowledge consumers`.

Catalog evidence has `requiresFreshCheck: true`. The host checks the proof in its current environment before the original goal can pass.
