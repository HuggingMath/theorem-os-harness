# Evaluating semantic statement review

`bun run math evaluate-formalization` compares reviews of fixed Lean statements against supplied labels. Run the commands from the repository root. Use fresh, separate directories outside the repository for the bundle and each new review. Only `review --execution model` calls a provider.

| Phase | What to use |
| --- | --- |
| [Prepare](#prepare-a-labeled-source) | Freeze the source, labels and splits. Export blinded inputs and save the returned `bundleDigest`. |
| [Model review](#run-a-model-review) | A new run defaults to `--protocol v2 --environment auto`. The host elaborates the statement and can request an independent recheck. |
| [Offline replay](#offline-replay) | Supply saved outputs. The default is v1. Pass `--protocol v2` for a v2 artifact. |
| [Score](#score-saved-decisions) | Read `decisions.json` and report label agreement, errors, coverage and compilation observations by split. |

## Prepare a labeled source

Supply a JSONL file and a provenance JSON file. Record the source's actual toolchain and how the labels were assigned. Replace the example values with the dataset revision, export and sampling details, and license as applicable.

```json
{
  "name": "My pinned ProofNetVerif export",
  "kind": "external-dataset",
  "url": "https://example.org/actual-source",
  "revision": "actual-pinned-revision",
  "license": "actual-source-license",
  "labelProvenance": "Describe the upstream correctness annotation and its documented review procedure.",
  "sourceToolchain": "leanprover/lean4:v4.8.0"
}
```

Required fields are `name`, `kind`, `labelProvenance` and `sourceToolchain`. Use `external-dataset` for an export or `synthetic-fixture` for hand-authored tests. Optional fields are `url`, `revision`, `license` and `sourceMathlibRevision` (40 lowercase hexadecimal characters). Unknown fields fail validation. Input limits are 64 MiB, 50,000 rows and 512 KiB per row. [Input schemas](../src/math/formalizationEvaluation.ts)

### ProofNetVerif exports

```sh
bun run math evaluate-formalization --phase prepare \
  --directory /tmp/formalization-review-eval \
  --input /absolute/path/to/proofnetverif.jsonl \
  --format proofnetverif \
  --provenance /absolute/path/to/provenance.json \
  --source-split test
```

The `proofnetverif` adapter accepts exactly `id`, `nl_statement`, `lean4_src_header`, `lean4_formalization`, `lean4_prediction` and `correct`. Use a nonempty string or safe integer for `id`, and a Boolean or `0` / `1` for `correct`.

- For an upstream export, set `--source-split test` or `--source-split validation`. The whole file uses that partition (`supplied-upstream`). Record the source partition in provenance and omit local split flags.
- For an unsplit file, omit `--source-split`. The local `sha256-source-family` method groups rows sharing an upstream ID or the same original after Unicode and whitespace normalization. The full input and seed determine the split. Set `--validation-percent` (1–99, default 20) and `--split-seed` to control it.

### Normalized cases

For a hand-authored mutation, set `kind` to `mutation` and keep the same `sourceFamily` as the original. A synthetic example uses `kind: "synthetic"`. `reference` and `mutation` are optional private fields. Store each object on one line in the JSONL file.

```json
{
  "id": "cantor_missing_negation",
  "sourceFamily": "cantor_surjection",
  "split": "test",
  "original": "Prove that no map from a set onto its power set exists.",
  "header": "import Std\n",
  "candidate": "theorem proposed (α : Type) (f : α → α → Prop) : (∀ p : α → Prop, ∃ x, f x = p) := by sorry\n",
  "label": "incorrect",
  "labelProvenance": "Hand-authored mutation reversing the surjectivity claim.",
  "kind": "mutation",
  "reference": "theorem reference (α : Type) (f : α → α → Prop) : ¬ (∀ p : α → Prop, ∃ x, f x = p) := by sorry\n",
  "mutation": "Removed the negation of surjectivity."
}
```

Duplicate IDs and duplicate mathematical inputs fail preparation. Related variants and normalized duplicate originals must stay in one split. Use validation cases during development and reserve uninspected test families for the held-out report.

Use `--format normalized` and omit split flags. For a combined validation/test bundle, map the two exports as follows. Each row carries its own split so the host can check source families across both partitions.

| Normalized field | Mapping from the six export fields and provenance |
| --- | --- |
| `id` | A unique value such as `validation:0` or `test:0`, using the export's row number |
| `sourceFamily` | `proofnetverif:` followed by the original upstream `id` |
| `split` | The export's upstream `validation` or `test` partition |
| `original`, `header`, `candidate` | `nl_statement`, `lean4_src_header`, `lean4_prediction` |
| `label` | `correct` for a true/1 upstream `correct` value, otherwise `incorrect` |
| `reference` | `lean4_formalization` |
| `labelProvenance` | The documented upstream annotation procedure |
| `kind` | `external` |

## Share only the reviewer inputs

| Prepared files | Contents |
| --- | --- |
| `review/index.json` | Opaque case IDs, input digests and relative input paths |
| `review/inputs/case_<hash>.json` | `schema`, `caseId`, `original`, `header` and `candidate`, with source text preserved verbatim |
| `private/manifest.json`, `private/source.jsonl` | Frozen input, provenance, splits, labels, references and mutation details |

Check for answers or labels embedded in the source text before preparation. Give reviewers access only to `review/`. The host verifies the index and each input against the private manifest.

## Run a model review

```sh
bun run math evaluate-formalization --phase review \
  --directory /tmp/formalization-review-eval \
  --run-directory /tmp/formalization-review-model \
  --execution model \
  --protocol v2 --environment auto \
  --build-manifest /absolute/path/to/build/manifest.json \
  --model deepseek-flash --effort max \
  --profile /absolute/path/to/model-profile \
  --codex /absolute/path/to/codex
```

New model evaluations default to `deepseek-flash` with `max` effort. If omitted, the profile comes from `CODEX_HOME` or `~/.config/deepscientist/math-sol-codex` and the executable from `DEEPSCIENTIST_MATH_CODEX_EXECUTABLE` or `codex`. Use `--harness-profile DIR --harness-executable FILE` to pin both. Each role runs in a fresh Bubblewrap sandbox with read-only libraries and a host relay. The host checks the isolation receipt against the inputs, instructions, output schema and Lean environment. The runner sets no run or turn timeout.

V2 selects the Lean environment from the source toolchain. An unavailable observation yields `unknown`. See [source environments](formalization-review-v2.md#source-environments) and [review and recheck](formalization-review-v2.md#review-and-recheck). For a v1 single review choose `mathlib` (default) or `standard`.

## Offline replay

```sh
bun run math evaluate-formalization --phase review \
  --directory /tmp/formalization-review-eval \
  --run-directory /tmp/formalization-review-replay \
  --execution replay --protocol v1 \
  --replay /absolute/path/to/replay.json
```

Choose the artifact matching the protocol. [V2 replay](formalization-review-v2.md#offline-replay) requires saved observations and role outputs. V1 uses the following wrapper with one [review object](#single-review-contract-for-v1) per supplied case.

```json
{
  "schema": "theorem-os.formalization-review-replay.v1",
  "bundleDigest": "<64 lowercase hex characters>",
  "outputs": []
}
```

An empty or incomplete v1 `outputs` list leaves missing cases pending and the run partial. Duplicate or foreign IDs, invalid outputs and mismatched digests fail validation. Replay produces `decisions.json` with origin `preset` and runs offline.

### Resume and interrupted cases

Repeat the command with the original bundle, run directory, execution mode and settings, omitting `--protocol`. The host reads `request.json`, verifies the evidence and reuses completed receipts, including explicit `unknown` verdicts. Failed attempts can be retried. To change the build, configuration or replay inputs, start in a fresh directory.

| Result | Exit code | Meaning |
| --- | --- | --- |
| `complete` | `0` | Every case has a receipt, including any valid `unknown` decision. |
| `partial` | `2` | Some cases lack receipts. Inspect `state.json` for attempts, usage and failures. |
| `stopped` | `130` | The runner saved state and available decisions after SIGINT or SIGTERM. |

## Score saved decisions

```sh
bun run math evaluate-formalization --phase score \
  --directory /tmp/formalization-review-eval \
  --decisions /tmp/formalization-review-replay/decisions.json \
  --output /tmp/formalization-review-score.json
```

Use the `decisions.json` from either review mode, or provide a file with the following schema. Copy `bundleDigest` from preparation and `caseId` and `inputDigest` from the reviewer index. For any phase, `--output` requires a new report path outside the repository, bundle and review run.

```json
{
  "schema": "theorem-os.formalization-review-decisions.v1",
  "bundleDigest": "<64 lowercase hex characters>",
  "origin": {
    "kind": "preset",
    "reviewer": "handwritten integration fixture",
    "protocol": "Handwritten verdict for the mutation fixture."
  },
  "decisions": [
    {
      "caseId": "case_<64 lowercase hex characters>",
      "inputDigest": "<digest from review/index.json>",
      "verdict": "changes_requested",
      "compileStatus": "unknown"
    }
  ]
}
```

Use `approved`, `changes_requested` or `unknown`. Set `origin.kind` to `model`, `human` or `preset`. Include the required `origin.model` name for model decisions and omit it for other origins. The scorer validates the supplied records offline. Files over 64 MiB, duplicate or unknown IDs, invalid verdicts, inconsistent compilation evidence and mismatched digests fail scoring.

### Read the metrics

`measurement.target` is `upstream-label-agreement`. A match is approval of a `correct` label or rejection of an `incorrect` label. Missing decisions count as unknown. Every rate reports its numerator and denominator, with `null` for an empty denominator.

| Metric | Numerator | Denominator |
| --- | --- | --- |
| `upstreamLabelAgreement` | Matches | All cases |
| `upstreamLabelAgreementAmongDecided` | Matches | Approvals and rejections |
| `falseAcceptanceAmongNegatives` | Approved negatives | All negatives |
| `contaminationAmongApprovals` | Approved negatives | All approvals |
| `falseRejectionAmongPositives` | Rejected positives | All positives |
| `unknownRate`, `coverage` | Unknown cases and decided cases, respectively | All cases |
| `compileRate`, `compileCoverage` | Passes and observed pass/fail cases, respectively | All cases |
| `compilePassAmongObserved` | Passes | Observed pass/fail |

The report also gives conditional errors among decided positives and negatives. `heldOut.metrics` uses the test split alone. `overall` combines validation and test for descriptive use. `--adjudications FILE` attaches saved refutations under `candidateTruthEvidence` and preserves the supplied labels. Semantic truth, generation accuracy and proof acceptance require separate checks. [Scorer](../src/math/formalizationEvaluation.ts)

### Compilation evidence

Both review protocols leave `compileStatus` at `unknown` for the submitted source. V2 reports proof-erased elaboration separately under `statementObservations`. To record a saved host compilation of the submitted source, supply `compileStatus` and a `compilation` object.

```json
{
  "method": "host-lean",
  "sourceSha256": "<sha256 of header plus candidate>",
  "toolchain": "leanprover/lean4:v4.37.1",
  "exitCode": 0,
  "timedOut": false,
  "logSha256": "<sha256 of the saved compiler log>"
}
```

Hash the header followed by the candidate, adding one newline if a nonempty header lacks a trailing newline. Record the actual toolchain. `pass` requires exit code zero and no timeout. `fail` requires a nonzero code or timeout. A null exit code requires a timeout. Omit `compilation` when status is `unknown`.

## Single-review contract for v1

The [v1 runner](../src/solver/formalizationReview.ts) supplies `INPUT.json`, `ROLE.md` and `OUTPUT.schema.json`. Copy the exact case ID and digest of the whole input from the schema. Submit one complete `OUTPUT.json` atomically and stop. The host closes the session before checking identity and fields. [Strict output schema](../src/math/formalizationReview.ts)

```json
{
  "schema": "theorem-os.formalization-semantic-review.v1",
  "caseId": "case_<64 lowercase hex characters>",
  "inputDigest": "<64 lowercase hex characters>",
  "verdict": "unknown",
  "summary": "Explain the unresolved definition or convention.",
  "checks": {
    "domains": "faithful",
    "assumptions": "faithful",
    "conclusions": "faithful",
    "definitions": "uncertain"
  }
}
```

Review domains and quantifiers, assumptions, conclusions and definitions. Each check is `faithful`, `mismatch` or `uncertain`. Approval requires four faithful checks. For `changes_requested`, identify a concrete mismatch and explain the relevant source and Lean fragments in `summary`. Use `unknown` for unresolved meanings. The summary must contain 1–16,000 characters with some non-whitespace text.
