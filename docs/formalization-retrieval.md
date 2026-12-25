# Frozen library hints for formalization

The [independent formalization workflow](formalization.md#optional-independent-review-workflow) can give the generator source hints and exact Lean names from the installed Mathlib library. Only the generator receives these hints. Reviewers use the candidate snapshot.

## Prepare the corpus

Use a workspace with the pinned `mathlib` toolchain, Lake file and dependency manifest. Freeze its installed sources before preparing the formalization.

```sh
bun run math freeze-retrieval \
  --workspace /absolute/path/to/pinned-project \
  --scope mathlib --output /absolute/path/to/new-corpus.json
```

Supply both paths to `prepare`. These options select independent review.

```sh
bun run math formalize --phase prepare \
  --directory /absolute/path/to/new-formalization \
  --problem my_problem --task-file /absolute/path/to/problem.txt \
  --build-manifest /absolute/path/to/manifest.json \
  --retrieval-workspace /absolute/path/to/pinned-project \
  --retrieval-corpus /absolute/path/to/new-corpus.json
```

Preparation checks the environment and source identities. It copies the manifest into the run as read-only `retrieval-corpus.json`. The `request.retrieval` record binds the workspace, corpus hash, algorithm, toolchain, Mathlib revision, environment digest and source count. The workspace must remain available while the run needs retrieval. This workflow uses the pinned Mathlib environment for generation. [Source environments for review](formalization-review-v2.md#source-environments)

## Choose which names to look up

Add options to the preparation command above. The configuration version and the generation packet version match. Exact-name lookup runs only after the plan is ready.

| Options beyond the workspace and corpus | Version | Algorithm and behavior |
| --- | --- | --- |
| None | v1 | `installed-plan-lexical-blend-v1` searches declaration headers using the planner's library names and object type tokens. |
| `--retrieval-symbols lean-exact-names-v1` | v2 | `installed-plan-lexical-symbols-v1` adds case-sensitive Lean lookup after source search. |
| Both `--retrieval-symbols lean-exact-names-v1` and `--retrieval-queries lean-resolved-objects-v1` | v3 | `installed-plan-resolved-objects-v1` looks up names first. It searches object tokens that resolve and all explicit `leanNames` from planned library definitions. |

In v3, a missing explicit library name still gets a lexical search. A missing object token appears in `omittedObjectQueries` with its origins and reason `not-in-environment`. Inspect that list for aliases and unqualified names.

## Read a generation packet

Open `generation.input.retrieval` in the saved evidence. [Query construction and validation](../src/math/formalizationRetrieval.ts)

- `queries` connects source terms to their plan records. Numeric domains use `Nat`, `Int`, `Rat`, `Real` and `Complex`. The host combines repeated terms and splits long queries at Unicode code point boundaries to fit 256 bytes. It sends batches of eight and returns up to 15 hits per query. Check `totalMatches`, `resultCount` and `truncated` for coverage.
- `hints` gives the Mathlib path, source hash, package revision, module, line, header and variable or open context. Results are interleaved by rank, then deduplicated by path, line and qualified name. Each occurrence keeps its query index, rank and score. The blending step adapts [LeanAide's PromptBuilder](https://github.com/siddhartha-gadgil/LeanAide/blob/856babc4344587e3d1b5ebb4eee04a75d67086db/LeanAideCore/LeanAideCore/PromptBuilder.lean). [Apache-2.0 license and attribution](../third_party/LeanAide-LICENSE.txt)
- `librarySymbolQueries` preserves exact spelling, case and origins. `librarySymbols` reports whether each name exists and, for resolved constants, the type, module, kind and class or structure flags. Structure results include direct field names and types, including parent projections. A missing name produces `exists: false`. A compiler or exporter failure stops generation.

The lexical index covers named theorems, definitions and instances. Generated projections, derived instances, structures and Lean core declarations may lack a matching Mathlib header. Check the exact symbol result and elaborate the generated statement in the pinned environment.

## Reopen a run

The generation input binds the packet to the configuration, corpus, environment and plan. The `library-symbols` directory in each lookup round records the query, configuration, diagnostics and receipt. Offline validation checks the recorded queries, origins, ordering, occurrences, omission reasons and symbol receipts. To check results against library sources, use the pinned workspace.

Completed artifacts can be inspected offline. If an unfinished run needs another lookup, keep the same workspace, copied manifest and toolchain. A mismatch stops the run. A new plan has its own queries and evidence. Lean elaboration and independent semantic review determine whether the candidate passes.
