# Formalizing an informal problem

`theorem-os formalize` converts natural language or TeX into a Lean statement. Choose the workflow according to what you need to check.

| Goal | How to run it | Evidence |
| --- | --- | --- |
| Generate a proof task | [Prepare](#prepare-without-calling-a-model) with the default `direct` mode, then [run](#run-inspect-and-prove) | The first compiled statement, coverage notes and Lean diagnostics. Direct evidence records `semanticReview: "not-performed"`. |
| Check the translation before proving | Prepare with `--review-mode independent` | A plan, a blind backtranslation and independent reviews. Every reviewer must approve. [Review workflow](#optional-independent-review-workflow) |
| Express an open question | Prepare with `--statement-only` | A compiled proposition in `artifact/Statement.lean`. [Example](#formalize-an-open-question) |
| Test the pipeline without a model | Run `--phase replay` in a fresh directory | Preset candidates checked by Lean. [Replay](#offline-integration-replay) |

For a proof task, the returned `runArguments` start a separate proof search. Its final check covers the frozen Lean targets. Check the correspondence with the original problem using the recorded source, assumptions and quantifiers. [Statement fidelity](formalization-fidelity.md)

## Direct generation

The generator submits the Lean source, a `coverage` mapping from original passages to target names, and notes on assumptions and definitions. The host checks the source and mapping, then freezes and compiles the candidate. Compiler errors return to the generator for repair. The v4 artifact binds the original text, source, environment, target snapshot, generation session and compilation receipt. In this workflow `status: "approved"` means the statement is eligible for proof search.

Use ordinary imports, namespaces, variables, universes, named definitions, abbreviations, instances and theorem or lemma declarations. Complete every definition and spell out arguments in statement types. The host erases proof bodies for statement compilation. Custom structures, inductives, notation and metaprogramming commands trigger repair feedback.

Inside the isolated generator, look up names or name fragments with the pinned Lean environment.

```sh
/usr/bin/python3 /opt/formalization/library-api.py \
  --name List.Perm.trans --name List.Perm --query List.Perm --limit 4
```

Use `--name` for closed types, defining modules and field projections. Use `--query` for a contiguous name fragment such as `IsSplittingField`. Narrow discovery with `--module-prefix Mathlib.FieldTheory`. A call accepts up to 32 names, 8 queries and 8 prefixes. The default is 4 matches per query and the maximum is 8.

When checking an equivalence, keep both directions in one `iff` target. Preserve the original universes. For example, an ambient carrier for types in `Type u` and `Type v` may require `Type (max u v)`. A free universe parameter can strengthen the original claim.

### Workbench handoff

The [workbench](web-workbench.md#提交题目) uses the pinned Mathlib environment and freezes the imported library closure. Its automatic workflow can start proving a compiled candidate while a separate reviewer compares the original, source and Lean snapshot. Guided participation waits for the user to confirm the statement and approve the initial route.

To compare an existing Lean draft with the original, submit both texts in [draft review](web-workbench.md#复核-lean-草稿). Read the verdict and open questions in `draftReview`. This workflow ends after the comparison.

At dispatch, the workbench can also check the Lean targets for counterexamples using the frozen dependencies. If Lean verifies the negation of a target, the run stops with `statement_refuted`. Assumption warnings alone let the proof search continue. [Statement checks](web-workbench.md#lean-文件和项目)

The reviewer checks domains, assumptions, conclusions, definitions, quantifier scope and instances. The result is a separate `theorem-os.formalization-audit.v1` record. Inspect `backgroundReview` for approval, requested changes, uncertainty or an interruption. The evidence keeps the source version used by the proof.

Web formalization and proof reasoning default to `high`. Set `researchEffort` to override the proof stage alone. The reviewer uses the formalization model and effort, remaining token allowance and original deadline, including queue time. [Provider and budget settings](web-workbench.md#团队与预算)

## Optional independent review workflow

Select `--review-mode independent` explicitly or supply a review configuration, planning limit, reference, retrieval corpus, exemplar corpus or First Proof problem. These options require independent review. The request freezes the review policy and participants.

1. The planner maps the original spans to definitions, domains, assumptions, conclusions and dependencies. The host checks that the graph is complete and acyclic. A decision or construction requires a separate answer contract. For a question alone, use `--statement-only`. [Planning contracts](formalization-planning.md)
2. The author receives the problem and plan. Coverage notes must account for the full spans of each planned conclusion. Lean elaborates the declarations and exports target types, binders, local definitions and imported structure projections. The default `kernel-v3` context records omitted optional library detail. [Kernel context](formalization-kernel-context.md)
3. The backtranslator reads only the Lean snapshot. Each reviewer reads the original, source, snapshot and blind translation in a separate session. The two default reviewers run concurrently. The host checks the declared evidence and whole-target correspondence. [Review protocol](formalization-review-v2.md) · [Fidelity checks](formalization-fidelity.md)
4. Approval requires unanimity. A shared mismatch reported by every reviewer supports revision. Disagreement, unknown judgments or malformed evidence block approval. The report records the actual models, sessions and usage.

### Optional inputs

- **Declaration retrieval.** `--retrieval-workspace DIR --retrieval-corpus FILE` supplies verified hints for planned Mathlib generation. [Preparing a frozen corpus](formalization-retrieval.md)
- **Examples.** `--exemplar-corpus FILE` accepts `theorem-os.formalization-exemplar-corpus.v1` with provenance and unique `{id, statement, lean}` pairs. The planner and author receive the nearest statements by TF-IDF cosine score. The default count is 8. Use `--exemplar-count N` or `--exemplar-exclude ID,...` to control selection. Keep evaluation problems outside the corpus.
- **Library compatibility.** `--compatibility-names FILE --compatibility-provenance TEXT` freezes one declaration name per line from the target library. The host checks written names after elaboration and returns missing names as feedback. A shared name can have different types across releases.
- **Reference statement.** Supply an independently reviewed Lean source with an exact mapping of targets. [Reference comparison](formalization-reference.md)
- **Counterexamples.** A semantic Mathlib request can specify `falsification` with the `lean-refutation-v1` protocol. A separate role proposes negations and the host checks them with Lean. A checked refutation rejects that candidate and supplies revision feedback. An inconclusive attempt leaves the decision to the review workflow. [Validation rules](../src/math/formalizationRefutation.ts)

## Formalize an open question

Use `--statement-only` when the task asks you to express a question such as “Does X exist?” in Lean while leaving its answer open. The generated file defines `formalizedQuestion : Prop`, with any required supporting definitions. Lean checks that the proposition and its definitions compile.

```sh
bun run math formalize --phase prepare --statement-only \
  --directory /absolute/path/to/question-request \
  --problem my_question --task-file /absolute/path/to/question.txt \
  --build-manifest /absolute/path/to/manifest.json
bun run math formalize --phase run --directory /absolute/path/to/question-request
```

The direct generator writes `OUTPUT.json` in its isolated workspace. After compilation, `run` returns `status: "approved"`, `proofVerified: false` and the `statementFile` path. Use `--phase inspect` to validate the saved artifact.

## Prepare without calling a model

Build once after the final code changes and retain the printed `buildManifestRef`:

```sh
bun run math build --state-root /tmp/theorem-os-build-state
```

Use that manifest to prepare a new directory outside the source repository:

```sh
bun run math formalize --phase prepare \
  --directory /tmp/theorem-os-formalization-example \
  --problem my_problem \
  --task-file /absolute/path/to/problem.txt \
  --build-manifest /absolute/path/to/manifest.json
```

`prepare` reads local inputs and freezes the complete problem, including TeX macros, in a fresh external directory. It writes `request.json` and copies the corpus manifest when retrieval is enabled. Compilation and model calls start during `run`.

The default environment is `mathlib`. Use `--environment standard` for Lean's standard library. The defaults are `deepseek-flash` and `--effort high`. Set `--profile DIR` to override `CODEX_HOME` or `~/.config/deepscientist/math-sol-codex`. Use `--codex FILE` to override `DEEPSCIENTIST_MATH_CODEX_EXECUTABLE` or the `codex` executable on PATH.

Candidate rounds, planning attempts, total time, model-turn time, Lean compilation, reference comparison and token limits default to 0 (unlimited). To bound a request, set positive integers during preparation.

```sh
bun run math formalize --phase prepare \
  --directory /tmp/theorem-os-formalization-bounded \
  --problem my_problem --task-file /absolute/path/to/problem.txt \
  --build-manifest /absolute/path/to/manifest.json \
  --max-rounds 3 --max-run-seconds 1800 \
  --max-turn-seconds 180 --max-compile-seconds 180 \
  --max-total-tokens 60000
```

Use `--review-config /absolute/path/to/review-config.json` to set the independent roles. Each needs a model, effort, profile and executable. Supply one to five reviewers with unique IDs. The author uses the ordinary command-line model settings.

```json
{
  "planner": {"model":"MODEL_A","effort":"max","profile":"/absolute/profile-a","executable":"codex"},
  "backtranslator": {"model":"MODEL_B","effort":"high","profile":"/absolute/profile-b","executable":"codex"},
  "reviewers": [
    {"id":"reviewer-a","model":"MODEL_B","effort":"high","profile":"/absolute/profile-b","executable":"codex"},
    {"id":"reviewer-b","model":"MODEL_C","effort":"high","profile":"/absolute/profile-c","executable":"codex"}
  ]
}
```

Replace the placeholders with profiles for the configured Sub2API gateway or a supported HTTPS Responses service. Each model role runs in an isolated Linux Bubblewrap environment. Execution and resume check the pinned configuration and model catalog digests.

For reference checking, add `--reference-file FILE --reference-pairs FILE --reference-provenance TEXT`. The pairs file contains an array such as `[{"candidateTarget":"answer","referenceTarget":"gold"}]`. Map both target lists exactly once, up to 16 targets. `--max-reference-seconds` bounds the comparison. A timeout or failed comparison leaves correspondence `not-established`. [Supported templates](formalization-reference.md)

## Run, inspect and prove

`run` uses the frozen model configuration and budget. It is the phase that calls the configured provider:

```sh
bun run math formalize --phase run --directory /tmp/theorem-os-formalization-bounded
```

Repeat the same command to resume with the frozen configuration and budget. The host restores matching state, successful role outputs and observed usage. A direct request selects the first compiled candidate. Independent review selects the first candidate with unanimous approval.

The host validates native structured responses after the turn closes. For file delivery it checks the complete `OUTPUT.json`, waits for writer shutdown and verifies the input and output again. `outputDelivery` and the context protocol are fixed at preparation. Use a fresh directory to change settings.

Transient provider errors retry the failed role in a fresh session with the same input and a bounded backoff. Usage accumulates across retries. Authentication, policy and budget failures stop the run. To share a concurrency limit across processes, set `DEEPSCIENTIST_MATH_MODEL_SLOTS` to a positive integer and `DEEPSCIENTIST_MATH_MODEL_SLOT_DIRECTORY` to an absolute directory.

Use `inspect` to read the hashes, limits, targets and approval evidence offline.

```sh
bun run math formalize --phase inspect --directory /tmp/theorem-os-formalization-bounded
```

An approved proof task returns the artifact directory, `workspaceRoot`, `receiptFile`, `taskFile`, and `runArguments` for the proof solver. The artifact preserves `original.txt`, `Statement.lean` and `evidence.json`. Identity checks cover the original, source, targets, environment and review. Pass the returned `runArguments` to `bun run math run`, adding team capacity, initial route approval or budget options as needed. Solving still requires independent Lean acceptance.

For proof tasks, `report` exports an offline HTML page. Run `bun run build:web` first for the interactive report assets. A direct report shows the original, Lean statement and compilation status.

```sh
bun run math formalize --phase report --directory /tmp/theorem-os-formalization-bounded --output /absolute/path/comparison.html
```

For an independently reviewed run, select an underlined passage to locate its Lean declarations and the reviewers' explanations. Select it again to expand the scope. The list also contains quotations from elaborated types that have no verbatim match in `Statement.lean`. Use the plan, coverage notes and blind translation to check the interpretation of the whole statement.

Choose a new file outside the repository. The self-contained page includes the frozen text and available evidence. Its JSON summary reports `targets`, `correspondences` and `locatedCorrespondences`. [Report data](../apps/web/formalizationReport.ts)

Saved requests retain their original context and review protocols. An unfinished request requires its pinned source and build. Use `inspect` to read a completed artifact offline.

## First Proof Batch 3

The prepared request can use an official bundled problem directly:

```sh
bun run math formalize --phase prepare \
  --directory /tmp/theorem-os-first-proof-01-formalization \
  --first-proof-problem first_proof_batch3_01 \
  --build-manifest /absolute/path/to/manifest.json
```

`--first-proof-problem` selects independent review and verifies the bundled TeX. Use `--source-root DIR` for another copy of the pinned snapshot. Omit `--problem` and `--task-file` for this workflow. [First Proof inputs and evidence](../examples/first-proof/README.md)

## Offline integration replay

```sh
bun run math formalize --phase replay \
  --directory /tmp/theorem-os-formalization-replay \
  --build-manifest /absolute/path/to/manifest.json
```

In a fresh directory, `replay` runs Lean on three [preset translations of Cantor’s theorem](../resources/formalization-replay/preset.json). The first uses an unknown type. The second compiles but omits the negation in `no_surjection`, so the simulated reviewers request a revision. The third restores the negation. Check `artifact/Statement.lean` for both corrected claims and `artifact/evidence.json` for `execution: "replay"` and `modelInvoked: false`. To check proofs of those claims, run the [proof replay](../examples/getting-started/README.md).

## Calibrate review before benchmark claims

Use [the offline evaluation workflow](formalization-evaluation.md) to prepare blinded labeled examples, preserve source splits, and score recorded judgments. It reports false acceptance among incorrect candidates, incorrect candidates among approvals, false rejection, unknowns, decision coverage and compilation observations separately. ProofNetVerif's upstream labels and toolchain must retain their provenance; local mutation fixtures are useful failure tests but are not independently annotated model results. No model-review accuracy is implied by passing these integration checks.

The design borrows definition/dependency planning from [RLMEval](https://github.com/augustepoiroux/RLMEval), blind backtranslation from [Herald](https://github.com/frenzymath/herald_translator), semantic audit categories from [Beyond Compilation](https://github.com/grenadeComing/beyond-compilation), and bounded reference comparison from [LeanInteract / BEq+](https://github.com/augustepoiroux/LeanInteract/blob/768e18ebcb5c7ec34d308768a785389eeac37798/examples/beq_plus.py). These mechanisms were implemented within the existing runtime; no external model stack or dataset is bundled with the product.
