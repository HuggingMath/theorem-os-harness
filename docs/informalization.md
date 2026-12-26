# Explaining a checked Lean proof

Use `theorem-os informalize` to turn a checked Lean proof into a mathematical explanation. Open `artifact/proof.md` to read it. The companion `artifact/informalization.json` records the exact sources, extracted declarations, writer outputs and reviews. Lean checks the proof. Models write and review the prose.

## Explain a Lean file

Run `bun run build` and use the printed `buildManifestRef`. Choose a fresh output directory outside the repository. The `explain` phase prepares the proof and starts compilation, writing and review in one command.

```sh
bun run math informalize --phase explain \
  --proof-file /absolute/path/project/MyProof.lean --target MyNamespace.main_theorem \
  --build-manifest /absolute/path/to/manifest.json \
  --directory /absolute/path/my-explanation --environment mathlib --language zh
```

Use a qualified theorem name. The proof file and its project-local imports must lie under `--project-root` (by default the proof file's directory). For example, set it to the project root if a file in a subdirectory imports a sibling module. Use the ordinary Lean file format with proof bodies available to importers. Files using the Lean module system are rejected. The defaults are `--language zh` and `--environment mathlib`. Choose `en` for English or `standard` for a proof using the standard library alone.

### Choose a workflow

| Entry point | Default explanation | Default review |
| --- | --- | --- |
| `informalize --phase explain` | A mathematical article with a layered guide (`proof-outline-v2`) | One source auditor and an independent reader of the article |
| `informalize --phase prepare`, then `--phase run` | Step-by-step account (`mathematical-steps-v2`, `proof-outline-v1`) | Two source auditors |
| `theorem-os run` after proof acceptance | One step-by-step explanation per original target | Two source auditors using the solver's model settings |

For `explain`, the host selects `mathematical-exposition-v10` up to 128 KiB of combined local Lean sources and `mathematical-exposition-v11` above that size. An explicit `--explanation-policy` fixes the choice. The policy determines the default auditor count and outline. Use `--auditors 1` through `--auditors 5` to set the number of source auditors. A separate reader reviews the article when the policy calls for one.

Standalone commands default to `--model deepseek-flash --effort max`. Configure the runtime with `--profile` and `--codex`. Each batch defaults to 12 declarations, 60,000 source bytes and six rounds. Change these limits with `--max-units-per-batch`, `--max-batch-source-bytes` and `--max-rounds-per-batch`. The time and token limits (`--max-run-seconds`, `--max-turn-seconds`, `--max-compile-seconds`, `--max-total-tokens`) default to `0` for unlimited.

For automatic CLI explanations, `theorem-os run` first saves the accepted proof. It records progress under `explanations` in the result and writes files under `<output>.runtime/explanations/<language>/`. Explanation time, tokens and rounds have separate unlimited defaults. Use `--explanation-language en` for English or `--no-explanations` to skip generation. Preset Lean replays skip it. If generation stops, `--resume` checks the accepted proof and continues from the explanation checkpoints. Proof acceptance and the successful exit code are independent of this step.

### Prepare offline, run and inspect

Use a fresh directory outside the source repository. `prepare` freezes the request in `request.json` and copies the proof and its local imports into `sources/`. `run` uses those copies and the recorded build. Only the execution phase needs a model.

```sh
bun run math informalize --phase prepare \
  --proof-file /absolute/path/project/MyProof.lean --target MyNamespace.main_theorem \
  --build-manifest /absolute/path/to/manifest.json \
  --directory /absolute/path/my-steps
bun run math informalize --phase run --directory /absolute/path/my-steps
bun run math informalize --phase inspect --directory /absolute/path/my-steps
```

Pass `--statement-file FILE` to give the writer the original terminology. For a stronger binding, use `--formalization DIR` alone with an approved [formalization](formalization.md) run or its `artifact/`. The environment and target must match. Preserve the kinds and headers of the declarations in `Statement.lean` and the bodies of non-theorems. The host copies the original problem, statement and evidence, then verifies the binding on each read. Source auditors work from the Lean units and draft alone.

## How the host checks the explanation

1. Lean compiles the frozen modules in the pinned environment. The host extracts the declarations reachable from the target, including signatures, source ranges, dependencies and available tactic goals. It rejects a target that depends on `sorryAx`.
2. The host groups declarations in dependency order, with the target in the last batch. For an article, the planner connects the main deductions to their prerequisites. The host checks that the route reaches the conclusion and that earlier results are available when cited.
3. The writer explains each declaration and quotes its Lean source. The host checks the citations and excerpts. With the default `--alignment lean-phrase-alignment-v2`, linked phrases must match their passages in the draft and the corresponding signature or proof step. Use `--alignment none` to omit phrase links.
4. Source auditors compare the statements, steps, intermediate goals and omissions with Lean. An independent reader, when enabled, reconstructs the main argument from the prose alone and identifies missing reasons by paragraph. The host rechecks the assembled draft after each revision.
5. Once all batches pass, the host renders the Markdown. `inspect` checks the evidence, approvals, source links, metrics and Markdown digest. `excerptCoverage` measures the share of nonblank source characters quoted by steps. Mathematical fidelity and readability still require judgment.

The protocol `lean-proof-informalization-v1` draws on [step-wise informalization with a premise library](https://arxiv.org/abs/2509.09726), [Herald's translation in dependency order](https://arxiv.org/abs/2410.10878) and leanblueprint's `\lean` and `\uses` anchors. See [extraction](../src/math/informalizationExtraction.ts), [evidence checks](../src/math/informalization.ts), [Lean queries](../src/solver/informalizationExtraction.ts) and [execution](../src/solver/informalization.ts).

## Resume or revise a proof

Repeat `--phase run --directory DIR` after an interruption. The host restores matching completed roles and approved batches, then retries unfinished work in a fresh workspace. For an approved run it verifies the artifact. A completed run with a status other than `approved` returns exit code 2. Start a new directory for an exhausted run.

| Diagnostic | What to check |
| --- | --- |
| `informalization_writer_input_unbound` | Three consecutive drafts were missing or failed to identify their input and declarations. Check the role input and frozen declaration list. |
| `informalization_writer_stalled` | Three further writes failed to reduce host errors in an aligned or concise native draft. Inspect the reported fields and quotations. |
| `informalization_role_retries_exhausted` | The model service failed repeatedly. Check provider availability before resuming. |

For a revised project, start a new directory and supply `--reuse-from DIR` on `explain` or the first `run`. Point it at a previous approved run with matching target, build, environment, language, statement, policies and roles. After compiling the revised sources, the host invalidates changed declarations and their transitive users. It can reuse whole approved batches and rechecks mixed batches as a unit. The summary lists reused declarations and batches under `reuse`. Only new calls consume the new token budget.

## Read or export the result

Open `artifact/proof.md` to read the theorem, overview, proof and supporting lemmas. For an offline HTML page in the `standard` or `mathlib` environment, [build the paired frontend](web-workbench.md) and choose a new output file outside the repository.

```sh
bun run build:web
bun run math informalize --phase report --directory /absolute/path/my-explanation \
  --output /absolute/path/my-explanation.html
```

The page includes the main file and its local imports. Select a phrase or step to locate its Lean source, or select a Lean line to find its explanation. For a multi-stage article, open **导读** to jump to a stage, expand a cited lemma and return to its use. With a source index, **按专题阅读** groups related passages and their prerequisites. Use `--lesson FILE` to include a checked [definition lesson](../examples/definitions/README.zh-CN.md).

### Web workbench

- In **读证明** (`?mode=proof`), paste Lean or upload one UTF-8 `.lean` file up to 2 MiB. Select a theorem, environment and language. This entry uses `high` effort, the article policy selected by source size and up to six rounds per batch. **我的证明** reopens a matching pending or approved explanation.
- For accepted workbench proofs, **Lean → 自然语言** opens the target selector. Automatic generation uses Sub2API `deepseek-flash`, `low` effort, a concise explanation and one source auditor. Each new target uses the account's explanation allowance where quotas apply. Check statement review and generation availability in the [workbench](web-workbench.md).
- If generation stops, check the phase, approved batches and last review round. A compatible private checkpoint can restore completed work on retry. For imported CLI results, `bun run import:math-results` verifies the explanation sources against the accepted commit before displaying them.

## Blind reading study

A reader sees the theorem, overview, route and numbered proof paragraphs. The page asks them to reconstruct the idea and argument, mark gaps, and rate correctness, completeness, clarity of the idea and ability to reconstruct the proof. Each axis has three ordered choices scored 0, 1 and 2. Readers can collapse the proof while reconstructing it.

Choose one preparation command and a fresh external directory. Use `--artifact` for a checked article, `--input` for the ten authored control pairs, or `--compare` for a paired study. For changed control proofs, compile the sources separately in the pinned Lean and Mathlib environment.

```sh
bun bin/math.ts evaluate-informalization --phase prepare --directory /tmp/article-study --artifact /absolute/path/to/run/artifact
bun bin/math.ts evaluate-informalization --phase prepare --directory /tmp/control-study --input examples/informalization/controls.json
bun bin/math.ts evaluate-informalization --phase prepare --directory /tmp/paired-study --artifact /absolute/path/to/baseline/artifact --compare /absolute/path/to/candidate/artifact
```

A paired study requires matching Lean sources, target, toolchain, Mathlib revision and language. It randomly assigns the two articles to packets A and B and hides the overview and route. Scoring restores the variant labels and reports paragraph counts, proof length, gap locations and ratings. Compare the readers' reconstructions to judge which arguments they could follow.

For authored drafts, pass a JSON object to `--input` with `schema` set to `theorem-os.reading-drafts.v1`, a relative `source` path to the Lean file, a `target` and two articles named `baseline` and `candidate` using the same fields as the controls. The host checks the source, target and language. Both entries in the private key and score report carry `draft: true`. The reader packets contain the prose alone.

Run `bun run build:web` before exporting HTML. The build fetches the product revision pinned in `frontend-revision` by default. To use a local product checkout, set `THEOREMOS_FRONTEND_DIR` to its root. Give each participant one questionnaire. Use A alone for a single article. Keep `private.json` and the sources with the coordinator.

```sh
bun run frontend -- bun scripts/reading-study.ts /tmp/control-study/A.json /tmp/control-study/A.html
bun run frontend -- bun scripts/reading-study.ts /tmp/control-study/B.json /tmp/control-study/B.html
bun bin/math.ts evaluate-informalization --phase score --directory /tmp/control-study --answers /path/to/first.json --second-answers /path/to/second.json
```

Scoring checks the frozen order, key, item digests and paragraph numbers. Omit the second answers file for a partial result. Missing responses stay unknown. Each control changes a statement (location 0) or a proof paragraph (numbered from 1). A paired success identifies only the changed location and leaves the reference unflagged.

For a single artifact, prepare separate studies with `--layer brief`, `--layer main` or `--layer lemmas` to assess the strategy, proof body or supporting results. Use a fresh reader or model session for each independent observation.

For external model evaluation, send one packet item per session using `readingInstructions` and `readingReviewSchema` from [the reading protocol](../src/math/informalizationReading.ts). Return `schema` set to `theorem-os.reading-answers.v1`, `packetDigest`, `origin` set to `model` and a `reviews` array. Use `replay` for preset decisions. The scorer distinguishes human, model and replay results.
